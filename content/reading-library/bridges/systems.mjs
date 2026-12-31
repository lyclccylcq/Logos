// Section ID, lesson/heading pairs, independent prompt, self-check, further reading.
export default [
  [
    "read-a-system-0003",
    [
      ["systems-design", "在图上标出一次请求和两条失败路线"],
      ["inference-paging", "让已经完成的请求退出"],
    ],
    "初始队列为空，每秒到达 12 条、稳定处理 10 条，另有十个等待位，没有其他节点或取消。第几秒将满？接下来怎样保证服务可控？",
    "每秒增加两项，第 5 秒末满，第 6 秒起每秒有两条无法直接接纳。结合限额、排队时限、降级和扩容，观察缓存余量、首词元等待、完成数与拒绝数。",
  ],
  [
    "read-a-system-0066",
    [
      ["systems-parallel", "选择并行方式"],
      ["llm-training", "从空目录开始训练一张小表"],
    ],
    "模型副本放得下与单层也放不下时，先按哪个方向拆？各部分状态又怎样分摊？",
    "区分样本、特征和层三种切法，说明梯度加权、部分和通信与流水线气泡。ZeRO 依次分摊优化器、梯度和参数，峰值仍要测。",
  ],
];
