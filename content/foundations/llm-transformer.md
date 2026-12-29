# Transformer 自注意力机制

## 基本原理

Transformer 是一种用注意力机制处理序列的神经网络。自注意力让序列中的每个位置按相关程度汇集其他可见位置的信息。输入矩阵 $X$ 的每一行表示一个位置。用三组权重分别算出查询 $Q=XW_Q$、键 $K=XW_K$ 和值 $V=XW_V$。查询和键决定关注程度，值提供要汇集的内容。

## 计算一个注意力头

$$
\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}+M\right)V
$$

1. 用每个查询和所有键做点积。键矩阵转置后，`4×8` 的 Q 和 `6×8` 的 K 得到 `4×6` 的分数矩阵。
2. 除以键维度的平方根，控制分数尺度。把掩码 $M$ 加到分数上，可见位置加 0，被遮住的位置加负无穷。
3. 对每个查询沿键的方向做 softmax，再用得到的权重加权求和。分数为 1、0 时权重约为 0.731、0.269，值为 2、6 时，结果约为 3.076。

## 屏蔽未来位置

因果掩码只允许访问当前位置和之前的位置，填充掩码排除补齐项。要在归一化前排除不可见位置，分数设为 0 仍会分到权重。

```python
from math import exp

def attend(q, keys, values, visible):
    scores = [q * k for k in keys[:visible]]
    peak = max(scores)
    masses = [exp(s - peak) for s in scores]
    return sum(a * v for a, v in zip(masses, values)) / sum(masses)

for i, q in enumerate([0, 1, 2], start=1):
    print(round(attend(q, [1, 0, 0], [2, 6, 12], i), 3))
```

这里键和值都是一维，缩放因子为 1，每行至少能看到一个位置。输出依次为 `2.0`、`3.076` 和 `3.491`。把最后一个值 12 改大，只有最后一行会变。

## 从单头到模型输出

多头注意力分别计算多组投影，再拼接并投影。位置编码或 RoPE 提供顺序信息。前馈层对各位置单独变换，残差连接把输入加回，层归一化调节数值尺度。最终通过输出投影得到词表分数。

## 延伸核对

[Attention Is All You Need](https://arxiv.org/abs/1706.03762) · [PyTorch：scaled dot-product attention](https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html)
