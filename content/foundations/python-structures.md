# 字典、切片与推导式

## 基本原理

字典让程序按名字找到一份记录里的字段。列表适合按顺序找第几项。把记录里的数字列表取出来后，可以只选一段，也可以让每个数按同一个规则产生新值。

## 先按名字，再按位置

```python
entry = {"title": "A", "scores": [2, -1, 4]}
scores = entry["scores"]
print(entry.get("owner", "unknown"))
print(scores[1:3], scores[-1])
positive = [n for n in scores if n > 0]
print(positive, sum(positive))
```

输出三行，依次是 unknown、[-1, 4] 4、[2, 4] 6。get 在找不到指定键时返回给定默认值。负下标 −1 表示末项。推导式从 scores 依次拿出 n，只把满足条件的 n 放进新列表。原列表仍有三项。

想知道某个键存不存在，用 `"owner" in entry`。要数不同的数字个数，可以试 `len(set([2, 2, 4]))`，结果为 2。集合去掉重复项，不负责保存原先的位置。

## 把两列按位置对齐

```python
left = [2, 3]
right = [4, 5]
products = [x * y for x, y in zip(left, right, strict=True)]
print(products, sum(products))
for i, value in enumerate(products):
    print(i, value)
```

第一行得到 [8, 15] 23。zip 将 2 与 4、3 与 5 配对，x 和 y 分别接住这一对的左右值。enumerate 补上从 0 开始的位置，后两行依次为 0 8、1 15。strict 参数要求长度一致，使用 Python 3.10 或更高版本。

## 延伸核对

[Python 数据结构](https://docs.python.org/3/tutorial/datastructures.html) · [zip 的参数](https://docs.python.org/3/library/functions.html#zip)
