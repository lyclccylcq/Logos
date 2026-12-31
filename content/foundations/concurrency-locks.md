# 锁住谁、锁多久与死锁

## 基本原理

监视器和显式锁都可以让竞争同一份资源的线程互斥。不同代码块只有遵守同一把锁的约定才能彼此保护。锁的身份、持有的范围和失败时的处理方式比记一个关键词更重要。

## 先认出同一把锁

普通 synchronized 实例方法使用 this，静态同步方法使用声明类的 Class 对象。二者通常不会互相排斥。ReentrantLock 可显式尝试加锁、响应中断或设定超时。公平模式在争用时倾向等待较久的线程，不能保证系统调度顺序。选择哪一种更快要在相同负载上测量。

```java snippet
ReentrantLock lock = new ReentrantLock();
if (lock.tryLock()) {
    try { System.out.println(lock.isHeldByCurrentThread()); }
    finally { lock.unlock(); }
}
```

输出 `true`。这里只验证调用方式。实际多线程要共享同一个锁对象，拿到锁才进入负责释放的 finally。乐观更新倾向先做后检查冲突，悲观互斥则先取得访问权。（需导入 `java.util.concurrent.locks.*`）

## 从两条记录找出等待环

线程快照甲显示“持有 A，等待 B”。乙显示“持有 B，等待 A”。画箭头甲→乙→甲，两者都要等对方放手，形成死锁。复查是否有超时、实际锁标识是否一致，再统一加锁顺序或减少嵌套。若只有甲等乙，乙仍在处理文件，先查乙为何慢，不能由一次等待判定死锁。

## 同一把锁还能从哪些角度看

构造 `new ReentrantLock()` 默认非公平。传 true 请求公平模式，竞争时偏向等待最久的线程，可能降低吞吐。没带等待时限的 tryLock 在锁空闲时仍可能先取得，不能靠公平选项承诺每次排队顺序。重入指持有者再次请求同一把锁可以进入，退出也要一层层配对。

若很多人只读、很少改，可考虑读写锁。读者之间通常可同时持有读锁，写入则要求互斥。若每次读取很短，额外管理也有成本。公平与否、能否重入、共享还是互斥、先加锁还是先检测冲突是在回答不同问题。

一个实例的同步方法仍在执行，另一个线程能调用同对象的普通方法，但若内部又要取得同一监视器，就会在那一步等。涉及多个实例时，在纸上给每个对象和每个 Class 对象分别编号。用这个办法区分“名字相同”和“锁的身份相同”。

[ReentrantLock](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html) · [读写锁](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantReadWriteLock.html)

## 两人同时读，一人试写

运行 notes-threads 的 Locks.java。主线程先持有读锁，另一条线程各尝试一次，打印 other read true write false。读锁和写锁来自同一对。千万别拿两份新建的锁互相试。

主线程再两次取得写锁，同一持有者可以重入。对照三行 holds，依次是 2、1、0。只释放一次，其他线程仍不能读。完全退出后另一条线程才能试写成功，得到 after true。程序使用立即返回的 tryLock，所以能在主线程仍持锁时等待测试结果。若改成一直阻塞的获取方式，主线程等结果、工作线程等主线程释放，实验就可能卡住。

## 有动作，但没有结果

甲、乙都拿不到第二把锁，是等待环。若两人反复同时松手、再同时拿回各自的一把，仍然没有人完成工作，这种持续有动作却没有进展的情形叫活锁。只有甲一直抢不到，乙在不断完成任务，就要查甲是否饥饿。要对比一段时间内的状态和完成数。

看到“锁消除”时，先看对象有没有交给其他线程。若运行时编译器能证明某个锁保护的对象只由当前执行路径使用，就有机会省略这次锁操作。若一连串相邻的操作使用同一把锁，有时可以合并保护范围，减少重复进出，代价可能是别人等得更久。仅凭局部变量名不能断定优化一定发生。

## 延伸核对

[Lock](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Lock.html) · [ReentrantLock](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html)
