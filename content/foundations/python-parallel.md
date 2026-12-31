# 线程、子进程与超时的实际差别

## 基本原理

常见的 CPython 解释器锁让同一解释器内通常只有一个线程在一刻执行 Python 字节码。纯 Python 计算较重时，可以试不同进程。主要在等外部读写时，线程或协程常能重叠等待时间。部分扩展会释放锁，Python 3.13 起也有可选的自由线程构建，先确认环境再比较。

## 用脚本启动子进程

保存为 `squares.py`，在终端运行整个文件。函数放在顶层，让子进程能导入它。入口判断避免子进程导入时又启动一批进程。

```python
from concurrent.futures import ProcessPoolExecutor
def square(n):
    return n * n

if __name__ == "__main__":
    with ProcessPoolExecutor(max_workers=2) as pool:
        print(list(pool.map(square, [2, 3])))
```

输出 `[4, 9]`。这里按输入顺序取结果，打印顺序不能证明谁先算完。两个小任务一般抵不过启动与传输开销。若每个进程还要等多份文件，可在进程内控制少量并发，先估算总数再加线程。

## 给等待设置截止时间

```python
import asyncio
async def main():
    try:
        print(await asyncio.wait_for(asyncio.sleep(1, result=7), 0.05))
    except asyncio.TimeoutError:
        print("timeout")
asyncio.run(main())
```

输出 timeout。wait_for 超时会请求取消并等待收尾，实际用时可能超过预算。若有多个任务，`await asyncio.gather(a, b)` 按传入顺序汇集成功结果。需要保留单个失败时先约定如何区分结果和异常。

## 运行另一个程序

打开 notes-python 的 jobs.py，在最后一段找到 subprocess.run。它将当前解释器作为独立子进程启动，执行固定内容 `print(6 * 7)`。check 让非零退出状态显式报错，capture_output 收集输出，text 请求文字结果，timeout 限制等待。命令和参数分开传入。本例的子进程输出是 42。

进程有自己的解释器和地址空间，协程是一个进程内能暂停和继续的工作。把已有命令当独立程序启动可用 subprocess。把一组 Python 函数分给工作进程可用进程池。若两个进程各起三个线程等待文件，理论上会有六个工作线程，同时还要考虑主线程、连接和内存预算。

## 不让一个超时吃掉所有结果

再运行 `python3 jobs.py`。a 没有收到就绪信号，b 已经收到。run_one 给每个任务各自设 0.2 秒上限，预期超时会转换成带名字的结果。as_completed 按完成顺序先打印 BB，再打印 A:timeout。对已经执行过的同一组 Task 再用 gather，按输入顺序得到 `['A:timeout', 'BB']`，没有重新执行。

两者本身都不负责替你制定失败策略。gather 默认把第一个异常交给等待者，其他工作不会因此自动全部取消。若要求留住部分成功，可以像本例一样只捕获预期超时，或显式要求将异常作为结果再逐项辨认。若要求整组终止，安排取消并等任务收尾。计时器触发也不表示远端业务一定没有生效。

[子进程](https://docs.python.org/3.12/library/subprocess.html) · [并发、等待和返回顺序](https://docs.python.org/3.12/library/asyncio-task.html)

## 最早结束的任务失败了

运行 notes-python 的 `python3 race.py`。想在三份本地模拟答复中找一份可用的。第三份一直等。A 先报错，等到调用者确认收到错误后，B 才可以返回。先猜三个输出，再逐行对照。

| 输出 | 说明 |
| --- | --- |
| skipped A | 等到的任务已经结束，但取结果时抛出预期异常 |
| answer B | 调用者继续等，找到了可用结果 |
| cancelled True cleaned True | 剩余任务收到取消请求后退出，也执行了清理 |

Python 3.11 起，asyncio.wait 需要先把普通协程安排成 Task 再传入。FIRST_COMPLETED 允许失败或取消的任务结束本轮等待。一次可能得到多个已结束的任务，集合没有承诺返回次序。这个实验挑任一份可用结果。若产品要求按优先级选择，另写清楚同一批多个成功时如何决定。

B 改为抛出相同类型的错误后，慢任务仍在等。两秒总时限到达才报 TimeoutError。若所有任务都在时限内失败，循环结束直接报告没有可用结果。finally 负责取消和等待剩余任务，避免把它们留在后台。

[wait、as_completed 与超时](https://docs.python.org/3.12/library/asyncio-task.html#waiting-primitives)

## 延伸核对

[Python 执行器](https://docs.python.org/3/library/concurrent.futures.html) · [协程与超时](https://docs.python.org/3/library/asyncio-task.html) · [自由线程构建](https://docs.python.org/3/howto/free-threading-python.html)
