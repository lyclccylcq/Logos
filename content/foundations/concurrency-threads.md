# 从调用 run 到真正启动线程

## 基本原理

线程是一条执行路径，任务是交给这条路径做的工作。创建 Thread 实例只准备了执行者。普通方法调用会沿当前路径继续，start 才安排新线程执行任务。先学会在两条线上记录动作，再考虑线程池。

## 追踪两次打印

```java program
class TwoLines {
    static class PrintName implements Runnable {
        public void run() { System.out.print(Thread.currentThread().getName()); }
    }
    public static void main(String[] args) throws InterruptedException {
        PrintName task = new PrintName();
        task.run();
        System.out.print(" "); Thread worker = new Thread(task, "worker");
        worker.start();
        worker.join();
    }
}
```

输出 `main worker`。两次打印用一个空格隔开。第一次由启动程序的主线程完成。第二次是 worker。主线程在 join 处等待它结束。这里的 throws 表示等待时若被中断就把异常交给调用者，真正服务还要决定如何收尾。

## 读懂六个状态

NEW 尚未启动。RUNNABLE 可能正在执行或正等处理器。争用 synchronized 监视器可能进入 BLOCKED。无限期等待通知或 join 可进入 WAITING，有时间限制的等待或 sleep 可进入 TIMED_WAITING。任务结束进入 TERMINATED，不能再次 start 同一个线程。

JDK 21 下 stop 和 suspend 会抛出 UnsupportedOperationException。可用 interrupt 请求取消。若任务在可中断的等待中收到 InterruptedException，可以清理并退出，不能吞掉中断后无条件继续。

## 新建一种线程后再问成本

这里的例子是 JDK 21 的平台线程。系统要安排执行和切换，切换需要保留下一次恢复所需的状态。另一种叫虚拟线程，由 JDK 调度到平台线程上。它适合有很多等待的任务。只有两个能做运算的核心，增加等待者数量并不会让二十份纯计算同时在二十个核心上执行。

先写下完成相同任务用了多久、每秒完成几项、还有多少项在等。若耗时集中在数据库、连接数已满，增加工作线程可能只会让更多人排队。减少竞争、减少反复创建和减少等待是三个不同的方向。

[平台线程与虚拟线程](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html)

## 延伸核对

[JDK 21 · Thread.State](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.State.html) · [线程 API](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html)
