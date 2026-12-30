# 三次并发实验

准备 JDK 21，进入 notes-threads，执行 `javac -encoding UTF-8 Capacity.java Four.java Handoff.java`。建议按下列顺序运行。修改源文件后重新编译。每次实验结束恢复改动。

## java Capacity

先找 release。它是一个还没放行的门闩，任务在这里等到主线程放行。running 等两项工作已经开始，才让主线程进行观察。预期 workers = 2, queued = 1、fourth rejected、completed = 3。只把 ThreadPoolExecutor 的最大线程数从 2 改成 3，第四个任务也能接收，原来的拒绝检查会失败。实验在 finally 放行并关闭线程池。

## java Four

查看 steps，四个任务各做一千次原子更新。结果是 updates = 4000, total = 0。任务完成之前不能拿中间值判断最终结果。把最后一项 −1 改成 1，预期总数 2000，原检查报错。工作线程池负责运行四项任务，Future.get 把执行异常传回主线程。最后的 shutdownNow 在所有正常任务完成后执行，失败路径上也会尝试中断剩余任务。

## java Handoff

交替的两方是主线程与 writer。W 代表子线程动作，M 代表主线程动作。先 W 十次再 M 一百次，循环五十轮。验证 actions = 5500 和 50 rounds verified。程序检查整个字符串，不能只拿总数当证据。把 take 中的 10 改成 9，预期变为 5450 并报顺序检查错误。

另有一个看门线程防止改错等待条件后无限卡住。它不写入交替记录，十秒仍未结束时会尝试中断主线程。暂停调试太久也可能触发保护。正式程序还要按业务需要传播取消、清理资源并记录原因。
