# 生成与解码 · 情景问答

## 1. 每一步都挑分数最高的，为什么整句未必最好？

贪心只比较当前一步，看不到没选中的前缀后面还有哪些机会。联合概率要把每一步在该前缀下的条件概率乘起来。

### 写出四个结果再决定

先选 A 的概率为 0.6，B 为 0.4。在 A 后选 x、y 的概率为 0.5、0.5，在 B 后为 0.1、0.9。于是 Ax 与 Ay 各得 0.30，Bx 得 0.04，By 得 0.36。第一轮只留 A，第二轮就不可能再选 By。用 notes-serving 的 search.py 可以核对。

### 追问

束宽增大通常要保留更多中间状态。只要某轮剪掉了更有潜力的路径，就仍可能错过全局最优。还要说明停止与长度计分规则，最高概率本身也不能证明答案符合事实。

[束搜索参数](https://huggingface.co/docs/transformers/v4.47.1/en/main_classes/text_generation) · [生成策略](https://huggingface.co/docs/transformers/generation_strategies)
