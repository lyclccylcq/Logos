# 异常、资源、I/O 与反射的基础模型

## 失败也是程序控制流的一部分

文件可能不存在，网络可能中断，输入可能无法解析。异常让失败从产生位置向调用者传播，由能决定恢复策略的一层处理。`try` 包围可能失败的操作，`catch` 处理匹配的异常，`finally` 用于退出时的收尾。受检异常要求调用方捕获或声明；运行时异常通常表示错误输入或程序约束被破坏，但是否恢复仍取决于上下文。

```java
try (var reader = Files.newBufferedReader(Path.of("notes.txt"))) {
    String first = reader.readLine();
    System.out.println(first);
} catch (IOException e) {
    System.err.println("读取失败：" + e.getMessage());
}
```

这里用到的类来自 `java.nio.file` 和 `java.io`。打开文件获得的是操作系统资源。对象失去引用不意味着文件句柄会立刻释放，所以使用 try-with-resources，在正常返回和异常退出时都执行关闭。不能仅依赖垃圾回收管理数据库连接和文件锁。

## 字节、字符与编码

字节流处理原始字节；字符流按指定字符编码把字节与文本转换。相同字节用错误编码解码会乱码。网络和磁盘实际传递的是字节，“发送字符串”必须约定编码和消息边界。缓冲区通过批量读写减少调用开销，`flush` 把应用缓冲内容推向下一层，并不在所有 API 中等同于物理落盘。

同步调用关注调用何时返回，阻塞关注等待期间线程是否被占住；二者描述不同维度。读取文件返回空行与到达文件末尾也不同，例如 `readLine()` 返回 `null` 才表示末尾。

## 导入三行签到记录，空行会让循环停下来吗？

约定文件用 UTF-8 编码，每个非空行记一个名字，空行只分组。用文本编辑器建一个 `notes.txt`，第一行“小林”，第二行留空，第三行“Bo”。将下面的类放到同目录下的 `ImportNotes.java`，用 `javac -encoding UTF-8 ImportNotes.java` 编译，再用 `java ImportNotes` 运行。本例用 Java 8 已有的 `Paths.get`。上面简写片段用的 `Path.of` 从 JDK 11 开始提供。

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

第一次读取得到“小林”。这两个字的 UTF-8 编码共六个字节，读取器按编码把它们还原成字符，再把行末的换行符去掉。第二次读，两个换行之间没有内容，所以得到长度为零的字符串。它仍是一个字符串，能通过 `!= null`，随后 `continue` 跳回循环条件。第三次计入 Bo，第四次已经无字可读，得到 `null`。即使最后一行末尾没写换行，Bo 也会被计入。离开 try 时关闭文件，最后输出 2。

做两个对照。清空文件再运行，第一次就读到末尾，输出 0。把文件改名再运行，打开失败，直接进入 catch，打印“导入失败”并返回。若读第三行时才出现 I/O 错误，已打开的资源先尝试关闭，随后进入 catch。把成功输出放在 try 之后并让失败分支返回，可以避免把中途累加的 1 当成完整统计。若每读一行就写数据库，关闭文件也撤不回已写的行，还要另行考虑事务。

## 序列化在跨越什么边界

序列化把结构化数据编码成字节或文本，以便存储、传输和恢复；它必须处理字段、类型、版本与信任边界。不要把“对象保存到文件”理解为复制内存布局。Java 原生反序列化不可信数据有额外安全风险，外部接口常使用明确 schema 的 JSON 或其他协议，并验证大小、字段和权限。

## 反射与动态代理

反射在运行时读取类的元数据、查找方法并调用。代理则在调用目标前后插入行为，例如日志和事务。它们能减少重复代码，但不会自动突破模块和访问控制。泛型信息的擦除、方法签名、异常包装和运行时检查都可能影响调用。先写普通接口调用，再比较代理添加的那一层，容易理解框架为什么需要它。

## 自检与推演

若文件读取成功但后续解析失败，资源还会关闭吗？上例的 try-with-resources 会关闭。若你捕获异常后只返回空列表，调用方还能区分“文件真为空”和“读取失败”吗？为这两种结果设计不同的返回或错误路径，再去阅读原文异常处理和 I/O 问答。

## 延伸核对

参考菜鸟教程的[文件与 I/O](https://www.runoob.com/java/java-files-io.html)和[异常处理](https://www.runoob.com/java/java-exceptions.html)。

[dev.java：异常](https://dev.java/learn/exceptions/) · [Java I/O 学习入口](https://dev.java/learn/java-io/)
