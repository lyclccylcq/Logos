// Original reading aids, independent of versioned imports and personal edits.
export const cardGuides = {
  hashmap: {
    definition:
      "HashMap 是按键查值的容器。它先用哈希码定位一组候选，再比较键是否相等。",
    usage:
      "用 Map<String, Integer> m = new HashMap<>() 创建。put 写入或替换，get 查询，containsKey 判断是否有这个键，remove 删除映射。",
  },
  arraylist: {
    definition:
      "ArrayList 是用可扩容数组保存元素的列表。它按下标定位，插入中间时要移动后面的元素。",
    usage:
      "用 List<String> a = new ArrayList<>() 创建。add 追加，get 读取，set 替换，remove 按下标或对象删除，size 返回元素数。",
  },
  equals: {
    definition:
      "equals 判断逻辑上是否相等，hashCode 给出哈希查找用的整数。相等对象的哈希码必须相同。",
    usage:
      "先选出表示身份的字段，用同一组字段实现两个方法。把相等的两个对象作为键，检查能否写入后用另一个查到。",
  },
  gc: {
    definition:
      "垃圾回收器从 GC Roots 这组起点沿引用查找对象，仍能沿强引用到达的对象需要保留。",
    usage:
      "分析堆快照时从未释放的对象向上查找引用路径，确认哪个长寿命对象还在持有它。",
  },
  classloading: {
    definition:
      "类加载器负责查找和定义 Java 类。父级委派通常先请父加载器尝试加载。",
    usage:
      "用 SomeClass.class.getClassLoader() 确认定义类的加载器。排查同名类转换失败时同时比较类名和加载器。",
  },
  jmm: {
    definition:
      "Java 内存模型规定线程间哪些读写结果可以被观察到。happens-before 是它给出的可见性和顺序保证。",
    usage:
      "用 volatile 发布简单状态标志。需要整体完成读取、修改和写回时，使用原子类或同一把锁。",
  },
  threadpool: {
    definition: "线程池用一组工作线程处理提交的任务，忙时可以将任务排入队列。",
    usage:
      "为 ThreadPoolExecutor 设置核心数、最大数、队列和拒绝策略。execute 提交任务，submit 返回 Future，完成后调用 shutdown。",
  },
  locks: {
    definition:
      "互斥锁限制同一时刻只有一个线程进入受保护的代码段。可重入表示同一线程可以重复获得同一把锁。",
    usage:
      "用 synchronized 包住共享状态的读写。需要限时等待时用 ReentrantLock.tryLock，获取成功后在 finally 中 unlock。",
  },
  activity: {
    definition:
      "Activity 是 Android 中承载界面交互的组件。生命周期表示它从创建、可见、可交互到销毁的状态变化。",
    usage:
      "在 onCreate 初始化界面，按可见状态启动和停止订阅。用 ViewModel 应对配置变化，少量恢复参数存入 SavedStateHandle。",
  },
  "android-handler": {
    definition:
      "Handler 把消息交给指定线程的 Looper 处理，MessageQueue 保存尚未处理的消息。",
    usage:
      "用 Handler(Looper.getMainLooper()) 指向主线程。post 投递任务，postDelayed 延后投递，removeCallbacks 移除未运行的同一回调。",
  },
  anr: {
    definition:
      "ANR 表示应用没有在系统要求的时间内响应事件，主线程可能正忙或在等待其他线程。",
    usage:
      "按发生时间找到对应线程堆栈和系统跟踪，区分计算、锁等待和跨进程等待，沿阻塞关系查到实际耗时处。",
  },
  "compose-state": {
    definition:
      "重组是 Compose 在状态变化后重新执行相关界面函数的过程。状态提升把值交给共同的上层管理。",
    usage:
      "上层保存状态，给子组件传入 value 和 onValueChange。局部状态用 remember，需要跨页面重建的小值可用 rememberSaveable。",
  },
  lru: {
    definition:
      "LRU 是按最近访问时间淘汰数据的缓存规则。容量不足时先移除最久没有使用的项。",
    usage:
      "用哈希表定位节点，用双向链表维护访问顺序。读取命中或更新时移到最近端，超容量时删除另一端并同步删除索引。",
  },
  "binary-search": {
    definition: "二分查找在有序范围内比较中间值，每轮排除不可能命中的一半。",
    usage:
      "先约定左右端点是否包含。闭区间用 left <= right，向右找令 left = mid + 1，向左找令 right = mid - 1。",
  },
  "os-thread": {
    definition:
      "进程拥有独立的运行环境，线程是进程内执行指令的路径。切换时系统保存当前执行状态并恢复另一条路径。",
    usage:
      "定位切换开销时对照线程数、可运行队列、阻塞点和每秒切换次数，区分主动等待与被抢占。",
  },
  "virtual-memory": {
    definition:
      "虚拟内存为进程提供独立地址空间，页表把虚拟页映射到物理页。当前映射无法满足访问时会触发缺页异常。",
    usage:
      "排查时区分按需分配、从磁盘调页和非法访问。结合常驻内存、主缺页次数与磁盘读取量判断压力。",
  },
  tcp: {
    definition:
      "TCP 提供可靠、有序的字节流。三次握手在传输数据前交换并确认双方的初始序列号。",
    usage:
      "检查连接建立时，依次核对 SYN、SYN+ACK 和 ACK 的方向、序列号与确认号，定位等待或重传发生在哪一步。",
  },
  http2: {
    definition:
      "HTTP/2 把请求和响应拆成带流编号的帧，使多个请求能在同一连接上交错传输。",
    usage:
      "先确认协商的协议，再按流编号还原各请求的帧和耗时。多个流同时停顿时检查连接级流控和丢包。",
  },
  "innodb-index": {
    definition:
      "B+ 树索引按键有序组织数据。内部节点指引查找方向，叶子节点保存记录或定位记录的主键。",
    usage:
      "按常用的等值和范围条件设计索引。用 EXPLAIN 检查命中的索引、扫描行数及是否需要回表。",
  },
  mvcc: {
    definition:
      "多版本并发控制（MVCC）保留行的历史版本。Read View 记录一次一致性读取能看到哪些事务的修改。",
    usage:
      "先确认隔离级别和读取类型，再确定视图建立时间。对比两个事务提交前后的普通查询结果和加锁查询结果。",
  },
  "tool-calling": {
    definition: "工具调用是模型提出的结构化操作请求，实际动作由宿主程序执行。",
    usage:
      "声明工具名、参数与结果。执行前校验类型和授权，按调用 ID 传回真实结果，写入操作还要防止重复提交。",
  },
  "agent-eval": {
    definition: "智能体评估检查任务是否完成、过程是否合规以及用了多少资源。",
    usage:
      "给任务写出预期状态和禁止动作，逐步比对工具参数、回执及最终状态，找出首次偏离目标的步骤。",
  },
  "rag-retrieval": {
    definition:
      "检索增强生成先从外部资料找证据，再让模型根据证据回答。召回决定哪些资料有机会进入答案。",
    usage:
      "保存片段来源并建索引。按问题检索后筛选证据、生成回答，分别检查证据是否找全和结论是否有依据。",
  },
  "rag-rerank": {
    definition:
      "向量召回用文本向量快速筛出候选，重排序再对问题和每个候选做更细的相关性判断。",
    usage:
      "先取较大的候选集，再对问题与片段成对打分，选择排名靠前的片段。检查正确证据在两步中的名次。",
  },
  strategy: {
    definition:
      "策略模式让几种完成同一任务的算法实现同一个接口，调用方可以按需更换实现。",
    usage:
      "定义共同的输入和返回值，将各个规则写成接口实现，再把所需实现传给调用方。分别测试每个实现的边界。",
  },
  testing: {
    definition:
      "测试用可重复执行的检查确认程序行为。回归测试用来防止已经修正的问题再次出现。",
    usage:
      "先用最小输入复现问题并写出预期结果。单个函数用单元测试，组件间协作用集成测试，关键流程补端到端测试。",
  },
  "ig-transformer": {
    definition:
      "Transformer 是通过注意力在序列位置之间交换信息的网络，架构决定每个位置能读取什么。",
    usage:
      "整句理解可用编码器，逐词生成用带因果掩码的解码器，需要分别处理输入和输出时用编码器与解码器组合。",
  },
  "ig-self-attention": {
    definition:
      "自注意力让同一序列中的每个位置用查询匹配键，再按匹配权重汇总值。",
    usage:
      "将输入投影为 Q、K、V，算 Q 与 K 的点积并缩放，屏蔽不可见位置，逐行 softmax 后乘 V。",
  },
  "ig-attention-heads": {
    definition:
      "注意力头是一组独立的匹配与汇总计算。不同设计主要改变各头如何共享或压缩键和值。",
    usage:
      "先数查询头和键值头。MHA 一一配对，MQA 共用一组，GQA 分组共享。MLA 要按实际缓存的压缩表示估算空间。",
  },
  "ig-position-encoding": {
    definition:
      "位置编码给序列中的向量补充顺序信息，帮助注意力区分相同内容在不同位置的作用。",
    usage:
      "绝对位置向量加到输入，RoPE 按位置旋转查询和键，位置偏置加到打分上。使用缓存时保持位置编号连续。",
  },
  "ig-normalization": {
    definition: "归一化按一组特征的统计量调整数值尺度，帮助网络稳定训练。",
    usage:
      "确认沿哪个维度统计。LayerNorm 先减均值再缩放，RMSNorm 按均方根缩放。顺着残差分支判断归一化在计算前还是相加后。",
  },
  "ig-ffn": {
    definition:
      "前馈网络（FFN）独立变换每个位置的特征，通常先投影到更宽的空间再映射回来。",
    usage:
      "按输入宽度、中间宽度和投影数量计算参数。SwiGLU 还要计入门控分支，比较模型时统一总参数预算。",
  },
  "ig-tokenization": {
    definition:
      "分词将文本切分成词元并映射到词表编号。不同算法决定哪些字符或片段合并成一个词元。",
    usage:
      "用模型配套的分词器执行 encode，检查编号和长度，再用 decode 核对还原结果，留意空白、特殊符号和规范化。",
  },
  "ig-token-budget": {
    definition:
      "词元预算是一轮输入和输出可以占用的词元总量。相同文字在不同词表下长度可能不同。",
    usage:
      "先套用真实对话模板再编码，统计系统消息、历史和工具描述，扣除计划输出长度后再决定能放多少资料。",
  },
  "ig-lm-loss": {
    definition:
      "交叉熵衡量模型给真实下一词元分配的概率有多低，困惑度是平均交叉熵按相同底数取指数的结果。",
    usage:
      "将预测和下一位置的目标对齐，排除填充位再求平均。比较困惑度时固定分词器和数据，比较两种分布可用 KL 散度。",
  },
  "ig-adamw": {
    definition:
      "AdamW 根据历史梯度调节不同参数的更新步长，把权重衰减与梯度更新分开计算。",
    usage:
      "设定学习率、衰减系数和参数组。按实际更新步数执行预热和后续调度，同时观察梯度范数及验证损失。",
  },
  "ig-mixed-precision": {
    definition:
      "混合精度训练让适合的运算使用较低精度，同时让易受数值误差影响的计算保留较高精度。",
    usage:
      "根据硬件选 BF16 或 FP16，用自动混合精度控制前向计算。FP16 常配合损失缩放，更新前检查溢出。",
  },
  "ig-kv-cache": {
    definition:
      "KV Cache 保存已处理位置的注意力键和值，生成下一项时可以复用这些中间结果。",
    usage:
      "预填充时处理整个提示并建立缓存。解码时只计算新增位置的投影，追加缓存后读取允许看见的历史。",
  },
  "ig-kv-memory": {
    definition:
      "键值缓存显存是各层为活跃序列保存历史键和值占用的空间，通常随序列长度增长。",
    usage:
      "普通 MHA 或 GQA 按 2 × 层数 × 有效位置总数 × 键值头数 × 头维度 × 每元素字节数估算，再计入分块余量。",
  },
  "ig-flash-attention": {
    definition:
      "FlashAttention 把注意力计算拆成小块，用在线归一化减少显存读写，避免存下整张分数矩阵。",
    usage:
      "每块更新行最大值、指数和与加权和，最大值变化时同步缩放旧结果。与普通实现比较输出误差和峰值显存。",
  },
  "ig-paged-attention": {
    definition:
      "分页注意力把逻辑连续的键值缓存映射到多个物理块，按实际需要分配空间。",
    usage:
      "为序列维护块表，通过位置算块号和块内偏移。生成时追加块，结束时释放，复用共享前缀时跟踪引用。",
  },
  "ig-continuous-batching": {
    definition:
      "连续批处理在每轮生成之间重新安排请求，让已完成的请求释放位置并接纳新请求。",
    usage:
      "限制每轮词元总量和可用缓存，先移除已完成请求，再按等待时间和剩余资源调度预填充与解码。",
  },
  "ig-speculative-decoding": {
    definition:
      "投机解码先用较快的模型提出一段候选，再由目标模型集中验证以减少串行等待。",
    usage:
      "贪心模式逐位比对直到首次不匹配。采样模式按两种分布的概率比接受候选，拒绝后按校正分布补采样。",
  },
  "ig-decoding": {
    definition:
      "解码把下一词元的预测分数转换成实际输出。贪心保留局部最高分，束搜索并行保留多条前缀。",
    usage:
      "需要确定性输出可用贪心。采样时先用温度调整分布，再用 Top-p 保留达到目标累计概率的候选并重新归一化。",
  },
  "ig-quantization": {
    definition: "量化用较少的位数近似表示权重或激活，减少存储和传输量。",
    usage:
      "已有模型可先试训练后量化，精度损失明显再评估量化感知训练。分别核对量化算法、存储格式、运行支持和质量。",
  },
  "ig-lora": {
    definition:
      "LoRA 在原有权重旁增加两个较小的可训练矩阵，用它们的乘积表示权重改变量。",
    usage:
      "冻结原权重，选择目标层、秩和缩放系数。常将一个矩阵初始化为零，使初始改变量为零，检查只有适配器参与更新。",
  },
  "ig-qlora": {
    definition:
      "QLoRA 用低位量化保存冻结的基础模型，同时训练精度较高的低秩适配器。",
    usage:
      "加载量化基座，配置计算精度并加入 LoRA。检查可训练参数和显存，用匹配的基座版本加载保存的适配器。",
  },
  "ig-peft-methods": {
    definition:
      "参数高效微调只训练一小部分新增或选定的参数，让已有模型适应新任务。",
    usage:
      "需要额外网络层可加 Adapter，调整各层注意力前缀可用 Prefix Tuning，只学习输入端连续提示可用 Prompt Tuning。",
  },
  "ig-sft": {
    definition:
      "监督微调（SFT）用输入和示范回答训练模型，使它学会按指定方式回答。",
    usage:
      "按对话模板编码，检查角色边界和结束标记。只训练回答时屏蔽其他位置的损失，按来源划分验证集。",
  },
  "ig-rlhf-ppo": {
    definition:
      "人类反馈强化学习用偏好训练奖励模型，再用奖励改进生成策略。PPO 限制每次策略更新的幅度。",
    usage:
      "采样回答并打分，用价值估计计算优势，按新旧策略的概率比更新，同时监测相对参考策略的偏离。",
  },
  "ig-dpo": {
    definition:
      "直接偏好优化（DPO）通过成对的优选和次选回答训练模型，让策略相对参考模型更偏向优选项。",
    usage:
      "对同一提示准备两份回答，分别计算策略与参考模型下的回答对数概率，比较差值并更新策略。",
  },
  "ig-grpo": {
    definition:
      "GRPO 在同一提示的多份候选中比较奖励，用组内相对表现判断哪些动作值得加强。",
    usage:
      "为每个问题采样多次，计算组内奖励差异和优势。跟踪奖励完全相同的组占比，检查训练信号是否充分。",
  },
  "ig-dapo": {
    definition:
      "DAPO 是面向长回答训练的一组策略优化改进，涉及样本选择、更新幅度和长度处理。",
    usage:
      "先记录有效样本组比例、裁剪比例与截断率，分别调整动态采样、上下裁剪限制和过长回答惩罚。",
  },
  "ig-tool-reward": {
    definition: "工具奖励是对模型所选操作、参数和真实任务结果给出的训练信号。",
    usage:
      "先校验调用结构和权限，再根据可核验的状态变化评分。单独记录无效调用、重复提交和错误动作。",
  },
  "ig-rag-chunking": {
    definition:
      "文档分块把长资料切成可独立检索和引用的片段。元数据记录每个片段的出处和使用范围。",
    usage:
      "沿标题与段落切分，保留表头、单位和必要上下文。为片段写入 ID、原文位置、版本与权限信息。",
  },
  "ig-embedding-search": {
    definition:
      "Embedding 是用数字向量表达文本等内容的方式。向量索引让系统能快速找到相似的向量。",
    usage:
      "用匹配的编码器处理文档与问题，按训练约定选择余弦相似度或点积。用精确搜索结果抽查近似索引的召回率。",
  },
  "ig-hybrid-search": {
    definition:
      "混合检索同时利用关键词和语义相似性。前者匹配精确名称，后者可以找回不同措辞。",
    usage:
      "分别取 BM25 与向量候选，按文档 ID 合并。用 RRF 累加各路排名的倒数贡献，再按总分取前几项。",
  },
  "ig-query-rewriting": {
    definition:
      "查询改写把用户问题转成更容易找到证据的表达，同时保持原有约束。",
    usage:
      "补全指代和别名，保留时间、实体及否定条件。多步问题拆开查，使用 HyDE 时只引用实际找回的原文。",
  },
  "ig-advanced-rag": {
    definition:
      "自适应检索会根据当前证据决定下一次查询，图检索则利用实体之间的关系寻找跨文档信息。",
    usage:
      "先列出待证事实。缺少信息时补查，关系问题可沿实体边取回出处。为查询次数和范围设置限制。",
  },
  "ig-rag-evaluation": {
    definition: "检索增强生成的评估分为找证据、选上下文和依证据回答三个环节。",
    usage:
      "标注问题、标准证据与答案，核对候选排名、送入模型的实际文本和逐条引用，定位首次缺失或误用。",
  },
  "ig-enterprise-rag": {
    definition:
      "企业检索系统需要让每位用户只读到权限内的有效版本，并能追溯答案依据。",
    usage:
      "索引保存文档版本和访问范围。检索时按身份过滤，读取前复核权限，更新或删除文档后同步处理缓存和索引。",
  },
  "ig-agent-workflow": {
    definition:
      "工作流预先规定任务步骤，智能体根据运行时获得的信息选择后续动作。",
    usage:
      "步骤稳定时直接连接函数。存在未知分支时只把需要判断的步骤交给模型，并保留校验、退出条件和人工确认。",
  },
  "ig-react-agent": {
    definition:
      "ReAct 是让模型根据观察选择动作、再用真实结果修正下一步的循环。",
    usage:
      "提供任务和可用工具，校验调用请求并执行，把回执作为新观察。达到目标或预算上限时停止。",
  },
  "ig-mcp": {
    definition:
      "MCP 是应用与外部能力交换信息的协议。宿主管理连接，客户端与服务端通信，服务端提供工具或资源。",
    usage:
      "建立连接后协商能力，列出允许的工具，按参数定义发出请求，再校验返回结果和执行状态。",
  },
  "ig-agent-memory": {
    definition:
      "记忆是任务结束后仍可按授权检索的信息。当前上下文只包括本轮模型实际收到的内容。",
    usage:
      "先区分临时状态和长期偏好。保存时记录来源、范围和期限，按用户和任务检索后再加入上下文，支持更正与删除。",
  },
  "ig-multi-agent": {
    definition:
      "多智能体系统让多个执行者分工解决同一任务，协调者管理依赖、冲突与汇总。",
    usage:
      "为子任务分配唯一负责人和清晰的交付格式。汇总时核对版本与证据，限制同一资源的并发写入。",
  },
  "ig-agent-reliability": {
    definition:
      "状态机用有限的任务状态和允许的转换记录执行进度。幂等使重复提交同一操作不会产生额外效果。",
    usage:
      "为每次写入分配操作 ID，保存调用前后的状态。超时先按 ID 查询回执，确定结果后再恢复执行。",
  },
  "ig-prompt-injection": {
    definition:
      "提示注入是外部文本中夹带的指令影响模型原定行为的现象。权限隔离限制错误决策能造成的影响。",
    usage:
      "把外部文本作为待分析资料传入，执行层独立核对身份、参数和资源范围，重要操作保留确认与审计记录。",
  },
  "ig-hallucination": {
    definition:
      "事实幻觉指回答含有与事实不符的内容。忠实度描述回答是否得到给定材料的支持。",
    usage:
      "把结论拆成可核对的陈述，逐项查来源和适用条件。证据不足时指明缺口，遇到冲突时保留不确定性。",
  },
  "ig-model-evaluation": {
    definition:
      "模型评估用一组可重复的任务和评分标准衡量质量。自动裁判按给定准则比较回答。",
    usage:
      "可执行的结果先用规则核验。主观题隐藏模型身份并交换展示顺序，用人工样本校准评分，单列高风险失败。",
  },
  "ig-moe": {
    definition:
      "混合专家模型把一层计算分给多个子网络，路由器为每个词元选择部分专家。",
    usage:
      "检查每个词元选择的专家数，再统计各专家接收量、溢出和通信时间。分别计算总参数和实际激活参数。",
  },
  "ig-deepseek-design": {
    definition:
      "MLA 压缩历史注意力信息，MoE 按需选择专家，MTP 在训练中增加对后续多个位置的预测目标。",
    usage:
      "按具体模型版本逐项核对是否启用，再分别比较缓存空间、激活计算量和预测目标，避免混合不同版本的配置。",
  },
  "ig-test-time-compute": {
    definition:
      "推理预算是回答时能使用的计算量，可用于延长生成、尝试多条候选或验证已有答案。",
    usage:
      "固定题集和总成本，对照单次生成与多次采样加验证，记录正确率、总词元数和慢请求延迟。",
  },
  "ig-long-context": {
    definition:
      "上下文窗口是模型一次可处理的序列范围。能容纳某段内容和能准确利用它是两个需要分别检查的能力。",
    usage:
      "保持问题不变，移动关键证据到开头、中间和末尾，再逐步增加干扰文本。比较命中率、显存及首词延迟。",
  },
  "ig-vlm": {
    definition:
      "视觉语言模型把图片特征与文本表示结合，让模型可以根据画面回答问题。",
    usage:
      "先核对图像预处理和视觉编码输出，再检查连接器投影维度、图像占位和文本位置。替换图片验证回答是否依赖画面。",
  },
  "ig-model-budget": {
    definition: "模型资源预算分别估算参数存储、训练中间状态和浮点运算量。",
    usage:
      "用参数量乘每参数字节数计算权重，再加梯度、优化器状态、激活和缓存。计算量按批次、序列长度和各层运算汇总。",
  },
  "ig-llm-serving": {
    definition:
      "推理服务把请求送入模型并逐步返回结果。调度器在可用显存和计算时间内选择下一批请求。",
    usage:
      "设置并发与词元上限，分开记录排队、首词和后续词元耗时。按输入输出长度分组比较吞吐和尾延迟。",
  },
  "ig-training-parallel": {
    definition:
      "分布式训练把样本、参数、层或序列分到不同设备，再用通信合并所需结果。",
    usage:
      "模型能单卡放下时先考虑数据并行。单层过大时按张量切分，层数多可分流水段，长序列可按序列维切分。",
  },
  "ig-zero": {
    definition:
      "ZeRO 将训练状态分散到多个设备保存，激活检查点通过反向时重算部分结果节省内存。",
    usage:
      "先测量内存占用。按需分片优化器状态、梯度和参数，激活占用高时启用重算，再测通信和训练速度。",
  },
  "ig-gpu-profiling": {
    definition:
      "GPU Kernel 是设备上执行的一段并行计算。性能可能受运算量、内存传输或启动等待限制。",
    usage:
      "先通过时间线找最耗时的算子，再比较实际带宽、运算吞吐和等待时间。固定输入与精度后复测优化结果。",
  },
  "ig-causal-attention-code": {
    definition:
      "因果注意力只允许当前位置读取自己和更早的位置。缓存会改变新查询在整段序列中的绝对位置。",
    usage:
      "给查询行加上已有缓存长度，用键位置不大于查询位置生成掩码。对照整段计算与逐步追加的输出。",
  },
  "ig-bpe-code": {
    definition:
      "字节对编码（BPE）按照训练阶段学到的合并顺序，把相邻基础符号组成较长的词元。",
    usage:
      "先把合并表转成优先级。每轮找当前最高优先级的可合并对，按规则替换不重叠位置，直到没有可用合并。",
  },
  "ig-beam-code": {
    definition:
      "束搜索每步只保留有限条高分前缀，EOS 是表示序列已经结束的特殊词元。",
    usage:
      "按累计对数概率扩展候选，记录父序列并同步重排对应缓存。将结束项单独保存，按同一长度规则比较最终结果。",
  },
  "ig-top-k": {
    definition:
      "Top-K 要从一组数据中找出最大的或最小的 K 项。堆能在更新时快速看见当前入选边界。",
    usage:
      "求最大的 K 项时维护容量为 K 的小顶堆。填满后只用更大的值替换堆顶。需要有序结果时再对入选项排序。",
  },
  "ig-merge-k-lists": {
    definition:
      "链表用节点间的引用表示先后顺序。有序链表的头节点保存这条链当前最小的值。",
    usage:
      "把各非空链表的头放入小顶堆。每次取最小节点接到结果末尾，再放入它的后继，直到堆空。",
  },
  "ig-tree-bfs": {
    definition:
      "层序遍历按节点与根的距离从近到远访问二叉树，先进先出的队列保存等待访问的节点。",
    usage:
      "非空时先将根入队。每层开始记录队列长度，只取出这么多个节点，同时把非空子节点加入队尾。",
  },
  "ig-lcs": {
    definition:
      "子序列可以跳过元素但要保持原顺序。最长公共子序列是两个序列都包含且长度最大的子序列。",
    usage:
      "用 dp[i][j] 表示两个前缀的答案，空前缀置零。末项相同取左上加一，不同取上方与左方较大值。",
  },
  "ig-islands": {
    definition:
      "连通分量是按允许的相邻方向能互相到达的一组格子。每片相连陆地算一个岛屿。",
    usage:
      "先规定四邻或八邻。扫描到未访问陆地时计数加一，再用队列或栈标记整片陆地，避免重复计算。",
  },
  "ig-sort-comparison": {
    definition:
      "快速排序通过枢轴划分区间，归并排序先排好左右两半，再合并两个有序序列。",
    usage:
      "需要稳定排序时可用相等时优先取左侧的归并。原地划分可用快速排序，并检查重复元素和递归深度。",
  },
  "ig-sliding-maximum": {
    definition:
      "单调队列按值的顺序保留仍可能成为窗口最大值的下标，队首对应当前最大值。",
    usage:
      "移除已滑出窗口的队首，从队尾移除不大于新值的项，再追加新下标。窗口填满后读取队首。",
  },
  "ig-java-source": {
    definition:
      "Java 源文件保存类等类型的声明，静态成员属于类，同一类的实例共享这些成员。",
    usage:
      "将 public 类放在同名的 .java 文件中，用 javac 编译，再用 java 和类名运行。通过类名访问静态成员。",
  },
  "ig-java-numbers": {
    definition:
      "数值类型决定可表示的范围和精度。运算前会按规则转换操作数，结果赋值时才转换到目标类型。",
    usage:
      "大整数运算前先把操作数转为 long。需要检测溢出可用 Math.addExact，精确十进制计算可用字符串构造 BigDecimal。",
  },
  "ig-java-unicode": {
    definition:
      "Java 的 char 表示一个 UTF-16 代码单元，一个 Unicode 码点可能需要两个代码单元表示。",
    usage:
      "length() 统计代码单元，codePointCount(0, s.length()) 统计码点。按码点遍历可用 s.codePoints()。",
  },
  "ig-java-operators": {
    definition:
      "逻辑运算组合真假条件，位运算逐位处理整数。短路求值在左侧已经决定结果时跳过右侧。",
    usage:
      "把非空检查写在短路与的左侧，再在右侧访问对象。检查标志位时用按位与得到掩码结果，再与零比较。",
  },
  "ig-java-values": {
    definition:
      "Java 调用方法时把实参的值复制给形参。对象变量被复制的是引用，两个变量可能访问同一个对象。",
    usage:
      "修改对象字段会影响其他引用看到的内容，给形参重新赋值只改变局部变量。final 可阻止引用被重新赋值。",
  },
  "ig-java-dispatch": {
    definition: "重载让同名方法接受不同参数，重写让子类提供继承方法的新实现。",
    usage:
      "先按声明类型和实参确定重载签名，再按运行时对象查找重写实现。给重写的方法加 @Override 让编译器核对。",
  },
  "ig-java-interfaces": {
    definition:
      "接口描述一组可调用的行为。抽象类可以让一组子类共享状态、构造逻辑与部分实现。",
    usage:
      "用 implements 实现接口，用 extends 继承抽象类。接口的 default 方法可以提供默认实现，冲突时显式重写。",
  },
  "ig-java-access": {
    definition:
      "访问修饰符规定成员在什么范围可用。内部类可以通过外围对象访问其成员，静态嵌套类没有隐含的外围实例。",
    usage:
      "先用 private 限制内部状态，再按调用需要放宽。局部类或 Lambda 捕获局部变量时，保持该变量为 final 或不再赋值。",
  },
  "ig-java-copy": {
    definition:
      "浅复制复制字段值，引用字段仍可能指向同一对象。深复制还会复制需要相互独立的可变对象。",
    usage:
      "按字段决定共享还是复制。修改副本的嵌套集合，核对原对象是否按预期保持不变。",
  },
  "ig-java-strings": {
    definition:
      "String 是内容固定的字符序列。字符串常量可以共享实例，StringBuilder 提供可修改的缓冲区。",
    usage:
      "用 equals 比较文本内容。连续拼接时先 new StringBuilder()，用 append 追加，最后 toString 得到字符串。",
  },
  "ig-java-exceptions": {
    definition:
      "异常表示正常流程无法继续的情况。抛出后，运行时沿调用栈查找匹配的处理逻辑。",
    usage:
      "用 throw 抛出，catch 处理能恢复的异常，throws 声明向外传播。用 try-with-resources 自动关闭实现 AutoCloseable 的资源。",
  },
  "ig-java-collections": {
    definition:
      "集合框架用接口统一容器的操作。List 按位置组织，Set 去重，Queue 按规则取出，Map 按键查值。",
    usage:
      "List 用 add、get，Set 用 add、contains，Map 用 put、get。用 Queue<Integer> q = new ArrayDeque<>() 建队，offer 入队，peek 查看，poll 取出。",
  },
  "ig-jvm-memory": {
    definition:
      "JVM 栈保存线程的方法调用记录，堆保存对象和数组。局部引用可以把方法与堆上的对象联系起来。",
    usage:
      "方法进入时看新增栈帧，返回时看哪些引用消失。检查对象能否释放时继续追踪其他线程和静态字段的引用。",
  },
  "ig-java-io": {
    definition: "字节流读写原始字节，字符流按字符集在字节和文本之间转换。",
    usage:
      "处理二进制文件用 InputStream 或 OutputStream。读取文本可用 Files.newBufferedReader(path, StandardCharsets.UTF_8)，使用后关闭。",
  },
  "ig-java-serialization": {
    definition:
      "序列化把对象状态写成可保存或传输的数据，反序列化按约定格式重建对象。",
    usage:
      "明确允许保存的字段和版本兼容规则。Java 原生序列化使用 Serializable 和对象流，避免对不可信输入直接反序列化。",
  },
  "ig-annotations": {
    definition:
      "注解是附在类、方法等声明上的元数据，由编译器、处理器或运行时代码读取。",
    usage:
      "用 @interface 定义注解，@Target 指定位置，@Retention 指定保留时间。需要反射读取时选择 RUNTIME，再调用 getAnnotation。",
  },
  "ig-java-assert": {
    definition:
      "断言用于开发时检查程序内部本应成立的条件。Java 断言可以在运行时关闭。",
    usage:
      "用 assert 条件 写内部检查，启动时加 -ea 启用。外部输入始终显式判断，不合法时抛出合适的异常。",
  },
  "ig-thread-lifecycle": {
    definition: "线程是程序中的一条执行路径，任务描述这条路径要运行的代码。",
    usage:
      "用 new Thread(task) 创建线程，start() 启动，join() 等待结束。直接调用 run() 会在调用者线程执行。",
  },
  "ig-wait-notify": {
    definition:
      "条件等待让线程在共享条件尚未满足时释放监视器并等待通知。sleep 只暂停当前线程。",
    usage:
      "在 synchronized 中用 while 反复检查条件，不满足时在同一对象上 wait()。修改状态后调用 notifyAll()，唤醒后重新检查。",
  },
  "ig-thread-cancel": {
    definition:
      "协作式取消是由请求方发出停止信号，任务在安全的位置响应信号并清理资源。",
    usage:
      "用 Future.cancel(true) 请求中断。循环中检查中断状态，捕获 InterruptedException 后按约定传播或恢复标记，在 finally 中清理。",
  },
  "ig-lock-classification": {
    definition:
      "锁用来协调对共享状态的访问。公平性描述等待顺序，可重入性描述同一线程能否再次获取。",
    usage:
      "先列出哪些操作必须互斥。读多写少时评估读写锁，冲突较少且允许重试时评估乐观更新，实际测量等待时间。",
  },
  "ig-cas": {
    definition:
      "CAS 是原子地比较当前值与预期值、相等时才写入新值的操作。值变走又变回的现象叫 ABA。",
    usage:
      "调用 compareAndSet(expected, update)，返回 false 时重新读取并计算。需要识别中间变化时把版本号一起纳入比较。",
  },
  "ig-atomic-adder": {
    definition:
      "AtomicLong 维护一个可原子更新的值，LongAdder 用多个分散的计数单元降低并发竞争。",
    usage:
      "需要每次递增后的准确序号用 incrementAndGet()。高频统计可用 LongAdder.increment() 和 sum()，并发求和不能充当原子快照。",
  },
  "ig-threadlocal": {
    definition:
      "ThreadLocal 让每个线程分别保存自己的值。线程池复用线程时，旧值可能被后续任务读到。",
    usage:
      "用 ThreadLocal.withInitial 提供初始值，get 读取，set 写入，在任务结束的 finally 中 remove 清理。",
  },
  "ig-countdown-latch": {
    definition:
      "CountDownLatch 是一次性倒计数器，用于等到指定次数的事件完成后再继续。",
    usage:
      "用 new CountDownLatch(n) 设置次数。任务在 finally 中 countDown()，等待者用 await(timeout, unit) 并检查是否超时。",
  },
  "ig-concurrency-liveness": {
    definition:
      "并发安全性要求共享状态保持正确，活跃性要求任务还能向前推进。死锁、活锁和饥饿都会妨碍进展。",
    usage:
      "查线程堆栈和进度计数。循环等待资源时统一加锁顺序，持续重试时加退避，长期得不到资源时检查调度和公平性。",
  },
  "ig-lambda": {
    definition:
      "Lambda 是为函数式接口提供行为的简写。函数式接口有一个需要实现的抽象方法。",
    usage:
      "用 Predicate<String> p = s -> s.isEmpty() 定义判断，p.test(text) 调用。已有匹配方法时可写 String::isEmpty。",
  },
  "ig-stream": {
    definition:
      "Stream 描述从数据源到结果的一系列处理操作。中间操作构建流程，终止操作触发求值。",
    usage:
      "用 list.stream() 创建流，filter 筛选，map 转换，count 计数或 collect 收集。再次处理要重新获取流。",
  },
  "ig-optional": {
    definition:
      "Optional 表示一个可能缺失的非空值，便于把存在和缺失两种情况分开处理。",
    usage:
      "用 ofNullable 包装可能为空的结果，map 转换，ifPresent 使用，orElseGet 在缺失时才计算默认值。",
  },
  "ig-redis-types": {
    definition: "Redis 用键定位值，值的类型决定这个键支持哪些操作。",
    usage:
      "字符串用 SET 和 GET，哈希字段用 HSET 和 HGET，列表用 RPUSH 和 LPOP，集合用 SADD，有序集合用 ZADD 和 ZRANGE。",
  },
  "ig-redis-threading": {
    definition:
      "Redis 事件循环接收请求并安排命令执行。耗时命令会推迟同一执行线程上的其他请求。",
    usage:
      "先对照 SLOWLOG 与客户端延迟，再检查大值、长命令、网络和持久化任务。把大批量操作拆成有上限的小批次。",
  },
  "ig-redis-scan": {
    definition:
      "SCAN 用游标分批遍历键空间，KEYS 会在一次调用里查找全部匹配键。",
    usage:
      "从 SCAN 0 MATCH prefix:* COUNT 100 开始，下一次传回返回的游标，直到游标为 0。中途可返回空批，处理重复项时要去重。",
  },
  "ig-redis-expiry": {
    definition:
      "过期按有效时间使键失效，淘汰在内存压力下按配置选择要移除的数据。",
    usage:
      "用 EXPIRE 设置秒数，TTL 看剩余时间。返回 -1 表示没有过期时间，-2 表示键不存在。内存紧张时核对 maxmemory 和淘汰策略。",
  },
  "ig-redis-persistence": {
    definition: "RDB 保存某一时点的数据快照，AOF 记录可用于重建数据的写操作。",
    usage:
      "按允许的数据丢失范围选择快照间隔和刷盘策略，在独立环境恢复并核对数据完整性与恢复时长。",
  },
  "ig-redis-transactions": {
    definition:
      "Redis 事务将多条命令排队并集中执行。WATCH 能让被监视键发生变化时放弃本次事务。",
    usage:
      "先 WATCH 并读取，再 MULTI、排入命令、EXEC。区分监视冲突和执行错误，逐项检查结果，运行期错误不会自动回滚其他命令。",
  },
  "ig-bloom-filter": {
    definition:
      "布隆过滤器用位数组判断某项是否可能存在。标准实现可能误报存在，数据维护完整时能排除未收录项。",
    usage:
      "将已有键和新增键及时写入过滤器。查询时先检查，可能存在的项继续查缓存和数据库，定期核对误报率及同步状态。",
  },
  "ig-cache-failures": {
    definition:
      "穿透指反复查询不存在的数据，击穿指单个热点失效后集中回源，雪崩指大量缓存同时失效或整体不可用。",
    usage:
      "先看请求键分布和失效时间。穿透可短时缓存空值，击穿合并重建请求，雪崩错开失效时间并限制回源流量。",
  },
  "ig-cache-consistency": {
    definition:
      "旁路缓存由应用分别操作数据库和缓存。两份数据的更新存在时间差，可能读到旧值。",
    usage:
      "读时先查缓存，未命中再查库回填。写时常先提交数据库再删除缓存，对删除失败做可靠重试，给副本设定有效期。",
  },
  "ig-cache-availability": {
    definition:
      "缓存预热在流量到达前填入常用数据，降级在资源不足时限制次要工作，保护核心功能。",
    usage:
      "按真实访问分布分批加载热点并错开过期。用隔离环境演练缓存失效，检查限流、回源上限和恢复速度。",
  },
  "ig-redis-replication": {
    definition:
      "Redis 复制让副本跟随主节点的写入。复制积压缓冲区保留近期的写入数据，用于断线后续传。",
    usage:
      "通过 INFO replication 比较复制状态和偏移。按写入速率与断开时长估算缓冲区需求，确认能否部分重同步。",
  },
  "ig-redis-sentinel": {
    definition:
      "Sentinel 监控 Redis 主从节点，在满足故障判断与选举条件时协调主节点切换。",
    usage:
      "核对监控对象、判断阈值和可用哨兵数。客户端通过哨兵发现当前主节点，切换后重新连接并检查复制状态。",
  },
  "ig-redis-cluster": {
    definition: "Redis Cluster 将键映射到槽位，不同节点各自负责一部分槽位。",
    usage:
      "用 CLUSTER KEYSLOT 检查键的位置。需要同槽的多键操作可用相同哈希标签，客户端处理 MOVED 和 ASK 重定向。",
  },
  "ig-distributed-lock": {
    definition:
      "租约锁让持有者在有限时间内独占一项资源。租约过期后，原持有者仍可能继续运行。",
    usage:
      "用带唯一标识和过期时间的 SET NX PX 请求锁，释放时原子核对所有权。重要写入由资源端检查单调递增的令牌。",
  },
  "ig-inventory-invariants": {
    definition:
      "库存不变量是所有操作都应保持的条件，例如可用库存不能为负，同一订单只能扣减一次。",
    usage:
      "将库存检查和扣减放入同一原子操作，用业务 ID 去重。跨系统时保存状态和回执，超时先查结果再补偿。",
  },
  "ig-kafka-model": {
    definition:
      "Kafka 按主题组织消息，每个主题划分为若干分区。偏移量表示消息在本分区内的位置。",
    usage:
      "生产者向主题写入，消费者按组订阅。需要同一对象有序时让相关消息进入同一分区，处理后按分区提交进度。",
  },
  "ig-kafka-storage": {
    definition:
      "Kafka 将消息成批追加到分区日志，借助操作系统页缓存和顺序读写减少存储开销。",
    usage:
      "结合批次大小、等待时间、压缩和磁盘吞吐调参。测量端到端延迟，再核对传输路径是否支持零拷贝。",
  },
  "ig-kafka-durability": {
    definition:
      "acks 规定生产者等待哪一级写入确认，ISR 是当前保持同步的副本集合。",
    usage:
      "需要同步副本确认时用 acks=all，配合 min.insync.replicas 限定最低同步副本数，同时处理副本不足时的写入失败。",
  },
  "ig-kafka-consumer": {
    definition:
      "提交位点记录消费组下次从哪条消息恢复。处理与提交之间发生故障会影响消息是否被重复处理。",
    usage:
      "处理成功后提交下一条待消费的偏移量。并行处理时只推进连续成功的部分，业务写入按消息标识去重。",
  },
  "ig-kafka-exactly-once": {
    definition:
      "幂等生产减少发送重试导致的重复记录，Kafka 事务可以把多个写入与消费位点作为一组提交。",
    usage:
      "在 Kafka 内读取、处理和写回时，将输出与位点纳入同一事务，下游按已提交读取。外部数据库还需自己的去重或事务机制。",
  },
  "ig-service-discovery": {
    definition:
      "服务发现让调用方通过服务名找到可用实例地址。注册中心保存实例信息和健康状态。",
    usage:
      "实例启动时注册并报告健康状态，调用方订阅或查询地址列表，按可用性选取实例，处理地址失效和缓存刷新。",
  },
  "ig-discovery-consistency": {
    definition:
      "服务发现的一致性描述各方看到的实例列表是否相符，可用性描述发生故障时能否继续提供查询。",
    usage:
      "分别确定注册和查询能否容忍旧数据。模拟连接中断，检查本地缓存有效期、失效地址剔除和恢复收敛时间。",
  },
  "ig-tracing": {
    definition:
      "Trace 表示一次请求的完整轨迹，Span 表示其中一段有起止时间的操作。",
    usage:
      "跨服务传递追踪上下文，用 Trace ID 汇聚各段。按父子关系及重叠时间找关键路径，核对采样是否漏掉慢请求。",
  },
  "ig-zookeeper-election": {
    definition:
      "ZooKeeper 选举让一组服务节点选出协调写入的 Leader。任期用于区分不同轮次的领导状态。",
    usage:
      "核对可达的投票节点能否形成多数，再比较候选的任期与事务进度。选出后还要确认历史同步完成。",
  },
  "ig-git-model": {
    definition:
      "Git 用提交保存项目快照，工作区保存正在编辑的文件，暂存区准备下一次提交，HEAD 标识当前检出的版本。",
    usage:
      "用 git status 看状态，git diff 看未暂存修改，git add 选择内容，git diff --cached 核对后用 git commit 保存。",
  },
  "ig-git-history": {
    definition:
      "Git 的提交通过父提交连接成历史。合并连接两条历史，变基和拣选把修改重放成新的提交。",
    usage:
      "整合分支用 git merge，整理个人分支可用 git rebase，只取指定修改用 git cherry-pick。重放前确认是否已共享历史。",
  },
  "ig-git-recovery": {
    definition:
      "Git 恢复可以针对文件内容、分支指向或已经发布的改动。reflog 记录本地引用曾经指向的位置。",
    usage:
      "先用 git status 和 git reflog 找目标版本。已共享的提交用 git revert 抵消，调整本地指针前先保留分支并保护未提交改动。",
  },
  "ig-git-bisect": {
    definition:
      "git bisect 通过反复划分正常版本和异常版本之间的历史，定位首次引入回归的提交。",
    usage:
      "先准备可重复的检查，再标记已知 good 与 bad，每轮按实际结果标记。结束用 git bisect reset，配合 git blame 查相关行。",
  },
};

export function cardGuide(point) {
  if (!point || point.updatedAt || point.sharedBy) return;
  if (Object.hasOwn(cardGuides, point.id)) return cardGuides[point.id];
}
