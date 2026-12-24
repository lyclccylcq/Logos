# 基础教学课程

这里是 Logos 自行编写的入门教学，按概念、示例推演、边界与自检讲解，不是对上游原文的摘要。原始仓库正文在 `content/reading-library/` 的索引与私有后端中独立保留。

`index.mjs` 维护课程与领域、阶段、前置课程的关系及术语解释；每课正文保存为独立 Markdown。服务端 `server/foundations.mjs` 读取正文、计算校验值并将课程插入阶段顺序。课程正文与版本跟随 Git PR 审查；笔记与阅读状态按稳定 ID 保存在 SQLite。

每个现有学习阶段都要有可进入的概念课。新增或修订课程时，应从第一次接触术语的读者出发，说明对象是什么、解决什么问题、一步步怎样执行、哪里会失效，并提供能核对结果的自检。术语不能只有缩写互相解释；示例需标明简化条件和版本边界。文末链接用于进一步核对，不以链接代替平台内教学内容。

当前 67 节基础课共约 15.7 万个 Markdown 字符，含 220 条术语解释。读例子时可以先遮住输出，在纸上记录每一步的值，再改一个条件检查结论是否还成立。

## 顺着例子学 Java

Java 路径有 20 节原创课。选题参考[菜鸟教程 Java 教程](https://www.runoob.com/java/java-tutorial.html)，按 Logos 现有阶段和前置关系编排。课程中的书店程序与推演由 Logos 编写，具体章节和可核对的规范链接列在课末。

| 阶段 | 阅读顺序 | 试着回答 |
| --- | --- | --- |
| 语言与数据类型 | [运行程序](java-values.md) → [类型与运算](java-numbers.md) → [分支和循环](java-control.md) → [数组](java-arrays.md) → [方法](java-methods.md) | 为什么第六本书没有半价？把下标传成序号会收多少钱？ |
| 对象模型与类型系统 | [类和构造方法](java-classes.md) → [引用与值传递](java-objects.md) → [接口和多态](java-dispatch.md) | 两位顾客交替扫码时，哪些字段应该独立？ |
| 字符串与集合 | [小票文本](java-text.md) → [集合](java-collections.md) → [泛型](java-generics.md) | 为什么末尾缺价格的那一行会消失？ |
| 异常、I/O 与反射 | [逐行处理失败](java-exceptions.md) → [资源和文件](java-resources.md) → [动态选择列](java-reflection.md) | 文件打不开和文件里有一行错了，应在哪里处理？ |
| Java 8 与函数式设计 | [行为参数](java-functions.md) → [Lambda](java8-lambda.md) → [函数接口](java8-functions.md) → [Stream](java8-stream.md) → [收集与归约](java8-collectors.md) → [Optional](java8-optional.md) | 为什么把两个分支的平均分再平均会算错？ |

安装 JDK 后运行 `node --test tests/foundation-examples.test.mjs tests/linked-library.test.mjs`，从课文提取 15 个入门程序和 5 个 Java 8 示例，按 Java 8 编译并核对输出。其他示例中使用较新 API 的地方按课文说明选择 JDK。

## 继续推演

可以从 [JVM 栈帧](jvm-memory.md) 跟到 [GC 引用图](jvm-gc.md) 与[故障定位](jvm-diagnostics.md)，或从[向量和概率](llm-math.md)开始，把[一句话](llm-text.md)拆成 token，手算[注意力](llm-transformer.md)并跟踪[一次训练](llm-training.md)。缓存、消息、分布式、Git、RAG、Agent、安全、推理、代码与系统设计均有对应前置课。

私有手册的 70 节基础知识另有[配套讲解](handbook-guides.mjs)，按已核对的来源和起始块编号关联。在单节阅读页可从目录跳到「手册原文」，也可从讲解进入相关基础课。按来源查看时仍保留原文。更换资料包版本时须复核起始块和例题顺序。

[Android 学习路径](../reading-library/audit/2026-12-16-android.md) 新增 16 节基础课和 64 个术语，从打开笔记应用、识读 Kotlin、旋转时保留草稿，逐步过渡到界面与线程、离线同步、模块边界和故障定位。每阶段先学概念，再读案例和问答，最后用改变约束的追问验证判断。

当前首次引入基础课的阶段为 47 个，其余 34 个阶段引用先前课程。复习引用不计作新课程。旧版的基础讲解和原仓库覆盖情况见 [全分类缺口审计](../reading-library/audit/2026-12-09-foundation-gaps.md)。
