# 基础教程编写与核对

[课程目录](../content/foundations/README.md)按学习顺序列出 24 个领域的 244 节原创课，以及五条入门路线的阶段入口。手册和技术文章按[资料保留规则](../content/reading-library/README.md)保存来源正文。校正、例题、源码与导读分别维护。

## 先讲原理，再讲用法

从课名下的「基本原理」开始，用几句话说明对象、规则和适用范围。接着给出能直接推理的例子，让读者只凭页面信息就能说清结果和理由。操作共用一组输入时写清执行顺序。判断结果取决于条件时，紧接着说明条件。

| 课程 | 先理解什么 | 实际怎么用 |
| --- | --- | --- |
| [Queue](../content/foundations/java-queue.md) | ArrayDeque 用作队列时先进先出 | 声明接口并实例化，按行查看入队、查看、取出以及空队列的结果 |
| [Iterator](../content/foundations/java-iteration.md) | 遍历逐项访问元素，迭代器保存访问进度 | 通过集合取得迭代器，区分判断、读取与删除 |
| [链表](../content/foundations/java-list-storage.md) | 节点用引用相连，双向链表记录前后两个方向 | 创建空链表，比较两端插入、查看与移除 |
| [List](../content/foundations/java-list.md) | 元素有下标，值可以重复 | 比较两种 remove 的参数、返回值和删除后的位置 |
| [Redis](../content/foundations/redis-model.md) | 键对应有类型的值 | 按数据结构选择写入和读取命令 |
| [二分查找](../content/foundations/coding-complexity.md) | 搜索范围是两端都包含的有序区间 | 初始化左右端点，更新中点，检查空输入和重复值 |
| [自注意力](../content/foundations/llm-transformer.md) | 查询和键决定权重，值提供汇集内容 | 按形状计算点积，先屏蔽再归一化，用一行数值核对结果 |
| [Handler](../content/foundations/android-queue.md) | 所绑定的 Looper 决定回调在哪个线程执行 | 创建 Handler 和 Runnable，提交、延迟或取消回调 |

正文给出初始条件、过程和结果。长课可[分段停下来](../content/foundations/reading-stops.mjs)核对。每节提供[八股问答](../content/foundations/oral-questions.mjs)。课末可展开[随课例题](../content/foundations/examples.mjs)和[模拟追问](../content/foundations/transfer.mjs)，无需额外工具。

## 教学结构审查

全量清单由 `node scripts/check-teaching.mjs --details` 生成，不需要私有资料。省略 `--details` 可看汇总和待修项。安装资料包后，阅读器测试还会打开实际章节，核对前置课、检索、题库分流和整篇模式。

| 审查对象 | 数量 | 处理与复查方法 |
| --- | ---: | --- |
| 原创基础课 | 244 节，24 个领域 | 从首段核对中心概念，检查操作、结果、边界、错误诊断与回读段落。80 节提供 232 处分段自检。另有 50 节提供[纸笔起步](../content/foundations/first-pass.mjs)，与长课有交集。 |
| 课内术语 | 856 条 | 逐条检查定义和检索。新术语尽量在第一次使用时解释。 |
| 手册精读 | 70 节 | [导读](../content/foundations/handbook-guides.mjs)按来源和起始块写明定义、用法和关联基础课。配套例题与换条件练习分别验收。 |
| 技术文章与延伸阅读 | 254 节与 22 节，共 104 个主题 | 每节按 ID 绑定基础课段落，275 节可练，1 节缺正文时仅给替代入口。 |
| 面试题库 | 692 节 | 原有 304 节和 348 节手册题逐节绑定依据、练习变式及另例推导。11 组综合题另拆 97 个小问。新增 40 节提供独立原题、解释和练习。 |
| 内置练习卡 | 147 张，对应 160 道练习题 | [卡片导读](../shared/card-guides.mjs)提供定义和操作，保留原卡内容，案例和代码按需展开。按 ID 查询时跳过用户编辑、创建或共享的卡片。 |
| 个人资料与投稿 | 随工作区变化 | 不读取线上个人材料做内容审查。保留原文、题目、笔记、回答和已读状态。新增或编辑卡片时提示先写概念与用法。 |

「面试真题」只展示已绑定到本课且能读到对应原题的面经分题，或[有出处、原帖定位和独立回答的面经转述](../content/foundations/interviews.mjs)。没有可核对来源的课使用「模拟追问」。题目、参考回答与原始资料分开保存。历史[示例工程](../content/foundations/projects/index.mjs)与独立 Java 程序只供维护者回归测试，课程接口不分发。

题库正向关联要具体到一至两节课的标题，逐题遮住原解、校正和核对提示，尝试只凭前置课解释结论与理由。遇到综合题逐个核对小问。反向检查习题能否回到同一节、同一段，并保留本次作答。试答不写入阅读进度或掌握状态。所有引用只显示已安装的资料。

新增课程时同步维护[审查清单](../scripts/check-teaching.mjs)。每课登记一个必须在原理段解释的核心词和正文要覆盖的操作。课名、小节标题、来源和随课题不计作用法。若代码超过两个片段、单段超过 12 行或总计超过 18 行，检查是否能只保留关键调用。手册、文章和卡片都要写独立的定义和用法，按稳定标识关联，新增条目需复查覆盖范围。

结构检查能发现漏项、直接用例子开头和过长代码。审稿还要检查能否仅凭本课和明确前置完成任务。缺少条件、多个解释都成立或依赖外部信息时说明限制。用可信来源复核并在[校正记录](../content/reading-library/revisions.mjs)单独写出依据，保持来源校验值。

## 修订检查

- 保留文件名、标题和课程 ID。核对[课程索引](../content/foundations/index.mjs)的简介、术语、前置关系，以及按原 ID 保存的笔记和进度。
- 对照读者实际看到的代码。Java 集合的操作表从空容器开始，逐行执行，返回值和执行后的容器内容各占一列。无返回值写“无”，空引用写 `null`。
- Java 代码使用独立作用域编译。普通片段在方法体内执行，有类定义的片段提供入口。文件读取示例在测试目录使用临时输入文件。
- 用 `node --test tests/*.test.mjs` 跑全量回归。需要 JDK 21 和 Python 3，独立 Kotlin 片段另需 kotlinc。启动本地测试服务需要回环端口。测试用临时文件和数据库，不使用真实学员资料。
- [练习包测试](../tests/practice-projects.test.mjs)和[扩展库测试](../tests/lesson-libraries.test.mjs)可用文件中列出的 `LOGOS_TEST_*` 变量指定已安装的工具、离线依赖与解释器。缺工具的选做项会跳过，查看测试摘要后再说明验证范围。Android 设备实验按 [notes-android](../content/foundations/projects/notes-android/README.md) 单独运行。
