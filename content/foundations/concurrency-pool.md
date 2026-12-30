# 线程池的队列、容量与异步结果

## 基本原理

线程池复用执行线程，减少反复创建的成本。请求到得比处理得快时，积压会占用内存、增加等待。需要同时约束执行人数、排队数量和超出容量时的策略。

## 画出四次提交

按正常运行中的 ThreadPoolExecutor 推演。核心数 1、最大数 2、等待队列容量 1、默认拒绝策略 AbortPolicy。假设没有任务提前完成。

| 到达 | 工作线程 | 排队 | 调用方看到什么 |
| --- | --- | --- | --- |
| A | 线程一处理 A | 空 | 接收 |
| B | 线程一仍忙 | B | 接收 |
| C | 再建线程二处理 C | B | 接收，C 可能早于 B |
| D | 两条线程全忙 | B | 拒绝，抛出异常 |

空闲超过 keepAliveTime 的非核心线程可以退出。线程工厂决定如何创建线程。普通固定池便于限制线程数，却可能堆积许多待执行任务。缓存型池会积极复用空闲线程，在持续阻塞时线程数可能迅速增加。定时池适合延后或周期任务。

## 把结果交给下一步

```java snippet
CompletableFuture<Integer> a = CompletableFuture.supplyAsync(() -> 2);
CompletableFuture<Integer> b = a.thenApply(n -> n + 3);
System.out.println(b.join());
```

输出 `5`。发起后可以安排后续处理，最后的 join 仍可能阻塞。thenApply 约定上一步完成后如何转换值，不保证换一条线程。若上一步失败，还要处理异常结果。（需导入 `java.util.concurrent.*`）

## 让前三个任务先不要结束

下载 notes-threads，编译 Capacity.java 并执行 `java Capacity`。程序里的 CountDownLatch 像一道需要数到零才放行的门。running 等两项工作已开始，release 让工作者先不能结束。这样才有条件稳定观察第四次提交。

输出先是 workers = 2, queued = 1，再是 fourth rejected。最后放行、关闭并等待，完成量为 3。只把最大线程数改为 3 后，第四项能被接受，原检查会失败。这个反例同时要求三个前提，核心线程已满、队列已满、最大线程数受限。

ThreadPoolExecutor 的构造参数可分成七项。核心数和最大数决定人数，空闲时长和时间单位配对，另外是等待队列、线程工厂和拒绝处理器。短构造器会为后两项提供默认值。默认拒绝处理器会抛异常。让提交方代做、丢弃或替换排队任务都有业务后果，不能悄悄丢掉必须保存的请求。

## 把工厂名称换成实际约束

| Executors 的常见入口 | 先问的问题 |
| --- | --- |
| newFixedThreadPool | 工作线程固定时，未开始的任务最多积压多少 |
| newSingleThreadExecutor | 串行处理时，一个慢任务会拖住谁 |
| newCachedThreadPool | 外部服务长期阻塞时会创建多少平台线程 |
| newScheduledThreadPool | 延迟、周期和上次尚未结束该如何处理 |
| newWorkStealingPool | 分散到多个工作队列后能否依赖提交顺序 |

JDK 21 的 newVirtualThreadPerTaskExecutor 为每个任务启动一个虚拟线程，并不靠缓存少数工作线程来限制外部连接数。数据库、内存和服务端的容量仍需单独约束。

把前一节 CompletableFuture 的供给函数改为抛出 IllegalStateException，再在转换之后用 `exceptionally(error -> -1)`，可得到事先约定的降级值。需要同时等两项独立计算可研究 thenCombine，需要下一次异步操作依赖上一次结果可用 thenCompose。先说清是允许部分失败，还是整件事必须成功。

[执行器工厂](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html)

## 延伸核对

[ThreadPoolExecutor 调度规则](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html) · [CompletableFuture](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html)
