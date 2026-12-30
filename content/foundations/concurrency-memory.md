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

## 延伸核对

[Java 内存模型与同步规则](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html) · [java.util.concurrent 原子类](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/package-summary.html)
