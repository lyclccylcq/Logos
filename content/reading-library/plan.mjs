// Only navigation and prerequisites live here. Source prose is never summarized.
const define = (id, title, description, stages, prerequisites = []) => ({
  id,
  title,
  description,
  prerequisites,
  stages: stages.map(([title, description], index) => ({
    id: index + 1,
    title,
    description,
  })),
});
// These two sources belong to the linked supplement. Keep the navigation
// separate from the technical stages in the checksummed base catalog.
export const learningGuides = {
  ...define(
    "learning-guides",
    "学习路径与资源导航",
    "按需查阅学习方法、Java 路线、常见问题和学习资源。原文中的版本与推荐仅供参考。",
    [
      ["学习方法与 Java 路线", "查阅学习建议，了解前置知识、后端框架与工程工具。"],
      ["学习资源", "查找课程、技术社区、练习平台和辅助工具。"],
    ],
  ),
  kind: "guide",
  sourceIds: ["j-roadmap", "j-resources"],
};

export const subjects = [
  define(
    "java",
    "Java 语言与常用库",
    "从语法和对象模型，逐步进入集合、异常、I/O 与函数式编程。",
    [
      ["语言与数据类型", "先理解源文件、变量、数值、运算符与控制流。"],
      ["对象模型与类型系统", "建立封装、继承、多态、接口与内部类之间的联系。"],
      ["字符串与集合", "在对象语义基础上学习常用容器、比较和哈希契约。"],
      ["异常、I/O 与反射", "理解资源、失败处理、序列化与运行时元数据。"],
      [
        "Java 8 与函数式设计",
        "先掌握 Lambda 和函数式接口，再读 Stream、Optional 与重构案例。",
      ],
    ],
  ),
  define(
    "jvm",
    "JVM 与对象生命周期",
    "先区分内存区域，再理解加载、回收及泄漏。",
    [
      ["运行时内存", "先区分堆、栈、对象与引用。"],
      ["类加载", "理解 class、类身份与加载委派。"],
      ["垃圾回收", "从可达性和回收时机理解对象生命周期。"],
      ["泄漏与排查", "在对象可达性基础上分析无法释放的引用。"],
    ],
    ["java"],
  ),
  define(
    "concurrency",
    "Java 并发",
    "按执行模型 → 内存可见性 → 锁与原子操作 → 协作与隔离推进。",
    [
      ["线程与执行模型", "先理解创建、启动、状态、同步与异步。"],
      ["安全性与内存模型", "区分原子性、可见性、有序性及活跃性问题。"],
      [
        "同步、锁与 CAS",
        "先读互斥和等待机制，再读乐观更新、原子类及版本边界。",
      ],
      [
        "线程协作与隔离",
        "结合完整代码学习条件等待、CountDownLatch 和 ThreadLocal。",
      ],
      ["性能与历史实现", "在前述机制基础上辨认锁优化和历史 JVM 实现。"],
    ],
    ["java", "jvm"],
  ),
  define(
    "redis",
    "Redis 与缓存",
    "从数据模型进入单机机制，再学习缓存、一致性与高可用。",
    [
      ["数据模型与命令", "先认识 Redis、数据类型、命令及适用场景。"],
      ["内存与访问机制", "学习线程模型、过期、淘汰与线上扫描的代价。"],
      ["持久化与事务", "理解 RDB、AOF、事务执行和失败边界。"],
      ["缓存模式与一致性", "先读更新模式，再读穿透、击穿、雪崩、预热与降级。"],
      [
        "复制、集群与工程案例",
        "在单机语义基础上学习复制、哨兵、集群、租约锁和完整实操。",
      ],
    ],
  ),
  define(
    "kafka",
    "Kafka 与消息系统",
    "先认识分区日志，再理解吞吐机制与投递可靠性。",
    [
      ["模型与术语", "先建立 Topic、Partition、Offset 和消费组的概念。"],
      ["日志与吞吐", "学习顺序 I/O、页缓存、零拷贝和批处理。"],
      ["消息可靠性", "沿生产者、Broker 和消费者逐段分析消息丢失、确认及重试。"],
      ["综合复盘", "回看原文章总结，核对配置与版本限制。"],
    ],
  ),
  define(
    "distributed",
    "分布式基础",
    "从服务拆分的动机，逐步进入注册发现、一致性与可观测性。",
    [
      ["架构演进", "先理解单体、集群、微服务与地址变化问题。"],
      ["注册与发现", "理解注册、查询、健康检查与心跳。"],
      ["选举与一致性", "先认识协议目标，再读选举过程、日志状态及多数派。"],
      ["链路追踪", "学习 Trace、Span、上下文、采样与存储。"],
      ["组件与系统案例", "在协议和机制基础上比较实现、组件及部署案例。"],
    ],
  ),
  define(
    "git",
    "Git 与工程协作",
    "从快照和工作区进入日常操作、分支、历史与排障。",
    [
      ["版本模型", "建立对象、工作区、暂存区、分支、标签和 HEAD 的联系。"],
      ["日常提交", "练习克隆、文件操作、状态与提交。"],
      ["分支与远程协作", "学习合并、暂存、远程引用和同步。"],
      ["历史与恢复", "区分重放、撤销、引用移动、差异与 reflog。"],
      ["排障与仓库维护", "使用 blame、bisect、子模块和归档等工具。"],
    ],
  ),
  define(
    "llm",
    "LLM 基础与训练",
    "先理解文本如何进入模型，再学习 Transformer、训练与对齐。",
    [
      ["文本表示与生成基础", "从分词、词表和 token 预算开始。"],
      ["Transformer 机制", "按整体架构、注意力、位置、归一化和前馈网络学习。"],
      ["损失与优化", "理解训练目标、优化器、调度和数值问题。"],
      ["监督微调与 PEFT", "先读数据与 SFT，再读 LoRA、QLoRA 等参数高效方法。"],
      [
        "偏好对齐与强化学习",
        "在训练基础上学习 RLHF、PPO、DPO、GRPO 和奖励设计。",
      ],
    ],
  ),
  define(
    "inference",
    "推理与部署",
    "从生成规则和缓存进入访存优化、调度和量化。",
    [
      ["自回归生成与解码", "先理解贪心、Beam、采样与重复控制。"],
      ["缓存与内存", "理解 KV Cache、显存计算及缓存缩减。"],
      ["注意力与调度优化", "再读 FlashAttention、分页、连续批处理及投机解码。"],
      ["量化与执行框架", "区分量化机制、格式、后端和执行条件。"],
      ["部署与并行", "在单机理解基础上学习分布式部署及并行方式。"],
    ],
    ["llm"],
  ),
  define(
    "rag",
    "RAG 与检索",
    "从完整流程进入索引、检索、重排、评估与企业系统。",
    [
      ["RAG 基础", "先理解检索与生成如何协作。"],
      ["文档与索引", "学习解析、切块、元数据和向量表示。"],
      ["召回与重排", "区分关键词、向量、混合检索、查询改写和重排。"],
      ["高级检索与评估", "理解 Agentic RAG、图检索与分阶段评估。"],
      ["系统设计", "再结合企业知识库设计权限、更新与可观测性。"],
    ],
    ["llm"],
  ),
  define(
    "agents",
    "Agent 与工具系统",
    "从基本循环进入工具、协议、记忆、协作与可靠执行。",
    [
      ["基本模型", "理解 Agent 的组成、循环和适用任务。"],
      ["推理与工具调用", "学习 ReAct、工具模式与执行边界。"],
      ["协议与记忆", "在工具调用基础上阅读 MCP 与记忆系统。"],
      ["协作与框架", "理解多 Agent 协调、冲突与框架边界。"],
      ["可靠系统设计", "最后处理恢复、幂等、审计、预算与系统架构。"],
    ],
    ["llm", "rag"],
  ),
  define(
    "safety",
    "安全与评估",
    "先认识风险，再讨论幻觉、度量和评估方法。",
    [
      ["安全风险", "识别注入、越权、数据泄漏与防御边界。"],
      ["事实与幻觉", "理解幻觉类型、证据约束与缓解方法。"],
      ["模型与系统评估", "区分评估维度、人工判断、自动指标与评判模型。"],
    ],
    ["llm", "agents"],
  ),
  define(
    "frontier",
    "模型架构与扩展",
    "在模型基础上学习 MoE、推理预算、长上下文及多模态。",
    [
      ["稀疏模型与路由", "先理解专家、路由、容量及负载均衡。"],
      ["公开模型案例", "区分公开报告与未经验证的模型比较。"],
      ["推理预算", "理解采样、搜索、验证与 Test-time Compute。"],
      ["长上下文", "再讨论位置扩展、训练与有效信息利用。"],
      ["多模态与历史展望", "阅读多模态架构；趋势表仅作为原作者当时观点。"],
    ],
    ["llm", "inference"],
  ),
  define(
    "coding",
    "代码实现与复杂度",
    "先掌握对应概念，再按实现依赖阅读完整代码。",
    [
      ["表示与检索实现", "先读向量相似度和分词实现。"],
      ["注意力实现", "从单头到多头，再读位置机制和缓存。"],
      ["搜索与微调实现", "学习 Beam Search 与 LoRA 参数化。"],
      ["计算量与算法复习", "核对 FLOPs 假设，并查看算法题清单。"],
    ],
    ["llm", "inference", "rag"],
  ),
  define(
    "systems",
    "LLM 系统设计",
    "整合前面的机制，阅读推理服务和训练系统。",
    [
      ["推理服务", "把调度、缓存、流式输出和可靠性放到同一架构中。"],
      ["训练与并行", "比较数据、张量、流水线并行和 ZeRO 的分片边界。"],
    ],
    ["llm", "inference", "agents"],
  ),
  define(
    "review",
    "综合面试复习",
    "保留技术问答组，作为完成主题学习后的交叉复习。",
    [
      [
        "跨领域问题组",
        "保留题目上下文与原文问法；公司、日期和频次不作为已核实事实。",
      ],
      [
        "原作者频次统计",
        "保留统计原貌供溯源，不能把它当作平台的学习排序依据。",
      ],
    ],
    ["llm", "rag", "agents", "inference"],
  ),
];

