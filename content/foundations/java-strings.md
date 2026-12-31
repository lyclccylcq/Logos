# 字面量、字符串身份与 Unicode

## 基本原理

字符串是对象。字面量和字符串常量表达式可以复用常量池中的对象。`==` 比较引用身份，`equals` 比较 String 的内容。两种问题不一定得到同一个答案。

## 给同一段文字创建不同对象

```java snippet
String a = "AB";
String b = "A" + "B";
String c = new String(a);
System.out.println((a == b) + " " + (a == c) + " " + a.equals(c));
```

输出 `true false true`。这里两段字面量在编译时已能拼成常量。显式 new 创建另一对象，内容相同。运行期间拼接变量时不要靠引用相同判断结果，也不能照着加号个数猜创建了几个对象。String 是 final 类，不能继承。

## 同一段文字有几种长度

```java snippet
String s = "A😀";
System.out.println(s.length() + " " + s.codePointCount(0, s.length()));
```

输出 `3 2`。A 占一个 UTF-16 代码单元，笑脸占两个，一个 char 放不下这个笑脸。`"中"` 占一个代码单元。字符串的 `length()` 返回代码单元数，拆分时注意不要切开一对代理项。

把第一行改为 `String s = "𠀀";` 再运行。这也是一个汉字，但输出 `2 1`。它在补充平面，需要两个 UTF-16 代码单元。单个 char 只能保存一个代码单元。换成 `"中"` 则得到 `1 1`。判断能否放进 char 要看具体字符。

## 数引用、数求值、数池中对象

String 是引用类型。基本类型一共八种，分别为 byte、short、int、long、float、double、char、boolean。字符串字面量虽然能直接写在代码里，变量仍然保存引用。

按三个问题检查 `new String("AB")`。这次显式 new 在正常求值时创建一个新的 String。它使用的字面量可能已经对应池中的对象。若问运行到此之前整个程序已经装入多少个字符串，还需要知道加载和复用情况。把四个字面量用加号连接，能在编译期折叠成一个常量，不用挨个给加号分配中间对象。

运行时拼接后把新结果赋给同一变量，原对象内容仍然不变。若有另一个变量保存旧引用，它读到的仍是旧字符串。

[字符串字面量](https://docs.oracle.com/javase/specs/jls/se21/html/jls-3.html#jls-3.10.5) · [String 的编码](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html)

## 让两个人观察同一段文本

把 a 和 b 都指向文本 A。对 a 拼接 B 并赋回 a，这时 b 仍然读到 A。改成让 a 与 b 都指向一个内容为 A 的 StringBuffer，调用 a.append("B") 后，b.toString() 也得到 AB，两人原来拿到的就是同一可变对象。

一个线程构建长文本时可用 StringBuilder。独立打印 a.toString()，再追加 C，之前保存的那个 String 仍然是 AB。StringBuffer 的许多方法会同步一次操作，但若要连续写标题、换行和正文，不希望其他线程插入，就要让各方共同保护整段，或各自构建完整文本再交给一个写入者。

[StringBuffer 的同步范围](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuffer.html) · [StringBuilder 的用法](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuilder.html)

## 延伸核对

[JDK 21 · String](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html) · [字符串字面量](https://docs.oracle.com/javase/specs/jls/se21/html/jls-3.html#jls-3.10.5)
