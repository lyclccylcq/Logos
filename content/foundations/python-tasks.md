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

## 延伸核对

[Python 协程与任务](https://docs.python.org/3/library/asyncio-task.html)
