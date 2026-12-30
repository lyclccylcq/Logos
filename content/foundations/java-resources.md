# 文件 I/O 与资源关闭

## 基本原理

文件保存字节。I/O 指输入和输出，输入流从文件读取，输出流向文件写入。读写文本要指定字符编码，读写图片等二进制数据则直接使用字节流。`BufferedReader` 先缓冲一批字符，再按需取出，适合逐行读取。

## 准备两份输入

在练习目录保存 UTF-8 文本 `notes.txt`，第一行写“第一行”，第二行写“第二行”。在同一目录启动程序。第二次把文件改成第一行为空，第二行写字，再观察输出。`java.io` 中的类型负责流，`java.nio.file` 中的类型帮助找到文件。完整文件的 main 声明允许把练习中的异常交给调用者报告。

InputStream 和 OutputStream 是字节流的抽象基类，适合图片等原始数据。Reader 与 Writer 是字符流的抽象基类。InputStreamReader 把字节解码为字符，OutputStreamWriter 反向编码，都是两套体系之间的转换器。

## 打开文件

用 `Path path = Paths.get("notes.txt");` 构造相对路径，它从程序的工作目录开始解析。读取失败可能抛出 `IOException`，需要捕获或声明。

```java snippet
Path path = Paths.get("notes.txt");
try (BufferedReader in =
         Files.newBufferedReader(path, StandardCharsets.UTF_8)) {
    System.out.println(in.readLine());
}
```

输出 `第一行`。这里假定工作目录下有 UTF-8 文件 `notes.txt`，首行内容是“第一行”。离开 `try` 时会自动关闭已打开的读取器，读取中途抛出异常也会尝试关闭。（需导入 `java.nio.file.*`、`java.nio.charset.*`、`java.io.*`）

## 读取和写入

- `readLine()` 读取一行并去掉换行符。空行得到 `""`，文件末尾得到 `null`。逐行读取可写 `String line; while ((line = in.readLine()) != null) { System.out.println(line); }`。
- `Files.newBufferedWriter(path, StandardCharsets.UTF_8)` 默认创建文件或清空已有文件后写入。要追加内容，传入 `StandardOpenOption.CREATE` 和 `StandardOpenOption.APPEND`。
- 写入器的 `write("A")` 写字符，`newLine()` 换行，`flush()` 刷出缓冲数据，`close()` 关闭资源。也可用相同的 `try` 写法自动关闭。

## 延伸核对

参考菜鸟教程的[文件与 I/O](https://www.runoob.com/java/java-files-io.html)和[异常处理](https://www.runoob.com/java/java-exceptions.html)。

[dev.java：异常](https://dev.java/learn/exceptions/) · [Java I/O 学习入口](https://dev.java/learn/java-io/)
