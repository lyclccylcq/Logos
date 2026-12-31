# Java 程序的编译、运行与变量

## 基本原理

Java 是一种编程语言。JDK 是编写和运行 Java 程序的开发工具包，JVM 是执行字节码的虚拟机。Java 源文件以 `.java` 结尾。JDK 中的 `javac` 把源码编译成 `.class` 字节码，`java` 启动 JVM 加载类并执行入口方法。修改源码后要重新编译，才能运行新版本。

## 开发工具和执行环境各负责什么

假设手上有 Hello.java 和 Hello.class。前者是源码，后者是编译后的类文件。javac 负责从第一份得到第二份，JVM 执行的则是字节码。能执行已有类文件，不代表当前环境也有编译器。

下文以 JDK 21 的常规编译流程为例。看代码时先找 main，再跟踪变量的值。所有结果都在正文给出。

## 声明和初始化变量

变量是有名字和类型的存储位置。声明时写出类型和名字，第一次给它值叫初始化。`int` 等基本类型直接保存数字等值，引用类型的变量可以保存指向对象的引用。

这段程序的源文件叫 Hello.java。先想想，变量 copy 会跟着 n 一起改变吗？

```java program
class Hello {
    public static void main(String[] args) {
        int n = 3;
        int copy = n;
        n = n + 2;
        System.out.println(copy + " " + n);
    }
}
```

输出 `3 5`。`int` 声明整数类型，`n` 是变量名，`3` 是初始值。`copy` 保存赋值时的数字。给 `n` 重新赋值不会改动 `copy`。方法内的局部变量必须先赋值才能读取。

## 编译与运行

这两行分别表示编译源码与按类名启动。第一行带文件扩展名，第二行给的是类名。

```sh
javac Hello.java
java Hello
```

`public` 允许外部访问，`static` 表示无需先创建对象，`void` 表示没有返回值。用 `java Hello A` 启动时，`args` 数组的第一个元素是字符串 `"A"`。`System.out.println` 打印一行，`//` 后面是单行注释。

## 先分清文件名与类名

比较 Hello.java 和 Hello.class。第一份是你写的文字，第二份才是这次编译的产物。改成 `int n = 4;` 后只运行 `java Hello` 仍可能看到旧结果。重新编译后再运行，应看到 `4 6`。输入 `java Hello.class` 会把文件名错当成类名。

## 延伸核对

参考菜鸟教程的 [Java 教程](https://www.runoob.com/java/java-tutorial.html)与[基础语法](https://www.runoob.com/java/java-basic-syntax.html)。

[Java 语言规范：类型、值和变量](https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html) · [dev.java：语言基础](https://dev.java/learn/language-basics/)
