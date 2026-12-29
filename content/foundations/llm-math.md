# 向量、矩阵与相似度

## 基本原理

向量是按固定顺序排列的一组数，同一个位置要代表相同维度。矩阵可以把多个向量按行排在一起。机器学习中，一行常表示一个样本，一列对应一个特征。

## 点积与矩阵乘法

点积把相同位置的数相乘再求和。`[1, 2]` 与 `[3, 4]` 的点积是 `1×3 + 2×4 = 11`。两个向量的维数必须相同。

矩阵相乘时，左边的列数要等于右边的行数。`(m × n)·(n × p)` 得到 `m × p`。结果第 i 行第 j 列是左矩阵第 i 行与右矩阵第 j 列的点积。若每行是一条向量，计算两组向量的两两点积可用 `A @ B.T`。

## 余弦相似度

把点积除以两条向量的长度之积，就可以比较方向。非零向量同向时结果为 1，正交时为 0，反向时为 −1。

```python
from math import sqrt

def cosine(a, b):
    if len(a) != len(b):
        raise ValueError("维度必须相同")
    na = sqrt(sum(x * x for x in a))
    nb = sqrt(sum(x * x for x in b))
    if na == 0 or nb == 0:
        raise ValueError("零向量没有这里定义的余弦相似度")
    return sum(x * y for x, y in zip(a, b)) / (na * nb)

print(cosine([1, 0], [1, 1])) # 约 0.7071
```

把一个非零向量放大 3 倍，点积也放大 3 倍，余弦相似度保持不变。零向量长度为 0，需要单独处理。

## 延伸核对

[PyTorch：张量基础](https://pytorch.org/tutorials/beginner/basics/tensorqs_tutorial.html) · [PyTorch：自动微分](https://pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html)
