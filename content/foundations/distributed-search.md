# 从三个文档到分片、评分与写入可见

## 基本原理

逐篇扫描几百万条笔记需要重复读大量无关内容。先把文本按约定拆成词项，建立词项到文档编号的倒排表，就可以从少量候选开始。写入时多做工作，能减少很多查询的读取量。

## 先用三个文档做检索

把 1 号 red cup、2 号 red pen、3 号 blue cup 按空格切开。red 对应 1、2，cup 对应 1、3。两个词都要出现，取交集得 1。至少出现一个就够，取并集得 1、2、3。运行 notes-ops 的 `python3 lab.py` 看最后两行。这个小程序只做布尔匹配。

若要排序，Elasticsearch 文本字段常用 BM25。它考虑词在当前文档中出现的次数、在整个集合里有多罕见以及文档长度等。出现次数增加的收益会趋缓。短文反复堆同一个词不能保证总排第一。比较排序要固定查询、分词、字段和数据集，查看具体评分解释。

## 从写入到搜索

把三个文档分给两个主分片，每个主分片有一份副本，共四份分片实例。写请求依据路由找到主分片，主分片校验、应用操作，并按协议把更新交给同步副本。以 Elasticsearch 8.19 的写入为例，协调阶段找到主分片。主分片先验证操作并在本地应用，再并行转交同步副本。一般要等同步副本都成功回应。如果某个副本失败，需要先按协议处理它不再属于同步副本集合等情况，不能直接悄悄忽略。写入确认和新搜索可见是两个时刻，刷新后最近的变化才可被搜索。

查询时协调节点可从需要访问的每个分片组选择一份执行搜索，合并各自的候选，再取回命中的内容。只加副本能增加冗余或分担读请求，不等于单次查询可以少查几个主分片范围。

## 排查一处倾斜

假定两节点各两个分片，数据量却分别为 90 GB 和 10 GB。先核对分片大小、请求热点、剩余磁盘与分配限制，利用分配解释接口分析为何某份不能迁移。分片数相等不保证负载均衡，副本也不能和自己的主分片放在同一节点。

固定一批查询，记录慢查询、p95、命中结果和资源占用。先收窄时间范围或字段，过滤无关数据，再评估路由、分页和分片设计。每次只改一个条件，确认结果未丢，再比较耗时与成本。

## 命中 20 篇和只返回 10 篇

运行 notes-ops 的 `python3 search_lab.py`。先把 600 篇中编号能被 5 整除的标成 red，能被 3 整除的标成 cup，两个条件同时满足的编号是 15 的倍数，共 40 篇。偶数编号不允许展示。最终 20 篇。程序将倒排结果和完整扫描得到的编号集合逐一比对。故意只查前 300 篇就会漏掉 10 篇。即使返回更快也不能验收。

假设按文档编号除以 3 取余分到三处，能命中的编号恰好都在同一处。换成除以 7 取余，命中分布 3、3、3、3、3、3、2。这里只演示热点，真实产品的路由规则和实际耗时仍要测量。

## 从主库更新到可搜索

把原始笔记放在权威存储，索引保存检索需要的字段和可追溯的编号。先做某一时点的完整导入，再续接该时点后的变更。写入业务数据和记录变更要能对应，失败的事件要能从已知位置重试。检索侧按稳定编号和递增版本更新，定期比较两边的记录数、抽样内容和更新时间。

在程序末尾，编号 7 按 1、3、2、3、4、3 抵达。第 4 版为删除标记。接受 1、3、4，拒绝旧版和重复版。若删掉内容时也马上丢掉版本号，晚到的 3 可能让它重新出现。标记至少要覆盖所有可能的旧事件和恢复窗口。多写入方还要另行解决版本分配。

中文查询先拿几组实际用词做分词检查，例如“红茶杯”到底留下哪些词。要按城市精确筛选就看适合精确值的字段，要检索段落就看文本分析。用 Analyze API 分别查看写入和检索时的词项，再排查打分。先命中再给安全的展示片段加高亮。

## 给容量和耗时加上条件

假设一个索引的主分片共 200 GB，五个主分片均摊是 40 GB 一片，一份副本后约 400 GB，还要留写入、合并、迁移和恢复空间。Elasticsearch 8.19 给出常见的每片 10 至 50 GB、少于两亿文档作为估算起点。再试十个主分片，看查询需访问多少片、热点是否缓解、恢复耗时和资源占用怎样变化。不能拿堆大小推算出唯一分片数。

