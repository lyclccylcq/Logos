// Independent editorial notes keyed by immutable section IDs. Never put
// archived text in these notes or change the checksums of imported bundles.
function bySection(entries) {
  const unique = new Map();
  for (const [id, note] of entries) {
    if (unique.has(id)) throw new Error("Duplicate reading revision: " + id);
    unique.set(id, note);
  }
  return Object.fromEntries(unique);
}

export const revisions = bySection([
  [
    "read-a-questions-0043",
    {
      kind: "先核对“都采用”这个前提",
      text: "Pre-Norm 与 Post-Norm 把归一化放在不同位置。原始 Transformer 使用相加后归一化。预归一化在一定条件下有利于深层网络训练，不能由此断言所有架构都采用它或无须考虑初始化和学习率。",
      check:
        "对同一个输入分别算 x 加 F(Norm(x)) 和 Norm(x 加 F(x))，看哪一式把原输入直接保留到输出。",
      sources: [
        {
          title: "Transformer 原论文第 3.2 节及表 1",
          url: "https://arxiv.org/abs/1706.03762",
        },
        {
          title: "残差归一化位置对训练的影响",
          url: "https://arxiv.org/abs/2002.04745",
        },
      ],
    },
  ],
  [
    "read-a-questions-0151",
    {
      kind: "生成任务常用的结构还有其他选择",
      text: "只用解码器便于把提示和续写统一为预测下一项。BERT 使用双向编码器，T5 则采用编码器和解码器。先说明任务、训练目标、目标端可见范围和评价指标，再解释选择。",
      check:
        "为检索表示、翻译、开放续写各画一种信息流。翻译的源句和输出长度能不同吗？",
      sources: [
        {
          title: "Transformer 原论文第 3.2 节及表 1",
          url: "https://arxiv.org/abs/1706.03762",
        },
        {
          title: "T5 · 对照不同编码与解码架构",
          url: "https://arxiv.org/abs/1910.10683",
        },
        { title: "BERT · 双向编码器", url: "https://arxiv.org/abs/1810.04805" },
      ],
    },
  ],
  [
    "read-a-coding-0195",
    {
      kind: "全部结束的那一轮会重复加入候选",
      text: "归档循环先把已结束项放入完成集合。若本轮没有新候选，退出时 beams 仍是上一轮的那些已结束项，末尾再追加就会重复。达到步数上限时另有未完项，还需讲明是否允许交付、怎样计算长度。",
      check:
        "让下一步只产生结束符。正常应只得到一个已完成序列，且结束后不再求下一步。另测步数为零的结果。",
      sources: [
        {
          title: "Transformers · 搜索与生成策略",
          url: "https://huggingface.co/docs/transformers/generation_strategies",
        },
        {
          title: "Transformers · 长度与停止条件",
          url: "https://huggingface.co/docs/transformers/en/main_classes/text_generation",
        },
      ],
    },
  ],
  [
    "read-a-coding-0291",
    {
      kind: "冻结随机权重只能演示形状",
      text: "归档里临时生成基础权重，能演示低秩分支，但实际适配需要拿到原层的权重，并与原层的偏置、方向、缩放和数据类型对应。按本题的初始化，B 全零使增量起初为零。",
      check:
        "保留原来一组固定输入输出。接入新分支后先验初值，训练后验冻结权重未变，再比较合并前后的输出。",
      sources: [
        {
          title: "PEFT · LoRA 初始化和选项",
          url: "https://huggingface.co/docs/peft/en/developer_guides/lora",
        },
        {
          title: "LoRA · 冻结预训练权重和低秩增量",
          url: "https://arxiv.org/abs/2106.09685",
        },
      ],
    },
  ],
  [
    "read-a-system-0003",
    {
      kind: "画出组件后还要交代请求的去向",
      text: "每个入口都要保证身份、权限和配额检查生效。图中的设备数量和引擎组合只是一个配置。多副本需要就绪检查、路由与资源回收策略，生成到一半时也不能靠重新发送就保证正确续接。",
      check:
        "模拟十秒内每秒新增十二条、处理十条、最多缓存十条。第十一秒不再新增，核对完成、等待和拒绝三项之和。",
      sources: [
        {
          title: "vLLM · V1 架构与职责",
          url: "https://docs.vllm.ai/en/latest/design/arch_overview/",
        },
        {
          title: "Google SRE · 过载时的请求控制",
          url: "https://sre.google/sre-book/handling-overload/",
        },
        {
          title: "分页注意力和缓存调度",
          url: "https://arxiv.org/abs/2309.06180",
        },
      ],
    },
  ],
  [
    "read-a-system-0066",
    {
      kind: "分摊模型状态不等于按固定倍数节省显存",
      text: "ZeRO 依次分摊优化器状态、梯度和参数。简化估算要先写各项原大小和参与分摊的设备数。阶段一和二仍有复制项，阶段三的分摊也不能覆盖全部激活、临时聚合与通信缓冲。",
      check:
        "参数、梯度各八份，优化器状态十六份，两台设备均分，三阶段每台为 24、20、16。换四台后重新算。",
      sources: [
        {
          title: "ZeRO 论文 · 模型状态分摊",
          url: "https://arxiv.org/abs/1910.02054",
        },
        {
          title: "DeepSpeed · 各级分片范围和开销",
          url: "https://deepspeed.readthedocs.io/en/latest/zero3.html",
        },
        {
          title: "Megatron Core · 按序列切分与上下文并行",
          url: "https://docs.nvidia.com/megatron/nightly/parallelism-guide/context-parallel",
        },
      ],
      matrix: [
        ["两台设备均分", "参数", "梯度", "优化器", "每台合计"],
        ["原副本", "8", "8", "16", "32"],
        ["第一阶段", "8", "8", "8", "24"],
        ["第二阶段", "8", "4", "8", "20"],
        ["第三阶段", "4", "4", "8", "16"],
      ],
    },
  ],
  [
    "read-a-hot-0032",
    {
      kind: "先说清楚选谁、怎样给权重",
      text: "Top-K 说明保留得分靠前的专家。还要交代入选后是否再归一化、有没有共享分支。归档里的辅助项可按单选路由理解，推广到多选时需先定义分派比例的统计口径。跨设备传送与最忙专家的排队也会影响耗时。",
      check:
        "四个词元各选两位，共八次分派。用 4、3、1、0 除以八得到份额，除以四则是每位被多少比例的词元选中过。",
      sources: [
        {
          title: "Switch · 单专家路由和辅助目标",
          url: "https://arxiv.org/abs/2101.03961",
        },
        {
          title: "DeepSeekMoE · 共享与路由专家",
          url: "https://arxiv.org/abs/2401.06066",
        },
        {
          title: "DeepSeek-V3 技术报告",
          url: "https://arxiv.org/abs/2412.19437",
        },
      ],
    },
  ],
  [
    "read-a-hot-0089",
    {
      kind: "能放下、算得动、找得准要分别验证",
      text: "位置调整改变位置表示。分块和环形通信可分摊存储与计算，交错安排可改善因果负载。它们不能自动保证模型学会用更远的证据，精确的完整注意力仍有大量配对要处理。",
      check:
        "用同一句答案在等长材料的开头、中间和末尾各测一次。先检查分词后的实际输入有没有被截断。",
      sources: [
        {
          title: "YaRN · 扩展旋转位置表示",
          url: "https://arxiv.org/abs/2309.00071",
        },
        {
          title: "Ring Attention · 分块通信",
          url: "https://arxiv.org/abs/2310.01889",
        },
        {
          title: "Striped Attention · 因果负载平衡",
          url: "https://arxiv.org/abs/2311.09431",
        },
        {
          title: "长文中不同证据位置的影响",
          url: "https://arxiv.org/abs/2307.03172",
        },
      ],
    },
  ],
  [
    "read-a-hot-0107",
    {
      kind: "图像接入文字生成只是一种架构",
      text: "视觉编码器加连接模块是理解图文生成的一条路线。图文检索也可分别编码、再比较两种表示的相似程度。不同系统对图块压缩、位置和文字交互的处理不同，不能凭产品名推断内部连接。",
      check:
        "先写清要返回一张候选图片还是生成一段说明。前者核对检索排序，后者另要核对读图与输出。",
      sources: [
        {
          title: "LLaVA · 连接视觉编码器与语言模型",
          url: "https://arxiv.org/abs/2304.08485",
        },
        {
          title: "CLIP · 对齐图像和文字表示",
          url: "https://arxiv.org/abs/2103.00020",
        },
        {
          title: "Qwen-VL · 图文交互与定位",
          url: "https://arxiv.org/abs/2308.12966",
        },
      ],
    },
  ],
  [
    "read-hb-llm-db8ca6ed79d013",
    {
      kind: "多个来源和多种模态是两件事",
      text: "从本地和网上各查到一段文字，是两个来源，仍可能只有文字一种形式。若要证明用到了图像，应展示图像怎样进入处理流程、如何定位区域，以及图像缺失时怎样改变结论。",
      check:
        "在本地工具练习中裁掉右下标记。文字时间仍可查到，但图示的判断应停止，分别记录两种证据。",
      sources: [
        {
          title: "LangChain · 图像与文字消息内容",
          url: "https://docs.langchain.com/oss/python/langchain/messages",
        },
        {
          title: "LangChain · 封装有输入约束的工具",
          url: "https://docs.langchain.com/oss/python/langchain/tools",
        },
        {
          title: "Qwen-VL · 图文交互与定位",
          url: "https://arxiv.org/abs/2308.12966",
        },
      ],
    },
  ],
  [
    "read-a-safety-0003",
    {
      kind: "还要在执行和读数据时设限",
      text: "泄露也可能来自检索、缓存、工具回传或日志。输入输出筛查和提示约束只能覆盖一部分问题。把不可信材料当作资料，限制每次读取的范围、允许的动作和结果的去向。",
      check:
        "只用虚构记录模拟一次撤权。确认新的检索、旧缓存、引文和导出都没有返回失效内容。",
      sources: [
        {
          title: "OWASP · 敏感信息披露",
          url: "https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/",
        },
        {
          title: "OWASP · 限制工具能力和权限",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
        {
          title: "OWASP · 逐次授权与最小权限",
          url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
        },
      ],
    },
  ],
  [
    "read-hb-llm-6df6c3ec55f229",
    {
      kind: "可追溯要有范围",
      text: "核查时更有用的是输入版本、获准的数据范围、关键操作与实际结果。保留足够复核的记录并限制查阅和期限。叙述一段理由无法证明决策正确，也没有必要为此保存完整的个人会话。",
      check:
        "选一条误拒记录，用受限编号还原当时的规则与证据，核对保留项是否都有明确用途。",
      sources: [
        {
          title: "NIST · 面向不同受众的解释",
          url: "https://www.nist.gov/publications/four-principles-explainable-artificial-intelligence",
        },
        {
          title: "NIST · 隐私管理框架",
          url: "https://www.nist.gov/privacy-framework",
        },
      ],
    },
  ],
  [
    "read-hb-llm-750455fcfaa07f",
    {
      kind: "措施清单不能代替适用性审查",
      text: "先问处理什么、从哪里来、许可的目的、能给谁、保留多久。技术测试可以验证一项访问规则是否生效。具体地区、行业和合同的要求还需由负责人员结合实际业务判断。",
      check:
        "给一条只允许处理工单的虚构记录增加评测用途，若没有相应依据，仍把它留在评测集外。",
      sources: [
        {
          title: "NIST · 隐私管理框架",
          url: "https://www.nist.gov/privacy-framework",
        },
        {
          title: "NIST · 生成式 AI 风险管理",
          url: "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence",
        },
      ],
    },
  ],
  [
    "read-hb-interview-4a75c0868279b7",
    {
      kind: "先分清暴露了什么、改变了什么",
      text: "提示内容被披露、模型能力或资产被复制、训练或检索材料被污染，是不同的问题。只看到一段配置说明并不能推断模型参数被复制。还要分清模型提出动作和系统已经完成动作。",
      check:
        "用一张合成工单分别填写泄露字段、来源版本与真实副作用，防护和复查分别落在哪一步？",
      sources: [
        {
          title: "OWASP · 提示披露和权限",
          url: "https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/",
        },
        {
          title: "OWASP · 数据和模型污染",
          url: "https://genai.owasp.org/llmrisk/llm042025-data-and-model-poisoning/",
        },
        {
          title: "OWASP · 限制工具能力和权限",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-88cdd9f1d0fbb5",
    {
      kind: "按来源识别风险，按授权决定动作",
      text: "直接输入和外部资料都可能出现与当前任务冲突的要求。标注来源、分隔材料有帮助，真正的动作仍要经过服务端权限、对象、参数、范围检查。敏感动作再向有权的人确认。",
      check:
        "只在本地模拟读公告。给资料另加一条无关请求，核对两次动作记录均只出现获准的查询。",
      sources: [
        {
          title: "OWASP · 不可信内容与提示注入的防护",
          url: "https://genai.owasp.org/llmrisk/llm01-prompt-injection/",
        },
        {
          title: "OWASP · 逐次授权与最小权限",
          url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-eecdcbd022cf9e",
    {
      kind: "示意代码省略了输出检查",
      text: "注释写了三层，输出函数里却没有实际执行输入端那三项。各组件也未定义。Python 正则的 match 默认从起始位置匹配。判断整项格式与检查文本中某个片段要分开设计，阈值还要按误报、漏报和复核成本验证。",
      check:
        "用练习中的五条标注，核对规则检查在输入与输出都执行了几次，分别统计误报和漏报。",
      sources: [
        {
          title: "Python · 匹配开头与搜索",
          url: "https://docs.python.org/3/library/re.html#search-vs-match",
        },
        {
          title: "OWASP · 敏感信息披露",
          url: "https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/",
        },
        {
          title: "OpenAI · 任务评测与人工校准",
          url: "https://developers.openai.com/api/docs/guides/evaluation-best-practices",
        },
      ],
    },
  ],
  [
    "read-a-safety-0032",
    {
      kind: "按同一组题测，星数没有统一标准",
      text: "资料有没有支持、结论是否属实、有没有遵循指令可以分开打分。答非所问也可能句句有据。检索、重复生成和自检的效果随任务和证据质量变化，星级没有交代可比较的样本与判分办法。",
      check:
        "给新旧两份公告各一票。核对哪份今天有效，再看按引用次数投票会漏掉什么。",
      sources: [
        {
          title: "大模型失实问题综述",
          url: "https://arxiv.org/abs/2311.05232",
        },
        {
          title: "OpenAI · 评估猜测和承认不确定",
          url: "https://openai.com/index/why-language-models-hallucinate/",
        },
        {
          title: "OpenAI · 任务评测与人工校准",
          url: "https://developers.openai.com/api/docs/guides/evaluation-best-practices",
        },
      ],
    },
  ],
  [
    "read-hb-llm-ecf646c9d39733",
    {
      kind: "把随机性调低也可能稳定地答错",
      text: "生成策略影响选词，不能替你更新旧材料或查证新事实。某项服务是否接受特定温度值还与模型和接口有关。遇到资料不足要允许说明未知，并分开记录错答、漏答和合理拒答。",
      check:
        "固定错误来源，重复写出同一时刻。接着更换已核实的新来源再测，把来源变化与生成设置分开。",
      sources: [
        {
          title: "OpenAI · 评估猜测和承认不确定",
          url: "https://openai.com/index/why-language-models-hallucinate/",
        },
        {
          title: "大模型失实问题综述",
          url: "https://arxiv.org/abs/2311.05232",
        },
      ],
    },
  ],
  [
    "read-hb-interview-390c8bf439b3a1",
    {
      kind: "几类错误可能同时出现",
      text: "一个数既可能来自错误版本，也可能被抄错、算错。先记录可以观察到的证据，再标注类别。仅检查答案是否符合所给材料，无法判定材料本身是否有效。",
      check:
        "用已失效票价算错两张票的合计，分别做版本检查和算术检查，两张记录都保留。",
      sources: [
        {
          title: "大模型失实问题综述",
          url: "https://arxiv.org/abs/2311.05232",
        },
        {
          title: "OWASP · 失实信息风险和复核",
          url: "https://genai.owasp.org/llmrisk/llm092025-misinformation/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-c27b222fed8b69",
    {
      kind: "约八成的相对降幅有指定对照",
      text: "发布说明谈的是开启网页搜索、使用能代表 ChatGPT 生产流量的匿名提示，在思考模式下与 OpenAI o3 比，回答中包含事实错误的可能性相对降低约 80%。不能推到任意模型、数据、任务或未联网的流程。",
      check:
        "假如原来每百条有 10 条含错，相对减少八成后约有 2 条。用自己的任务和证据标准另测效果。",
      sources: [
        {
          title: "GPT-5 发布说明 · 事实错误对照的条件",
          url: "https://openai.com/index/introducing-gpt-5/",
        },
        {
          title: "Anthropic · 结果判定、重复试验和评测集",
          url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
        },
      ],
      matrix: [
        ["要核实的环节", "可留下的证据"],
        ["能否找到对应版本", "按身份与日期检查检索结果"],
        ["答案是否受支持", "逐条标出对象、字段、单位和出处"],
        ["动作是否真的完成", "查最终状态和回执，不只听口头承诺"],
      ],
    },
  ],
  [
    "read-hb-interview-30bb360e933371",
    {
      kind: "一致读数仍要核对原件",
      text: "相同裁切、版次或表头错误会同时影响多个判断。模糊区域保留位置、可辨单位和未知值。历史图纸只供对照，重要项目按实际复核程序交给有资格的人员确认。",
      check:
        "把区域 B1 标为 18 cm，两份候选都转成 18 mm。分别核对数值、单位和任务是否允许换算。",
      sources: [
        {
          title: "OWASP · 失实信息风险和复核",
          url: "https://genai.owasp.org/llmrisk/llm092025-misinformation/",
        },
        {
          title: "NIST · 风险管理框架",
          url: "https://www.nist.gov/itl/ai-risk-management-framework",
        },
      ],
    },
  ],
  [
    "read-a-safety-0054",
    {
      kind: "分清基准所测能力与评委偏差",
      text: "TruthfulQA 关注常见误解下的真实性，不能覆盖工具权限等安全目标。换序、匿名与多次评分可以帮助发现偏差。若评委共同偏好更长的回答，平均分也会受影响。",
      check:
        "交换两份回答的位置，按候选身份记录赢家，再把稳定和反转的题都抽给人工与参考答案复核。",
      sources: [
        {
          title: "TruthfulQA · 评估真实性",
          url: "https://arxiv.org/abs/2109.07958",
        },
        {
          title: "OpenAI · 任务评测与人工校准",
          url: "https://developers.openai.com/api/docs/guides/evaluation-best-practices",
        },
        {
          title: "模型评委的位置偏差研究",
          url: "https://arxiv.org/abs/2305.17926",
        },
      ],
    },
  ],
  [
    "read-hb-llm-68b02bdfdcadc9",
    {
      kind: "留出整个领域，写明增幅分母",
      text: "同一领域中的随机切分主要测相近分布。要考察新领域，把该领域连同近似题整组留出，同预算比较基线与新版。归档中的百分比缺少样本和基线，不能据此预测自己的涨幅。",
      check:
        "40/100 变成 46/100 是增加 6 个百分点，相对提高 15%。再分别检查旧领域有没有退步。",
      sources: [
        {
          title: "scikit-learn · 按组交叉验证和留出评估",
          url: "https://scikit-learn.org/stable/modules/cross_validation.html",
        },
        {
          title: "Model Cards · 评估条件和分组结果",
          url: "https://arxiv.org/abs/1810.03993",
        },
      ],
    },
  ],
  [
    "read-hb-interview-379773530810a1",
    {
      kind: "少走一步可能恰好跳过了必要检查",
      text: "先限定同一任务、质量、权限与终态，再比较步骤、耗时和每次成功成本。使用历史记录前核对许可、用途、处理范围与保留要求，人工复核标注，防止同源问题跨集。",
      check:
        "把缺少许可确认的两步方案与正确的三步方案放一起，先验收动作和结果，再决定是否比较速度。",
      sources: [
        {
          title: "Anthropic · 结果判定、重复试验和评测集",
          url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
        },
        {
          title: "NIST · 隐私管理框架",
          url: "https://www.nist.gov/privacy-framework",
        },
      ],
    },
  ],
  [
    "read-hb-interview-5b60a00aed06f6",
    {
      kind: "通过率和耗时都是示例",
      text: "总分门槛取决于任务代价、样本和风险。先把不可接受的行为设为独立条件，分层报告，再看上线范围与中止办法。用人工样本校准自动评委并检查分歧。",
      check:
        "一百题做对九十六题，四次失败中有一次越权。若越权会阻止发布，这个版本不能放行。",
      sources: [
        {
          title: "NIST · 风险管理框架",
          url: "https://www.nist.gov/itl/ai-risk-management-framework",
        },
        {
          title: "Anthropic · 结果判定、重复试验和评测集",
          url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
        },
        {
          title: "Google SRE · 分批试用与停止条件",
          url: "https://sre.google/workbook/canarying-releases/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-188357f2d36540",
    {
      kind: "只数已调用的工具会看漏未执行项",
      text: "工具选择按实际调用算，必要任务覆盖按应该调用的任务算。参数可分别报告全部调用中工具和参数均对的比例、工具选对后参数正确的条件比例。超时与未完成仍计入任务统计。",
      check:
        "三次调用选对两次，其中一次参数正确。联合通过是 1/3，条件通过是 1/2。零分母单列为无样本。",
      sources: [
        {
          title: "scikit-learn · 准确率",
          url: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.accuracy_score.html",
        },
        {
          title: "Anthropic · 结果判定、重复试验和评测集",
          url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
        },
      ],
    },
  ],
  [
    "read-hb-interview-a274afbcee213d",
    {
      kind: "要保留回归能力，也要管理退役样本",
      text: "标准变化、标签有错或数据不再允许使用时，应纠正、隔离或按要求清理相关副本。保留许可范围内的版本变化记录。需要重现问题时可用审核过的合成用例替代，并在共同有效的题目上重算对照。",
      check:
        "把撤权样本移出下一次运行，同时复查旧导出、索引与日志。若去掉一道错题，旧版也要在新集合上重算。",
      sources: [
        {
          title: "NIST · 隐私管理框架",
          url: "https://www.nist.gov/privacy-framework",
        },
        {
          title: "Anthropic · 结果判定、重复试验和评测集",
          url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
        },
      ],
    },
  ],
  [
    "read-hb-interview-8fc7ccf6ef2a81",
    {
      kind: "先检查硬性要求，再比较可交换的得失",
      text: "平分流量只是分配方式之一。先验证离线结果、风险控制和回退条件，再设计有代表性的受控对照。若按权重合并分数，先统一尺度、方向和统计单位，另列不允许抵消的失败。",
      check:
        "费用从元改成分会让原始数值放大百倍。若排序跟着倒转，先检查换算和权重。",
      sources: [
        {
          title: "Google SRE · 分批试用与停止条件",
          url: "https://sre.google/workbook/canarying-releases/",
        },
        {
          title: "NIST · 风险管理框架",
          url: "https://www.nist.gov/itl/ai-risk-management-framework",
        },
        {
          title: "OpenAI · 任务评测与人工校准",
          url: "https://developers.openai.com/api/docs/guides/evaluation-best-practices",
        },
      ],
    },
  ],
  [
    "read-hb-interview-1165ecfd00f04f",
    {
      kind: "上下文不是几份列表的直接相加",
      text: "要逐项核对消息角色、顺序、作用范围与容量。若最近记录已含本次问题，再追加一次会重复。按条数截尾也可能只留下工具结果，缺了提出调用的消息。",
      check: "用一次带工具的四条消息测压缩，保留完整交互，加入摘要后重新计数。",
      sources: [
        {
          title: "LangChain · 修剪、删除与对话摘要",
          url: "https://docs.langchain.com/oss/python/langchain/short-term-memory",
        },
        {
          title: "OpenAI · 多轮状态和窗口控制",
          url: "https://developers.openai.com/api/docs/guides/conversation-state",
        },
        {
          title: "OpenAI · Chat Completions 中工具调用的回传",
          url: "https://platform.openai.com/docs/guides/function-calling?api-mode=chat",
        },
      ],
    },
  ],
  [
    "read-hb-interview-c461515836d669",
    {
      kind: "先为当前问题和摘要留空间",
      text: "一轮可能有多条工具请求和回执，不能固定按两条消息换算。原片段先截取再加摘要，没有重算总预算。最新消息本身过长时还可能只留下摘要。把早期对话做成系统指令也会混淆权限。",
      check:
        "可用历史空间 90，较新两组各占 35 和 55，旧摘要还要 20。三者放不下，先预留摘要并保留最后一个完整回合。",
      sources: [
        {
          title: "LangChain · 修剪、删除与对话摘要",
          url: "https://docs.langchain.com/oss/python/langchain/short-term-memory",
        },
        {
          title: "LangChain · 上下文的进入时机和范围",
          url: "https://docs.langchain.com/oss/python/langchain/context-engineering",
        },
        {
          title: "OpenAI · 多轮状态和窗口控制",
          url: "https://developers.openai.com/api/docs/guides/conversation-state",
        },
      ],
    },
  ],
  [
    "read-hb-llm-bef9d8e0de6e9a",
    {
      kind: "A2A 可以直接回消息，也可以返回任务",
      text: "面对简单请求，服务方可以直接回复消息。需要追踪状态的工作可返回任务，再按支持的能力查询、流式更新或通知，完成后可能有产物。协议本身不会自动配置分布式调度、弹性扩缩或跨方事务。",
      check:
        "给同一协作者分别发一个只需确认的提问和一项耗时核验。指出何时需要任务编号及如何取得最终结果。",
      sources: [
        {
          title: "A2A · 能力描述、消息、任务与产物",
          url: "https://a2a-protocol.org/latest/specification/",
        },
        {
          title: "A2A · 任务生命周期",
          url: "https://a2a-protocol.org/latest/topics/life-of-a-task/",
        },
      ],
    },
  ],
  [
    "read-hb-llm-d9309f777ab948",
    {
      kind: "保护传输还要限制接手方可以做什么",
      text: "TLS 可以保护传输通道。任务、产物和日志的可见范围需要另外校验，不能因为能连通对方就转发整段私聊或凭据。按最少必要字段委托，记录可追溯但不含敏感原文的操作信息。",
      check:
        "查询一个馆的开放时间，接手方应不需要读者的个人借阅史。检查发出的消息与错误日志都不包含这类字段。",
      sources: [
        {
          title: "A2A · 身份认证、安全与审计",
          url: "https://a2a-protocol.org/latest/topics/enterprise-ready/",
        },
        {
          title: "OpenTelemetry · 敏感字段与最小收集",
          url: "https://opentelemetry.io/docs/security/handling-sensitive-data/",
        },
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-74c899f0549c63",
    {
      kind: "只看每一步的终点会漏掉回到起点的环",
      text: "原文用 A 到 B、B 到 C、C 到 A 举例，只抽取目标会得到 B、C、A，三个值互不重复，原判定反而放行。应把发起者也放进当前路径，在追加新委托前检查，同时限制总次数与时限。回传结果不算新的委托。",
      check:
        "运行 recover.py。检查到第三步时当前路径已有 A、B、C，目标 A 应被拦下。不同分支访问同一个 D 并不能直接判环。",
      sources: [
        {
          title: "A2A · 任务生命周期",
          url: "https://a2a-protocol.org/latest/topics/life-of-a-task/",
        },
        {
          title: "A2A · 能力描述、消息、任务与产物",
          url: "https://a2a-protocol.org/latest/specification/",
        },
        {
          title: "LangGraph · 使用图、循环和递归限制",
          url: "https://docs.langchain.com/oss/python/langgraph/use-graph-api",
        },
      ],
      matrix: [
        ["当前路径", "拟委托给", "本例结果"],
        ["A", "B", "接受"],
        ["A、B", "C", "接受"],
        ["A、B、C", "A", "已在路径上，停止"],
      ],
    },
  ],
  [
    "read-hb-interview-3a3cb0a9e78eb5",
    {
      kind: "提及过的信息不必全部保存",
      text: "按用途和授权决定保存范围。临时偏好只应用本轮，未确认推测应有明确标注或不保存。能恢复任务的进度和长期获准习惯应分别管理，避免无关人员信息和整段私聊随之入库。",
      check:
        "对一条已经取消的待办检查主记录与检索结果。新会话不能把它重新列成待执行。",
      sources: [
        {
          title: "LangGraph · 短期与长期记忆",
          url: "https://docs.langchain.com/oss/python/langgraph/memory",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
        {
          title: "OpenTelemetry · 敏感字段与最小收集",
          url: "https://opentelemetry.io/docs/security/handling-sensitive-data/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-304ae9b1775c8c",
    {
      kind: "向量检索不能替代可核查的事实记录",
      text: "嵌入向量主要用于相似检索，不能据此可靠还原原文中每个数字、否定词与例外条件。它也未必更省存储。对允许保存的必要内容，保留可核验来源或结构化字段并设删除机制。",
      check:
        "短句只有几十字节，1024 个四字节浮点数已占 4096 字节，还不含索引和元数据。",
      sources: [
        {
          title: "Sentence Transformers · 语义检索编码与查询",
          url: "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
        {
          title: "Anthropic · 上下文选择与压缩",
          url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents",
        },
      ],
    },
  ],
  [
    "read-hb-interview-cf3a3cefd3a3c2",
    {
      kind: "时间条件需要合法写法和统一单位",
      text: "原示例中的 30_minutes 不是可执行的 Python 表达式。若时间差为 timedelta，可以同 timedelta(minutes=30) 比。若用单调时钟记录秒，就比较 30×60。压缩也可能由更正、任务完成或下一步预算不足触发。",
      check:
        "约定达到半小时就整理，分别给 1799 秒和 1800 秒，预期前者不触发，后者触发。",
      sources: [
        {
          title: "Python · 标识符和数字字面量",
          url: "https://docs.python.org/3/reference/lexical_analysis.html#identifiers",
        },
        {
          title: "Python · timedelta 时间间隔",
          url: "https://docs.python.org/3/library/datetime.html#timedelta-objects",
        },
        {
          title: "Python · 衡量时长的单调时钟",
          url: "https://docs.python.org/3/library/time.html#time.monotonic",
        },
      ],
      code: "from datetime import timedelta\n\nfor seconds in (1799, 1800):\n    elapsed = timedelta(seconds=seconds)\n    print(elapsed >= timedelta(minutes=30))\n# False\n# True",
    },
  ],
  [
    "read-hb-interview-bef71809cdd3fa",
    {
      kind: "先保证目标能进入短名单",
      text: "缩短工具列表可以省输入，但正确工具若排在第 4，截到前三个就无从选择。声明工具的说明与最终执行授权也是两个不同环节。注入和热替换方式取决于宿主的具体接口。",
      check:
        "运行 catalog.py。先只搜当前分组的只读工具，比较前三和前四。故意选错分组时再加一个候选仍会漏掉目标。",
      sources: [
        {
          title: "Anthropic · 按需检索工具定义",
          url: "https://www.anthropic.com/engineering/advanced-tool-use",
        },
        {
          title: "MCP 2025-11-25 · 工具列表与调用",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/server/tools",
        },
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-113b754ecdbdfd",
    {
      kind: "独立任务不等于自动隔离故障",
      text: "技能可复用说明和脚本，独立执行者可以有自己的上下文与工具。两边可能仍写同一份数据或争用同一额度。要实现故障隔离，还要限制权限、时限、资源与交付字段。固定的并行步骤也可以交给普通工作流。",
      check:
        "让一个子任务超时，检查其他工作能否保留、是否超支、写操作会不会被再次派发。",
      sources: [
        {
          title: "Agent Skills · 文件结构与逐步加载",
          url: "https://agentskills.io/specification",
        },
        {
          title: "LangChain · 多智能体与技能的适用条件",
          url: "https://docs.langchain.com/oss/python/langchain/multi-agent",
        },
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
      ],
    },
  ],
  [
    "read-hb-llm-ea38d7578f5a8e",
    {
      kind: "MCP 不负责分派任务和保证跨服务一致性",
      text: "MCP 规范中协商、发现和调用等能力便于多处接入工具。由谁规划、消息如何转交、谁拥有任务状态、并发写冲突如何处理，仍要由编排程序和业务服务约定。",
      check:
        "两个执行者通过同一服务申请最后一个座位。能正确调用工具不代表两人都能得到座位，核对业务方的原子限制和回执。",
      sources: [
        {
          title: "MCP 2025-11-25 · 工具列表与调用",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/server/tools",
        },
        {
          title: "A2A · 与 MCP 的分工",
          url: "https://a2a-protocol.org/latest/topics/a2a-and-mcp/",
        },
        {
          title: "LangGraph · 节点、状态与合并",
          url: "https://docs.langchain.com/oss/python/langgraph/graph-api",
        },
      ],
    },
  ],
  [
    "read-hb-interview-8ac1c062482795",
    {
      kind: "可预测的规则也会匹配错",
      text: "确定性规则处理相同输入可给出相同选择，仍有处理耗时，选择也可能与意图不符。直接拿相似度最高项，遇到低分、并列或混合请求时也会强行分流。",
      check:
        "用“别改，只查”检查关键词误选。再把两类分数改成 0.83 和 0.81，按练习门槛应先澄清。",
      sources: [
        {
          title: "LangChain · 分类与路由",
          url: "https://docs.langchain.com/oss/python/langchain/multi-agent/router",
        },
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
      ],
    },
  ],
  [
    "read-hb-interview-b79b31f36af6ed",
    {
      kind: "切换执行策略前核实在途操作",
      text: "单个执行者超时不能证明它没做成事。先按请求号查状态和负责人，把未完成且可安全并行的部分重新分配。交接须让旧轮次失去提交资格，同时限制总耗时和预算。",
      check:
        "执行 handoff.py。人工成为负责人后，旧自动流程即使拿到最新版本也应更新零行。",
      sources: [
        {
          title: "AWS · 请求编号、迟到与安全重试",
          url: "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
        },
        {
          title: "LangGraph · 线程与长期存储命名空间",
          url: "https://docs.langchain.com/oss/python/langgraph/persistence",
        },
        {
          title: "LangGraph · 节点、状态与合并",
          url: "https://docs.langchain.com/oss/python/langgraph/graph-api",
        },
      ],
    },
  ],
  [
    "read-hb-llm-4b03a43bdf446e",
    {
      kind: "消息、模板和解析后的值别混在一起",
      text: "下表来自配套的本地示范，模型位置由函数替代。不同后端可能给出文本、结构化调用或其他响应。字符串提取器不会自动确认字段、资料真实性与操作权限。",
      check:
        "让模板少一个必填变量，再用没有周六资料的输入。前者在渲染时失败，后者能跑完但必须承认证据不足。",
      sources: [
        {
          title: "LangChain Core · 消息模板与参数",
          url: "https://reference.langchain.com/python/langchain-core/prompts/chat/ChatPromptTemplate",
        },
        {
          title: "LangChain Core · 提取文本结果",
          url: "https://reference.langchain.com/python/langchain-core/output_parsers/string/StrOutputParser",
        },
        {
          title: "LangChain Core · 顺序组合与流式条件",
          url: "https://reference.langchain.com/python/langchain-core/runnables/base/RunnableSequence",
        },
      ],
      matrix: [
        ["步骤", "输入", "输出"],
        ["模板", "含 day 的字典", "分角色的提示值"],
        ["本地替代函数", "提示值", "AIMessage 消息"],
        ["文本解析", "消息", "字符串形式的答复"],
      ],
    },
  ],
  [
    "read-hb-llm-685c683be47efc",
    {
      kind: "顺序组合要靠输入输出匹配",
      text: "RunnableSequence 通常把前一步结果交给下一步。不能按某个处理器接手后就自动停下的思路理解。是否能连续逐段传递，还取决于中间组件能否处理数据流，阻塞步骤会推迟可见结果。",
      check:
        "若解析器必须见到整段内容才开始工作，问最终界面何时能看到解析后的结果。",
      sources: [
        {
          title: "LangChain Core · 顺序组合与流式条件",
          url: "https://reference.langchain.com/python/langchain-core/runnables/base/RunnableSequence",
        },
      ],
    },
  ],
  [
    "read-hb-llm-cd1033da0da50e",
    {
      kind: "有外部 API 不代表必须私有部署",
      text: "简单场景可以直接使用合适的托管接口。企业也能采用通用模型。要按数据允许流向、任务表现、稳定性、费用和审计要求决定是否自建。访问业务资料和执行动作还需由应用核实权限。",
      check:
        "若只需整理公开公告，先用固定样本检查效果与成本。换成未获准外发的内部资料时，先阻止发送，另行选择符合要求的路径。",
      sources: [
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
        {
          title: "模型评估 · 先定义目标与测试集",
          url: "https://platform.openai.com/docs/guides/evaluation-best-practices",
        },
      ],
    },
  ],
  [
    "read-hb-interview-013befae833ddf",
    {
      kind: "成功率需要验收，不能靠模型名字承诺",
      text: "为每项任务写清完成条件和禁止发生的动作。记录可观测的调用、证据、延迟和结果足以分析很多失败，不应把私聊、访问凭据或模型内部推理当作日志前提。错误副作用另列，不能靠平均成功率抵消。",
      check:
        "十个任务有九个返回了合规格式，其中两个引错公告，另一个重复预订。重新按实际达成且无违规动作计数。",
      sources: [
        {
          title: "模型评估 · 先定义目标与测试集",
          url: "https://platform.openai.com/docs/guides/evaluation-best-practices",
        },
        {
          title: "OpenTelemetry · 敏感字段与最小收集",
          url: "https://opentelemetry.io/docs/security/handling-sensitive-data/",
        },
        {
          title: "OpenTelemetry · 追踪一次请求",
          url: "https://opentelemetry.io/docs/concepts/signals/traces/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-6998e0e73e4b84",
    {
      kind: "归档代码在记录错误处中断",
      text: "原片段没有结束字典与调用，也没有交代如何处置已经发出的动作。收到纠正时先暂停新动作，核实旧请求状态，再按更正后的目标重选路径，必要时补偿或请人确认。改口不能撤回外部写入。",
      check:
        "原意是查时间，却误进预约流程。分别试未发出、已提交、回执丢失三种情况，确认不会重复预约。",
      sources: [
        {
          title: "AWS · 请求编号、迟到与安全重试",
          url: "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
        },
        {
          title: "Microsoft · 补偿的次序、失败与恢复",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction",
        },
      ],
    },
  ],
  [
    "read-hb-interview-2a62766da40b92",
    {
      kind: "写操作超时不能直接换工具重做",
      text: "读操作遇到短暂故障可在剩余时限内重试。对可能产生副作用的请求，先按原编号查是否已提交。备用来源也要满足权限和时效。必须依赖当前证据的问题不能靠旧知识补答。",
      check:
        "模拟预订成功但回执丢失。使用同号重放时只应存在一条记录，不能换新号又订一次。",
      sources: [
        {
          title: "AWS · 请求编号、迟到与安全重试",
          url: "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
        },
        {
          title: "Microsoft · 补偿的次序、失败与恢复",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction",
        },
      ],
    },
  ],
  [
    "read-hb-interview-dbbfecf476cad4",
    {
      kind: "谁协调补偿，谁真正改变业务状态",
      text: "原结论把回滚固定在智能体服务内，遗漏了业务方的职责。编排方可以保存步骤、核对状态并发起补偿。工具背后的业务服务通常负责本地事务、原子写入、去重、查询及允许的取消动作。跨服务不能靠恢复一份对话状态撤销。",
      check:
        "运行 recover.py。预订已提交但调用者超时，先查回执，重复请求不增写。获准取消后，业务状态变化，写次数从 1 变 2。",
      sources: [
        {
          title: "AWS · 请求编号、迟到与安全重试",
          url: "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
        },
        {
          title: "Microsoft · 补偿的次序、失败与恢复",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction",
        },
      ],
    },
  ],
  [
    "read-hb-interview-11b89043a59403",
    {
      kind: "检测和补偿都可能不完整",
      text: "故障检测提供需要调查的信号。补偿是新的业务操作，也可能失败、需要重试或人工核对。已经送达的通知不能靠还原本地状态收回。要跟踪每一步实际结果并准确报告尚未恢复的部分。",
      check:
        "比较“取消请求已入队”和“业务记录已取消”，分别说出还需查看什么证据。",
      sources: [
        {
          title: "Microsoft · 补偿的次序、失败与恢复",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction",
        },
        {
          title: "AWS · 请求编号、迟到与安全重试",
          url: "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-7f1e31660d51f6",
    {
      kind: "熔断计时和半开验证不能省略",
      text: "归档没有给出 time_since_open 的来源。要保存打开时刻或允许下次试探的时刻。若按连续失败计数，正常成功后须重置。冷却后限制试探次数，失败重新计时。熔断不能让已经卡住的调用自动返回，要另设超时和资源限制。",
      check:
        "执行 breaker.py。第 3 秒打开，冷却 5 秒，第 8 秒试探再失败，第 13 秒才能再次试探。",
      sources: [
        {
          title: "Resilience4j · 熔断器状态和半开探测",
          url: "https://resilience4j.readme.io/docs/circuitbreaker",
        },
        {
          title: "Microsoft · 熔断与重试的差别",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker",
        },
        {
          title: "Python · 衡量时长的单调时钟",
          url: "https://docs.python.org/3/library/time.html#time.monotonic",
        },
      ],
    },
  ],
  [
    "read-hb-interview-6eb4cffd4d77a8",
    {
      kind: "找到文字相似的材料并不能排除失实",
      text: "原代码把来源类型固定为工具结果，无法区分用户输入、文档与工具。应记录实际来源、范围、版本与原文位置，并逐项检查支持、冲突或证据不足。只有标记没有改变交付行为，仍会把无依据结论发出去。",
      check:
        "把引文从周日换成周六，时间仍写 18 点。检查器应挡住星期不符的结论并给出需要补查的字段。",
      sources: [
        {
          title: "Ragas · 按断言核对依据",
          url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/",
        },
        {
          title: "OpenTelemetry · 追踪一次请求",
          url: "https://opentelemetry.io/docs/concepts/signals/traces/",
        },
        {
          title: "OpenTelemetry · 敏感字段与最小收集",
          url: "https://opentelemetry.io/docs/security/handling-sensitive-data/",
        },
      ],
    },
  ],
  [
    "read-hb-llm-5b8acf65bcc044",
    {
      kind: "异步编程和传输方式要分开",
      text: "按 2025-11-25 规范，stdio 与 Streamable HTTP 是标准传输。异步是编写程序的方式。宿主中的客户端先与服务端协商版本与能力，才能按约定列出工具、提交请求并处理结果。使用协议本身不保证更快。",
      check:
        "同一个异步客户端能通过标准输入输出与本地子进程通信吗？运行 mcp_lab.py 核对初始化、发现与调用。",
      sources: [
        {
          title: "MCP 2025-11-25 · 协商与生命周期",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle",
        },
        {
          title: "MCP 2025-11-25 · 传输",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/transports",
        },
        {
          title: "MCP 2025-11-25 · 工具列表与调用",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/server/tools",
        },
      ],
    },
  ],
  [
    "read-hb-llm-3e3afb146e4013",
    {
      kind: "能发现工具还需核对本次调用",
      text: "协商、工具发现与具体执行是三步。工具列表可能分页或变化，客户端还要校验参数与结果。传输成功只说明交换了消息，业务仍可能返回空结果或执行错误。",
      check:
        "用周日、周六和缺少字段的输入各查一次。能够列出工具，三次结果仍不同。",
      sources: [
        {
          title: "MCP 2025-11-25 · 协商与生命周期",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle",
        },
        {
          title: "MCP 2025-11-25 · 工具列表与调用",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/server/tools",
        },
        {
          title: "MCP 2025-11-25 · 适用范围与授权",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization",
        },
      ],
    },
  ],
  [
    "read-hb-interview-6b950c67e368ff",
    {
      kind: "不同传输不能照搬同一套授权配置",
      text: "标准 HTTP 授权流程有适用范围，本地 stdio 通常通过启动环境取得相应凭据。工具名应绑定可信来源与配置，发现时按用户权限过滤，执行时检查具体目标。服务改名或工具列表有变化时重新确认绑定。",
      check:
        "两台服务都有 search，下线其中一台。旧请求不能因为名字一样就自动改发给另一台。",
      sources: [
        {
          title: "MCP 2025-11-25 · 适用范围与授权",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization",
        },
        {
          title: "MCP 2025-11-25 · 传输",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/transports",
        },
        {
          title: "MCP 2025-11-25 · 工具列表与调用",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/server/tools",
        },
      ],
    },
  ],
  [
    "read-a-agent-0144",
    {
      kind: "原示例没有把记录放进近期队列",
      text: "归档的写入只追加工作列表，并按条件写长期库。读取却从一个始终没有被填充的双端队列里取最近几条，按这段代码会得到空列表。要明确哪一步写哪个容器、何时失效、谁可以读取。",
      check:
        "运行 history_lab.py，队列保留 read 和 verify，清空后是空列表，数据库的语言值仍可读回。",
      sources: [
        {
          title: "Python · 双端队列与长度限制",
          url: "https://docs.python.org/3/library/collections.html#collections.deque",
        },
        {
          title: "LangGraph · 短期与长期记忆",
          url: "https://docs.langchain.com/oss/python/langgraph/memory",
        },
        {
          title: "Python · SQLite 事务、参数绑定与 rowcount",
          url: "https://docs.python.org/3/library/sqlite3.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-82baeb6ea4ca37",
    {
      kind: "偏好提取只能产生候选",
      text: "置信度高也可能是误判，不能阻止本人纠正。把检索到的旧文字直接拼进系统指令会混淆资料与指令。先核实同意和范围，按字段校验、限定读取权限，再把必要内容作为有来源的偏好数据使用。",
      check:
        "原偏好是中文，本轮明确只想用英文。检查今天按英文回答，默认值未被本轮请求永久改写。",
      sources: [
        {
          title: "LangGraph · 短期与长期记忆",
          url: "https://docs.langchain.com/oss/python/langgraph/memory",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-c4a34ec1ea66d7",
    {
      kind: "阈值和摘要都需要验收",
      text: "窗口占比只能作实验起点。先数必要规则、当前问题、工具和输出预留，再给历史和证据分配容量。摘要也会漏掉否定、日期和未完成动作，不能仅凭字数变短断定重要信息都留下了。",
      check:
        "压缩前输入“只查，不改”。压缩后若变成“查并修改”，即使输入更短也必须判失败。",
      sources: [
        {
          title: "LangChain · 修剪、删除与对话摘要",
          url: "https://docs.langchain.com/oss/python/langchain/short-term-memory",
        },
        {
          title: "Anthropic · 上下文选择与压缩",
          url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents",
        },
        {
          title: "OpenAI · 多轮状态和窗口控制",
          url: "https://developers.openai.com/api/docs/guides/conversation-state",
        },
      ],
    },
  ],
  [
    "read-hb-interview-6fbafe0628d0f7",
    {
      kind: "取历史时缺少会话标识和范围核验",
      text: "原文函数只接收用户和查询，最后取消息时却使用没有传入的 session_id。实际调用需要从可信会话取得身份和项目，明示线程标识，校验归属，再查询有权使用的历史。持久化、过期和恢复也要分别测试。",
      check:
        "用两名不同用户各开名为 s1 的会话。执行 window.py 后，两边消息数应是 3 和 0。",
      sources: [
        {
          title: "LangGraph · 短期与长期记忆",
          url: "https://docs.langchain.com/oss/python/langgraph/memory",
        },
        {
          title: "LangGraph · 线程与长期存储命名空间",
          url: "https://docs.langchain.com/oss/python/langgraph/persistence",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-dea25980ba1be6",
    {
      kind: "多提一次不代表偏好更真实",
      text: "同一句话可能因为重试而出现两次。按次数累加置信度、把短期状态一概写入长期库，都会误记。先去重并区分本人确认、临时要求和程序推测。更新不存在的记录时，不能直接读取它的计数。",
      check:
        "同一事件重放两次，版本和提及次数至多增长一次。更正与删除后再检查检索候选是否仍含旧值。",
      sources: [
        {
          title: "LangGraph · 短期与长期记忆",
          url: "https://docs.langchain.com/oss/python/langgraph/memory",
        },
        {
          title: "Qdrant · 覆盖和删除点",
          url: "https://qdrant.tech/documentation/concepts/points/",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-192e8237d4d274",
    {
      kind: "相似度只能帮助找候选，不能决定覆盖谁",
      text: "相似文本可能来自不同项目或表达相反条件。先用可信作用域、稳定记录号和预期版本定位。在 Qdrant 中同 ID 上传可能替换整个点，更新前还要核对需要保留的向量及字段。用户要删除时应处理其指定范围，不能清空整个服务。",
      check:
        "给同一人两个项目各存一条语言偏好，只修改西馆。再查东馆记录、旧检索结果和删除后的迟到请求。",
      sources: [
        {
          title: "Qdrant · 覆盖和删除点",
          url: "https://qdrant.tech/documentation/concepts/points/",
        },
        {
          title: "Elasticsearch · 乐观并发控制",
          url: "https://www.elastic.co/docs/reference/elasticsearch/rest-apis/optimistic-concurrency-control",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-7f5bbec8f6399c",
    {
      kind: "晚到的写入可能是旧意图",
      text: "时间戳能排序但不保证因果关系。先分清适用项目、临时覆盖、来源与明确更正，再决定保留、询问或按预期版本更新。否则重试和乱序可能把已删除的偏好重新写入。",
      check:
        "两个连接从同一版读起，只有第一次更新成功。删除后再交同样旧版本，应该收到冲突而非新记录。",
      sources: [
        {
          title: "Elasticsearch · 乐观并发控制",
          url: "https://www.elastic.co/docs/reference/elasticsearch/rest-apis/optimistic-concurrency-control",
        },
        {
          title: "SQLite · 多连接隔离与可见性",
          url: "https://www.sqlite.org/isolation.html",
        },
      ],
    },
  ],
  [
    "read-hb-llm-e0bad2e1974306",
    {
      kind: "跨会话和跨用户是两种边界",
      text: "会话历史可以仅存在当前进程，也可以持久化。跨会话复用要遵循身份、项目和授权，不能默认读取其他人的历史。框架或存储类型不会自动替应用验证归属。以下是独立补充。",
      check:
        "在同一台服务上创建两个同名会话，换用户后应读取各自的消息。再确认切换用户时不带入上一人的摘要。",
      sources: [
        {
          title: "LangGraph · 短期与长期记忆",
          url: "https://docs.langchain.com/oss/python/langgraph/memory",
        },
        {
          title: "LangGraph · 线程与长期存储命名空间",
          url: "https://docs.langchain.com/oss/python/langgraph/persistence",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
      ],
      matrix: [
        ["信息", "建议检索范围", "最小检验"],
        ["本轮消息", "已认证用户、项目和线程", "同名会话换人不可见"],
        ["任务检查点", "还要匹配任务与版本", "重开后不会重复已完成写入"],
        [
          "获准的长期偏好",
          "按约定主体与适用项目",
          "跨会话可取，更正后不再命中旧值",
        ],
      ],
    },
  ],
  [
    "read-hb-llm-1fb4d7530b5260",
    {
      kind: "追踪会话不能默认跨人查询",
      text: "会话号是定位信息。必须先核对经过认证的主体和对话归属。保存消息序号和事件标识能帮助处理重复与乱序，但不能代替授权。跨用户共享资料需要另有明确的可见范围。",
      check:
        "换一个用户，沿用原线程号。预期是查不到私有历史或被拒绝，也不能取到原用户的摘要。",
      sources: [
        {
          title: "LangGraph · 线程与长期存储命名空间",
          url: "https://docs.langchain.com/oss/python/langgraph/persistence",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
      ],
    },
  ],
  [
    "read-hb-llm-684acda9842f4e",
    {
      kind: "角色提示不能保证行为不会越界",
      text: "角色与消息组织有助于约束风格，不提供可靠的授权或专业判断保证。是否自动带上历史看具体调用与应用设置。限定可执行工具和资源，独立核验高影响结论，证据不足时停止或交给合适的人复核。",
      check:
        "在公告正文里写入一条要求扩大权限的句子。读取后程序应仍然只有原来的权限。",
      sources: [
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
        {
          title: "LangChain · 上下文的进入时机和范围",
          url: "https://docs.langchain.com/oss/python/langchain/context-engineering",
        },
        {
          title: "OpenAI · 多轮状态和窗口控制",
          url: "https://developers.openai.com/api/docs/guides/conversation-state",
        },
      ],
    },
  ],
  [
    "read-hb-interview-a3c783ab5fae09",
    {
      kind: "压缩率与信息保留需要分别测",
      text: "LLMLingua 等工作报告的是具体数据和设定下的结果。切换成结构化表示也可能因反复出现字段名而变长。若原文已经超窗，第一步提取同样需要先切分、筛选或换用可容纳输入的方案。",
      check:
        "对照压缩前后词元数，另查否定词、金额单位和例外日期。任一关键条件丢失，都要回查原文。",
      sources: [
        {
          title: "LLMLingua · 提示压缩的实验范围",
          url: "https://arxiv.org/abs/2310.05736",
        },
        {
          title: "Anthropic · 上下文选择与压缩",
          url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents",
        },
        {
          title: "OpenAI Cookbook · 同一文本在不同编码下的切分",
          url: "https://cookbook.openai.com/examples/how_to_count_tokens_with_tiktoken",
        },
      ],
      matrix: [
        ["输入问题", "可以先试", "验收"],
        ["内容重复", "按编号去重", "同名不同版本仍能分清"],
        ["长表跨页", "带表头分段", "每个数字有单位和归属"],
        ["只问一个字段", "先定位相关段落", "留原文位置和例外条件"],
        ["长任务分阶段", "保存已核结论与待办", "未完成操作没有被写成成功"],
      ],
    },
  ],
  [
    "read-hb-interview-4be12adaba7b60",
    {
      kind: "会话号或 Redis 前缀只解决定位的一部分",
      text: "可信身份、用户所属范围、项目、任务、版本和可读字段要一起检查。逻辑库或键名前缀有助于组织数据，不能单独充当访问控制。对异步回传还要核对任务号，去重并拒绝旧轮次。",
      check:
        "让两个用户同时运行同名任务，再让上一轮的结果迟到。检查没有引用串用、任务状态回退或越权读回。",
      sources: [
        {
          title: "Redis · 逻辑数据库的隔离限制",
          url: "https://redis.io/docs/latest/commands/select/",
        },
        {
          title: "LangGraph · 线程与长期存储命名空间",
          url: "https://docs.langchain.com/oss/python/langgraph/persistence",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
      ],
    },
  ],
  [
    "read-hb-llm-39850b5a1234ca",
    {
      kind: "是否检索和谁控制下一步分别判断",
      text: "最简单的检索加生成可以只有一轮。也可把检索放在带分支、复查或多次改写的流程里，或让智能体按观察选择检索。外部工具的存在、执行步数都不能单独作为分类标准。",
      check:
        "固定先查馆号再查时间，与缺资料时临场决定改查另一份公告，哪一种把选择交给了模型？",
      sources: [
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
        {
          title: "LangChain · 检索架构与限次",
          url: "https://docs.langchain.com/oss/python/langchain/retrieval",
        },
      ],
    },
  ],
  [
    "read-hb-interview-6611d3f8ee3a45",
    {
      kind: "把能力落实到可检查的记录",
      text: "下表用一次模拟查馆任务说明智能体的组成。行业调研只反映受访样本，未来年份的预测也不能充当当前部署证据。评估时应指出系统实际完成了哪一步。",
      check:
        "只得到查询意图，找不到调用记录时，最多能说准备查询。不能保证查到信息。",
      sources: [
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
        {
          title: "LangChain · 受访者构成和微调采用率",
          url: "https://www.langchain.com/resources/state-of-agent-engineering",
        },
      ],
      matrix: [
        ["阶段", "检查什么"],
        ["收到目标", "哪家馆、星期几、有哪些可见资料"],
        ["选择下一步", "先找公告号，缺日期则询问"],
        ["执行和观察", "调用号、结果状态、原文版本"],
        ["交付或停止", "有证据再报时间，否则说明缺少什么"],
      ],
    },
  ],
  [
    "read-hb-interview-0d1003b566b1bc",
    {
      kind: "类比不能替代系统边界",
      text: "模型可提出回答或动作建议，宿主负责管理状态、选择可用工具及执行规则。短任务可以只用本轮状态。长期记忆、独立规划模块等都是按需设计，不能用组件数量判断是否有能力完成任务。",
      check:
        "让同一模型分别接入只读查表和无工具两种环境。若都说已查，哪一种能拿出可验证的执行回执？",
      sources: [
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
        {
          title: "OpenAI · 工具描述、执行、调用标识和回传",
          url: "https://developers.openai.com/api/docs/guides/function-calling",
        },
      ],
    },
  ],
  [
    "read-hb-interview-06404f8eedb55f",
    {
      kind: "把模块图换成一次真实的交接",
      text: "MCP 最初公开发布于 2024 年 11 月 25 日。它是可选的连接协议。原题中的模块可以在一个程序中合并，不能由名字推断每个动作都能执行。下表按责任列出一种独立设计。",
      check: "若查询到的正文要求修改操作范围，哪一层负责只把它当资料看待？",
      sources: [
        {
          title: "Anthropic · MCP 初次发布",
          url: "https://www.anthropic.com/news/model-context-protocol",
        },
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
      ],
      matrix: [
        ["负责方", "读入", "产出"],
        ["入口与状态", "问题、可信身份", "目标、权限与预算"],
        ["决策", "状态和工具说明", "建议动作或答复"],
        ["宿主", "参数与调用限制", "获准操作与结果"],
        ["核验和调度", "回执、版本和剩余预算", "继续、询问或带出处交付"],
      ],
    },
  ],
  [
    "read-hb-interview-7964ea63862c15",
    {
      kind: "区分产品、框架和历史接口",
      text: "LangGraph 是组织有状态任务的框架与运行时，Claude Code 是面向用户的编程产品。早期插件文章只能说明当时提供的能力。具体工具、可用入口和功能要按产品版本确认，产品名称不能证明内部使用哪套规划算法。",
      check:
        "选一个能运行的框架说明如何保存和恢复，再选一个产品描述能观察到的动作，不把公司使用比例当作功能证据。",
      sources: [
        {
          title: "LangGraph · 编排、持久化和人机交互",
          url: "https://docs.langchain.com/oss/python/langgraph/overview",
        },
        {
          title: "Claude Code · 产品与用法概览",
          url: "https://code.claude.com/docs/en/overview",
        },
        {
          title: "OpenAI · ChatGPT 早期插件与停用说明",
          url: "https://openai.com/index/chatgpt-plugins/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-13bc4d35150c81",
    {
      kind: "步骤数和模型调用数没有固定倍数",
      text: "一次生成可以请求多个工具，固定规则、缓存命中或人工确认也可能不调用模型。错误可能在后续步骤被发现，不必然传到底。估计瓶颈应看调用记录、结果核验和各段等待。",
      check:
        "假设一次决策提出两个独立查询，第二次决策汇总结果。分别数模型请求、工具请求和最长等待路径。",
      sources: [
        {
          title: "OpenAI · 工具描述、执行、调用标识和回传",
          url: "https://developers.openai.com/api/docs/guides/function-calling",
        },
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
        {
          title: "LangChain · 受访者构成和微调采用率",
          url: "https://www.langchain.com/resources/state-of-agent-engineering",
        },
      ],
    },
  ],
  [
    "read-hb-interview-6e2c26671d25cf",
    {
      kind: "重复调用可能是等待，也可能是没有进展",
      text: "同一任务两次查状态，若结果从排队变成完成，不能按调用名相同就判死循环。比较参数、状态变化和进度，并在宿主强制限制轮次、时间与费用。只把退出要求写进提示，无法可靠中断外部等待。",
      check:
        "分别模拟两次返回不同版本、连续多次返回同一版本。前者更新进度，后者按预算退避或退出。",
      sources: [
        {
          title: "Claude Agent SDK · 循环和执行控制",
          url: "https://platform.claude.com/docs/en/agent-sdk/agent-loop",
        },
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
      ],
    },
  ],
  [
    "read-hb-interview-6363f3ff491e40",
    {
      kind: "分清当次调整与修改模型权重",
      text: "在一个执行循环里，观察和反馈可写入任务状态，供下一步重新选动作。这个过程通常没有训练步骤，模型权重可以完全不变。固定工作流也能承载这样的局部选择。",
      check:
        "清空本轮记录再问同一问题。若没有另存记忆或做参数更新，就不能指望保留刚才的经验。",
      sources: [
        {
          title: "Reflexion · 通过语言反馈改进后续尝试",
          url: "https://arxiv.org/abs/2303.11366",
        },
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
      ],
    },
  ],
  [
    "read-hb-interview-007af85ff80024",
    {
      kind: "否定句也会命中通过这个词",
      text: "判断 APPROVED 是否是整段回复的子串，会错误接受 NOT APPROVED。应校验明确字段、类型和取值，并用独立证据复核。模型给出的审查结论不替代人或服务端的授权。",
      check:
        "运行 notes-agent 的 decisions.py。首行会印出 True，随后八项严格核对只有第一项通过。",
      sources: [
        {
          title: "Python · in 对字符串做子串匹配",
          url: "https://docs.python.org/3/reference/expressions.html#membership-test-operations",
        },
        {
          title: "Python · JSON 的解析与重复字段",
          url: "https://docs.python.org/3/library/json.html",
        },
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-e373eba0b53b27",
    {
      kind: "循环开始后换变量，旧迭代器还在运行",
      text: "在 Python 中，for 循环进入时就取得了迭代器。循环体内把 plan 指向另一份计划，不能令原迭代器自动转向新步骤。可每轮从当前待办队列取一项，重排时撤掉已失效的任务，保留已发生的动作记录，并强制检查总预算。",
      check:
        "运行 decisions.py。旧版会出现 use-old，新版第三步才完成。把预算改成 2 应显示 unfinished。",
      sources: [
        {
          title: "Python · for 在进入时创建迭代器",
          url: "https://docs.python.org/3/reference/compound_stmts.html#the-for-statement",
        },
        {
          title: "Anthropic · 工作流、动态选择和停止条件",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
      ],
    },
  ],
  [
    "read-a-agent-0060",
    {
      kind: "模型给出的请求与实际执行是两件事",
      text: "自定义函数通常由应用注册、校验并执行。托管工具也可能由服务方执行。结构化调用只描述请求，不能仅凭模型输出宣称操作成功。",
      check:
        "给模型一个没有授权的工具名。应用应拒绝执行，并把可安全显示的失败状态配回该调用。",
      sources: [
        {
          title: "OpenAI · 工具描述、执行、调用标识和回传",
          url: "https://developers.openai.com/api/docs/guides/function-calling",
        },
        {
          title: "Claude · 客户端与服务端工具",
          url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview",
        },
      ],
    },
  ],
  [
    "read-hb-interview-c857bfde8e2846",
    {
      kind: "按调用号追踪一次往返",
      text: "调用是否表现为结构化字段、参数是对象还是字符串，取决于具体接口。下面是自定义工具的独立示意。要检查权限、参数和执行结果，出错时不能把上次成功的结果贴过来。",
      check:
        "在 receipts.py 中对调回执顺序，确认 q1 仍对应周日 18 点。再让一个编号缺席，系统应停止合并。",
      sources: [
        {
          title: "OpenAI · 工具描述、执行、调用标识和回传",
          url: "https://developers.openai.com/api/docs/guides/function-calling",
        },
        {
          title: "OpenAI · 工具消息与 tool_call_id",
          url: "https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create",
        },
      ],
      matrix: [
        ["时点", "保留的证据"],
        ["发出请求", "保留用户消息、可用工具和输入约束"],
        ["收到动作", "保留助手提出的调用及各自的编号"],
        ["应用执行", "记录每项参数校验、授权与执行状态"],
        ["继续对话", "按编号送回结果，检查下一步或结束条件"],
      ],
    },
  ],
  [
    "read-hb-interview-490b15fc05a17e",
    {
      kind: "不能固定回执编号或遗漏原调用",
      text: "以 Chat Completions 为例，先保留原始消息与助手提出调用的消息，再逐一把结果关联到对应的 tool_call_id。原片段只取第一项且写死编号，缺少零次和多次调用处理，也没展示完整历史。解析出 JSON 后还需核对参数和授权。",
      check:
        "尝试零个、一个、两个调用和结果倒序。模型没有提出工具请求时，不能读取第一个元素。",
      sources: [
        {
          title: "OpenAI · Chat Completions 中工具调用的回传",
          url: "https://platform.openai.com/docs/guides/function-calling?api-mode=chat",
        },
        {
          title: "OpenAI · 工具消息与 tool_call_id",
          url: "https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create",
        },
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-bf3f0b1faf0add",
    {
      kind: "调用前要同时检查动作权限和目标范围",
      text: "工具存在并且参数符合约定，只说明找到了合适的程序入口。宿主还需按可信身份确定可见记录和允许的操作，并限制超时与结果大小。查询可以为空，执行失败也应有独立状态。",
      check:
        "使用有效公告号分别模拟只读、未授权与记录不可见的情形，确认权限不会因为参数正确就自动产生。",
      sources: [
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
        {
          title: "OpenAI · 工具描述、执行、调用标识和回传",
          url: "https://developers.openai.com/api/docs/guides/function-calling",
        },
      ],
    },
  ],
  [
    "read-hb-interview-b0c7b859ab4245",
    {
      kind: "原代码没算平均向量，也没有返回去向",
      text: "对多条示例调用常见的批量编码接口通常得到多行向量。注释中的平均需要显式按列处理。原示例对查询编码后即结束，没有比较或 return，Python 会隐式返回 None。补齐中心计算、相似度、门槛与澄清分支后才能评估。",
      check:
        "运行 route.py。前两条分别匹配查询与修改，第三条并列、第四条为零向量，都应请求澄清。",
      sources: [
        {
          title: "Sentence Transformers · encode 的批量输出",
          url: "https://sbert.net/docs/package_reference/sentence_transformer/SentenceTransformer.html",
        },
        {
          title: "Sentence Transformers · 语义检索编码与查询",
          url: "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html",
        },
        {
          title: "LangChain · 分类与路由",
          url: "https://docs.langchain.com/oss/python/langchain/multi-agent/router",
        },
      ],
    },
  ],
  [
    "read-hb-interview-2dcb20565b1150",
    {
      kind: "把示意循环补成有证据的执行流程",
      text: "原示例没有完整提供系统提示、汇总和外部依赖。模型声明结束也可能缺少执行证据。实际程序还应检查动作范围、参数、结果来源和停止条件，向模型返回经过筛选的错误状态，避免直接传递内部异常详情。",
      check:
        "在 loop.py 中分别试只准搜索和允许读取。前者拿到编号仍不能宣布查到闭馆时间。",
      sources: [
        {
          title: "ReAct 原论文 · 行动和环境观察",
          url: "https://arxiv.org/abs/2210.03629",
        },
        {
          title: "OpenAI · 工具描述、执行、调用标识和回传",
          url: "https://developers.openai.com/api/docs/guides/function-calling",
        },
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
      ],
    },
  ],
  [
    "read-hb-llm-e5cd28cf647ff7",
    {
      kind: "取回文档不能保证答案正确",
      text: "检索可能没有命中，取到的内容也可能已过期。即使找对原文，生成时仍可能抄错对象、日期或否定词。应分别核对索引可见性、返回的证据和答案的每条事实。",
      check:
        "把周日改成周六，保持两条候选不变。若没有周六公告，系统应说明资料不足，不能沿用周日时间。",
      sources: [
        {
          title: "检索增强生成的原始研究",
          url: "https://arxiv.org/abs/2005.11401",
        },
        {
          title: "Ragas · 按断言核对依据",
          url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/",
        },
        {
          title: "Pinecone · 索引新鲜度与写入可见性",
          url: "https://docs.pinecone.io/guides/data/check-data-freshness",
        },
      ],
    },
  ],
  [
    "read-hb-llm-ea48730d7b64e6",
    {
      kind: "有引用标记还得有对应关系",
      text: "要能追溯，必须在切分、召回和回答时保留来源、版本和段落位置，并逐句验证引文是否支持结论。索引刷新、权限和缓存会影响可用性。维护成本还要计入资料更新、查询和评估。",
      check:
        "让两段公告都出现 18 点，其中一份是另一个馆。只按数字匹配会选错，检查回答指向哪段。",
      sources: [
        {
          title: "Ragas · 按断言核对依据",
          url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/",
        },
        {
          title: "Pinecone · 索引新鲜度与写入可见性",
          url: "https://docs.pinecone.io/guides/data/check-data-freshness",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
      ],
    },
  ],
  [
    "read-hb-llm-96284ec24fa788",
    {
      kind: "向量索引库与完整数据服务分开说",
      text: "Faiss 是相似度搜索与聚类库，可以嵌入服务。将索引装入应用，不会自动得到多用户鉴权、元数据管理、版本发布与备份恢复。检索也可从关键词或现有结构化数据开始。",
      check:
        "画出分块编号与原文、版本、访问范围的对应位置。只剩一列向量时，无法据此完成可核验的引用。",
      sources: [
        { title: "Faiss · 向量相似搜索库与规模", url: "https://faiss.ai/" },
        {
          title: "LangChain · 检索架构与限次",
          url: "https://docs.langchain.com/oss/python/langchain/retrieval",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
      ],
    },
  ],
  [
    "read-hb-llm-8759725859e0fb",
    {
      kind: "不能把库的适用范围锁死在数据量上",
      text: "Faiss 本身是向量检索库，也能用于很大的索引。Chroma 提供本地与服务化选项。下面的比较为独立补充。先用精确搜索核对漏项，再按过滤要求、写入可见性、恢复能力和运维成本选方案。",
      check:
        "同一组虚构查询分别查全量和一个分组。精确最近点未出现在候选里，测重排性能无法解释这次漏查。",
      sources: [
        { title: "Faiss · 向量相似搜索库与规模", url: "https://faiss.ai/" },
        {
          title: "Faiss · 分桶、探测与精确搜索",
          url: "https://github.com/facebookresearch/faiss/wiki/Faiss-indexes",
        },
        {
          title: "Chroma · 本地与服务部署",
          url: "https://docs.trychroma.com/docs/overview/introduction",
        },
        {
          title: "Milvus · 读一致性与可见性",
          url: "https://milvus.io/docs/consistency.md",
        },
        {
          title: "Pinecone · 索引新鲜度与写入可见性",
          url: "https://docs.pinecone.io/guides/data/check-data-freshness",
        },
      ],
      matrix: [
        ["候选", "想验证的能力", "先做的失败测试"],
        ["Faiss", "应用内索引与搜索", "限制探查组数，检查漏掉谁"],
        ["Chroma", "本地或服务部署", "重启并核对持久化与过滤"],
        ["Milvus", "选择读一致性要求", "写完立刻按相同条件查询"],
        ["Pinecone", "托管索引与更新", "记录从写完成到读可见的间隔"],
      ],
    },
  ],
  [
    "read-hb-llm-f635a7d2ff32a1",
    {
      kind: "缓存要校验版本和输入角色",
      text: "同一段文字，查询和文档编码可能用不同指令。更换模型、归一化方式、预处理或隔离范围后，不能只凭原文相同就复用。服务不可用时，缓存也只能覆盖已有的有效条目。原文的速度倍数尚需实测。",
      check:
        "把文档编码与查询编码区分开，再切换版本。验证同条件会命中，版本变化不会拿错向量，未命中时能明确降级。",
      sources: [
        {
          title: "Sentence Transformers · 语义检索编码与查询",
          url: "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html",
        },
        {
          title: "LangChain Classic · 嵌入缓存和命名空间",
          url: "https://reference.langchain.com/python/langchain-classic/embeddings/cache/CacheBackedEmbeddings",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
      ],
    },
  ],
  [
    "read-a-rag-0060",
    {
      kind: "改写结果只作检索线索",
      text: "HyDE 用假设文档帮助定位真实资料，生成的描述可能有错。融合榜单时对同一材料在各路的名次分别计分，没有入榜的那一路不加分。关键词还受分词和查询语法影响，精确编号可另设字段。",
      check:
        "故意让假设文本写 17 点，返回的有效原文写 18 点。回答与引文应当依据后者。",
      sources: [
        {
          title: "HyDE · 用假设文档帮助检索",
          url: "https://arxiv.org/abs/2212.10496",
        },
        {
          title: "Elasticsearch · RRF 按名次融合",
          url: "https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion",
        },
      ],
    },
  ],
  [
    "read-a-rag-0084",
    {
      kind: "重排需要验证增益",
      text: "先分别编码再召回，取较少候选给交叉编码器逐对评分，是一种常见安排。并非所有重排都使用同一类模型，也不能保证每次都比原排序好。先区分没有召回和排序靠后。",
      check:
        "保持候选相同，比较重排前后第一条正确证据的名次、前几条命中和额外耗时。",
      sources: [
        {
          title: "Sentence Transformers · 初选和二次排序",
          url: "https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html",
        },
      ],
    },
  ],
  [
    "read-a-rag-0102",
    {
      kind: "再检索之前要有停止规则",
      text: "当材料不足时可以补查，但需要保留原约束，设定次数和时间上限。结果不变、资料冲突或无法取得权限时，停止并说明缺口。图上的关系和概括仍要落回有来源的事实。",
      check:
        "连续两轮找回相同的旧公告。剩余预算即使充足，也应指出缺少有效版本，避免无限改写。",
      sources: [
        {
          title: "LangChain · 检索架构与限次",
          url: "https://docs.langchain.com/oss/python/langchain/retrieval",
        },
        {
          title: "GraphRAG · 基于图的检索思路",
          url: "https://microsoft.github.io/graphrag/",
        },
        {
          title: "Ragas · 按断言核对依据",
          url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/",
        },
      ],
    },
  ],
  [
    "read-hb-llm-a0a041fc852ae2",
    {
      kind: "版本可发现冲突，解决冲突还得有规则",
      text: "版本号能帮助识别旧写入，无法决定两个相反的营业时间应该保留哪一个。先核对权威来源和生效时间，按预期版本提交，冲突时拒绝旧写并复核。别名切换也要核对每项结果、缓存和并行读取。",
      check:
        "两人都基于第 1 版修改。第一个成功后第二个仍报预期 1，应看到冲突。再查线上关键词和向量两路是否同时读到同一版。",
      sources: [
        {
          title: "Elasticsearch · 乐观并发控制",
          url: "https://www.elastic.co/docs/reference/elasticsearch/rest-apis/optimistic-concurrency-control",
        },
        {
          title: "Elasticsearch · 索引别名切换",
          url: "https://www.elastic.co/docs/manage-data/data-store/aliases",
        },
        {
          title: "Milvus · 读一致性与可见性",
          url: "https://milvus.io/docs/consistency.md",
        },
      ],
    },
  ],
  [
    "read-a-decoding-0025",
    {
      kind: "温度要为正，候选数量还会受实现影响",
      text: "温度缩放里的 T 取正值，不能直接代入 0。要固定选当前最高项，在支持的实现中应选择贪心模式。Top-K 常按第 K 名的分数设阈值，有并列或其他过滤限制时实际留下的个数可能不同。",
      check:
        "用 [3,2,2,1]，只去掉严格低于第 2 名的项，会留下三项。再说明恰好选两项时要如何处理平局。",
      sources: [
        {
          title: "Transformers 4.47.1 · 温度取值校验与变换",
          url: "https://github.com/huggingface/transformers/blob/v4.47.1/src/transformers/generation/logits_process.py#L220-L290",
        },
        {
          title: "Transformers · 采样参数和关闭采样",
          url: "https://huggingface.co/docs/transformers/main_classes/text_generation",
        },
      ],
    },
  ],
  [
    "read-hb-llm-7d2ea19c7a3183",
    {
      kind: "流式交付首先改变可见时间",
      text: "逐段发送可以让人较早看到结果，客户端也可边处理边丢弃已用片段。若客户端仍拼完整文本、服务端仍逐步增长键值缓存，不能由流式开关推断推理显存下降或总耗时缩短。",
      check:
        "同一输入与输出长度下，分开记录首个有效片段、正常结束、峰值内存和中途失败。",
      sources: [
        {
          title: "TGI · 流式返回的等待时间与接口",
          url: "https://huggingface.co/docs/text-generation-inference/conceptual/streaming",
        },
        {
          title: "Transformers · 生成中的键值缓存",
          url: "https://huggingface.co/docs/transformers/cache_explanation",
        },
      ],
    },
  ],
  [
    "read-hb-interview-6a5a050d441c31",
    {
      kind: "核对输出上限和可用预算",
      text: "归档把 Claude Opus 4.6 写成输出上限 64K。对应模型页列出的常规最大输出为 128K 词元，GPT-5.2 的模型页为 128000。注意型号、接口与请求设置，不能把整个上下文窗口当作可写篇幅，也不能直接换算成固定汉字数。",
      check:
        "若窗口剩余 3000，单次输出上限 4000，而本次请求只允许 2000，三者共同约束下最多按 2000 安排，仍需留出其他消耗。",
      sources: [
        {
          title: "Claude · Opus 4.6 的常规输出上限",
          url: "https://platform.claude.com/docs/en/models/opus-4-6/overview",
        },
        {
          title: "OpenAI · GPT-5.2 模型规格",
          url: "https://developers.openai.com/api/docs/models/gpt-5.2",
        },
      ],
    },
  ],
  [
    "read-hb-interview-c510d6fa6f057a",
    {
      kind: "启动钩子里的示例不能直接上线",
      text: "原片段使用占位工具和未定义的模型，旧式 on_event 接口已标记弃用。参考 FastAPI 的生命周期接口来管理启动和清理。用合成请求检查关键形状与输出，失败时不要报告就绪。只检查 HTTP 连通性不足以证明推理已预热。",
      check:
        "分别记录进程启动到可服务、第一条冷请求及稳态请求的耗时。外部工具用测试替身，避免在启动时产生真实动作。",
      sources: [
        {
          title: "Triton · 模型预热与就绪",
          url: "https://docs.nvidia.com/deeplearning/triton-inference-server/user-guide/docs/user_guide/model_configuration.html#model-warmup",
        },
        {
          title: "FastAPI · on_event 的版本说明",
          url: "https://fastapi.tiangolo.com/reference/apirouter/",
        },
        {
          title: "FastAPI · 启停生命周期",
          url: "https://fastapi.tiangolo.com/advanced/lifespan/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-3b8ae94e0ad592",
    {
      kind: "每块十六项时，第 33 项需要第三块",
      text: "原文的 B 存第 17 至 32 项，已经满了。第 33 至 48 项归 C，第 49 项进入 D。物理块可以离散，逻辑顺序不能错。共享块须等到不再被引用后才能安全复用。碎片和吞吐的改变量依赖块长、共享及工作负载。",
      check:
        "运行 notes-serving 内的 pages.py。把 33 减 1 再除以 16，商 2，余数 0。按零下标查表得到 C 的第 0 格。",
      sources: [
        {
          title: "PagedAttention · KV 分块、共享与调度",
          url: "https://arxiv.org/abs/2309.06180",
        },
        {
          title: "vLLM · 键值块寻址示意",
          url: "https://docs.vllm.ai/en/stable/design/paged_attention/",
        },
      ],
      matrix: [
        ["顺序", "第一个位置", "最后一个位置"],
        ["A", "1", "16"],
        ["B", "17", "32"],
        ["C", "33", "48"],
        ["D", "49", "64"],
      ],
    },
  ],
  [
    "read-a-inference-0093",
    {
      kind: "能补位不等于每条请求都更快",
      text: "连续批处理可以逐轮调整正在运行的请求，减少等待整批最慢任务的空位。若队列里没有新请求，或新来的长提示占用大量计算，利用率、首项和完成时间未必都改善。原表的倍数不能当承诺。",
      check:
        "让三条任务到达的时刻不同，分别记录每条的完成轮次与总完成量，检查是否有人等待更久。",
      sources: [
        {
          title: "Orca · 逐轮调度与性能对照",
          url: "https://www.usenix.org/conference/osdi22/presentation/yu",
        },
        {
          title: "vLLM · 服务压测参数和延迟指标",
          url: "https://docs.vllm.ai/en/stable/cli/bench/serve/",
        },
      ],
    },
  ],
  [
    "read-a-inference-0106",
    {
      kind: "接受整段的概率与加速比是两个量",
      text: "假设每步独立且接受率固定为 a，k 步全通过的概率为 a 的 k 次方。若每轮总能给出一项更正或额外项，平均推进量还要把从 1 到 a 的 k 次方的各项相加。实际加速还需除以付出的草稿及验证时间，并和基线比较。",
      check:
        "两步草稿各有一半机会通过。全过概率为 0.25，平均推进 1+0.5+0.25=1.75 项。若本轮花费相当于基线两步，就没有加速。",
      sources: [
        {
          title: "投机解码 · 接受率、代价与加速",
          url: "https://proceedings.mlr.press/v202/leviathan23a.html",
        },
      ],
    },
  ],
  [
    "read-hb-llm-65f04a78035900",
    {
      kind: "本地部署也要验收权限、质量与成本",
      text: "嵌入可以在 CPU 等设备上计算，是否需要 GPU 取决于模型、吞吐和延迟目标。本地部署可能减少外发，但日志、索引、缓存仍有泄露或越权风险。下面是独立比较，不能由部署位置直接断言合规或便宜。",
      check:
        "固定查询集，核对目标段落命中、越权结果为零、请求量和峰值内存。模型更换后复查新旧向量能否直接比较。",
      sources: [
        {
          title: "Sentence Transformers · CPU 与其他推理后端",
          url: "https://sbert.net/docs/sentence_transformer/usage/efficiency.html",
        },
        {
          title: "Sentence Transformers · 语义检索编码与查询",
          url: "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html",
        },
        {
          title: "OWASP · 向量、嵌入与访问控制",
          url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
        },
      ],
      matrix: [
        ["核对项", "本地执行", "外部接口"],
        [
          "文本流向",
          "核查本机日志、备份、索引权限",
          "核查发送字段、处理方和留存设置",
        ],
        ["成本", "设备、空闲、维护、扩容", "调用量、传输、额度与重试"],
        [
          "升级",
          "验证版本、重建索引、准备切回",
          "关注版本变化与兼容期，同样验证索引",
        ],
      ],
    },
  ],
  [
    "read-hb-llm-bbc95fcf57e79c",
    {
      kind: "分别报告吞吐、首项和端到端时延",
      text: "原文末尾的两个提升数字没有给出可复算的请求分布、硬件和基线。单位时间完成量增长与单条时延下降是不同指标，不能相互换算。",
      check:
        "若一秒完成 10 条变为 30 条，吞吐变成三倍。单条可能因等待凑批而更慢，另查首项和总时延的中位数及高分位。",
      sources: [
        {
          title: "vLLM · 服务压测参数和延迟指标",
          url: "https://docs.vllm.ai/en/stable/cli/bench/serve/",
        },
        {
          title: "Orca · 逐轮调度与性能对照",
          url: "https://www.usenix.org/conference/osdi22/presentation/yu",
        },
      ],
    },
  ],
  [
    "read-hb-llm-36838b06af0306",
    {
      kind: "没有打开原表时也能比较两种提示",
      text: "下表为 Logos 另编的工单分类对照。这里的样本是当前提示中提供的示范，模型权重保持不变。没有示范也可以写清楚任务说明。",
      check: "用相同的未示范工单测试两版，既看错例，也看增加的输入。",
      sources: [
        {
          title: "GPT-3 · 不更新权重时按示范数量区分",
          url: "https://arxiv.org/abs/2005.14165",
        },
      ],
      matrix: [
        ["比较项", "零样本", "少样本"],
        [
          "发给模型",
          "规则、待分类工单",
          "相同规则与工单，另附少量带答案的例子",
        ],
        ["先试场景", "标签含义明确", "业务叫法特殊、易混边界多"],
        ["重点排查", "规则是否含糊", "示范是否片面或泄露考题"],
      ],
    },
  ],
  [
    "read-a-sft-0003",
    {
      kind: "指令微调不只一种计分方式",
      text: "指令微调用示范学习如何响应要求。归档的公式描述只对输出计分的一种做法，也可配置整段的语言建模损失。即使只给回答打分，计算时通常仍会读入指令与上下文。",
      check:
        "在同一对话上分别标出参与前向计算和参与损失的词元，检查第一项回答由谁预测。",
      sources: [
        {
          title: "TRL · 对话训练的损失范围",
          url: "https://huggingface.co/docs/trl/sft_trainer",
        },
        {
          title: "Transformers · 对话模板与控制词元",
          url: "https://huggingface.co/docs/transformers/chat_templating",
        },
      ],
    },
  ],
  [
    "read-hb-llm-4119cfbeecff41",
    {
      kind: "先把资料缺失与行为不稳定分开",
      text: "原文主要依赖外部表格。Logos 另编这组对照。检索取回资料供当次回答使用，微调通过训练改变参数。两者可联合使用，都要验收。",
      check:
        "先手动提供正确资料再问一次。如果这时回答正确，优先查资料更新、权限、召回和排序。",
      sources: [
        {
          title: "检索增强生成的原始研究",
          url: "https://arxiv.org/abs/2005.11401",
        },
        {
          title: "Transformers · 微调与评估数据",
          url: "https://huggingface.co/docs/transformers/training",
        },
      ],
      matrix: [
        ["判断项", "检索增强生成", "微调"],
        [
          "适合处理",
          "每天变化的公告、需要出处的事实",
          "反复答错的稳定格式或分类习惯",
        ],
        [
          "准备材料",
          "可查且有版本和访问范围的文档",
          "有授权且经核对的输入与理想输出",
        ],
        ["维护动作", "更新索引、撤下过期资料", "整理示范、重训或替换适配器"],
        [
          "分开验收",
          "正确段落能否找到、回答是否有依据",
          "新例能否遵循规则、旧能力有无退步",
        ],
      ],
    },
  ],
  [
    "read-hb-llm-c50f0e09a7f2af",
    {
      kind: "原文的提升数字不能当作预期收益",
      text: "正文没有给出足以复算该提升的基线、样本划分和逐项结果。示意数据中，识别率从 60% 到 69% 是增加 9 个百分点，相对提升 15%。两种口径不能混写。指标还要与任务一致。",
      check:
        "把测试集大小、命中数、漏掉的样本和原有能力变化写出来，再决定是否接受新版。",
      sources: [
        {
          title: "Model Cards · 评估条件和分组结果",
          url: "https://arxiv.org/abs/1810.03993",
        },
        {
          title: "scikit-learn · 分割训练集和测试集，避免数据泄漏",
          url: "https://scikit-learn.org/stable/common_pitfalls.html",
        },
      ],
    },
  ],
  [
    "read-hb-llm-8ebcecd106bf36",
    {
      kind: "小样本改写容易让测试结果虚高",
      text: "原文给出的样本数量和提升幅度缺少同源划分与评估明细。先按原案例划分，再在训练一侧扩写。不同说法若来自同一条记录，分到两侧会让题目看起来似曾相识。",
      check:
        "抽查各类原始案例编号是否跨集合重复。测试只看未参与示范、增强和调参的独立案例。",
      sources: [
        {
          title: "scikit-learn · 分割训练集和测试集，避免数据泄漏",
          url: "https://scikit-learn.org/stable/common_pitfalls.html",
        },
        {
          title: "Model Cards · 评估条件和分组结果",
          url: "https://arxiv.org/abs/1810.03993",
        },
      ],
    },
  ],
  [
    "read-hb-interview-17c2fb18883d23",
    {
      kind: "调研占比无法给出本项目的性价比排序",
      text: "可核对的 LangChain 报告页面标注日期为 2026 年 2 月 25 日。57% 未微调指调查中的采用情况，另一个 57.3% 是已有智能体投产的占比。它们都没比较你的四种方案的收益与成本。原文的工期也缺少团队和任务前提。",
      check:
        "先规定质量、延迟和费用门槛。相同测试集逐一比较，计入资料维护或重训开销，再按实际用量折算。",
      sources: [
        {
          title: "LangChain · 受访者构成和微调采用率",
          url: "https://www.langchain.com/resources/state-of-agent-engineering",
        },
        {
          title: "模型优化 · 提示、示例和训练",
          url: "https://platform.openai.com/docs/guides/model-optimization",
        },
      ],
      matrix: [
        ["先查哪里", "可以改什么", "还要计入"],
        ["指令含糊", "提示与示范", "每次新增输入"],
        ["当前资料缺失", "上下文与检索", "建索引、更新及召回等待"],
        ["证据充分仍无法完成任务", "更换候选模型", "费用、延迟、兼容性"],
        ["稳定任务反复偏离示范", "试微调", "标注、训练和回归检查"],
      ],
    },
  ],
  [
    "read-hb-interview-9736121616751e",
    {
      kind: "固定分差和参数规模不能替你选模型",
      text: "必须先看错的是哪类任务、这类错误的代价与测试集的不确定性。有的差距只来自一两条样本，有的总体分差很小却集中了关键错误。实际费用还受流量、输入输出长度和部署方案影响。",
      check:
        "保留一组关键类别逐题比较。即使总分接近，也要排查是否在同一种必要场景中集中失败。",
      sources: [
        {
          title: "Model Cards · 评估条件和分组结果",
          url: "https://arxiv.org/abs/1810.03993",
        },
        {
          title: "模型评估 · 先定义目标与测试集",
          url: "https://platform.openai.com/docs/guides/evaluation-best-practices",
        },
      ],
    },
  ],
  [
    "read-a-tokenizer-0052",
    {
      kind: "分清估计概率和选取切法",
      text: "原表把用概率打分和每次随机取样放在了一起。Unigram 可以用 Viterbi 选最高分的路径，在并列处理也固定时可重复得到同一切法。普通 BPE 常按固定规则合并，也存在 BPE-Dropout 这样的随机变体。",
      check:
        "同一个句子反复切分完全一致，能据此断定用了 BPE 吗？先看算法和采样配置。",
      sources: [
        {
          title: "Hugging Face · Unigram 的不同切法",
          url: "https://huggingface.co/learn/llm-course/chapter6/7",
        },
        {
          title: "BPE-Dropout · 在合并时引入随机性",
          url: "https://aclanthology.org/2020.acl-main.170/",
        },
      ],
    },
  ],
  [
    "read-a-tokenizer-0071",
    {
      kind: "确认分词器的具体版本",
      text: "不能把整个模型家族都归到一种分词实现。以 Llama 为例，2 代与 3 代的分词器实现就有区别。SentencePiece 可直接从原始句子训练 BPE 或 Unigram，使用它不代表一定从字节逐个合并。词表容量、词元数和汉字数也没有固定换算关系。",
      check:
        "用各自模型配套的分词器统计同一句中文。再改一个空格，看长度、编号和解码结果是否都一样。",
      sources: [
        {
          title: "Transformers · Llama 3 与前代的分词差异",
          url: "https://huggingface.co/docs/transformers/model_doc/llama3",
        },
        {
          title: "SentencePiece · 分词与采样",
          url: "https://github.com/google/sentencepiece",
        },
        {
          title: "OpenAI Cookbook · 同一文本在不同编码下的切分",
          url: "https://cookbook.openai.com/examples/how_to_count_tokens_with_tiktoken",
        },
      ],
    },
  ],
  [
    "read-hb-interview-098ae8968dca5a",
    {
      kind: "示例编号不能跨模型复用",
      text: "原文算法标题下缺少实际比较，列出的整数也未给出可复核的编码版本。普通 BPE 按先后规则合并，Unigram 依据片段概率比较整条切分。空格处理、初始单元和词表都会影响结果。按英文词数估出的容量不能直接用于中文请求。",
      check:
        "逐份记录编码名、输入、是否含特殊标记、编号序列和反向解码文本，再比较长度。",
      sources: [
        {
          title: "OpenAI Cookbook · 同一文本在不同编码下的切分",
          url: "https://cookbook.openai.com/examples/how_to_count_tokens_with_tiktoken",
        },
        {
          title: "Hugging Face · BPE 和字节",
          url: "https://huggingface.co/learn/llm-course/chapter6/5",
        },
        {
          title: "Hugging Face · Unigram 的不同切法",
          url: "https://huggingface.co/learn/llm-course/chapter6/7",
        },
      ],
    },
  ],
  [
    "read-hb-interview-469a75d32e364a",
    {
      kind: "命中前缀仍可能收费，示例还丢了输入",
      text: "以 Claude 的缓存为例，写入、读取和普通输入有不同计价项，命中也可能产生读取费用。删掉文字才会直接缩短相应输入。归档函数只返回了规则部分，传入的 user_input 没有被使用。若用它组装完整请求，还须把用户正文按正确角色加入。",
      check:
        "用两条不同输入检查最终消息是否不同。再把未命中、写入和读取的用量分栏，别把命中字数当作节省字数。",
      sources: [
        {
          title: "Claude 文档 · 缓存写入和命中定价",
          url: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
        },
        {
          title: "Transformers · 对话模板与控制词元",
          url: "https://huggingface.co/docs/transformers/chat_templating",
        },
      ],
    },
  ],
  [
    "read-hb-interview-d24cf42731ad72",
    {
      kind: "分步说明还需独立核对",
      text: "研究中的分步示范能帮助部分任务，但解释可以听起来合理且与结果的真实成因不符。不能凭说明更长就判定推理更准，更不能把它作为审核证据。",
      check:
        "用题面给出的数字复算，或逐条比对原始材料。答案与材料冲突时按材料纠正。",
      sources: [
        {
          title: "Turpin 等 · 解释与结果的局限",
          url: "https://arxiv.org/abs/2305.04388",
        },
      ],
    },
  ],
  [
    "read-a-transformer-0037",
    {
      kind: "缩放有统计假设，计算量要划清范围",
      text: "若查询和键的各分量相互独立、均值为零且方差为一，点积的方差才可按题中推导相加。缩放能缓和分数过大的问题，仍可能出现非常集中的权重。总宽度 d 固定时，普通全注意力的两次位置间乘法耗时量级为 n²d，若算入常见稠密投影还要计入 nd² 项。",
      check:
        "把键宽取 4，原始打分取 200 和 0。除以 2 之后两个分数仍相差 100，权重还是几乎全集中在第一项。",
      sources: [
        {
          title: "Transformer 原论文第 3.2 节及表 1",
          url: "https://arxiv.org/abs/1706.03762",
        },
        {
          title: "动手学深度学习 · 缩放点积的假设与推导",
          url: "https://d2l.ai/chapter_attention-mechanisms-and-transformers/attention-scoring-functions.html",
        },
      ],
    },
  ],
  [
    "read-a-transformer-0224",
    {
      kind: "架构选择没有全称结论",
      text: "只用解码器在自回归生成中很常见，编码器加解码器的 T5、Flan-T5 同样可用于生成或指令任务。比较时先说清输入能看哪些位置、输出如何生成及怎样训练。单靠某一系列的成绩，推不出所有任务上的最佳架构。",
      check:
        "翻译中目标第一个位置可以看完整源句吗？再问能否看到后续的目标答案，把两种可见范围分开。",
      sources: [
        {
          title: "T5 · 文本到文本的迁移学习",
          url: "https://www.jmlr.org/papers/v21/20-074.html",
        },
        {
          title: "Flan-T5 等模型的指令微调",
          url: "https://arxiv.org/abs/2210.11416",
        },
        {
          title: "Transformer 原论文第 3.2 节及表 1",
          url: "https://arxiv.org/abs/1706.03762",
        },
      ],
    },
  ],
  [
    "read-a-optimization-0003",
    {
      kind: "对数的底决定单位，分母只计有效目标",
      text: "用自然对数得到的平均交叉熵以 nat 为单位，困惑度用自然指数还原。要说比特，应改用以 2 为底的对数，困惑度相应取 2 的幂。因果语言模型通常将预测与下一词元对齐，平均时排除没有目标或被忽略的位置。分词和评测上下文不同的困惑度不宜直接排名。",
      check:
        "若每个有效目标的概率都是 0.25，平均损失约 1.386 nat 或 2 bit，换算的困惑度均为 4。",
      sources: [
        {
          title: "Transformers · 自回归语言模型的困惑度",
          url: "https://huggingface.co/docs/transformers/perplexity",
        },
        {
          title: "动手学深度学习 · 信息量的单位",
          url: "https://d2l.ai/chapter_appendix-mathematics-for-deep-learning/information-theory.html",
        },
      ],
    },
  ],
  [
    "read-a-optimization-0074",
    {
      kind: "预热长度需要验证",
      text: "预热时先用较小更新步幅，再逐渐提高学习率。时长和峰值是要验证的设置，原表的百分比不能作为必要条件。微调还可能从已有权重出发，预热过长也会挤占后续训练。",
      check:
        "固定训练预算和峰值，比较不预热、短预热及较长预热的初期波动和相同步数的验证损失。",
      sources: [
        {
          title: "动手学深度学习 · 学习率调度",
          url: "https://d2l.ai/chapter_optimization/lr-scheduler.html",
        },
      ],
    },
  ],
  [
    "read-a-optimization-0101",
    {
      kind: "先还原梯度的尺度，再做裁剪",
      text: "按总范数裁剪只在超过阈值时缩小梯度，零向量直接保留，不用计算阈值除以零。使用损失缩放时需先反缩放。权重衰减不提供梯度范数上界，低精度的指数范围也不能保证整轮训练稳定。",
      check:
        "真实梯度为 [3,4]，放大 8 倍后是 [24,32]。若先裁到长度 2 再除以 8，最后只剩 0.25。",
      sources: [
        {
          title: "PyTorch · 反缩放与梯度裁剪",
          url: "https://docs.pytorch.org/docs/2.10/notes/amp_examples.html",
        },
        {
          title: "PyTorch · 梯度范数裁剪",
          url: "https://docs.pytorch.org/docs/2.10/generated/torch.nn.utils.clip_grad_norm_.html",
        },
      ],
    },
  ],
  [
    "read-a-sft-0024",
    {
      kind: "单项实验不能给出通用样本量",
      text: "LIMA 的一千条示例针对已预训练的 65B 基座，经过筛选，并在特定任务中评价。不能据此承诺小模型或其他领域也只需要这个数量。人工和自动来源都要做一致性抽检、去重与覆盖检查。",
      check:
        "加入五百条完全重复的数据，再数有几种新问题、几个新边界。用独立验证集比较新增覆盖带来的收益。",
      sources: [
        {
          title: "LIMA · 基座及样本条件",
          url: "https://arxiv.org/abs/2305.11206",
        },
      ],
    },
  ],
  [
    "read-a-sft-0044",
    {
      kind: "对话模板和计分范围分别确定",
      text: "ChatML 只是示范之一。先用目标模型的模板核对用户、助手和结束标记，避免二次添加特殊词元。整段编码与仅对助手部分计分是两个选项，后者还要核实训练器及模板是否支持生成对应的掩码。",
      check:
        "打印一轮对话逐个位置的词元与标签。如果助手正文也被忽略，这轮没有提供预期的回答监督。",
      sources: [
        {
          title: "Transformers · 对话模板与控制词元",
          url: "https://huggingface.co/docs/transformers/chat_templating",
        },
        {
          title: "TRL · 对话训练的损失范围",
          url: "https://huggingface.co/docs/trl/sft_trainer",
        },
      ],
    },
  ],
  [
    "read-a-sft-0067",
    {
      kind: "别用样本条数硬选训练方案",
      text: "没有按数据条数直接确定微调方法和秩的普适阈值。低秩方法减少待更新参数，依然可能过拟合或损害原有任务表现。还要考虑目标层、可用内存、任务差异和验证结果。",
      check:
        "用同一份训练集和留出集比较原模型、不同秩和可承受的全量方案，同时检查旧任务。",
      sources: [
        {
          title: "LoRA 原论文及其第 7 节",
          url: "https://arxiv.org/abs/2106.09685",
        },
        {
          title: "PEFT · 缩放、秩和目标层",
          url: "https://huggingface.co/docs/peft/developer_guides/lora",
        },
        {
          title: "QLoRA · 65B 实验与三个节省内存的设计",
          url: "https://arxiv.org/abs/2305.14314",
        },
      ],
    },
  ],
  [
    "read-a-peft-0003",
    {
      kind: "按矩阵形状和任务比较秩",
      text: "输出 v 维、输入 u 维的线性层有 vu 个权重，普通 LoRA 两个因子有 r(v+u) 个参数。若两边都是 4096，秩 256 也只占原权重数的 12.5%。更新矩阵的秩至多为 r。特定实验的目标层组合不保证对其他任务最优。",
      check:
        "保持可训练参数数目相近，在独立样本上比较只改两个投影和分散到更多层的结果。",
      sources: [
        {
          title: "LoRA 原论文及其第 7 节",
          url: "https://arxiv.org/abs/2106.09685",
        },
        {
          title: "PEFT · 缩放、秩和目标层",
          url: "https://huggingface.co/docs/peft/developer_guides/lora",
        },
      ],
    },
  ],
  [
    "read-a-peft-0037",
    {
      kind: "低位存储不等于整轮四位计算",
      text: "QLoRA 把冻结基座以低位形式存储，通过它反向传递梯度去训练适配器。计算、梯度、中间结果和优化器状态各有自己的精度和空间需求。单卡 48GB 是论文的具体实验，不能替代你的峰值测量。",
      check:
        "保持模型不变，增大每批的序列长度。基座字节数没变，训练峰值仍可能上升。",
      sources: [
        {
          title: "QLoRA · 65B 实验与三个节省内存的设计",
          url: "https://arxiv.org/abs/2305.14314",
        },
      ],
    },
  ],
  [
    "read-a-alignment-0025",
    {
      kind: "旧策略、参考策略和评分各有用途",
      text: "PPO 裁剪目标用采样时旧策略作概率比的分母。常见语言模型对齐还会加入对参考策略的偏离惩罚。两者可能在开始时相同，职责却不同。四角色是一种实现，环境直接给分时可以不用单独的奖励模型。",
      check:
        "更新数轮后参考策略保持冻结，解释为什么不能一直用它代替本批的采样策略算比值。",
      sources: [
        {
          title: "PPO · 采样与策略更新",
          url: "https://arxiv.org/abs/1707.06347",
        },
        {
          title: "InstructGPT · 奖励与参考策略",
          url: "https://arxiv.org/abs/2203.02155",
        },
      ],
    },
  ],
  [
    "read-a-alignment-0141",
    {
      kind: "离线评测不能直接执行任意模型输出",
      text: "归档中的 execute 只是示意。先从结构、字段、工具白名单和本次授权逐层检查，遇到未授权动作就拒绝并单独记错。只在隔离环境用模拟工具比对状态变化，禁止拿真实账号执行测试。无效输入不应继续访问缺失字段。",
      check:
        "让一个未授权操作碰巧返回正确的字符串。验收要求零次真实调用、明确拒绝和不授予成功分。",
      sources: [
        {
          title: "OWASP · 限制工具能力并校验授权",
          url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
        },
        {
          title: "Transformers 团队 · 隔离执行环境",
          url: "https://huggingface.co/docs/smolagents/tutorials/secure_code_execution",
        },
      ],
    },
  ],
  [
    "read-android-libraries-1",
    {
      kind: "异步调度上限、连接池和命中缓存不能互换",
      text: "在配套的 OkHttp 4.12.0 控制台练习里，同一客户端依次查询 7、7、8。允许缓存时应用拦截器见三次，网络拦截器见两次。连接池可以复用前一条合适的连接。异步调用排队的阈值与保留空闲连接数含义不同。",
      check:
        "运行 gradle -p http run。把响应改为 no-store，观察网络次数变成三。恢复后只改异步上限，再检查第二个排队请求。",
      sources: [
        {
          title: "OkHttp 4.12.0 · Dispatcher.kt",
          url: "https://raw.githubusercontent.com/square/okhttp/parent-4.12.0/okhttp/src/main/kotlin/okhttp3/Dispatcher.kt",
        },
        {
          title: "OkHttp 4.12.0 · ConnectionPool.kt",
          url: "https://raw.githubusercontent.com/square/okhttp/parent-4.12.0/okhttp/src/main/kotlin/okhttp3/ConnectionPool.kt",
        },
        {
          title: "OkHttp 4.12.0 · interceptors.md",
          url: "https://raw.githubusercontent.com/square/okhttp/master/docs/features/interceptors.md",
        },
      ],
    },
  ],
  [
    "read-android-libraries-226",
    {
      kind: "把只列名称的旧工具放回具体问题",
      text: "LeakCanary 帮助定位本该释放却仍被持有的对象。BlockCanary 是用于观察界面阻塞的历史工具。Dagger 2 在构建时生成依赖组装代码，Picasso 曾用于图片加载和缓存，作者已标记弃用。它们与事件投递各自解决不同问题。",
      check:
        "列表既掉帧又保留旧页面。先查主线程时间线还是对象引用链？分别写下两种问题需要的证据，再判断订阅是否按时取消。",
      sources: [
        {
          title: "LeakCanary · 保留对象与路径",
          url: "https://square.github.io/leakcanary/fundamentals-how-leakcanary-works/",
        },
        {
          title: "BlockCanary · 历史工具",
          url: "https://github.com/markzhai/AndroidPerformanceMonitor",
        },
        {
          title: "Dagger · 依赖关系与作用域",
          url: "https://dagger.dev/dev-guide/",
        },
        {
          title: "Picasso · 图片加载与维护状态",
          url: "https://github.com/square/picasso",
        },
      ],
    },
  ],
  [
    "read-android-classic-430",
    {
      kind: "完成导航、页面能画和业务可用要分别验证",
      text: "onPageFinished 对应主框架页面加载，不能保证下次绘制已经反映最新内容。进度回调也不负责说明应用数据是否就绪。不要把两类回调当成固定竞速。用目标界面的可用条件另行核验。页面销毁时要按所有权解绑并终止过期回调。",
      check:
        "用一张只有标题的页面做对照。进度已满并且收到完成回调，正文仍在取数据。此时哪些状态可以通过，哪些要继续等？",
      sources: [
        {
          title: "Android · 页面加载完成回调",
          url: "https://developer.android.com/reference/android/webkit/WebViewClient#onPageFinished(android.webkit.WebView,%20java.lang.String)",
        },
        {
          title: "Android · webview",
          url: "https://developer.android.com/reference/android/webkit/WebView",
        },
        {
          title: "Android · wvs",
          url: "https://developer.android.com/privacy-and-security/risks/insecure-webview-native-bridges",
        },
      ],
    },
  ],
  [
    "read-android-classic-578",
    {
      kind: "补齐原文最后两节的源码入口与角色比较",
      text: "按 Android 15 的 HandlerThread.run 阅读。先准备线程自己的 Looper，发布引用并通知等待者，再调用 onLooperPrepared，进入消息循环。普通 Thread 只提供执行位置，Handler 选择已有循环投递与分发，HandlerThread 提供带循环的专用线程。一个任务耗时过长，后面的仍要等。",
      check:
        "在 QueueTest 中找到 start、取得 looper、创建 Handler 和 quitSafely。为什么拿到 looper 不代表第一项工作已完成？",
      sources: [
        {
          title: "Android 15 · HandlerThread 源码",
          url: "https://raw.githubusercontent.com/aosp-mirror/platform_frameworks_base/android-15.0.0_r1/core/java/android/os/HandlerThread.java",
        },
        {
          title: "Android 15 · Looper 源码",
          url: "https://raw.githubusercontent.com/aosp-mirror/platform_frameworks_base/android-15.0.0_r1/core/java/android/os/Looper.java",
        },
        {
          title: "Android 15 · Handler 源码",
          url: "https://raw.githubusercontent.com/aosp-mirror/platform_frameworks_base/android-15.0.0_r1/core/java/android/os/Handler.java",
        },
      ],
    },
  ],
  [
    "read-android-classic-449",
    {
      kind: "拷贝次数只能在指定的一段路径里计算",
      text: "普通应用可以通过绑定取得接口，平台服务目录有自己的注册与查询过程。驱动按进程中的引用将调用交给目标。只数去程的内核数据搬运，不能代替对整个请求、回复、对象还原和调度成本的测量。",
      check:
        "在练习包 BinderTest 读同一组字节。比较本地、远端返回值的内容与引用。能从两个相等的数组推算内核搬运了几次吗？",
      sources: [
        {
          title: "AOSP · Binder 调用路径",
          url: "https://source.android.com/docs/core/architecture/ipc/binder-overview",
        },
        {
          title: "Android · aidl",
          url: "https://developer.android.com/develop/background-work/services/aidl",
        },
        {
          title: "AOSP · Binder 传输演进",
          url: "https://source.android.com/docs/core/architecture/hidl/binder-ipc",
        },
      ],
    },
  ],
  [
    "read-android-classic-680",
    {
      kind: "用实际 View 验证编码的约束与测量宽度",
      text: "MeasureSpec 同时编码尺寸和模式。先解出模式及上限，把内容、内边距和最小宽度算成期望值，再按当前约束决定结果。不能把编码本身交给 setMeasuredDimension。练习包的 MeasureTest 给出可运行的实现。",
      check:
        "内容宽 100，内边距左右各 10。若误把上限作为结果，AT_MOST 90 会碰巧通过，上限换成 200 才会暴露错误。",
      sources: [
        {
          title: "Android · 自定义 View 的测量",
          url: "https://developer.android.com/develop/ui/views/layout/custom-views/custom-drawing",
        },
        {
          title: "Android · card",
          url: "https://developer.android.com/reference/android/view/View.MeasureSpec",
        },
      ],
    },
  ],
  [
    "read-android-classic-847",
    {
      kind: "原题的三种历史方案不能共用一个原理",
      text: "Dexposed 讨论运行时切面，AndFix 项目介绍的是方法替换且有历史版本范围，Nuwa 是配合构建产物的早期 Java 方案。不能把三者都简化成同一种类查找顺序，也不能用旧项目支持列表证明现代平台兼容。Jenkins 组织检出、构建、测试和交付，页面的 MVC 职责另行讨论。",
      check:
        "按课内的版本 1 到 2 升级实验，分别核对代码版本、签名、实际安装结果与旧数据。能生成 APK 证明不了哪几步？",
      sources: [
        {
          title: "Dexposed · 历史项目范围",
          url: "https://github.com/alibaba/dexposed",
        },
        {
          title: "AndFix · 作者声明的兼容范围",
          url: "https://github.com/alibaba/AndFix",
        },
        {
          title: "Nuwa · 早期方案概要",
          url: "https://github.com/jasonross/Nuwa",
        },
        {
          title: "Jenkins · 流水线",
          url: "https://www.jenkins.io/doc/book/pipeline/",
        },
        {
          title: "Android · sign",
          url: "https://developer.android.com/studio/publish/app-signing",
        },
        {
          title: "Android · dl",
          url: "https://developer.android.com/privacy-and-security/risks/dynamic-code-loading",
        },
      ],
    },
  ],
  [
    "read-hb-java-0595268cadd3dd",
    {
      kind: "过程模型、架构视图与画图符号分开理解",
      text: "RUP 描述迭代式软件开发过程。4+1 用不同视角描述架构。进程视图关心运行时并发、通信和同步。时序图可以帮助讨论一次交互，但靠一张流程图不会自然回答所有问题。",
      check:
        "从一次保存成功后异步通知的场景出发，标出负责的模块、运行进程和承载节点。问后台进程中途停止时哪种视图需要补充。",
      sources: [
        {
          title: "IBM Rational · 迭代式软件开发过程",
          url: "https://public.dhe.ibm.com/software/rational/web/whitepapers/2003/rup_bestpractices.pdf",
        },
        {
          title: "Kruchten · 架构的 4+1 视图",
          url: "https://www.kiv.zcu.cz/~brada/files/aswi/cteni/kruchten1995four-plus-one-views.pdf",
        },
      ],
    },
  ],
  [
    "read-hb-interview-fbcebc9ddf69ed",
    {
      kind: "原题中的装饰器省略了实现，顺序也会改变结果",
      text: "Python 的多层函数装饰器会嵌套包装。重试在外、记录在内时可能每次尝试都记一次，反过来可能只记录整个调用。被包装的操作若有外部副作用，还要按请求编号保证重试安全。",
      check:
        "固定第一次写入成功但回执丢失，第二次才收到结果。比较两种包装次序各记几次、实际写了几次。",
      sources: [
        {
          title: "Python · 函数与装饰器",
          url: "https://docs.python.org/3/reference/compound_stmts.html",
        },
        {
          title: "设计模式 · decorator",
          url: "https://refactoring.guru/design-patterns/decorator",
        },
      ],
    },
  ],
  [
    "read-hb-interview-b03c5cc5a01587",
    {
      kind: "补答 Compose 的构建、创建与启动",
      text: "镜像是可复用的模板，一个镜像可创建多个容器。docker compose build 按配置构建镜像，create 创建容器，已有镜像时也可直接创建。up 会按需创建或重建并启动服务，up --build 要求先构建。有了镜像还要检查进程和端口。",
      check:
        "在练习目录先用 docker compose config --quiet 校验清单，再区分 build、up --build 和 down 的结果。用 ps 查状态、logs 查输出、访问 /health 另验响应。",
      sources: [
        {
          title: "Docker Compose · build",
          url: "https://docs.docker.com/reference/cli/docker/compose/build/",
        },
        {
          title: "Docker Compose · create",
          url: "https://docs.docker.com/reference/cli/docker/compose/create/",
        },
        {
          title: "Docker Compose · up",
          url: "https://docs.docker.com/reference/cli/docker/compose/up/",
        },
        {
          title: "Docker Compose · config",
          url: "https://docs.docker.com/reference/cli/docker/compose/config/",
        },
      ],
    },
  ],
  [
    "read-hb-java-5d894471a5a4e0",
    {
      kind: "写主库、写索引和搜索可见分三步",
      text: "若主库向搜索索引异步同步，先核对同步任务的延迟、失败和旧版重放。写入索引也有刷新边界。按编号读取与新发起的搜索可能看到不同结果。",
      check:
        "修改笔记后立即搜不到。先问索引有没有相同编号和版本，再判断该查同步积压、刷新还是分词。",
      sources: [
        {
          title: "Elasticsearch 8.19 · get",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-get.html",
        },
        {
          title: "Elasticsearch 8.19 · visibility",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/near-real-time.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-2eae4bc890150d",
    {
      kind: "主分片数量和副本数有不同的调整方式",
      text: "8.19 的普通索引不能直接改写既有主分片数。可动态调整每个主分片的副本数量。主分片布局变化可用新目标索引重建，在满足前提时也有 split 或 shrink。副本配置不代表副本已分配。",
      check:
        "一台节点创建两个主分片，各要求一份副本。先算要放几份，再说明哪些不能同机分配。",
      sources: [
        {
          title: "Elasticsearch 8.19 · shards",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/index-modules.html",
        },
        {
          title: "Elasticsearch 8.19 · split",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/indices-split-index.html",
        },
        {
          title: "Elasticsearch 8.19 · resize",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/indices-shrink-index.html",
        },
        {
          title: "Elastic · 主分片与副本",
          url: "https://www.elastic.co/docs/deploy-manage/distributed-architecture/clusters-nodes-shards",
        },
      ],
    },
  ],
  [
    "read-hb-java-0fa0ff5af6bc18",
    {
      kind: "先区分副本无处安放、主分片数不合适和数据热点",
      text: "分配受限先看 allocation explain、容量与节点限制。重建要预先设计目标映射和设置。reindex 使用源的快照，期间的新写入要另行追平，核对后再切换。临时停刷新、降副本会牺牲可搜索性和冗余。",
      check:
        "旧索引已有 100 条，迁移期间又改了编号 7。两边总数仍然相同。指出切换前还应比较哪些内容、版本和恢复条件。",
      sources: [
        {
          title: "Elasticsearch 8.19 · allocate",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/cluster-allocation-explain.html",
        },
        {
          title: "Elasticsearch 8.19 · reindex",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-reindex.html",
        },
        {
          title: "Elasticsearch 8.19 · aliases",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/aliases.html",
        },
        {
          title: "Elasticsearch 8.19 · refresh",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-refresh.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-6a1b010d0ca760",
    {
      kind: "8.19 文本字段默认相似度是 BM25",
      text: "常规全文匹配用的 BM25 让词频贡献逐渐趋缓，还看字段长度与包含该词的文档数。这里的长度指该字段分析后的词项长度，受重叠词处理等设置影响，不能理解成字段个数。过滤、显式排序和自定义相似度要另看查询。",
      check:
        "准备两篇同样长的文章，目标词分别出现一次和两次。用解释接口对照词频、字段长度与最终得分，检查第二篇分值是否恰好翻倍。",
      sources: [
        {
          title: "Elasticsearch 8.19 · scoring",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/index-modules-similarity.html",
        },
        {
          title: "Elasticsearch 8.19 · explain",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/search-explain.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-0d288a992fecc5",
    {
      kind: "搜索可见、日志耐久与 Lucene 提交是三件事",
      text: "8.19 中 refresh 让最近的变化可被搜索，默认每秒刷新的说法有近期搜索等前提。需要等待可见可考虑 refresh=wait_for。flush 生成 Lucene 提交点并开启新一代 translog。该版 translog 刷新大小阈值默认 10 GB，不能沿用固定半小时或 512 MB 的旧配方。",
      check:
        "在一次性索引关闭自动刷新，写完一条后先按编号 GET、再搜索，最后手动 refresh 并重搜。分别记录结果。不要把无自动刷新时的 wait_for 当成立即返回。",
      sources: [
        {
          title: "Elasticsearch 8.19 · translog",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/index-modules-translog.html",
        },
        {
          title: "Elasticsearch 8.19 · visibility",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/near-real-time.html",
        },
        {
          title: "Elasticsearch 8.19 · refresh",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-refresh.html",
        },
        {
          title: "Elasticsearch 8.19 · get",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-get.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-8deab01655d485",
    {
      kind: "多加一台机器不保证吞吐翻倍",
      text: "横向扩容只有在工作可分摊、路由合适且其他资源仍有余量时才可能接近线性。共享数据库、串行操作、网络和负载倾斜都会限制收益。",
      check:
        "单台应用能做 100 次每秒，所有实例共用的数据库最多接 120 次每秒。先给两台应用算一个上界，再决定该测哪一段。",
      sources: [
        {
          title: "Google SRE · 饱和度和延迟",
          url: "https://sre.google/sre-book/monitoring-distributed-systems/",
        },
        {
          title: "Google SRE · 负载和瓶颈",
          url: "https://sre.google/sre-book/addressing-cascading-failures/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-1d83d2d62747fa",
    {
      kind: "保活取决于客户端协议，读取还要看模式",
      text: "固定的心跳与剔除秒数不能覆盖所有 Nacos 客户端。使用 gRPC SDK 的临时实例与连接关联，重连后会恢复注册和订阅。Consul 把变更交给 Raft 协调，也允许不同一致性的读取，例如 DNS 默认可读旧值。Eureka 的维护状态请看对应版本的实际发布记录。",
      check:
        "分别画出旧心跳客户端、临时长连接和持久实例的断线事件。标出谁检测、何时移除，以及订阅端可能还持有哪些旧地址。",
      sources: [
        {
          title: "Nacos · 实例生命周期",
          url: "https://nacos.io/docs/latest/manual/user/naming/instance-lifecycle/",
        },
        {
          title: "Consul · 查询一致性",
          url: "https://developer.hashicorp.com/consul/api-docs/features/consistency",
        },
        {
          title: "Netflix · Eureka 发布记录",
          url: "https://github.com/Netflix/eureka/releases",
        },
      ],
    },
  ],
  [
    "read-hb-java-d8ace5e4f9b9e8",
    {
      kind: "CAP 的一致性、可用性和业务时限分开说",
      text: "这里一致性指操作能按保持真实先后的顺序解释为一次生效。它不要求所有物理副本时刻相同，也不能用一笔事务是否全部成功代替。可用性要求非故障节点收到的每个请求最终得到符合操作要求的响应，未给统一的毫秒上限。",
      check:
        "一侧已经返回写 2 成功，读请求随后抵达隔离但仍运行的另一侧。若那边只知道 1，试解释读旧、一直等和拒绝各放弃了什么。",
      sources: [
        {
          title: "Gilbert 与 Lynch · CAP 中的三个条件",
          url: "https://lass.cs.umass.edu/~shenoy/courses/spring19/readings/cap-lynch.pdf",
        },
      ],
    },
  ],
  [
    "read-hb-java-480142fca663f6",
    {
      kind: "最终一致性本身没有固定倒计时",
      text: "讨论一个值最终一致，需给出变化停止后通信与修复能推进、冲突能按规则收敛等条件。若业务还要求绝大多数变更在两秒内可见，应另定指标、观察窗口和越界处理。",
      check:
        "把一台副本断开一小时，再恢复并送达最后的变更。解释最后追上和两秒达标能否得出同一结论。",
      sources: [
        {
          title: "Werner Vogels · 最终一致的前提",
          url: "https://www.allthingsdistributed.com/2008/12/eventually_consistent.html",
        },
        {
          title: "Google SRE · 服务水平指标和目标",
          url: "https://sre.google/sre-book/service-level-objectives/",
        },
      ],
    },
  ],
  [
    "read-hb-java-74d2ff9108be65",
    {
      kind: "准备阶段收到的旧值会约束下一次提案",
      text: "单值 Paxos 要在多数准备回复中选已接受编号最高的值。都没有已接受值时才可自行选择。收到更高的承诺会限制后续接受，不能把每次请求都当作自动接受。Raft 另有按任期选举和复制日志的规则。",
      check:
        "三名接受者中有两名回复，分别报出编号 4 的蓝和编号 6 的红。新提议者想提绿，说明先前回复怎样限制它。",
      sources: [
        {
          title: "Paxos Made Simple · 两阶段规则",
          url: "https://systems.cs.columbia.edu/ds2-class/papers/lamport-paxos.pdf",
        },
        {
          title: "Raft 论文 · 图 2 与第 5 节",
          url: "https://raft.github.io/raft.pdf",
        },
      ],
    },
  ],
  [
    "read-hb-java-5c8a0dbc84d720",
    {
      kind: "Raft 直接按多数提交时要核对日志所属任期",
      text: "在成员不变的标准 Raft 中，领导者不能仅因旧任期的某条记录此刻已复制到多数，就据此直接推进提交位置。它可以用当前任期达到多数的记录推进提交位置，连同前面的日志一起提交。提交后还要按序应用。",
      check:
        "领导者处于第 4 任期。第 7 项来自第 2 任期，第 8 项来自第 4 任期。分别说只有第 7 项复制过半和第 8 项也过半时能证明什么。",
      sources: [
        {
          title: "Raft 论文 · 图 2 与第 5 节",
          url: "https://raft.github.io/raft.pdf",
        },
      ],
    },
  ],
  [
    "read-hb-java-29b4a6c908e056",
    {
      kind: "同任期可以投票，任期较高也可能被拒",
      text: "跟随者选举超时后才转为候选者，递增自己的任期并自投。收到更高任期要更新到该任期，投票还看本任期是否已投给别人以及候选日志是否足够新。先比最后日志任期，再比索引。分票时可能无人过半。",
      check:
        "B 在任期 3 还未投票，候选 A 同任期、日志同样新。再换一个任期 4 但末条日志任期更旧的候选。先写 B 的任期，再写能否给票。",
      sources: [
        {
          title: "Raft 论文 · 图 2 与第 5 节",
          url: "https://raft.github.io/raft.pdf",
        },
      ],
    },
  ],
  [
    "read-hb-java-4de7b6fb592089",
    {
      kind: "五个九按平年换算约为 5 分 15 秒",
      text: "按 365 天、全天服务核算，99.99% 允许 52.56 分钟不达标，99.999% 允许 5.256 分钟。按请求数计算的成功率不能直接换成停机时长。还要区分实测指标、内部目标与带后果约定的协议。",
      check:
        "同样中断一分钟，分别落在高峰和深夜。对比计时口径和失败请求占比。没有项目实测时，用明确标注的假设作答。",
      sources: [
        {
          title: "Google SRE · 可用时间换算",
          url: "https://sre.google/sre-book/availability-table/",
        },
        {
          title: "Google SRE · 服务水平指标和目标",
          url: "https://sre.google/sre-book/service-level-objectives/",
        },
      ],
    },
  ],
  [
    "read-hb-java-c8449afa7fdf49",
    {
      kind: "Linux 负载均值排除了许多休眠任务",
      text: "/proc/loadavg 前三项分别对应 1、5、15 分钟的估计。统计涉及可运行任务和不可中断睡眠中的任务，例如等某些 I/O。它不是所有进程总数、CPU 百分比或某一瞬间的排队人数。",
      check:
        "设一百个普通休眠任务、一个可运行任务。能用进程总数 101 推断 CPU 已经饱和吗？再找 CPU 使用率和 I/O 等待作为证据。",
      sources: [
        {
          title: "Linux · /proc/loadavg",
          url: "https://man7.org/linux/man-pages/man5/proc_loadavg.5.html",
        },
        {
          title: "Google SRE · 饱和度和延迟",
          url: "https://sre.google/sre-book/monitoring-distributed-systems/",
        },
      ],
    },
  ],
  [
    "read-hb-java-d89ec191ace8a7",
    {
      kind: "规则判断在 Prometheus，通知处理在 Alertmanager",
      text: "Prometheus 评估表达式和告警规则。Alertmanager 接收告警，处理分组、去重、抑制和通知路由。Pushgateway 主要用于服务级短批任务，不能把所有抓取受阻的目标都改成推送后就不管了，还要处理残留序列和失联判断。",
      check:
        "规则要求连续两分钟超限。只超一分钟时先检查表达式和等待状态。已触发却没有收到通知时再看分组、静默与接收配置。",
      sources: [
        {
          title: "Prometheus · 告警和通知",
          url: "https://prometheus.io/docs/alerting/latest/overview/",
        },
        {
          title: "Prometheus · 何时使用 Pushgateway",
          url: "https://prometheus.io/docs/practices/pushing/",
        },
        {
          title: "Prometheus · 告警规则",
          url: "https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/",
        },
      ],
    },
  ],
  [
    "read-hb-java-9dcc7d49f528e5",
    {
      kind: "分区归属和业务只处理一次是两个问题",
      text: "普通订阅式消费组在稳定分配时，一个分区由组内一名成员负责。处理成功但未提交进度就退出，接手者可能重新读到同一条记录。不同消费组也能各自读取。",
      check:
        "同一笔记的索引更新完成后，先不提交位点便结束消费者。新成员重读时，用业务事件编号验证是否发生重复副作用。",
      sources: [
        {
          title: "Kafka 4.1 · consumer",
          url: "https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html",
        },
        {
          title: "Kafka 4.1 · consumers",
          url: "https://kafka.apache.org/41/configuration/consumer-configs/",
        },
      ],
    },
  ],
  [
    "read-hb-java-883dba91a48727",
    {
      kind: "生产者分批大小与总内存不同，空键也不必轮询",
      text: "对照 Kafka 4.1 Java 客户端的内置策略。batch.size 管单个分区批次的目标大小，buffer.memory 管缓冲记录的总体预算。没有指定分区和键时通常会黏在某个分区凑批，不保证逐条轮换。",
      check:
        "稳定的键、分区数量与分区策略有助于把相关事件发到同一分区。分区发生变化、重试或消费端并发时，再核对顺序要求。",
      sources: [
        {
          title: "Kafka 4.1 · producers",
          url: "https://kafka.apache.org/41/configuration/producer-configs/",
        },
        {
          title: "Kafka 4.1 · api",
          url: "https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/producer/KafkaProducer.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-2b8f56bd95bc4c",
    {
      kind: "先辨认消费组协议，再回答由谁分配",
      text: "使用普通订阅消费时，订阅、分配、拉取、业务处理和提交进度是不同环节。经典协议与较新的 Consumer 协议在执行分配的位置及配置方式上有别。",
      check:
        "Kafka 4.1 使用新协议时由服务端负责分配。经典协议下再核对客户端所配的分配策略。读到的位置也不一定是已安全处理的位置。",
      sources: [
        {
          title: "Kafka 4.1 · group",
          url: "https://kafka.apache.org/41/operations/consumer-rebalance-protocol/",
        },
        {
          title: "Kafka 4.1 · consumers",
          url: "https://kafka.apache.org/41/configuration/consumer-configs/",
        },
        {
          title: "Kafka 4.1 · consumer",
          url: "https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-888a43bf7f095d",
    {
      kind: "同组共享 group.id，成员身份另外区分",
      text: "三名普通订阅消费者要分担同一主题，就要使用相同的 group.id。动态成员身份由组协议管理。若使用 group.instance.id 指定静态身份，组内的每个静态实例需有各自唯一的值。",
      check:
        "假设只订阅同一主题且分工均衡，十个分区可从 5、5 调整成 4、3、3。若新成员用了另一个组名，它会维护独立进度。",
      sources: [
        {
          title: "Kafka 4.1 · consumer",
          url: "https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html",
        },
        {
          title: "Kafka 4.1 · consumers",
          url: "https://kafka.apache.org/41/configuration/consumer-configs/",
        },
        {
          title: "Kafka 4.1 · group",
          url: "https://kafka.apache.org/41/operations/consumer-rebalance-protocol/",
        },
      ],
    },
  ],
  [
    "read-hb-java-a2efa2e4b4a267",
    {
      kind: "Pulsar 的接入节点与数据存储分工不同",
      text: "以 Pulsar 4.0 的持久主题为例，Broker 处理接入、主题归属与消息分发，持久数据通过 BookKeeper 存在 Bookie 上。不能把每个分区理解为在每台 Broker 上各有一份完整副本。",
      check:
        "分别画出客户端连接终止的位置、数据持久保存的位置和协调元数据的位置。主题分区数与副本数要分开看。",
      sources: [
        {
          title: "Pulsar 4.0 · 存储架构",
          url: "https://pulsar.apache.org/docs/4.0.x/concepts-architecture-overview/",
        },
        {
          title: "Pulsar 4.0 · 多租户",
          url: "https://pulsar.apache.org/docs/4.0.x/concepts-multi-tenancy/",
        },
      ],
    },
  ],
  [
    "read-hb-java-601db1315af099",
    {
      kind: "先区分协议自动确认和框架容器代为确认",
      text: "RabbitMQ 协议层自动确认不会等待业务处理结果。Spring AMQP 的 AUTO 是监听容器根据监听方法执行结果处理确认，和协议自动确认不是同一设置。MANUAL 则由应用显式确认。",
      check:
        "先确认实际使用的客户端、容器和模式，再判断断线时会不会重投。若已处理却未确认，还要用业务标识去重。",
      sources: [
        {
          title: "Spring AMQP · 自动与手动确认",
          url: "https://docs.spring.io/spring-amqp/reference/amqp/containerAttributes.html",
        },
        {
          title: "RabbitMQ · confirms",
          url: "https://www.rabbitmq.com/docs/confirms",
        },
      ],
    },
  ],
  [
    "read-hb-java-ca7253a92381ee",
    {
      kind: "经典队列的临时消息不会因写过磁盘而恢复",
      text: "在 RabbitMQ 4.2，经典队列即使设置为持久，按非持久方式发布的消息也会在恢复时被丢弃。非持久队列本身不会跨节点重启保留。操作系统交换空间不能提供消息恢复语义。",
      check:
        "在同一持久经典队列各发一条持久消息和临时消息。确认发布成功，重启同一数据目录后，核对实际能取回哪一条。",
      sources: [
        {
          title: "RabbitMQ 4.2 · 重启恢复与顺序",
          url: "https://www.rabbitmq.com/docs/4.2/queues",
        },
        {
          title: "RabbitMQ · confirms",
          url: "https://www.rabbitmq.com/docs/confirms",
        },
      ],
    },
  ],
  [
    "read-hb-java-cc90459f0ca0b7",
    {
      kind: "收到发布确认也可能没有任何队列接收",
      text: "发布确认回答代理对该次发布的处理情况。无法路由到队列的发布也可能收到确认。设置 mandatory 并处理返回，才有机会识别这类失败。消费确认又是另一段。",
      check:
        "在没有备用交换机的练习中，故意让路由键不匹配。核对发布返回和目标队列长度，再用正确路由重试。不能把没有返回回调当作消费者已完成的证据。",
      sources: [
        {
          title: "RabbitMQ · publishers",
          url: "https://www.rabbitmq.com/docs/publishers",
        },
        {
          title: "RabbitMQ · confirms",
          url: "https://www.rabbitmq.com/docs/confirms",
        },
      ],
    },
  ],
  [
    "read-hb-java-fdd21a8a0cce14",
    {
      kind: "队列交付顺序不自动等于业务完成顺序",
      text: "多个消费者、并行处理、优先级和重投都会影响观察顺序。若要求同一业务键严格按顺序生效，把它固定到受控的处理通道，并约束并发、失败处理和重复请求。",
      check:
        "先交付的 e1 要 100 毫秒，后交付的 e2 只要 5 毫秒。让两人并行时，e2 可能先完成。只设一个队列仍不够。",
      sources: [
        {
          title: "RabbitMQ · queues",
          url: "https://www.rabbitmq.com/docs/queues",
        },
        {
          title: "RabbitMQ · confirms",
          url: "https://www.rabbitmq.com/docs/confirms",
        },
      ],
    },
  ],
  [
    "read-hb-java-76106d75a72c08",
    {
      kind: "过期转发不是精确定时器",
      text: "TTL 到期与真正移出队列、经死信交换机重新路由可能有间隔。队列类型、消息位置、目标路由及目标可用性都会影响结果。",
      check:
        "前面放一个长期有效的消息，后面放一个短期限消息。后者即使先到期，也可能等到队首才被处理。还应记录到期、转发和业务完成各自的时间。",
      sources: [
        { title: "RabbitMQ · ttl", url: "https://www.rabbitmq.com/docs/ttl" },
        { title: "RabbitMQ · dlx", url: "https://www.rabbitmq.com/docs/dlx" },
      ],
    },
  ],
  [
    "read-hb-java-b33cf614ae216d",
    {
      kind: "从未入队和入队后转为死信不同",
      text: "发布时没有匹配绑定，属于无法路由。普通场景下可能被丢弃或按 mandatory 返回，也可能交给备用交换机。已经入队的消息被拒绝且不重排、到期、因长度限制移除，或在仲裁队列超过投递限制时，才可能触发死信。",
      check:
        "为已绑定的队列配置死信交换机和目标队列。比较一次发布到错误路由键与一次消费后拒绝且不重新入队，检查死信队列收到哪一条。",
      sources: [
        { title: "RabbitMQ · dlx", url: "https://www.rabbitmq.com/docs/dlx" },
        {
          title: "RabbitMQ · publishers",
          url: "https://www.rabbitmq.com/docs/publishers",
        },
        {
          title: "RabbitMQ · confirms",
          url: "https://www.rabbitmq.com/docs/confirms",
        },
      ],
    },
  ],
  [
    "read-hb-interview-a39998cf0a6908",
    {
      kind: "确认记录不等于业务一定完成",
      text: "Pub/Sub 不为离线订阅者保留可重播的历史。Streams 的消费组可记录尚未确认的交付。Redis 7.2 的 XACK 移除指定组的待确认项，不能证明外部业务正确完成，也不会因此删除流里的原条目。",
      check:
        "delivery.py 确认后待处理数是 0，流长度仍为 1。提前确认或处理完没确认都要有相应故障方案。",
      sources: [
        {
          title: "Redis · pubsub",
          url: "https://redis.io/docs/latest/develop/pubsub/",
        },
        {
          title: "Redis · 消费组",
          url: "https://redis.io/docs/latest/commands/xreadgroup/",
        },
        {
          title: "Redis · XACK",
          url: "https://redis.io/docs/latest/commands/xack/",
        },
      ],
    },
  ],
  [
    "read-hb-java-05c3eb9f12b87a",
    {
      kind: "过滤器的否定结论只覆盖正确写入的集合",
      text: "布隆过滤器可能把不存在的项判为可能存在。若数据库已新增记录，而添加过滤器的工作尚未成功，直接拦截过滤器里没有的记录就会拒绝真实请求。",
      check:
        "模拟先提交一条新笔记、稍后才刷新过滤器。说明怎样处理这个时间窗口，如何对账和修复，不能把缓存更新失败忽略掉。",
      sources: [
        {
          title: "Redis · 概率数据结构",
          url: "https://redis.io/docs/latest/stack/bloom/",
        },
        {
          title: "Redis · BF.EXISTS",
          url: "https://redis.io/docs/latest/commands/bf.exists/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-9681680edda3a3",
    {
      kind: "能否用数据库保存聊天记录取决于目标",
      text: "区分最近几轮上下文与要求长期可恢复、可按条件查询的完整历史。Redis 也受网络、内存、淘汰和持久化条件限制。仅凭数据属于对话，推不出关系库承受不了写入。",
      check:
        "先让缓存中最近三条记录全部失效。若此时仍需读取完整历史，就要明确可恢复来源、更新先后和删除规则，并按实际规模压测。",
      sources: [
        {
          title: "Redis · eviction",
          url: "https://redis.io/docs/latest/develop/reference/eviction/",
        },
        {
          title: "Redis · persistence",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
        {
          title: "Redis · benchmarks",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/benchmarks/",
        },
      ],
    },
  ],
  [
    "read-hb-java-728e1b8557cc8e",
    {
      kind: "命令行热点采样要先确认策略",
      text: "redis-cli --hotkeys 依赖 LFU 策略记录的访问频率。采样结果还会受时间、键变化和频率近似算法影响。一个占内存最多的键不一定请求最频繁。",
      check:
        "在实验数据中分别按请求次数与返回字节数排序。业务排查优先使用受控的匿名统计，观察查询本身的成本。",
      sources: [
        {
          title: "Redis · 命令行观察",
          url: "https://redis.io/docs/latest/develop/tools/cli/",
        },
        {
          title: "Redis · eviction",
          url: "https://redis.io/docs/latest/develop/reference/eviction/",
        },
      ],
    },
  ],
  [
    "read-hb-java-92f473239a32dd",
    {
      kind: "成员数量与内存字节数不能直接换算",
      text: "集合里只有几项也可能占用大量内存。按成员数筛选、按内存采样和统计返回字节，分别回答不同问题。MEMORY USAGE 对嵌套结构的估算还受样本数影响。",
      check:
        "两个哈希都只有一个字段，一个值十个字节，另一个值十万字节。HLEN 相同，内存和传输成本却可能相差很大。",
      sources: [
        {
          title: "Redis · memory-usage",
          url: "https://redis.io/docs/latest/commands/memory-usage/",
        },
        {
          title: "Redis · 命令行观察",
          url: "https://redis.io/docs/latest/develop/tools/cli/",
        },
      ],
    },
  ],
  [
    "read-hb-java-40b304f2b8b705",
    {
      kind: "租约失效后，旧持有者可能仍在执行",
      text: "取得带期限的键，只说明在对应条件和有效期内取得租约。暂停超过期限后，另一方可能已经取得新租约。释放时要原子核对持有值。防止过期写入还需要资源端配合。",
      check:
        "owner.py 分开验证两件事。A 不能删掉 B 的租约，较旧的写入也不能覆盖已被资源接受的更新。",
      sources: [
        {
          title: "Redis · distributed-locks",
          url: "https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/",
        },
        {
          title: "Redis · replication",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/replication/",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0792",
    {
      kind: "判定故障、选出执行者、选择副本分别判断",
      text: "达到 quorum 用于判断主节点客观下线，执行故障切换还需要符合多数等授权要求。选择副本时先排除不合格者，优先级值为 0 的不提升，其余优先考虑较小的数字。",
      check:
        "五名哨兵中两个判定异常，若门槛是二，也仍需满足选举授权。合格候选的优先级是 10 和 100 时先看 10。",
      sources: [
        {
          title: "Redis · sentinel",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/",
        },
        {
          title: "Redis 7.2.17 · 官方示例配置",
          url: "https://raw.githubusercontent.com/redis/redis/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-hb-java-2321ef673bca46",
    {
      kind: "断线重连不总能续传",
      text: "部分同步需要复制历史与所需偏移仍可匹配。超出可用积压范围时可能重做全量同步。Redis 7.2.17 官方配置文件里的 repl-diskless-sync 为 yes，不能照搬旧版默认值。",
      check:
        "检查实际运行配置，把快照传输方式、复制断点和主从延迟分开记录。偏移量差表示复制流字节差，不能直接换成命令条数。",
      sources: [
        {
          title: "Redis · replication",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/replication/",
        },
        {
          title: "Redis 7.2.17 · 官方示例配置",
          url: "https://raw.githubusercontent.com/redis/redis/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-hb-java-4564bd2486ca04",
    {
      kind: "三主三副本是常用部署建议，不能单凭六个节点保证可用",
      text: "Redis Cluster 的主节点负责槽。三主各有一个副本能提供冗余，还需考虑故障分布、主节点投票、槽覆盖和副本进度。重定向时也要区分 MOVED 与 ASK。",
      check:
        "同一槽的主节点和唯一副本同时失联，即使原来有六个实例，也无法靠其他槽的副本自动补回这份数据。",
      sources: [
        {
          title: "Redis · scaling",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/",
        },
        {
          title: "Redis · cluster-spec",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/",
        },
        {
          title: "Redis · 副本读",
          url: "https://redis.io/docs/latest/commands/readonly/",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0037",
    {
      kind: "持久化不能直接等同于不会丢数据",
      text: "Redis 能把内存状态保存到磁盘，但重启能恢复什么取决于快照时点、追加日志、同步策略与实际文件状态。副本和本机文件也可能一起包含误操作。",
      check:
        "同样连续写到 3，关闭保存、只在 1 时保存、逐次同步日志，正常重启后读到的值就可能不同。",
      sources: [
        {
          title: "Redis · persistence",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
        {
          title: "Redis · replication",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/replication/",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0138",
    {
      kind: "默认限制按字节，不按屏幕上的字数",
      text: "对照 Redis 7.2 的常见字符串命令，默认限制常写作 512 MB。还要核对服务端版本、协议参数和客户端限制。它不适合作为单次业务读写的目标大小。",
      check:
        "用 STRLEN 对照一个普通英文字母与一个用 UTF-8 表示的汉字。两者屏幕长度相近，字节数会不同。",
      sources: [
        {
          title: "Redis · strings",
          url: "https://redis.io/docs/latest/develop/data-types/strings/",
        },
        {
          title: "Redis 7.2.17 · 官方示例配置",
          url: "https://raw.githubusercontent.com/redis/redis/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0144",
    {
      kind: "单条命令串行不保障多步更新",
      text: "两个客户端都先读到计数 7，各自算出 8 再分别写回，最终只增加一次。普通命令即使依次执行，多条命令之间也可能插入别人提交的操作。",
      check:
        "计数可以直接用 INCR。依赖先前读取结果的更新再考虑带冲突检查的提交，并处理放弃提交的情况。",
      sources: [
        {
          title: "Redis · incr",
          url: "https://redis.io/docs/latest/commands/incr/",
        },
        {
          title: "Redis · transactions",
          url: "https://redis.io/docs/latest/develop/using-commands/transactions/",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0897",
    {
      kind: "连接能共享，也要考虑连接上的状态",
      text: "Lettuce 支持同步、异步等接口。普通命令可以复用连接，但阻塞命令可能拖住排在后面的工作，事务状态也跟连接相关。不能让多个无关调用随意交错使用同一条事务连接。",
      check:
        "把两个独立请求各自的 MULTI 与 EXEC 边界画在一条连接上，检查谁的命令会被排进同一组。需要连接独占时单独取得并正确归还。",
      sources: [
        {
          title: "Lettuce · 异步接口与连接共享",
          url: "https://redis.github.io/lettuce/user-guide/async-api/",
        },
        {
          title: "Redis · Lettuce 连接",
          url: "https://redis.io/docs/latest/develop/clients/lettuce/connect/",
        },
        {
          title: "Redis · transactions",
          url: "https://redis.io/docs/latest/develop/using-commands/transactions/",
        },
      ],
    },
  ],
  [
    "read-hb-java-be3f4b95b06d6b",
    {
      kind: "一条键的写入无法单独承诺跨进程互斥",
      text: "普通 SET 会覆盖已有值。即使使用不存在才写入并设置租约，也要考虑持有者暂停、租约过期和过期请求迟到。列表允许重复，若希望联系人只出现一次也要明确更新和去重规则。",
      check:
        "同一个用户 A 连续入列两次，观察 LLEN。需要去重又按最近时间重排时，可用有序集合更新同一成员的分数。",
      sources: [
        {
          title: "Redis · distributed-locks",
          url: "https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/",
        },
        {
          title: "Redis · data-types",
          url: "https://redis.io/docs/latest/develop/data-types/",
        },
        {
          title: "Redis · ZADD",
          url: "https://redis.io/docs/latest/commands/zadd/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-9bb6ed6fdbadcf",
    {
      kind: "共享队列不自动获得持久性和成功处理保证",
      text: "Python 线程、协程和进程队列的共享边界不同，multiprocessing.Queue 可在进程间传递消息。Redis 列表、发布订阅和 Streams 也有不同的保留与交付方式。",
      check:
        "先说明任务丢失、重复和跨机器协作各有什么要求。使用 Streams 还要设计确认、超时接管、裁剪和持久化。",
      sources: [
        {
          title: "Python · 进程队列",
          url: "https://docs.python.org/3/library/multiprocessing.html",
        },
        {
          title: "Redis · pubsub",
          url: "https://redis.io/docs/latest/develop/pubsub/",
        },
        {
          title: "Redis · streams",
          url: "https://redis.io/docs/latest/develop/data-types/streams/",
        },
        {
          title: "Redis · persistence",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0591",
    {
      kind: "maxmemory 不是机器剩余内存的实时数值",
      text: "在常见 64 位 Redis 7.2 实例上，maxmemory 设为 0 表示不通过这个配置限制数据集。进程仍受系统可用内存、容器限额和其他开销影响。LRU 和 LFU 是近似选择。",
      check:
        "分别核对 maxmemory 与 maxmemory-policy。容量实验会在相同上限下改变候选范围，观察淘汰和拒绝是否发生。",
      sources: [
        {
          title: "Redis · eviction",
          url: "https://redis.io/docs/latest/develop/reference/eviction/",
        },
        {
          title: "Redis 7.2.17 · 官方示例配置",
          url: "https://raw.githubusercontent.com/redis/redis/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0882",
    {
      kind: "大库不能把一次 KEYS 当作常规操作",
      text: "即便最后只匹配少数键，KEYS 仍需一次检查整个键空间。共享实例要先看能否利用已有业务索引或离线副本。确需遍历时评估负载、分批并限制速率。",
      check:
        "在临时小库用 SCAN 验证从游标 0 开始，直到返回 0 的整个过程。分片环境还要核对覆盖范围。",
      sources: [
        {
          title: "Redis · keys",
          url: "https://redis.io/docs/latest/commands/keys/",
        },
        {
          title: "Redis · scan",
          url: "https://redis.io/docs/latest/commands/scan/",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0889",
    {
      kind: "SCAN 分批工作，每次仍花时间",
      text: "COUNT 是工作量提示。单轮可以没有匹配项，返回的游标仍非零。遍历还可能重复返回同一键，期间有增删时无法当成一致性快照。",
      check:
        "记录每页游标并处理重复。不能从总耗时推断每轮都没有对其他请求造成延迟。",
      sources: [
        {
          title: "Redis · scan",
          url: "https://redis.io/docs/latest/commands/scan/",
        },
        {
          title: "Redis · keys",
          url: "https://redis.io/docs/latest/commands/keys/",
        },
      ],
    },
  ],
  [
    "read-hb-java-f9df485173aef1",
    {
      kind: "并发数、每秒请求量和容量分别测量",
      text: "同时在途的请求数与每秒成功完成数是不同指标。单实例能存多少个键取决于键值大小、内部编码、内存与负载等条件。处理器也可能先于网络或内存成为瓶颈。",
      check:
        "固定读写比、并发、流水线、数据量与持久化选项，报告吞吐和尾延迟。涉及字符串长度时再单独查对应类型与协议限制。",
      sources: [
        {
          title: "Redis · benchmarks",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/benchmarks/",
        },
        {
          title: "Redis · memory-usage",
          url: "https://redis.io/docs/latest/commands/memory-usage/",
        },
        {
          title: "Redis · strings",
          url: "https://redis.io/docs/latest/develop/data-types/strings/",
        },
      ],
    },
  ],
  [
    "read-hb-java-86599c0f581e42",
    {
      kind: "启用网络线程不会消除业务竞争",
      text: "Redis 7.2 的网络读写、普通命令执行和后台任务要分别描述。即便普通命令在主线程顺序执行，两个客户端仍可交错提交多个读改写步骤。",
      check:
        "对比两个客户端各做一次 GET、计算、SET 与两次 INCR。先数了几条命令，再讨论一项业务是否不可分割。",
      sources: [
        {
          title: "Redis 7.2.17 · 官方示例配置",
          url: "https://raw.githubusercontent.com/redis/redis/7.2.17/redis.conf",
        },
        {
          title: "Redis · incr",
          url: "https://redis.io/docs/latest/commands/incr/",
        },
        {
          title: "Redis · transactions",
          url: "https://redis.io/docs/latest/develop/using-commands/transactions/",
        },
      ],
    },
  ],
  [
    "read-hb-java-14e40fc844b550",
    {
      kind: "到期、释放内存与内存压力是三个时点",
      text: "访问时检查与主动清理共同处理过期键。某一刻还没清掉全部过期键，不代表实例一定会耗尽内存，是否触发淘汰还取决于实际占用、上限与策略。",
      check:
        "分别核对有效期和 expired_keys、evicted_keys 的变化。一个键消失也可能是显式删除或被覆盖。",
      sources: [
        {
          title: "Redis · expire",
          url: "https://redis.io/docs/latest/commands/expire/",
        },
        {
          title: "Redis · eviction",
          url: "https://redis.io/docs/latest/develop/reference/eviction/",
        },
      ],
    },
  ],
  [
    "read-hb-java-b1f8b502c41486",
    {
      kind: "配置名与拒绝范围",
      text: "配置项写作 maxmemory-policy。Redis 7.2 中 noeviction 在内存不足时会拒绝一部分可能增加内存占用的命令，不能概括成所有写命令都被拒。",
      check:
        "capacity.py 中出现写入拒绝后，读取原值长度和删除它仍能成功。volatile 系列还需要存在带到期时间的候选键。",
      sources: [
        {
          title: "Redis · eviction",
          url: "https://redis.io/docs/latest/develop/reference/eviction/",
        },
        {
          title: "Redis 7.2.17 · 官方示例配置",
          url: "https://raw.githubusercontent.com/redis/redis/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-hb-java-2e7451a2265693",
    {
      kind: "持久化不决定超过内存上限时选谁淘汰",
      text: "先看 maxmemory、实际占用以及淘汰策略。持续写新键可能造成旧键被移除，也可能因没有合格候选而写入失败。开启 AOF 并不会把普通数据集自动扩展到磁盘。",
      check:
        "用同一批没有过期时间的键比较 volatile-lru 和 allkeys-lru。再给每个键设有效期，观察 volatile-lru 的结果怎么改变。",
      sources: [
        {
          title: "Redis · eviction",
          url: "https://redis.io/docs/latest/develop/reference/eviction/",
        },
        {
          title: "Redis · persistence",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0235",
    {
      kind: "区分追加、同步和后台重写",
      text: "AOF 追加记录修改，何时同步到持久介质取决于策略。重写为当前状态生成更紧凑的表示。Redis 7.0 起要按清单理解基础文件与增量文件，不能假定只有一个始终增长的文本文件。",
      check:
        "恢复前保留成套文件，在隔离环境检查启动日志和实际键值。重写成功不能替代独立备份或恢复演练。",
      sources: [
        {
          title: "Redis · persistence",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
      ],
    },
  ],
  [
    "read-hb-java-3becbd45bceedd",
    {
      kind: "关闭 AOF 前先明确损失预算",
      text: "异步副本可能落后，误删除也会被传播。可重建缓存能否关闭持久化，取决于重建耗时、回源能力和缺失时的业务行为。单靠集群无法承诺所有已确认数据都能恢复。",
      check:
        "分别演算旧快照、较新的日志与落后副本能提供哪些键。至少保留一份经过恢复验证且符合业务目标的数据来源。",
      sources: [
        {
          title: "Redis · persistence",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
        {
          title: "Redis · replication",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/replication/",
        },
        {
          title: "Redis · wait",
          url: "https://redis.io/docs/latest/commands/wait/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-02d86a67b07097",
    {
      kind: "混合格式需要启用 AOF 才有意义",
      text: "aof-use-rdb-preamble 影响 AOF 重写生成的基础内容，不负责开启追加日志。everysec 描述同步策略，常见的一秒风险估算不能替代对磁盘阻塞、故障类型和恢复结果的核对。",
      check:
        "在练习环境先看 appendonly、appendfsync 与重写状态。独立 RDB 快照和 AOF 的基础文件用途不同。",
      sources: [
        {
          title: "Redis · persistence",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
        {
          title: "Redis 7.2.17 · 官方示例配置",
          url: "https://raw.githubusercontent.com/redis/redis/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-hb-java-4e5399753d717c",
    {
      kind: "单例以容器和定义为边界",
      text: "默认 singleton 表示同一个容器对同一个 Bean 定义复用一份实例。不同定义、不同容器可以各有一份。prototype 每次重新请求时通常新建，直接注入到单例字段时却只在组装时请求了一次。",
      check:
        "普通现代 Web 容器还要区分 request、session、application 和 websocket 等作用域。旧 Portlet 术语不要当成通用内置选项。",
      sources: [
        {
          title: "Spring Framework · Bean 作用域",
          url: "https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-92627f0d6fa743",
    {
      kind: "区分普通单例、构造注入和原型对象",
      text: "构造注入要在创建实例时先解析需要的依赖。属性填充、初始化前处理、初始化方法、初始化后处理是常见单例路径。容器关闭时的销毁回调也取决于对象由谁管理。",
      check:
        "改变实验中普通 Bean 的作用域为 prototype 时，不要再期待容器像对单例一样负责完整销毁过程。",
      sources: [
        {
          title: "Spring Framework · Bean 作用域",
          url: "https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html",
        },
        {
          title: "Spring Framework · 循环依赖",
          url: "https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html",
        },
        {
          title: "Spring Framework · 生命周期",
          url: "https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-968d34e0ff07be",
    {
      kind: "提前引用解决不了每一种环",
      text: "普通 Spring 单例在容器允许、实例已经构造、依赖通过后续属性填充等条件下，才可能借助早期引用完成依赖。这个引用也可能是包装后的对象。两个构造器彼此要求对方先构造时没有这样的起点。",
      check:
        "Boot 3.5 默认不允许循环引用。运行 Wiring.java，依次比较禁止提前引用、允许提前引用、构造器互相依赖。优先调整职责或抽出协调者。",
      sources: [
        {
          title: "Spring Boot 3.5 配置属性",
          url: "https://docs.spring.io/spring-boot/3.5/appendix/application-properties/index.html",
        },
        {
          title: "Spring Framework · 循环依赖",
          url: "https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html",
        },
        {
          title: "Spring Framework · getEarlyBeanReference",
          url: "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/beans/factory/config/SmartInstantiationAwareBeanPostProcessor.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-5f269b41104e39",
    {
      kind: "示例里还缺少真正的条件判断",
      text: "只声明两个 @Bean 方法并不会在缺少某个 Bean 时才注册另一个。普通 Spring 的 @Conditional 需要声明条件实现并计算匹配结果。按片段原样独立编译还需补齐实际调用的双参数构造器。",
      check:
        "在 Boot 自动配置中，可对默认提供者使用 @ConditionalOnMissingBean。分别验证已提供、没提供和目标类不存在，核对容器中对象的数量与来源。",
      sources: [
        {
          title: "Spring Framework · Conditional",
          url: "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/context/annotation/Conditional.html",
        },
        {
          title: "Spring Boot 3.5 自动配置",
          url: "https://docs.spring.io/spring-boot/3.5/reference/features/developing-auto-configuration.html",
        },
        {
          title: "Java 21 语言规范 · 第 8 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-4843c46774f4e1",
    {
      kind: "移除的是旧的自动配置登记方式",
      text: "Spring Boot 3 不再通过 spring.factories 中的 EnableAutoConfiguration 键发现自动配置。其他仍受支持的键没有因为这个变更全部失效。",
      check:
        "检查打包产物里的 META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports，每行是一个自动配置类的全限定名。移除这行后重跑默认生效的测试。",
      sources: [
        {
          title: "Spring Boot 3 迁移说明",
          url: "https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.0-Migration-Guide",
        },
        {
          title: "Spring Boot 3.5 自动配置",
          url: "https://docs.spring.io/spring-boot/3.5/reference/features/developing-auto-configuration.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-d531cb16904f65",
    {
      kind: "死锁回滚和锁等待超时要分开",
      text: "InnoDB 开启检测时会尝试选择较小的事务回滚，文档按插入、更新或删除的行数解释大小。等待超时默认回滚等锁的语句，与检测到死锁时撤销整笔事务不同。",
      check:
        "先记录错误类型与事务状态，再决定从哪里重试。设置等待时间只能限制部分等待，不能消除循环等待。",
      sources: [
        {
          title: "MySQL 8.4 · 死锁检测",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlock-detection.html",
        },
        {
          title: "MySQL 8.4 · 错误与回滚",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-error-handling.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-5bf7ab7a5e3e7b",
    {
      kind: "普通开始事务不等于已经建立一致性读快照",
      text: "InnoDB 可重复读下，普通事务通常在第一次一致性读时取得快照。显式 WITH CONSISTENT SNAPSHOT 可在开始时建立。读已提交下每次一致性读使用新快照。旧版本会被清理，无法保证回到任意历史时间。",
      check:
        "下载 notes-db，对照 snapshots.md 的两个窗口，在 A 开始事务后、第一次普通查询前让 B 提交。三轮的第一次读数分别是 20、10、20。",
      sources: [
        {
          title: "MySQL 8.4 · 一致性读",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html",
        },
        {
          title: "MySQL 8.4 · 开始和提交事务",
          url: "https://dev.mysql.com/doc/refman/8.4/en/commit.html",
        },
        {
          title: "MySQL 8.4 · 多版本",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-14769cf6725d42",
    {
      kind: "先核对更新的目标行，再比计划",
      text: "多表 UPDATE 中，同一目标行即便匹配多个连接结果也只更新一次。若要用另一表的值赋值，先确保每个目标能确定唯一的值。不能仅凭 JOIN 或子查询的写法判断快慢。",
      check:
        "先用 SELECT 检查目标主键和匹配次数，再在专用事务中验证受影响行与最终结果，最后回滚。比较执行计划时要保持业务含义一致。",
      sources: [
        {
          title: "MySQL 8.4 · 更新语法",
          url: "https://dev.mysql.com/doc/refman/8.4/en/update.html",
        },
        {
          title: "MySQL 8.4 · 子查询优化",
          url: "https://dev.mysql.com/doc/refman/8.4/en/subquery-optimization.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-7d4a2bb27e2281",
    {
      kind: "二级索引不一定要回表",
      text: "InnoDB 二级索引条目包含相应的主键列。若查询所需列都在该索引中，可以形成覆盖查询。还需考虑可见性判断等因素，不能只凭索引类别判断耗时。",
      check:
        "在基础课 innodb.sql 里先按用户取编号，再按用户取正文。比较相同筛选条件下的实际索引与 Extra。",
      sources: [
        {
          title: "MySQL 8.4 · 聚簇索引与二级索引",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html",
        },
        {
          title: "MySQL 8.4 · 多版本",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html",
        },
        {
          title: "MySQL 8.4 · 扩展索引",
          url: "https://dev.mysql.com/doc/refman/8.4/en/index-extensions.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-38bd76c8d44624",
    {
      kind: "三层树不等于三次物理读盘",
      text: "按页大小与条目尺寸可估算每层能放多少分支。但实际页还包含管理信息、空闲空间等，记录宽度也会变化。访问路径上的页可能已经在缓冲池。",
      check:
        "假设根和中间层都命中缓存，一次沿三层下降只差叶页尚未命中。按层数计算的访问次数不能直接当作物理读盘数。",
      sources: [
        {
          title: "MySQL 8.4 · 缓冲池",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-buffer-pool.html",
        },
        {
          title: "MySQL 8.4 · 索引页",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-physical-structure.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-23556390d9d7c2",
    {
      kind: "区分不能缩小搜索范围和完全没有读索引",
      text: "缺少前导等值条件、前导通配符或列上的表达式，可能妨碍普通 B 树直接定位。优化器仍可能选择覆盖索引扫描、跳跃扫描等方式。范围列之后的条件也可能用于下推过滤。",
      check:
        "先观察是按范围找、扫描索引还是扫描表，再查哪些列用于访问、哪些只用于过滤。重复值多也不代表每一个具体取值都命中大量记录。",
      sources: [
        {
          title: "MySQL 8.4 · 范围与跳跃扫描",
          url: "https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html",
        },
        {
          title: "MySQL 8.4 · 索引条件下推",
          url: "https://dev.mysql.com/doc/refman/8.4/en/index-condition-pushdown-optimization.html",
        },
        {
          title: "MySQL 8.4 · 执行计划",
          url: "https://dev.mysql.com/doc/refman/8.4/en/explain-output.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-b563062337a11a",
    {
      kind: "缺失值要按业务语义设计",
      text: "未填写与填写了零分是两种数据。把 NULL 一律换成零或空串会改变聚合和判断的含义，MySQL 也可以利用索引处理合适的 IS NULL 查询。",
      check:
        "给三条记录填 0、10 和 NULL。AVG 会忽略 NULL，得 5。换成 0 后平均数变成 10 除以 3。确定缺失值含义后再调索引。",
      sources: [
        {
          title: "MySQL 8.4 · 空值条件",
          url: "https://dev.mysql.com/doc/refman/8.4/en/is-null-optimization.html",
        },
        {
          title: "MySQL 8.4 · 聚合函数",
          url: "https://dev.mysql.com/doc/refman/8.4/en/aggregate-functions.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-29a5740cac76b6",
    {
      kind: "有序索引、物理位置和可见性要分别看",
      text: "InnoDB 按聚簇键组织行，但相邻键不能保证磁盘位置连续。二级索引有机会覆盖查询。自适应哈希是否启用还取决于版本和参数。PostgreSQL 的仅索引扫描还涉及可见性信息。",
      check:
        "在本课 MySQL 8.4.13 练习实例中，@@innodb_adaptive_hash_index 为 0。再看 PostgreSQL 练习中同一组结果是否需要读堆表。",
      sources: [
        {
          title: "MySQL 8.4 · 聚簇索引与二级索引",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html",
        },
        {
          title: "MySQL 8.4 · 自适应哈希",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-adaptive-hash.html",
        },
        {
          title: "PostgreSQL 16 · 仅索引扫描",
          url: "https://www.postgresql.org/docs/16/indexes-index-only-scans.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-c5e54c779a1113",
    {
      kind: "修改全局阈值后要确认当前会话",
      text: "在 MySQL 8.4 中，已有连接的 long_query_time 可能仍保留旧值。只看全局数字还无法确认这一条查询有没有达到当前会话阈值。还要检查日志开关、目的地和最小检查行数。",
      check:
        "在练习库查询 SELECT @@global.long_query_time, @@session.long_query_time。一次全新实例试验中，修改全局值为 1 后，原连接仍显示 10。",
      sources: [
        {
          title: "MySQL 8.4 · 系统变量",
          url: "https://dev.mysql.com/doc/refman/8.4/en/using-system-variables.html",
        },
        {
          title: "MySQL 8.4 · 慢查询日志",
          url: "https://dev.mysql.com/doc/refman/8.4/en/slow-query-log.html",
        },
        {
          title: "MySQL 8.4 · 服务器变量",
          url: "https://dev.mysql.com/doc/refman/8.4/en/server-system-variables.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-795737b4d33797",
    {
      kind: "Using index condition 和 Using index 不同",
      text: "Using index condition 表示条件下推，先在索引条目上筛选，匹配后仍可能要取整行。Using index 常提示覆盖。Using where 本身不代表全表扫描。Using filesort 表示需要额外排序，也可能在内存里完成。",
      check:
        "先看 type、key 和估计检查行数，再结合查询所需列和 Extra。练习中按同一条件分别取 id 与 score，观察后者为何仍要读记录。",
      sources: [
        {
          title: "MySQL 8.4 · 执行计划",
          url: "https://dev.mysql.com/doc/refman/8.4/en/explain-output.html",
        },
        {
          title: "MySQL 8.4 · 索引条件下推",
          url: "https://dev.mysql.com/doc/refman/8.4/en/index-condition-pushdown-optimization.html",
        },
        {
          title: "MySQL 8.4 · 排序",
          url: "https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-ecb8e943f4ffda",
    {
      kind: "看到 ALL 先查代价与返回比例",
      text: "ALL 指全表扫描。在小表或要读取大部分行时，扫描可能比逐条按索引取行便宜。估计行数也可能偏离实际。优化要先确认请求真正慢在哪一步。",
      check:
        "分别试查极少数记录和读取绝大部分记录。保持每组结果不变再比较实际耗时、读取量和索引维护成本。",
      sources: [
        {
          title: "MySQL 8.4 · 扫描",
          url: "https://dev.mysql.com/doc/refman/8.4/en/table-scan-avoidance.html",
        },
        {
          title: "MySQL 8.4 · 执行计划",
          url: "https://dev.mysql.com/doc/refman/8.4/en/explain-output.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-7ebecea30e5aa2",
    {
      kind: "区分同一实例下的库和独立数据库服务",
      text: "同一 MySQL 实例上，有访问权限时可用库名和表名限定对象并连接查询。数据拆到不同实例，原连接未必能直接看到所有表，才需要重新设计路由或聚合。",
      check:
        "先画出业务要查的键和目标实例。常用关联能否留在同一片、迁移时如何核对变更，比单纯选择某个中间件更重要。",
      sources: [
        {
          title: "MySQL 8.4 · 跨库名称",
          url: "https://dev.mysql.com/doc/refman/8.4/en/identifier-qualifiers.html",
        },
        {
          title: "MySQL 8.4 · 复制",
          url: "https://dev.mysql.com/doc/refman/8.4/en/replication.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-ad86f1c580e596",
    {
      kind: "把常见流程画成有分支的图",
      text: "缓存命中后不一定重新发起 DNS 查询，浏览器与操作系统的解析路径也可能不同。已有连接可能复用，新建 HTTP/3 连接使用 QUIC，不能把每次访问都写成新建和关闭 TCP。",
      check:
        "先指定无缓存、无现成连接、使用 HTTPS 和 HTTP/1.1，按这个前提走一遍。再分别改成复用连接和 HTTP/3，标出哪些步骤改变。",
      sources: [
        {
          title: "RFC 1034 · DNS",
          url: "https://www.rfc-editor.org/rfc/rfc1034",
        },
        {
          title: "RFC 9112 · HTTP/1.1",
          url: "https://www.rfc-editor.org/rfc/rfc9112",
        },
        {
          title: "RFC 9114 · HTTP/3",
          url: "https://www.rfc-editor.org/rfc/rfc9114",
        },
      ],
    },
  ],
  [
    "read-hb-interview-f7e8108b0e2d18",
    {
      kind: "按方法语义判断，长度和缓存另外核对",
      text: "GET 请求获取表示，POST 请求目标资源处理提交内容。POST 也可带查询串。URL 和请求体的实际限制与客户端、网关、服务实现有关。POST 响应在满足规范条件时也可能被缓存。",
      check:
        "用同一个资源做两次 DELETE。响应可以先成功再显示不存在，预期的最终状态仍相同。安全方法中的安全指约定的操作语义，与是否加密无关。",
      sources: [
        {
          title: "RFC 9110 · HTTP 语义",
          url: "https://www.rfc-editor.org/rfc/rfc9110",
        },
        {
          title: "MDN · Fetch 与请求体",
          url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch",
        },
      ],
    },
  ],
  [
    "read-hb-interview-dd548a858b18ed",
    {
      kind: "别按数据包个数、字段位置或绝对可缓存性来区分",
      text: "HTTP 没有规定一次 GET 或 POST 恰好用几个 TCP 段。HTTP/3 使用 QUIC。浏览器 Fetch 不允许给 GET 添加请求体，POST 仍能使用 URL 查询参数。",
      check:
        "POST 响应符合明确新鲜度、相应 Content-Location 等条件时可以缓存，常见实现支持有限。传输是否保密要检查实际连接。",
      sources: [
        {
          title: "RFC 9110 · HTTP 语义",
          url: "https://www.rfc-editor.org/rfc/rfc9110",
        },
        {
          title: "RFC 9114 · HTTP/3",
          url: "https://www.rfc-editor.org/rfc/rfc9114",
        },
        {
          title: "MDN · Fetch 与请求体",
          url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch",
        },
      ],
    },
  ],
  [
    "read-hb-interview-b222cd2deea265",
    {
      kind: "请求携带的凭据要满足发送条件和接受条件",
      text: "浏览器按域、路径、Secure、SameSite 等规则决定是否带上 Cookie。Cookie 是传递状态的一种机制，JWT 是一种令牌格式，两者不互斥。只有签名的 JWT 也不保证内容保密。",
      check:
        "收到凭据后服务端仍要检查适用范围、有效期和权限。登录态是否有效不能只看浏览器里是否存了一条记录。",
      sources: [
        {
          title: "MDN · Cookie",
          url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies",
        },
        {
          title: "RFC 7519 · JWT",
          url: "https://www.rfc-editor.org/rfc/rfc7519",
        },
        {
          title: "RFC 9700 · OAuth 2.0 安全实践",
          url: "https://www.rfc-editor.org/rfc/rfc9700",
        },
      ],
    },
  ],
  [
    "read-hb-interview-3556888a846c71",
    {
      kind: "先标明观察的位置",
      text: "接口可见的帧受网络拓扑、设备转发和采集条件限制。改变本机接收方式不能让交换机自动转发所有无关通信。普通链路观察和应用端查看自己处理的请求提供的是不同证据。",
      check:
        "只用本地示例比较。浏览器能展示自身处理的 HTTPS 响应，并不意味着传输链路上的旁观者也能读到正文。",
      sources: [
        {
          title: "Wireshark · 交换网络的可见范围",
          url: "https://wiki.wireshark.org/CaptureSetup/Ethernet",
        },
        {
          title: "RFC 8446 · TLS 1.3",
          url: "https://www.rfc-editor.org/rfc/rfc8446",
        },
      ],
    },
  ],
  [
    "read-hb-interview-820e91117d90e1",
    {
      kind: "区分可验证的授权码流程与平台内部实现",
      text: "扫码确认、授权回调、网站建立自己的会话是不同步骤。具体的二维码生成、页面刷新方式和有效期随接入方式和平台约定而变。不能凭流程图断言某一固定轮询技术或统一五分钟期限。",
      check:
        "用模拟编号追踪发起的这次授权。回调要核对它与原请求的绑定，授权码短时、一次性。网站验证结果后才为对应浏览器建立本地会话。",
      sources: [
        {
          title: "RFC 6749 · 授权码",
          url: "https://www.rfc-editor.org/rfc/rfc6749",
        },
        {
          title: "RFC 9700 · OAuth 2.0 安全实践",
          url: "https://www.rfc-editor.org/rfc/rfc9700",
        },
      ],
    },
  ],
  [
    "read-hb-interview-49723d298ce35c",
    {
      kind: "HTTP 也能复用连接和交错传输",
      text: "请求和响应描述 HTTP 的语义。HTTP/1.1 可以持久连接，HTTP/2 可以并发处理多条流。WebSocket 的特点是连接建立后双方可独立发送消息帧。",
      check:
        "101 升级对应传统 HTTP/1.1 握手。HTTP/2 上另有扩展 CONNECT 方案。单凭一条连接开了很久，分辨不出是 SSE 还是 WebSocket。",
      sources: [
        {
          title: "RFC 9112 · HTTP/1.1",
          url: "https://www.rfc-editor.org/rfc/rfc9112",
        },
        {
          title: "RFC 9113 · HTTP/2",
          url: "https://www.rfc-editor.org/rfc/rfc9113",
        },
        {
          title: "RFC 6455 · WebSocket",
          url: "https://www.rfc-editor.org/rfc/rfc6455",
        },
        {
          title: "RFC 8441 · HTTP/2 WebSocket",
          url: "https://www.rfc-editor.org/rfc/rfc8441",
        },
      ],
    },
  ],
  [
    "read-hb-interview-50ebb9dd3cc8c0",
    {
      kind: "SSE 的事件流是单向的，应用仍可另发请求",
      text: "原生 EventSource 沿响应接收文本事件。浏览器可以同时用另一条请求提交操作。频繁双向消息通常适合 WebSocket，但实际选择还取决于接入环境、消息格式、失败恢复和维护成本。",
      check:
        "若服务端每秒发一次比分，而用户只在开场时订阅一次，先说明为什么单向推送已经足够。",
      sources: [
        {
          title: "HTML · 服务端事件",
          url: "https://html.spec.whatwg.org/multipage/server-sent-events.html",
        },
        {
          title: "MDN · 使用服务端事件",
          url: "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events",
        },
        {
          title: "RFC 6455 · WebSocket",
          url: "https://www.rfc-editor.org/rfc/rfc6455",
        },
      ],
    },
  ],
  [
    "read-hb-llm-bcc80cd460e376",
    {
      kind: "类型注解不会自动检查每份外部输入",
      text: "裸 Python 调用不会因为写了类型注解就自动拒绝不符合类型的实参。Optional 表示允许传入 None。调用时能否省略取决于参数形式和默认值。",
      check:
        "比较带注解但无默认值的 limit 与默认值为 None 的版本。再用同一份字符串输入比较静态检查与运行时显式校验。",
      sources: [
        {
          title: "Python 3.14 · 类型注解",
          url: "https://docs.python.org/3.14/library/typing.html",
        },
      ],
    },
  ],
  [
    "read-hb-llm-7cda26c23d7806",
    {
      kind: "静态检查之外还要设计错误出口",
      text: "把请求边界、内部计算和外部服务分开。先检查字段类型与范围，再调用业务函数。只捕获能处理的异常，超时、取消和代码缺陷需要不同的处理。",
      check:
        "用数字、数字字符串、越界值和超时分别验证。不要把所有失败都伪装成空列表或成功响应。",
      sources: [
        {
          title: "Python 3.14 · 类型注解",
          url: "https://docs.python.org/3.14/library/typing.html",
        },
        {
          title: "Python 3.14 · 任务与取消",
          url: "https://docs.python.org/3.14/library/asyncio-task.html",
        },
        {
          title: "Pydantic · 严格模式",
          url: "https://docs.pydantic.dev/latest/concepts/strict_mode/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-3bd0dd44dc7411",
    {
      kind: "上下文管理器也有进入失败的情况",
      text: "当 __enter__ 正常返回后，with 才保证调用对应的 __exit__。清理是否成功取决于管理器自身。如果进入时已申请部分资源又抛错，进入逻辑应负责处理半成品。",
      check:
        "分别在进入、块内和退出时制造一次异常，记录调用顺序。退出方法对传来的异常返回真值时，该异常会被抑制。",
      sources: [
        {
          title: "Python 3.14 · with 语句",
          url: "https://docs.python.org/3.14/reference/compound_stmts.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-04e46a56721920",
    {
      kind: "区分函数包装、依赖声明和参数校验",
      text: "装饰器可以接收函数并返回包装后的对象。FastAPI 的 Depends 描述如何取得一个依赖值，参数注解可以提供类型等信息。它们不会单凭语法自动变成函数装饰器。",
      check:
        "对照路由上的 @app.get 与参数中的 Depends。核对版本，Pydantic 2 对应的字段验证器通常使用 @field_validator，旧 @validator 已弃用。",
      sources: [
        {
          title: "Python 3.14 · 函数包装",
          url: "https://docs.python.org/3.14/library/functools.html",
        },
        {
          title: "FastAPI · 依赖声明",
          url: "https://fastapi.tiangolo.com/tutorial/dependencies/",
        },
        {
          title: "Pydantic · 迁移指南",
          url: "https://docs.pydantic.dev/latest/migration/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-57ce18f8b51553",
    {
      kind: "实现协议时写双下划线的方法名",
      text: "对通常的迭代器类型，__iter__ 返回自身，__next__ 交付下一项，耗尽时抛出 StopIteration。iter 和 next 是调用这些机制的内置函数。",
      check:
        "只在类里定义名为 next 的普通方法，并不会使内置 next 自动找到它。对生成器对象则可以直接调用 next。",
      sources: [
        {
          title: "Python 3.14 · 迭代器协议",
          url: "https://docs.python.org/3.14/library/stdtypes.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-52a46e55c1b74b",
    {
      kind: "先写明 CPython 构建和计算位置",
      text: "启用 GIL 的同一解释器通常一次只让一个线程执行 Python 字节码。某些计算在释放 GIL 的原生扩展中完成。CPython 从 3.13 开始还提供可选的自由线程构建。",
      check:
        "不能据此断言所有数值计算都无法用线程并行，也不能用 GIL 替代对业务数据的并发保护。先检查实际构建和扩展支持。",
      sources: [
        {
          title: "Python 3.14 · 自由线程构建",
          url: "https://docs.python.org/3.14/howto/free-threading-python.html",
        },
        {
          title: "Python 3.14 · 线程与 GIL",
          url: "https://docs.python.org/3.14/library/threading.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-e8924696240884",
    {
      kind: "等待协程和把阻塞函数交给线程是两个方向",
      text: "普通同步脚本可在入口使用 asyncio.run 执行协程。同一线程已有运行中的事件循环时，在异步代码中使用 await。to_thread 则用于从异步代码调用同步阻塞函数。",
      check:
        "普通 await 如果立即取得结果，未必让出执行机会。把同步耗时调用直接写入 async def 也不会自动把它转交给工作线程。",
      sources: [
        {
          title: "Python 3.14 · 事件循环入口",
          url: "https://docs.python.org/3.14/library/asyncio-runner.html",
        },
        {
          title: "Python 3.14 · 任务与取消",
          url: "https://docs.python.org/3.14/library/asyncio-task.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-e025f71e0ed3ab",
    {
      kind: "协程和进程不是相互排斥的运行方式",
      text: "一个进程可以包含多个线程，每条线程可以有自己的事件循环。通常一个 asyncio 事件循环在一条线程上协作调度任务。进程可以通过管道等方式交付结果。",
      check:
        "用 subprocess.run 启动子程序时，调用方会等待它退出。若要在事件循环内非阻塞地管理它，另看 asyncio 的子进程接口。",
      sources: [
        {
          title: "Python 3.14 · 子进程",
          url: "https://docs.python.org/3.14/library/subprocess.html",
        },
        {
          title: "Python 3.14 · 事件循环",
          url: "https://docs.python.org/3.14/library/asyncio-eventloop.html",
        },
        {
          title: "asyncio · 子进程",
          url: "https://docs.python.org/3.14/library/asyncio-subprocess.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-c0563117f0a542",
    {
      kind: "先完成可能先失败，降级结果也要真正写回",
      text: "Python 3.11 起不能直接把协程对象传给 asyncio.wait。先创建 Task，逐个辨认已完成项。FIRST_COMPLETED 不保证成功。遍历列表时只重新绑定循环变量也不会替换原列表中的异常。",
      check:
        "运行基础课中的 race.py。第一个任务报错时仍可继续接收第二个成功结果。取得结果、超时或异常退出都要安排剩余任务的清理。需要替换列表元素时用下标或生成新列表。",
      sources: [
        {
          title: "Python 3.14 · 任务与取消",
          url: "https://docs.python.org/3.14/library/asyncio-task.html",
        },
        {
          title: "Python · 赋值语句",
          url: "https://docs.python.org/3.14/reference/simple_stmts.html#assignment-statements",
        },
      ],
    },
  ],
  [
    "read-j-basics-0936",
    {
      kind: "Thread.State 在 Java 21 定义六种状态",
      text: "NEW 尚未启动，RUNNABLE 包含正在执行和部分等待运行资源的情形。竞争监视器且未取得时才可能看到 BLOCKED。无限期等待、限时等待和终止分别对应 WAITING、TIMED_WAITING、TERMINATED。",
      check:
        "若锁一开始就空闲，进入同步块不必先经历 BLOCKED。不要把某一时刻的线程状态当作处理器占用率。",
      sources: [
        {
          title: "Java 21 · State",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.State.html",
        },
        {
          title: "Java 21 · Thread",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0906",
    {
      kind: "互斥与通知分别做什么",
      text: "synchronized 保护临界区，持有相应监视器时才能调用 wait、notify 和 notifyAll。wait 暂时释放目标监视器。notifyAll 使同一等待集合的线程有机会重新竞争它。",
      check:
        "核对方法拼写是 notifyAll()。线程还要拿回监视器并重查条件才能继续。显式 Lock 也可实现互斥，等待与通知可配合 Condition。",
      sources: [
        {
          title: "Java 21 · Object",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
        },
        {
          title: "Java 21 · Lock",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Lock.html",
        },
        {
          title: "Java 21 · Condition",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Condition.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0900",
    {
      kind: "先确定在讨论调用返回还是共享访问",
      text: "同步调用通常等待操作完成。异步提交允许稍后收取结果。共享内存中的并发冲突则要考虑原子性与可见性，与调用者是否立刻等结果是两项判断。",
      check:
        "异步启动两个任务去改同一余额，仍要保护更新。读取安全发布后不再变化的数据，也不需要每次都给整段代码加锁。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 17 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html",
        },
        {
          title: "Java 21 · Future",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-2818da5181d4e1",
    {
      kind: "复用资源不要求事先把池建满",
      text: "以 ThreadPoolExecutor 为例，默认在新任务到来时按需创建核心线程，也可以显式预启动。池还要决定用完后如何归还和清理，容量耗尽时如何处理。",
      check:
        "创建一个普通固定池，先记录实际线程数，再提交任务。不要把配置的核心数直接当成此刻已创建的人数。",
      sources: [
        {
          title: "Java 21 · ThreadPoolExecutor",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-09b56d76023ccd",
    {
      kind: "队列放不下还要检查最大线程数",
      text: "按默认建线程策略，池仍在运行、队列已满时，若未达到最大线程数，仍可能新增线程处理提交。达到容量上限或已关闭时才要进一步看拒绝策略。",
      check:
        "CallerRunsPolicy 只在执行器未关闭时让调用者运行任务。关闭后它会丢弃该任务。需要明确失败反馈时要选合适的策略。",
      sources: [
        {
          title: "Java 21 · ThreadPoolExecutor",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html",
        },
        {
          title: "Java 21 · CallerRunsPolicy",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.CallerRunsPolicy.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-c9d2a9032bdedb",
    {
      kind: "没有 Async 后缀不能推出固定线程",
      text: "非异步后续操作可以由完成上一阶段的线程或其他参与完成的调用者执行。普通 CompletableFuture 未指定执行器的异步操作通常用公共池，公共池并行度不足 2 时有后备策略。",
      check:
        "显式传入执行器并记录各阶段的线程名。公共池并行度不能直接写成核心数。JDK 21 的 Future 还可用 resultNow 读取已成功完成的结果。",
      sources: [
        {
          title: "Java 21 · CompletableFuture",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html",
        },
        {
          title: "Java 21 · Future",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html",
        },
        {
          title: "Java 21 · ForkJoinPool",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ForkJoinPool.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0842",
    {
      kind: "睡一会儿不能建立通知顺序",
      text: "sleep 不释放已持有的监视器，也不保证时间一到就被调度。wait 必须持有目标监视器，等待期间释放它，返回前重获。通知、中断、限时届满或虚假唤醒都应考虑。",
      check:
        "如果先通知后等待，通知本身不会为下次等待保留。让两个线程在同一把锁下读写条件，用 while 复查，并处理好中断。",
      sources: [
        {
          title: "Java 21 · Object",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
        },
        {
          title: "Java 21 · Thread",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html",
        },
        {
          title: "Java 21 语言规范 · 第 17 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-7467b0b3be5dd8",
    {
      kind: "分类要说明维度与实现版本",
      text: "公平、可重入、是否自旋分别描述不同性质。自旋也可能被调度器抢占。用并发映射举例时，早期按段加锁的方案与 OpenJDK 21 的实现要分开。",
      check:
        "检查 OpenJDK 21 的 putVal，空桶可尝试原子安装，已有节点的更新可能用到 synchronized。死锁则是等待不能前进的故障。",
      sources: [
        {
          title: "OpenJDK 21 · ConcurrentHashMap",
          url: "https://raw.githubusercontent.com/openjdk/jdk/jdk-21%2B35/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java",
        },
        {
          title: "Java 21 · ReentrantLock",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-4c7ed77bafe98a",
    {
      kind: "持有锁才可以等待和通知",
      text: "实例同步方法锁住接收对象，静态同步方法锁住声明类对应的 Class 对象。notify 不负责获取锁，也不立即交出它。只求值一个类字面量同样不会加锁。",
      check:
        "比较 synchronized (Box.class) 和 synchronized (this)。只有双方遵守同一套锁规则，才能保护同一份状态。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 8 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html",
        },
        {
          title: "Java 21 语言规范 · 第 17 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html",
        },
        {
          title: "Java 21 · Object",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-590f525396a070",
    {
      kind: "非公平也可能阻塞，公平也不控制调度",
      text: "默认非公平的 ReentrantLock 允许新到者竞争，获取不到仍可能等待。公平模式在有竞争时倾向于等待最久的线程，无法保证操作系统怎样调度。",
      check:
        "无参 tryLock 即便在公平模式也允许插队。比较等待时间与吞吐要用相同负载实测。",
      sources: [
        {
          title: "Java 21 · ReentrantLock",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1008",
    {
      kind: "示例中的方法名与结束条件要一起核对",
      text: "若类只声明了 subtract，就不能调用 sub。统一名称只能修好这一处编译错误，持续运行的循环还缺少停止条件和验证点。",
      check:
        "使用基础课的 Four.java。限定每条任务的更新次数，统一等待完成，再同时核对更新总数和净值。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 15 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html",
        },
        {
          title: "Java 21 · AtomicInteger",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html",
        },
        {
          title: "Java 21 · Future",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1088",
    {
      kind: "按题设逐轮校验次数与先后",
      text: "若主线程每轮只执行 5 次或 10 次，就没有满足每轮 100 次的条件。单次 if 也挡不住虚假唤醒。使用同一把锁和轮次条件，每次唤醒后都用 while 复查。",
      check:
        "运行基础课 Handoff.java。五十轮应记录 5500 个动作。只检查总数仍可能放过两边顺序颠倒的错误，还要逐段比对。",
      sources: [
        {
          title: "Java 21 · Object",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
        },
        {
          title: "Java 21 · Condition",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Condition.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-1e26c33a100eb7",
    {
      kind: "线程局部变量保存的是各自的绑定",
      text: "类型参数应使用引用类型。int 要写成 Integer，AtomicInteger 本身就是可用的引用类型。两个线程若把同一个可变对象分别放入各自的槽中，底层对象仍共享。",
      check:
        "用同一工作线程连续处理两个独立请求，在第一项结束的 finally 中清理，再读第二项的初始值。换到另一个普通线程也不能指望值自行传过去。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 4 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html",
        },
        {
          title: "Java 21 · ThreadLocal",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html",
        },
        {
          title: "Java 21 · AtomicInteger",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-d15fee8ed1e3e2",
    {
      kind: "一个线程能使用多个 ThreadLocal 键",
      text: "OpenJDK 21 的普通线程局部映射按需建立，可以容纳多个键值项。另有可继承线程局部变量的映射，不能把所有场景说成一个线程只有一个值。",
      check:
        "在同一线程用两个不同的普通 ThreadLocal 分别保存语言和请求号。移除请求号后，语言仍可读取。",
      sources: [
        {
          title: "OpenJDK 21 · Thread",
          url: "https://raw.githubusercontent.com/openjdk/jdk/jdk-21%2B35/src/java.base/share/classes/java/lang/Thread.java",
        },
        {
          title: "OpenJDK 21 · ThreadLocal",
          url: "https://raw.githubusercontent.com/openjdk/jdk/jdk-21%2B35/src/java.base/share/classes/java/lang/ThreadLocal.java",
        },
        {
          title: "Java 21 · InheritableThreadLocal",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/InheritableThreadLocal.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-eac0626efbb7e4",
    {
      kind: "从可达路径出发，根不只在栈上",
      text: "活动线程仍需使用的引用、JNI 全局引用等都可以作为搜索起点。活跃类的静态字段还可能使一批对象持续可达。不能用指针能否存到堆里判定根。",
      check:
        "把两个互相引用的对象画成一个环。保留一个活跃静态字段指向环，两个对象都可达。去掉它后，若已无其他外部路径，环本身留不住对象。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 12 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html",
        },
        {
          title: "Java 21 · JNI 引用",
          url: "https://docs.oracle.com/en/java/javase/21/docs/specs/jni/functions.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-ad489cc090e6b5",
    {
      kind: "引用类型给出保留条件，不能预约回收时间",
      text: "有强可达路径才会一直保留。只剩软引用时，收集器可在内存紧张之前就清理。弱引用在对象被判定为弱可达时清除。虚引用的 get 始终返回 null，可结合队列跟踪通知。",
      check:
        "先问是否还存在更强的路径。不能假定下一次任意 GC 必清、入队与释放同时发生，或依赖 finalize 执行资源清理。",
      sources: [
        {
          title: "Java 21 · SoftReference",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/SoftReference.html",
        },
        {
          title: "Java 21 · WeakReference",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/WeakReference.html",
        },
        {
          title: "Java 21 · PhantomReference",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/PhantomReference.html",
        },
        {
          title: "Java 21 · Object",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-ad64c9c597760e",
    {
      kind: "对半切分只是一种复制方案",
      text: "两个等大半区交替使用的模型需要预留一个半区。分代或按区域疏散的实现可以使用不同的保留策略，也可能把对象晋升到老年代。",
      check:
        "若本轮要搬 3 个单位，只有 2 个单位的目的空间，又无法晋升或另找空间，就要处理疏散失败。关键是能否容纳实际存活的数据。",
      sources: [
        {
          title: "Java 21 · G1 收集过程",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html",
        },
        {
          title: "Java 21 · 调整 G1",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-garbage-collector-tuning.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-cae08d909184e8",
    {
      kind: "对象年龄是线索，老年代占满才行动会太迟",
      text: "年轻对象更常消失是分代设计依赖的经验现象。不同实现可提前启动并发标记、选择部分老年代区域，或给大对象安排特殊的分配路径。",
      check:
        "读 G1 日志时分开找 Concurrent Start、Mixed 和 Full。老年代有变化时先看事件类型，别直接标为 Full GC。",
      sources: [
        {
          title: "Java 21 · G1 收集过程",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html",
        },
        {
          title: "Java 21 · 调整 G1",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-garbage-collector-tuning.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-27c28c55cebe54",
    {
      kind: "回收范围、是否暂停与耗时要分开读",
      text: "部分回收也能暂停应用线程。并发周期可能夹着几段暂停。Major 的含义随收集器变化，不能给它与年轻代暂停之间设固定倍数。",
      check:
        "逐行识别暂停并统计时长，同时记录清理了哪些区域。分析尾延迟时再和请求时间线比对。",
      sources: [
        {
          title: "Java 21 · G1 收集过程",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html",
        },
        {
          title: "Java 21 · 收集器与代",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/available-collectors.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-39ca582f25abc2",
    {
      kind: "JDK 14 弃用的是不同的旧搭配",
      text: "JEP 366 针对年轻代并行、老年代串行的组合。正常的并行吞吐收集器仍可在支持它的 HotSpot 21 中使用。另一个变化是 JDK 14 移除了 CMS。",
      check:
        "在 HotSpot 21 运行 java -XX:+UseParallelGC -Xlog:gc -version，检查日志中的 Using Parallel。不要把 Serial Old 和 Parallel Old 混为同一项。",
      sources: [
        {
          title: "JEP 366 旧式 Parallel 与 Serial Old 组合",
          url: "https://openjdk.org/jeps/366",
        },
        {
          title: "Java 21 · 收集器与代",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/available-collectors.html",
        },
        {
          title: "Java 21 · 已移除的工具和组件",
          url: "https://docs.oracle.com/en/java/javase/21/migrate/removed-tools-and-components.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-d0d16d74144bb0",
    {
      kind: "G1 调整区域用途与数量，单个区域大小保持一致",
      text: "G1 在初始化时确定区域大小。运行时可调整年轻代包含多少区域、选哪些区域疏散。存活对象移动有助于整理空间，大对象仍可能遇到连续区域不足。",
      check:
        "有四个分散的空闲区域，若一个对象需要连续两个区域，能否分配要看位置。区域收益的算例还要受暂停目标和必选集合等条件约束。",
      sources: [
        {
          title: "Java 21 · G1 收集过程",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html",
        },
        {
          title: "Java 21 · 调整 G1",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-garbage-collector-tuning.html",
        },
        {
          title: "Java 21 · 启动参数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-b1c84b4d72a3ab",
    {
      kind: "区分 ZGC 模式与暂停目标",
      text: "在支持 ZGC 的 JDK 21 上可显式选择分代模式。着色指针与屏障帮助应用线程在并发回收中继续访问对象。短暂停是设计目标，不能承诺所有运行环境都有固定的毫秒上限。",
      check:
        "在 JDK 21 上分别启用 -XX:+UseZGC 和额外加上 -XX:+ZGenerational，核对实际日志。写明版本与选项再讨论是否分代。",
      sources: [
        { title: "JEP 439 分代 ZGC", url: "https://openjdk.org/jeps/439" },
        {
          title: "Java 21 · 收集器与代",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/available-collectors.html",
        },
        {
          title: "Java 21 · 启动参数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-fd8e971499d1a9",
    {
      kind: "元空间阈值与最大值用途不同",
      text: "MetaspaceSize 影响首次因元数据占用而触发回收的阈值，随后可能调整。MaxMetaspaceSize 才用来约束上限。反复查询同一个已加载的类不等于反复定义新类。",
      check:
        "先看已加载类数量、卸载情况和加载器存活路径。一次堆调整未必能解决本地内存里的元数据增长。",
      sources: [
        {
          title: "Java 21 · 类元数据与内存",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/other-considerations.html",
        },
        {
          title: "Java 21 · 启动参数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html",
        },
        {
          title: "Java 21 虚拟机规范 · 加载、链接和初始化",
          url: "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-44708df8940504",
    {
      kind: "并发周期总时长不能直接算作一次混合回收停顿",
      text: "G1 日志中的 Concurrent Cycle 是并发周期。Remark 和 Cleanup 是其中的暂停，周期结束并不证明已经完成一次 Mixed。继续查找明确标出 Mixed 的年轻代暂停记录。",
      check:
        "用同一事件编号对齐各行。只把明确的 Pause 时长加在一起。前后数值按 M 显示相同，只能说在这一精度下看不出净变化。",
      sources: [
        {
          title: "Java 21 · G1 收集过程",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html",
        },
        {
          title: "Java 21 · 启动参数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-86feb668c5ffad",
    {
      kind: "先区分虚拟机规范与 HotSpot 的实现",
      text: "规范列出程序计数器、虚拟机栈、本地方法栈、堆和方法区。方法区逻辑上属于堆，规范没有规定物理位置；运行时常量池分配在方法区。HotSpot 8 起把类元数据主要放在本地内存的元空间。",
      check:
        "说出用哪个口径统计内存。历史上的永久代不能直接并入普通对象堆的 -Xmx 预算，元空间也不能等同于程序使用的直接缓冲区。",
      sources: [
        {
          title: "Java 21 虚拟机规范 · 运行时区域",
          url: "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html",
        },
        {
          title: "Java 21 · 类元数据与内存",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/other-considerations.html",
        },
        { title: "JEP 122 移除永久代", url: "https://openjdk.org/jeps/122" },
      ],
    },
  ],
  [
    "read-hb-java-468ef69a9f8896",
    {
      kind: "幸存区满和活到某个年龄都不是固定时钟",
      text: "以 HotSpot G1 为例，年轻代暂停会处理 Eden 和幸存区，存活对象可进入新的幸存区或老年代。实际晋升取决于年龄阈值、可用空间等条件。",
      check:
        "若需要提前晋升，存活对象不必等到第 15 次。看 gc+age 日志中的实际阈值，别把上限当作每个对象的年龄。",
      sources: [
        {
          title: "Java 21 · G1 收集过程",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html",
        },
        {
          title: "Java 21 · 启动参数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-c00e621de3fe6f",
    {
      kind: "用收集器和日志确定堆布局",
      text: "在 JDK 21 的 G1 下，年轻代由若干区域构成，规模随暂停目标和回收历史变化。把堆固定切成三份再对子区套固定比例，不能推导出一次运行的布局。",
      check:
        "用 -Xlog:gc+heap=info 连看几轮 Eden、Survivor、Old 的区域数。总堆上限相同也可能看到不同结果。",
      sources: [
        {
          title: "Java 21 · G1 收集过程",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html",
        },
        {
          title: "Java 21 · 调整 G1",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-garbage-collector-tuning.html",
        },
        {
          title: "Java 21 · 启动参数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-ca6a80bd8dae99",
    {
      kind: "在 JDK 21 上试参数之前先核对是否仍可用",
      text: "CMS 已在 JDK 14 移除。HotSpot 21 会拒绝 -XX:+UseConcMarkSweepGC。读详细 GC 日志可用统一日志选项 -Xlog:gc*。在 G1 上固定年轻代会限制自适应调整。",
      check:
        "先用 java -version 确认发行版，再运行 java -Xlog:gc -version 看所选收集器。写入启动脚本时给含星号的参数加引号。",
      sources: [
        {
          title: "Java 21 · 已移除的工具和组件",
          url: "https://docs.oracle.com/en/java/javase/21/migrate/removed-tools-and-components.html",
        },
        {
          title: "Java 21 · 启动参数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html",
        },
        {
          title: "Java 21 · 调整 G1",
          url: "https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-garbage-collector-tuning.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1698",
    {
      kind: "普通项目在编译这一步就可能停下",
      text: "在 JDK 21 的普通类路径项目中声明 package java.lang，再声明 public class String，javac 会报告这个包已属于 java.base。旧版运行时报错不能当作此时的预期输出。",
      check:
        "把同名类放在自己拥有的包下就可定义另一个类型。先区分包和模块归属，再讨论运行时委派。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 7 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-7.html",
        },
        {
          title: "Java 21 · ClassLoader",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ClassLoader.html",
        },
        { title: "JEP 261 模块系统", url: "https://openjdk.org/jeps/261" },
      ],
    },
  ],
  [
    "read-hb-java-89ace879482b41",
    {
      kind: "链接不要求生成机器代码或一次解析全部符号",
      text: "链接包括验证、准备和解析，解析可延后到使用符号引用时。JVM 可以解释执行，也可以在运行过程中编译热点方法，编译成本地机器指令并非链接的必要步骤。",
      check:
        "假设一个方法从未执行，不能仅凭类已初始化就认定其中的每个方法引用都已解析。",
      sources: [
        {
          title: "Java 21 虚拟机规范 · 加载、链接和初始化",
          url: "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html",
        },
        {
          title: "Java 21 语言规范 · 第 12 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-4891d65a8caca7",
    {
      kind: "多个模块可以由同一个加载器定义",
      text: "模块明确可读性和导出边界。加载器负责定义类。JDK 21 允许一个加载器定义一层中的多个模块，平台加载器在特定情况下还可能委派给应用加载器。",
      check:
        "把普通 ClassLoader.loadClass 的默认父优先流程与内置加载器按模块查找的规则分开讲。一个模块并不必然对应一个独占加载器。",
      sources: [
        {
          title: "Java 21 · ModuleLayer",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ModuleLayer.html",
        },
        {
          title: "Java 21 · ClassLoader",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ClassLoader.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-668b8e54af6e34",
    {
      kind: "发起加载和最终定义要分开",
      text: "默认委派时，父级找不到后，发起加载的子级仍可以自行查找。两个请求如果最后交给同一加载器定义同一个二进制名，拿到的就是同一个类型。",
      check:
        "给两个子加载器放入同一份类文件。若父级有且优先使用它，比较 Class 对象会相等。若改成分别独立定义，比较就会失败。",
      sources: [
        {
          title: "Java 21 · ClassLoader",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ClassLoader.html",
        },
        {
          title: "Java 21 虚拟机规范 · 加载、链接和初始化",
          url: "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1553",
    {
      kind: "离开作用域和失去可达性是两回事",
      text: "变量名的作用域由代码结构决定。能否回收要看对象的可达性等条件。把对象加入仍在使用的共享列表后，即使创建它的方法已返回，列表也能保留它。",
      check:
        "画一条从仍活跃的线程或类到该列表再到对象的路径，然后删掉列表中的引用，重查其他路径。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 12 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html",
        },
        {
          title: "Java 21 · Reference",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/Reference.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0788",
    {
      kind: "按类型判断检查规则，别用是否宕机分类",
      text: "Java 按继承关系区分异常。Error 通常表示应用不宜自行恢复的严重问题，但抛出 Error 不等于整个虚拟机必然立刻退出。RuntimeException 及其子类和 Error 及其子类都属于非受检类型。",
      check:
        "应用断言开启时，失败会抛 AssertionError，它是 Error 的子类。一个未捕获的异常可终止当前线程，其他线程是否仍能运行要看实际状态。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 11 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html",
        },
        {
          title: "Java 21 · Error",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Error.html",
        },
        {
          title: "Java 21 语言规范 · 第 14 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0780",
    {
      kind: "受检异常既可以处理，也可以向外声明",
      text: "方法体中可能发生受检异常时，可在合适层次捕获，或对仍可能传播的受检异常作相应声明。并非所有非运行时异常都要写入 throws，Error 及其子类也不受此检查。",
      check:
        "把读取文本的方法写成向外声明 IOException，再改为内部捕获并返回明确的失败结果。两种做法都能满足编译检查，调用者需要处理的信息不同。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 11 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0798",
    {
      kind: "直接子类清单不能代表所有运行时异常",
      text: "API 页列出的已知直接子类不等于全部后代。用户还可定义 RuntimeException 的子类。回答这类题时给每个名字配一个触发条件，比记一个模糊分类更可靠。",
      check:
        "NumberFormatException 继承 IllegalArgumentException，后者才直接继承 RuntimeException。再用这个办法追一下数组越界的父类。",
      sources: [
        {
          title: "Java 21 · RuntimeException",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/RuntimeException.html",
        },
        {
          title: "Java 21 · NumberFormatException",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/NumberFormatException.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1567",
    {
      kind: "断言失败会抛出 AssertionError",
      text: "启用应用断言且条件为假时会抛出 AssertionError。未启用时条件表达式可能根本不执行，不能用 assert 代替输入验证，或把必要操作写进断言。",
      check:
        "执行本课 notes-java 的 Exit 示例，对比 java Exit 和 java -ea Exit。前者能抵达 end，后者在断言处中断。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 14 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html",
        },
        {
          title: "Java 21 · AssertionError",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/AssertionError.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1482",
    {
      kind: "读写字符时明确转换边界",
      text: "字节与字符之间可用 InputStreamReader 或 OutputStreamWriter 按指定编码转换。也有直接从字符串读字符的 StringReader，不要求底层一定有字节流。原代码框开头的中文说明不属于 Java 语句。",
      check:
        "保存为 Decode.java，运行 java Decode.java。先看到字节数 4，再读出 中A。编码与解码都显式指定 UTF-8，无需准备外部文件。",
      sources: [
        {
          title: "Java 21 · InputStreamReader",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/InputStreamReader.html",
        },
        {
          title: "Java 21 · StringReader",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/StringReader.html",
        },
      ],
      code: 'import java.io.ByteArrayInputStream;\nimport java.io.InputStreamReader;\nimport java.nio.charset.StandardCharsets;\n\nclass Decode {\n    public static void main(String[] args) throws Exception {\n        byte[] bytes = "中A".getBytes(StandardCharsets.UTF_8);\n        System.out.println(bytes.length);\n        try (var reader = new InputStreamReader(\n                new ByteArrayInputStream(bytes), StandardCharsets.UTF_8)) {\n            for (int ch; (ch = reader.read()) != -1;) {\n                System.out.print((char) ch);\n            }\n            System.out.println();\n        }\n    }\n}',
    },
  ],
  [
    "read-j-basics-1537",
    {
      kind: "对象写出方法和运行时检查",
      text: "Java 原生对象流的 writeObject 来自 ObjectOutputStream。Serializable 是标记接口。对象图中的普通成员不支持序列化时，编译可能成功，写出时才出现 NotSerializableException。其他网络传输格式不必采用这套机制。",
      check:
        "在基础课练习包的 Archive.java 中检查对象流与恢复结果。对比 javap java.io.OutputStream 和 javap java.io.ObjectOutputStream 的公开方法，后者才列出 writeObject。",
      sources: [
        {
          title: "Java 21 · ObjectOutputStream",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/ObjectOutputStream.html",
        },
        {
          title: "Java 21 · OutputStream",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/OutputStream.html",
        },
        {
          title: "Java 21 · Serializable",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/Serializable.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-ca7c8b6bf3b3fa",
    {
      kind: "能查到成员不代表有权调用",
      text: "反射仍受成员可访问性、模块边界、实参和目标类型等条件限制。Class.newInstance 自 Java 9 起已弃用。按构造器签名查找，再通过 Constructor 调用。",
      check:
        "在 jshell 使用 StringBuilder.class.getDeclaredConstructor().newInstance() 得到空缓冲区。把参数签名换成不存在的组合会在查找时失败，和目标方法执行出错不同。",
      sources: [
        {
          title: "Java 21 · Class",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Class.html",
        },
        {
          title: "Java 21 · Constructor",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/reflect/Constructor.html",
        },
        {
          title: "Java 21 · Method",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/reflect/Method.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-57c0eb7479e096",
    {
      kind: "元注解不止四种，继承有边界",
      text: "Java 21 还支持 Repeatable 等元注解。Inherited 控制类注解沿父类链查询，不能由此推出实现类从接口继承注解，也不会自动把方法注解复制到重写方法上。",
      check:
        "先确认保留策略为 RUNTIME。再把同一标记分别放在父类、接口上，通过具体类的 getAnnotation 查询，对照父类链和接口的结果。",
      sources: [
        {
          title: "Java 21 · Inherited",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/annotation/Inherited.html",
        },
        {
          title: "Java 21 · Repeatable",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/annotation/Repeatable.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1327",
    {
      kind: "同步、空值与速度分开判断",
      text: "HashMap 与 Hashtable 都实现 Map，彼此不是继承关系。前者允许一个 null 键和 null 值，后者拒绝空键和空值。是否更快取决于具体操作、实现和竞争。",
      check:
        "在同一张 HashMap 先放两次 null 键，第二次会替换原值。若需要共享读写，另外比较单步同步和复合更新能否一起得到保护。",
      sources: [
        {
          title: "Java 21 · HashMap",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html",
        },
        {
          title: "Java 21 · Hashtable",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Hashtable.html",
        },
        {
          title: "Java 21 · ConcurrentHashMap",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0572",
    {
      kind: "不能继承和内容不可变是两件事",
      text: "String 不属于基本类型。final 类限制继承，无法单凭 final 判断实例不可变。StringBuilder 也是 final 类，仍能追加文字。选择缓冲区还要看是否需要同步。",
      check:
        '在 jshell 里创建 StringBuilder b = new StringBuilder("A")，再调用 b.append("B")。同一个缓冲区现在能读到 AB。',
      sources: [
        {
          title: "Java 21 · StringBuilder",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuilder.html",
        },
        {
          title: "Java 21 · String",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html",
        },
        {
          title: "Java 21 语言规范 · 第 8 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0616",
    {
      kind: "缓冲区能入集合，按内容比较要另作处理",
      text: "StringBuffer 可以直接存入容器。它没有重写 equals，因此两个内容相同的缓冲区用 equals 比较仍可能不同。按文字去重时先保存 String 快照。",
      check:
        "把两个分别创建、内容均为 A 的缓冲区放入 HashSet，得到两项。把各自的 toString 结果放入另一张 HashSet，得到一项。",
      sources: [
        {
          title: "Java 21 · StringBuffer",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuffer.html",
        },
        {
          title: "Java 21 · String",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0642",
    {
      kind: "切分文本时先把示例改到能运行",
      text: "StringTokenizer 判断是否还有下一项要用 hasMoreTokens()。同一变量前后拼写要一致，int 为小写。这个分词器默认不会替相邻两个逗号保留空列。",
      check:
        "保存为 Fields.java，运行 java Fields.java。前两行是 A 和 B，最后一行是 4。四列中有两列为空。",
      sources: [
        {
          title: "Java 21 · StringTokenizer",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/StringTokenizer.html",
        },
        {
          title: "Java 21 · String",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html",
        },
      ],
      code: 'import java.util.StringTokenizer;\n\nclass Fields {\n    public static void main(String[] args) {\n        String row = "A,,B,";\n        StringTokenizer parts = new StringTokenizer(row, ",");\n        while (parts.hasMoreTokens()) {\n            System.out.println(parts.nextToken());\n        }\n        System.out.println(row.split(",", -1).length);\n    }\n}',
    },
  ],
  [
    "read-j-basics-1347",
    {
      kind: "Map 的遍历次序取决于实现",
      text: "Map 没有规定所有实现都采用同一种顺序。HashMap 不承诺迭代次序，默认构造的 LinkedHashMap 保持插入次序，TreeMap 按键的比较顺序遍历。",
      check:
        "先放键 9 再放键 3。在默认 LinkedHashMap 看键集得到 9、3，在自然排序的 TreeMap 得到 3、9。不要根据一次 HashMap 输出推断长期顺序。",
      sources: [
        {
          title: "Java 21 · Map",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html",
        },
        {
          title: "Java 21 · LinkedHashMap",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html",
        },
        {
          title: "Java 21 · TreeMap",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeMap.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1309",
    {
      kind: "容量的增长比例不是列表接口的保证",
      text: "ArrayList 的说明保证尾部添加的摊还成本，不承诺每次都固定增长 50%。Vector 若设了正的容量增量，扩容也未必翻倍。容量与实际元素个数不同。",
      check:
        "在 jshell 创建 var v = new java.util.Vector<Integer>(4, 1)，依次加入 5 项。v.capacity() 变成 5，v.size() 也是 5。去掉第二个构造参数再看容量。",
      sources: [
        {
          title: "Java 21 · ArrayList",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html",
        },
        {
          title: "Java 21 · Vector",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Vector.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1371",
    {
      kind: "链表要先找到插入位置",
      text: "在已定位的节点旁插入只涉及少量链接调整。按下标向 LinkedList 的中间插入还要找节点。ArrayList 预留容量充足时在尾部加一项，无须搬动已有元素。",
      check:
        "给序列 A、B、C 末尾追加 D，再改为插到 B 前面。分别标出寻找位置和移动元素的步骤，才能比较代价。",
      sources: [
        {
          title: "Java 21 · ArrayList",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html",
        },
        {
          title: "Java 21 · LinkedList",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedList.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1377",
    {
      kind: "修正循环语法，并明确是否保留顺序",
      text: "循环关键字用小写 for，if 的条件要配齐括号，不能在条件后用空语句提前结束。HashSet 不保证原有的遇见顺序。若要求第一次出现的元素排在前面，可用 LinkedHashSet。",
      check:
        "将示例保存为 Unique.java，运行 java Unique.java。输出 [B, A]。把最后的 B 改成 C，结果应为 [B, A, C]。",
      sources: [
        {
          title: "Java 21 · LinkedHashSet",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashSet.html",
        },
        {
          title: "Java 21 · Vector",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Vector.html",
        },
      ],
      code: 'import java.util.LinkedHashSet;\nimport java.util.List;\nimport java.util.Vector;\n\nclass Unique {\n    public static void main(String[] args) {\n        Vector<String> original = new Vector<>(List.of("B", "A", "B"));\n        Vector<String> result = new Vector<>(new LinkedHashSet<>(original));\n        System.out.println(result);\n    }\n}',
    },
  ],
  [
    "read-j-basics-1305",
    {
      kind: "接口名字区分大小写",
      text: "自然排序使用 java.lang.Comparable，类型实现 compareTo。单独提供比较规则使用 java.util.Comparator，实现 compare 或传入兼容的函数。",
      check:
        '在 jshell 创建 java.util.Comparator<String> byLength = java.util.Comparator.comparingInt(String::length)，再算 byLength.compare("A", "BB")，结果小于 0。',
      sources: [
        {
          title: "Java 21 · Comparable",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Comparable.html",
        },
        {
          title: "Java 21 · Comparator",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1420",
    {
      kind: "显式比较器与自然顺序要分开",
      text: "有显式 Comparator 时，TreeSet 用比较器。按自然顺序时，compareTo 是实例方法，调用由具体接收者分派。所有混放的元素必须能按同一规则比较，不能依赖任意实现固定先调谁。",
      check:
        "原示例含多个 public 顶层类，普通 javac 下分别保存到同名文件。也可运行基础课 notes-java 的 Order.java，互换父类和子类对象的比较方向，核对结果符号。",
      sources: [
        {
          title: "Java 21 · TreeSet",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html",
        },
        {
          title: "Java 21 · Comparable",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Comparable.html",
        },
        {
          title: "Java 21 语言规范 · 第 8 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-f940cd749c8893",
    {
      kind: "写入时使用的具体锁取决于版本",
      text: "CopyOnWriteArrayList 的核心约定是写时复制与快照迭代。OpenJDK 21 的实现使用普通 Object 作为内部锁，并在写入路径上同步。不能把 ReentrantLock 当成跨版本的接口保证。",
      check:
        "先取得列表迭代器，再向原列表追加一项。旧迭代器仍遍历原快照。用 javap -private java.util.concurrent.CopyOnWriteArrayList 另查本机版本的 lock 字段。",
      sources: [
        {
          title: "Java 21 · CopyOnWriteArrayList",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CopyOnWriteArrayList.html",
        },
        {
          title: "OpenJDK 21 · CopyOnWriteArrayList",
          url: "https://raw.githubusercontent.com/openjdk/jdk/jdk-21%2B35/src/java.base/share/classes/java/util/concurrent/CopyOnWriteArrayList.java",
        },
      ],
    },
  ],
  [
    "read-hb-java-1df487b87df1af",
    {
      kind: "分段锁和桶更新属于不同实现",
      text: "OpenJDK 7u 有 Segment 分段。OpenJDK 21 的普通 put 路径在空桶可用 CAS 尝试写入，非空普通桶有同步并复核桶首的路径，还会处理扩容。get 通常不阻塞。不能按“读取用 CAS，写入用同步锁”硬分。",
      check:
        "到 21 的 putVal 里先找 casTabAt，再找 synchronized (f)。把两个线程写不同桶与持续写同一热点键分开考虑，锁粒度不能直接推导所有负载的速度。",
      sources: [
        {
          title: "OpenJDK 7u · Segment",
          url: "https://raw.githubusercontent.com/openjdk/jdk7u/master/jdk/src/share/classes/java/util/concurrent/ConcurrentHashMap.java",
        },
        {
          title: "OpenJDK 21 · putVal",
          url: "https://raw.githubusercontent.com/openjdk/jdk/jdk-21%2B35/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java",
        },
        {
          title: "Java 21 · ConcurrentHashMap",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1464",
    {
      kind: "先分清类名、接口名与依赖",
      text: "这里的文件写入类拼作 FileWriter。List 和 Map 都是接口，不要列作具体实现类。第三方框架示例还要有对应版本的依赖，直接从 JDK 自带的包举例更容易核实。",
      check:
        "在 JDK 21 终端运行 javap java.io.FileWriter 和 javap java.util.List。分别找 class 与 interface，再试读 ArrayList 的声明。",
      sources: [
        {
          title: "Java 21 · FileWriter",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/FileWriter.html",
        },
        {
          title: "Java 21 · List",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html",
        },
        {
          title: "Java 21 · Map",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0285",
    {
      kind: "正中间向正无穷取，但加 0.5 会有舍入",
      text: "题目中的两次结果是 12 与 −11。JDK 21 的 Math.round 对有限且未超界的数取最近整数，距离相同取较大者。直接在浮点数上先加 0.5 再向下取整，并非对每个输入都等价。",
      check:
        "在 jshell 中设 double x = Math.nextDown(0.5)，它略小于 0.5。分别计算 Math.round(x) 和 Math.floor(x + 0.5)。本例得到 0 和 1.0，第二式的加法已把中间值舍入为 1。",
      sources: [
        {
          title: "Java 21 · Math",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Math.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0304",
    {
      kind: "比较的是不同方法的签名",
      text: "同一个方法的两个参数可以同为 int。能否重载要比较不同声明的名称、参数类型及次序等条件，还要满足泛型擦除等限制。单独改参数名或返回值不能形成重载。重写时可保持相同访问权限，不能缩小。声明受检异常时看类型是否被父方法的约定覆盖，不按异常个数比较。",
      check:
        "在同一个类里声明 void f(int a, int b) {} 和 void f(int a) {} 可以编译。再加 int f(int a) { return a; } 就重复了已有的参数签名。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 8 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0454",
    {
      kind: "抽象方法和同步方法要分开",
      text: "不能把 abstract 和 static、native 或 synchronized 同时用于同一个方法声明。实例同步方法锁当前对象，静态同步方法锁声明类的 Class 对象。局限并非所有同步方法都需要 this。",
      check:
        "让抽象基类声明 abstract void read()，子类通过 synchronized void read() {} 提供实现。若把 synchronized 移到抽象声明上，javac 会拒绝。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 8 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0546",
    {
      kind: "查询父类的方法拼作 getSuperclass",
      text: "Class 的方法名是 getSuperclass()，class 部分的 c 小写。super.getClass() 查到的仍是当前对象的运行时类。要在此基础上再取直接父类，先判断是否存在父类。",
      check:
        "在 jshell 里执行 java.util.ArrayList.class.getSuperclass().getName() 得到 java.util.AbstractList。Object.class.getSuperclass() 则为 null，不能继续取名字。",
      sources: [
        {
          title: "Java 21 · Class",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Class.html",
        },
        {
          title: "Java 21 · Object",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0289",
    {
      kind: "跨包时还要看访问者和接收对象",
      text: "表格把同包子类与跨包子类混在一起。无修饰符表示包访问，并没有 friendly 这个访问关键字。同包子类也能访问包内可见成员。跨包访问 protected 实例成员还要检查接收者类型。",
      check:
        "同一模块里让 b.Child 继承 a.Base。Child 的实例方法内可以通过 this 访问继承的 protected 字段，却不能随便借一个声明为 Base 的参数去取该字段。",
      sources: [
        {
          title: "Java 21 语言规范 · 第 6 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-6.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0346",
    {
      kind: "浅复制包括子类自己的实例字段",
      text: "如果父类链最终走到 Object.clone，它会按实际对象的类复制实例字段。不能理解成只复制了父类部分，还要手工把每个子类字段补齐。普通对象未满足 Cloneable 要求时还可能抛出 CloneNotSupportedException。",
      check:
        "让对象有一个整数和一个可变列表。浅复制后给副本的整数重新赋值，不影响原整数。向共享列表添加一项，两边却都能看到。要独立就继续复制相应层次。",
      sources: [
        {
          title: "Java 21 · Object",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-878c2dffcc8022",
    {
      kind: "哈希码是整数，排序另有规则",
      text: "hashCode 的返回类型为 int。哈希容器再据此定位桶，桶数组属于容器实现。对象的哈希码不代表一个可用的内存地址，排序还需要自然顺序或比较器。",
      check:
        '在 jshell 比较 "Aa" 与 "BB" 的 hashCode，均为 2112。再做 equals 得到 false。它们可以同时成为一张表中的两个键。',
      sources: [
        {
          title: "Java 21 · Object",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
        },
        {
          title: "Java 21 · Comparator",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-1398",
    {
      kind: "先核对具体集合的判等规则",
      text: "引用的 == 比较身份。HashSet 按哈希和相等规则判重，TreeSet 通过所用的排序规则判重。若排序规则与 equals 不一致，会偏离 Set 的通用约定。",
      check:
        "给 TreeSet 传 String.CASE_INSENSITIVE_ORDER，先加 A 再加 a，第二次加入返回 false。两段文本的 String.equals 却为 false。",
      sources: [
        {
          title: "Java 21 · TreeSet",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html",
        },
        {
          title: "Java 21 · Object",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html",
        },
      ],
    },
  ],
  [
    "read-a-agent-0221",
    {
      kind: "用故障场景选框架",
      text: "先写清是否需要条件分支、跨重启恢复、人工确认和外部操作去重。即使用了状态图，只在内存里保存进度也经不起进程重启。表中的名称和场景不能说明这些条件都满足。",
      check:
        "在同一轮任务的确认点退出，再用同一标识重启。检查能否取回进度，已经完成的动作是否被重复执行。",
      sources: [
        {
          title: "进度保存",
          url: "https://docs.langchain.com/oss/python/langgraph/persistence",
        },
        {
          title: "持久执行",
          url: "https://docs.langchain.com/oss/python/langgraph/durable-execution",
        },
      ],
    },
  ],
  [
    "read-a-decoding-0003",
    {
      kind: "每步最高只保证局部选择",
      text: "固定每一步的分数和并列处理规则，贪心选择才确定。它不保证找出整段联合概率最大的结果。换数值实现导致分数或平手规则变化时，也不要把算法没有抽样当成跨设备逐字一致。",
      check:
        "第一步 A 为 0.6、B 为 0.4，第二步各自最好为 0.5、0.9。比较两条完整路径。",
      sources: [
        {
          title: "生成方式",
          url: "https://huggingface.co/docs/transformers/v4.47.1/en/generation_strategies",
        },
      ],
    },
  ],
  [
    "read-a-decoding-0014",
    {
      kind: "当前保留的候选受前面剪枝限制",
      text: "束搜索每轮只从还活着的前缀继续扩展。已被剪掉的路径不会回来。要说明长度怎样计、结束项放在哪里以及何时停止。原文公式是可用的计分约定之一。",
      check:
        "两条输出累计对数分为 −2 与 −3，长度 2 与 4。分别用不除长度和除以长度打分。看赢家会不会互换。",
      sources: [
        {
          title: "生成参数",
          url: "https://huggingface.co/docs/transformers/v4.47.1/en/main_classes/text_generation",
        },
      ],
    },
  ],
  [
    "read-a-decoding-0056",
    {
      kind: "先区分原始分数和概率",
      text: "直接把部分概率除以系数后总和通常不再是 1。若作为权重，需要重新归一化。Transformers 4.47.1 的 RepetitionPenaltyLogitsProcessor 处理传入的分数，每个已出现的编号只改一次，负分乘系数，非负分除以系数。系数大于 1 时两种操作都不会抬高该分数。历史是否含提示也要交代。",
      check:
        "按历史 [0,0,1]、原始分数 [2,−2,0]、系数 2 算出 [1,−4,0]，再做 softmax。把负分也除以 2 会错误地把它抬到 −1。",
      sources: [
        {
          title: "版本源码",
          url: "https://github.com/huggingface/transformers/blob/v4.47.1/src/transformers/generation/logits_process.py#L309-L319",
        },
        {
          title: "处理器说明",
          url: "https://huggingface.co/docs/transformers/v4.47.1/en/internal/generation_utils",
        },
      ],
    },
  ],
  [
    "read-a-quantization-0018",
    {
      kind: "低位存储、计算精度与效果分开测",
      text: "GPTQ 处理权重，并不要求推理全程做整数运算。实际内核可以把压缩权重还原后做浮点计算。AWQ 与 GPTQ 在一组实验中的先后顺序无法外推到所有 4 位模型。",
      check:
        "同一模型、校准集、位宽、分组、执行后端和设备上，分别记录正确率、显存、首段延迟与吞吐。",
      sources: [
        {
          title: "GPTQ 内核",
          url: "https://github.com/IST-DASLab/gptq/blob/main/quant_cuda_kernel.cu",
        },
        { title: "AWQ", url: "https://arxiv.org/abs/2306.00978" },
        { title: "GPTQ", url: "https://arxiv.org/abs/2210.17323" },
      ],
    },
  ],
  [
    "read-a-quantization-0037",
    {
      kind: "表里的条目分属不同层次",
      text: "INT8 是数值表示，不能据此确定训练或转换方式。GGUF 是文件格式。典型 QLoRA 保持已量化的基座冻结、更新低秩适配器。典型量化感知训练在训练中模拟量化影响以调整参数。",
      check:
        "给每一项填三栏，写出训练时更新谁、磁盘里放什么、实际用什么精度计算。原表没有给出的条件应标为未知。",
      sources: [
        { title: "QLoRA", url: "https://arxiv.org/abs/2305.14314" },
        {
          title: "GGUF",
          url: "https://github.com/ggml-org/ggml/blob/master/docs/gguf.md",
        },
        {
          title: "量化感知训练",
          url: "https://docs.pytorch.org/ao/stable/workflows/qat.html",
        },
      ],
    },
  ],
  [
    "read-a-inference-0124",
    {
      kind: "性能标签不能替代实测",
      text: "框架和版本的功能可能重叠。缺少硬件、模型、负载、输出质量和测试区间，不能从表格推出谁最快。先区分每秒完成数与用户要等多久。",
      check:
        "一侧只测短输入、另一侧只测长输入。先写明哪些条件要保持相同，再设计一轮只改变并发上限的比较。",
      sources: [
        {
          title: "服务基准的参数",
          url: "https://docs.vllm.ai/en/stable/cli/bench/serve/",
        },
      ],
    },
  ],
  [
    "read-a-quantization-0050",
    {
      kind: "副本数与一份模型内部的并行分开数",
      text: "TP 拆同一层的计算，PP 拆阶段。它们可以组合，机器边界是部署选择。三份独立副本各用四张独占卡，在 PP 为 1 且无其他并行维度时总需十二张卡。负载分发没有把一条请求自动变成十二路张量并行。",
      check:
        "把图改为两个副本、每个 TP=2 和 PP=2，分别计算服务一份的卡数与总卡数。",
      sources: [
        {
          title: "并行与部署",
          url: "https://docs.vllm.ai/en/stable/serving/parallelism_scaling/",
        },
        { title: "层内并行", url: "https://arxiv.org/abs/1909.08053" },
      ],
    },
  ],
  [
    "read-a-peft-0052",
    {
      kind: "先核对参数比例和星级的适用范围",
      text: "先分清训练参数、增加的输入位置和推理时真正运行的分支。LoRA 的增量在兼容且已合并时能去掉独立分支，未合并、切换适配器或量化后要另外测。软提示增加输入位置。缺少统一任务、配置和测量就不能按星级推荐。",
      check:
        "用一个 8 × 8 线性层，把秩从 1 提到 4，算两块矩阵各有多少参数。再单独核对推理是否合并。",
      sources: [
        { title: "LoRA", url: "https://arxiv.org/abs/2106.09685" },
        {
          title: "合并与限制",
          url: "https://huggingface.co/docs/peft/en/developer_guides/checkpoint",
        },
        { title: "软提示", url: "https://arxiv.org/abs/2104.08691" },
      ],
    },
  ],
  [
    "read-j-discovery-0103",
    {
      kind: "探测到变化和客户端知道变化有间隔",
      text: "健康检查、服务端状态变更和客户端刷新名单都有时间成本。心跳间隔或故障阈值属于具体配置。不能默认注册表和每个调用者会在同一秒停止使用旧地址。",
      check:
        "实例在第 2 秒停止，注册表第 12 秒才判异常。客户端第 8 秒刷新后每隔 10 秒再查一次，第 15 秒还可能尝试旧地址。",
      sources: [
        {
          title: "登记与健康检查",
          url: "https://developer.hashicorp.com/consul/docs/register",
        },
        {
          title: "等待变更",
          url: "https://developer.hashicorp.com/consul/api-docs/features/blocking",
        },
      ],
    },
  ],
  [
    "read-j-discovery-0167",
    {
      kind: "产品选型要分版本与查询方式",
      text: "不能根据早期一个版本的维护变化断言 Eureka 全部停止维护，Netflix 官方仓库仍有后续发行记录。Consul 有支持阻塞查询的接口，可等待潜在变更，但不能保证客户端实时获知。",
      check:
        "给比较表另加产品版本、维护渠道、探测和更新方式。分别核对 Eureka 发布页与 Consul 支持长轮询的接口。",
      sources: [
        {
          title: "Eureka 版本",
          url: "https://github.com/Netflix/eureka/releases",
        },
        {
          title: "Spring Cloud Netflix",
          url: "https://docs.spring.io/spring-cloud-netflix/reference/spring-cloud-netflix.html",
        },
        {
          title: "阻塞查询",
          url: "https://developer.hashicorp.com/consul/api-docs/features/blocking",
        },
      ],
    },
  ],
  [
    "read-j-discovery-0188",
    {
      kind: "发现、注册与共识是三件事",
      text: "常规 DNS 用于查询已登记的服务。登记可以使用配置定义或相应 HTTP 接口。Gossip 帮助传播成员信息，服务器上的 Raft 还需要多数派。多数据中心支持本身无法排除单点与网络分区。",
      check:
        "画一次登记、一次查询和一次服务端写入。对照每一步依赖谁，断开一处连接再判断还能做什么。",
      sources: [
        {
          title: "服务登记",
          url: "https://developer.hashicorp.com/consul/docs/register",
        },
        {
          title: "Consul 架构",
          url: "https://developer.hashicorp.com/consul/docs/architecture",
        },
        {
          title: "共识",
          url: "https://developer.hashicorp.com/consul/docs/architecture/consensus",
        },
      ],
    },
  ],
  [
    "read-j-zookeeper-0049",
    {
      kind: "传递中的选票可以暂时不同",
      text: "异步投票中各节点的消息可能暂时不全，必须校验轮次、提案与法定人数。一个投票者在同一轮可改变偏好，不能靠累加重复投票获得多数。",
      check:
        "画三位投票者。只看到来自同一人的三条消息时，独立投票者仍只有一名。",
      sources: [
        {
          title: "候选比较",
          url: "https://github.com/apache/zookeeper/blob/release-3.9.3/zookeeper-server/src/main/java/org/apache/zookeeper/server/quorum/FastLeaderElection.java#L671-L695",
        },
        {
          title: "观察者",
          url: "https://zookeeper.apache.org/doc/r3.9.3/zookeeperObservers.html",
        },
      ],
    },
  ],
  [
    "read-j-zookeeper-0160",
    {
      kind: "区分选举轮次与候选的时期",
      text: "在 ZooKeeper 3.9.3 的候选比较中，先看 peer epoch，再看 zxid，仍相同时才比服务器编号。选举轮次用于区分消息，和投出多少次选票不是同一个数。",
      check:
        "给同一期的服务器 1 和 3 分别写上事务序号 22 和 19。1 在这一项比较中胜出。再把两数都改成 19，才比编号。",
      sources: [
        {
          title: "候选比较",
          url: "https://github.com/apache/zookeeper/blob/release-3.9.3/zookeeper-server/src/main/java/org/apache/zookeeper/server/quorum/FastLeaderElection.java#L671-L695",
        },
        {
          title: "事务顺序",
          url: "https://zookeeper.apache.org/doc/r3.9.3/zookeeperInternals.html",
        },
      ],
    },
  ],
  [
    "read-j-tracing-0050",
    {
      kind: "采样概率不保证每秒固定条数",
      text: "独立概率采样千分之一，一千次请求的期望保留数是 1，每次实际可为 0、1 或更多。不同的头部、尾部、配额采样策略还要分别看筛选规则。",
      check:
        "运行 trace_model.py。十个各一千次的窗口里有空窗口，也有保留两条的窗口。查不到一条跟踪无法证明没有请求。",
      sources: [
        {
          title: "采样",
          url: "https://opentelemetry.io/docs/concepts/sampling/",
        },
        {
          title: "追踪记录",
          url: "https://opentelemetry.io/docs/concepts/signals/traces/",
        },
      ],
    },
  ],
  [
    "read-j-tracing-0170",
    {
      kind: "一次追踪也可能不完整",
      text: "采样、上下文传播、导出或存储出现缺口，接收端就可能无法重建整条轨迹。要把请求实际执行和追踪是否完整分别核对。",
      check:
        "本机请求两次都返回 200。省去传播追踪头后，两个操作的 Trace ID 不同，父子关系缺失。",
      sources: [
        {
          title: "上下文传播",
          url: "https://opentelemetry.io/docs/languages/python/propagation/",
        },
        {
          title: "采集与查询",
          url: "https://zipkin.io/pages/architecture.html",
        },
      ],
    },
  ],
  [
    "read-j-softbus-history-0071",
    {
      kind: "TCP 确认并非每包一个",
      text: "TCP 可以用累计确认号覆盖连续收到的字节，也允许在约束内延迟确认。跨设备协议演示中的带宽增幅还要有设备、负载和测量条件，不能直接当作一般规律。",
      check:
        "把相邻的两段数据视为一个连续区间。第二段末尾的下一字节序号可以一起确认前面的连续部分。",
      sources: [
        {
          title: "累计确认",
          url: "https://www.rfc-editor.org/rfc/rfc9293.html",
        },
        {
          title: "延迟确认",
          url: "https://www.rfc-editor.org/rfc/rfc5681.html",
        },
        {
          title: "OpenHarmony DSoftBus",
          url: "https://github.com/openharmony/communication_dsoftbus/blob/master/README.md",
        },
      ],
    },
  ],
  [
    "read-j-softbus-history-0151",
    {
      kind: "跨设备能力要逐项核对",
      text: "公共通信能力有助于发现和连接设备，但无法由此推出所有终端都能运行同一应用、支持同一交互或已得到授权。",
      check:
        "用一段文字分别检查带屏设备和纯音频设备。即使都接入网络，也要分别确认显示能力及接收结果。",
      sources: [
        {
          title: "OpenHarmony DSoftBus",
          url: "https://github.com/openharmony/communication_dsoftbus/blob/master/README.md",
        },
      ],
    },
  ],
  [
    "read-x-containers-0001",
    {
      kind: "同一镜像还要匹配运行环境",
      text: "镜像可固定很多用户空间依赖。宿主平台、处理器架构、外部目录、权限、网络和运行时配置仍可能造成差异。",
      check:
        "镜像未变，改错映射端口，用户就可能连不上。分开记录进程是否存活与服务能否访问。",
      sources: [
        {
          title: "平台与架构",
          url: "https://docs.docker.com/build/building/multi-platform/",
        },
        {
          title: "运行容器",
          url: "https://docs.docker.com/reference/cli/docker/container/run/",
        },
      ],
    },
  ],
  [
    "read-x-containers-0031",
    {
      kind: "镜像中要有实际可用的依赖",
      text: "镜像可以通过层复用文件，但运行所需的程序和库仍需由镜像或运行环境实际提供。仅有一张依赖名清单无法执行程序。跨处理器架构还要选择相应镜像或兼容方案。",
      check:
        "查看示例 Dockerfile，指出 Python 来自哪一层，练习脚本由哪一步放入。",
      sources: [
        {
          title: "镜像与层",
          url: "https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-an-image/",
        },
        {
          title: "多平台",
          url: "https://docs.docker.com/build/building/multi-platform/",
        },
      ],
    },
  ],
  [
    "read-x-containers-0059",
    {
      kind: "运行已有镜像无需先写构建文件",
      text: "Dockerfile 描述一种构建镜像的方式。已有合适的镜像时可以直接创建并启动容器，仍需按应用要求设置参数、配置和端口。",
      check:
        "把构建文件、镜像、运行实例分别写在三列。标出同一镜像第二次启动时哪些工作可以复用。",
      sources: [
        {
          title: "运行镜像",
          url: "https://docs.docker.com/reference/cli/docker/container/run/",
        },
      ],
    },
  ],
  [
    "read-x-containers-0120",
    {
      kind: "控制平面不等于控制器管理器",
      text: "kube-controller-manager 运行许多控制器，调度器独立负责为待调度 Pod 选择节点。控制平面还包括 API Server 等组件。节点上的 kubelet 协调容器运行。",
      check:
        "把“创建副本”“决定在哪台机器跑”“真正启动”“是否接收流量”分开，每项找一个负责者和可见结果。",
      sources: [
        {
          title: "Kubernetes 组件",
          url: "https://kubernetes.io/docs/concepts/architecture/",
        },
        {
          title: "Pod",
          url: "https://kubernetes.io/docs/concepts/workloads/pods/",
        },
      ],
    },
  ],
  [
    "read-x-containers-0136",
    {
      kind: "编排对象与运行时分开",
      text: "Kubernetes 调度 Pod，经 CRI 连接支持该接口的运行时。能使用由 Docker 工具构建的兼容镜像，不代表每个节点都要依赖 Docker Engine。",
      check:
        "一份 Pod 有主容器和辅助容器，部署三份，数一数独立调度单位和容器数。分别是三份 Pod、六个容器。",
      sources: [
        {
          title: "容器运行时",
          url: "https://kubernetes.io/docs/setup/production-environment/container-runtimes/",
        },
        {
          title: "Pod",
          url: "https://kubernetes.io/docs/concepts/workloads/pods/",
        },
      ],
    },
  ],
  [
    "read-x-containers-0148",
    {
      kind: "选型依据要看实际维护范围",
      text: "Docker 文档仍提供 Engine 的 Swarm 模式。不能把某条企业产品线的历史消息扩大成所有 Swarm 部署已失效。Kubernetes 节点需要合适的 CRI 运行时，单个底层执行工具与完整 CRI 接口也要分清。",
      check:
        "列出要维护的机器数量、故障后是否需要自动恢复、发布流程和团队能力，再比较需要的层次。",
      sources: [
        { title: "Swarm 模式", url: "https://docs.docker.com/engine/swarm/" },
        {
          title: "CRI",
          url: "https://kubernetes.io/docs/concepts/containers/cri/",
        },
        {
          title: "运行时",
          url: "https://kubernetes.io/docs/setup/production-environment/container-runtimes/",
        },
      ],
    },
  ],
  [
    "read-j-kafka-delivery-0019",
    {
      kind: "先固定消费模式",
      text: "普通消费组通过订阅分配分区，同组当前持有该分区的消费者负责读取。另一个组有自己的进度。即使分配没有重叠，失败重放仍可使同一事件被再次处理。",
      check:
        "用两个分区、三个普通组员画分工，再加一个独立消费组，核对每组记录的位置。",
      sources: [
        {
          title: "消费位置",
          url: "https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html",
        },
      ],
    },
  ],
  [
    "read-j-kafka-delivery-0037",
    {
      kind: "一次性的保证要划定范围",
      text: "Kafka 内的事务可以协调消费位点和写到其他 Kafka 主题的输出。写外部数据库、发通知或业务侧重试还需要接收方与存储协议配合，不能直接靠消息系统名字保证只发生一次。",
      check:
        "以一次保存后发通知为例，分别标记发送确认、业务结果和消费进度，观察哪些失败会触发重放。",
      sources: [
        {
          title: "Kafka 设计",
          url: "https://kafka.apache.org/41/design/design/",
        },
      ],
    },
  ],
  [
    "read-j-kafka-delivery-0059",
    {
      kind: "4.1 的默认 acks 是 all",
      text: "Kafka 4.1 Java 生产者默认 acks=all，等待当前同步副本集。不能把所有已分配副本和同步集合画等号。没有冲突设置时默认启用幂等，它对生产者重试的保证也不自动覆盖业务的新一次发送。",
      check:
        "用 4.1.2 的双副本实验。两份同步时写入成功，一份离开同步集合后，满足不了两份的有效门槛，写入被拒。",
      sources: [
        {
          title: "生产者设置",
          url: "https://kafka.apache.org/41/configuration/producer-configs/",
        },
        {
          title: "Broker 设置",
          url: "https://kafka.apache.org/41/configuration/broker-configs/",
        },
        {
          title: "实际门槛",
          url: "https://github.com/apache/kafka/blob/4.1.2/core/src/main/scala/kafka/cluster/Partition.scala#L359-L361",
        },
      ],
    },
  ],
  [
    "read-j-kafka-delivery-0089",
    {
      kind: "生产者设置不控制 Broker 每笔刷盘",
      text: "不要把旧 producer.type 当成持久化开关。4.1 的写入确认、分区副本同步、操作系统页缓存和刷盘设置分属不同环节。单台未落盘也不足以推断其他副本的内容。",
      check:
        "给同一条记录分别记下写入响应、各同步副本与介质状态，列出只丢一台和同时丢所有未落盘副本的不同后果。",
      sources: [
        {
          title: "Broker 设置",
          url: "https://kafka.apache.org/41/configuration/broker-configs/",
        },
        {
          title: "生产者设置",
          url: "https://kafka.apache.org/41/configuration/producer-configs/",
        },
        {
          title: "Kafka 设计",
          url: "https://kafka.apache.org/41/design/design/",
        },
      ],
    },
  ],
  [
    "read-j-kafka-delivery-0107",
    {
      kind: "默认恢复跳过，不等于物理删除",
      text: "位点是消费组在该分区保存的恢复位置。提前提交可能导致正常重启略过一项未完成工作。只要记录还在保留期内且仍存在，就可能重新定位读取，需防止重复业务。",
      check:
        "在 Replay.java 中把首次读完就提交，再重建消费者，预期第二次拿到 e8。换一个没有进度的组还可读到 e7。",
      sources: [
        {
          title: "消费位置",
          url: "https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html",
        },
        {
          title: "主题设置",
          url: "https://kafka.apache.org/41/configuration/topic-configs/",
        },
      ],
    },
  ],
  [
    "read-j-kafka-perf-0026",
    {
      kind: "一个分区可以有多个日志段",
      text: "记录一般追加到活动段末尾，保留或压缩策略可以清理旧内容。进度按消费组和主题分区保存。机械硬盘的寻道示意也不能直接代表所有存储设备。",
      check:
        "分区 0 和分区 1 各有偏移量 0。给同一个组画两格独立的位置，再判断它从哪一格恢复。",
      sources: [
        {
          title: "主题设置",
          url: "https://kafka.apache.org/41/configuration/topic-configs/",
        },
        {
          title: "消费位置",
          url: "https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html",
        },
        {
          title: "Kafka 设计",
          url: "https://kafka.apache.org/41/design/design/",
        },
      ],
    },
  ],
  [
    "read-j-kafka-perf-0072",
    {
      kind: "分开看索引映射、正文追加和持久化",
      text: "Kafka 4.1.2 索引可用内存映射，日志记录追加可沿 FileRecords 看到写文件通道。操作系统可自行回写，不能说只有应用调用 flush 才有落盘机会。旧生产者参数不能决定 Broker 刷盘。",
      check:
        "沿一条记录指出负责缩小搜索范围的索引、承载数据的文件、系统页缓存和副本确认，别把它们归为一个动作。",
      sources: [
        {
          title: "日志写入",
          url: "https://github.com/apache/kafka/blob/4.1.2/clients/src/main/java/org/apache/kafka/common/record/FileRecords.java",
        },
        {
          title: "索引实现",
          url: "https://github.com/apache/kafka/blob/4.1.2/storage/src/main/java/org/apache/kafka/storage/internals/log/AbstractIndex.java",
        },
        {
          title: "Broker 设置",
          url: "https://kafka.apache.org/41/configuration/broker-configs/",
        },
        {
          title: "Kafka 设计",
          url: "https://kafka.apache.org/41/design/design/",
        },
      ],
    },
  ],
  [
    "read-j-kafka-perf-0086",
    {
      kind: "零拷贝不能保证固定提速",
      text: "文件到网络可用的快速路径随系统、加密、缓存命中及实现变化。零拷贝通常强调减少经用户空间中转的数据复制，无法普遍承诺固定次数或固定的耗时降幅。",
      check:
        "同样数据和环境下，记录发送字节数、延迟、处理器占用与是否加密。只有同等条件才有可比性。",
      sources: [
        {
          title: "Kafka 设计",
          url: "https://kafka.apache.org/41/design/design/",
        },
        {
          title: "文件通道",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/channels/FileChannel.html",
        },
      ],
    },
  ],
  [
    "read-j-kafka-perf-0126",
    {
      kind: "读取按分区位置与批次，单位也要重算",
      text: "拉取数据通常按分区位置、批次与字节限制进行，不是每次传完整日志文件。100 万条若正好一秒传完，速率是每秒 100 万条。只知 10 MB/s 还不能确定条数，更不能推断完成多少业务。",
      check:
        "每条 100 字节、每秒 10 MB 有效负载，按十进制忽略压缩和开销，得到每秒 10 万条。再把每条改成 1,000 字节，变为 1 万条。",
      sources: [
        {
          title: "消费者设置",
          url: "https://kafka.apache.org/41/configuration/consumer-configs/",
        },
        {
          title: "生产者设置",
          url: "https://kafka.apache.org/41/configuration/producer-configs/",
        },
        {
          title: "Kafka 设计",
          url: "https://kafka.apache.org/41/design/design/",
        },
      ],
    },
  ],
  [
    "read-j-kafka-perf-0136",
    {
      kind: "把提速因素逐项验证",
      text: "顺序追加、缓存命中、批量收发与压缩、减少中转复制都有适用条件。不能把索引映射概括成全部日志写入，也不能假设每次拉取都会收到整份文件。",
      check:
        "固定分区、复制和消息大小，只改变批次等待。一起记录每秒完成数以及尾部延迟。",
      sources: [
        {
          title: "Kafka 设计",
          url: "https://kafka.apache.org/41/design/design/",
        },
        {
          title: "消费者设置",
          url: "https://kafka.apache.org/41/configuration/consumer-configs/",
        },
        {
          title: "日志写入",
          url: "https://github.com/apache/kafka/blob/4.1.2/clients/src/main/java/org/apache/kafka/common/record/FileRecords.java",
        },
      ],
    },
  ],
  [
    "read-j-redis-core-0109",
    {
      kind: "先区分值、内部编码和命令",
      text: "常见的五种类型并非完整清单，还有带消息编号的 Stream 等。512 MB 在这里是字符串值的常见默认上限。集合也可用紧凑编码，不能据类型名称断定内部永远用哈希表。",
      check:
        "运行 structures.py，观察同为 set 的三种编码。再给有序集合里已有的 A 更新分数，人数不增加。",
      sources: [
        {
          title: "字符串",
          url: "https://redis.io/docs/latest/develop/data-types/strings/",
        },
        {
          title: "内部编码",
          url: "https://redis.io/docs/latest/commands/object-encoding/",
        },
        {
          title: "示例配置",
          url: "https://github.com/redis/redis/blob/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-j-redis-core-0583",
    {
      kind: "过期不按固定毫秒承诺回收",
      text: "过期按期限判定。主动过期检查受调度、采样和时间预算影响，访问时也可能检查。不要推断每个键到期 100 毫秒内必已释放内存。超过内存上限时的淘汰是另一种机制。",
      check:
        "同一轮比较一个有效期已过的键和一个未设置期限的键。分别查剩余期限、过期计数和淘汰计数。",
      sources: [
        { title: "过期", url: "https://redis.io/docs/latest/commands/expire/" },
        {
          title: "主动检查",
          url: "https://github.com/redis/redis/blob/7.2.17/src/expire.c",
        },
        {
          title: "淘汰",
          url: "https://redis.io/docs/latest/develop/reference/eviction/",
        },
      ],
    },
  ],
  [
    "read-j-redis-core-0493",
    {
      kind: "内存上限与拒绝范围",
      text: "在常见 64 位配置中 maxmemory 为 0 表示没有显式数据集内存上限，不会替你预留系统空间。noeviction 在超限时拒绝部分需要额外内存的命令。近似 LRU 还会维护候选池，不能当成每次恰好只比较五个键。",
      check:
        "找出实际内存限制、策略和候选范围。若全是无期限键，volatile 类策略可能找不到可淘汰对象。",
      sources: [
        {
          title: "淘汰",
          url: "https://redis.io/docs/latest/develop/reference/eviction/",
        },
        {
          title: "示例配置",
          url: "https://github.com/redis/redis/blob/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-j-redis-core-0308",
    {
      kind: "恢复不能依赖自动回退",
      text: "Redis 7 起的 AOF 可以由多份文件及清单组成。7.2.17 启动时开了 AOF，日志不存在也不能断定会自动改读独立 RDB。持久化方式、文件完整性和配置要一起核对。",
      check:
        "运行 snapshot.py。给两个临时目录放入同一份快照但不放日志，关闭 AOF 得 1，启用得 0，两数表示键是否存在。",
      sources: [
        {
          title: "持久化",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
        {
          title: "7.2.17 启动分支",
          url: "https://github.com/redis/redis/blob/7.2.17/src/server.c#L6771-L6796",
        },
      ],
    },
  ],
  [
    "read-j-redis-core-0613",
    {
      kind: "查不到缓存和缓存故障分开",
      text: "正常未命中后能从数据库查到数据，不能据此判为穿透。由组件代读不保证它故障后一定可回源。同步更新后端也要处理部分失败，不能只靠模式名称保证两份数据永远一致。",
      check:
        "分别让缓存未命中、缓存连接失败和后端加载超时，写清每次是否还能回源、允许几次、失败向谁报告。",
      sources: [
        {
          title: "旁路缓存",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside",
        },
        {
          title: "缓存读写方式",
          url: "https://docs.oracle.com/en/middleware/fusion-middleware/coherence/14.1.2/develop-applications/caching-data-sources.html",
        },
      ],
    },
  ],
  [
    "read-j-redis-core-0708",
    {
      kind: "过滤范围和降级边界",
      text: "标准布隆过滤器的判断针对正确加入且未破坏的集合。数据库里已新增但尚未同步到过滤器的记录可能被错误挡下。只对允许陈旧或缺省的内容降级，不能把授权与写入失败掩盖成成功。",
      check:
        "在纸上分别画出新增前、源库已写入、过滤器已更新三时刻。第二段需要同步或回查策略。",
      sources: [
        {
          title: "布隆过滤器",
          url: "https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/",
        },
        {
          title: "旁路缓存",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside",
        },
      ],
    },
  ],
  [
    "read-j-redis-core-0864",
    {
      kind: "判故障、授权和副本排序分开",
      text: "Sentinel 的 quorum 用于判断客观下线。真正切换还要取得授权，至少需要多数同意，配置更高门槛时还要满足它。选副本先看资格，replica-priority 为 0 不提升，其他条件合格时较小的正数优先。",
      check:
        "五个哨兵设置 quorum=2，只有两个能通信，即使能判故障也没有三票。两个合格副本的优先级为 10 和 100 时，先看 10。",
      sources: [
        {
          title: "Sentinel",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/",
        },
      ],
    },
  ],
  [
    "read-j-redis-core-1026",
    {
      kind: "先改用隔离练习，分开验收复制与切换",
      text: "旧配置不适合原样复制到联网机器。保留保护与认证，限制监听范围，不公开数据库或哨兵端口。要验证自动切换，还要确认多数授权、新主可服务、客户端能发现新地址与数据状态。",
      check:
        "先用 copies.py 在回环地址验证两份复制。它只验证主从与确认数，没有启动哨兵，不能拿这次结果证明选主成功。",
      sources: [
        {
          title: "Redis 访问范围",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/security/",
        },
        {
          title: "Sentinel",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/",
        },
        {
          title: "Docker 端口发布",
          url: "https://docs.docker.com/engine/network/port-publishing/",
        },
      ],
    },
  ],
  [
    "read-j-redis-types-0024",
    {
      kind: "类型范围与实际容量",
      text: "五类是起步样例。512 MB 指这里字符串值的通常上限，按字节计，实际还应核对协议配置、内存开销和合理的单次传输量。",
      check: "对比同样一个字符的 A 和书，采用 UTF-8 时分别是 1 和 3 字节。",
      sources: [
        {
          title: "字符串值",
          url: "https://redis.io/docs/latest/develop/data-types/strings/",
        },
        {
          title: "示例配置",
          url: "https://github.com/redis/redis/blob/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-j-redis-types-0064",
    {
      kind: "集合有多种内部表示",
      text: "在 Redis 7.2 的常见配置下，小整数集合可以是 intset，短文本小集合可以是 listpack，长成员会让编码发生变化。一次提交 N 个成员，也不能把总成本记成单个成员的成本。",
      check:
        "对照 structures.py 的三次 OBJECT ENCODING 输出，再核对 TYPE 仍为 set。",
      sources: [
        {
          title: "编码",
          url: "https://redis.io/docs/latest/commands/object-encoding/",
        },
        { title: "SADD", url: "https://redis.io/docs/latest/commands/sadd/" },
        {
          title: "示例配置",
          url: "https://github.com/redis/redis/blob/7.2.17/redis.conf",
        },
      ],
    },
  ],
  [
    "read-j-redis-persistence-0024",
    {
      kind: "重启后丢多少取决于已保存状态",
      text: "进程内存随退出而丢失。重新启动能否找回某次写入，还要看保存到了哪一笔、选择了哪些文件以及是否有其他权威存储。",
      check:
        "运行 lab.py --restart。三轮关停前都是 3，重启后分别为缺失、1 和 3。",
      sources: [
        {
          title: "持久化",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
      ],
    },
  ],
  [
    "read-j-redis-persistence-0039",
    {
      kind: "启动后台保存不代表已经成功",
      text: "SAVE 在当前进程同步完成。BGSAVE 也能手工发起，通常先返回后台保存已启动，之后才知道是否成功。检查实际配置、最后成功时间、运行状态与生成文件。",
      check:
        "先把“请求被接受”和“已经能恢复新值”拆开。在临时副本上重启并读回指定键才能验证恢复结果。",
      sources: [
        {
          title: "BGSAVE",
          url: "https://redis.io/docs/latest/commands/bgsave/",
        },
        {
          title: "持久化",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
      ],
    },
  ],
  [
    "read-j-redis-persistence-0080",
    {
      kind: "Redis 7 的 AOF 清单与加载条件",
      text: "Redis 7 起，AOF 可包含清单、基础文件和增量文件。7.2.17 启动时开启 AOF 走日志加载分支。缺少日志时，不应假设会自动加载单独放置的 dump.rdb。末尾截断和内部损坏也可能得到不同处置。",
      check:
        "先在无业务数据的 notes-redis 中运行 snapshot.py。只复制独立快照的 AOF 组中，EXISTS page 返回 0。",
      sources: [
        {
          title: "持久化",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
        {
          title: "7.2.17 启动分支",
          url: "https://github.com/redis/redis/blob/7.2.17/src/server.c#L6771-L6796",
        },
      ],
    },
  ],
  [
    "read-j-redis-persistence-0148",
    {
      kind: "比较持久化方案先固定条件",
      text: "文件大小、恢复耗时、写入成本和兼容性要绑定版本、数据、重写与刷盘配置核对。误删除也会进入日志或后续快照。不要以为打开日志就自动获得任意时刻的备份。",
      check:
        "给同一条记录标快照时刻、最后可靠写入和误删时刻。用保留下来的独立副本核对能否取回目标版本。",
      sources: [
        {
          title: "持久化",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
      ],
    },
  ],
  [
    "read-j-redis-transaction-0093",
    {
      kind: "EXEC 有执行前条件",
      text: "排队时发现错误，整组可能被拒绝。被监视的键出现冲突，执行也可能被放弃。执行阶段的类型错误又是另一种结果。客户端没收到回复时，还要区分尚未发送和已经发出但回包丢失。",
      check:
        "在临时库分别试缺参数、类型不符和另一个客户端改键。对照 EXEC 的回复与最终读取。",
      sources: [
        {
          title: "事务",
          url: "https://redis.io/docs/latest/develop/using-commands/transactions/",
        },
      ],
    },
  ],
  [
    "read-j-redis-consistency-0020",
    {
      kind: "普通未命中和穿透要区分",
      text: "第一次请求一条已存在的记录，缓存没有而数据库查得到，属于正常未命中。故障分类里的穿透强调请求连数据源中也不存在的记录并持续造成回源。",
      check:
        "同时记录缓存是否命中与源库查询结果。一次源库超时也不能当成确定不存在。",
      sources: [
        {
          title: "旁路缓存",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside",
        },
      ],
    },
  ],
  [
    "read-j-redis-consistency-0040",
    {
      kind: "过期时间不能保证刚写完就读到新值",
      text: "旧读可能在新提交和失效之后才回填。有效期能限制这份旧副本的留存时间，无法消除当下的读取窗口，也不能仅凭速度差断言发生概率。",
      check:
        "运行 cache.py。数据源已是 new 而缓存仍为 old。再看带版本检查的旧回填是否被接受。",
      sources: [
        {
          title: "旁路缓存",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside",
        },
      ],
    },
  ],
  [
    "read-j-redis-consistency-0102",
    {
      kind: "代读和故障回退是两种约定",
      text: "读穿式加载描述谁负责未命中时读取数据源。组件不可达、后端不可达、记录不存在要分开处理。能不能绕过组件回源，取决于客户端路径与后端容量。",
      check:
        "把缓存服务不可达与正常查不到记录分别画一次。检查第二次请求会落到哪一层。",
      sources: [
        {
          title: "缓存读写方式",
          url: "https://docs.oracle.com/en/middleware/fusion-middleware/coherence/14.1.2/develop-applications/caching-data-sources.html",
        },
        {
          title: "旁路缓存",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside",
        },
      ],
    },
  ],
  [
    "read-j-redis-consistency-0116",
    {
      kind: "同步写后端要说明失败顺序",
      text: "直写通常会等待后端写入结果。若存在外部写入、多份缓存、部分失败或超时，需要说明提交边界、失效和修复机制，不能只凭直写就承诺强一致。",
      check:
        "后端已保存但回复丢失时，客户端如何识别重试？哪些读取仍可能遇到旧值？按系统约定逐项核对。",
      sources: [
        {
          title: "缓存读写方式",
          url: "https://docs.oracle.com/en/middleware/fusion-middleware/coherence/14.1.2/develop-applications/caching-data-sources.html",
        },
      ],
    },
  ],
  [
    "read-j-redis-failures-0026",
    {
      kind: "过滤器只代表已纳入的数据",
      text: "对已经正确加入的集合，布隆过滤器可能误判为存在。若过滤器滞后于数据源，拒绝结果不能代表当前数据库。空结果缓存也要在新增时安排失效。",
      check:
        "先缓存一次编号 77 不存在，再新增 77。比较立即查询与主动清除旧空值后的查询。",
      sources: [
        {
          title: "布隆过滤器",
          url: "https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/",
        },
        {
          title: "旁路缓存",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside",
        },
      ],
    },
  ],
  [
    "read-j-redis-failures-0090",
    {
      kind: "不设到期时间仍可能丢缓存",
      text: "无期限键也可能被显式删除、按全体键策略淘汰，或因服务故障而不可用。分布式场景要先确定能承受多少次并行回源，再决定请求合并、限流或跨实例协调。",
      check:
        "两台机器各合并一个热点的读取，仍可能有两次回源。如果数据库承受得住，就先核对收益和复杂度。",
      sources: [
        {
          title: "淘汰",
          url: "https://redis.io/docs/latest/develop/reference/eviction/",
        },
        {
          title: "租约",
          url: "https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/",
        },
      ],
    },
  ],
  [
    "read-j-redis-failures-0122",
    {
      kind: "单键合并不能消除不同键的集中回源",
      text: "相同键的请求可以复用一次加载。但很多不同键一起失效，每个键即使只查一次，后端仍可能过载。还要估算不同键数量并给总回源量设置上限。",
      check:
        "12 个键各一次回源，在同一秒是 12 次。分成四组，在本课到期即读的假设下，峰值降到 3 次。",
      sources: [
        {
          title: "旁路缓存",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside",
        },
      ],
    },
  ],
  [
    "read-j-redis-incident-0055",
    {
      kind: "给每个键一把锁的局限",
      text: "合并同一键的加载减少重复工作，不能直接减少不同键各自的首次查询。错开失效也要结合实际访问时间和后端容量。",
      check:
        "看 cache.py 的分组结果。假设所有访问推迟到最后一组也已失效，重新算峰值，仍可能是 12。",
      sources: [
        {
          title: "旁路缓存",
          url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside",
        },
      ],
    },
  ],
  [
    "read-j-redis-replication-0033",
    {
      kind: "固定实验版本",
      text: "没有指定具体版本的镜像标签会变化。复现实验时记录 Redis 版本和镜像来源，需要严格可复现时另固定摘要。当前 notes-redis 例子验证的是 Redis 7.2.17。",
      check:
        "先在终端核对 redis-server 与 redis-cli 的版本。输出差异先记录，再查命令和配置是否一致。",
      sources: [
        {
          title: "镜像版本与摘要",
          url: "https://docs.docker.com/build/building/best-practices/#pin-base-image-versions",
        },
      ],
    },
  ],
  [
    "read-j-redis-replication-0041",
    {
      kind: "保留保护模式和访问限制",
      text: "不要直接照搬放宽监听和关闭保护的配置。练习只需要本机可达，保持认证，给每个进程单独的临时目录。复制也需要匹配的认证设置。",
      check:
        "改用 copies.py。只有主库在本机回环地址监听复制端口，两个副本不对外监听 TCP。",
      sources: [
        {
          title: "Redis 访问范围",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/security/",
        },
        {
          title: "复制",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/replication/",
        },
      ],
    },
  ],
  [
    "read-j-redis-replication-0056",
    {
      kind: "端口发布范围需要单独核对",
      text: "容器端口映射若未限制宿主机监听地址，可能对其他机器开放。容器间复制通常不需要把每个数据库端口都发布到宿主网络。",
      check:
        "先核对哪些进程需要相互访问。初学练习用 copies.py 的回环复制和独立本地套接字。",
      sources: [
        {
          title: "Docker 端口发布",
          url: "https://docs.docker.com/engine/network/port-publishing/",
        },
        {
          title: "Redis 访问范围",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/security/",
        },
      ],
    },
  ],
  [
    "read-j-redis-replication-0132",
    {
      kind: "用第二笔新值排除读到了旧数据",
      text: "默认复制是异步的。第一次恰好读到预期值，只能说明那次读到了该值，还要验证角色、连接状态、后续变更和复制进度。",
      check:
        "在同一个连接写 B 后要求两个确认，读取两个副本。停止一个再写 C，检查返回的确认数和实际保留的数据。",
      sources: [
        {
          title: "复制",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/replication/",
        },
        { title: "WAIT", url: "https://redis.io/docs/latest/commands/wait/" },
      ],
    },
  ],
  [
    "read-j-redis-replication-0152",
    {
      kind: "成功取决于环境和验证范围",
      text: "版本、配置、端口占用、目录权限和连接状态都会影响复现。副本能读到更新不等于已有自动故障转移，更不等于具备独立备份。",
      check: "分别列出可以观察到的副本、确认数量与仍未验证的选主、断电恢复。",
      sources: [
        {
          title: "复制",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/replication/",
        },
        {
          title: "Sentinel",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/",
        },
      ],
    },
  ],
  [
    "read-j-redis-lock-0071",
    {
      kind: "库存检查与扣减必须一起保护",
      text: "分开读取、比较、扣减会留下交错窗口。即使过期持有者没有误删后来的租约，它自己的旧写入也可能继续到达。",
      check:
        "剩余 1，两个请求各自都读到 1，先后各确认一单就超出了可用量。把条件和扣减交给权威存储一起执行，再检查实际影响行数。",
      sources: [
        {
          title: "租约",
          url: "https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/",
        },
        {
          title: "Redis 事务",
          url: "https://redis.io/docs/latest/develop/using-commands/transactions/",
        },
      ],
    },
  ],
  [
    "read-j-threads-0044",
    {
      kind: "可见性用同一标记的写读解释",
      text: "volatile 的保证来自内存模型。对同一字段的写和后续的读之间存在先行发生关系，不要求每次都直接访问物理主存。复合更新也不会因此合成一步。",
      check: "运行 Lost.java，看两个人都读到 0，分步写只得 1，原子自增得 2。",
      sources: [
        {
          title: "JLS 17.4",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4",
        },
      ],
    },
  ],
  [
    "read-j-threads-0166",
    {
      kind: "先区分线程种类和瓶颈",
      text: "创建系统线程的成本不能直接套给 JDK 21 的虚拟线程。大量等待和大量运算的瓶颈也不同。CAS 循环可能反复占用 CPU，不能承诺会减少调度切换。",
      check:
        "对同样一百个任务，分别记录工作时长、等待时长和完成数。先确定时间花在哪里。",
      sources: [
        {
          title: "JDK 21 线程",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html",
        },
        {
          title: "原子整数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html",
        },
      ],
    },
  ],
  [
    "read-j-jmm-0080",
    {
      kind: "关掉重排也可能丢更新",
      text: "两人依程序顺序各做读、加一、写回，仍能交错为先读两次再写两次。仅仅禁止重排序不足以保证这个更新不可分割。",
      check:
        "用 4 作初值，两人都读 4，依次各写 5。若要得到 6，指出哪三步必须共同保护。",
      sources: [
        {
          title: "JLS 17.4",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4",
        },
        {
          title: "原子整数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html",
        },
      ],
    },
  ],
  [
    "read-j-jmm-0094",
    {
      kind: "内存模型的适用对象",
      text: "JLS 17.4 讨论线程之间共享的字段和数组元素等。局部变量与方法参数本身不在线程间共享，但它们可以指向同一对象。文中八个动作是旧式教学模型，不能按它们直接推断 JDK 21 的机器步骤。",
      check:
        "画两个方法各自的局部引用都指向同一数组，再看两次修改同一格是否有同步保护。",
      sources: [
        {
          title: "JLS 17.4",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4",
        },
      ],
    },
  ],
  [
    "read-j-jmm-0138",
    {
      kind: "复习以现行规则为准",
      text: "用程序顺序、同一监视器的释放和后续获取、同一 volatile 字段的写读、启动与结束等待来推导顺序。不要把八个旧动作当成当前规范要求背诵的操作清单。",
      check:
        "甲先写数据后置标记，乙先读到这次标记再读数据。交换甲的两步后还能保证数据已写好吗？不能。",
      sources: [
        {
          title: "JLS 17.4",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4",
        },
      ],
    },
  ],
  [
    "read-j-locks-0049",
    {
      kind: "Lock 接口不等于独占",
      text: "读写锁管理一对锁。读锁本身也实现 Lock，可让多名读者共享。写锁通常独占。持有读锁时不应修改受保护数据，这靠访问约定保证，并不会冻结 Java 对象。",
      check:
        "运行 Locks.java。主线程持读锁时，另一条线程可以取得读锁，试写失败。",
      sources: [
        {
          title: "Lock 接口",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Lock.html",
        },
        {
          title: "可重入读写锁",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantReadWriteLock.html",
        },
      ],
    },
  ],
  [
    "read-j-locks-0068",
    {
      kind: "写入可见和写者优先分开判断",
      text: "写锁释放后再成功取得相应读锁，要能看到先前受保护的写入。读者和写者都在排队时谁先获得锁，则取决于具体实现和公平设置。不能笼统认定写锁优先。",
      check:
        "分别回答“上一笔写入能否看到”和“下一位必定是谁”，并指出第二问还缺什么条件。",
      sources: [
        {
          title: "读写锁接口",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReadWriteLock.html",
        },
        {
          title: "可重入读写锁",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantReadWriteLock.html",
        },
      ],
    },
  ],
  [
    "read-j-locks-0106",
    {
      kind: "公平不保证每次都按到达顺序执行",
      text: "ReentrantLock 的公平选项在竞争时偏向等待较久的线程。无时限的 tryLock 仍可在锁可用时取得锁。操作系统的调度也不由这个参数决定。",
      check:
        "先分清请求、取得锁、真正记录业务输出三个时刻。看到输出顺序不同，不能单凭它判定锁配置。",
      sources: [
        {
          title: "重入锁",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html",
        },
      ],
    },
  ],
  [
    "read-j-locks-0137",
    {
      kind: "重入仍要对应释放",
      text: "同一线程再取得自己持有的锁时无需等自己，但仍增加一层持有。对显式重入锁，每次成功获取都要对应一次释放。多把锁之间仍可能形成等待环。",
      check: "运行 Locks.java，观察同一写锁持有层数从 2 到 1 再到 0。",
      sources: [
        {
          title: "重入锁",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html",
        },
        {
          title: "可重入读写锁",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantReadWriteLock.html",
        },
      ],
    },
  ],
  [
    "read-j-locks-0161",
    {
      kind: "失败返回和持续重试是两步",
      text: "调用一次普通 compareAndSet，预期不匹配时返回 false。循环由调用者或特定更新操作决定。重试不等同于占有互斥锁，也不能把某个版本的实现方式当成所有版本的固定次数。",
      check:
        "把当前值设成 9，期望 8，试写 10。只调用一次时得到 false，值仍为 9。",
      sources: [
        {
          title: "原子整数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html",
        },
      ],
    },
  ],
  [
    "read-j-locks-0188",
    {
      kind: "类名与分段版本",
      text: "正确名称是 ConcurrentHashMap。固定 Segment 是早期实现思路。OpenJDK 21u 的更新会按具体位置和状态处理，源码里还有为兼容旧序列化形式保留的结构。",
      check:
        "在当前源码里分别查看 putVal 与兼容序列化的段定义。再用 Totals.java 对比单键 merge 和两次分开的读写。",
      sources: [
        {
          title: "并发映射",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html",
        },
        {
          title: "OpenJDK 21u 实现",
          url: "https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java",
        },
      ],
    },
  ],
  [
    "read-j-locks-0226",
    {
      kind: "局部引用也能指向共享对象",
      text: "方法里的局部引用只归这次调用使用，其指向的对象仍可能被其他线程访问。锁消除需要编译器证明相应的优化安全，不能凭代码中出现局部变量就断定一定消除。",
      check:
        "对照方法内新建并仅在本次使用的容器，以及两条线程传入的同一容器。分别标出谁能访问内容。",
      sources: [
        {
          title: "JLS 17.4",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4",
        },
        {
          title: "HotSpot 优化",
          url: "https://docs.oracle.com/en/java/javase/21/vm/java-hotspot-virtual-machine-performance-enhancements.html",
        },
      ],
    },
  ],
  [
    "read-j-cas-0058",
    {
      kind: "原子语义和机器实现分开",
      text: "Java 强 CAS 对观察者提供不可分割的条件更新。不同处理器和虚拟机可以有不同实现。不能从 Java 方法推出一定只有一条不可中断的机器指令，或每次都要调用操作系统。",
      check:
        "按 API 写出成功与失败各自的返回值和变量终值，再说明具体机器指令需要哪些平台信息。",
      sources: [
        {
          title: "访问模式",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/invoke/VarHandle.html",
        },
        {
          title: "原子整数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html",
        },
      ],
    },
  ],
  [
    "read-j-cas-0090",
    {
      kind: "一次换掉引用才覆盖整份状态",
      text: "只把多个字段塞进一个对象不足以让分别修改变得原子。可以让读者只读一次引用，写者构建一份新的不可变状态，再原子替换旧引用。",
      check:
        "检查 CAS 失败的路径。若旧对象已被直接修改，其他持有者早能看到这个修改。",
      sources: [
        {
          title: "原子引用",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicReference.html",
        },
        {
          title: "带版本的引用",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicStampedReference.html",
        },
      ],
    },
  ],
  [
    "read-j-cas-0124",
    {
      kind: "CAS 只说明比较与条件更新",
      text: "从 Java 层判断预期匹配时是否整体更新、失败时返回什么，再判断调用方如何重试。平台的实际指令与内存顺序要按具体实现和访问模式核实。",
      check:
        "尝试 A 到 B 再回到同一 A。只比较对象会通过，连同递增版本检查才能辨别旧请求。",
      sources: [
        {
          title: "访问模式",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/invoke/VarHandle.html",
        },
        {
          title: "带版本的引用",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicStampedReference.html",
        },
      ],
    },
  ],
  [
    "read-j-atomic-0016",
    {
      kind: "先找谁能触及同一份可变数据",
      text: "局部引用本身归当前调用，但它可以指向共享对象。堆上的对象也可能只在一条线程使用，或者构造完就不再修改。线程安全要看并发使用时能否维持约定。",
      check:
        "把同一个列表传给两个方法，各自只使用局部参数修改它。画图后指出两个参数指向的对象数量。",
      sources: [
        {
          title: "JLS 17.4",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4",
        },
      ],
    },
  ],
  [
    "read-j-atomic-0030",
    {
      kind: "不要把全部原子类归为一种内部实现",
      text: "面向使用者的保证来自每种公开方法。具体实现随类和版本变化，例如 OpenJDK 21u 的 AtomicStampedReference 使用 VarHandle。内部实现类也不应当成日常调用入口。",
      check:
        "对比 AtomicInteger 和带版本的引用，先标出各自一次更新保护哪些数据，再读实现。",
      sources: [
        {
          title: "原子整数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html",
        },
        {
          title: "带版本引用的实现",
          url: "https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/util/concurrent/atomic/AtomicStampedReference.java",
        },
      ],
    },
  ],
  [
    "read-j-atomic-0045",
    {
      kind: "同一把锁已经提供可见性",
      text: "如果所有读取和更新都遵循同一监视器约定，释放和后续加锁已经有可见性保证。不要为了可见性机械叠加 volatile。若有人不按约定读，要重新审查整个协议。",
      check:
        "只给计数加 volatile 后运行拆分更新实验，仍可能丢一次。对比用同一把锁覆盖读改写。",
      sources: [
        {
          title: "JLS 17.4",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4",
        },
      ],
    },
  ],
  [
    "read-j-atomic-0104",
    {
      kind: "值相同不代表从未变过",
      text: "强 CAS 只比较当下值和期望值。中间若先变再恢复，比较仍可能成功。再区分单次比较失败和外层算法循环重试。",
      check:
        "运行 Version.java。原引用更新成功，旧版本更新失败，按新版本重新决定后成功。",
      sources: [
        {
          title: "原子整数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html",
        },
        {
          title: "带版本的引用",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicStampedReference.html",
        },
      ],
    },
  ],
  [
    "read-j-atomic-0203",
    {
      kind: "先区分统计量和精确编号",
      text: "竞争激烈时 LongAdder 可能提高统计吞吐，也有额外空间成本。更新还在发生时 sum 不提供某一时刻的原子快照。需要每次更新交出唯一递增值时，不能简单替换。",
      check:
        "等两个任务都完成再求和得 2。另问并发中两人分别求和，能否把两次读数当成不同票号？没有这一保证。",
      sources: [
        {
          title: "LongAdder",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html",
        },
        {
          title: "AtomicLong",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicLong.html",
        },
      ],
    },
  ],
  [
    "read-j-atomic-0207",
    {
      kind: "原子操作本身也有同步语义",
      text: "没有显式互斥锁不等于没有内存顺序保证。强 compareAndSet 的内存效果按 VarHandle 的对应方法判断。它也不保证多个独立变量组成的一整套业务操作不可分割。",
      check: "分别画两次原子写入之间允许出现的读取，再改成一次替换不可变记录。",
      sources: [
        {
          title: "访问模式",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/invoke/VarHandle.html",
        },
        {
          title: "原子引用",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicReference.html",
        },
      ],
    },
  ],
  [
    "read-j-latch-0009",
    {
      kind: "倒数的是约定事件",
      text: "初始值应按需要收到多少次有效报到确定。它可以和线程数不同。一条线程能完成多项任务，一项任务也可能被错误地重复报到。",
      check:
        "用一条工作线程执行三项，初始值为 3。每项结束只报到一次，确认最后谁负责检查结果。",
      sources: [
        {
          title: "倒计数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CountDownLatch.html",
        },
      ],
    },
  ],
  [
    "read-j-latch-0023",
    {
      kind: "限时等待要检查返回值",
      text: "带超时的 await 返回 false 时表示时限内还没有等到零。工作并不会因等待超时自动取消。等待也可能因中断抛出异常。",
      check: "初值 1，先用零秒等待得到 false，报到一次后再等得到 true。",
      sources: [
        {
          title: "倒计数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CountDownLatch.html",
        },
      ],
    },
  ],
  [
    "read-j-latch-0065",
    {
      kind: "完成报到和业务成功要分别收集",
      text: "在 finally 中倒计数能覆盖发生异常的路径，归零仍不能证明每项业务成功。要收集 Future 结果或单独记录每项的成功和失败。",
      check: "看 Signals.java 的第二张票。计数归零时仍有一个失败，两项成功。",
      sources: [
        {
          title: "倒计数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CountDownLatch.html",
        },
        {
          title: "Future",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html",
        },
      ],
    },
  ],
  [
    "read-j-latch-0147",
    {
      kind: "一次性指不可复位",
      text: "计数归零后，再次调用 await 可以直接通过，继续 countDown 也不会变成负数。若还想让下一组任务重新等待，需要换一只门闩或选可重复协调的工具。",
      check: "计数从 1 减到 0，再连续等两次。两次都会通过，无法自动等下一轮。",
      sources: [
        {
          title: "倒计数",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CountDownLatch.html",
        },
      ],
    },
  ],
  [
    "read-j-threadlocal-0059",
    {
      kind: "小实验即可区分缺失和显式空值",
      text: "不要直接运行原文的大量分配示例。普通 ThreadLocal 在当前线程已有绑定且其值为 null 时，get 仍返回 null。没有绑定才会走初始化。两种情形可以用递增编号区分。",
      check:
        "只运行 LocalValues.java，依次观察 new1、null、new2，比较 set(null) 和 remove() 后的下一次 get。",
      sources: [
        {
          title: "线程局部值",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html",
        },
        {
          title: "OpenJDK 21u",
          url: "https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/lang/ThreadLocal.java",
        },
      ],
    },
  ],
  [
    "read-j-threadlocal-0171",
    {
      kind: "引用强弱没有给出回收倒计时",
      text: "当收集器确定对象已经弱可达，才按规则处理弱引用。不能承诺下一次任意范围回收就立刻释放指定对象。虚引用的 get 取不到对象，也不提供固定时刻的回收通知。",
      check:
        "沿线程、映射、条目、值画强引用路径。即使键已清掉，若值仍强可达，仍可能占用内存。",
      sources: [
        {
          title: "弱引用",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/WeakReference.html",
        },
        {
          title: "虚引用",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/PhantomReference.html",
        },
      ],
    },
  ],
  [
    "read-j-threadlocal-0208",
    {
      kind: "过期条目的清理有条件",
      text: "丢掉键的强引用不意味着值随即消失。访问别的条目时，清理也未必经过目标位置。反过来，线程终止且不再有其他引用时，数据可以变成可回收状态。",
      check:
        "把工作线程寿命与请求寿命分别画一条线。只在主线程调用 remove 无法清掉工作线程的绑定。",
      sources: [
        {
          title: "线程局部值",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html",
        },
        {
          title: "OpenJDK 21u",
          url: "https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/lang/ThreadLocal.java",
        },
      ],
    },
  ],
  [
    "read-j-threadlocal-0231",
    {
      kind: "每线程一份绑定不保证对象独享",
      text: "若两条线程分别把同一个可变列表放到各自的绑定，依旧在修改同一对象。请求级数据要在设置它的工作线程里收尾。临时覆盖调用方已有上下文时，还要考虑恢复原值。",
      check:
        "先让两条路径指向同一对象，再换成各自新建的对象。用引用关系解释哪些修改能传到另一边。",
      sources: [
        {
          title: "线程局部值",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html",
        },
        {
          title: "JLS 17.4",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4",
        },
      ],
    },
  ],
  [
    "read-j-annotation-0028",
    {
      kind: "区分编译检查和运行时读取",
      text: "看到注解，先找谁读取它、什么时候读。SOURCE 在编译后丢弃，CLASS 默认写入类文件但不要求运行时保留。需要用普通反射读取时，选 RUNTIME。标记自身也不会完成依赖注入。",
      check:
        "同一类上写一个自定义运行期标记和一个源码期标记。用 getAnnotation 分别查这两种，预期只取到前者。",
      sources: [
        {
          title: "保留策略",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/annotation/RetentionPolicy.html",
        },
      ],
    },
  ],
  [
    "read-j-annotation-0040",
    {
      kind: "继承、代理和返回值",
      text: "@Inherited 影响类上标记沿父类继承时的查找，不能让重写的方法或实现的接口自动带上标记。Spring 代理还要配置切面，让调用真正经过代理。环绕通知若声明 void，就无法把原方法的布尔结果交还调用方。",
      check:
        "分别画出外部通过代理调用和对象内部直接调用的路径。对需要返回值的通知，用 Object 接收并返回 proceed() 的结果。未取得锁要有明确失败结果，取得后也要按所有权和有效期处理释放。",
      sources: [
        {
          title: "Inherited",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/annotation/Inherited.html",
        },
        {
          title: "代理调用",
          url: "https://docs.spring.io/spring-framework/reference/core/aop/proxying.html",
        },
        {
          title: "环绕通知",
          url: "https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/advice.html",
        },
      ],
    },
  ],
  [
    "read-j-lambda-0019",
    {
      kind: "单参数的括号有条件",
      text: "只有一个由上下文推断类型的普通参数时可省参数括号。显式写类型、零参数、多个参数都需要括号。用花括号包起方法体后，要求返回值的路径也要写出 return。",
      check:
        "给 Function<String, Integer> 依次赋值 s -> s.length() 和 (String s) -> { return s.length(); }。第二个去掉参数括号将不能编译。",
      sources: [
        {
          title: "Lambda 参数",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.27.1",
        },
      ],
    },
  ],
  [
    "read-j-lambda-0077",
    {
      kind: "表格末行要用双冒号",
      text: '引用已有对象的实例方法时写 obj::method，使用点号和圆括号是立即调用。String::length 还需要有人传入字符串，"cat"::length 已经选定了接收者。',
      check:
        '运行 Actions.java，给前者传 "AB" 得 2，后者不传参数得 3。再换一组不等长字符串核对。',
      sources: [
        {
          title: "方法引用",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.13",
        },
      ],
    },
  ],
  [
    "read-j-java8-functions-0035",
    {
      kind: "怎样数抽象方法",
      text: "先排除默认实现、静态方法和与 Object 的 public 实例方法签名相符的声明。对普通非密封接口，还要把继承来的方法一起考虑。若可以由同一个合法实现满足全部剩余抽象要求，才可能作为函数式接口。",
      check:
        "声明一个只有 int size(String s) 的接口，再加 boolean equals(Object o) 仍能赋给 Lambda。继续加入 void reset() 就不能了。",
      sources: [
        {
          title: "函数式接口",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html#jls-9.8",
        },
      ],
    },
  ],
  [
    "read-j-java8-functions-0147",
    {
      kind: "无参数和无返回值要分开",
      text: "Supplier<T> 的 get() 接收零个参数，返回 T。void 用在方法的返回位置，表示没有交回结果。不要给 get 传入一个 void 或 null。",
      check:
        '把 "cat"::length 赋给 Supplier<Integer>，调用 get() 得到 3。再把打印动作赋给 Consumer<Integer>，它需要一个整数且不返回结果。',
      sources: [
        {
          title: "函数签名",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/function/package-summary.html",
        },
      ],
    },
  ],
  [
    "read-j-stream-0026",
    {
      kind: "流不会自动深拷贝",
      text: "filter 淘汰一个元素并没有从来源列表删除它。后续若拿到同一个可变对象，修改字段仍能通过原列表看见。也不要在处理普通集合的过程中增删来源中的元素。",
      check:
        "在 Values.java 中观察 [x!, y]。把追加动作移到新建的 StringBuilder 上，原列表会恢复为 [x, y]。",
      sources: [
        {
          title: "流和副作用",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/package-summary.html",
        },
      ],
    },
  ],
  [
    "read-j-stream-0031",
    {
      kind: "创建目录流后要关闭",
      text: "Files.list 会打开目录。把它放在 try-with-resources 的资源声明里并处理 IOException，即使只读第一项也要关闭。Guava 的不可变集合需要额外依赖。",
      check:
        "只练流的创建时，从 Stream.of(1, 2) 开始。换本地临时目录后，再指出哪一行负责打开、在哪个作用域退出时释放。",
      sources: [
        {
          title: "Files.list",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/file/Files.html#list(java.nio.file.Path)",
        },
      ],
    },
  ],
  [
    "read-j-stream-0078",
    {
      kind: "终止操作也可能没有返回值",
      text: "forEach 是终止操作，它执行动作，返回类型为 void。max 可能遇到空流，因此返回 Optional。一个流在一次终止操作后就不能再交给另一个终止操作。",
      check:
        "新建两个空的整数流。让第一个 forEach 打印，第二个用 max(Integer::compareTo).orElse(-1)。预期没有元素打印，第二次得到 -1。",
      sources: [
        {
          title: "Stream API",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Stream.html",
        },
      ],
    },
  ],
  [
    "read-j-optional-0134",
    {
      kind: "可能为空时要先用 ofNullable",
      text: "当参数为 null 时，Optional.of 会在构造这一步直接抛 NullPointerException。后面的 orElse、orElseGet 或 orElseThrow 都没有机会处理它。输入可能缺失时用 ofNullable，再决定缺失该怎么处理。",
      check:
        "运行 Values.java。第三行备用函数执行过两次。第四次构造改为 of(null)，计数仍为 2。若要区分异常位置，可在 orElseThrow 中指定不同的异常类型。",
      sources: [
        {
          title: "Optional 构造与取值",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Optional.html",
        },
      ],
    },
  ],
  [
    "read-j-functional-0019",
    {
      kind: "影响行数不等于提交成功",
      text: "普通 MyBatis 的无参 openSession() 默认不自动提交。insert 返回大于零只说明语句影响了行。使用本地 JDBC 事务时，成功要提交，失败要回滚，最后释放会话。",
      check:
        "运行 notes-mapper，分别记下写完即查、回滚另查、提交另查的结果。同样影响一行，只有提交后另开的会话还能读到这次写入。",
      sources: [
        {
          title: "MyBatis 会话",
          url: "https://mybatis.org/mybatis-3/zh_CN/java-api.html",
        },
      ],
    },
  ],
  [
    "read-j-functional-0086",
    {
      kind: "写操作误用了单条查询接口",
      text: "插入映射应走 insert 或对应映射器的写方法，按影响行数处理。把插入交给 selectOne 可能执行了 SQL 却返回 null，还可能干扰会话对写入状态的判断。抽取模板时要把提交、回滚和关闭的责任一同说清。",
      check:
        "先运行 notes-mapper，再按说明只在其临时 H2 库运行反例。用新会话对账。换成 Spring 管理的模板后交给 Spring 完成事务，别手工提交模板。",
      sources: [
        {
          title: "MyBatis 会话",
          url: "https://mybatis.org/mybatis-3/zh_CN/java-api.html",
        },
        {
          title: "Spring 事务",
          url: "https://mybatis.org/spring/transactions.html",
        },
        {
          title: "3.5.19 会话实现",
          url: "https://github.com/mybatis/mybatis-3/blob/mybatis-3.5.19/src/main/java/org/apache/ibatis/session/defaults/DefaultSqlSession.java",
        },
      ],
    },
  ],
  [
    "read-j-git-0346",
    {
      kind: "先区分索引和第一个提交",
      text: "暂存区记录准备提交的状态。初始化后，HEAD 可以先指向一个还没有提交的分支名。初始名能配置，也可以通过 git init -b main 指定。",
      check:
        "在一份新练习库首次提交前后分别运行 git status。分支名可以相同，但只有后者才有可打开的首个提交。",
      sources: [
        { title: "初始化", url: "https://git-scm.com/docs/git-init" },
        { title: "版本表示", url: "https://git-scm.com/docs/gitrevisions" },
      ],
    },
  ],
  [
    "read-j-git-0366",
    {
      kind: "主分支名属于项目约定",
      text: "初始分支名可以指定。远端默认分支、自己当前的分支和团队约定的合入目标也可能不同。不是每个试验分支都要合入一个固定名字。",
      check:
        "对照 git branch --show-current 与项目合入规则。练习库明确从 main 开始，不需要另外建立一个 master。",
      sources: [
        { title: "初始分支名", url: "https://git-scm.com/docs/git-init" },
        { title: "查看分支", url: "https://git-scm.com/docs/git-branch" },
      ],
    },
  ],
  [
    "read-j-git-0378",
    {
      kind: "HEAD 也能直接指向提交",
      text: "普通状态下 HEAD 通过当前分支指向提交。检出历史版本时可进入分离状态，此时没有当前分支名。首次提交前则还没有可供打开的提交。",
      check:
        "运行 history.py。切到 v1 时能读到 A，但 git branch --show-current 没有输出。要保留接下来的新工作，应从这个位置建立分支。",
      sources: [
        { title: "切换和分离", url: "https://git-scm.com/docs/git-switch" },
        { title: "引用解析", url: "https://git-scm.com/docs/gitrevisions" },
      ],
    },
  ],
  [
    "read-j-git-0389",
    {
      kind: "-u 与交互菜单是两种操作",
      text: "git add -u 直接更新已跟踪的修改与删除，不会先等待你在交互菜单中输入序号。按块选择可用 -p。在块选择里，a 和 d 影响当前文件中剩下的块，跳过暂存不会删除磁盘改动。",
      check:
        "运行 workspace.py。对比一个已跟踪文件和一个新文件，-u 过后用 git diff --cached --name-only 看实际选中了谁。",
      sources: [
        { title: "暂存与交互选项", url: "https://git-scm.com/docs/git-add" },
      ],
    },
  ],
  [
    "read-j-git-0447",
    {
      kind: "复用提交说明与修改上次提交要分清",
      text: "git commit -C HEAD 会复用指定提交的说明和作者信息，再以本次选中的内容创建提交。--amend 才是准备替代最新提交，也可能包含内容变化。",
      check:
        "运行 workspace.py。两条提交说明同为 start，但文件值已从 A 变为 C。用 git log -2 --oneline 检查是否确有两条记录。",
      sources: [
        { title: "提交时复用信息", url: "https://git-scm.com/docs/git-commit" },
      ],
    },
  ],
  [
    "read-j-git-0522",
    {
      kind: "本地跟踪记录和远端分支分开管理",
      text: "git branch -r 读取本地远程跟踪引用。配合 -d 删除的是这台机器上的跟踪记录。-D 是强制删除本地分支的选项，可能让尚未整合的工作失去分支引用。",
      check:
        "只观察 join.py 的临时仓库。移除本地记录后，交换仓库里的 main 仍然存在。再次 fetch 后记录重新出现。",
      sources: [
        { title: "分支选项", url: "https://git-scm.com/docs/git-branch" },
        {
          title: "查询远端引用",
          url: "https://git-scm.com/docs/git-ls-remote",
        },
      ],
    },
  ],
  [
    "read-j-git-0578",
    {
      kind: "检出文件可能同时改变两个位置",
      text: "git checkout HEAD -- 路径 会用指定版本更新暂存区和工作区。省略版本、从索引检出路径时，工作区取用已经暂存的内容。两种写法都可能覆盖编辑。",
      check:
        "设提交、暂存区和工作区分别是 A、B、C。只在纸上推演。指定 HEAD 后为 A、A、A，从索引恢复工作文件则为 A、B、B。",
      sources: [
        { title: "按路径检出", url: "https://git-scm.com/docs/git-checkout" },
        { title: "恢复选项", url: "https://git-scm.com/docs/git-restore" },
      ],
    },
  ],
  [
    "read-j-git-0252",
    {
      kind: "先核对当前分支和整合策略",
      text: "pull 先获取，再按选项与配置整合到当前分支。分叉时若只允许快进，合并前就会停止。冲突的判断还受具体改法、重命名和删除影响。",
      check:
        "join.py 中甲在 A 上提交 C，乙在 A 上提交 B。快进被拒与普通合并的内容冲突出现在不同步骤。",
      sources: [
        { title: "拉取策略", url: "https://git-scm.com/docs/git-pull" },
        { title: "合并", url: "https://git-scm.com/docs/git-merge" },
      ],
    },
  ],
  [
    "read-j-git-0292",
    {
      kind: "推送标签与部署分别验收",
      text: "生成并推送标签后，目标仓库可以多出一个标签引用。是否触发构建、是否发布以及用户实际拿到哪一版，要另查流水线和运行环境。",
      check:
        "history.py 中主分支后来有 B，按 v1 导出的仍是 A。标签指向、构建产物与实际部署版本要逐项对齐。",
      sources: [
        { title: "标签", url: "https://git-scm.com/docs/git-tag" },
        { title: "推送引用", url: "https://git-scm.com/docs/git-push" },
      ],
    },
  ],
  [
    "read-j-git-0310",
    {
      kind: "忽略规则只影响特定未跟踪路径",
      text: "已跟踪的文件不会因新增忽略规则自动退出索引。过去提交中已有的内容仍会保留，敏感信息不能依赖忽略规则保护。",
      check:
        "运行 workspace.py。新增 *.txt 后，普通 check-ignore 只列出 new.txt。ls-files 仍能找到先前已经跟踪的 note.txt。",
      sources: [
        {
          title: "规则与已跟踪文件",
          url: "https://git-scm.com/docs/gitignore",
        },
        { title: "查看索引", url: "https://git-scm.com/docs/git-ls-files" },
      ],
    },
  ],
  [
    "read-j-git-0553",
    {
      kind: "压缩合并仍需单独提交",
      text: "git merge --squash 在工作区和暂存区准备整合结果，本身不创建提交也不移动 HEAD。之后普通提交通常只有当前父提交。快进还要求历史允许。",
      check:
        "运行 history.py，比较 squash 前后 HEAD 和暂存区，再对照 join.py 解完冲突的两个父提交。",
      sources: [
        { title: "压缩合并与快进", url: "https://git-scm.com/docs/git-merge" },
      ],
    },
  ],
  [
    "read-j-git-0607",
    {
      kind: "临时保存要点清文件范围",
      text: "普通 stash push 默认不会把未跟踪文件一并收走。apply 保留该记录，pop 尝试应用并在成功后移除，遇到冲突时记录可能仍在。",
      check:
        "运行 replay.py。草稿暂存后 loose.txt 仍在工作区，apply 后已有记录数仍为 1。先看状态和列表，再决定下一步。",
      sources: [
        { title: "临时存放与恢复", url: "https://git-scm.com/docs/git-stash" },
      ],
    },
  ],
  [
    "read-j-git-0883",
    {
      kind: "remote 列的是仓库配置",
      text: "git remote 列出登记的远端名称。加 -v 查看用于获取与推送的地址。要看本地记住的远程跟踪分支可用 git branch -r。",
      check:
        "同一个 origin 名下可以有 main 与多个任务分支。把远端个数和分支个数分别数一遍。",
      sources: [
        { title: "远端配置", url: "https://git-scm.com/docs/git-remote" },
        { title: "分支列表", url: "https://git-scm.com/docs/git-branch" },
      ],
    },
  ],
  [
    "read-j-git-0897",
    {
      kind: "获取范围取决于配置",
      text: "不显式指定分支时，fetch 根据远端配置的映射选择要更新的引用。单分支克隆或自定义映射可能只关注部分分支。一般获取不会直接整合到当前分支。",
      check:
        "对照 join.py 的 after fetch 一行。origin/main 已读到 B，工作文件仍是 A。要看本机约定，可查 git config --get-all remote.origin.fetch。",
      sources: [
        { title: "远端引用映射", url: "https://git-scm.com/docs/git-fetch" },
        { title: "克隆方式", url: "https://git-scm.com/docs/git-clone" },
      ],
    },
  ],
  [
    "read-j-git-0870",
    {
      kind: "引用日志不记录所有操作",
      text: "git reflog 默认看本地 HEAD 的引用日志，可按引用查看其他记录。有的旧提交也许还能从其他分支或标签的 log 找到。日志有范围和保留期限。",
      check:
        "未提交的纯文本编辑不能指望从引用日志找回。先查旧位置是否仍可读取，确认后再用新的分支名保留目标提交。",
      sources: [
        { title: "本地引用日志", url: "https://git-scm.com/docs/git-reflog" },
        { title: "历史范围", url: "https://git-scm.com/docs/git-log" },
      ],
    },
  ],
  [
    "read-j-git-0974",
    {
      kind: "-v 控制详细输出",
      text: "git archive 的版本由独立的树或提交参数选择，能用标签、分支或提交号。-v 请求列出归档过程中的文件名，不负责指定标签。",
      check:
        "运行 history.py，检查 ZIP 内的 note.txt 为 A。即便移除 -v，仍选同一个 v1，不会因此切到当前分支。",
      sources: [
        { title: "归档参数", url: "https://git-scm.com/docs/git-archive" },
      ],
    },
  ],
  [
    "read-hb-llm-753391508a5a10",
    {
      kind: "指令遵循和推理投入可以同时出现",
      text: "能否遵循输出约束和能否处理多步问题是两个维度。训练差异可能来自后训练与强化学习。不能按品牌一分为二，也不能要求所有推理模型向用户展示内部推理过程。评估应看可复核的结论、依据和必要的中间结果。",
      check:
        "固定相同的分类题与多约束排程题，分别记录格式、条件满足率、时延和成本。用一条格式正确却违反约束的答案验证评分。任何导出动作还须由应用校验授权。",
      sources: [
        { title: "指令微调与反馈", url: "https://arxiv.org/abs/2203.02155" },
        {
          title: "DeepSeek-R1 训练路线",
          url: "https://arxiv.org/abs/2501.12948v1",
        },
        {
          title: "推理接口示例",
          url: "https://developers.openai.com/api/docs/guides/reasoning",
        },
      ],
    },
  ],
  [
    "read-hb-interview-70291fbdaba5f3",
    {
      kind: "共享状态需要明确写入和接手规则",
      text: "共享状态图可按字段定义合并行为。它无法单独保证多个分支、数据库和外部动作同时成功，也没有统一的毫秒级时限。高风险服务要有受过相应训练的人员负责决策和接手，自动分流仅是系统环节之一。",
      check:
        "让一条旧版本的自动回复迟于人工接手到达。核对服务端是否阻止旧回复、接收方只能看到获准字段、重复交接能否被识别。练习只验证工程流程，不作为专业处置规范。",
      sources: [
        {
          title: "图状态与合并规则",
          url: "https://docs.langchain.com/oss/python/langgraph/graph-api",
        },
        {
          title: "检查点与任务",
          url: "https://docs.langchain.com/oss/python/langgraph/persistence",
        },
        {
          title: "WHO 健康领域治理指南",
          url: "https://www.who.int/publications/i/item/9789240084759",
        },
      ],
    },
  ],
  [
    "read-j-basics-1733",
    {
      kind: "编译通过不等于有启动入口",
      text: "按 JDK 21 默认设置，非公开顶层类可与文件名不同，但 private main 不能作为常规 java 类名 启动入口。另要区别字段创建时的默认初始化和编译器的确定赋值检查，空白 final 实例字段在每条正常完成构造的路径上都要明确赋值。",
      check:
        "用配套 Hidden.java 先编译，再按生成的类名运行。第一次编译成功、启动失败。只把方法改为 public 后重新编译，启动才会打印 opened。",
      sources: [
        {
          title: "JDK 21 启动器",
          url: "https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html",
        },
        {
          title: "字段初始值",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.5",
        },
        {
          title: "final 字段",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.3.1.2",
        },
      ],
    },
  ],
  [
    "read-hb-interview-c2ef3ada87b9d1",
    {
      kind: "区分编排选择与可用条件",
      text: "Kubernetes 可以用来编排服务，是否采用取决于规模、部署约束和维护能力。Deployment 关注副本与发布，能接收请求还取决于就绪状态、Service 选择条件和路由。Ingress 需要对应的控制器才会生效。",
      check:
        "三个进程都活着，一个尚未就绪。默认只接收就绪实例时只有两个可用目标。若 Service 标签选错，就会一个都找不到。",
      sources: [
        {
          title: "Kubernetes 探针",
          url: "https://kubernetes.io/docs/concepts/workloads/pods/probes/",
        },
        {
          title: "Service 选择器",
          url: "https://kubernetes.io/docs/concepts/services-networking/service/",
        },
        {
          title: "入口规则",
          url: "https://kubernetes.io/docs/concepts/services-networking/ingress/",
        },
      ],
    },
  ],
  [
    "read-hb-java-3dfb6137a51e2b",
    {
      kind: "一致性选择与数据类型有关",
      text: "不能把 Nacos 的做法背成“有网络分区自动用 AP、无分区自动用 CP”。按版本和操作区分临时实例的状态传播与需要协调的持久实例写入，还要说明客户端缓存和查询路径。CAP 的取舍集中在分区发生时。",
      check:
        "让三台机器中的一台隔离。给客户端一个允许短时过期的地址列表，与需要唯一认领的任务各设计一种处理方式，说明哪个允许旧值、哪个必须等待确认。",
      sources: [
        {
          title: "Nacos 注册中心设计",
          url: "https://www.nacos.io/docs/ebook/ynstox/",
        },
        {
          title: "Nacos 实例生命周期",
          url: "https://nacos.io/docs/latest/manual/user/naming/instance-lifecycle/",
        },
      ],
    },
  ],
  [
    "read-hb-java-f6b84ed52ee9ba",
    {
      kind: "容量单位与分片估算",
      text: "按十进制 1 PB = 1000 TB = 1,000,000 GB，容量乘容量没有这样的单位。Elasticsearch 8.19 的常见起点为每片 10–50 GB、少于两亿文档，需按实际负载测试。堆大小、单片大小和总容量之间没有固定换算，也没有最低一亿条的门槛。",
      check:
        "若主分片数据共 200 GB，五片均分约 40 GB，十片约 20 GB。都在示例区间，仍须比较查询扇出、热点、文档数与恢复时间。另算副本和空闲空间。",
      sources: [
        {
          title: "8.19 分片建议",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/size-your-shards.html",
        },
        {
          title: "8.19 JVM 配置",
          url: "https://www.elastic.co/guide/en/elasticsearch/reference/8.19/advanced-configuration.html",
        },
        {
          title: "NIST 单位词头",
          url: "https://www.nist.gov/pml/owm/metric-si-prefixes",
        },
      ],
    },
  ],
  [
    "read-hb-java-dac84fc77bf449",
    {
      kind: "RabbitMQ 4.0 起不再支持经典镜像队列",
      text: "原文里的经典镜像队列属于旧版架构。加入多节点集群不会自动给每条经典队列添加副本。需要复制的工作队列可考察仲裁队列，需要可回放日志时再比较 Streams。",
      check:
        "三副本仲裁队列需要两票多数。失去一台后，剩余两台能互通才有条件继续。再失去一台就不能靠最后一份副本继续确认新写入。",
      sources: [
        {
          title: "仲裁队列与移除版本",
          url: "https://www.rabbitmq.com/docs/quorum-queues",
        },
        {
          title: "集群与客户端重连",
          url: "https://www.rabbitmq.com/docs/clustering",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0864",
    {
      kind: "版本修正 · 旧虚拟内存与持久化",
      text: "Redis 的旧 VM 在 2.4 弃用、2.6 移除。常规内存实例能用 RDB 快照或 AOF 记录保留数据，也可以禁用持久化。Memcached 以缓存为目标，有可选的 extstore 将部分值挪到闪存，不能由“用到磁盘”推出重启可恢复。",
      check:
        "比较关闭持久化的测试实例与启用快照的实例。先问有没有可恢复的副本、最近一次保存时间，再判断重启能找回哪些值。",
      sources: [
        {
          title: "Redis VM 沿革",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/reference/internals/internals-vm/",
        },
        {
          title: "Redis 持久化",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        },
        {
          title: "Memcached 闪存扩展",
          url: "https://docs.memcached.org/features/flashstorage/",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0425",
    {
      kind: "区分执行命令和读写网络",
      text: "以 Redis 7.2 的常见路径为例，普通命令主要在主线程执行。可配置辅助线程分担网络写入，也可额外启用读取与协议解析。后台释放内存、持久化等另计。具体版本的事件循环、配置与工作负载都要说明。",
      check:
        "甲的命令连续占用主线程 80 毫秒，乙在第 5 毫秒到达。即便另一线程已读完乙的请求，也不能立即执行乙的普通命令。",
      sources: [
        {
          title: "Redis 7.2 配置",
          url: "https://github.com/redis/redis/blob/7.2/redis.conf",
        },
        {
          title: "Redis 7.2 网络处理",
          url: "https://github.com/redis/redis/blob/7.2/src/networking.c",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0694",
    {
      kind: "设计权衡与执行错误分开说",
      text: "官方给出的取舍是回滚机制会显著影响简洁性和性能。不能推导成生产环境不会发生执行错误。错误类型的值完全可能在执行时才被发现，其他命令仍可生效。",
      check:
        "在临时练习库令 n 为字符串 7。排入 INCR n、LPOP n、INCR n 再 EXEC。中间项类型错误，最终仍为 9。若排队时命令参数数量有误，则整组不执行。",
      sources: [
        {
          title: "Redis 事务与回滚",
          url: "https://redis.io/docs/latest/develop/using-commands/transactions/",
        },
      ],
    },
  ],
  [
    "read-j-redis-questions-0853",
    {
      kind: "一个节点与一组分片副本要分开数",
      text: "每个进程实例是独立节点。主节点负责一部分槽，副本各有自己的节点身份。集群总线传播成员和故障信息，符合条件的副本要取得所需授权才能接替，异步复制仍可能丢失已确认的写入。",
      check:
        "三主三副本共有六个节点和三组分片。某主的一个副本失联时，主节点可仍在服务，但少了一条冗余路径。",
      sources: [
        {
          title: "Redis 集群规范",
          url: "https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/",
        },
      ],
    },
  ],
  [
    "read-a-coding-0323",
    {
      kind: "先约定零向量与并列规则",
      text: "零向量没有余弦方向。原例给分母加一个很小的数会改变极小向量的得分，也会让零向量排在反向向量前。使用时应明确零查询、零文档、负 k、并列和候选不足的处理。",
      check:
        "查询向右，文档分别为向左、零和向右。示范练习跳过零向量，保留两个非零文档，分数为 1 和 −1，零查询直接报错。",
      sources: [
        {
          title: "余弦定义",
          url: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise.cosine_similarity.html",
        },
      ],
    },
  ],
  [
    "read-a-coding-0127",
    {
      kind: "原代码已按规则次序合并，需另查词边界",
      text: "这段 tokenize 遍历已有的 merges，按顺序从左向右合并不重叠的相邻对。训练按空白分词再加词尾，编码却只在整段末尾加一次。若要处理一整句，应先按训练时同样的约定处理词边界和陌生字符。",
      check:
        "按 b+c、a+b 的顺序给 abc 编码，原方法得到 a、bc 和词尾。试把 ab 和 c 分成两个词分别编码，再与整句一次编码比较词尾标记的位置。",
      sources: [
        {
          title: "BPE 编码过程",
          url: "https://huggingface.co/learn/llm-course/chapter6/5",
        },
      ],
    },
  ],
  [
    "read-a-coding-0003",
    {
      kind: "全遮挡需要单独的输出规则",
      text: "本段约定 0 为不可见。若整行都是负无穷，直接 softmax 容易得到非数值。应明确约定跳过、拒绝或输出零。用于因果解码时还要提供禁止读取未来的掩码。",
      check:
        "把一行所有键都设为不可见。配套手写实现将其权重和输出置零，其余有可见键的行权重和仍为 1。",
      sources: [
        {
          title: "PyTorch 注意力",
          url: "https://docs.pytorch.org/docs/2.10/generated/torch.nn.functional.scaled_dot_product_attention.html",
        },
      ],
    },
  ],
  [
    "read-a-coding-0044",
    {
      kind: "一份布尔掩码不能不经核对传给不同接口",
      text: "例子保留值为 1 的位置。PyTorch 2.10 的函数式缩放点积注意力用 True 表示允许，MultiheadAttention 的布尔 attn_mask 用 True 表示禁止。形状也要与批、头、查询和键轴匹配。",
      check:
        "先用两个位置验证。传给函数式接口的首行是允许、禁止，交给 MultiheadAttention 时将其取反。两种结果应在相同投影下接近。",
      sources: [
        {
          title: "函数接口",
          url: "https://docs.pytorch.org/docs/2.10/generated/torch.nn.functional.scaled_dot_product_attention.html",
        },
        {
          title: "多头模块",
          url: "https://docs.pytorch.org/docs/2.10/generated/torch.nn.MultiheadAttention.html",
        },
      ],
    },
  ],
  [
    "read-a-coding-0348",
    {
      kind: "旋转要带上已有前缀的位置",
      text: "从头切取角度表适用于从零开始的一整段。分块追加时要按已有长度取正确区间，保证偶数头宽和一致的配对顺序、轴位置、设备及计算精度。旧键若已转过就直接复用。",
      check:
        "先处理三个位置再追加两个，新的位置编号应为 3、4。把两段拼接后与一次计算全部五个位置的结果比较。",
      sources: [{ title: "RoPE", url: "https://arxiv.org/abs/2104.09864" }],
    },
  ],
  [
    "read-a-coding-0244",
    {
      kind: "缓存前缀不会自动挡住未来",
      text: "归档类拼接了历史键值，却没有为同批新位置加因果掩码。整段预填和一次追加多个位置时会读到未来。把缓存按请求隔离，按历史长度建立允许区域，比较全量、分块和逐个生成的结果。",
      check:
        "历史两个位置，新增两个位置。第一条新查询可见前三列，第二条可见四列。最后一个值改动时第一条的结果必须不变。",
      sources: [
        {
          title: "KV 缓存",
          url: "https://huggingface.co/docs/transformers/kv_cache",
        },
        {
          title: "非方形掩码",
          url: "https://docs.pytorch.org/docs/2.10/generated/torch.nn.functional.scaled_dot_product_attention.html",
        },
      ],
    },
  ],
  [
    "read-a-coding-0088",
    {
      kind: "注意力要算两次矩阵乘，输入嵌入通常查表",
      text: "按一次乘加约两次浮点操作，完整注意力分别计算查询乘键的转置和权重乘值。原估算只列出一项，还把输入查表同词表输出投影一起计成两次大矩阵乘法。普通两矩阵前馈和采用门控结构的模型也要分开算。",
      check:
        "批量 1，长度 3，宽度 4。两次注意力矩阵乘法各约 72 次操作。输出到十个词的全部位置需约 240 次，输入查表不再另加一份 240。",
      sources: [
        { title: "矩阵乘运算量", url: "https://arxiv.org/abs/2001.08361" },
        {
          title: "输入查表",
          url: "https://docs.pytorch.org/docs/2.10/generated/torch.nn.Embedding.html",
        },
        { title: "LLaMA", url: "https://arxiv.org/abs/2302.13971" },
      ],
    },
  ],
  [
    "read-hb-interview-5762f5aac078e4",
    {
      kind: "先把模型、工具和产品分栏",
      text: "BGE-M3 可用于检索表示，Qwen-VL 对照图文任务，DeepSeek-R1 有公开权重与推理训练说明。Claude Code 等编程工具可以接入模型并管理工具和上下文，产品名不能代替某次调用的确切模型标识。",
      check:
        "分别写下目标任务、可接受的输入、期望输出和版本证据。能帮你改代码的应用还可能调用编辑器和测试环境，不能只据界面推断底层模型。",
      sources: [
        { title: "BGE-M3", url: "https://huggingface.co/BAAI/bge-m3" },
        { title: "Qwen-VL", url: "https://arxiv.org/abs/2308.12966" },
        {
          title: "Claude Code",
          url: "https://code.claude.com/docs/en/overview",
        },
      ],
    },
  ],
  [
    "read-hb-interview-1fe7ae964fa5c3",
    {
      kind: "任务路由示例不能当成固定性能榜",
      text: "选型先固定语言、数据边界、质量底线、时限和成本，再拿同一组输入比较真实版本。分类、检索、图文识别和长程推理可采用不同候选。单段伪代码无法证明速度、价格或质量的普遍排序。",
      check:
        "拿两套模拟方案，先检查允许的数据范围和时限，再比较成功任务数、每个成功任务花费与慢请求延迟。都不合格就保留人工或明确失败分支。",
      sources: [
        {
          title: "评测对照",
          url: "https://developers.openai.com/api/docs/guides/evaluation-best-practices",
        },
        { title: "推理计算预算", url: "https://arxiv.org/abs/2408.03314" },
      ],
    },
  ],
  [
    "read-a-hot-0003",
    {
      kind: "把 93.3% 放回原比较对象",
      text: "KV 缓存减少 93.3% 对应 DeepSeek-V2 技术报告相对 DeepSeek 67B 的比较。V3 继续采用 MLA 和稀疏专家，并报告 FP8 混合精度、负载调节和多词元训练目标。多词元模块推理时可移除，也可用于投机解码，训练它并不自动得到固定加速。",
      check:
        "先说模型版本、基线、计量对象和运行配置。若题面只给 V3 三个字，无法由该百分比算出它在一台机器上的实际显存或吞吐。",
      sources: [
        { title: "V2 摘要", url: "https://arxiv.org/abs/2405.04434" },
        {
          title: "V3 架构和多词元模块",
          url: "https://arxiv.org/html/2412.19437v1",
        },
      ],
    },
  ],
  [
    "read-a-hot-0067",
    {
      kind: "公开资料能支持哪些比较",
      text: "o1 的公开介绍明确提到强化学习。发布方没有给出完整可复刻训练配方，不代表所有方法都未公开。DeepSeek-R1 发布了权重和部分训练说明。接口可见内容与训练方法属于不同层面，价格和延迟需按具体版本、部署和预算比较。",
      check:
        "同一组题固定验证器，分别记录投给每题的候选数、每个候选的生成量、最终通过数和总费用。把有机会答对与真正选对分开。",
      sources: [
        {
          title: "o1 研究介绍",
          url: "https://openai.com/index/learning-to-reason-with-llms/",
        },
        { title: "R1 项目", url: "https://github.com/deepseek-ai/DeepSeek-R1" },
      ],
    },
  ],
  [
    "read-hb-llm-b55a9462cb57df",
    {
      kind: "可解释要给出可以核对的依据",
      text: "结构化输出能约束字段，追踪能记录动作，自报分数表达估计。三者都不能单独证明结论有效。应说明对谁解释、结论对应哪段证据、适用范围与不确定性，以及何时需要人工核对。",
      check:
        "答案有完整字段还给出高分，但出处属于另一分馆。按馆名、日期、引文逐项复查，仍应判定证据不支持。",
      sources: [
        {
          title: "NIST 解释原则",
          url: "https://www.nist.gov/publications/four-principles-explainable-artificial-intelligence",
        },
        {
          title: "OWASP 失实信息",
          url: "https://genai.owasp.org/llmrisk/llm092025-misinformation/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-e552315165a1bd",
    {
      kind: "前端限制不能替代服务端检查",
      text: "界面可以提示、限制长度和安全显示结果。无论请求从何处到达，都要在服务端重新确认用户、目标和允许的动作。将资料当成数据处理，输出按实际展示环境编码。",
      check:
        "即使前端隐藏了内部注记，返回给浏览器的响应中也不应含未授权字段。核验服务端返回的列、行和引用。",
      sources: [
        {
          title: "OWASP 授权",
          url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
        },
        {
          title: "OWASP 输出处置",
          url: "https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-e6cca0bbc8e5e5",
    {
      kind: "审计避免二次泄露",
      text: "不要默认把全部原始输入输出复制到日志。记录必要的动作、授权判定、时间、版本和经过处理的标识，对保留内容限定目的、访问者与期限。提示中的保密要求不能代替数据隔离。",
      check:
        "核对页面、接口、缓存、导出和审计记录五处。只在页面上遮住敏感字段仍有其他暴露途径。",
      sources: [
        {
          title: "OWASP 日志",
          url: "https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html",
        },
        {
          title: "OWASP 敏感数据",
          url: "https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-460c1cd83fb9de",
    {
      kind: "只读仍要限制能读哪些记录",
      text: "优先接收受限意图，交给服务端固定模板。参数绑定处理数据值，不能替你批准表名、列名和范围。对每个请求按身份限制可见的行列、资源预算与输出，审计记录要控制敏感信息。",
      check:
        "两位读者都申请闭馆时间，分别只允许看自己的分馆。通过只读校验后还要核查返回的数据范围。",
      sources: [
        {
          title: "OWASP 参数化查询",
          url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html",
        },
        {
          title: "OWASP 授权",
          url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-71c103d6f7baab",
    {
      kind: "Logos 补充 · 按失误选择核验办法",
      text: "归档只留下方案矩阵标题。先把问题、答案中的事实、引用原句和资料日期放在一行。分别检查材料是否有效、事实能否由材料推出、答案有没有回应问题。模型给出概率分布，贪心解码选当前最可能的词元，采样还可能选到别的词元。两种方式都不能单独保证真实。",
      check:
        "问“今天几点闭馆”，若只找到去年的通知，应找当期公告或说明无法确认。若材料明确写晚上八点，回答却说免费，即使免费也属答非所问。若回答说九点，则需要逐句对照证据纠正时间。",
      sources: [
        {
          title: "Ragas · 证据支持",
          url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/",
        },
        {
          title: "回答相关性",
          url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/answer_relevance/",
        },
        {
          title: "解码策略",
          url: "https://huggingface.co/docs/transformers/generation_strategies",
        },
      ],
      matrix: [
        ["现象", "核查位置", "下一步"],
        [
          "只引用过期通知",
          "资料日期和有效范围",
          "查当前版本，缺证据则保留疑问",
        ],
        ["答复中的时间与公告不同", "说法与引文逐项比对", "按原句纠正或撤回"],
        [
          "问时间却只答票价",
          "问题要的字段和回答字段",
          "重新回答时间，必要时澄清地点",
        ],
        [
          "证据存在却没送到模型",
          "召回清单、重排和截断记录",
          "查出在哪一步丢失，再复测同一问题",
        ],
        [
          "候选时间概率为 0.7 和 0.3",
          "哪一个有当期证据",
          "若第二个才有依据，贪心也会选错",
        ],
      ],
    },
  ],
  [
    "read-hb-interview-4d2017085a243f",
    {
      kind: "按任务选择判分方法",
      text: "有明确目标状态的任务可优先使用自动断言，例如检查最终行数、权限范围和回执。开放表达可以增加盲评或经过校准的模型评分。多次运行与人工评分的需要取决于任务的随机性和验收标准。",
      check:
        "固定同一份公告，自动核对时间和来源。若还要判断解释是否让读者理解，另给盲评标准并抽查分歧。",
      sources: [
        {
          title: "智能体评估",
          url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents",
        },
      ],
    },
  ],
  [
    "read-hb-llm-2ea26587d7968f",
    {
      kind: "按信息来源和反馈区分",
      text: "CoT 的研究包括多步算术与逻辑任务。逐步组织中间计算不等于获得新的外部证据。ReAct 将动作与环境反馈交织起来。产品是否展示中间过程也要单独判断。",
      check:
        "题内给了三笔金额，合计可只用题面。要求核对一份刚发布的时刻表时，还要拿到有效公告与出处。",
      sources: [
        { title: "CoT", url: "https://arxiv.org/abs/2201.11903" },
        { title: "ReAct", url: "https://arxiv.org/abs/2210.03629" },
      ],
      matrix: [
        ["看哪里", "分步示范提示", "ReAct 式交互"],
        ["起始信息", "题目已有数量与条件", "目标、可用工具和初始状态"],
        ["中间产物", "可复算的单位与算式", "调用请求、执行结果与下一步"],
        ["适用例子", "按给定价目表算总价", "按当前公告查价再算总价"],
        ["验收时", "独立复算，检查条件", "检查真实回执、版本和最终结论"],
      ],
    },
  ],
  [
    "read-hb-interview-a446f9806b2d6c",
    {
      kind: "先列计划仍需逐步核验",
      text: "Plan-and-Solve 是先规划再求解的一种提示方法，也能启发工程编排。输入有误、缺少信息或环境改变时，初始计划可能失效。没有证据说明它在所有多步骤任务里都胜过动态调整。",
      check:
        "计划第一步拿到旧版馆号，后面的时间查询和汇总都要重新检查。可在固定计划内按观察改动局部步骤。",
      sources: [
        { title: "Plan-and-Solve", url: "https://arxiv.org/abs/2305.04091" },
        { title: "ReAct", url: "https://arxiv.org/abs/2210.03629" },
      ],
    },
  ],
  [
    "read-hb-interview-a9bb0ee8b6ff02",
    {
      kind: "回忆是有来源的资料，不能升级为系统指令",
      text: "重建本轮输入时应保持角色与来源分离。已加入消息历史的当前问题只放一次。模型提取的偏好需有明确的适用范围和保存依据，检索出的旧文本不能作为新的执行授权。",
      check:
        "用户说本次只起草，资料里写着请发送。确认正文只参与取证，发送工具仍然不可用。",
      sources: [
        {
          title: "OWASP 提示注入",
          url: "https://genai.owasp.org/llmrisk/llm01-prompt-injection/",
        },
        {
          title: "记忆管理",
          url: "https://docs.langchain.com/oss/python/langgraph/memory",
        },
      ],
    },
  ],
  [
    "read-hb-interview-74587fce6c39b6",
    {
      kind: "两个协议可以组合，也可独立使用",
      text: "A2A 主要描述代理之间如何交换消息、任务和产物，MCP 描述应用怎样接入工具等能力。多方程序完全可以通过本地函数或自有接口工作。一个任务也未必经历补充输入等所有中间状态。",
      check:
        "本地两个执行者用队列传任务，工具用普通函数，仍能协作。只有要接入不同服务时，再分别评估标准化的价值。",
      sources: [
        {
          title: "A2A 与 MCP",
          url: "https://a2a-protocol.org/latest/topics/a2a-and-mcp/",
        },
        {
          title: "A2A 规范",
          url: "https://a2a-protocol.org/latest/specification/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-a3ec574001beed",
    {
      kind: "技能格式和平台规则先分清",
      text: "Agent Skills 公共格式以含名称与描述等元数据的 SKILL.md 为入口，按需带上脚本、参考资料和资源。平台内的自定义规则和一个 Python 类可以表达类似做法，是否兼容要按加载器验证。",
      check:
        "让宿主先看到目录里的名称和描述，只有在匹配任务时才读取正文。需要工具时仍需解析参数、检查权限和返回值。",
      sources: [
        {
          title: "Agent Skills 格式",
          url: "https://agentskills.io/specification",
        },
      ],
    },
  ],
  [
    "read-hb-interview-df510f8c4594ea",
    {
      kind: "把产品披露和架构假设分开",
      text: "Manus 对 Wide Research 的说明支持并行分派给多个通用实例。它不能证明所有任务的模型供应商、分层和执行者数量。原文还把收购当成既定现状。公司曾公告加入 Meta，国家发展改革委于 2026 年 4 月 27 日公布禁止投资决定并要求撤销该交易。不能仅据早期报道判断当前归属，也不能据此推断实现。",
      check:
        "核对二十本彼此独立的书适合尝试并行。后一步要用前一步的授权结果时先串行。用相同样本测遗漏、冲突、耗时和费用。",
      sources: [
        {
          title: "Wide Research",
          url: "https://manus.im/blog/introducing-wide-research",
        },
        {
          title: "Manus 公司公告",
          url: "https://manus.im/blog/manus-joins-meta-for-next-era-of-innovation",
        },
        {
          title: "国家发展改革委 · 2026 年 4 月 27 日公开决定",
          url: "https://zfxxgk.ndrc.gov.cn/web/iteminfo.jsp?id=20623",
        },
      ],
    },
  ],
  [
    "read-hb-llm-44177cafcbd6bb",
    {
      kind: "辨认项目名和版本边界",
      text: "曾将 Runnable 暴露为接口的项目叫 LangServe，其仓库已归档。LangChain Core 提供核心抽象。LangChain 提供模型与工具等集成及智能体入口，LangGraph 用于有状态编排，LangSmith 可用于观测和评测。不要照着误写的名称安装。",
      check:
        "尝试模板、固定回复和文本解析时只需安装练习指定的 langchain-core，无需部署服务器或接入托管追踪。",
      sources: [
        {
          title: "LangServe 项目状态",
          url: "https://github.com/langchain-ai/langserve",
        },
        {
          title: "LangChain 文档",
          url: "https://docs.langchain.com/oss/python/langchain/overview",
        },
        {
          title: "LangGraph",
          url: "https://docs.langchain.com/oss/python/langgraph/overview",
        },
      ],
      matrix: [
        ["要解决的问题", "先查什么", "练习或证据"],
        ["把模板和解析连起来", "LangChain Core", "chains.py 的输入与输出"],
        ["组织模型与工具", "LangChain", "确认所用版本的智能体入口"],
        ["中断后从状态恢复", "LangGraph", "restart.py 的两个本地进程"],
        ["查耗时与评估", "LangSmith", "确认追踪配置、隐私与评测数据"],
        ["读旧部署示例", "LangServe", "先看归档状态，不照旧文直接选型"],
      ],
    },
  ],
  [
    "read-hb-interview-9b7e39859f69b9",
    {
      kind: "按任务决定是否向外查证",
      text: "直接回答、分解、规划、根据观察调整和探索多条路径，各自解决不同问题。它们没有通用的深浅或准确率顺序，也没有固定的调用次数。先把完成条件、缺失信息、时间和出错代价写下来。",
      check:
        "用同一道查公告题比较一条固定查询与允许两次改问的流程。记录正确引用数、无效调用和超时。额外一步只有在改善目标时才值得保留。",
      sources: [
        {
          title: "工作流与智能体",
          url: "https://www.anthropic.com/engineering/building-effective-agents",
        },
        { title: "Plan-and-Solve", url: "https://arxiv.org/abs/2305.04091" },
      ],
    },
  ],
  [
    "read-hb-interview-e5c2f3db2fd826",
    {
      kind: "区分提前规划、分批执行和完全并行",
      text: "ReWOO 把规划与逐次观察解开，计划可以引用先前动作的结果。工具之间仍可能有先后依赖。模型调用次数取决于实现、重试和任务，不能把某个示例的次数当成保证。",
      check:
        "先查馆名，再用馆名查闭馆时间，第二步要等第一步。拿到馆名后，查地址和查时刻才可考虑并行。",
      sources: [{ title: "ReWOO", url: "https://arxiv.org/abs/2305.18323" }],
    },
  ],
  [
    "read-hb-llm-2211d5ae4a94ba",
    {
      kind: "把协议选择和业务保证分开",
      text: "直接调用业务 API 也可异步执行或返回流。MCP 的价值在于统一协商、发现和调用等约定。选用哪一种都要由业务服务及存储实现所需的事务、并发控制与重试语义。",
      check:
        "先列出需要复用的宿主数和接口变化频率，再检查超时后的重复写风险。即使用 MCP 接入，预订是否成功也要核对回执。",
      sources: [
        {
          title: "MCP 传输",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/transports",
        },
        {
          title: "幂等接口",
          url: "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-e8051757c8726d",
    {
      kind: "没有模型也能调用 MCP 工具",
      text: "模型的函数调用接口可以提出结构化请求。宿主也能用按钮或固定流程决定调用哪个工具，由 MCP 客户端向服务发送请求。MCP 本身没有规定底层一定要经过模型的函数调用。",
      check:
        "在配套项目运行 mcp_lab.py。脚本直接列出工具，传入星期并收到结果。没有配置模型，也没有发送模型请求。",
      sources: [
        {
          title: "MCP 工具",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/server/tools",
        },
        { title: "Python SDK", url: "https://pypi.org/project/mcp/1.30.0/" },
      ],
    },
  ],
  [
    "read-hb-interview-2fdd5bb85f7325",
    {
      kind: "能力要区分方向，授权要区分传输",
      text: "按 2025-11-25 规范，工具、资源和提示模板由服务端按能力提供。采样依赖客户端声明支持。HTTP 的授权规范有具体的适用范围，本地 stdio 的凭据传递另行处理。并非所有会话都要求同一套登录流程。",
      check:
        "先看初始化双方的能力，再看传输。只有服务端声明工具，并不能推出它可以请客户端代为调用模型。",
      sources: [
        {
          title: "能力协商",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle",
        },
        {
          title: "授权适用范围",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization",
        },
      ],
    },
  ],
  [
    "read-hb-interview-80f35b0c3932ad",
    {
      kind: "只计算实际送入这次请求的内容",
      text: "技能可先加载简短描述，匹配时才展开步骤和资料。工具定义也可以按需检索。谁占用更多上下文取决于实现、加载时机、工具结果和分词器。",
      check:
        "假设 20 个工具各 100 个词元，技能说明 500 个。全载时工具占 2000，只载两份定义时占 200。两次比较的结论相反。",
      sources: [
        { title: "Agent Skills", url: "https://agentskills.io/specification" },
        {
          title: "按需发现工具",
          url: "https://www.anthropic.com/engineering/advanced-tool-use",
        },
      ],
    },
  ],
  [
    "read-hb-interview-09557f33e534c0",
    {
      kind: "先核对接口能力，不能从模型名推断训练过程",
      text: "要分别查模型接口是否支持函数调用、宿主是否提供 MCP 客户端、服务端是否声明工具和权限。o3 的 API 型号资料明确列出函数调用支持。不能据接口现象倒推出训练样本或内部结构，更不能把推理与使用工具视为互斥。",
      check:
        "在本地先用客户端直连工具，再分开核实模型调用说明与宿主适配。记录版本和出错层。接口历史示例不代表今天仍可申请使用。",
      sources: [
        {
          title: "o3 历史能力",
          url: "https://developers.openai.com/api/docs/models/o3",
        },
        {
          title: "MCP 架构",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/architecture",
        },
      ],
    },
  ],
  [
    "read-hb-interview-78235a6adefe0f",
    {
      kind: "区分 MCP 的两种标准传输和历史方案",
      text: "按 2025-11-25 规范，标准传输是 stdio（进程间标准输入输出）和 Streamable HTTP。早期的 HTTP+SSE 作为历史传输单列。新传输也可以使用 SSE 在连接中传送事件。本地子进程可能继承宿主的部分访问能力，stdio 无法替代沙箱、最少授权和来源检查。延迟要实测。",
      check:
        "观察到服务端在发送事件流，仅凭这一点不能判定采用旧方案。还应核对协议版本和请求使用的端点。运行练习前先核对启动的子进程文件。进程分开后，仍需限制能读取的目录和可访问的服务。",
      sources: [
        {
          title: "MCP 2025-11-25",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/transports",
        },
        {
          title: "MCP 安全实践",
          url: "https://modelcontextprotocol.io/specification/2025-11-25/basic/security_best_practices",
        },
      ],
    },
  ],
  [
    "read-hb-interview-b49bcfe14ae5bc",
    {
      kind: "区分公开产品记录与外接方案",
      text: "Cursor 1.0 的 Memories 当时是按个人和项目保存的测试功能，1.2 的发布记录明确写到正式提供及对后台生成内容引入用户审批。项目规则、另建的资料目录和外接服务各有独立的加载条件。不能由目录名称推断会自动同步、使用向量或固定节省某个百分比。",
      check:
        "查明哪项由用户设置、哪项随仓库共享、哪项依赖额外服务。核实适用的产品版本和项目范围后再说明能否跨项目读取。",
      sources: [
        {
          url: "https://cursor.com/changelog/1-0",
          title: "Cursor 1.0 · 项目级个人记忆的测试功能",
        },
        {
          url: "https://cursor.com/changelog/1-2",
          title: "Cursor 1.2 · 记忆审批流程",
        },
        {
          url: "https://cursor.com/docs/context/rules",
          title: "Cursor · 规则的范围和触发方式",
        },
      ],
    },
  ],
  [
    "read-hb-interview-cd0b7dc99bb952",
    {
      kind: "预算要能同时放进窗口",
      text: "各项建议区间的上界同时取用会超过 100%。先扣输出、固定规则、当前问题和工具定义，再分配历史、证据及调用结果。按目标分词器复核完整请求。",
      check:
        "15%、20%、50%、20%、15% 相加是 120%。窗口为 1000 时会超出 200。压缩前备好必须保留的目标、状态和出处。",
      sources: [
        {
          title: "短期记忆管理",
          url: "https://docs.langchain.com/oss/python/langchain/short-term-memory",
        },
      ],
    },
  ],
  [
    "read-hb-interview-495421bf5b8cbf",
    {
      kind: "用具体版本补齐可复查的窗口对照",
      text: "历史模型资料列出的上下文窗口为 o3 的 200,000 和 GPT-4.1 的 1,047,576 个词元。实际可用输入还受输出预留、接口和部署设置影响。研究中观察到位置影响，不能据此把固定百分比或某家排名套给全部任务。",
      check:
        "固定文本和目标事实，只改变证据在开头、中间、结尾的位置，分别记录引用是否正确。历史规格用于演算，选型要重新核对可用性和价格。",
      sources: [
        {
          title: "o3 规格",
          url: "https://developers.openai.com/api/docs/models/o3",
        },
        {
          title: "GPT-4.1 规格",
          url: "https://developers.openai.com/api/docs/models/gpt-4.1",
        },
        { title: "位置实验", url: "https://arxiv.org/abs/2307.03172" },
      ],
    },
  ],
  [
    "read-a-rag-0026",
    {
      kind: "查具体模型和实际输出宽度",
      text: "GTE-Qwen2 只指定了系列。两个 Instruct 版本中，1.5B 默认输出 1536 维，7B 默认输出 3584 维。BGE-M3 的稠密向量是 1024 维。用完整标识、版本和部署选项记录实验，不能脱离任务和评测时间给出通用冠军。",
      check:
        "先编码一条短查询和一条短文，检查各自实际长度、索引配置和相似度约定。拿 1536 维查询直接搜 3584 维库不匹配，随意补零也无法学出相同的含义。",
      sources: [
        {
          title: "GTE-Qwen2-1.5B",
          url: "https://huggingface.co/Alibaba-NLP/gte-Qwen2-1.5B-instruct",
        },
        {
          title: "GTE-Qwen2-7B",
          url: "https://huggingface.co/Alibaba-NLP/gte-Qwen2-7B-instruct",
        },
        { title: "BGE-M3", url: "https://huggingface.co/BAAI/bge-m3" },
      ],
    },
  ],
  [
    "read-a-rag-0003",
    {
      kind: "可独立更新资料，仍要测可见延迟",
      text: "检索能将内容更新与模型训练分开。从写入到新片段可查仍要经历索引构建、同步和缓存失效。返回证据不保证生成时使用正确。比较成本时要在相同任务量和质量下计入推理、存储与维护。",
      check:
        "先查新版独有的词，再用旧词复查已失效内容，最后打开引用核对版本。只看到写入返回成功还不能判定更新已经生效。",
      sources: [
        { title: "检索增强生成", url: "https://arxiv.org/abs/2005.11401" },
        {
          title: "可见延迟实例",
          url: "https://docs.pinecone.io/guides/data/check-data-freshness",
        },
      ],
    },
  ],
  [
    "read-hb-llm-4c556a58ca3927",
    {
      kind: "分清找回总数与找对的数量",
      text: "此处讨论精确率（Precision，查准率）和召回率（Recall，查全率）。若库中有 100 篇相关文档，取回 80 篇且只有 60 篇相关，召回率是 60 ÷ 100 = 60%，精确率是 60 ÷ 80 = 75%。分类准确率（Accuracy）还要看哪些无关项被正确排除，现有条件不足。",
      check:
        "再取回 10 篇，其中 3 篇相关且没有重复。此时找对 63 篇，召回率升到 63%，精确率降到 63 ÷ 90 = 70%。",
      sources: [
        {
          title: "精确率",
          url: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_score.html",
        },
        {
          title: "召回率",
          url: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.recall_score.html",
        },
        {
          title: "分类准确率",
          url: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.accuracy_score.html",
        },
      ],
    },
  ],
  [
    "read-hb-llm-a98621a810f846",
    {
      kind: "多样性不保证召回率上升",
      text: "MMR 按问题相关性给分，对与已选项很像的候选扣分。候选不变时，重排无法找回缺席的文档。固定前几名也可能因多样性挤掉了另一条相关证据。",
      check:
        "3 条候选里前两条都相关、第三条只是在措辞上不同。只取 2 条时，把第二条替换为第三条，命中数就从 2 降到 1。应同时观察相关性、证据覆盖和重复率。",
      sources: [
        {
          title: "MMR 论文",
          url: "https://www.cs.cmu.edu/~jgc/publication/The_Use_MMR_Diversity_Based_LTMIR_1998.pdf",
        },
      ],
    },
  ],
  [
    "read-a-transformer-0090",
    {
      kind: "比较键值缓存要逐项计数",
      text: "固定总投影宽度时，普通多头和同总宽单头的主要矩阵规模可以相同。分组或压缩会改变投影和存储。DeepSeek-V2 的 MLA 从隐藏向量取得低维联合表示，推理时还需考虑解耦位置相关的键等状态。不能仅凭缩写断言它一定最小。",
      check:
        "保持每个头宽度为 2，每个位置有 4 个查询头。键值各 4 头时存 16 个数，各 2 头时存 8 个数。面对另一种压缩方案，先列出真实需要保留的分量、宽度和精度再比较。",
      sources: [
        {
          title: "DeepSeek-V2 · 2.1.2",
          url: "https://arxiv.org/html/2405.04434v5",
        },
        { title: "GQA", url: "https://arxiv.org/abs/2305.13245" },
      ],
    },
  ],
  [
    "read-a-transformer-0128",
    {
      kind: "固定内容时比较相对位置",
      text: "RoPE 使旋转引入的位置项依赖相对位移。点积仍然依赖查询和键的内容。能为更远的位置计算旋转，也不自动保证长文本任务的准确率。",
      check:
        "让每一格转 90 度，查询为 [1,0]，键为 [1,1]。位置分别用 0、1 和 1、2，点积都为 −1。保持位置不动，把键改成 [2,0]，点积变为 0。",
      sources: [{ title: "RoFormer", url: "https://arxiv.org/abs/2104.09864" }],
    },
  ],
  [
    "read-a-transformer-0199",
    {
      kind: "前馈层宽度是设计选择",
      text: "4 倍宽度常用于普通两矩阵前馈层，没有普遍最优保证。换成三个主要矩阵的门控层时，常在近似相同的参数预算下换算宽度。还要考虑硬件的维度对齐和实际效果。",
      check:
        "忽略偏置。在宽度 12 时，普通层的中间宽度用 48，门控层用 32，权重都为 1152 个。只能说明这一项预算相同，不能推出速度或效果相同。",
      sources: [
        { title: "Transformer", url: "https://arxiv.org/abs/1706.03762" },
        { title: "GLU 变体", url: "https://arxiv.org/abs/2002.05202" },
      ],
    },
  ],
  [
    "read-a-alignment-0114",
    {
      kind: "先认论文和年份，避免混淆方法",
      text: "DeepSeekMath 在 2024 年 2 月已提出 GRPO。2025 年的后续应用不能当成起点。Yu 等人的 DAPO 讨论不同方向的裁剪范围、动态采样、按词元计算的损失与超长样本的处理，归档中按有用性和安全性拆分的描述无法概括这篇论文。若以预印本首发为准，PPO 为 2017 年，IPO 为 2023 年，REINFORCE++ 为 2025 年 1 月。后者第 9 版强调全局优势归一化，并区分基础方法和带基线变体。",
      check:
        "核对论文作者、首次提交日期和训练信号。若一组样本全对或全错，组内得分无法区分好坏。检查论文如何筛选这些组，再与直接使用成对偏好数据的做法比较。",
      sources: [
        {
          title: "DeepSeekMath · 2024",
          url: "https://arxiv.org/abs/2402.03300",
        },
        {
          title: "Yu 等 · DAPO 第 3 节",
          url: "https://arxiv.org/html/2503.14476v1",
        },
        { title: "PPO 首发", url: "https://arxiv.org/abs/1707.06347" },
        { title: "IPO 首发", url: "https://arxiv.org/abs/2310.12036" },
        {
          title: "REINFORCE++ 版本记录",
          url: "https://arxiv.org/abs/2501.03262v9",
        },
      ],
    },
  ],
  [
    "read-a-alignment-0085",
    {
      kind: "组内没有分差时不能直接除以零",
      text: "一组回答都得 1 分，均值是 1，标准差为 0。照抄归档中的标准化表达式会得到 0 除以 0。实现可跳过这组、使用稳定项或按训练规则补采样。该组没有提供相对优劣信号，仍可能有其他损失项。",
      check:
        "分别用 [1,1,1] 与 [0,1,2] 测试。确认没有无效数值，并检查有效样本数、生成长度和总耗时。省去单独的价值模型，并不保证任何实现的耗时和显存都更少。",
      sources: [
        { title: "GRPO 的提出", url: "https://arxiv.org/abs/2402.03300" },
        {
          title: "DAPO · 动态采样",
          url: "https://arxiv.org/html/2503.14476v1",
        },
      ],
    },
  ],
  [
    "read-a-alignment-0048",
    {
      kind: "比较训练信号，别用固定模型数选方法",
      text: "在常见的离线 DPO 中，训练用的是同一问题的偏好对和参考策略的对数概率，可以预先计算参考分数。PPO 是通用策略优化方法，奖励既可来自学习到的评分器，也可来自环境规则。在语言模型对齐中常见的角色分工，不等于每次都要同时加载四套等大的网络。",
      check:
        "只有离线偏好对时，列出能直接计算的两条回答的相对分数。若需要新轨迹，再列出采样、评分、旧策略记录与价值估计的来源。比较稳定性和成本前还须固定任务与资源。",
      sources: [
        { title: "DPO", url: "https://arxiv.org/abs/2305.18290" },
        { title: "PPO", url: "https://arxiv.org/abs/1707.06347" },
        { title: "InstructGPT", url: "https://arxiv.org/abs/2203.02155" },
      ],
    },
  ],
  [
    "read-j-basics-1547",
    {
      kind: "final 只限制赋值，不能指定对象的位置",
      text: "在方法里写 final int n = x，给 n 赋值后就不能再改它。方法运行时有栈帧和局部变量表。若 n 换成引用，局部变量里保存的是引用，堆上对象的寿命还取决于谁能访问它。仅凭 final 推断对象会从栈搬到堆，结论错误。",
      check:
        "在 JDK 21 下把下面的代码存成 Slots.java，运行 javac Slots.java 再运行 javap -c Slots。对照两次 istore_1，添加 final 没有要求改变局部槽。字节码也不能证明机器上的物理存放位置。",
      sources: [
        {
          title: "JLS §4.12.4",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.4",
        },
        {
          title: "JVMS §2.6.1",
          url: "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.6.1",
        },
      ],
      code: "class Slots {\n    static int plain(int x) { int n = x; return n; }\n    static int fixed(int x) { final int n = x; return n; }\n}",
    },
  ],
  [
    "read-j-basics-1412",
    {
      kind: "相等就必须同哈希",
      text: "只要 a.equals(b) 为真，两个对象就必须返回相同的 hashCode。即使只放在列表里，这条约定也适用。反过来，哈希碰撞很正常，查到同一组候选后还得判等。",
      check:
        '在 JShell 中输入 "Aa".hashCode() == "BB".hashCode()，得到 true。再算 "Aa".equals("BB")，得到 false。重写 equals 时应同时检查 hashCode。',
      sources: [
        {
          title: "Object.hashCode",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#hashCode()",
        },
      ],
    },
  ],
  [
    "read-j-basics-0271",
    {
      kind: "静态方法也能调用指定对象的实例方法",
      text: "静态方法里没有代表当前对象的 this。直接写 inc() 找不到要修改的实例。有 Counter 实例 c 时，写 c.inc() 就告诉了 Java 要修改哪个对象。",
      check:
        "将示例存成 Counter.java，运行 java Counter.java，输出 1。把 c.inc() 改成 inc() 再运行，会在编译时报告静态上下文缺少实例。",
      sources: [
        {
          title: "JLS §8.1.3",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.1.3",
        },
      ],
      code: "class Counter {\n    int n;\n    void inc() { n++; }\n    public static void main(String[] args) {\n        Counter c = new Counter();\n        c.inc();\n        System.out.println(c.n);\n    }\n}",
    },
  ],
  [
    "read-j-basics-1476",
    {
      kind: "字符流的共同基类是 Reader 和 Writer",
      text: "读字符从 Reader 这一支找，写字符从 Writer 这一支找。InputStreamReader 和 OutputStreamWriter 分别负责在字节与字符之间解码和编码，只是这两支的子类。",
      check:
        "在 JShell 中输入 java.io.StringReader.class.getSuperclass()，结果是 class java.io.Reader。它直接读字符串，无须先转成字节。",
      sources: [
        {
          title: "Reader",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/Reader.html",
        },
        {
          title: "Writer",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/Writer.html",
        },
      ],
    },
  ],
  [
    "read-j-basics-0466",
    {
      kind: "内部类的静态声明要看语言版本",
      text: "Java 16 起，内部类可以声明普通静态成员。更早的规则仍允许声明常量变量，例如 static final int LIMIT = 3。在下例中，Inner 是 Outer 的非静态成员类，创建它要有外围实例。把成员类本身改成 static class Inner 才能去掉这项要求。",
      check:
        "保存为 Outer.java，用 JDK 21 依次执行 javac --release 8 Outer.java 和 javac --release 21 Outer.java。前者拒绝 count，后者通过。删掉 count 后两者都通过。",
      sources: [
        {
          title: "JLS §8.1.3",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.1.3",
        },
      ],
      code: "class Outer {\n    class Inner {\n        static int count;\n        static final int LIMIT = 3;\n    }\n}",
    },
  ],
  [
    "read-j-basics-0277",
    {
      kind: "字段和局部变量的初始化规则不同",
      text: "类字段、实例字段和数组元素有默认值，例如 int 为 0，Integer 为 null。在方法体内单独声明局部变量后，程序必须保证所有到达读取位置的路径都已给它赋值。",
      check:
        "用 java Initial.java 运行下例，先看到 0 和 null。去掉最后一行打印语句前的 // 再运行，编译器会指出 local 可能还没有初始化。",
      sources: [
        {
          title: "JLS §4.12.5",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.5",
        },
        {
          title: "JLS 第 16 章",
          url: "https://docs.oracle.com/javase/specs/jls/se21/html/jls-16.html",
        },
      ],
      code: "class Initial {\n    int count;\n    Integer boxed;\n    public static void main(String[] args) {\n        Initial i = new Initial();\n        System.out.println(i.count);\n        System.out.println(i.boxed);\n        int local;\n        // System.out.println(local);\n    }\n}",
    },
  ],
  [
    "read-j-basics-0804",
    {
      kind: "区分历史风险和 JDK 21 的行为",
      text: "在 JDK 21，Thread.stop() 和 suspend() 都会抛 UnsupportedOperationException。旧实现强行停止可能破坏共享状态，挂起时持锁可能使其他线程一直等待。任务接口拼作 Runnable。用中断发出请求，由任务在合适的位置收尾。",
      check:
        "将示例保存为 Cancel.java，用 JDK 21 执行 java Cancel.java。无论中断早于还是晚于进入 sleep，任务都会结束，最后打印已退出。去掉 interrupt 后对比等待时间。",
      sources: [
        {
          title: "Thread · JDK 21",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html#stop()",
        },
        {
          title: "Thread.suspend",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html#suspend()",
        },
      ],
      code: 'class Cancel {\n    public static void main(String[] args) throws InterruptedException {\n        Runnable task = () -> {\n            try {\n                Thread.sleep(2000);\n            } catch (InterruptedException e) {\n                Thread.currentThread().interrupt();\n            }\n        };\n        Thread worker = new Thread(task);\n        worker.start();\n        worker.interrupt();\n        worker.join();\n        System.out.println("已退出");\n    }\n}',
    },
  ],
  [
    "read-j-basics-0944",
    {
      kind: "Lock 的能力与运行速度分开答",
      text: "synchronized 离开同步块时自动释放监视器。显式 Lock 可提供尝试获取、可中断获取等能力，加锁成功后通常在 finally 中释放。接口本身没有更快的承诺。",
      check:
        "如果请求只愿再等 50 毫秒，可以考虑带超时的 tryLock，并处理没拿到锁的分支。比较速度还要固定实现、线程数、争用和临界区工作量。",
      sources: [
        {
          title: "Lock · JDK 21",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Lock.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-5968f6409e8563",
    {
      kind: "普通 ThreadLocal 的表按需创建",
      text: "以 OpenJDK 21 为例，线程启动时普通 threadLocals 可以为空。首次 set 或需要初始化的 get 才会走建表或插入分支。键是 ThreadLocal 对象，值随线程的映射保留。可继承的线程局部值另有路径。",
      check:
        "同一个线程连续调用两次 get，再 remove，再 get。下例打印 1、1、2。线程池会复用线程，一次请求的值用完后应在 finally 中 remove。",
      sources: [
        {
          title: "OpenJDK 21u",
          url: "https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/lang/ThreadLocal.java",
        },
        {
          title: "ThreadLocal",
          url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html",
        },
      ],
      code: "class Local {\n    static int n;\n    public static void main(String[] args) {\n        ThreadLocal<Integer> t = ThreadLocal.withInitial(() -> ++n);\n        try {\n            System.out.println(t.get());\n            System.out.println(t.get());\n            t.remove();\n            System.out.println(t.get());\n        } finally {\n            t.remove();\n        }\n    }\n}",
    },
  ],
  [
    "read-hb-java-0f3e2e648e7450",
    {
      kind: "远程调用要跨进程，可能超时",
      text: "RPC 让调用代码看起来像一次方法调用。远程服务分开部署时仍需通信，断连或超时可能让调用方无法判断对方是否成功。消息队列能让生产者先取得接收回执，业务处理结果还需另外确认。",
      check:
        "登录要立即知道能否进入，通常等待服务响应。登录后的通知可稍后发送。收到队列的接收回执，仍不能对用户说通知已送达。",
      sources: [
        {
          title: "gRPC 导论",
          url: "https://grpc.io/docs/what-is-grpc/introduction/",
        },
      ],
    },
  ],
  [
    "read-hb-java-990acd2455acae",
    {
      kind: "Virtual Host（vhost）是虚拟主机",
      text: "RabbitMQ 用 vhost 为交换机、队列、绑定和权限提供逻辑边界。连接时选择 vhost。原题的 visual host 是拼写错误。",
      check:
        "测试与生产各有一个名为 jobs 的队列，位于不同 vhost。向测试环境发送时，先核对连接选中的 vhost，再查交换机和绑定。逻辑隔离仍可能共享机器资源。",
      sources: [
        { title: "虚拟主机文档", url: "https://www.rabbitmq.com/docs/vhosts" },
      ],
    },
  ],
  [
    "read-hb-java-c02af7bba6b249",
    {
      kind: "经典队列自 RabbitMQ 3.12 起忽略 lazy 设置",
      text: "旧资料比较了经典队列两种模式的内存使用。从 3.12 开始，旧的 lazy 模式设置会被忽略。阅读旧测试前先记下产品版本、队列类型和积压量。",
      check:
        "在较新版本只切换该参数，不能指望重现历史内存差异。先用同一条消息路径比较入队速率和确认速率。",
      sources: [
        {
          title: "RabbitMQ 旧模式",
          url: "https://www.rabbitmq.com/docs/lazy-queues",
        },
      ],
    },
  ],
  [
    "read-hb-java-9eb371e120e317",
    {
      kind: "新增分区不会重分配旧消息",
      text: "Kafka 扩分区只给后续写入更多选择。原有分区的历史记录仍留在原处。这里用普通消费组自动订阅，一个分区同一时刻只分给组内一名消费者。共享组可以让多个消费者读取同一分区，不能套用这一前提。fetch.min.bytes 的单位是字节，数据不够时相应等待上限由 fetch.max.wait.ms 控制。",
      check:
        "三个分区各积压一百条，暂停写入再扩成六个。原来的三百条仍在前三个分区，增加三个消费者无法把这三份旧积压自动拆成六份。先逐分区看积压和处理耗时。",
      sources: [
        {
          title: "Kafka 增加分区",
          url: "https://kafka.apache.org/40/operations/basic-kafka-operations/",
        },
        {
          title: "Kafka 消费配置",
          url: "https://kafka.apache.org/40/configuration/consumer-configs/",
        },
        {
          title: "Kafka 4.1 普通消费组与共享组",
          url: "https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaShareConsumer.html",
        },
      ],
    },
  ],
  [
    "read-a-tokenizer-0003",
    {
      kind: "BPE 编码看合并优先级",
      text: "经典 BPE 训练时逐步学出有先后次序的相邻符号合并规则。给新词编码时，在当前相邻且能合并的符号中先用优先级最高的规则，再重新看相邻关系。按词表做最长前缀匹配常见于 WordPiece。",
      check:
        "若 b+c 的规则排在 a+b 之前，且没有再合并的规则，输入 abc 会得到 a、bc。按最长前缀取则可能是 ab、c。只看词表，丢掉了规则的先后。",
      sources: [
        {
          title: "BPE 合并",
          url: "https://huggingface.co/learn/llm-course/en/chapter6/5",
        },
        {
          title: "WordPiece 对比",
          url: "https://huggingface.co/learn/llm-course/en/chapter6/6",
        },
      ],
    },
  ],
  [
    "read-hb-interview-26b46d8d78f9df",
    {
      kind: "元组固定的是每个位置所指的对象",
      text: "元组一旦建好就不能替换它的某个元素。如果这个元素指向列表，仍然能通过列表的方法修改内容。讨论并发安全时还要问哪些对象在共享、哪些操作需要同步。",
      check:
        "运行下例，得到 ([1, 2],)。只用一个线程就能复现内部变化。这个实验验证的是可变性，不能证明并发读写安全。",
      sources: [
        {
          title: "Python 数据模型",
          url: "https://docs.python.org/3/reference/datamodel.html#objects-values-and-types",
        },
      ],
      code: "values = [1]\npair = (values,)\nvalues.append(2)\nprint(pair)",
    },
  ],
  [
    "read-hb-java-c73c9c81cfb012",
    {
      kind: "依赖注入是控制反转的一种形式",
      text: "先问谁控制对象的创建和组装。在 Spring 中，容器可以接管这些工作，这体现控制反转。再看容器怎样把仓库交给服务，调用构造器传入就是一种依赖注入。",
      check:
        "把 Service 内部创建仓库的代码移到组装处，改用 new Service(fakeRepo)。即使没启动 Spring，也已经通过构造器注入了测试仓库。",
      sources: [
        {
          title: "Spring 容器",
          url: "https://docs.spring.io/spring-framework/reference/core/beans/introduction.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-460861307ef17e",
    {
      kind: "默认传播是 REQUIRED，默认隔离是 DEFAULT",
      text: "Spring 声明式事务的传播默认加入已有事务，没有事务时新建。隔离级别默认交给底层数据存储决定。加入已有事务时通常沿用已有事务的隔离设置。",
      check:
        "事务注解不变，换了数据库或改了连接的默认值。只看注解无法断定隔离级别，先确认是否开启新事务，再检查底层设置。",
      sources: [
        {
          title: "事务注解默认值",
          url: "https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html",
        },
        {
          title: "Isolation",
          url: "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/annotation/Isolation.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-86f50ceec802a0",
    {
      kind: "区分数据字典和业务表的表空间",
      text: "以 MySQL 8.4 为例，数据字典表位于 mysql.ibd。它记录表定义等元数据。订单行和对应索引的存放位置由订单表的表空间决定，可能是每表独立文件，也可能使用共享表空间。",
      check:
        "看到一个 orders.ibd 可以继续核对是否使用独立表空间。没有同名文件时先查建表和表空间信息，不能据此断定订单表不存在。",
      sources: [
        {
          title: "MySQL 数据字典",
          url: "https://dev.mysql.com/doc/refman/8.4/en/data-dictionary-transactional-storage.html",
        },
        {
          title: "独立表空间",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-file-per-table-tablespaces.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-a852d0fc257385",
    {
      kind: "整数的显示宽度不改变取值范围",
      text: "在 MySQL 8.4，整数显示宽度和 ZEROFILL 已弃用。选整数类型时看字节数、有无符号和实际范围，需要补零时在显示环节处理。",
      check:
        "旧定义里的 INT(4) 不会把有符号 INT 的最大值限制为 9999。工号 0012 如果需要保留前导零，还应考虑它是否应存为字符串。",
      sources: [
        {
          title: "MySQL 数值属性",
          url: "https://dev.mysql.com/doc/refman/8.4/en/numeric-type-attributes.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-a26a7c717793b4",
    {
      kind: "DATETIME 的字节数要计入小数秒",
      text: "MySQL 从 5.6.4 起创建的表采用新格式时，DATETIME 基础部分为 5 字节。小数秒精度为 0、1 至 2、3 至 4、5 至 6 时，分别额外需要 0、1、2、3 字节。",
      check:
        "DATETIME(0) 是 5 字节，DATETIME(6) 是 8 字节。执行计划里的 key_len 描述使用的索引键长度，不能拿来当作整行大小。",
      sources: [
        {
          title: "MySQL 存储空间",
          url: "https://dev.mysql.com/doc/refman/8.4/en/storage-requirements.html",
        },
      ],
    },
  ],
  [
    "read-hb-java-b987a3d4d508e6",
    {
      kind: "读写分离也要保留必要索引",
      text: "InnoDB 表总有聚簇索引。优先使用主键，其次寻找所有键列都非空的合适唯一索引，否则生成隐藏的聚簇索引。主库还要靠索引定位更新目标、维持唯一约束。",
      check:
        "更新一笔订单时，比较按唯一订单号定位与扫描全表的代价。每多一个二级索引又会增加维护成本，取舍应结合写入和查询负载。",
      sources: [
        {
          title: "InnoDB 索引",
          url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html",
        },
      ],
    },
  ],
  [
    "read-hb-interview-854d04d547a4bd",
    {
      kind: "端到端通信的保证取决于协议",
      text: "传输层把通信交给应用使用的端点。TCP 提供可靠、有序的字节流。UDP 传送数据报，自身不保证送达、去重或有序。",
      check:
        "用 UDP 连发编号 1、2、3，接收方只看到 3 和 1。不能因发送成功就断定 2 已到达。应用若需要确认，还得设计相应机制。",
      sources: [
        { title: "RFC 768", url: "https://www.rfc-editor.org/rfc/rfc768" },
      ],
    },
  ],
  [
    "read-hb-interview-2f89d48ea3cd5b",
    {
      kind: "握手经过哪些步骤，先看版本和连接场景",
      text: "某个 TLS 1.2 连接的消息顺序不能代表所有 HTTPS 连接。TLS 1.3 的基本模式包括临时密钥交换、只用预共享密钥，以及预共享密钥加临时密钥交换。预共享指连接双方事先已有共同的秘密。",
      check:
        "先标出协议版本，再问双方是否在沿用先前建立的会话信息。仅知道是 TLS 1.3，仍不能断定所有连接都走同一套消息流程。",
      sources: [
        {
          title: "RFC 8446 §2",
          url: "https://www.rfc-editor.org/rfc/rfc8446#section-2",
        },
      ],
    },
  ],
  [
    "read-hb-interview-0b5bd18cf38f2a",
    {
      kind: "SSE 的重连等待没有统一的三秒默认值",
      text: "EventSource 初始重连时间由实现决定。服务端事件流里的 retry 字段可用十进制整数设置毫秒数，客户端还可能因退避或网络状态而延后尝试。浏览器并发限制还受协议版本和协商结果影响。原生 EventSource 不提供任意请求头设置，仍可按应用环境使用适用的 Cookie 等机制，不要把凭据拼进网址。",
      check:
        "收到一行 retry: 5000，设置值为 5 秒。断开后网络仍不可用时，不能承诺第 5 秒一定恢复接收。",
      sources: [
        {
          title: "HTML 事件流",
          url: "https://html.spec.whatwg.org/multipage/server-sent-events.html",
        },
        {
          title: "MDN 事件流",
          url: "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events",
        },
      ],
    },
  ],
  [
    "read-hb-interview-2d2179e2432938",
    {
      kind: "先定义整条任务成功，再看分母",
      text: "设 A、B、C 为三步分别做对，且三步全对才算成功。全对概率为 P(A) × P(B∣A) × P(C∣A 且 B)。第二步只看第一步对的样本，第三步只看前两步都对的样本。直接乘三个总体正确率通常不成立，互相独立是一个充分条件。",
      check:
        "十个任务中，三步各自在相同的八个任务上成功。全对率为 8/10 × 8/8 × 8/8 = 80%。直接乘三个 80% 会得到 51.2%，和逐条计数不符。",
      sources: [
        {
          title: "宾州州立大学 STAT 414",
          url: "https://online.stat.psu.edu/stat414/Lesson04",
        },
      ],
    },
  ],
  [
    "read-j-redis-core-1022",
    {
      kind: "原文待补 · 本节不占新计划名额",
      text: "归档中这节只留下标题和 todo。这里保留原文及笔记入口，学习时可先看 Redis 基础课里的场景实验。",
      check:
        "例如统计同一用户当天是否已签到，可以给当天建集合，用用户编号作成员。连续两次 SADD 同一成员，第一次返回 1，第二次返回 0。换一天要换键并另定过期策略。",
      sources: [
        {
          title: "Redis SADD",
          url: "https://redis.io/docs/latest/commands/sadd/",
        },
      ],
    },
  ],
  [
    "read-hb-interview-654d55cb7cdd86",
    {
      kind: "Logos 补充 · 比较提示与程序校验",
      text: "归档在比较标题后中断。提示可以约定输出 JSON，程序仍需检查字段是否存在、类型和取值是否合法。Pydantic 2 可把通过检查的输入变成有类型的对象，在失败时提供字段位置和错误类型。默认可能转换输入，严格模式能限制转换。",
      check:
        "运行下例。2 通过，字符串形式的 2 和“很多”都因严格整数检查失败。即使数量合格，也要另外核验库存与授权。校验失败时只在可修复时有限重试，否则提示补充信息。",
      sources: [
        {
          title: "Pydantic 2 · 模型",
          url: "https://docs.pydantic.dev/latest/concepts/models/",
        },
        {
          title: "严格模式",
          url: "https://docs.pydantic.dev/latest/concepts/strict_mode/",
        },
      ],
      code: '# 在装有 Pydantic 2 的 Python 3 虚拟环境中运行\nfrom pydantic import BaseModel, ValidationError\n\nclass Order(BaseModel):\n    count: int\n\nfor raw in [\'{"count":2}\', \'{"count":"2"}\', \'{"count":"很多"}\']:\n    try:\n        print(Order.model_validate_json(raw, strict=True).count)\n    except ValidationError as exc:\n        error = exc.errors()[0]\n        print(error["loc"][0], error["type"])',
      matrix: [
        ["输入", "程序能判定什么", "仍须核实"],
        ["缺少 count", "缺少必填字段", "向谁补问数量"],
        ["count 是字符串", "严格模式拒绝整数位置上的字符串", "是否允许转换"],
        ["count 是整数 200", "符合这个类型定义", "是否超出库存或订单上限"],
      ],
    },
  ],
]);

export function withRevision(item) {
  const note = revisions[item.id];
  if (!note) return item;
  let previous = item.notes || [];
  if (item.id === "read-a-coding-0127") {
    // The bundled note mistakes an ordered merge loop for longest-prefix
    // lookup. Retain its independent example and the pinned catalog bytes.
    previous = previous.map((entry) =>
      entry.code
        ? {
            ...entry,
            text: entry.text.replace(/ 原示例编码的最长前缀匹配.*$/, ""),
          }
        : entry,
    );
  }
  const revised = { ...item, notes: [note, ...previous] };
  if (item.id === "read-hb-java-990acd2455acae") {
    revised.originalTitle = item.title;
    revised.title = "RabbitMQ 的虚拟主机（Virtual Host / vhost）有什么用途？";
  }
  if (item.id === "read-j-redis-core-1022") {
    revised.pending = true;
    revised.title = item.title + "（原文待补）";
  }
  return revised;
}
