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
