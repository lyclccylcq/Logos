# Java 程序的编译、运行与变量

## 基本原理

Java 是一种编程语言。JDK 是编写和运行 Java 程序的开发工具包，JVM 是执行字节码的虚拟机。Java 源文件以 `.java` 结尾。JDK 中的 `javac` 把源码编译成 `.class` 字节码，`java` 启动 JVM 加载类并执行入口方法。修改源码后要重新编译，才能运行新版本。

## 第一次运行前

从 [Temurin 安装说明](https://adoptium.net/installation/) 选择与系统和芯片匹配的 **JDK 21** 安装包。Windows 可使用 MSI，macOS 可使用 PKG，Linux 按发行版选择软件包。安装后重新开终端，分别运行 `java -version` 和 `javac -version`。两者都应报告 21。只找到 java 时，检查是否只装了运行环境，或终端的 PATH 还指向旧目录。

新建一个空练习目录，在目录里创建 UTF-8 纯文本文件。不会切换目录时，先做[文件与命令练习](#/library/read-foundation-os-files)。本课程的“运行完整文件”包含导入、类声明和入口，适合直接下载运行。Java 8 的片段也可以用 JDK 21 学习。涉及版本差异时按课程或题前校正单独核对。

## 声明和初始化变量

变量是有名字和类型的存储位置。声明时写出类型和名字，第一次给它值叫初始化。`int` 等基本类型直接保存数字等值，引用类型的变量可以保存指向对象的引用。

把下面的代码保存为 `Hello.java`，文件名与类名的大小写保持一致。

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

在文件所在目录执行以下命令。

```sh
javac Hello.java
java Hello
```

`public` 允许外部访问，`static` 表示无需先创建对象，`void` 表示没有返回值。用 `java Hello A` 启动时，`args` 数组的第一个元素是字符串 `"A"`。`System.out.println` 打印一行，`//` 后面是单行注释。

## 先分清文件名与类名

在运行过 Hello 的目录中，找出 Hello.java 和 Hello.class。第一份是你写的文字，第二份才是这次编译的产物。改成 `int n = 4;` 后只运行 `java Hello` 仍可能看到旧结果。重新编译后再运行，应看到 `4 6`。输入 `java Hello.class` 会把文件名错当成类名。

## 延伸核对

参考菜鸟教程的 [Java 教程](https://www.runoob.com/java/java-tutorial.html)与[基础语法](https://www.runoob.com/java/java-basic-syntax.html)。

[Java 语言规范：类型、值和变量](https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html) · [dev.java：语言基础](https://dev.java/learn/language-basics/)
