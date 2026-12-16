# 全分类基础内容缺口审计（2026-12-09）

> 后续进展见 [2026-12-16 Android 选源与学习路径](2026-12-16-android.md)。下文保留 12 月 9 日的审计范围和当时的覆盖情况。

本次只核对覆盖与归因，不把新增摘要当作补齐，也不改动个人记录。结论是三种情况同时存在：早期导入和卡片化确实造成遗漏；有些来源只提供纲要、短问答或参考链接；平台自身的分类与教学安排也不完整。

## 审计边界与证据

- 实时核对两个上游默认分支的最新提交，仍分别为 `5adfdb5355922854f6dd7ce593ca9e64c6c68eed`（AI）和 `77620444e663d2bd54fc2286678162f473478d35`（Java），与导入快照一致。本次没有发现上游新增提交未同步。
- 独立读取完整 Git 文件树，不再从旧的 included 清单倒推“所有文件”。AI 有 16 篇技术 Markdown，Java 的 docs/ 下有 33 篇；49 篇都有匹配 Git Blob 的原文件和与保留行逐字一致的正文。所有原始行均有保留或排除去向，未发现新的整篇技术文件漏导。
- 同时检查平台旧练习界面的 14 个领域、新阅读库的 16 个领域、Java README 的技术分类、AI 的 10 个模块，以及 README 中无链接的占位题目。
- 结论对应本地及草稿 PR #2 的 `ddb164c` 内容基线，不能自动套用到正式站点。只读探测正式站点时 /api/health 返回 200，/api/library 返回 405；本地 4181 的阅读接口返回 200，实际可读 52/57 来源、440 节和 41 课。PR 当时未合并，线上并未安装这些修复。
- “源文未提供”只表示这两个已核对快照中没有随仓库提供完整教程，不表示作者从未在其他平台写过，也不表示某个词从未出现。

原始范围证据：[上游文件快照](source-snapshots-2026-12-09.json)、[AI 目录](https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/README.md)、[Java 目录](https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/README.md)。

## 旧练习界面的 14 个领域

这些是随代码初始化及合并固定知识包后的数量，不读取或统计用户自建内容。其中 13 张没有仓库来源标记，来自平台初始编写；另外 134 张带有仓库来源关联，但卡片视图仍不等于全文教程。这里的数量不是对个人编辑是否保留的判断。

| 领域 | 卡片数 | 无仓库来源的初始卡片 | 基础缺口与来源关系 |
| --- | ---: | ---: | --- |
| Java Core | 22 | 0 | 在完整阅读库有对应大类，详见下表；卡片数量不代表原文篇数或教学完整度。 |
| JVM | 3 | 0 | 在完整阅读库有对应大类，详见下表；卡片数量不代表原文篇数或教学完整度。 |
| Java 并发 | 12 | 1 | 其中 ThreadPoolExecutor 卡片为平台初始编写；不能据此认定来源有线程池教程。参见下表并发审计。 |
| Android 开发 | 4 | 4 | 两个来源没有 Android 专题或完整正文；现有 4 张是平台初始编写卡片。来源本身未覆盖，不是导入器删掉了 Android 教材。 |
| 数据结构与算法 | 9 | 1 | 上游有 LLM 算法实现及 8 个通用算法题名，不是数据结构与算法全套教材；9 张卡片中有独立编写内容，不能算作原仓库给了详细解答。 |
| 操作系统 | 2 | 2 | 路线图列出内存、进程等纲要、视频和书籍，未附操作系统教程；现有 2 张为平台初始编写卡片，完整阅读库没有独立 OS 大类。 |
| 计算机网络 | 2 | 2 | 路线图有协议纲要、网络课程视频与书籍推荐，未附网络教材；现有 2 张为平台初始编写卡片，完整阅读库没有独立网络大类。 |
| 数据库 | 2 | 2 | Java README 的关系数据库类只有分库分表外链（仍待恢复），路线图只列 SQL、索引、ACID、锁与书目；现有 2 张 MySQL 卡片为平台初始编写，缺独立数据库教材与阅读分类。 |
| AI、LLM 与 Agent | 52 | 0 | 完整阅读库拆分为模型、推理、Agent、安全、扩展、实现、系统与复习等多类；并非原文失踪，见下表逐项分析。 |
| RAG 与信息检索 | 9 | 0 | 在完整阅读库有对应大类，详见下表；卡片数量不代表原文篇数或教学完整度。 |
| 软件工程与设计模式 | 6 | 1 | 混合了 Git、工具、策略模式和测试卡片；上游观察者外链仍受阻，模板方法案例在 Java 函数式重构中，UML 是外部教程链接。缺模式与测试的独立基础路径。 |
| Redis 与缓存 | 15 | 0 | 在完整阅读库有对应大类，详见下表；卡片数量不代表原文篇数或教学完整度。 |
| Kafka 与消息系统 | 5 | 0 | 在完整阅读库对应 Kafka；见下表。 |
| 分布式系统 | 4 | 0 | 在完整阅读库有对应大类，详见下表；卡片数量不代表原文篇数或教学完整度。 |

