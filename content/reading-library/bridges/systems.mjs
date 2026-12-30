// Section ID, lesson/heading pairs, independent prompt, self-check, further reading.
export default [
  [
    "read-a-system-0003",
    [
      ["systems-design", "在图上标出一次请求和两条失败路线"],
      ["inference-paging", "让已经完成的请求退出"],
    ],
    "到达速率 12，处理速率 10，只有十个等待位。积压多久后必须做决定？",
    "稳定且初始空队列时每秒增加两项，约五秒满。串起鉴权、准入、调度、缓存、流式结果、取消、扩容与回退，逐段给指标。",
  ],
  [
    "read-a-system-0066",
    [
      ["systems-parallel", "同一个计算按轴拆还是按层拆"],
      ["llm-training", "从空目录开始训练一张小表"],
    ],
    "模型副本放得下与单层也放不下时，先按哪个方向拆？各部分状态又怎样分摊？",
    "区分样本、特征和层三种切法，说明梯度加权、部分和通信与流水线气泡。ZeRO 依次分摊优化器、梯度和参数，峰值仍要测。",
  ],
];
