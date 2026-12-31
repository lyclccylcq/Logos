# 自己的类、导入模块与虚拟环境

## 基本原理

模块让几个脚本共享同一份代码。类可以把数据和使用这份数据的函数放在一起。运行程序时，实际导入的模块还取决于当前解释器和它能找到的目录。

## 先定义一种计数器

假设下面的类定义在 counter.py 中。每个方法开头的 self 在调用时指向当前实例。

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

同一目录里的 app.py 引用了这个类。

```python
from counter import Counter
a = Counter()
b = Counter()
print(a.add(3))
print(a.total, b.total)
```

第一行输出 3，第二行是 3 0。调用 a.add(3) 时，a 已经作为 self 传入。若提示找不到 counter，先确认两个文件名、大小写和所在目录。不要用 math.py、torch.py 这样的名字遮住要导入的包。

## 虚拟环境隔离的是依赖

设项目甲依赖某个库的旧版本，项目乙需要新版本。venv 可以为两个项目安排不同的解释器入口和包搜索位置。

| 情况 | 可以推出什么 |
| --- | --- |
| 甲能导入该库 | 甲的搜索路径能找到它 |
| 乙提示模块不存在 | 先比较两个解释器和包搜索路径 |
| 两边都能导入 | 还要比较版本，接口未必一致 |

同一文件名不保证使用同一环境。解释器的位置、模块的来源和已经导入的版本是三条不同的证据。

## 延伸核对

[模块](https://docs.python.org/3/tutorial/modules.html) · [类](https://docs.python.org/3/tutorial/classes.html) · [虚拟环境](https://docs.python.org/3/tutorial/venv.html)
