# 序列化与反序列化

## 基本原理

序列化把数据按约定的格式转换成字节，反序列化按相同格式还原。读写两端要约定字段次序、类型和版本。文件和网络都可以传递这些字节。

## 创建输入输出流

`ByteArrayOutputStream` 把字节保存在内存里。用 `DataOutputStream` 包装它可以按类型写入，再用 `DataInputStream` 读取。

```java snippet
ByteArrayOutputStream bytes = new ByteArrayOutputStream();
DataOutputStream out = new DataOutputStream(bytes);
out.writeInt(1);
out.writeUTF("A");
byte[] data = bytes.toByteArray();
DataInputStream in = new DataInputStream(new ByteArrayInputStream(data));
System.out.println(in.readInt() + " " + in.readUTF());
```

输出 `1 A`。第一个字段是整数版本号，第二个字段是字符串。用内存流即可验证一次往返。（需导入 `java.io.*`）

## 常用读写方法

| 写入 | 读取 | 格式 |
| --- | --- | --- |
| `writeInt` | `readInt` | 固定 4 字节 |
| `writeLong` | `readLong` | 固定 8 字节 |
| `writeUTF` | `readUTF` | 2 字节长度前缀加修改版 UTF-8 数据 |

读取时先检查版本号，再按该版本的次序读取后续字段。遇到未知版本应明确报告不支持。少读或错读一个字段，后续读取的起点也可能随之错位。

## 对比 Java 的对象序列化

上面演示的是手工约定字段布局。如果使用 Java 内置 ObjectOutputStream 写普通业务对象，类通常要实现 Serializable 标记接口。默认机制会处理对象图里的非静态、非 transient 实例字段。被引用的对象也要能按规则写出。serialVersionUID 用于检查序列化版本兼容性。不要把不受信任的输入直接交给对象反序列化。

[JDK 21 · Serializable](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/Serializable.html)

## 让对象在内存里往返一次

下载 notes-java，编译 Archive.java 并运行 `java Archive`。Note 实现 Serializable，标题为 A，预览为 draft。先创建对象输出流写入本程序的字节数组，再用对象输入流读回这一份数据。预期得到 A null 和 false。

标题随默认机制保存。预览带 transient 标记，未写入，读回时是 null。此例不会靠 Note 中的字段初始化语句再次填上 draft。最后的 false 说明还原出的普通对象与原对象身份不同。移除 transient，重新编译后只应改变预览字段。

练习始终只读取自己刚生成的字节。不要替换成下载文件或外部请求中的对象数据。

[Serializable](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/Serializable.html) · [对象输入](https://docs.oracle.com/en/java/javase/21/docs/specs/serialization/input.html)

## 延伸核对

[DataOutputStream 的写入格式](https://docs.oracle.com/javase/8/docs/api/java/io/DataOutputStream.html) · [DataInputStream](https://docs.oracle.com/javase/8/docs/api/java/io/DataInputStream.html)
