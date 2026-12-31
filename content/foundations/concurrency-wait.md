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

## 让两条线程交替

让布尔值 turn 表示现在轮到谁，初值指定甲。甲持锁，在 while 中检查是否轮到甲，不满足时 wait。输出 A 后切换到乙，notifyAll，然后退出同步块。乙做对称操作。两边各循环三轮，正常结束应得到 ABABAB。把 turn 的修改和通知放在同一把锁保护下，等待时释放监视器，这样另一方才有机会推进。可把上面的 Signal 改成记录轮次来试。

## 检查五十轮交替的每一个位置

编译 notes-threads 中的 Handoff.java，运行 `java Handoff`。先从 take 方法看。workerTurn 为真代表轮到工作线程。第一个进入的若是主线程，因为条件不满足，它会等待并放开当前对象的监视器。

工作线程连续记下十个 W，改变轮次并通知。主线程取得同一把锁后记下一百个 M，再改回去。每一方各做五十轮。程序等到工作结束，把实际记录与重复五十次的预期字符串逐位比较。另有定时保护负责在练习卡住时发出中断请求，不参与写字。

先核对 actions = 5500 和 50 rounds verified。再只把 take 里的一轮十次改为九次，实测总量为 5450，检查失败。若仅交换 W 和 M 的含义，总数仍会正确，逐位比较却可以发现顺序不对。不能用睡眠时长猜测另一方已经完成。

[Object 的条件等待](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#wait())

## 延伸核对

[Java 并发工具](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) · [Object.wait 规则](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html#wait())
