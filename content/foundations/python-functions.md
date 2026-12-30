# 函数、返回值和失败路径

## 基本原理

函数把一段可复用的计算收拢起来。调用时实参绑定到形参，return 把结果交给调用方，print 只是把内容打印到屏幕。走到函数末尾没有显式返回时，调用者得到特殊值 None。

## 从一个输入走到一个输出

```python
def twice(n: int) -> int:
    return n * 2

answer = twice(3)
print(answer + 1)
```

输出 7。传入 3，函数返回 6，最后在调用方加一。参数后面的 int 和箭头后的 int 是类型提示，Python 默认不会因此自动转换实参。传入字符串 `"3"` 后，乘二会得到 `"33"`，接着和整数相加会报 TypeError。

## 给转换失败一条路径

```python
def parse_count(text: str) -> int | None:
    try:
        return int(text)
    except ValueError:
        return None

print(parse_count("12"), parse_count("x"))
```

输出 `12 None`。竖线表示返回值可能是整数，也可能是 None。本例约定输入为字符串，只处理内容不能转成整数的情况。不要用一个空的异常处理吞掉所有失败。项目里应让调用方知道如何区分缺值、格式错和程序错误。

## 一份有名字的参数表

下载 notes-python，打开 jobs.py。Job 用 TypedDict 声明两列，label 应为字符串，count 应为整数。它让编辑器和类型检查器有依据。把 `{"label":"A","count":"1"}` 传给普通函数，类型标注本身不会拦下字符串。

沿 read_job 的三个分支检查。先确认是一张字典，再拒绝空白标签，最后检查数量是普通整数且在 1 到 5 之间。这里还刻意排除了真假值。输入合格后，函数返回一个字段可预期的新字典。运行 `python3 jobs.py`，先定位 `validation count 1..5`，后半段并发输出暂时跳过。

给文字生成请求设计参数时也可以把“原始输入、已验证参数、业务结果”分开。表示可能为空可用 str 与 None 的联合类型，允许多个标签可用 `list[str]`。需要运行时拒绝错误的输入，还要在入口明确校验。外部返回也要先验证结构再读字段。

[Python 类型提示与 TypedDict](https://docs.python.org/3/library/typing.html#typing.TypedDict)

## 延伸核对

[定义函数](https://docs.python.org/3/tutorial/controlflow.html#defining-functions) · [异常处理](https://docs.python.org/3/tutorial/errors.html)
