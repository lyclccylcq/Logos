# 第一次运行 Python 脚本

## 基本原理

Python 脚本是按语法写成的文本。解释器先检查语法，再从入口执行。变量名指向当前的对象，赋值会让这个名字指向新的结果。用一个脚本可以反复改变输入，再看同一规则如何生效。

## 保存并运行

从 [Python 官网](https://www.python.org/downloads/) 选择 Python 3.11 或更新的稳定版。打开新终端，macOS、Linux 用 `python3 --version`，Windows 用 `py -3 --version`。应看到 Python 3 和具体版本。为后续课程留好环境，建议用 3.11 或 3.12。看见 3.9 要先检查终端选中了哪个程序。

在空的练习目录创建 UTF-8 文本文件 `scores.py`，将下面几行全部复制进去。保留空格，不复制外层框。

```python
scores = [2, -1, 4]
total = 0
for n in scores:
    if n > 0:
        total = total + n
print(total)
```

在同目录运行 `python3 scores.py` 或 `py -3 scores.py`，只输出一行 6。下文示例沿用这两个入口，每段保存在单独文件中。看见 `>>>` 表示你已进入交互解释器，先输入 `exit()` 回到终端再运行文件。

## 安装了新版本，为什么终端还用旧的

在能运行上面例子的同一个终端执行下面这一行。Windows 把开头的 `python3` 换成 `py -3`。

```text
python3 -c "import sys; print(sys.executable); print(sys.version.split()[0])"
```

第一行是实际执行程序的路径，第二行是版本。若装了 3.12 却仍显示 3.9，试用 `python3.12 --version`，Windows 可试 `py -3.12 --version`。确认哪一个能显示已安装的版本，就在后续命令里沿用这个开头，包括创建虚拟环境时。也可以直接使用解释器的完整路径。不要删除系统自带的解释器。

分数脚本在一些旧版本也能运行。后面要把两列数据配对，若遇到 `TypeError: zip() takes no keyword arguments`，先核对版本。用来阻止两列长度不一致的 `strict` 参数从 Python 3.10 才支持。保留检查，换用课程建议的版本再运行。

[当前解释器](https://docs.python.org/3/library/sys.html#sys.executable) · [并排取值与长度检查](https://docs.python.org/3/library/functions.html#zip)

## 从上到下读程序

先把三个数存入列表。`for` 每轮让 n 指向下一项，`if` 只让满足条件的数进入下一层。三轮之后 total 依次为 2、2、6。最后的 print 与 for 对齐，等循环全部完成才执行。位置编号从 0 开始，`scores[1]` 得到 −1。

报 IndentationError 就从 for 和 if 的下一行查缩进，每级用四个空格。报 NameError 则检查变量名拼写和执行顺序。找不到文件时先检查扩展名和当前目录。

## 延伸核对

[Python 教程 · 第一步](https://docs.python.org/3/tutorial/introduction.html) · [流程控制](https://docs.python.org/3/tutorial/controlflow.html)
