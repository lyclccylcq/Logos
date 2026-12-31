# JVM 栈帧、堆对象与引用

## 基本原理

栈按后进先出的顺序存取数据。每个线程都有自己的 JVM 栈，用来记录正在执行、尚未返回的方法调用。每次方法调用都会创建一个栈帧，保存这次调用的局部变量表、操作数栈等信息。栈帧后进先出（LIFO）。在 JVM 抽象模型中，类实例和数组分配在各线程共享的堆上，局部变量可以保存指向它们的引用。

## 看调用和返回顺序

```java program
class Frames {
    static void update(int[] a) { a[0]++; }
    static int mainExample() {
        int[] a = {3};
        update(a);
        return a[0];
    }
    public static void main(String[] args) {
        System.out.println(mainExample());
    }
}
```

输出 `4`。进入 `update` 时，栈底到栈顶依次是 `main`、`mainExample`、`update`。后两个栈帧各保存一份引用，指向同一个数组。`update` 返回后，它的栈帧退出，数组仍可通过调用方访问。

## 看字节码里的值

用 `javap -c Frames` 查看编译结果。局部变量表保存参数和变量，操作数栈暂存运算用的值。以整数加法为例，`iadd` 从当前帧的操作数栈弹出两个整数，把和压回同一栈中。

每个线程还有独立的程序计数器。类元数据属于方法区的范畴，HotSpot 使用元空间存储许多这类信息。实际运行时，JIT 还可能通过逃逸分析消除对象分配。

## 名字里有 final 会怎样

在本例的 mainExample 方法里，给数组引用加上 final 不会要求 JVM 把局部变量搬到堆里。引用保存在方法帧的局部变量表等逻辑位置，被它指向的数组和局部引用要分开画。JIT 指运行时把热点字节码编译成本机指令的机制，实际机器上可能连中间变量都省掉。先按规范推理，再讨论具体优化。

## 延伸核对

[JVMS：运行时数据区与栈帧](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html) · [Java 语言规范：值与变量](https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html)
