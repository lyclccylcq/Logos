# Python 对象、引用与迭代器

## 基本原理

Python 中的对象有类型和值，变量名通过引用指向对象。列表是能按位置读写的一组对象。`b = a` 让两个名字指向同一个对象。`a: list[int]` 是类型提示，运行时不会自动转换其中的元素。

## 创建与复制列表

第一遍先做本段和“在画图后跑一次”，两段代码不要拼接。把后面的六行从 a 的赋值一直复制到 print，存为 `copies.py`，用 `python3 copies.py` 运行。Windows 可用 `py -3 copies.py`。看懂内外两层后，再回头读迭代器。

`a = [1, 2]` 创建列表，`a[0]` 读取第一项，`a.append(3)` 在末尾追加，`a.pop()` 移除并返回最后一项。空列表直接 `pop()` 会引发 `IndexError`。

`b = a.copy()` 创建新列表，但嵌套对象仍可共享。嵌套的可变对象也需要独立时，再考虑 `copy.deepcopy(a)`。

## 逐项读取

可迭代对象能提供一个迭代器。迭代器记住下一次要读的位置，读取不会删除列表元素。

```python
it = iter([1, 2])
print(next(it), next(it), next(it, None))
```

输出 `1 2 None`。最后一次返回指定的默认值。没有默认值时，读完会抛出 `StopIteration`。`for` 会自动处理结束条件。含 `yield` 的生成器函数在调用时返回一个迭代器，每次读取才继续执行。

## 在画图后跑一次

```python
a = [[1]]
b = a
c = a.copy()
a.append([9])
a[0].append(2)
print(b, c)
```

输出 `[[1, 2], [9]] [[1, 2]]`。第一次追加落在外层，b 跟随，c 不变。第二次追加落在共同的内层列表，两个结果都能看到。到[嵌套列表与生成器练习](#/library/read-foundation-python-iteration)时再换成深复制，对照哪处不再共享。

## 需要固定位置还是继续追加

列表 `[1, 2]` 和元组 `(1, 2)` 都可以依次读取，也能用下标 0 取得第一项。列表能追加、删除或替换格子。元组一经创建就不能换掉其中的格子。只有一项的元组写 `(1,)`，省掉逗号的 `(1)` 只是数字。

在终端输入 `python3`（Windows 用 `py -3`），看到 `>>>` 后逐行试。依次输入 `line = [1]`、`pair = (line, 2)`、`line.append(3)` 和 `print(pair)`，得到 `([1, 3], 2)`。继续试 `pair[0] = []`，会收到 TypeError。元组保留对同一列表的引用，列表自身仍能变化。输入 `exit()` 回到终端，再运行脚本。

要不断增加笔记就选列表。要表示固定的行列坐标，可以用两个整数构成元组。若要把元组作为字典的键，还要逐个考虑元素能否被哈希。含普通列表的元组不行。

[Python 序列类型](https://docs.python.org/3/library/stdtypes.html#sequence-types-list-tuple-range)

## 延伸核对

[Python 类与迭代器](https://docs.python.org/3/tutorial/classes.html)