const basics = [
  ["java", 1, [1, 67, 2, 14, 6, 7, 3, 4, 5, 15, 8, 9]],
  [
    "java",
    2,
    [21, 16, 12, 13, 10, 11, 17, 18, 19, 22, 23, 24, 25, 26, 27, 28, 20],
  ],
  [
    "java",
    3,
    [
      29, 30, 31, 32, 33, 34, 35, 36, 57, 58, 59, 55, 60, 56, 65, 63, 54, 66,
      61, 62, 64,
    ],
  ],
  ["java", 4, [42, 41, 40, 43, 37, 38, 39, 68, 69, 70, 76, 79, 80]],
  ["jvm", 1, [72]],
  ["jvm", 2, [71, 78]],
  ["jvm", 3, [73, 74, 75]],
  ["jvm", 4, [77]],
  ["concurrency", 1, [44, 48, 50, 46, 47]],
  ["concurrency", 3, [49, 51, 45]],
  ["concurrency", 4, [52, 53]],
];
const baseDefault = {
  "j-annotation": ["java", 4, 900],
  "j-lambda": ["java", 5, 100],
  "j-optional": ["java", 5, 300],
  "j-stream": ["java", 5, 200],
  "j-functional": ["java", 5, 400],
  "j-threads": ["concurrency", 2, 100],
  "j-jmm": ["concurrency", 2, 200],
  "j-locks": ["concurrency", 3, 200],
  "j-cas": ["concurrency", 3, 400],
  "j-atomic": ["concurrency", 3, 500],
  "j-latch": ["concurrency", 4, 200],
  "j-threadlocal": ["concurrency", 4, 400],
  "j-redis-core": ["redis", 1, 200],
  "j-redis-questions": ["redis", 1, 800],
  "j-redis-types": ["redis", 1, 100],
  "j-redis-persistence": ["redis", 3, 100],
  "j-redis-transaction": ["redis", 3, 300],
  "j-redis-consistency": ["redis", 4, 100],
  "j-redis-failures": ["redis", 4, 300],
  "j-redis-incident": ["redis", 4, 600],
  "j-redis-lock": ["redis", 5, 500],
  "j-redis-replication": ["redis", 5, 700],
  "j-kafka-perf": ["kafka", 2, 100],
  "j-kafka-delivery": ["kafka", 3, 100],
  "j-discovery": ["distributed", 2, 100],
  "j-zookeeper": ["distributed", 3, 100],
  "j-tracing": ["distributed", 4, 100],
  "j-git": ["git", 2, 100],
  "a-tokenizer": ["llm", 1, 100],
  "a-transformer": ["llm", 2, 100],
  "a-optimization": ["llm", 3, 100],
  "a-sft": ["llm", 4, 100],
  "a-peft": ["llm", 4, 200],
  "a-alignment": ["llm", 5, 100],
  "a-decoding": ["inference", 1, 100],
  "a-inference": ["inference", 3, 100],
  "a-quantization": ["inference", 4, 100],
  "a-rag": ["rag", 1, 100],
  "a-agent": ["agents", 1, 100],
  "a-safety": ["safety", 1, 100],
  "a-hot": ["frontier", 2, 100],
  "a-coding": ["coding", 2, 100],
  "a-system": ["systems", 1, 100],
  "a-questions": ["review", 1, 100],
};
export function placeSection(sourceId, index, heading) {
  const n = index + 1;
  if (sourceId === "j-basics") {
    const question = Number(heading.match(/^(\d+)\./)?.[1]);
    const group = basics.find((entry) => entry[2].includes(question));
    if (!group) throw new Error("Unmapped Java question: " + heading);
    return {
      subjectId: group[0],
      stage: group[1],
      order: group[2].indexOf(question) + 1,
      questionNumber: question,
    };
  }
  let [subjectId, stage, order] = baseDefault[sourceId] || [];
  if (!subjectId) throw new Error("Unmapped source: " + sourceId);
  if (sourceId === "a-inference") stage = n === 1 ? 2 : n === 6 ? 4 : 3;
  if (sourceId === "a-quantization") stage = n >= 4 ? 5 : 4;
  if (sourceId === "a-rag") stage = { 1: 1, 2: 2, 3: 3, 4: 3, 5: 4 }[n];
  if (sourceId === "a-agent")
    stage = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 3, 6: 4, 7: 4 }[n];
  if (sourceId === "a-safety") stage = n;
  if (sourceId === "a-hot") stage = { 1: 2, 2: 1, 3: 3, 4: 4, 5: 5, 6: 5 }[n];
  if (sourceId === "a-coding") {
    stage = { 1: 2, 2: 2, 3: 4, 4: 1, 5: 3, 6: 2, 7: 3, 8: 1, 9: 2, 10: 4 }[n];
    order = {
      1: 100,
      2: 200,
      3: 100,
      4: 200,
      5: 100,
      6: 400,
      7: 200,
      8: 100,
      9: 300,
      10: 200,
    }[n];
  }
  if (sourceId === "a-system") {
    if (n === 2) return { subjectId: "rag", stage: 5, order: 100 };
    if (n === 4) return { subjectId: "agents", stage: 5, order: 100 };
    stage = n === 3 ? 2 : 1;
  }
  if (sourceId === "a-questions" && /频率统计/.test(heading)) stage = 2;
  if (sourceId === "j-kafka-delivery" && n === 1) stage = 1;
  if (sourceId === "j-kafka-delivery" && /总结/.test(heading)) stage = 4;
  if (sourceId === "j-kafka-perf" && /总结/.test(heading)) stage = 4;
  if (sourceId === "j-discovery") stage = n === 1 ? 1 : n >= 3 ? 5 : 2;
  if (sourceId === "j-tracing" && /业界|Zipkin|总结/.test(heading)) stage = 5;
  if (sourceId === "j-threads" && /活跃性/.test(heading)) {
    stage = 4;
    order = 700;
  }
  if (sourceId === "j-threads" && /性能|总结/.test(heading)) stage = 5;
  if (sourceId === "j-locks" && /锁升级|锁优化/.test(heading)) stage = 5;
  if (sourceId === "j-redis-core") {
    stage = /数据结构|常见应用/.test(heading)
      ? 1
      : /内存/.test(heading)
        ? 2
        : /事务|持久化/.test(heading)
          ? 3
          : /缓存/.test(heading)
            ? 4
            : 5;
    order =
      stage === 1
        ? 20
        : stage === 2
          ? /失效/.test(heading)
            ? 100
            : 200
          : stage === 3
            ? /持久化/.test(heading)
              ? 200
              : 400
            : stage === 4
              ? /更新/.test(heading)
                ? 200
                : 400
              : 100;
  }
  if (sourceId === "j-redis-questions") {
    const q = Number(heading.match(/^(\d+)[、.]/)?.[1]);
    stage = [1, 2, 3, 4, 16, 20].includes(q)
      ? 1
      : [6, 8, 17, 18, 19].includes(q)
        ? 2
        : [5, 9, 10, 11, 12].includes(q)
          ? 3
          : q === 7
            ? 4
            : 5;
    if (q === 19) stage = 4;
    order = {
      1: 5,
      2: 150,
      3: 160,
      4: 170,
      5: 250,
      6: 10,
      7: 500,
      8: 210,
      9: 500,
      10: 510,
      11: 520,
      12: 530,
      13: 200,
      14: 210,
      15: 220,
      16: 180,
      17: 300,
      18: 310,
      19: 550,
      20: 190,
    }[q];
  }
  if (sourceId === "j-git") {
    stage =
      /Git简介|基本概念|工作区|本地版本库|暂存区|远程版本库（|以上概念|主分支|标签|HEAD/.test(
        heading,
      )
        ? 1
        : /git (clone|config|status|add|commit|mv|rm)|准备阶段|常用操作|操作文件|小结/.test(
              heading,
            )
          ? 2
          : /git (log|cherry-pick|reset|rebase|revert|diff|reflog)|操作历史/.test(
                heading,
              )
            ? 4
            : /git (blame|bisect|submodule|gc|archive)|问题排查|更多操作/.test(
                  heading,
                )
              ? 5
              : 3;
  }
  return { subjectId, stage, order: order + n };
}

