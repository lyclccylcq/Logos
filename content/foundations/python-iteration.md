# 从列表到生成器

## 基本原理

容器里放的元素也可以是容器。浅复制把外层分开，元素指到哪里通常保持不变。迭代器另有一个变化的状态，即读到了哪里。生成器把产生下一项的计算留到读取那一刻执行。

## 画出共享的内层

```python
from copy import deepcopy
a = [[1]]
b = a.copy()
c = deepcopy(a)
a[0].append(2)
print(a, b, c)
```

输出 `[[1, 2]] [[1, 2]] [[1]]`。a 和 b 的第一个格子仍指向同一内层对象。元组也能装可变列表。`pair = (a[0],)` 固定了格子指向谁，仍能观察到列表内部的变化。

## 让循环停在 yield

```python
def doubles():
    for n in [1, 2, 3]:
        yield 2 * n

it = doubles()
print(next(it), next(it))
```

输出 `2 4`。调用 doubles 先得到一个生成器。第一次 next 跑到首个 yield 暂停，第二次继续循环。逐项生产可避免预先构造所有结果，但输入、缓存和保留的局部变量仍占用内存。

## 谁保存读到了哪里

一张列表可以分别交给两个人从头遍历。设 `items = [3, 5]`，分别执行 `a = iter(items)`、`b = iter(items)`。两次 `next(a)` 读出 3 和 5，再调用一次会引发 StopIteration。此时 `next(b)` 仍从 3 开始。for 在内部处理这种正常的结束信号。

可以给 iter 取得游标的对象称为可迭代对象。可以不断交给 next 取下一项，并且 iter 返回它自身的对象称为迭代器。生成器对象符合这一约定，另外还能保存函数暂停处的局部状态。普通列表是可迭代对象，不能直接用 next 读取。

[Python 迭代器](https://docs.python.org/3/tutorial/classes.html#iterators)

## 延伸核对

[复制操作](https://docs.python.org/3/library/copy.html) · [生成器](https://docs.python.org/3/tutorial/classes.html#generators)
