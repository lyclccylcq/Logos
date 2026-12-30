// Section, foundation, heading. Active rows also have a prompt, answer and pitfall.
export default [
  [
    "read-a-peft-0052",
    "llm-tuning",
    "五种名字下，究竟改了哪里",
    "同一层从 8 维映射到 8 维，LoRA 秩从 1 提到 4。还能照抄某个固定的训练参数比例吗？",
    "不能。忽略偏置，新增参数从 1×(8+8)=16 变成 4×(8+8)=64，已和原层的权重数量相同。还要指明分母是单层还是整个模型。",
    "把一份实验设置的比例当成方法的固有常数。",
  ],
];
