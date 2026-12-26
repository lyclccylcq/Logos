# 文件 I/O 与资源关闭

## 字节流、字符流与编码

**小案例 · 字节流**　从两个原始字节中读出第一个。

```java snippet
ByteArrayInputStream in = new ByteArrayInputStream(new byte[]{65, 66});
System.out.println(in.read());
```

输出 `65`。read 交回第一个字节对应的整数，没有替你选择文本编码。（需导入 `java.io.*`）

**小案例 · 字符流**　`new java.io.StringReader("雨").read()` 返回该字符的整数值。把这次读取结果转成 char 再打印就看到“雨”。实际使用前要先排除代表末尾的 −1。

**小案例 · 字符编码**　把字母 A 变成可存储的字节。

```java snippet
byte[] bytes = "A".getBytes("UTF-8");
System.out.println(bytes[0]);
```

输出 `65`。在 UTF-8 中，大写 A 编成一个值为 65 的字节。

**小案例 · 字节解码**　只拿到两个字节 79 和 75，它们组成什么文字？

```java snippet
byte[] input = {79, 75};
System.out.println(new String(input, "UTF-8"));
```

输出 `OK`。按 UTF-8 解读，这两个字节分别代表字母 O 和 K。

**小案例 · 中文往返转换**　用 UTF-8 编码“雨”。

```java snippet
byte[] bytes = "雨".getBytes("UTF-8");
System.out.println(bytes.length + " " + new String(bytes, "UTF-8"));
```

输出 `3 雨`。这个字编码后有三个字节，用相同的编码解读又得到一个汉字。

**小案例 · flush 刷新缓冲**　把字母 A 写入一个有缓冲的字符输出器，小量内容还可能只在缓冲区中。调用 flush 后，下层接收器能收到 A。它是否已经写入持久介质还取决于下层。

**回到书名文件**　把小票的书名放进一个文件，要求只数非空行。程序需要打开文件、按指定编码把字节读成文本，并在完成或失败时关闭文件。先把这三步分开，再看它们如何放进同一段程序。

字节流处理原始字节；字符流按指定字符编码把字节与文本转换。相同字节用错误编码解码会乱码。网络和磁盘实际传递的是字节，“发送字符串”必须约定编码和消息边界。缓冲区通过批量读写减少调用开销，`flush` 把应用缓冲内容推向下一层，并不在所有 API 中等同于物理落盘。

同步调用关注调用何时返回，阻塞关注等待期间线程是否被占住；二者描述不同维度。读取文件返回空行与到达文件末尾也不同，例如 `readLine()` 返回 `null` 才表示末尾。

## 文件路径与缓冲读取

**小案例 · 相对路径**　假设进程工作目录为 `/tmp/demo`。相对路径 `notes.txt` 指向 `/tmp/demo/notes.txt`。换到 `/tmp` 启动，找的就是 `/tmp/notes.txt`，即使程序本身没动。

**小案例 · 缓冲读取**　同样一段文字按行取出第一行。

```java snippet
BufferedReader reader = new BufferedReader(new StringReader("东\n西"));
System.out.println(reader.readLine());
```

输出 `东`。读取器负责找行结束位置，即使底层一次读入两行，本次也只交出一行。（需导入 `java.io.*`）

**回到读取书名**　先定位保存书名的 notes.txt，再用缓冲读取器逐行取文字。

`Paths.get("notes.txt")` 表示一个相对路径，从运行程序的工作目录寻找文件。`Files.newBufferedReader` 打开文件，将解码后的字符缓存在读取器里。`readLine()` 每次交给我们一行，不包含末尾换行符。读空行得到空字符串，读到文件末尾得到 null。

## 逐行读取与文件末尾

**小案例 · 空行**　`new java.io.BufferedReader(new java.io.StringReader("\n")).readLine()` 返回空字符串，因为开头就遇到换行。这次仍然读到了一行。

**小案例 · 文件末尾**　从零个字符的输入中取一行。

```java snippet
BufferedReader r = new BufferedReader(new StringReader(""));
System.out.println(r.readLine() == null);
```

