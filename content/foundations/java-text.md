# String 与 StringBuilder

## 基本原理

字符串是一段按顺序排列的文本。Java 用 `String` 保存字符串，对象创建后内容固定，这个特性叫不可变性。调用 `trim()`、`replace()` 等方法时，要接住返回值。`StringBuilder` 可以直接修改自身，适合连续拼接。

## 初始化和修改

```java snippet
String s = " A ";
StringBuilder b = new StringBuilder(s.trim());
String first = b.toString();
b.append("B");
System.out.println("[" + s + "] " + first + " " + b);
```

输出 `[ A ] A AB`。`trim()` 返回去掉两端空格的字符串，原来的 `s` 仍带空格。`toString()` 保存了当时的内容，后续 `append` 只改变 `b`。从空内容开始可以写 `new StringBuilder()`。

## String 常用方法

设 `String s = "abc";`，下标从 0 开始，按 UTF-16 代码单元计数。

| 调用 | 作用 | 结果 |
| --- | --- | --- |
| `s.length()` | 取长度 | `3` |
| `s.isEmpty()` | 判断长度是否为零 | `false` |
| `s.charAt(1)` | 取下标 1 的字符 | `'b'` |
| `s.indexOf("x")` | 查首次出现位置 | `-1`，未找到 |
| `s.substring(0, 2)` | 从 0 取到 2 之前 | `"ab"` |
| `s.equals("abc")` | 比较内容 | `true` |
| `s.replace("a", "A")` | 替换文字 | `"Abc"` |

比较字符串内容用 `equals`，`==` 比较两个引用是否指向同一个对象。`Integer.parseInt("12")` 把数字文本转成整数 12。

## 切分与拼接

`"A,B,".split(",")` 默认丢弃末尾空字段。用 `split(",", -1)` 会得到 `["A", "B", ""]`。分隔符是正则表达式，按英文句点切分写 `split("\\.")`。

对内容为 `"AB"` 的 `StringBuilder`，`insert(1, "X")` 得到 `"AXB"`，接着 `delete(1, 2)` 删去 X，再用 `toString()` 取回字符串。

需要从多行文本逐行读取时，可创建 `java.util.Scanner in = new java.util.Scanner(text);`。先用 `in.hasNextLine()` 判断是否还有一行，再用 `in.nextLine()` 读取。

## 延伸核对

参考菜鸟教程的 [String 类](https://www.runoob.com/java/java-string.html)、[split 方法](https://www.runoob.com/java/java-string-split.html)与 [StringBuilder](https://www.runoob.com/java/java-stringbuffer.html)。核对 [Scanner 的读取方法](https://docs.oracle.com/javase/8/docs/api/java/util/Scanner.html)。
