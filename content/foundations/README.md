# 基础教程

Logos 的 112 节原创课覆盖 22 个领域、67 个章节，含 361 条术语解释。基础目录提供 99 节，余下 13 节在相关领域载入后显示。可以从目录直接选知识点，也可以在学习计划中勾选「只学基础教程」，按前置关系学习。阅读原始资料请切换到「手册精读」「技术文章」或「延伸阅读」，成组的问答放在「面试题库」。

## 怎样读一节课

先看基本原理，再看怎么使用。比如 [Queue 接口与 ArrayDeque](java-queue.md) 先讲先进先出，再用 `Queue<Integer> q = new ArrayDeque<>();` 创建队列。接着按表格顺序执行 `offer`、`peek` 和 `poll`，比较每次返回的值和操作后的队列。查空队列的行为可以直接跳到最后一个知识点。

读命令或 API 时先确认初始状态。读公式时先确定各个符号的含义，再代入给定的数值。遇到生词可展开「本课术语」。文末的「随课自检」和答案分开折叠。

Java 共 14 章、31 节，选题参考[菜鸟教程的 Java 目录](https://www.runoob.com/java/java-tutorial.html)。独立短代码可放进 `public static void main(String[] args) throws Exception` 的方法体。在类声明之前导入文中指定的包，例如 `import java.util.*;`。已有类和入口的代码可按类名保存为源文件。安装 JDK 后运行 `node --test tests/foundation-examples.test.mjs`，按 Java 8 核对代码和集合操作表。

## 按知识点阅读

| 领域 | 章节 | 课内顺序 |
| --- | --- | --- |
| Java 语言与常用库 | 基本语法与类型 | [Java 程序的编译、运行与变量](java-values.md) → [基本数据类型与类型转换](java-numbers.md) → [算术、比较与逻辑运算符](java-operators.md) |
| Java 语言与常用库 | 流程控制 | [条件语句 if、else 与 switch](java-branches.md) → [for、while 循环与退出条件](java-control.md) |
| Java 语言与常用库 | 数组与方法 | [数组的声明、下标与遍历](java-arrays.md) → [方法的声明、调用与重载](java-methods.md) |
| Java 语言与常用库 | 面向对象 | [类、字段与构造方法](java-classes.md) → [对象引用与方法的值传递](java-objects.md) → [接口、继承与多态](java-dispatch.md) |
| Java 语言与常用库 | 字符串 | [String 与 StringBuilder](java-text.md) |
| Java 语言与常用库 | 集合框架 | [集合框架概览](java-collections.md) → [List 接口与 ArrayList](java-list.md) → [Set 接口与 HashSet](java-set.md) → [Map 接口与 HashMap](java-map.md) → [Queue 接口与 ArrayDeque](java-queue.md) → [Iterator 迭代器与遍历](java-iteration.md) |
| Java 语言与常用库 | 集合实现原理 | [ArrayList 与 LinkedList 的存储方式](java-list-storage.md) → [HashMap 的键查找与 equals、hashCode](java-hash.md) |
| Java 语言与常用库 | 泛型 | [泛型、装箱与通配符](java-generics.md) |
| Java 语言与常用库 | 异常处理 | [异常处理与异常传播](java-exceptions.md) |
| Java 语言与常用库 | 文件 I/O 与序列化 | [文件 I/O 与资源关闭](java-resources.md) → [序列化与反序列化](java-serialization.md) |
| Java 语言与常用库 | 反射与动态代理 | [反射与方法调用](java-reflection.md) → [接口与动态代理](java-proxy.md) |
| Java 语言与常用库 | 函数式编程 | [用接口传递行为](java-functions.md) → [Lambda 表达式与方法引用](java8-lambda.md) → [常用函数式接口与组合](java8-functions.md) |
| Java 语言与常用库 | Stream 流处理 | [Stream 的中间操作与终止操作](java8-stream.md) → [Stream 收集与归约](java8-collectors.md) |
| Java 语言与常用库 | Optional | [Optional 与缺失值处理](java8-optional.md) |
| JVM 与对象生命周期 | 运行时结构 | [JVM 栈帧、堆对象与引用](jvm-memory.md) → [类加载、链接与初始化](jvm-loading.md) |
| JVM 与对象生命周期 | 内存管理与诊断 | [对象可达性与垃圾回收](jvm-gc.md) → [JVM 内存故障排查](jvm-diagnostics.md) |
| Java 并发 | 线程与内存模型 | [进程、线程与线程池](concurrency-execution.md) → [原子性、可见性与有序性](concurrency-memory.md) |
| Java 并发 | 同步与协作 | [互斥锁与 CAS](concurrency-coordination.md) → [条件等待与线程通知](concurrency-wait.md) → [线程协作工具与任务隔离](concurrency-tools.md) |
| Redis 与缓存 | 数据存储与恢复 | [Redis 数据类型与基础命令](redis-model.md) → [键的过期时间与内存淘汰](redis-expiry.md) → [Redis 持久化与故障恢复](redis-durability.md) |
| Redis 与缓存 | 缓存设计 | [Cache Aside 与缓存一致性](redis-cache.md) → [缓存穿透、击穿与雪崩](redis-failures.md) |
| Kafka 与消息系统 | 消息的存储与消费 | [Kafka 主题与分区日志](kafka-log.md) → [消费位点与重复处理](kafka-delivery.md) |
| 分布式基础 | 服务与一致性 | [服务发现与远程调用](distributed-services.md) → [复制状态机与共识](distributed-consensus.md) |
| 分布式基础 | 可观测性 | [分布式追踪与请求耗时](distributed-tracing.md) |
| Git 与工程协作 | 版本管理 | [工作区、暂存区与提交](git-model.md) → [分支、合并与远程协作](git-branches.md) → [Git 历史检查与恢复方式](git-recovery.md) |
| LLM 基础与训练 | 向量与概率 | [向量、矩阵与相似度](llm-math.md) → [概率分布与 softmax](llm-probability.md) |
| LLM 基础与训练 | 语言模型与 Transformer | [分词、词表与自回归生成](llm-text.md) → [Transformer 自注意力机制](llm-transformer.md) |
| LLM 基础与训练 | 损失与优化 | [损失函数与梯度下降](llm-gradient.md) → [训练循环与反向传播](llm-training.md) |
| LLM 基础与训练 | 微调与对齐 | [监督微调与 LoRA 适配器](llm-tuning.md) → [偏好对齐与强化学习](llm-alignment.md) |
| 推理与部署 | 解码与搜索 | [贪心解码与采样](inference-generation.md) → [束搜索与序列评分](inference-beam.md) |
| 推理与部署 | 推理内存与执行 | [KV Cache 与推理调度](inference-runtime.md) → [模型权重量化与精度取舍](inference-quantization.md) |
| RAG 与检索 | 索引与检索 | [RAG 文档处理与索引](rag-pipeline.md) → [候选召回与重排](rag-retrieval.md) |
| RAG 与检索 | 检索评估 | [检索质量与引用核验](rag-evaluation.md) |
| Agent 与工具系统 | 执行循环与工具 | [Agent 的状态与执行循环](agents-loop.md) → [工具调用与 MCP](agents-tools.md) |
| Agent 与工具系统 | 状态与可靠性 | [上下文与持久记忆](agents-memory.md) → [多 Agent 协作与故障恢复](agents-reliability.md) |
| 安全与评估 | 安全与评估 | [事实核验与系统安全评估](safety-evaluation.md) |
| 模型架构与扩展 | 模型结构与计算 | [MoE 专家路由与负载分配](frontier-models.md) → [推理预算与候选验证](frontier-budget.md) |
| 模型架构与扩展 | 长文与图像理解 | [长上下文与多模态输入的评估](frontier-context.md) |
| 代码实现与复杂度 | 算法基础 | [二分查找与时间复杂度](coding-complexity.md) |
| 代码实现与复杂度 | 张量计算 | [张量形状与注意力掩码](coding-shapes.md) |
| LLM 系统设计 | 在线推理 | [推理服务的排队与延迟](systems-design.md) |
| LLM 系统设计 | 分布式训练 | [多卡训练与梯度同步](systems-parallel.md) |
| 综合面试复习 | 复习方法 | [技术知识的复习与验证](review-learning.md) |
| Android 开发 | 应用结构与 Kotlin | [应用入口、进程与 Context](android-app.md) → [Kotlin 空安全与数据复制](android-kotlin.md) |
| Android 开发 | 页面与状态 | [Activity 生命周期与任务栈](android-lifecycle.md) → [页面状态保存与恢复](android-state.md) |
| Android 开发 | 系统组件 | [Android 组件、权限与后台任务](android-components.md) |
| Android 开发 | 线程与异步任务 | [主线程、Looper 与 Handler](android-queue.md) → [协程作用域与 Flow 订阅](android-coroutines.md) |
| Android 开发 | 进程间通信 | [Binder 跨进程通信](android-binder.md) |
| Android 开发 | View 与触摸事件 | [View 测量、布局与绘制](android-view.md) → [触摸事件分发与滑动拦截](android-input.md) |
| Android 开发 | 列表与复用 | [RecyclerView 列表复用与数据绑定](android-recycling.md) |
| Android 开发 | 声明式界面 | [Compose 状态与重组](android-compose.md) |
| Android 开发 | 数据与架构 | [本地存储与离线同步](android-data.md) → [应用分层与 ViewModel](android-architecture.md) |
| Android 开发 | 构建与测试 | [模块、构建产物与测试](android-build.md) |
| Android 开发 | 性能诊断 | [主线程卡顿、慢帧与 ANR](android-diagnostics.md) → [Android 页面引用与内存泄漏](android-memory.md) |
| Android 开发 | 综合案例 | [Android 故障复现与验证](android-interview.md) |
| Python 语言与并发 | 对象与迭代 | [Python 对象、引用与迭代器](python-objects.md) |
| Python 语言与并发 | 任务调度 | [Python 线程、进程与协程](python-tasks.md) |
| Python 语言与并发 | 接口与性能 | [Python 函数接口与性能分析](python-profile.md) |
| Spring 框架 | 容器与依赖 | [Spring 容器与依赖注入](spring-container.md) |
| Spring 框架 | 初始化与配置 | [Bean 生命周期与自动配置](spring-lifecycle.md) |
| Spring 框架 | 事务边界 | [Spring 声明式事务](spring-transactions.md) |
| 关系数据库 | 表与事务 | [关系表、SQL 与事务](database-sql.md) |
| 关系数据库 | 索引设计 | [索引与组合查询](database-index.md) |
| 关系数据库 | 查询诊断 | [执行计划与慢查询定位](database-plan.md) |
| 计算机网络 | 请求与响应 | [域名解析与 HTTP 请求](networks-http.md) |
| 计算机网络 | 连接与会话 | [HTTPS、Cookie 与会话](networks-session.md) |
| 计算机网络 | 实时通信 | [WebSocket 与服务端推送](networks-push.md) |
| 设计模式与工程质量 | 工程设计 | [模块职责、接口与部署](engineering-design.md) |

## 新增与修订

- 一份 Markdown 讲清一个主题。先交代规则，接着给出初始化、操作或判断步骤。代码就地定义输入，用返回值和状态变化解释结果。会改变结论的边界条件紧跟相关操作。文末保留核对来源。具体写法和检查方法见[基础教程编写与核对](../../docs/foundation-concepts.md)。
- Java 片段用 `java snippet`，带入口的短程序用 `java program`，紧跟“输出 `结果`。”及原因和所需导入。集合操作表用 `java` 标记初始化语句，在表中分别写调用、返回值和执行后的容器内容。
- [课程索引](index.mjs)维护领域、阶段、前置课程及术语解释，[章节表](../reading-library/chapters.mjs)按文件名指定章节，[随课例题](examples.mjs)按同一文件名查找。[服务端](../../server/foundations.mjs)读取正文并计算校验值。笔记与进度依赖稳定的课程 ID。
- 基础包和 Android 路径的 81 个阶段里，61 个阶段首次引入基础课，其余 20 个阶段引用前课。复习链接不重复计入课程或计划。原有路径见[基础包审计](../reading-library/audit/2026-12-09-foundation-gaps.md)与 [Android 选源记录](../reading-library/audit/2026-12-16-android.md)。
- 70 节手册有单独的[概念与用法](handbook-guides.mjs)，按来源和起始块关联，单节阅读时排在手册原文之前，整篇模式保留原文。更换资料包时需复核起始块、课程跳转和例题顺序。104 个技术文章和延伸阅读主题另有[独立导读](article-guides.mjs)。原始资料按[资料库保留规则](../reading-library/README.md)独立保存。
