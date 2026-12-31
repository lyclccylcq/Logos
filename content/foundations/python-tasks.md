# Python 线程、进程与协程

## 基本原理

进程有独立的地址空间，线程在同一进程中共享内存。协程可以在等待时让出执行机会，事件循环负责在任务就绪后恢复它。并发允许多个任务交替推进，能否同时执行计算取决于运行环境。

## 创建和等待协程

`async def` 定义协程函数。调用后得到协程对象。`await` 等待一个可等待对象完成并取得结果。

```python
import asyncio

async def main():
    task = asyncio.create_task(asyncio.sleep(0, result=7))
    print(await task)

asyncio.run(main())
```

输出 `7`。`create_task` 将协程安排为任务，`asyncio.run` 在普通脚本里建立事件循环并运行入口。已有事件循环时直接在异步代码中等待任务。

## 选择执行方式

有异步接口的网络等待可用协程。阻塞式文件操作可用 `await asyncio.to_thread(fn, arg)` 移交线程。密集的纯 Python 计算可考虑 `ProcessPoolExecutor`，同时估算进程启动和数据传输开销。

## 两批文件到底用了多少人

运行 notes-python 中的 `python3 workers.py`。四个临时文件依次存放 1 与 2、3、4 与 5、6。先按顺序读出整数，分别平方再相加。得到 1 + 4 + 9 + 16 + 25 + 36 = 91。再把前两个文件和后两个文件分成两批，分别交给进程池。一个工作进程里最多两个读取线程，读完才对该批做计算。进程池按提交顺序交回两项结果 14 和 77，总和仍是 91。

最多两个工作进程，每个同时用到两个读取线程，则最多四个读取线程。这没算主线程和进程管理工作，也不表示四个读操作一定同时发生。这里只传文件路径。假如每次都传一大份解析好的对象，序列化和进程间通信也会花时间。

把线程数从 2 改成 1，数值结果应相同。比较吞吐时固定总文件大小和工作量，多跑几轮并记录读文件与计算各花了多久。小文件上新增的开销很可能超过节省的时间。

[线程池、进程池与 map 如何返回结果](https://docs.python.org/3.12/library/concurrent.futures.html)

## 延伸核对

[Python 协程与任务](https://docs.python.org/3/library/asyncio-task.html)