特别需要纠正：Android、操作系统、计算机网络、数据库这些领域虽然在旧平台中有卡片，并不意味着两个指定仓库为它们提供了完整基础教材。反过来，数据库的分库分表、设计模式的观察者文章确实有原始外链，不能写成“原仓库完全没有相关内容”。

## 完整阅读库的 16 个大类

字符数为已归档技术正文，基础课单独统计；章节数量不衡量教学深度。来源跨分类时不会删掉全文；表格中的缺口是人工阅读后的教学评估，不由关键词命中或字数自动判定。

| 大类 | 原章节 / 正文字符 | 平台原创基础课 | 原仓库实际内容 | 当前不足与归因 |
| --- | ---: | ---: | --- | --- |
| Java 语言与常用库 | 105 / 80,993 | 10 课 / 17,251 字符 | 80 问、注解、四篇现行 Java 8、历史恢复一篇、学习路线。原仓库并不是从零到项目的语言教程。 来源：[j-basics][j-basics]、[j-roadmap][j-roadmap]、[j-lambda][j-lambda]、[j-java8-functions][j-java8-functions]。 | 先前把路线图误排除、历史第 4 篇未追索；现已恢复。语法练习、编译运行、泛型与集合的连续教学仍需补充，不能把 80 道问答当作教程已完备。 |
| JVM 与对象生命周期 | 7 / 4,965 | 4 课 / 5,797 字符 | 原仓库没有 JVM 专题目录；正文主要是 Java 80 问中的第 71–75、77、78 题。弱引用、ThreadLocal 机制另在并发文章。 来源：[j-basics][j-basics]、[j-threadlocal][j-threadlocal]。 | 7 题均已保留并归入 JVM。原题以加载、堆栈比较和 GC 问答起步，没有独立的栈帧、操作数栈、分配到回收及完整排查实验课；跨并发分类也降低可发现性。 |
| Java 并发 | 48 / 47,657 | 3 课 / 4,123 字符 | 现有 7 篇并发专题加 80 问中的线程题。README 07/08/09 只有 CyclicBarrier、Semaphore、Exchange 标题，没有文章链接，当前 Git 树也无相应正文。 来源：[j-threads][j-threads]、[j-jmm][j-jmm]、[j-latch][j-latch]、[j-roadmap][j-roadmap]。 | 现行文件没有再漏导。线程池主要在路线中被提名，缺完整教程；3 个占位标题过去未进入覆盖清单，应记为上游未随仓库提供正文，而非已导入或抓取失败。 |
| Redis 与缓存 | 80 / 79,998 | 3 课 / 3,716 字符 | 10 篇文件，包含数据类型、命令、核心机制、事务、持久化、复制和案例；是这两个来源中内容较充实的一类。 来源：[j-redis-types][j-redis-types]、[j-redis-core][j-redis-core]。 | 基础篇和技术正文已经完整归档，并非 Redis 基础文章被删。体验上仍缺先运行单机、完成一次客户端读写、再进入机制的连续实验；旧卡片视图和线上旧版进一步放大了内容少的感觉。 |
| Kafka 与消息系统 | 12 / 8,354 | 1 课 / 1,274 字符 | 只有吞吐与消息丢失两篇专题；“认识 Kafka”已介绍生产者、分区、消费组。 来源：[j-kafka-perf][j-kafka-perf]、[j-kafka-delivery][j-kafka-delivery]。 | 基础引言已保留并前置。缺建 Topic、发送消费、提交 offset、再平衡的连续实验与完整基础教程；这是原素材范围限制，不是两篇正文被精简。 |
| 分布式基础 | 31 / 24,999 | 2 课 / 2,392 字符 | 原文件集中在注册发现、链路追踪、ZooKeeper 选举；另有软总线案例及 README 的 ServiceMesh、容器等外链。 来源：[j-discovery][j-discovery]、[j-tracing][j-tracing]、[j-zookeeper][j-zookeeper]、[j-softbus-history][j-softbus-history]、[x-containers][x-containers]。 | 软总线曾被当旧产品新闻误排，现已恢复；容器备份已恢复，ServiceMesh 与分库分表仍阻于验证。RPC、失败模型、幂等、共识等通用基础只被局部提及或未系统讲授。 |
| Git 与工程协作 | 70 / 24,053 | 1 课 / 1,348 字符 | Git 完整教程已在；本分类还混入 IDEA 插件、资源导航和 Git 工作流备份，并非 70 节都在讲 Git。 来源：[j-git][j-git]、[j-idea][j-idea]、[j-resources][j-resources]、[x-git-workflows][x-git-workflows]。 | 工具和资源导航曾误排，现已恢复。PR 外链仍待恢复，工作流备份有 12 张图片未恢复；Git 对象与工作区基础并没有整篇漏导，但设计模式、重构混在工程分类中需另建清晰入口。 |
| LLM 基础与训练 | 27 / 16,587 | 5 课 / 6,529 字符 | Transformer、分词、损失优化、PEFT、对齐、SFT 六篇；正文是面试问答、公式和对比表。 来源：[a-transformer][a-transformer]、[a-tokenizer][a-tokenizer]、[a-optimization][a-optimization]、[a-peft][a-peft]。 | 六篇原文均完整。矩阵运算、条件概率、导数到反向传播、一个完整训练步骤并没有被原仓库铺成基础课程；现有原创入门课只是起点，不能宣称 ML/数学基础已补齐。 |
| 推理与部署 | 14 / 4,967 | 2 课 / 2,503 字符 | 缓存加速、解码、量化部署三篇，共约 0.50 万字符。 来源：[a-inference][a-inference]、[a-decoding][a-decoding]、[a-quantization][a-quantization]。 | 原文均已保留。源文只用短段、表格和流程说明机制，没有从加载模型、首 token 到逐 token、延迟吞吐与显存测量的完整实验；GPU 访存等前置知识不足是素材自身深度问题。 |
| RAG 与检索 | 6 / 2,851 | 2 课 / 2,342 字符 | RAG 专文与系统设计中的企业 RAG 一节，共约 0.29 万字符。 来源：[a-rag][a-rag]、[a-system][a-system]。 | 切块、Embedding、BM25、重排、评估都已出现，并非被忽略；多数停留于概述或表格，缺检索计分手算、指标计算和可运行的完整索引—查询实验。 |
| Agent 与工具系统 | 8 / 4,897 | 3 课 / 3,690 字符 | Agent 专文及系统设计中的 Agent 一节，有 ReAct 流程、工具 JSON、记忆伪代码。 来源：[a-agent][a-agent]、[a-system][a-system]。 | 原文均保留。JSON 示例或含未定义依赖的伪代码并不是可运行 Agent；HTTP/JSON、工具回灌、状态机、失败重试的入门到完整闭环仍需另补。 |
| 安全与评估 | 3 / 1,416 | 1 课 / 1,093 字符 | 一篇约 0.14 万字符的风险、幻觉与评估概览。 来源：[a-safety][a-safety]。 | 没有漏掉一个更长的原教材；源文就是 3 节短文。测试集划分、指标手算、误差分析、安全案例的完整实验未提供，现有一课不足以承接全部评估基础。 |
| 模型架构与扩展 | 6 / 2,167 | 1 课 / 1,087 字符 | 一篇约 0.22 万字符的热点概览，含 MoE、模型案例、长上下文、多模态。 来源：[a-hot][a-hot]。 | 正文均保留。路由手算、容量与负载均衡、跨模态编码的基础讲解没有完整教程；热点原文只能作为在模型基础后的扩展阅读。 |
| 代码实现与复杂度 | 10 / 11,140 | 1 课 / 1,421 字符 | 原“手撕代码”10 节，其中 9 节有代码，末节只有 LRU、TopK、链表、树、LCS 等题目表。 来源：[a-coding][a-coding]。 | 原代码完整保留，校正独立呈现。Python/NumPy/PyTorch 的张量、广播、自动微分基础没有教程；末节算法题没有原解答，不能把旧平台独立编写的答案算作上游全文。 |
| LLM 系统设计 | 2 / 2,058 | 1 课 / 1,240 字符 | 原系统设计文件 4 节，其中 RAG、Agent 两节分别归到对应大类，本类留下推理服务和分布式训练两节。 来源：[a-system][a-system]。 | 4 节都在，没有因本类只显示 2 节而丢失正文。但源文以架构图与策略表为主，容量估算、排队、压测、通信和并行的基础实验不足。 |
| 综合面试复习 | 11 / 2,842 | 1 课 / 1,135 字符 | 11 组技术面试题，主要只有题目；没有逐题配套答案。 来源：[a-questions][a-questions]。 | 问题均已保留；原文末尾 17 行未核验频率表被明确排除。导航仍残留一个“原作者频次统计”空阶段，是分类计划与筛选决定未同步，不应算成已提供的教学内容。 |