输出 `true`。连一行也没有，读到 null 才是结束。（需导入 `java.io.*`）

**小案例 · 逐行读取**　一行空白后面还有一个字。

```java snippet
BufferedReader in = new BufferedReader(new StringReader("\n风"));
System.out.println(in.readLine().isEmpty() + " " + in.readLine() + " " + in.readLine());
```

输出 `true 风 null`。空行读到空串，读完最后一行后才会得到 null。（需导入 `java.io.*`）

**回到统计**　文件有“空岛”、空行、“海边”三行，应计两本。

约定文件用 UTF-8 编码，每个非空行记一个书名，空行只分组。用文本编辑器建一个 `notes.txt`，第一行“空岛”，第二行留空，第三行“海边”。将下面的类放到同目录下的 `ImportNotes.java`，用 `javac -encoding UTF-8 ImportNotes.java` 编译，再用 `java ImportNotes` 运行。本例用 Java 8 已有的 `Paths.get`。

```java
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;

public class ImportNotes {
    public static void main(String[] args) {
        int count = 0;
        try (BufferedReader in = Files.newBufferedReader(
                Paths.get("notes.txt"), StandardCharsets.UTF_8)) {
            String line;
            while ((line = in.readLine()) != null) {
                if (line.isEmpty()) continue;
                count++;
            }
        } catch (IOException e) {
            System.err.println("导入失败");
            return;
        }
        System.out.println(count);
    }
}
```

第一次读取得到“空岛”。这两个字的 UTF-8 编码共六个字节，读取器按编码把它们还原成字符，再把行末的换行符去掉。第二次读，两个换行之间没有内容，所以得到长度为零的字符串。它仍是一个字符串，能通过 `!= null`，随后 `continue` 跳回循环条件。第三次计入 Bo，第四次已经无字可读，得到 `null`。即使最后一行末尾没写换行，“海边”也会被计入。离开 try 时关闭文件，最后输出 2。

## try-with-resources 自动关闭文件

**小案例 · 自动关闭**　只做一个会在关闭时打印文字的资源。

```java snippet
class Door implements AutoCloseable {
    public void close() { System.out.print("关"); }
}
try (Door d = new Door()) { System.out.print("开"); }
```

输出 `开关`。退出 try 时会自动调用 close。即使处理过程中抛出异常，也会尝试关闭。

**小案例 · 异常时关闭**　在 try 的资源声明里成功打开读取器后，处理第一行就抛 IOException。进入关联的 catch 之前会先尝试关闭读取器，所以捕获错误时不该再靠它继续读取。

**回到文件**　给定路径 `Paths.get("notes.txt")` 和编码 `StandardCharsets.UTF_8`，用 `Files.newBufferedReader` 打开书名文件，把读取器放入 try 的小括号，逐行统计后就可离开作用域。

放在 try 后面小括号中的读取器是需要关闭的资源。创建成功后，无论正常结束、提前返回，还是读取过程中抛出异常，离开这个作用域都会尝试调用 `close()`。文件句柄由操作系统管理，不能只等垃圾回收。`IOException` 是受检异常，这里由 catch 接住。

做两个对照。清空文件再运行，第一次就读到末尾，输出 0。把文件改名再运行，打开失败，直接进入 catch，打印“导入失败”并返回。若读第三行时才出现 I/O 错误，已打开的资源先尝试关闭，随后进入 catch。把成功输出放在 try 之后并让失败分支返回，可以避免把中途累加的 1 当成完整统计。若每读一行就写数据库，关闭文件也撤不回已写的行，还要另行考虑事务。

## 自检与推演

**把第二行换成三个空格会输出什么？** `isEmpty()` 只判断长度是否为零，三个空格仍有长度，因此得到 3。若规定只有普通空格的行也跳过，先对 line 调用 `trim()` 再判断即可。

## 延伸核对

参考菜鸟教程的[文件与 I/O](https://www.runoob.com/java/java-files-io.html)和[异常处理](https://www.runoob.com/java/java-exceptions.html)。

[dev.java：异常](https://dev.java/learn/exceptions/) · [Java I/O 学习入口](https://dev.java/learn/java-io/)
