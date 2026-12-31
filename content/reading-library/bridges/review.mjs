// Section ID, lesson/heading pairs, independent prompt, self-check, further reading.
export default [
  [
    "read-a-questions-0007",
    [
      ["llm-transformer", "计算一个注意力头"],
      ["systems-design", "在图上标出一次请求和两条失败路线"],
    ],
    "从两项等分注意力讲到多轮服务。哪份数据可留、哪份必须隔离？",
    "值为 2、6 时输出 4。生成时可保留相同前缀对应的键值，隔离会话、身份和模型版本。对新输入重新算查询，结束时释放占用。本组还含偏好学习与检索，可逐问练。",
    ["read-foundation-coding-shapes"],
  ],
  [
    "read-a-questions-0028",
    [
      ["llm-blocks", "从一层走到模型输出"],
      ["llm-policy", "先认清人类反馈在哪里"],
    ],
    "用一句翻译请求串起输入、生成和人的偏好。哪一步会用到另一份回答？",
    "编码源句，解码器读取前缀和源表示生成目标。偏好训练可比较同一源句的两份译文。说明监督示范、偏好排序和策略更新有不同信号。",
    [
      "read-hb-transformer-b335cb34438b03",
      "read-hb-transformer-fb7d82455ca2bf",
    ],
  ],
  [
    "read-a-questions-0043",
    [
      ["llm-tokens", "自己记录两轮 BPE"],
      ["inference-quantization", "用同一批数据比较两种训练后量化"],
    ],
    "换分词器与换权重量化方法后，回答都变短了。怎样分辨原因？",
    "固定语料，核对分词、词表与模型配套，分别比较词元数、截断和停止原因。量化单独对照同一模型的任务质量与速度，避免把两项一起改。",
    ["read-foundation-llm-text"],
  ],
  [
    "read-a-questions-0058",
    [
      ["agents-loop", "两次调用得到一条引文"],
      ["agents-reliability", "看清超时前后发生了什么"],
    ],
    "查资料再写入结果，写入回执丢了，能否直接重做整条流程？",
    "先分清只读步骤和有副作用的动作，按同一请求号核实写入，保留阶段状态。没有可靠查证途径时停下转人工，不能把超时当失败。",
  ],
  [
    "read-a-questions-0073",
    [
      ["llm-blocks", "逐位置再变换一次"],
      ["coding-flops", "亲手把六项加起来"],
    ],
    "批量 B、长度 T、输入宽 d 与中间宽 f 都固定。把两矩阵的前馈层换成三矩阵的门控结构，主要运算量怎样变？",
    "普通前馈约 4BTdf，门控版本约 6BTdf。固定宽度，主要前馈矩阵运算变为 1.5 倍。注意力、词表和其余操作另算。",
    ["read-foundation-llm-math", "read-foundation-coding-shapes"],
  ],
  [
    "read-a-questions-0088",
    [
      ["llm-transformer", "为什么把分数变成一行权重"],
      ["inference-paging", "让已经完成的请求退出"],
    ],
    "请求 A 结束后，新请求 C 进来。若旧位置的分数比新位置还高，直接做 softmax 会怎样？",
    "先按请求隔离缓存与可见范围。只在许可位置把分数转成非负且合计为一的权重，全部不可见另作处理。补位时清理旧映射，不能让无关位置参与归一化。",
    ["read-foundation-llm-probability"],
  ],
  [
    "read-a-questions-0103",
    [
      ["rag-pipeline", "从两条记录走到一句话"],
      ["rag-evaluation", "手算一份 Ragas 指标记录"],
    ],
    "答复给了正确的闭馆日期，漏了同时被问到的票价。先查哪个环节？",
    "先查授权证据里有没有票价，再看召回、排序、送入模型的片段和生成答案。已有陈述都能对上时，覆盖仍可能不足。",
    ["read-foundation-rag-retrieval"],
  ],
  [
    "read-a-questions-0116",
    [
      ["systems-parallel", "同一个计算按轴拆还是按层拆"],
      ["systems-compute", "三人接力把结果送到每一处"],
    ],
    "两个进程只有一份样本和三份样本，怎么确认拆分没有改变更新？",
    "固定初值和样本，用梯度和、样本数做集体求和再除，比较一次合并更新与分开更新的结果。用误差界和训练配置解释差别。",
  ],
  [
    "read-a-questions-0129",
    [
      ["safety-permissions", "沿一份公告找风险"],
      ["safety-evaluation", "演练一次受控的安全复核"],
    ],
    "规则改严后越界返回减少，是否可以直接宣布变好了？",
    "还需核对正常请求误拒、不同群体差异和服务端动作记录。用同版本测试集、保留的新样本及人工复核验证修复。",
  ],
  [
    "read-a-questions-0140",
    [
      ["inference-runtime", "给三种缓存分别列清单"],
      ["inference-acceleration", "为什么拒绝后还要补一次"],
    ],
    "把键值缓存压小和让草稿一次多猜几项分别可能改善什么？在什么情况下反而得不偿失？",
    "前者可能释放并发容量，后者在草稿命中率足够时减少目标调用轮次。分开测首项等待、后续间隔、内存和质量，核对采样的修正分布。",
  ],
  [
    "read-a-questions-0151",
    [
      ["llm-blocks", "从一层走到模型输出"],
      ["review-learning", "给不同错误安排不同的下一题"],
    ],
    "学生总把查看当成删除，应先换更大的模型吗？",
    "先让学生预测具体操作前后的长度，核对依据，给一题只改一个条件的练习。用隔天的陌生题验证是否学会，再判断要不要增加推理预算。",
    [
      "read-hb-transformer-b335cb34438b03",
      "read-hb-transformer-fb7d82455ca2bf",
    ],
  ],
];
