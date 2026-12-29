# 条件等待与线程通知

## 基本原理

条件等待指线程先暂停执行，等共享状态满足要求后再继续。Java 对象的监视器负责互斥访问，等待集合记录正在等待该对象通知的线程。线程持有监视器时可以调用该对象的 `wait()`，释放这个监视器并进入等待。返回前它必须重新获得同一监视器。`Thread.sleep` 只暂停当前线程，不释放持有的锁。

## 初始化等待条件

让两个线程共享同一个对象。等待方读取条件，通知方修改条件，两者都在同一个监视器内操作。

```java
class Signal {
    private boolean ready = false;

    synchronized void await() throws InterruptedException {
        while (!ready) wait();
    }

    synchronized void signal() {
        ready = true;
        notifyAll();
    }
}
```

创建 `Signal s = new Signal();`。一个线程调用 `s.await()`，另一个调用 `s.signal()`。如果信号先到，`ready` 已经为真，后来的等待方可以直接返回。

## 等待和通知

- `wait()` 等待条件变化。用 `while` 重检条件，避免虚假唤醒或其他线程抢先改变条件。
- `notify()` 唤醒一个等待线程，`notifyAll()` 唤醒所有在该对象上等待的线程。通知方退出同步区域后，等待方才有机会拿到锁。
- 未持有相应监视器就调用这些方法会抛出 `IllegalMonitorStateException`。等待被中断时，要向上传递异常或妥善处理取消。

## 延伸核对

[Java 并发工具](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) · [Object.wait 规则](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html#wait())
