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

## 归零、超时和任务成功

运行 notes-threads 的 Signals.java。只有一个工作线程，顺次接收 1、2、3 三张票。它每次结束都在 finally 报到一次，包括失败的第二张。初始计数按三次报到设置。正式开始前用零秒试等一次，得到 before false，表示还没等到，不会取消后面的工作。

主线程等到归零，再分别向三个 Future 取结果。应看到 ok 1、failed unavailable、ok 3，最后是 remaining 0 successes 2。若第二张在异常时没有报到，等五秒也不能凑齐。除了判断超时，还要处理等待线程本身被中断。门闩打开后再次等待会直接通过，下一轮需要另建实例。

[CountDownLatch](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CountDownLatch.html)

## 延伸核对

[Java 并发工具](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) · [Object.wait 规则](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html#wait())