## 已确认的错误忽略与尚未恢复的材料

| 项目 | 原因 | 当前情况 |
| --- | --- | --- |
| Java 学习路线、IDEA 工具、资源导航、软总线架构 4 篇 | 早期按“面试问答”而非“学习资料”筛选，把有用技术背景、学习结构和工具资料整篇排除 | 已恢复原文；原始 source-registry.json 保留历史决策，不代表当前补充包仍在排除 |
| Java 8 函数式接口第 4 篇 | README 有链接，但现行提交删掉文件；只扫当前文件清单会漏掉 | 已从删除前提交恢复，校验历史 Git Blob |
| README 的 7 篇技术外链 | 第一轮仅整理仓库内 Markdown，没有逐条闭合外链 | 容器、Git 工作流两篇从公开备份恢复；其余 5 篇仍待恢复 |
| CyclicBarrier、Semaphore、Exchange 三个标题 | README 中没有链接，现行 Git 树也没有文章；旧覆盖页只枚举链接，漏报了这些缺口 | 归为“上游标题占位”，不是已导入，也不是当前抓取失败 |
| 阅读材料的外部参考 | 正文中保留 50 处外部链接，另有根 README 的 8 篇论文和 2 个相关仓库 | 其中包括官方文档、配置文件、UML 教程、Mycat PDF、网络/OS 视频与网站首页；链接有保留，但外部正文未逐站递归归档，不能计作已导入教程 |

