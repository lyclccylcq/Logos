# 原子性、可见性、有序性与 happens-before

## 从一次丢失更新理解原子性

共享变量 `count++` 看起来是一行代码，逻辑上却包含读取、加一、写回。两个线程都先读到 `0`，分别算出 `1` 再写回，最终值可能是 `1`，而不是预期的 `2`。原子性要求相关操作作为不可分割的整体对其他线程可见，一行 Java 源码不自动具备这个性质。

```text
线程 A：读取 0 ── 计算 1 ───────── 写入 1
线程 B：    读取 0 ── 计算 1 ── 写入 1
```

解决办法可以是围绕共享更新使用同一把锁，或使用提供原子更新的类型，例如 `AtomicInteger.incrementAndGet()`。不要仅给 `count` 加 `volatile` 就认为复合更新不会丢失。

## 可见性与有序性在问什么

一个线程已写入的数据，另一个线程按什么规则能够观察到？这涉及可见性。编译器与处理器可以在满足语言约束时调整执行方式；跨线程是否允许观察到某种先后关系，涉及有序性。Java 内存模型不是要求人们把每个变量都画成“主内存 + 线程工作内存”的物理副本，而是规定哪些执行结果被允许。

```java
class Message {
    int data;
    volatile boolean ready;
    void publish() { data = 42; ready = true; }
    int read() { return ready ? data : -1; }
}
```

在对象已被安全共享、没有其他写入干扰的前提下，读取线程观察到发布者写入的 `ready = true` 后，也能看到该写入之前的 `data = 42`。这里 `volatile` 用于发布信号，而不是把整个对象的所有操作都变成原子事务。

## happens-before 是推理关系

它描述一个动作的效果对另一个动作的可见性与顺序约束，不能仅凭钟表上“看起来先发生”建立。例如同一线程中的程序次序、对同一监视器的解锁与后续加锁、volatile 写与后续相关读，以及线程启动和结束等待中的规则，都可以用于建立关系；还可以通过传递性连接起来。

没有建立关系不等于一定读错，而是你不能依赖恰好某次运行观察到的结果证明正确。并发错误可能运行一千次都不出现，随后在另一个 JVM 或负载下发生。

## 自检与推演

把例子中的 `ready` 改成普通字段后，为什么“在我电脑上总是 42”不足以证明代码正确？再说明：两线程都使用 `AtomicInteger` 更新计数，能否自动保证旁边一个 `ArrayList` 的操作也安全？答案是否定的，同步保证有明确范围。

## 延伸核对

[Java 内存模型与同步规则](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html) · [java.util.concurrent 原子类](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/package-summary.html)
