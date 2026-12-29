# Python 函数接口与性能分析

## 基本原理

函数接口约定输入、返回结果和失败方式。性能分析记录函数调用次数与耗时，帮助找出时间花在哪个调用上。比较两个实现时要先保证接口行为和输入一致。

## 声明和包装函数

`def size(items: list[str]) -> int:` 声明参数和返回值类型，函数体可以写 `return len(items)`。调用 `size(["A"])` 得到 `1`。

装饰器接收函数并返回替代对象。`@measure` 相当于在定义后写 `size = measure(size)`，常用来统一计时。上下文管理器用 `with` 限定资源使用范围，离开时负责清理。

## 读取性能报告

在终端运行 `python -m cProfile -s cumulative app.py` 分析已有脚本。`ncalls` 表示调用次数，`tottime` 只算自身时间，`cumtime` 还包括子调用时间。先看累计耗时靠前的路径，再看具体是哪一步自身耗时高或重复执行。

## 延伸核对

[Python 性能分析工具](https://docs.python.org/3/library/profile.html)