仍受阻的 5 篇是分库分表、ServiceMesh、观察者与发布订阅、Pull Request、代码坏味道。Git 工作流另缺 12 张动态地址配图。原文缺失、图片缺失、仅有参考链接和上游未提供教程是不同情况。

## 分类和教学安排造成的额外缺口

1. **旧卡片主入口掩盖原文。** 第一轮把 45 个来源改写成 134 张卡片，按仓库检查“至少引用过一次”不能证明正文完整。后来恢复全文并修复旧知识点到阅读器的跳转，但正式站点尚未更新。
2. **导入校验没有独立的上游全集。** 旧检查只能证明已选中的 45 篇内部自洽，检查不到清单之外的文件、外链和无链接标题。此次增加原始 Git 树闭合校验；结果是现有 49 个文件已全覆盖，额外缺口另列。
3. **课程数量和阶段标签被当作完整性。** 41 节原创基础课约 5.7 万字符，首次引入实际覆盖 69 个阶段中的 35 个；其余 34 个阶段引用前课。复习引用不能算新增基础教学，也不能证明每阶段都具备入门、机制、实现三套完整教材。
4. **原分类被过度合并。** 数据库与设计模式没有独立阅读大类；分库分表归分布式、观察者待恢复项归 Java、重构案例归 Java 8、IDEA 与资源导航归 Git。缺少清晰入口使已有内容也像是没收录。
5. **路线图归位过粗。** 恢复后的路线图 13 节全部落在 Java 第一阶段，里面却包含数据结构、网络、OS、框架、数据库与分布式等跨领域纲要；正文未丢，但前置关系和领域索引仍需细化。
6. **筛选与计划未同步。** 综合复习第二阶段仍名为“原作者频次统计”，但该频次表已因不可核实而明确排除，因此这个阶段没有原文章节。应移除空阶段或改成有真实材料的复习安排。

