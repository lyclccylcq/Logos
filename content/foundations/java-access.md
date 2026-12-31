# 包、顶层类与访问范围

## 基本原理

包用名字把一组相关类型组织在一起。直接定义在文件中的类叫顶层类。在常见的文件系统与 javac 编译方式下，公开的顶层类型必须与文件同名。因而一个源文件至多放一个这样的公开类型，包内可见的顶层类可以有多个。

## 在一个文件里声明两个类

```java program
class Labels {
    public static void main(String[] args) {
        System.out.println(new Helper().name());
    }
}
class Helper {
    String name() { return "A"; }
}
```

输出 `A`。在空目录编译 Labels.java，能看到 Labels.class 和 Helper.class。把两处 `class` 都改成 `public class` 再编译，javac 会提示 Helper 应声明在 Helper.java 中。编译失败后，目录里可能还留着上一次的字节码，先不要运行。

## 跨过包的边界

在两类之前加一行 `package demo;`，重新运行 `javac -d . Labels.java` 和 `java demo.Labels`。前者把类放入 demo 子目录，后者使用完整名字启动。`java.util.List` 中的 java.util 是包名，List 是接口。`import java.util.List;` 写在包声明之后、类型之前，使下文能直接写 List。

| 成员修饰符 | 可以访问的位置 |
| --- | --- |
| private | 同一个顶层类型内部，包括相关嵌套类型 |
| 省略 | 同一包 |
| protected | 同一包，以及满足访问规则的跨包子类 |
| public | 声明类型本身也可访问时，对外公开 |

跨包子类访问受保护的实例成员时，不能通过任意父类对象来读。顶层类自身常用 public 或省略修饰符，不能直接写成 private。把可变字段设为 private，改由方法检查范围，就是把内部状态封装起来。

## 从完整名字找五组常用类型

把最右边的点当成分界，`java.util.List` 表示 java.util 包里的 List 接口。下表每行各有一个类和一个接口，列在一起便于查名字，不表示左边的类一定实现右边的接口。后续课程会实际用到它们。

| 包 | 类和用途 | 接口和用途 |
| --- | --- | --- |
| java.lang | String 保存文本 | Runnable 表示一段可执行操作 |
| java.util | ArrayList 保存有序元素 | List 约定列表操作 |
| java.io | BufferedReader 缓冲读取文本 | Closeable 约定如何关闭 |
| java.nio.file | Files 操作文件 | Path 表示文件路径 |
| java.util.concurrent | CompletableFuture 表示将来完成的结果 | Executor 接收任务 |

声明局部变量时不要写 public 或 private，离开所在代码块后名字就不可见。若从不同父接口继承了两个同名常量，直接写名字可能无法确定是哪一个。用接口名限定，再问这两个常量是否真的表达同一件事。

[JDK 21 的 java.base 包列表](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/module-summary.html)

## 分三遍找编译错误

第一遍看声明。顶层类型、字段和局部变量能写的修饰符不同。类里的字段可以写 `private int n;`，方法里的局部变量只在它的作用域内可用，不能再加 private。抽象方法不带实现，必须留给子类完成。接口中声明的字段隐含 public static final，改写这个字段保存的引用会失败，字段指向的普通数组仍可能允许改单个元素。

第二遍看每个值从哪里来。普通 int 实例字段有默认值 0。没有初始化器的 final 实例字段，要在每条能正常结束构造的路径上恰好赋值一次。final 形参在方法入口已有值，不能在方法内重新赋值。读取局部变量也要先明确赋值。静态方法没有隐含的当前对象。

第三遍看名字和接收者。先把有冲突的常量写全类型名，再检查是类还是对象在接收方法调用。在前面的 Labels 文件中每次只引入一种错误，执行 javac，读第一条诊断并修好，再试下一种。编译失败后不要用旧的 class 输出证明源码没问题。

[Java 字段规则](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.3) · [接口字段](https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html#jls-9.3)

## 编译成功之后还要看入口

在解压后的 notes-java 目录，用 JDK 21 的常规模式执行 `javac -encoding UTF-8 Hidden.java`，会得到 Entry.class。文件中的顶层类 Entry 没有 public，普通文件编译允许这一点。再运行 `java Entry`。这次提示入口不合要求，因为它的 main 是 private。把 main 的 private 改成 public，保存，重新编译再运行，就能看到 opened。类和它的方法有各自的访问范围。

再看 Checks.java。只读开头的 11 组短代码，设想每个字符串单独放进 Trial.java。第 5 组把数组当作装着数字的盒子，final 固定了手里的引用。重新指向另一个盒子会出错，改变盒子里的一个数字仍可能成功。第 7 组给构造方法传 false，看看哪条路径没给 n 赋值。第 10 组中父类和接口都声明 n，`super.n` 和 `Key.n` 能分别指定它们。

运行工程给出的两行命令。每组先输出编译失败 false，再输出成功 true。可把第 1 组右边的分号改成一对花括号。abstract 声明不允许方法体，空花括号也算方法体，因此第一行会变成两个 false，检查器会停在此处。改回分号再验证。

[JDK 21 启动命令](https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html) · [变量的初始值](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.5) · [方法修饰符](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4.3)

## 延伸核对

[JLS 21 · 包与编译单元](https://docs.oracle.com/javase/specs/jls/se21/html/jls-7.html) · [访问控制](https://docs.oracle.com/javase/specs/jls/se21/html/jls-6.html#jls-6.6)