高频写入和查询放在较快的资源上，历史数据可按保留、读取频率和恢复目标评估温、冷、冻结等层。假如半年以前的订单也必须随时秒查，先测成功率和尾延迟。测试时固定数据、并发、预热与查询分布，对比命中编号、错误率和 p95。Profile 能帮助拆解部分执行时间，也会引入开销，日常延迟要另测。

[8.19 分词检查](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/indices-analyze.html) · [分片估算](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/size-your-shards.html) · [数据分层](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/data-tiers.html) · [分析开销](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/search-profile.html)

## 查得到编号，搜不到词

先选一份新索引，设置一个主分片、一份副本，关闭定时刷新。解压练习包，按 README 的「用同一个查询检查搜索结果」运行 search_live.py。没有安装 Elasticsearch 8.19.9 时可以先在纸上给三个文档标号。

| 编号 | 标题 | 刷新后搜索 red |
| --- | --- | --- |
| 1 | red cup pen | 匹配，约 0.4700 分 |
| 2 | red red pen | 匹配，约 0.6463 分 |
| 3 | blue cup pen | 不匹配 |

程序先逐篇写入，按编号 GET 读到第 1 篇，此时关键词搜索得到 0 篇。显式 refresh 后再搜索，顺序是 2、1。两次搜索用的条件没有变。默认刷新周期还有近期搜索活动等前提。写入需要等到可搜时可以评估 `refresh=wait_for`，但关闭自动刷新又无人触发刷新时就可能一直等。

用 `_explain` 分别看 1 和 2 的分数。这里用相同的分词方式、相同的字段长度和同一个分片。第二篇的 red 次数翻倍，BM25 分数只增至约 1.375 倍。换一组文档、字段配置或显式排序，数字与顺序都要重新检查。

translog 是用于恢复的事务日志。flush 会建立新的 Lucene 提交点并开始新一代事务日志。它和让新变化能被搜索的 refresh 解决不同问题。8.19 的事务日志刷新大小阈值默认 10 GB，不能据它推算新文档要等到多大才能搜到。

[按编号实时读取](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-get.html) · [等待刷新](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-refresh.html) · [事务日志](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/index-modules-translog.html) · [评分解释](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/search-explain.html)

## 诊断一份分配失败的副本

沿用上面的单节点练习。先查哪一份未分配，再对该索引和分片调用分配解释。副本的返回中能找到 `same_shard`。主分片已经在这台机器上，同一个副本不能再放这里。多开一个进程和真正跨机器容灾也要区分。

若主分片也分配不成功，解释中可能是 `disk_threshold`。要核对可用空间、磁盘水位和合适的其他节点。处理磁盘不足和处理没有第二个合适节点是两条不同路径。练习程序只在临时节点上按绝对剩余空间配置水位，生产系统应依据实际空间和增长速度安排容量。

如果主分片数量本身不合适，不能原地直接改成另一个数字。可在满足只读、数量关系等要求时考虑 split 或 shrink 生成新索引，也可以创建合适的目标后重新索引。迁移中还要追平快照后的修改、核对内容，设计别名切换和回退条件。

[分配解释](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/cluster-allocation-explain.html) · [磁盘限制](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/modules-cluster.html) · [重建索引](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-reindex.html)

## 两种查询都查了两片

切换到 search_live.py 的 compare。它将前面 600 篇的纸面例子写入另一个索引。在有两个主分片、没有副本的练习环境里，比对实际返回的编号。要打分和只过滤两种方案，Profile 都显示访问两片，都找齐 20 篇。把范围缩到 300，仍查两片，却少了 10 篇。只看访问的分片数无法发现错误。

只有通过结果集合检查的两种查询才参加最后的计时。各预热五次，交替测二十五次，关闭 Profile。把某一种的耗时排好序，用最近秩法，p95 取第 24 个。再做一遍，谁快可能发生变化。这只是单机小样本演示。需要排名的产品还要验证次序。要推断线上容量，还要换成相应的数据分布、请求并发、硬件、缓存状态和更长的观测窗口。

[Profile 的额外开销](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/search-profile.html)

## 延伸核对

[分片与副本](https://www.elastic.co/docs/deploy-manage/distributed-architecture/clusters-nodes-shards) · [8.19 读写路径](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-replication.html) · [近实时搜索](https://www.elastic.co/docs/manage-data/data-store/near-real-time-search) · [BM25](https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity) · [分配解释](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-cluster-allocation-explain)
