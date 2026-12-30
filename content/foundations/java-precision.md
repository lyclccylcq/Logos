# 移位、舍入与超出范围的数字

## 基本原理

固定宽度整数只有有限多个取值。溢出后用更多位去接收已经算错的结果无法补救。金额还要同时考虑小数表示和舍入规则。先决定数值范围与允许误差，再选计算方式。

## 先判断位宽

```java snippet
int x = 3;
System.out.println((x << 2) + " " + Math.round(1.5) + " " + Math.round(-1.5));
```

输出 `12 2 -1`。3 写成二进制是 11，左移两位得到 1100，数值是 12。位宽足够时相当于乘以 4。超出 int 的高位会丢掉。不要由这个等价关系推断运行一定更快。Math.round 取最近整数，恰在中点时向正无穷方向取。

## 从字符串构造大数

```java snippet
BigInteger max = new BigInteger("9223372036854775807");
BigDecimal price = new BigDecimal("0.10");
System.out.println(max.add(BigInteger.ONE) + " " + price.multiply(new BigDecimal("3")));
```

输出 `9223372036854775808 0.30`。前一个结果超过 long 上限。后一个用十进制字符串保留输入的精度，避免先把 0.1 表示成二进制近似值。两种类型的运算都返回新的结果。（需导入 `java.math.*`）

若让你自己设计一个大整数加法，把 999 和 7 右对齐。个位写 6 进 1，十位写 0 进 1，百位写 0 进 1，最后还要多写 1。实际实现会按更大的基数分块，也要处理符号和容量。

## 先问上限，后定计算规则

下载 notes-java。编译 Amounts.java，运行 `java Amounts`。一百亿等于 10000000000，超过 int 的正上限，但仍在 long 范围内。若还要做乘法，两个这样的数相乘等于 1 后接 20 个零，超过 long。这里直接用十进制字符串构造 BigInteger，再用 add、subtract、multiply 或 divide 得到新的整数。整数除法不保存小数。

继续看 share。把 10.00 分给三个人，约定保留两位小数，使用 HALF_UP 舍入，先得到三份 3.33。再减去三份的总和，仍剩 0.01。若要把钱全部分完，还得事先约定这 0.01 给谁。直接要求得到精确的无限循环小数可能触发 ArithmeticException。

程序在人数为 0 时明确报告原因。另试输入空白、非数字、负数和超长数字，列出哪些属于格式错误、哪些需要业务范围限制。任意精度仍需要足够的时间和内存。

[BigDecimal 除法和舍入](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html)

## 延伸核对

[Math · 舍入](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Math.html) · [BigDecimal](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html) · [移位运算](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.19)