## 后续补齐的顺序

- 先纠正覆盖状态和分类入口：无链接占位、5 篇受阻文章、跨类材料、空阶段都应被清楚标记。既有原文按技术依赖细分，不再压缩或改写掉原文。
- 再修复确实误漏的材料：目前没有新发现未导入的现行技术 Markdown；继续恢复上述原文及配图，保留来源版本与差异。
- 对原仓库只有纲要或短问答的部分，另选有完整基础教学的来源或独立编写完整课程。优先 OS/网络/数据库、JVM/并发、LLM 数学与训练，再是检索评估、Agent 可运行闭环和部署实验。Android 需要独立来源；通用算法需要完整题解与数据结构课程。
- 后续验收逐项要求“前置概念 → 完整例子 → 执行推演 → 练习与解释 → 实现和边界”；仅换难度标签、增加字数、复制前课或提供原站链接均不算完成。

## 复查命令

```sh
node scripts/audit-reading-library.mjs
```

需要本地私有基础包、补充包及源文件缓存。报告输出到被忽略的 data/audit/library-coverage-2026-12-09.json，包含每个现行文件的 Blob、原行数、保留与排除范围、每类和每阶段统计、3 个占位标题及 50 处正文参考。工具不读写学习数据库，不联网，不验证验证码，不把原文复制进公开报告。上游快照元数据需在重新联网核对后显式更新；该命令本身不声称读取未来的最新提交。

