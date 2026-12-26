# 条件等待与线程通知

## 检查条件与释放监视器

**小案例 · 等待条件**　消费者需要队列里至少有一项。即使它已经拿到锁，队列大小仍可能是 0。先检查非空条件，才能决定取走数据还是等待。

**小案例 · wait 释放监视器**　收件人打开空邮箱后一直占着钥匙，投递员就不能放信。等待时交出钥匙，被叫醒后重新拿钥匙检查邮箱，双方才能继续。

**小案例 · sleep 保留锁**　甲在 synchronized 内 sleep 10 毫秒，乙要进入同一把锁保护的区域。甲睡着时并未释放监视器，乙依然进不去。

**小案例 · 虚假唤醒**　队列仍空，等待却正常返回。若直接取第一项就会失败。把 wait 放进检查非空条件的 while 里，条件未满足就能重新等待。

**回到图片队列**　两个线程共用一个存放待处理图片的队列，互斥锁保证它们轮流修改队列。队列暂时为空时，即使线程已经拿到锁，它也没有图片可以处理。如果一直握着锁等待，负责放入图片的线程反而进不来。

用一格队列做实验，只放一次、取一次。图片用名称表示，null 表示队列空。把下面的片段放入声明了 `throws Exception` 的 main 方法就能运行。

```java snippet
class Inbox {
    private final Object lock = new Object();
    private String image;

    void put(String name) {
        synchronized (lock) {
            image = name;
            lock.notifyAll();
        }
    }
    String take() throws InterruptedException {
        synchronized (lock) {
            while (image == null) lock.wait();
            String result = image;
            image = null;
            return result;
        }
    }
}
Inbox inbox = new Inbox();
Thread sender = new Thread(() -> inbox.put("春雨"));
sender.start();
System.out.println(inbox.take());
sender.join();
```

输出 `春雨`。若取图线程先到，它在 wait 时交出 lock。若发图线程先到，取图线程检查时已经有图，跳过等待。

等待线程检查条件，不满足时释放监视器并等待；唤醒后还要重新获得监视器，再次检查条件。重新检查既应对虚假唤醒，也应对条件已被其他线程消耗的情况。`notifyAll` 只是让等待者有机会继续竞争，不保证哪个线程立即运行。`sleep` 不会像 `wait` 那样释放持有的监视器。

## 通知之后的锁竞争

**小案例 · notifyAll 通知**　甲持有锁并唤醒所有等待者，随后仍在锁内写日志。乙即使收到了通知，也得等甲离开同步块并重新取得锁，才能从 wait 返回。

**小案例 · 竞争后重查条件**　两人都在等包裹，送来一件后同时收到通知。先拿到锁的人取走包裹，后拿到锁的人会发现又空了。因此醒来要重新检查条件。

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
