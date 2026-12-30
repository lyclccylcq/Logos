# 基本数据类型与类型转换

## 基本原理

变量的类型决定能保存的值和允许的运算。写在代码里的值叫字面量，例如 `3` 是整数，`3.0` 是浮点数。算式先按操作数的类型求值，再把结果赋给左边的变量。`final` 修饰的变量只能赋值一次。

## 声明与初始化

| 类型 | 用途 | 初始化 |
| --- | --- | --- |
| `byte`、`short` | 8 位、16 位有符号整数 | `byte a = 1;`、`short b = 2;` |
| `int`、`long` | 32 位、64 位有符号整数 | `int n = 3;`、`long m = 4L;` |
| `float`、`double` | 单精度、双精度浮点数 | `float x = 1.5f;`、`double y = 2.5;` |
| `char` | 一个 UTF-16 代码单元 | `char c = 'A';` |
| `boolean` | 真假 | `boolean ok = true;` |

## 从上一课切换到短代码

展开下面的“运行完整文件”，下载 `JavaNumbers1.java`，按给出的命令运行。也可以保留上节 Hello 的类声明、main 那一行和末尾两层花括号，只把 main 里原来的四行替换为下方四行，继续编译并运行 Hello。两种方法选一种即可。

## 转换与运算

```java snippet
int n = 13;
double a = n / 2;
double b = (double) n / 2;
System.out.println(a + " " + b);
```

输出 `6.0 6.5`。两个整数相除时商向零截断。先把一个操作数转成 `double` 就能保留小数。`13 % 2` 的余数是 1。

`byte`、`short` 参与普通加法时会提升到 `int`。把大范围类型强转成小范围类型可能丢失信息。算 `50000 * 50000` 会超出 `int` 上限，写 `50000L * 50000` 才能从乘法开始就用 `long`。

## 分清声明位置与转换时机

类中的整数字段和新建整数数组的元素会自动从 0 开始，包装类型 Integer 的字段初值是 null。方法里的局部变量必须在使用前确定已赋值。试着把示例第一行换成 `int n;`，编译器会先拦住后面的读取。

对 `short s = 1;`，`s = s + 1;` 的右边已经提升为 int，通常需要显式转换。`s += 1;` 自带回到左侧类型的转换，不代表不会溢出。把初值改成 32767，再加一会得到 −32768。

## 延伸核对

参考菜鸟教程的[基本数据类型](https://www.runoob.com/java/java-basic-datatypes.html)、[变量类型](https://www.runoob.com/java/java-variable-types.html)和[运算符](https://www.runoob.com/java/java-operators.html)。数值提升与溢出可对照 [Java 语言规范的数值类型](https://docs.oracle.com/javase/specs/jls/se8/html/jls-4.html#jls-4.2)。
