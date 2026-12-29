# 进程、线程与线程池

## 基本原理

进程是一个正在运行的程序实例，拥有自己的地址空间等资源。线程是进程内的一条执行路径。线程池用一组可以复用的线程执行提交的任务。`Runnable` 描述任务，`Thread` 负责执行。多个任务交错推进叫并发，同一时刻在不同执行资源上运行叫并行。

## 创建和等待线程

```java snippet
Thread t = new Thread(() -> System.out.println("完成"));
t.start();
t.join();
```

输出 `完成`。`start()` 启动新线程，同一个线程对象只能启动一次。直接调用 `run()` 会在当前线程执行。`join()` 让调用者等到目标线程结束，等待时要处理或声明 `InterruptedException`。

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

## 延伸核对

[Java 并发学习入口](https://dev.java/learn/concurrency/) · [Thread API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html)
