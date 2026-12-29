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

## 延伸核对

[DataOutputStream 的写入格式](https://docs.oracle.com/javase/8/docs/api/java/io/DataOutputStream.html) · [DataInputStream](https://docs.oracle.com/javase/8/docs/api/java/io/DataInputStream.html)
