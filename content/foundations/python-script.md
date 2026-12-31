# Python 脚本的执行顺序与入口

## 基本原理

Python 脚本是按语法写成的文本。解释器先检查语法，再从入口执行。变量名指向当前的对象，赋值会让这个名字指向新的结果。用一个脚本可以反复改变输入，再看同一规则如何生效。

## 解释器如何读取文件

把 Python 解释器理解为按语法读懂程序的执行者。脚本是一份文本，解释器才是运行它的程序。同一段脚本可以被不同版本的解释器读取。

以下是 scores.py 的内容。total 从零开始，缩进相同的语句处于同一层。

```python
scores = [2, -1, 4]
total = 0
for n in scores:
    if n > 0:
        total = total + n
print(total)
```

结果只显示一行 6。每轮都改变 total，但 print 与循环头对齐，等循环结束才执行一次。

## 为什么同一段代码可能由不同版本解释

下面这行示例要求解释器报告自身位置与版本。关注两个字段分别表示什么。

```text
python3 -c "import sys; print(sys.executable); print(sys.version.split()[0])"
```

第一行是实际执行程序的路径，第二行是版本。假设电脑上已有 3.12，这里却显示 3.9，说明本次选中的是另一个版本。这也是为什么比较两个运行结果时需要确认解释器路径。

同一台机器可以有多个解释器。某个库在一个环境中可用，不能保证另一个解释器也能找到它。

[当前解释器](https://docs.python.org/3/library/sys.html#sys.executable) · [并排取值与长度检查](https://docs.python.org/3/library/functions.html#zip)

## 从上到下读程序

先把三个数存入列表。`for` 每轮让 n 指向下一项，`if` 只让满足条件的数进入下一层。三轮之后 total 依次为 2、2、6。最后的 print 与 for 对齐，等循环全部完成才执行。位置编号从 0 开始，`scores[1]` 得到 −1。

报 IndentationError 就从 for 和 if 的下一行查缩进，每级用四个空格。报 NameError 则检查变量名拼写和执行顺序。找不到文件时先检查扩展名和当前目录。

## 延伸核对

[Python 教程 · 第一步](https://docs.python.org/3/tutorial/introduction.html) · [流程控制](https://docs.python.org/3/tutorial/controlflow.html)
