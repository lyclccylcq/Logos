# 两个面试仓库的筛选与整理

> 本目录保存第一版练习卡片，作为历史练习和个人记录的兼容内容保留。主资料库已改为 [完整原文与学习路径](../reading-library/README.md)，不再用本目录的摘要替代原文阅读。

整理日期：2026-12-09。知识包 `repository-interview-core`，版本 `2026-12-09.1`。

这是按技术主题独立编写的知识讲解、面试问题、参考回答和追问。每个条目附固定版本的原始资料链接；明显错误或容易随版本变化的结论另附官方文档或论文。原文章中的招聘宣传、个人经历和性能排名没有作为知识结论导入。

## 范围与来源

| 仓库 | 核查版本 | 采用正文 |
| --- | --- | --- |
| [LLM-Agent-Interview-Guide](https://github.com/Lau-Jonathan/LLM-Agent-Interview-Guide/tree/5adfdb5355922854f6dd7ce593ca9e64c6c68eed) | `5adfdb5355922854f6dd7ce593ca9e64c6c68eed` | 16 篇 |
| [java-eight-part](https://github.com/CoderLeixiaoshuai/java-eight-part/tree/77620444e663d2bd54fc2286678162f473478d35) | `77620444e663d2bd54fc2286678162f473478d35` | 29 篇 |

检查了 52 个 Markdown 文件及 AI 仓库许可证，采用其中 45 篇技术正文。逐文件的采用 / 排除原因、原始路径、提交版本和补充核对链接见 [source-registry.json](source-registry.json)。

整理结果为 134 个知识点、134 道主问题和 134 道追问，均带参考回答。与平台原始内容合并时，13 个同题知识点保留原文并补充来源，新增 121 个知识点、134 道主问题；原始安装最终共 147 个知识点、160 道主问题。已有个人内容可能使实际总数不同。

内容覆盖 Transformer、分词、推理、微调、对齐、RAG、Agent、安全、系统设计、算法，以及 Java、JVM、并发、Redis、Kafka、注册发现、ZooKeeper 和 Git。算法附录中只有题名的部分，由本项目独立编写标准解法说明，不冒充仓库已有完整答案。

## 筛选规则与排除项

- README 和侧边栏用于定位正文，不作为知识点；其中的个人心路、面经叙述、引流下载及未经核实的公司 / 日期 / 高频排名均排除。
- 排除鸿蒙软总线产品介绍、2021 Java 学习路线、IDE 插件推荐、学习网站汇总四篇，分别属于产品资讯或资源推荐。
- Java 注解在目录中的旧链接路径错误，但仓库内存在实际正文，按实际路径采用。函数式接口的一处目录链接没有对应正文；CyclicBarrier、Semaphore、Exchanger 等占位目录没有自行补成“仓库文章”。
- 仅指向外部公众号、没有仓库正文的文章不纳入本次整理；未访问的外链不一概认定为失效。
- Redis 事故复盘中有可用技术机制，保留缓存故障、库存不变量和一致性分析，移除事件叙事、个人评价及推广。
- 同一概念跨文档出现时合并来源和问法；没有依据的固定吞吐、性能百分比、价格与模型排行不导入。

## 主要校正

| 原资料中的风险 | 采用的表述与核对依据 |
| --- | --- |
| Post-Norm 的残差位置不正确 | `LN(x + F(x))`；Pre-Norm 为 `x + F(LN(x))`。参见 [PyTorch](https://docs.pytorch.org/docs/2.15/generated/torch.nn.TransformerEncoderLayer.html)。 |
| BPE 被描述为编码时最长前缀匹配 | 按训练得到的合并规则和排名编码，并明确预分词边界。参见 [Hugging Face](https://huggingface.co/docs/course/en/chapter6/5)。 |
| QLoRA 被简单归入 QAT，量化格式与算法混淆 | 冻结量化基座并训练适配器；区分权重量化、训练状态及部署格式。参见 [PEFT](https://huggingface.co/docs/peft/en/developer_guides/quantization)。 |
| Attention、分页缓存和投机解码的收益被绝对化 | 区分算术量、访存和尾块碎片；分布保持依赖正确接受 / 拒绝和剩余分布修正。参见 [投机解码论文](https://arxiv.org/abs/2211.17192)。 |
| DAPO 全称展开错误 | 按原论文解释裁剪、动态采样和训练目标，不与 DPO 混同。参见 [DAPO](https://arxiv.org/abs/2503.14476)。 |
| MCP 传输及安全边界过时 | 区分 stdio、Streamable HTTP 与旧 HTTP+SSE；协议本身不自动提供工具沙箱。参见 [MCP 规范](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports)。 |
| 旧 Java 结论缺少版本边界 | Java 8 的默认 / 静态接口方法、effectively final；区分 UTF-16 代码单元与字符；偏向锁历史规则不能推广至全部现代 JDK。参见 [Oracle 接口方法](https://docs.oracle.com/javase/tutorial/java/IandI/defaultmethods.html)、[JDK 迁移说明](https://docs.oracle.com/en/java/javase/21/migrate/removed-tools-and-components.html)。 |
| Redis 事务被类比成失败后全部回滚 | 区分命令排队错误、执行错误和隔离顺序，明确没有常规事务回滚。参见 [Redis](https://redis.io/blog/you-dont-need-transaction-rollbacks-in-redis/)。 |
| 库存锁示例存在语法和分布式边界问题 | 不复制无效 Lua / Java 片段；进程内计数不能代表全局库存，随机所有权 token 也不是 fencing token。参见 [Redis 锁文档](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)。 |
| Kafka 旧参数、offset 作用域和可靠性描述不严谨 | 区分分区 offset、复制确认、刷盘、幂等和端到端消费；不沿用旧默认值与无条件性能数字。参见 [Apache Kafka](https://kafka.apache.org/44/design/design/)。 |
| ZooKeeper epoch 被解释为每次投票计数 | 区分选举逻辑轮次、peer epoch、zxid 和同步过程。参见 [ZooKeeper 协议](https://zookeeper.apache.org/doc/r3.9.3/zookeeperInternals.html)。 |

这些校正集中在已发现的问题，不表示原仓库所有外链或每个历史版本的说法都已穷尽核验。面试参考回答用于解释机制及边界，不构成未限定版本的 API 或性能承诺。

## 归属、导入与维护

AI 仓库采用 Apache-2.0，保留其 [许可证](LICENSE-LLM-Agent-Interview-Guide.txt) 和来源归属；本知识包对材料进行了重写、拆分、合并和事实校正。Java 仓库没有声明通用再分发许可证，本项目只独立归纳技术事实，没有再分发其文章全文、配图或下载资源。

服务启动时在 SQLite 事务中安装此固定版本。导入记录保存在 `contentImports`，包含校验值、版本、来源和计数；重复启动不会重复添加。已有知识点正文、参考回答、笔记、收藏、草稿、掌握度和练习记录保留。后续修订应提升知识包版本，并重新审查与测试。

运行 `node --test tests/*.test.mjs` 验证来源覆盖、去重、个人数据保留、SQLite 重启，以及三个独立编写的 Python 示例的关键行为。