[a-agent]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/05-Agent/01-Agent-Complete-Guide.md>
[a-coding]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/08-Coding/01-Coding-Problems.md>
[a-decoding]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/02-Inference/02-Decoding-Strategies.md>
[a-hot]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/07-HotTopics/01-Hot-Topics-2025-2026.md>
[a-inference]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/02-Inference/01-KVCache-And-Acceleration.md>
[a-optimization]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/01-Foundation/03-Loss-And-Optimization.md>
[a-peft]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/03-FineTuning/01-PEFT.md>
[a-quantization]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/02-Inference/03-Quantization-And-Deployment.md>
[a-questions]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/10-RealQuestions/01-ByteDance-Questions.md>
[a-rag]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/04-RAG/01-RAG-Complete-Guide.md>
[a-safety]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/06-Safety-Evaluation/01-Safety-And-Evaluation.md>
[a-system]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/09-SystemDesign/01-System-Design.md>
[a-tokenizer]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/01-Foundation/02-Tokenization.md>
[a-transformer]: <https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/blob/5adfdb5355922854f6dd7ce593ca9e64c6c68eed/01-Foundation/01-Transformer.md>
[j-basics]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/java/base/Java%E5%9F%BA%E7%A1%80%E5%85%A5%E9%97%A880%E9%97%AE.md>
[j-discovery]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/distributed/13%E5%BC%A0%E5%9B%BE%E5%BD%BB%E5%BA%95%E6%90%9E%E6%87%82%E5%88%86%E5%B8%83%E5%BC%8F%E7%B3%BB%E7%BB%9F%E6%9C%8D%E5%8A%A1%E6%B3%A8%E5%86%8C%E4%B8%8E%E5%8F%91%E7%8E%B0%E5%8E%9F%E7%90%86.md>
[j-git]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/tools/git/%E4%BF%9D%E5%A7%86%E7%BA%A7Git%E6%95%99%E7%A8%8B%EF%BC%8C10000%E5%AD%97%E8%AF%A6%E8%A7%A3.md>
[j-idea]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/tools/推荐十款精选IntelliJIdea插件.md>
[j-java8-functions]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/b6fd13203fcd5e07ec0f4d078c453fae74eed1b7/docs/java/java8/详解Lambda表达式中Predicate Function Consumer Supplier函数式接口.md>
[j-jmm]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/java/juc/%E9%9D%A2%E8%AF%95%E5%AE%98%EF%BC%9A%E8%AF%B4%E8%AF%B4%E4%BB%80%E4%B9%88%E6%98%AFJava%E5%86%85%E5%AD%98%E6%A8%A1%E5%9E%8B%EF%BC%9F.md>
[j-kafka-delivery]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/mq/%E5%88%A8%E6%A0%B9%E9%97%AE%E5%BA%95%EF%BC%8Ckafka%E5%88%B0%E5%BA%95%E4%BC%9A%E4%B8%8D%E4%BC%9A%E4%B8%A2%E6%B6%88%E6%81%AF.md>
[j-kafka-perf]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/mq/Kafka%E6%94%AF%E6%8C%81%E7%99%BE%E4%B8%87%E7%BA%A7TPS%E7%9A%84%E7%A7%98%E5%AF%86%E9%83%BD%E8%97%8F%E5%9C%A8%E8%BF%99%E9%87%8C.md>
[j-lambda]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/java/java8/Java8%E5%87%BD%E6%95%B0%E5%BC%8F%E6%8E%A5%E5%8F%A3%E5%92%8CLambda%E8%A1%A8%E8%BE%BE%E5%BC%8F%E4%BD%A0%E7%9C%9F%E7%9A%84%E4%BC%9A%E4%BA%86%E5%90%97.md>
[j-latch]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/java/juc/%E5%80%92%E8%AE%A1%E6%97%B6%E8%AE%A1%E6%95%B0CountDownLatch.md>
[j-redis-core]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/redis/Redis%E6%A0%B8%E5%BF%83%E6%8A%80%E6%9C%AF%E7%9F%A5%E8%AF%86%E7%82%B9%E5%85%A8%E9%9B%86.md>
[j-redis-types]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/redis/Redis%20%E6%95%B0%E6%8D%AE%E7%BB%93%E6%9E%84%E5%92%8C%E5%B8%B8%E7%94%A8%E5%91%BD%E4%BB%A4%E9%80%9F%E8%AE%B0.md>
[j-resources]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/tools/高效学习资源网站汇总.md>
[j-roadmap]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/java/roadmap/2021 版最新Java 学习路线图（持续刷新）.md>
[j-softbus-history]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/it-hot/鸿蒙OS尖刀武器之分布式软总线技术.md>
[j-threadlocal]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/java/juc/%E5%86%85%E5%AD%98%E6%B3%84%E9%9C%B2%E7%9A%84%E5%8E%9F%E5%9B%A0%E6%89%BE%E5%88%B0%E4%BA%86%EF%BC%8C%E7%BD%AA%E9%AD%81%E7%A5%B8%E9%A6%96%E5%B1%85%E7%84%B6%E6%98%AFJava%20TheadLocal.md>
[j-threads]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/java/juc/%E5%8D%81%E5%BC%A0%E5%9B%BE%E5%91%8A%E8%AF%89%E4%BD%A0%E5%A4%9A%E7%BA%BF%E7%A8%8B%E9%82%A3%E4%BA%9B%E7%A0%B4%E4%BA%8B.md>
[j-tracing]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/distributed/%E5%8E%9F%E6%9D%A510%E5%BC%A0%E5%9B%BE%E5%B0%B1%E5%8F%AF%E4%BB%A5%E6%90%9E%E6%87%82%E5%88%86%E5%B8%83%E5%BC%8F%E9%93%BE%E8%B7%AF%E8%BF%BD%E8%B8%AA%E7%B3%BB%E7%BB%9F%E5%8E%9F%E7%90%86.md>
[j-zookeeper]: <https://github.com/CoderLeixiaoshuai/java-eight-part/blob/77620444e663d2bd54fc2286678162f473478d35/docs/distributed/%E7%94%A8%E5%A4%A7%E7%99%BD%E8%AF%9D%E7%BB%99%E4%BD%A0%E8%A7%A3%E9%87%8AZookeeper%E7%9A%84%E9%80%89%E4%B8%BE%E6%9C%BA%E5%88%B6.md>
[x-containers]: <https://developer.aliyun.com/article/940221>
[x-git-workflows]: <https://m.sohu.com/a/448937371_298038>
