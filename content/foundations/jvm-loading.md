# class 文件怎样变成可使用的类

## 从“文件”到“运行中的类型”

编译器生成的 class 文件记录字节码、字段、方法等信息，运行时的类则是 JVM 能用来创建对象、调用方法的类型。类加载器负责从文件、JAR 或其他来源取得类的二进制表示。类身份不仅由类名决定，还与定义它的类加载器有关：两个加载器分别定义同名类，运行时不一定被当作同一个类型。

## 加载、链接、初始化是不同工作

加载建立运行时的类表示。链接包括校验、准备和解析等工作：校验检查格式及类型约束，准备为静态字段建立相应存储和默认值，解析将符号引用转为可用的运行时关联。初始化执行类初始化逻辑，包括静态字段的显式初始化表达式和静态代码块。实际实现可以延迟部分解析，不要把课堂步骤误认为每条引用必须在第一次使用前全部解析完。

```java
class Config {
    static int port = init();
    static int init() {
        System.out.println("initializing");
        return 8080;
    }
}
System.out.println(Config.port);
```

首次主动使用这里的非编译期常量静态字段时，需要初始化 `Config`，因此先输出初始化信息再读到 `8080`。再次读取不会每次重做同一个类的初始化。常量内联、数组类型和反射操作又有各自规则，读原文问题时要看触发条件，而不是把“提到类名”都当成初始化。

## 做一次只改库、不改调用者的实验

一个工具把默认端口打印了两遍。升级配置库后，第一行还在显示旧端口。为缩小问题，在空目录创建两个文件。两次读取的字段都写了 `final`，先猜哪次读取会触发打印。

```java
// Config.java
class Config {
    static final int FIXED = 8080;
    static final int LIVE = load();
    static int load() {
        System.out.println("load");
        return 8080;
    }
}
```

```java
// Main.java
class Main {
    public static void main(String[] args) {
        System.out.println(Config.FIXED);
        System.out.println(Config.LIVE);
        System.out.println(Config.LIVE);
    }
}
```

运行 `javac Config.java Main.java` 和 `java Main`，得到 8080、load、8080、8080。第一行引用的是由常量表达式初始化的基本类型常量，编译 Main 时已经把数字放进了调用者。第二行需要真正读字段，JVM 先执行 Config 的初始化，调用 load 取得值。第三行直接读已初始化的字段。

现在把 Config 里的两个 8080 都改成 9090，只运行 `javac Config.java`，再启动 `java Main`。第一行仍然是 8080，后面变成 load、9090、9090。进程已经重启，旧数却没消失。用 `javap -c Main` 找第一处的数字和后两处的 `getstatic`，就能定位旧数保存在谁的文件里。重新编译 Main 再试，第一行才跟着变。由此还可以判断，单凭没看到 load，无法证明 JVM 从未加载过 Config。

## 父加载器委派在解决什么

常见加载器先把请求交给父加载器，再在父加载器无法处理时尝试自行定义，目的是让基础类保持一致，并减少重复定义。委派不是 Java 类继承：父加载器通常是协作关系中的引用。自定义容器可以采用不同策略；线程上下文加载器还常被用来跨越基础框架与应用实现的可见性边界。

理解委派时，可以画出“应用加载器请求 String → 上层查找 → 返回已存在类型”的路径。随后再问：插件若要隔离同名依赖，为何可能使用不同加载器？它们怎样通过共同接口交换数据？这样就能把双亲委派、SPI 与类冲突连成一条线。

## 错误发生在哪个阶段

找不到定义、版本不兼容、符号无法解析、初始化代码抛异常，原因各不相同。某个类“明明在 JAR 中”并不表示当前加载器看得到，也不表示它依赖的其他类都可见。排查时记录类名、加载器、来源 JAR、JDK 版本和最早的异常链，不要只反复重新打包。

## 自检与推演

设计两个插件，分别包含同名但版本不同的类。如果它们通过应用层统一接口返回对象，哪些类型必须由共同加载器定义？先回答这个问题，再阅读原文中委派被改变、SPI 和类加载边界的问答。

共同接口和穿过接口、需要双方按同一类型解释的参数及返回类型，应共享同一份类型定义。比如接口返回 `Report`，若插件带了自己的 Report 且独立定义它，两边即使看到相同的全名，也可能无法完成链接或类型转换。只在插件内部使用的解析器则可各自隔离。

## 延伸核对

[JVMS：加载、链接与初始化](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-5.html) · [ClassLoader API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ClassLoader.html)
