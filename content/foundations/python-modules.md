# 自己的类、导入模块与虚拟环境

## 基本原理

模块让几个脚本共享同一份代码。类可以把数据和使用这份数据的函数放在一起。运行程序时，实际导入的模块还取决于当前解释器和它能找到的目录。

## 先定义一种计数器

新建空目录，在里面保存 `counter.py`。每个方法开头的 self 在调用时指向当前实例。

```python
class Counter:
    def __init__(self):
        self.total = 0

    def add(self, value):
        self.total += value
        return self.total
```

执行 `Counter()` 创建实例时会调用初始化方法。`self.total += value` 先读取当前总和，加上本次的数，再写回同一个实例的 total 属性。

## 让另一个文件使用它

在同一目录保存 `app.py` 并执行 `python3 app.py`。

```python
from counter import Counter
a = Counter()
b = Counter()
print(a.add(3))
print(a.total, b.total)
```

第一行输出 3，第二行是 3 0。调用 a.add(3) 时，a 已经作为 self 传入。若提示找不到 counter，先确认两个文件名、大小写和所在目录。不要用 math.py、torch.py 这样的名字遮住要导入的包。

## 把额外的包留在练习目录

本课的两个文件只用 Python 本身。后续若某个实验提供 requirements.txt，先进入解压后能看见该文件的目录。用下表的解释器依次创建隔离环境、安装依赖和运行程序。安装只用可信来源与已经检查的依赖清单，需要网络。

| 步骤 | macOS 或 Linux | Windows |
| --- | --- | --- |
| 创建 | `python3 -m venv .venv` | `py -3 -m venv .venv` |
| 查看当前环境 | `.venv/bin/python -m pip --version` | `.venv\Scripts\python.exe -m pip --version` |
| 安装 | `.venv/bin/python -m pip install -r requirements.txt` | `.venv\Scripts\python.exe -m pip install -r requirements.txt` |
| 运行当前 app | `.venv/bin/python app.py` | `.venv\Scripts\python.exe app.py` |

每次安装和运行都使用同一条解释器路径，无需先激活环境。安装成功后另一个 Python 仍可能找不到包。在报错的解释器里执行 `import sys` 和 `print(sys.executable)` 核对使用的是谁。

## 延伸核对

[模块](https://docs.python.org/3/tutorial/modules.html) · [类](https://docs.python.org/3/tutorial/classes.html) · [虚拟环境](https://docs.python.org/3/tutorial/venv.html)
