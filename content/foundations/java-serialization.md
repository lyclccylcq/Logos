# 序列化与反序列化

## 给数据约定一种格式

**小案例 · 保存一个坐标**　约定先写横坐标再写纵坐标。点 (2, 7) 写成 `2,7`，按相同顺序读取才能还原它。读反了会得到另一个完全合法的点 (7, 2)，程序未必报错。

**回到销售记录**　读一行文件可以得到字符串。要把一条销售记录留给明天的程序。其中书号是文本，册数是整数。明天重新启动时，内存里的对象已经不存在。要恢复同样的信息，需要今天的写入者和明天的读取者约定同一套格式。

把对象中需要保存的状态按约定编码成字节或文本，叫序列化。按同一套规则解释这些数据并恢复状态，叫反序列化。先写出我们自己的第一版格式。

| 顺序 | 要保存的值 | 写入方法 | 对应读取方法 |
| --- | --- | --- | --- |
| 1 | 版本号 1 | writeInt | readInt |
| 2 | 书号 A17 | writeUTF | readUTF |
| 3 | 册数 2 | writeInt | readInt |

`writeInt` 固定写四个字节。`writeUTF` 会先写入两个字节表示后续编码数据的长度，后面使用 Java 的修改版 UTF-8。这里 A17 只包含三个 ASCII 字符，占三个数据字节。整条记录的长度是 `4 + 2 + 3 + 4 = 13` 字节。它不等同于把 A17 直接保存成一个普通文本文件。

## 在内存里完整往返一次

**小案例 · 把整数装进字节数组**　不读写磁盘也能试一次保存和恢复。

```java snippet
ByteArrayOutputStream buf = new ByteArrayOutputStream();
new DataOutputStream(buf).writeInt(42);
DataInputStream in = new DataInputStream(new ByteArrayInputStream(buf.toByteArray()));
System.out.println(buf.size() + " " + in.readInt());
```

输出 `4 42`。writeInt 写出四个字节，readInt 按相同顺序把它们还原为 42。（需导入 `java.io.*`）

**回到一笔销售**　依次写入版本号 1、书号 A17、册数 2，再按相同顺序读回，核对字段和值。

为排除文件路径的影响，先用内存里的字节数组暂存结果。将程序保存为 `SaleFormat.java`，运行 `javac SaleFormat.java` 和 `java SaleFormat`。

```java
import java.io.*;

public class SaleFormat {
    public static void main(String[] args) throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (DataOutputStream out = new DataOutputStream(bytes)) {
            out.writeInt(1);
            out.writeUTF("A17");
            out.writeInt(2);
        }

        byte[] saved = bytes.toByteArray();
        System.out.println(saved.length);
        try (DataInputStream in = new DataInputStream(
                new ByteArrayInputStream(saved))) {
            int version = in.readInt();
            if (version != 1) throw new IOException("Unknown version");
            String code = in.readUTF();
            int count = in.readInt();
            System.out.println(code + " " + count);
        }
    }
}
```

第一行输出 `13`，第二行输出 `A17 2`。读取器只拿到一串字节，没有变量名告诉它哪个字段叫 count。每读完一个值，当前位置就移到了下一个字段的起点。把字节数组存到文件再原样读回来，解释字段的步骤仍然相同。

## 为什么要保留版本号

**小案例 · 日期少了一栏**　旧格式 `1,3,5` 的首位 1 代表版本，后两位是月和日。新版 `2,2026,3,5` 增加年份。先查首位，旧程序就能在把 2026 当作月份之前停止。

**回到销售格式**　第一版顺序为版本号、书号、册数，读取端只认识版本 1。

第二版如果在书号之前多写一个整数，第一版程序依旧会把接下来的两个字节当作文本长度，后面的边界也会跟着错。先读版本再选对应规则，可以在读错之前拒绝不认识的格式。即使用带字段名的 JSON，也要约定单位、必填项以及缺失字段如何处理。

Java 还提供了 `Serializable` 与对象流来保存对象状态。本例显式选择字段和顺序，方便逐字节检查读写双方的约定。

## 自检与推演

**书号改成 A170，册数改成 200，记录长度是多少？** 文本多一个字节。册数仍用固定四字节的 int，结果为 14。可以先在纸上算长度，再只改两行写入语句验证。

## 延伸核对

[DataOutputStream 的写入格式](https://docs.oracle.com/javase/8/docs/api/java/io/DataOutputStream.html) · [DataInputStream](https://docs.oracle.com/javase/8/docs/api/java/io/DataInputStream.html)