export function topicFor(section) {
  const {
    sourceId: id,
    originalHeading: heading,
    subjectId,
    questionNumber: q,
  } = section;
  let title = section.title;
  if (id === "j-basics") {
    if ([1, 2, 67].includes(q)) title = "源文件、包与语言基础";
    else if ([14, 6, 15, 8, 9].includes(q)) title = "数值类型、转换与运算";
    else if ([3, 4, 5].includes(q)) title = "布尔运算与控制流";
    else if (q >= 29 && q <= 36) title = "String 与文本处理";
    else if ([57, 58, 59, 62, 64].includes(q)) title = "集合框架与接口";
    else if ([55, 60, 61].includes(q)) title = "List、存储结构与去重";
    else if ([56, 65, 63].includes(q)) title = "哈希、相等性与集合契约";
    else if ([54, 66].includes(q)) title = "排序、比较与 TreeSet";
    else if ([37, 38, 40, 41, 42, 43].includes(q)) title = "异常体系与控制流";
    else if ([68, 69].includes(q)) title = "I/O：字节、字符与编码";
    else if ([44, 48, 50, 47].includes(q)) title = "线程创建、状态与生命周期";
    else if ([52, 53].includes(q)) title = "多线程协作完整练习";
  }
  if (id === "j-lambda") title = "Lambda 与函数式接口";
  if (id === "j-optional") title = "Optional 与空值建模";
  if (id === "j-stream") title = "Stream 管道与操作语义";
  if (id === "j-functional") title = "函数式重构完整案例";
  if (id === "j-annotation") title = "反射与注解实现";
  if (id === "j-jmm" || (id === "j-threads" && /安全/.test(heading)))
    title = "线程安全与 Java 内存模型";
  if (id === "j-cas") title = "CAS、ABA 与自旋边界";
  if (id === "j-atomic") title = "原子类与并发计数";
  if (id === "j-locks")
    title = section.stage === 5 ? "JVM 历史锁实现与优化" : "锁的性质与分类";
  if (id === "j-threadlocal") title = "ThreadLocal、引用与生命周期";
  if (id === "j-latch") title = "CountDownLatch 与任务协作";
  if (
    id === "j-redis-types" ||
    (id === "j-redis-core" && /数据结构/.test(heading)) ||
    (id === "j-redis-questions" &&
      [2, 3, 4].includes(Number(heading.match(/^(\d+)/)?.[1])))
  )
    title = "数据类型、命令与应用";
  if (
    id === "j-redis-persistence" ||
    (id === "j-redis-core" && /持久化/.test(heading)) ||
    (id === "j-redis-questions" && /^5[、.]/.test(heading))
  )
    title = "持久化：RDB 与 AOF";
  if (
    id === "j-redis-transaction" ||
    (id === "j-redis-core" && /事务/.test(heading)) ||
    (id === "j-redis-questions" && /^(?:9|10|11|12)[、.]/.test(heading))
  )
    title = "事务、WATCH 与错误处理";
  if (
    id === "j-redis-consistency" ||
    (id === "j-redis-core" && /缓存更新/.test(heading))
  )
    title = "缓存模式与数据库一致性";
  if (
    id === "j-redis-failures" ||
    (id === "j-redis-core" && /缓存异常/.test(heading)) ||
    (id === "j-redis-questions" && /^(?:7|19)[、.]/.test(heading))
  )
    title = "缓存异常与流量保护";
  if (
    (id === "j-redis-core" && /内存/.test(heading)) ||
    (id === "j-redis-questions" && /^8[、.]/.test(heading))
  )
    title = "过期、淘汰与内存管理";
  if (id === "j-redis-questions" && /^(?:17|18)[、.]/.test(heading))
    title = "线上扫描与访问代价";
  if (
    (id === "j-redis-core" && /高可用/.test(heading)) ||
    (id === "j-redis-questions" && /^(?:13|14|15)[、.]/.test(heading))
  )
    title = "复制、哨兵与集群";
  if (
    id === "j-redis-replication" ||
    (id === "j-redis-core" && /实战/.test(heading))
  )
    title = "Redis 主从与哨兵实操";
  if (id === "j-redis-incident") title = "缓存雪崩的完整案例";
  if (id === "j-redis-lock") title = "租约锁与库存安全的完整案例";
  if (id === "j-kafka-perf") title = "日志 I/O 与吞吐机制";
  if (id === "j-kafka-delivery" && section.stage === 3)
    title = "消息投递与逐段可靠性";
  if (id === "j-zookeeper") title = "Leader 选举、日志与多数派";
  if (id === "j-tracing" && section.stage === 4)
    title = "Trace、Span 与上下文传播";
  if (id === "a-tokenizer") title = "分词、词表与 token 预算";
  if (id === "a-decoding") title = "解码与采样规则";
  const key = title.normalize("NFKC").toLowerCase();
  return { key: subjectId + ":" + section.stage + ":" + key, title };
}
