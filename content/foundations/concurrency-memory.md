# 原子性、可见性与有序性

## 基本原理

原子性关心一组操作能否被其他线程插入，可见性关心一个线程的写入何时能被另一个线程看到，有序性关心哪些先后关系可以依赖。Java 内存模型用 happens-before 关系描述可见性和顺序保证。

## 共享计数器

`n++` 包含读取、加一、写回。两个线程若都读到 0，就可能都写回 1。把字段声明为 `volatile` 仍不能使这三步成为一次原子操作。

```java snippet
AtomicInteger n = new AtomicInteger(0);
int before = n.getAndIncrement();
int after = n.incrementAndGet();
System.out.println(before + " " + after);
```

输出 `0 2`。两个方法都原子地加一，前者返回旧值，后者返回新值。（需导入 `java.util.concurrent.atomic.*`）

## 选择同步方式

- 发布一个状态标记可用 `volatile boolean ready;`。写线程先写数据，再设 `ready = true`。读线程读到这次标记后，才能据此使用在它之前写好的数据。
- 一起修改多个关联字段时，让读写方用同一把锁。释放监视器先于后续对同一监视器的成功加锁。
- 在 `start()` 前完成的写入对新线程可见。成功等待线程结束的 `join()` 返回后，调用者可以读取该线程已完成的写入。

## 同时核对写入次数和最终结果

下载 notes-threads，编译 Four.java 并运行 `java Four`。两个任务各加一千次，另两个各减一千次。四项通过同一个开始信号后各自更新共享计数。主线程逐个等待 Future 完成再检查输出。

应得到 updates = 4000, total = 0。若两条相反方向的任务都没执行，最终数也可能为 0，所以要再核对更新次数和异常。将最后一个步长改为正一，次数仍为 4000，总数却变成 2000，原检查将失败。

本例两个计数各自原子，执行中间读取并不保证它们是同一瞬间的一对结果。这里等四个任务都完成才验收。如果业务需要其他线程随时读到一致的一对值，应另选共同保护整个操作的办法。

[AtomicInteger](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html)

## 刻意让两个人都看见零

运行 notes-threads 的 Lost.java。先只看 add 里的三句话。读出 split 保存在各自的 before，等双方读完，再分别把自己的 before 加一写回。中间的 CountDownLatch 是一道门，初值 2。每到一人报到一次，到齐才放行。程序设置五秒保护，超时要先查任务是否都能启动。

| 时刻 | 甲 | 乙 | 共享的 split |
| --- | --- | --- | --- |
| 都到门口 | 读到 0 | 读到 0 | 0 |
| 其中一人先写，假设是甲 | 写 0 + 1 | 手里仍是 0 | 1 |
| 另一人再写 | 已写完 | 也写 0 + 1 | 1 |

因此第一行是 read 0 0。字段有 volatile，问题仍会发生。whole 采用一次原子加一，第二行得到 separate 1 whole 2。这个程序特意安排了先读后写的顺序，证明更新有可能丢。平时偶尔跑出 2 不能排除这种顺序。

## 用先后关系解释一次发布

甲先把正文改成 A，再把同一个 volatile 标记设为 true。乙读到这次 true 后才打开正文。在没有其他写入的前提下，可以靠同一线程中的程序顺序和这一对写读，把两边连起来。把甲的两步倒过来，正文就可能还没写完。不要把这个保证背成固定次数的物理读盘、缓存刷新或一条特定的处理器指令。

只要线程还在共享同一个可修改的对象，把引用放入不同的局部变量也不隔离对象。相反，构造后不再改、按正确方式交付的对象可以安全共享。先标出共享状态，再检查读写协议。

[Java 内存模型](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.5)

## 延伸核对

[Java 内存模型与同步规则](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html) · [java.util.concurrent 原子类](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/package-summary.html)
