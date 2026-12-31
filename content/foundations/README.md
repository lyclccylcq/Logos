# 基础教程

Logos 的 244 节原创课按 24 个领域、111 个章节组织，含 856 条课内术语解释。原创课、配套练习包与 40 节新增面试题可独立使用。手册与归档文章按资料包的可用情况展示。

## 怎样读一节课

先看基本原理，再看怎么使用。比如 [Queue 接口与 ArrayDeque](java-queue.md) 先讲先进先出，再用 `Queue<Integer> q = new ArrayDeque<>();` 创建队列。接着按表格顺序执行 `offer`、`peek` 和 `poll`，比较每次返回的值和操作后的队列。查空队列的行为可以直接跳到最后一个知识点。

读命令或 API 时先确认初始状态。读公式时先确定各个符号的含义，再代入给定的数值。遇到生词可展开「本课术语」。文末的「随课自检」和答案分开折叠。

Java 语言与常用库共 19 章、39 节，原选题参考[菜鸟教程的 Java 目录](https://www.runoob.com/java/java-tutorial.html)。读者可用 JDK 21 运行整份示例文件。先把同一页的不同程序分别存到自己的目录，按页面提供的文件名编译运行。维护时用 `node --test tests/foundation-examples.test.mjs tests/practice-projects.test.mjs` 核对原片段、完整源文件和操作表。

## 第一次学可以这样选

从[怎样学习和复习](review-learning.md)开始，按阶段选一条线。表中的链接分别指向每个阶段的第一课。五条路线会复用入门课，节数按空白记录统计，不能相加当作总课数。五条路线的[阶段清单](../../shared/learning-paths.mjs)与平台一致。创建计划前可以预览自己的实际课表。多选领域还可选择轮换或连续学习。

| 方向 | 节数 | 阶段入口 |
| --- | ---: | --- |
| 通用起步 | 16 | [从文件开始](review-learning.md) → [内存和读写](os-memory.md) → [保存可回退的版本](git-model.md) → [选数据结构](algorithms-cost.md) → [走一遍算法](algorithms-sort.md) |
| Java 后端 | 74 | [跑通第一个 Java 文件](review-learning.md) → [给笔记一个对象](java-arrays.md) → [按编号查、按顺序取](java-types.md) → [看见失败和并发](java-exceptions.md) → [把笔记写进库](python-script.md) → [追踪请求](os-io.md) → [让 Spring 管理依赖](java-annotations.md) → [面对过期与重复通知](redis-model.md) |
| Android | 41 | [先把页面跑起来](review-learning.md) → [让页面记住输入](android-lifecycle.md) → [处理后台工作](os-processes.md) → [交互和界面更新](android-startup.md) → [保存后重新读取](python-script.md) → [让错误复现](android-tests.md) |
| AI 应用 | 36 | [从脚本到记录](review-learning.md) → [算一次匹配](llm-numbers.md) → [找出证据](rag-pipeline.md) → [分清哪里出错](rag-evaluation.md) → [让工具有停止条件](agents-loop.md) → [测量是否可靠](safety-evidence.md) → [多轮对话与恢复](database-sql.md) |
| 模型原理与手写 | 37 | [读懂代码和数字](review-learning.md) → [走完一层](llm-neurons.md) → [训练与验证](python-iteration.md) → [手写注意力](coding-shapes.md) → [让缓存不偷看](inference-generation.md) → [比较更新方式](llm-prompts.md) |

50 节内容较密的课程提供[纸笔起步](first-pass.mjs)。展开后先跟一个小例子，再自己改条件。用「先读」和「第二遍再看」分别找到入门和深入的段落。需要动手时，展开课前的「运行与下载」或查看课后的练习包。

第一次做练习，先用纸和笔写下输入、预期结果和理由。页面有可下载的 [Java 程序](../../server/lesson-practice.mjs) 和 [24 个练习包](projects/index.mjs)。先看本课环境和结果提示，再运行当前课的命令。额外框架和设备实验按包内 README 选做。遇到版本或权限错误，回到第一次出现不同结果的步骤核对。

从题页点进来，先看定位到的那一段。看不懂时，到课文开头用「本课前置」旁的自测。说得出结果和理由就继续。对照答案后，点「回看」能直接进入前置课的对应段落。需要从头补时，再展开按依赖去重的顺序，已经读过的课也可重测。连续点前置课会保留最初的目标课。用顶部返回按钮先回到对应段落，再回题目。前置自测不记进度，不会把额外课程加入计划。

在课末改一个条件，独立回答再展开核对。按「合上课文试一题」去题库，在「回到课文找依据」复习对应段落。跳回后可以继续写，练习框只在本次打开期间保留。需要跨次保存的内容写进笔记。

## 按知识点阅读

| 领域 | 章节 | 课内顺序 |
| --- | --- | --- |
| 操作系统 | 文件与程序 | [文件、目录与第一条命令](os-files.md) |
| 操作系统 | 进程与调度 | [一个程序、两个进程与多条线程](os-processes.md) → [就绪、运行、阻塞与调度](os-scheduling.md) |
| 操作系统 | 内存与输入输出 | [虚拟地址、页表和缺页](os-memory.md) → [从读取文件到等待多个连接](os-io.md) |
| 数据结构与算法 | 规模与线性结构 | [计算量、额外空间与二分查找](algorithms-cost.md) → [数组、链表、栈与队列](algorithms-linear.md) |
| 数据结构与算法 | 查找结构 | [用键查值与哈希冲突](algorithms-hashing.md) → [二叉搜索树、堆与递归](algorithms-trees.md) |
| 数据结构与算法 | 排序和遍历 | [排序、稳定性与合并](algorithms-sort.md) → [图、广度优先与深度优先](algorithms-graph.md) |
| Java 语言与常用库 | 基本语法与类型 | [Java 程序的编译、运行与变量](java-values.md) → [基本数据类型与类型转换](java-numbers.md) → [算术、比较与逻辑运算符](java-operators.md) |
| Java 语言与常用库 | 流程控制 | [条件语句 if、else 与 switch](java-branches.md) → [for、while 循环与退出条件](java-control.md) |
| Java 语言与常用库 | 数组与方法 | [数组的声明、下标与遍历](java-arrays.md) → [方法的声明、调用与重载](java-methods.md) |
| Java 语言与常用库 | 面向对象 | [类、字段与构造方法](java-classes.md) → [对象引用与方法的值传递](java-objects.md) → [接口、继承与多态](java-dispatch.md) |
| Java 语言与常用库 | 包、访问范围与嵌套类 | [包、顶层类与访问范围](java-access.md) → [内部类、静态嵌套类与匿名实现](java-nesting.md) |
| Java 语言与常用库 | 字符串 | [String 与 StringBuilder](java-text.md) → [字面量、字符串身份与 Unicode](java-strings.md) |
| Java 语言与常用库 | 数值计算 | [移位、舍入与超出范围的数字](java-precision.md) |
| Java 语言与常用库 | 泛型入门 | [先读懂尖括号与装箱](java-types.md) |
| Java 语言与常用库 | 集合框架 | [集合框架概览](java-collections.md) → [List 接口与 ArrayList](java-list.md) → [Set 接口与 HashSet](java-set.md) → [Map 接口与 HashMap](java-map.md) → [Queue 接口与 ArrayDeque](java-queue.md) → [Iterator 迭代器与遍历](java-iteration.md) |
| Java 语言与常用库 | 集合实现原理 | [ArrayList 与 LinkedList 的存储方式](java-list-storage.md) → [HashMap 的键查找与 equals、hashCode](java-hash.md) |
| Java 语言与常用库 | 排序与去重 | [自然顺序、比较器与保序去重](java-ordering.md) |
| Java 语言与常用库 | 泛型 | [泛型、装箱与通配符](java-generics.md) |
| Java 语言与常用库 | 异常处理 | [异常处理与异常传播](java-exceptions.md) → [返回之前的清理与断言](java-cleanup.md) |
| Java 语言与常用库 | 文件 I/O 与序列化 | [文件 I/O 与资源关闭](java-resources.md) → [序列化与反序列化](java-serialization.md) |
| Java 语言与常用库 | 注解与元数据 | [注解、保留期与生效时机](java-annotations.md) |
| Java 语言与常用库 | 函数式编程 | [用接口传递行为](java-functions.md) → [Lambda 表达式与方法引用](java8-lambda.md) → [常用函数式接口与组合](java8-functions.md) |
| Java 语言与常用库 | 反射与动态代理 | [反射与方法调用](java-reflection.md) → [接口与动态代理](java-proxy.md) |
| Java 语言与常用库 | Stream 流处理 | [Stream 的中间操作与终止操作](java8-stream.md) → [Stream 收集与归约](java8-collectors.md) |
| Java 语言与常用库 | Optional | [Optional 与缺失值处理](java8-optional.md) |
| JVM 与对象生命周期 | 运行时结构 | [JVM 栈帧、堆对象与引用](jvm-memory.md) → [运行时内存、元空间与启动参数](jvm-areas.md) → [类加载、链接与初始化](jvm-loading.md) |
| JVM 与对象生命周期 | 类的身份 | [从类名到真正的定义者](jvm-loaders.md) |
| JVM 与对象生命周期 | 可达性与引用 | [对象可达性与垃圾回收](jvm-gc.md) |
| JVM 与对象生命周期 | 回收动作与收集器 | [清扫、复制与整理怎样改变空闲空间](jvm-collection.md) → [暂停、吞吐与收集器选择](jvm-collectors.md) |
| JVM 与对象生命周期 | 内存管理与诊断 | [JVM 内存故障排查](jvm-diagnostics.md) → [运行一次回收实验并定位慢线程](jvm-evidence.md) |
| Java 并发 | 线程起步 | [从调用 run 到真正启动线程](concurrency-threads.md) |
| Java 并发 | 线程与内存模型 | [进程、线程与线程池](concurrency-execution.md) → [线程池的队列、容量与异步结果](concurrency-pool.md) → [原子性、可见性与有序性](concurrency-memory.md) |
| Java 并发 | 同步与协作 | [互斥锁与 CAS](concurrency-coordination.md) → [锁住谁、锁多久与死锁](concurrency-locks.md) → [条件等待与线程通知](concurrency-wait.md) → [线程协作工具与任务隔离](concurrency-tools.md) → [请求结束以后，线程还记得什么](concurrency-isolation.md) |
| Java 并发 | 共享容器 | [共享列表与并发映射的复合操作](concurrency-collections.md) |
| Git 与工程协作 | 版本管理 | [工作区、暂存区与提交](git-model.md) → [文件改了三次，提交会带走哪次](git-files.md) → [分支、合并与远程协作](git-branches.md) |
| Git 与工程协作 | 协作的每一步 | [两个人写同一份文件，为什么我还看不到更新](git-sync.md) → [亲手读懂一次同一行冲突](git-conflict.md) |
| Git 与工程协作 | 查历史与交付 | [Git 历史检查与恢复方式](git-recovery.md) → [一行坏结果是从哪个版本开始的](git-history.md) → [压缩包、标签与依赖分别锁定什么](git-release.md) |
| Git 与工程协作 | 资料使用与工具 | [旧工具清单和学习链接怎样用](git-tools.md) |
| Python 语言与并发 | 脚本与函数 | [第一次运行 Python 脚本](python-script.md) → [函数、返回值和失败路径](python-functions.md) |
| Python 语言与并发 | 对象与迭代 | [Python 对象、引用与迭代器](python-objects.md) → [字典、切片与推导式](python-structures.md) → [从列表到生成器](python-iteration.md) |
| Python 语言与并发 | 资源与函数包装 | [with 的退出顺序与装饰器](python-resources.md) → [自己的类、导入模块与虚拟环境](python-modules.md) |
| Python 语言与并发 | 任务调度 | [Python 线程、进程与协程](python-tasks.md) → [线程、子进程与超时的实际差别](python-parallel.md) |
| Python 语言与并发 | 接口与性能 | [Python 函数接口与性能分析](python-profile.md) → [请求经过中间件与依赖函数的顺序](python-service.md) |
| 计算机网络 | 从地址到连接 | [从浏览器到服务端的五层路径](networks-layers.md) → [域名解析、下一跳和 ARP](networks-address.md) → [TCP 连接、字节流与 UDP 数据报](networks-transport.md) |
| 计算机网络 | 请求与响应 | [域名解析与 HTTP 请求](networks-http.md) |
| 计算机网络 | 连接与会话 | [HTTPS、Cookie 与会话](networks-session.md) |
| 计算机网络 | 实时通信 | [WebSocket 与服务端推送](networks-push.md) |
| 关系数据库 | 表与事务 | [关系表、SQL 与事务](database-sql.md) → [两表连接、分组与没有匹配的行](database-join.md) → [事务、提交与回滚](database-transactions.md) |
| 关系数据库 | 并发访问 | [两条连接看到的值为什么不同](database-isolation.md) |
| 关系数据库 | 索引设计 | [存储引擎、聚簇索引与回表](database-storage.md) → [索引与组合查询](database-index.md) |
| 关系数据库 | 查询诊断 | [执行计划与慢查询定位](database-plan.md) → [慢查询、读副本与拆表决策](database-scale.md) → [写入成功，为什么查到旧值或找不到记录](database-routing.md) |
| Spring 框架 | 容器与依赖 | [从一个空目录启动 Spring 工程](spring-start.md) → [Spring 容器与依赖注入](spring-container.md) |
| Spring 框架 | 初始化与配置 | [Bean 生命周期与自动配置](spring-lifecycle.md) → [先登记，后创建，再找出依赖环](spring-wiring.md) → [从显式装配读懂 Spring Boot 自动配置](spring-boot.md) |
| Spring 框架 | 事务边界 | [Spring 声明式事务](spring-transactions.md) |
| Spring 框架 | 端到端实践 | [用 MyBatis 验证一条记录是否真的保存](spring-mapping.md) → [从一次 HTTP 请求追到数据库提交](spring-service.md) |
| Redis 与缓存 | 数据存储与恢复 | [Redis 数据类型与基础命令](redis-model.md) → [从笔记的访问方式选择键和值](redis-types.md) → [键的过期时间与内存淘汰](redis-expiry.md) → [一条慢命令怎样影响其他连接](redis-access.md) → [Redis 持久化与故障恢复](redis-durability.md) → [排队、执行错误和冲突放弃](redis-transactions.md) |
| Redis 与缓存 | 缓存设计 | [Cache Aside 与缓存一致性](redis-cache.md) → [缓存穿透、击穿与雪崩](redis-failures.md) |
| Redis 与缓存 | 复制与分片 | [副本、故障切换与键的去向](redis-cluster.md) |
| Kafka 与消息系统 | 消息的存储与消费 | [保存一篇笔记时，哪些事可以稍后做](kafka-messages.md) → [Kafka 主题与分区日志](kafka-log.md) → [消费位点与重复处理](kafka-delivery.md) |
| Kafka 与消息系统 | 其他消息系统 | [RabbitMQ 从交换机到业务确认](kafka-rabbit.md) → [Pulsar 的名字、订阅与存储](kafka-pulsar.md) |
| Kafka 与消息系统 | 积压与恢复 | [消息为什么越等越多](kafka-backlog.md) |
| 分布式基础 | 服务与一致性 | [服务发现与远程调用](distributed-services.md) → [分开看同时在线、每秒完成和可用性](distributed-availability.md) → [复制状态机与共识](distributed-consensus.md) → [传播一条消息与决定一个值](distributed-replication.md) |
| 分布式基础 | 可观测性 | [分布式追踪与请求耗时](distributed-tracing.md) → [从一张异常图找到一条失败请求](distributed-metrics.md) |
| 分布式基础 | 搜索系统 | [从三个文档到分片、评分与写入可见](distributed-search.md) |
| 分布式基础 | 跨设备通信 | [从一台设备把笔记交给另一台](distributed-devices.md) |
| 设计模式与工程质量 | 工程设计 | [用一次保存请求划分模块](engineering-boundaries.md) → [换一个实现，再比较三种设计模式](engineering-patterns.md) → [模块职责、接口与部署](engineering-design.md) |
| 设计模式与工程质量 | 服务运行与部署 | [先启动本机服务，再读镜像与部署清单](engineering-containers.md) → [从镜像到能接请求的 Pod](engineering-runtime.md) |
| Android 开发 | Kotlin 起步 | [先运行一个 Kotlin 小程序](android-start.md) → [Kotlin 空安全与数据复制](android-kotlin.md) |
| Android 开发 | 从工程到启动 | [从空目录到第一屏笔记](android-project.md) → [应用入口、进程与 Context](android-app.md) → [模块、构建产物与测试](android-build.md) |
| Android 开发 | 页面与状态 | [Activity 生命周期与任务栈](android-lifecycle.md) → [页面状态保存与恢复](android-state.md) → [返回栈、外部链接与结果回传](android-navigation.md) → [Fragment 留着，旧视图还在吗](android-fragments.md) |
| Android 开发 | 系统组件 | [Android 组件、权限与后台任务](android-components.md) → [后台工作交给谁，何时算完成](android-work.md) |
| Android 开发 | 线程与异步任务 | [主线程、Looper 与 Handler](android-queue.md) → [协程作用域与 Flow 订阅](android-coroutines.md) |
| Android 开发 | 进程间通信 | [Binder 跨进程通信](android-binder.md) |
| Android 开发 | 启动与首帧 | [从桌面点击到能编辑](android-startup.md) |
| Android 开发 | View 与触摸事件 | [View 测量、布局与绘制](android-view.md) → [触摸事件分发与滑动拦截](android-input.md) → [滚动、属性动画和独立绘制表面](android-animation.md) |
| Android 开发 | 列表与复用 | [RecyclerView 列表复用与数据绑定](android-recycling.md) |
| Android 开发 | 声明式界面 | [Compose 状态与重组](android-compose.md) |
| Android 开发 | 网络与本地数据 | [一条 Android 请求怎样发出、等待和返回](android-network.md) |
| Android 开发 | 数据与架构 | [本地存储与离线同步](android-data.md) → [应用分层与 ViewModel](android-architecture.md) → [读懂模块依赖，亲手制造一次编译失败](android-modules.md) |
| Android 开发 | 从测试到诊断 | [主动制造乱序，让一条自动测试真的失败](android-tests.md) |
| Android 开发 | 性能诊断 | [主线程卡顿、慢帧与 ANR](android-diagnostics.md) → [Android 页面引用与内存泄漏](android-memory.md) |
| Android 开发 | 综合案例 | [Android 故障复现与验证](android-interview.md) |
| LLM 基础与训练 | 向量与概率 | [从一张计数表读懂幂、对数与条件概率](llm-numbers.md) → [向量、矩阵与相似度](llm-math.md) → [概率分布与 softmax](llm-probability.md) |
| LLM 基础与训练 | 从数值到神经网络 | [一个神经元怎样把输入变成预测](llm-neurons.md) |
| LLM 基础与训练 | 文本表示与分词 | [分词、词表与自回归生成](llm-text.md) → [从相邻片段到一张可以复用的词表](llm-tokens.md) → [把一句要求改成可测试的提示](llm-prompts.md) |
| LLM 基础与训练 | 语言模型与 Transformer | [Transformer 自注意力机制](llm-transformer.md) → [从两根箭头理解位置与 RoPE](llm-position.md) → [沿哪一组数做归一化](llm-normalization.md) → [从多头注意力走完一个 Transformer 层](llm-blocks.md) |
| LLM 基础与训练 | 损失与优化 | [损失函数与梯度下降](llm-gradient.md) → [训练循环与反向传播](llm-training.md) → [优化器、学习率和梯度失控](llm-schedule.md) |
| LLM 基础与训练 | 监督微调 | [监督微调与 LoRA 适配器](llm-tuning.md) → [从七份示范整理出可检查的微调数据](llm-dataset.md) |
| LLM 基础与训练 | 微调与对齐 | [偏好对齐与强化学习](llm-alignment.md) → [从一次偏好比较到 PPO 更新](llm-policy.md) → [从两份回答推导 DPO，再比较一组回答](llm-preference.md) → [让奖励对应真实完成的动作](llm-rewards.md) |
| 推理与部署 | 解码与搜索 | [贪心解码与采样](inference-generation.md) → [束搜索与序列评分](inference-beam.md) |
| 推理与部署 | 推理内存与执行 | [KV Cache 与推理调度](inference-runtime.md) → [给两条生成请求分配缓存块](inference-paging.md) → [分块算注意力与提前猜下一项](inference-acceleration.md) → [模型权重量化与精度取舍](inference-quantization.md) |
| 推理与部署 | 上线前的比较 | [把一次慢请求拆成可以测的几段](inference-serving.md) |
| RAG 与检索 | 索引与检索 | [RAG 文档处理与索引](rag-pipeline.md) → [不同格式怎样留住条件和出处](rag-sources.md) → [候选召回与重排](rag-retrieval.md) → [重排、去重与第二次检索](rag-ranking.md) → [从摘要追到原文，再算一次逐词匹配](rag-indexes.md) |
| RAG 与检索 | 检索评估 | [检索质量与引用核验](rag-evaluation.md) → [向量索引选型、换版与撤权](rag-updates.md) |
| Agent 与工具系统 | 任务与决策 | [Agent 的状态与执行循环](agents-loop.md) → [固定流程、预先规划和按结果改计划](agents-planning.md) |
| Agent 与工具系统 | 工具与协议 | [工具调用与 MCP](agents-tools.md) → [把请求送到合适的动作](agents-routing.md) → [不接模型也能走通一次 MCP](agents-protocol.md) → [技能文件和一千个工具怎样按需加载](agents-skills.md) |
| Agent 与工具系统 | 会话与记忆 | [上下文与持久记忆](agents-memory.md) → [从一句“周六呢”恢复对话状态](agents-sessions.md) → [把一段过长对话装进上下文](agents-context.md) |
| Agent 与工具系统 | 分工与通信 | [工具调用和跨智能体委托](agents-teams.md) → [并行分工、状态合并与迟到结果](agents-coordination.md) |
| Agent 与工具系统 | 实现与恢复 | [从本地函数接出第一条 LangChain 链](agents-framework.md) → [画一张能暂停、核对和恢复的状态图](agents-graph.md) → [多 Agent 协作与故障恢复](agents-reliability.md) |
| 安全与评估 | 安全与评估 | [从一份公告识别泄露、误操作与越权](safety-permissions.md) → [把自然语言查询限制到一行一列](safety-queries.md) → [一次判清读错、答非所问和无依据](safety-evidence.md) → [事实核验与系统安全评估](safety-evaluation.md) → [十个任务的成功率和四种分母](safety-metrics.md) |
| 模型架构与扩展 | 模型结构与计算 | [MoE 专家路由与负载分配](frontier-models.md) → [从 V2、V3 和 R1 的报告里找依据](frontier-versions.md) |
| 模型架构与扩展 | 选型与验证 | [推理预算与候选验证](frontier-budget.md) |
| 模型架构与扩展 | 长文与图像理解 | [长上下文与多模态输入的评估](frontier-context.md) → [从四块像素接到文字问题](frontier-multimodal.md) |
| 模型架构与扩展 | 接口与迁移 | [让 Java 和 Python 用同一份约定说话](frontier-integration.md) → [增加新样本和复用旧知识](frontier-transfer.md) |
| 代码实现与复杂度 | 算法基础 | [二分查找与时间复杂度](coding-complexity.md) → [手写 LRU、Top K、链表合并与窗口最大值](coding-containers.md) → [层序、岛屿、公共子序列和两种排序](coding-traversal.md) → [从余弦分数写到稳定的前 K 项](coding-ranking.md) → [把 BPE 的训练和编码写成三个函数](coding-tokenizer.md) |
| 代码实现与复杂度 | 张量计算 | [张量形状与注意力掩码](coding-shapes.md) → [手写拆头、合头和分组共享](coding-heads.md) → [手写 RoPE 并核验分块的位置](coding-positions.md) → [手写 KV 缓存，发现未来泄露与偏移错误](coding-cache.md) |
| 代码实现与复杂度 | 解码与微调 | [手写束搜索并检查已结束的候选](coding-beam.md) → [手写 LoRA，检验冻结与合并](coding-lora.md) |
| 代码实现与复杂度 | 计算量估算 | [逐项估算 Transformer 前向运算量](coding-flops.md) |
| LLM 系统设计 | 在线推理 | [推理服务的排队与延迟](systems-design.md) |
| LLM 系统设计 | 分布式训练 | [多卡训练与梯度同步](systems-parallel.md) → [从梯度累积到环形通信与显存访问](systems-compute.md) |
| 综合面试复习 | 复习方法 | [第一次学习，怎样知道自己学会了](review-learning.md) |

## 新增与修订

- 一份 Markdown 讲清一个主题。先交代规则，接着给出初始化、操作或判断步骤。代码就地定义输入，用返回值和状态变化解释结果。会改变结论的边界条件紧跟相关操作。文末保留核对来源。具体写法和检查方法见[基础教程编写与核对](../../docs/foundation-concepts.md)。
- Java 片段用 `java snippet`，带入口的短程序用 `java program`，紧跟“输出 `结果`。”及原因和所需导入。集合操作表用 `java` 标记初始化语句，在表中分别写调用、返回值和执行后的容器内容。
- [课程索引](index.mjs)维护领域、阶段、前置课程及术语解释，[章节表](../reading-library/chapters.mjs)按文件名指定章节，[随课例题](examples.mjs)按同一文件名查找。[服务端](../../server/foundations.mjs)读取正文并计算校验值。笔记与进度依赖稳定的课程 ID。
- 原始资料阶段与原创课程章节分别维护。变更章节后同步核对[方向与阶段](../../shared/learning-paths.mjs)、[段末问题](reading-stops.mjs)、[迁移练习](transfer.mjs)、[预测与理由题](checkpoints.mjs)、[练习包](projects/index.mjs)和[课题对应](../reading-library/bridges/)。原有路径见[基础包审计](../reading-library/audit/2026-12-09-foundation-gaps.md)与 [Android 选源记录](../reading-library/audit/2026-12-16-android.md)。
- 70 节手册有单独的[概念与用法](handbook-guides.mjs)，按来源和起始块关联，单节阅读时排在手册原文之前，整篇模式保留原文。更换资料包时需复核起始块、课程跳转和例题顺序。104 个技术文章和延伸阅读主题另有[独立导读](article-guides.mjs)。原始资料按[资料库保留规则](../reading-library/README.md)独立保存。
