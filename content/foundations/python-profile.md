# Python 函数接口与性能分析

## 基本原理

函数接口约定输入、返回结果和失败方式。性能分析记录函数调用次数与耗时，帮助找出时间花在哪个调用上。比较两个实现时要先保证接口行为和输入一致。

## 声明和包装函数

`def size(items: list[str]) -> int:` 声明参数和返回值类型，函数体可以写 `return len(items)`。调用 `size(["A"])` 得到 `1`。

装饰器接收函数并返回替代对象。`@measure` 相当于在定义后写 `size = measure(size)`，常用来统一计时。上下文管理器用 `with` 限定资源使用范围，离开时负责清理。

## 先得到可重复的输入

把下面独立程序存为 `app.py`，在空目录中执行。range(1000) 产生从 0 到 999 的整数，内层计算它们的和。下划线变量表示这里不用每一轮的序号。

```python
def one():
    return sum(range(1000))

def batch():
    return sum(one() for _ in range(1000))

print(batch())
```

先用 `python3 app.py` 检查输出 `499500000`，再用 `python3 -m cProfile -s cumulative app.py`。Windows 把 python3 换成 py -3。报告里找 batch 和 one，前者调用一次，后者调用一千次。用秒表示的结果因机器而异。

| 函数 | ncalls | tottime | cumtime |
| --- | --- | --- | --- |
| batch | 1 | 0.001 | 0.040 |
| one | 1000 | 0.002 | 0.036 |

表里时间是用于练习的模拟值。batch 自身只花 0.001 秒，不能把它和 one 的累计时间相加。先沿调用关系看重复工作。把 `batch` 的返回表达式改成 `one() * 1000`，预期总和相同，one 只调用一次。仅当输入固定、调用没有其他副作用时才可这样改。

## 读取性能报告

对照上表与本机报告。`ncalls` 表示调用次数，`tottime` 只算自身时间，`cumtime` 还包括子调用时间。先看累计耗时靠前的路径，再看具体是哪一步自身耗时高或重复执行。

## 延伸核对

[Python 性能分析工具](https://docs.python.org/3/library/profile.html)
