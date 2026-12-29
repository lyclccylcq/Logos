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

## 延伸核对

[Java 内存模型与同步规则](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html) · [java.util.concurrent 原子类](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/package-summary.html)
