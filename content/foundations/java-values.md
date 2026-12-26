# Java 程序的编译、运行与变量

## 源文件、编译器与 JVM

**小案例 · 只打印一个数**　新建 `Hi.java`，写下这个最小程序。

```java
class Hi {
    public static void main(String[] args) {
        System.out.println(7);
    }
}
```

运行 `javac Hi.java` 得到 `Hi.class`，再运行 `java Hi` 才会看到 7。前一步翻译，后一步执行。

**回到收银台**　收银台上有三本单价 12 元的书，怎样让计算机打印出 36？第一步是把这条算式写成一个能运行的程序。运行后，试着改变其中一个数，看看要经过哪些步骤，改动才会出现在屏幕上。

程序是一组让计算机执行的指令。我们写的 `.java` 是源代码；`javac` 把它编译成 `.class` 字节码；JVM（Java 虚拟机）加载字节码并执行。JDK 包含编译、运行和诊断工具。运行时还需要标准类库：它提供字符串、集合、文件等现成功能。不要把 JVM、JDK 和某个 IDE 当作同一个东西。

```java
public class Main {
    public static void main(String[] args) {
        int price = 12;
        int count = 3;
        System.out.println(price * count); // 36
    }
}
```

准备好 JDK 后，先在终端分别运行 `javac -version` 和 `java -version`。两条命令都能显示版本，说明当前终端能找到编译器和运行程序。本组使用传统的类和 main 入口，前几课可在 JDK 8 或更高版本练习。每个完整示例单独放在空目录里，避免几个同名的 Main 互相覆盖。

将代码保存为 `Main.java`，依次执行 `javac Main.java`、`java Main`。程序先给两个变量赋值，再计算乘积，把结果交给输出方法。这就是顺序执行。可以把打印语句再写一遍，此时屏幕上就会出现两行 36。

## main 入口与命令行参数

**小案例 · 给程序传两个词**　运行 `java Echo red blue` 时，入口 `main(String[] args)` 收到两个字符串。在入口里写 `System.out.println(args[0]);` 会打印 `red`。类名 Echo 不占参数位置。

**回到计价程序**　计价程序 Main 在入口里写下 `int price = 12; int count = 3;`，再用 `System.out.println(price * count);` 打印金额，直接运行 `java Main` 就够了。

第一次读程序，可以先找到 `main` 的左花括号，再沿缩进找到配对的右花括号。这是本例启动后要执行的方法体。`class Main` 给装这段代码的类取名。`public` 允许从外部访问这个入口，`static` 让启动器无需先创建一个 Main 对象就能调用它，`void` 表示这次调用不交回一个结果值。屏幕上的 36 是 `println` 写出去的一行文字。即使删除打印语句，乘法的输入仍然可以保存在变量里。

试着只把 12 改成 15，保存后直接运行 `java Main`。在保存 Main.java 的目录里，若没有工具帮你重新编译，看到的依旧是 36。再执行一次 `javac Main.java`，成功后重新运行，才得到 45。现在你有办法区分“算错了”和“运行的还是上一个版本”。

Java 区分大小写。把 `price` 改写成 `Price` 却没有同步修改使用处，编译器会报告找不到对应名字。双斜线后的内容是单行注释，写在这里的 36 只给读者看。把注释改成 99 再编译运行，打印值仍由乘法决定。

入口中的 `String[] args` 可以接收启动时传入的文本。试把打印语句改成 `System.out.println(args.length);`，重新编译后，`java Main` 打印 0，`java Main red blue` 打印 2。等学完数组，再试着用 `args[0]` 取第一个词。没有参数时要先检查长度。

## 类型、值和变量各是什么

**小案例 · 给温度起名字**　温度是 18 度，升温 2 度会打印什么？

```java snippet
int degrees = 18;
System.out.println(degrees + 2);
```

输出 `20`。degrees 是变量名，int 限定它能保存整数，18 是初始值。

**回到单价与数量**　单价用 `int price = 12;` 表示，数量用 `int count = 3;` 表示。两个变量同为整数，含义各自独立。

值是数据本身，例如整数 `12`。变量是程序中有名字、带类型的存储位置，例如 `price`。类型约束可保存的值和可执行的操作。`int`、`long`、`double`、`boolean` 等是基本类型；类、接口和数组对应引用类型。引用值用于指向对象，也可以是 `null`。引用的语言语义不等于程序可以直接操作的物理地址。

```java
int a = 2;
int b = a;
a = 7;
System.out.println(b); // 2：复制的是当时的值
```

赋值不会建立“两个变量永远同步”的关系。`b` 得到 `2` 后，改变 `a` 不会重算 `b`。这个规则也适用于引用：引用赋值复制引用值，两个变量因此可能指向同一个对象。

## 局部变量的初始化

**小案例 · 先领号再报号**　把下面的赋值行遮住，编译器就无法确定要打印哪个号码。

```java snippet
int ticket;
ticket = 8;
System.out.println(ticket);
```

输出 `8`。第一行声明名字，第二行才给它可读取的值。

**回到乘法**　设单价 `int price = 12;`，本数 `int count = 3;`。算式 `price * count` 会读取两个局部变量。

把本数的声明 `int count = 3;` 改成 `int count;`，再编译。此时编译器知道 count 可以保存整数，但执行到乘法时还不知道读到的会是几。局部变量在使用前必须明确赋值。在乘法前单独插入 `count = 3;` 就能重新编译通过。

## 自检与推演

**在打印前写 `int total = price * count;`，再执行 `price = 15;`，最后打印 total。结果是多少？** 假设初始单价仍为 12，total 得到的是当时的乘积 36。要得到 45，需要在新单价生效后重新计算。可以把两句交换位置验证。

**单价 13 元，第三本只收一半，一共要收多少？** 前两本 26 元，最后一本 6.5 元。下一课从这个小数出发，选择能保存金额和数量的数据类型。

## 延伸核对

参考菜鸟教程的 [Java 教程](https://www.runoob.com/java/java-tutorial.html)与[基础语法](https://www.runoob.com/java/java-basic-syntax.html)。

[Java 语言规范：类型、值和变量](https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html) · [dev.java：语言基础](https://dev.java/learn/language-basics/)
