# 进程、线程与线程池

## 基本原理

进程是一个正在运行的程序实例，拥有自己的地址空间等资源。线程是进程内的一条执行路径。线程池用一组可以复用的线程执行提交的任务。`Runnable` 描述任务，`Thread` 负责执行。多个任务交错推进叫并发，同一时刻在不同执行资源上运行叫并行。

## 创建和等待线程

```java snippet
Thread t = new Thread(() -> System.out.println("完成"));
t.start();
t.join();
```

输出 `完成`。`start()` 启动新线程，同一个线程对象只能启动一次。对本例的普通平台线程直接调用 `run()` 会在当前线程执行任务。JDK 21 的虚拟线程直接调用 `run()` 没有效果。`join()` 让调用者等到目标线程结束，等待时要处理或声明 `InterruptedException`。

## 提交任务与关闭线程池

```java snippet
ExecutorService pool = Executors.newFixedThreadPool(2);
try {
    Future<Integer> result = pool.submit(() -> 1 + 2);
    System.out.println(result.get());
} finally {
    pool.shutdown();
}
```

输出 `3`。`submit` 提交任务，`get` 等待并取得结果，`shutdown` 停止接收新任务并继续处理已提交任务。（需导入 `java.util.concurrent.*`）

固定大小的线程池会复用线程，默认队列可积压大量任务。需要限制积压时，显式配置 `ThreadPoolExecutor` 的容量、有界队列和拒绝策略。避免让所有工作线程都阻塞等待同一池中尚未运行的任务。

`interrupt()` 发出中断请求，任务要检查中断状态或响应可中断的等待。`cancel(true)` 也无法强制保证运行中的任务立即结束。

## 把任务交给谁

一种方法是实现 Runnable 再交给 Thread，把做什么与由谁运行分开。也可继承 Thread 并重写 run。需要返回值时可把 Callable 交给执行器取得 Future。后两种选择并没有让共享写入自动安全。要保护实例方法可以用 synchronized，使争用同一监视器的代码互斥。

在 JDK 21，Thread.stop 和 Thread.suspend 会抛 UnsupportedOperationException。旧实现可能在状态不完整时释放锁，或在持锁时把线程挂起。当前代码用中断表达退出请求，任务收到请求后安排清理。

## 是谁需要等到结果出来

同步调用先等这次操作返回，再做下一件事。异步调用可以先交出任务，调用者继续处理别的工作，稍后再取结果或安排回调。这里说的是如何交付结果。“给共享对象加同步保护”则指控制同时访问的方式。两个问题里都有“同步”，含义不同。

在上面的代码中，把提交和取结果之间标为一段空白。若要先检查另一份本地表格，可以把互不依赖的工作放在这里。若下一步必须用到计算结果，立刻 get 就可能等在原地。异步任务也可能失败、被取消或超时。要为结果安排接收者，为不再需要的工作安排收尾。

连接池也会复用昂贵资源。假设只有两条连接，两个任务各占一条，又各自请求第二条且不肯归还，就可能一直等下去。不能只根据新建的开销决定池子越大越好。

[Future 的结果与取消](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html)

## 延伸核对

[Java 并发学习入口](https://dev.java/learn/concurrency/) · [Thread API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html)
