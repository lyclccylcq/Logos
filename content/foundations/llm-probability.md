# 概率分布与 softmax

## 基本原理

概率分布描述每个候选结果发生的可能性，各项概率之和为 1。模型先给出一组原始分数（logits），每项分数叫 logit。分数可以为负，也不必加起来等于 1。softmax 把每个分数取指数，再除以所有候选的指数和，得到总和为 1 的概率分布。

## 计算概率

设候选分数为 $z_i$，归一化沿候选所在的维度进行。

$$
p_i = \frac{e^{z_i}}{\sum_j e^{z_j}}
$$

两个候选分数分别为 0 和 $\ln 3$。取指数得到 1 和 3，分母为 4，概率分别是 0.25 和 0.75。两项分数相同，就各分到一半。

## 避免指数溢出

所有分数同时减去同一个值，分子和分母会乘上相同的系数，结果不变。实际计算时通常减去最大值。

```python
from math import exp
scores = [1000, 1001]
peak = max(scores)
weights = [exp(x - peak) for x in scores]
total = sum(weights)
print([round(x / total, 3) for x in weights])
```

输出 `[0.269, 0.731]`。两项概率之比由分数差决定。这里的概率描述模型对候选的相对偏好，不能直接当成回答符合事实的概率。

## 延伸核对

[PyTorch · Softmax](https://docs.pytorch.org/docs/stable/generated/torch.nn.Softmax.html)
