# Python 起步 · 情景问答

## 1. 只改一行缩进，为什么总分从一行变成了三行？

Python 用缩进划分代码块。把输出放在不同位置，触发它的条件就不同。即使最后的总分一致，程序每一步对外展示的内容也可能不同。

### 先算出每轮的状态

输入 2、−1、4，只加正数。三轮结束分别为 2、2、6。把 print 和 for 的开头对齐，整段循环结束后只输出 6。把 print 放在循环体里，和 if 对齐，则每轮都打印，负数那一轮也会输出 2。

### 追问

如果 print 与加法那一行对齐，只有条件成立才打印，得到 2 和 6。换成空列表，循环体一次也不跑，但写在循环外面的 print 仍能打印初始值 0。

[Python 教程 · 第一步](https://docs.python.org/3/tutorial/introduction.html) · [流程控制](https://docs.python.org/3/tutorial/controlflow.html)

## 2. 两列数量对不上，为什么配对程序还能给出一个看似合理的总价？

普通 zip 在最短的一列耗尽时停止。它把已有位置配成对，不能保证每一项都找到了搭档。

### 手算和程序对照

在 Python 3.10 或更新版本运行以下完整片段。第一行输出两对，第二行输出 23，第三次打印前会出现 ValueError。这次错误正是要验证的结果。

```python
prices = [2, 3, 8]
counts = [4, 5]
print(list(zip(prices, counts)))
print(sum(p * n for p, n in zip(prices, counts)))
print(list(zip(prices, counts, strict=True)))
```

### 追问

strict 在实际取值时才检查。若配对后还要写库，前面的配对可能已经交付。先在可以接受的规模内验证整批输入，或让写入有事务保护。即便等长，每项的商品编号也要匹配。

[Python 数据结构](https://docs.python.org/3/tutorial/datastructures.html) · [zip 的参数](https://docs.python.org/3/library/functions.html#zip)

## 3. 终端显示依赖已安装，运行脚本却找不到包，先核对什么？

先确认安装与运行使用同一个解释器。虚拟环境有自己的解释器入口和包目录。机器上同时有多套 Python 时，一套安装成功不能说明另一套也能导入。

### 不安装任何包也能检查

在编辑器运行两行 `import sys` 和 `print(sys.executable)`。在装有 .venv 的练习目录，用 `.venv/bin/python -m pip --version` 查看对应的包位置。Windows 把解释器路径换成 `.venv\Scripts\python.exe`。观察路径是否落在预期的环境里，再用同一解释器运行脚本。

### 追问

路径一致仍有问题时，核对导入名、目录层级和同名文件。把自己的脚本命名为依赖包的名字，可能让程序读到错误的文件。用可重复的虚拟环境验证，避免随意改系统配置。

[模块](https://docs.python.org/3/tutorial/modules.html) · [虚拟环境](https://docs.python.org/3/tutorial/venv.html)
