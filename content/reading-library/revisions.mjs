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
      text: "Manus 对 Wide Research 的公开介绍可以支持并行分派给多个通用实例这一点。不能仅凭界面或这一功能，确认所有任务的模型供应商、固定分层或执行者数量。一名执行者也能分阶段计划、执行和验证。",
      check:
        "核对二十本彼此独立的书适合尝试并行。后一步要用前一步的授权结果时先串行。用相同样本测遗漏、冲突、耗时和费用。",
      sources: [
        {
          title: "Wide Research",
          url: "https://manus.im/blog/introducing-wide-research",
        },
        {
          title: "Manus 工程记录",
          url: "https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus",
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
      text: "Cursor 1.0 发布记录介绍了按个人和项目管理的 Memories 测试功能。项目规则、团队自订的 Markdown 资料目录与另接的工具服务各有独立的保存和读取条件。不能默认它们都会自动读写，或由此推断内部存储算法。",
      check:
        "查明哪项由用户设置、哪项随仓库共享、哪项依赖额外服务。核实适用的产品版本和项目范围后再说明能否跨项目读取。",
      sources: [
        { title: "Cursor 1.0", url: "https://cursor.com/changelog/1-0" },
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
      text: "Java 16 起，内部类可以声明普通静态成员。更早的规则仍允许声明常量变量，例如 static final int LIMIT = 3。另一个问题是嵌套类自身有没有 static 修饰符，这决定创建实例时是否需要外围实例。",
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
      text: "Kafka 扩分区只给后续写入更多选择。原有分区的历史记录仍留在原处。同一消费组内，一个分区同一时刻分给一名消费者。fetch.min.bytes 的单位是字节，数据不够时相应等待上限由 fetch.max.wait.ms 控制。",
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
      text: "EventSource 初始重连时间由实现决定。服务端事件流里的 retry 字段可用十进制整数设置毫秒数，客户端还可能因退避或网络状态而延后尝试。",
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
