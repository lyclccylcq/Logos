# Python 对象、引用与迭代器

## 基本原理

Python 中的对象有类型和值，变量名通过引用指向对象。列表是能按位置读写的一组对象。`b = a` 让两个名字指向同一个对象。`a: list[int]` 是类型提示，运行时不会自动转换其中的元素。

## 创建与复制列表

`a = [1, 2]` 创建列表，`a[0]` 读取第一项，`a.append(3)` 在末尾追加，`a.pop()` 移除并返回最后一项。空列表直接 `pop()` 会引发 `IndexError`。

`b = a.copy()` 创建新列表，但嵌套对象仍可共享。嵌套的可变对象也需要独立时，再考虑 `copy.deepcopy(a)`。

## 逐项读取

可迭代对象能提供一个迭代器。迭代器记住下一次要读的位置，读取不会删除列表元素。

```python
it = iter([1, 2])
print(next(it), next(it), next(it, None))
```

输出 `1 2 None`。最后一次返回指定的默认值。没有默认值时，读完会抛出 `StopIteration`。`for` 会自动处理结束条件。含 `yield` 的生成器函数在调用时返回一个迭代器，每次读取才继续执行。

## 延伸核对

[Python 类与迭代器](https://docs.python.org/3/tutorial/classes.html)
