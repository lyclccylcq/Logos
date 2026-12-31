# 九个并发实验

准备 JDK 21，进入 notes-threads，执行 `javac -encoding UTF-8 Capacity.java Four.java Handoff.java Lost.java Version.java Signals.java LocalValues.java Locks.java Totals.java`。也可以只编译本课的文件。启动一项任务时，先把名字写在纸上，等所有结果再打勾。修改源文件后重新编译。每次实验结束恢复改动。

## java Capacity

先找 release。它是一个还没放行的门闩，任务在这里等到主线程放行。running 等两项工作已经开始，才让主线程进行观察。预期 workers = 2, queued = 1、fourth rejected、completed = 3。只把 ThreadPoolExecutor 的最大线程数从 2 改成 3，第四个任务也能接收，原来的拒绝检查会失败。实验在 finally 放行并关闭线程池。

## java Lost

先试着预测两个任务各加一的结果。任务各读一次旧值后，在同一个门闩等对方也读完，才开始写。两次都读到 0。第二行是 separate 1 whole 2。第一列故意把读写拆开，第二列把更新交给同一个 AtomicInteger。它演示一种允许的交错。程序并没有让每次普通的并发自增都必然丢更新。

把工作线程数改成 1。先来的任务占着唯一的线程等待第二个任务，第二个还在队列里。五秒保护到期后预期报 two workers must reach the gate。恢复为 2 再跑。

## java Four

查看 steps，四个任务各做一千次原子更新。结果是 updates = 4000, total = 0。任务完成之前不能拿中间值判断最终结果。把最后一项 −1 改成 1，预期总数 2000，原检查报错。工作线程池负责运行四项任务，Future.get 把执行异常传回主线程。最后的 shutdownNow 在所有正常任务完成后执行，失败路径上也会尝试中断剩余任务。

## java Handoff

交替的两方是主线程与 writer。W 代表子线程动作，M 代表主线程动作。先 W 十次再 M 一百次，循环五十轮。验证 actions = 5500 和 50 rounds verified。程序检查整个字符串，不能只拿总数当证据。把 take 中的 10 改成 9，预期变为 5450 并报顺序检查错误。

另有一个看门线程防止改错等待条件后无限卡住。它不写入交替记录，十秒仍未结束时会尝试中断主线程。暂停调试太久也可能触发保护。正式程序还要按业务需要传播取消、清理资源并记录原因。
## java Version

这里用一条线程依次安排一个允许的交错。第一次观察到对象 A 和版本 0，另两次写成 B、A 并把版本加到 2。输出 plain true stale false fresh true。把第二次带版本的写入改成 tagged.set(a, 0)，模拟错误复用旧版本。预期旧请求也通过，检查报错。每次用同一个 a，换成 new Object() 会改变比较对象。

## java Locks

主线程保留读锁，另一线程可以同时读，但这时试写失败。预期 other read true write false。主线程重入写锁再逐次释放，数字应为 2、1、0，释放后另一线程得到 after true。把第一次 probe(read) 的入参改成 write，第一项也会为 false。只尝试一次，实验没有比较公平性或先后速度。

## java Signals

只有一条工作线程，等三项任务各自报告结束。预期 before false，然后依次读到 ok 1、failed unavailable、ok 3 和 remaining 0 successes 2。把判断改成 ticket == 4，成功数应为 3，原来的预期检查会失败。若再单独把初值改成 4，超时报告 missing signal。

## java LocalValues

单工作线程上依次验证初始值、显式设空、移除后的重建、复用污染与异常清理。预期 new1、null、new2、A、rejected、new3。先对照打印位置，再只去掉 finally 里的 remove()，末项变 B，检查失败。不要用真实用户资料做测试。

## java Totals

两个任务分别从同一个键读取旧值后再继续。分步写回只得 1，按键 merge 得到 2，等任务结束后汇总的更新次数为 2。把合并参数 1 改成 2，预期 merged 4，更新次数仍为 2。程序没有对写入过程中的瞬时总数作断言。
