# 条件等待与线程通知

## 检查条件与释放监视器

**小案例 · 空邮箱等来信**　收件人打开空邮箱后一直占着钥匙，投递员就不能放信。等待时交出钥匙，被叫醒后重新拿钥匙检查邮箱，双方才能继续。

**回到图片队列**　两个线程共用一个存放待处理图片的队列，互斥锁保证它们轮流修改队列。队列暂时为空时，即使线程已经拿到锁，它也没有图片可以处理。如果一直握着锁等待，负责放入图片的线程反而进不来。

下面是同步代码片段。ready 表示有可用图片，修改 ready 的线程也必须使用同一个 lock。实际方法还需处理或声明等待中断。

```java
synchronized (lock) {
    while (!ready) lock.wait();
    consume();
}
```

等待线程检查条件，不满足时释放监视器并等待；唤醒后还要重新获得监视器，再次检查条件。重新检查既应对虚假唤醒，也应对条件已被其他线程消耗的情况。`notifyAll` 只是让等待者有机会继续竞争，不保证哪个线程立即运行。`sleep` 不会像 `wait` 那样释放持有的监视器。

## 通知之后的锁竞争

**小案例 · 叫醒两人却只有一件货**　两人都在等包裹，送来一件后同时收到通知。先拿到锁的人取走包裹，后拿到锁的人会发现又空了。因此醒来要重新检查条件。

**回到单格交接区**　做一个只有一个位置的交接区，空位用 `null` 表示。假设生产者只放非空字符串，消费者取走后清空。下面给出完整的交接类，所有调用都在同一个实例上进行。实例同步方法进入时锁住当前对象，所以此处省略接收者的 `wait()` 和 `notifyAll()` 也作用在这个对象上。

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

**通知发生在等待之前，会不会一直睡下去？** 若图片已入队，在锁内查看队列会发现条件成立，根本不会调用 wait。通知本身不替线程保存状态，需要保留的是可以重新检查的队列内容。若提前离开同步块，再单独安排等待，就可能错过条件变化。

## 延伸核对

[Java 并发工具](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) · [Object.wait 规则](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html#wait())
