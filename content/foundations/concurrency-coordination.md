# 锁、CAS、条件等待与线程间协作

## 互斥保护的是一个不变量

假设账户转账必须同时减少 A、增加 B，让两步分别原子并不足以保证其他线程不会读到中间状态。先确定需要一直成立的不变量，再决定共享数据和临界区。所有访问者都必须遵守同一套保护协议；只有写入方加锁而读取方随意访问，通常不能获得预期保证。

```java
final Object lock = new Object();
int balance = 0;
void deposit(int amount) {
    synchronized (lock) { balance += amount; }
}
int balance() {
    synchronized (lock) { return balance; }
}
```

监视器锁提供互斥，并在相关解锁、加锁之间建立内存可见性。锁的对象身份很重要：若每次调用都 `new Object()` 当锁，不同线程就没有竞争同一个监视器。

## CAS 怎样避免覆盖别人刚写的值

比较并交换先检查当前值是否仍等于预期值，匹配才更新。例如读取到 `5` 并计划写 `6`，如果别的线程已改成 `7`，这次 CAS 就失败，调用者可以重新读取和计算。它适合某些局部原子更新，但重试有成本，也不能自然地把多个独立对象的变更合并成事务。

值从 A 变到 B 再变回 A，单看当前值可能察觉不到中间变化，这就是 ABA 问题。版本号等方案能帮助识别变化，但版本的比较范围和回绕条件仍需设计。不要把“无锁”当成“没有任何协调成本”。

## 条件等待为什么用 while

```java
synchronized (lock) {
    while (!ready) lock.wait();
    consume();
}
```

等待线程检查条件，不满足时释放监视器并等待；唤醒后还要重新获得监视器，再次检查条件。重新检查既应对虚假唤醒，也应对条件已被其他线程消耗的情况。`notifyAll` 只是让等待者有机会继续竞争，不保证哪个线程立即运行。`sleep` 不会像 `wait` 那样释放持有的监视器。

CountDownLatch 适合等待多个前置任务完成，Semaphore 限制同时使用资源的数量，BlockingQueue 连接生产者与消费者。ThreadLocal 则让每个线程通过同一个变量入口取得自己的关联值，它不是跨线程共享消息的容器；在线程池中还应在任务结束时适当清理，避免把上一个请求的数据留给后续任务。

## 两个人等一张图，谁该继续睡？

做一个只有一个位置的交接区，空位用 `null` 表示。假设生产者只放非空字符串，消费者取走后清空。下面给出完整的交接类，所有调用都在同一个实例上进行。实例同步方法进入时锁住当前对象，所以此处省略接收者的 `wait()` 和 `notifyAll()` 也作用在这个对象上。

```java
class Slot {
    private String image;
    synchronized void put(String value) throws InterruptedException {
        if (value == null) throw new IllegalArgumentException();
        while (image != null) wait();
        image = value;
        notifyAll();
    }
    synchronized String take() throws InterruptedException {
        while (image == null) wait();
        String result = image;
        image = null;
        notifyAll();
        return result;
    }
}
```

让甲乙先后调用 take。甲看到空位，wait 释放锁，乙才能进来，看到的仍为空，也等待。丙放入“图 42”，通知两人。丙还在方法里时，甲乙都不能越过这把锁。丙返回后假设乙先抢到锁，检查通过，取走图片并清空位置。

轮到甲时，通知确实来过，图却已被乙取走。若把 while 改成 if，甲会从 wait 的下一句接着读到 null。保留循环，甲会重新看见空位并继续等。这次错误即便没有虚假唤醒也会发生。

为什么取走后也要通知？倒过来让两个生产者接连放图。第二人看见位置已满就会等。释放了空位却忘记通知，等待者就可能一直无法继续。实际只需要这种交接时，可以直接用容量为 1 的 `ArrayBlockingQueue`。

## 自检与推演

为“最多三个任务同时访问外部接口”选择 Semaphore，并说明异常退出为什么也要归还许可。为“所有预热任务结束后再开放服务”选择 CountDownLatch。最后画出两个线程按相反顺序取得两把锁的等待环，解释统一获取顺序为何能帮助避免死锁。

成功取得许可后把归还放在 `finally` 内，避免一次异常让可用名额永久少一。若获取本身被中断，没有拿到许可就不应归还。两把锁的例子里，甲拿 A 等 B，乙拿 B 等 A。若所有人都先拿 A，乙在第一步就得等，无法持有 B 阻挡甲。

## 延伸核对

[Java 并发工具](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) · [Object.wait 规则](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html#wait())
