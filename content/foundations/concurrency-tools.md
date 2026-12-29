# 线程协作工具与任务隔离

## 基本原理

线程协作是让多个任务按约定的条件交接数据或继续运行。选择工具时先判断需要共享什么。`CountDownLatch` 记录还差几次完成，`Semaphore` 管理可重复使用的许可，`BlockingQueue` 传递元素。`ThreadLocal` 让每个线程保存自己的值。

## 初始化与常用方法

前三种工具在 `java.util.concurrent` 包中。参与同一件事的线程要共用同一个工具实例。

| 创建对象 | 常用操作 | 要点 |
| --- | --- | --- |
| `new CountDownLatch(2)` | `countDown()`、`await()` | 每完成一项减一，减到零后等待方通过，不能重置 |
| `new Semaphore(3)` | `acquire()`、`release()` | 先获取许可，成功后在 finally 归还 |
| `new ArrayBlockingQueue<String>(8)` | `put(x)`、`take()` | 容量为 8，满时放入会等待，空时取出会等待 |

允许暂时失败时，可用队列的 `offer(x)` 和 `poll()`，分别以 `false` 和 `null` 表示当前无法放入或取出。需要限定等待时长时可选带超时的重载。

## 线程局部值

```java snippet
ThreadLocal<String> local = new ThreadLocal<>();
try {
    local.set("A");
    System.out.println(local.get());
} finally {
    local.remove();
}
```

输出 `A`。同一个 `ThreadLocal` 在不同线程上各有一份绑定。线程池会复用线程，当前任务结束时用 `remove()` 清除自己设置的值，避免下一次任务读到旧数据。

## 延伸核对

[Java 并发工具](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) · [Object.wait 规则](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html#wait())
