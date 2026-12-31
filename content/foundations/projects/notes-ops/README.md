# 一份笔记，四次观察

最前面的四步只需要 Python 3.11+ 的标准库。进入解压目录，Windows 可将 python3 换成 py -3。

1. 运行 python3 lab.py。查看第一次处理、重复事件、下一个位置和结果行数。把末尾调用 consume() 改为 consume(format_long)，再运行。文字改变，结果仍是 3 行。将日志第二项的 e8 改成 e7，观察误用同一事件编号导致丢掉的不同通知。改回后继续。
2. 观察三行 consumers，积压依次是 9000、3000、3000。把 350 换成 250，三组应变为 3000、0、0。这个模型假设流量均衡，起初没有积压。
3. 对照重叠的 70 毫秒与未覆盖的 30 毫秒。改第二个调用为 60 至 80，计算总覆盖时间。最后查字典，看为什么只剩下编号 1。
4. 运行 python3 service.py。浏览器打开终端中的地址，看到 note 7。把路径改成 /health，看到 ok。用 Control+C 停止。重新运行 python3 service.py --long，原地址变成 study note 7。端口占用时先关闭你自己刚启动的练习，或在命令末尾加 `--port 0` 自动选空闲端口，按当次输出修改访问地址。

选做容器。需要安装 Docker 和 Compose，首次构建需联网获取基础镜像。停掉 Python 服务，在当前目录执行 docker compose up --build，核对相同地址。在第二个终端进入本目录执行 docker compose down。容器内需要监听容器网络，示例仅把端口发布到宿主机的回环地址。不要对外提供这个演示服务器。

消息分区、重放、耗时、倒排表均为本地模型。SQLite 事务实际执行，重启只重置模拟消费者，不重启数据库。结果表 sent 代表本地业务效果，未向外部发送通知。真实邮件等外部副作用还需要接收端去重或另行协调。

## 三个方框分别代表什么

运行 `python3 replicas.py`。这是三项相互独立的纸面模型，不会连接 Kubernetes、消息队列或注册中心。不要把三组字母当成同一个系统。

- 开始有 a、b、c 三个应用副本。让 b 的就绪检查不通过，默认可接流量的目标剩 a、c，进程仍活着的有三个。把服务选择的标签改错，可用目标变成空列表。理想扩缩容按三个副本、平均用量 80、目标 60 演算，向上取整为四。未模拟实际等待、容差和缺失指标。
- 固定成员 a、b、c。三台互通或者剩 a、c 互通时能凑够多数，只有 a 不行。唯一副本在 b 时，a、c 活着也不能凭空得到这份内容。把成员改成五台并手算最低票数。
- 注册信息只发生一次更新，a、b 已更新到 2，隔离的 c 只能答出旧值 1。它无法独自取得三方多数。恢复后让唯一更新送达，看到第 2 版。若同时有冲突更新，这个模型不负责裁决。

## 对照一次错误的“提速”

运行 `python3 search_lab.py`。不依赖搜索服务器。先扫描全部 600 篇文档，找出文字为 red cup 且允许展示的记录作基准。两个词的倒排集合相交得到 40 篇候选，筛后 20 篇与基准编号完全相同。故意只取前 300 个编号，漏掉 10 篇。把条件换成编号不超过 600，先预测再调整预期的断言，确认没有漏掉记录。

接着按编号除以 3 取余，20 个命中全在一处。改按 7 取余，得到 3、3、3、3、3、3、2。这里演示数据分布对路由的影响，未实现具体产品的路由函数。最后，按 1、3、2、3、4、3 的顺序送达一条记录，只有第一、二、五次生效。第 4 版是带编号的删除标记，最后到达的第 3 版不会让它复活。这里没有多写入方或标记过期。

这些数是输入规模、匹配结果与模拟分布。不能将候选数的缩减写成真实延迟倍数。
## 选做一，用真实 Kafka 验证消费进度

本节与前面用列表模拟的实验分开。macOS、Linux 或 WSL 需要 Python 3.11+、JDK 21 和 [Apache Kafka 4.1.2 二进制包](https://kafka.apache.org/41/getting-started/quickstart/)。按官方说明核对发行文件后解压。包内应有 bin、libs 两个目录。先确认 java -version 和 javac -version 都是 21，若设置了 JAVA_HOME 也要指向相同 JDK。没有这些条件时，先做前面的 lab.py。

把解压得到的 kafka_2.13-4.1.2 与本练习包放在同一个父目录，两者并列。进入 notes-ops 目录运行 `python3 broker.py ../kafka_2.13-4.1.2`。如果放在其他位置，将第二个参数换成该解压目录。请使用个人电脑的隔离练习环境，不要放到共享服务器。

脚本只会给这次新建的空目录初始化存储。地址固定为本机回环，使用临时端口和练习生成的集群编号，启动后先核对编号再创建测试主题。程序没有真实凭据，不要改成业务数据。实验结束时关闭自己启动的进程并清理临时目录，不要从外部强制终止。端口冲突、内存不足或受限环境禁止本机连接，都可能导致启动失败。

从 Replay.java 的 main 看起。前两条记录 e7、e8 写入分区 0，偏移量分别为 0、1。第三条 e9 写入分区 1，偏移量也可以为 0。接着的 replicas 行对应另一主题，见下一节。再读以 first、second 开头的四行。

| 进程内重建消费者 | 读到 | 已保存位置 |
| --- | --- | --- |
| first 首次，不提交 | e7 | none |
| first 重开，处理后提交 | e7 | 1 |
| first 重开，处理后提交 | e8 | 2 |
| second 首次，不提交 | e7 | none |

当前程序只分配了分区 0，每次 poll 最多交给这段程序一条记录。没有提交进度时从最早保留位置读。不演示动态再分配。把第一次 read 的 false 改为 true，保留第二次的期望值 e7。第二次应提示 received e8，说明过早标记进度可能跳过尚未完成的业务。恢复改动再继续。

## 选做二，同步副本从两份降到一份

执行 `python3 broker.py ../kafka_2.13-4.1.2 --pair`。这次会先重复单节点实验，再观察一次组内分工，最后临时增加一台 Broker。先画“总共分配几份”和“其中几份同步”两列。程序在管理接口核对配置与副本状态后再写入。三次写入都用 acks=all。

| 总副本数 | 配置的最小值 | 同步副本数 | 4.1.2 的实际结果 |
| --- | --- | --- | --- |
| 1 | 2 | 1 | stored 0 |
| 2 | 2 | 2 | stored 0 |
| 2 | 2 | 1 | NotEnoughReplicasException |

第一行故意选了大于总份数的配置。这个版本的实现会把生效门槛限制在该分区配置的副本数以内。不要用这种错配来证明有两份数据。后两行针对同一个新分区，用固定分配让第一台为领导者，再停止第二台。练习为看清第一次失败，在双副本比较中关闭自动重试与生产者幂等。生产系统要另行确定可靠性和重试策略。

回到 [4.1.2 的 effectiveMinIsr](https://github.com/apache/kafka/blob/4.1.2/core/src/main/scala/kafka/cluster/Partition.scala#L359-L361) 和 [Broker 配置](https://kafka.apache.org/41/configuration/broker-configs/#min.insync.replicas) 对照。两台进程只在一台机器，控制器也只有一个。这组结果不覆盖机房故障、自动选主成功、业务最终完成或吞吐量。

## 两名消费者加到三名

还是上一节的 --pair 命令。单独看 Groups.java，先数它启动了几个组，再数每组的成员。这里用一个新主题，启用经典组协议，主动订阅并持续轮询，按范围分配。检查会通过管理接口等待组稳定，核对分区数量和唯一性。数字按大小排过，不能用它们认出具体成员。

```text
index [5, 5] partitions 10
index [3, 3, 4] partitions 10
audit [10] partitions 10
index [3, 3, 4] partitions 10
```

最后一位成员属于 audit，原组的总数仍然是 10。把 Groups.java 中 new NewTopic 的第二项由 10 改为 9，保持检查不变。重跑后应看到 index [4, 5] partitions 9，接着报 AssertionError。恢复成 10 后再做副本实验。这里只看分区归属，未向这个主题写入数据，也没有衡量实际处理速度。

## 三个纸面模型和一个本机请求实验

- `python3 devices.py` 按顺序核对 offline、denied、unsupported、unknown 和 confirmed。没有连接任何真实设备。试把电视的授权值改为 True，回执仍为 False，预期从 denied 变为 unknown，原检查会报错。
- `python3 election.py` 对相同选举轮次的简化候选比较三项。先看 peer_epoch，再看 zxid，最后看 server。预期优先候选为 1，两份记录并列时选 3。三名投票者需要两票。一个投票者加一个观察者仍不能凑够。试把候选 2 的 zxid 从 19 改为 24，原检查会失败。这个脚本没有启动 ZooKeeper。
- `python3 trace_model.py` 固定随机种子，对十个窗口分别模拟一千次独立判断，每次保留机会为千分之一。Python 3.12 下看到 1、1、1、0、1、1、2、1、2、0。再看三个操作中有两个属于同一条轨迹，后一个的父编号为 1。未向监控系统发送任何数据。

选做跟踪。使用单独虚拟环境，在本目录运行以下命令。首次需要联网安装依赖。本练习的 requirements.txt 只供 telemetry.py 使用，基础实验不用安装。

```text
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python telemetry.py
```

Windows 使用 `py -3 -m venv .venv`，后两行把 Python 路径改成 `.venv\Scripts\python.exe`。本机需要允许回环连接。程序使用 OpenTelemetry SDK 和同一进程中的临时 HTTP 服务，只有内存导出。预期两次状态码都是 200，有上下文时 same True parent True，不传时 same False parent False。先看 propagation.inject 对应的请求头，再看接收端从请求头提取的父信息。

## 四封消息和一次 RabbitMQ 重启

选做。使用 macOS 或 Linux，准备 Python 3.12、[兼容的 Erlang/OTP 28](https://www.rabbitmq.com/docs/4.2/which-erlang)，确认终端能找到 erl 和 epmd。按 [通用 Unix 压缩包说明](https://www.rabbitmq.com/docs/4.2/install-generic-unix) 把 RabbitMQ 4.2.9 原样解压，在本练习目录旁放一个全新的 rabbitmq_server-4.2.9 目录。不要传入已有服务或数据目录。进入包含 rabbit_lab.py 的目录，首次安装 Pika 需要联网。

```text
python3.12 -m venv .venv-rabbit
.venv-rabbit/bin/python -m pip install pika==1.3.2
.venv-rabbit/bin/python rabbit_lab.py ../rabbitmq_server-4.2.9
```

rabbit_local.py 在临时目录创建只用于练习的本机节点，需允许回环连接。在两次启动之间保留它自己的数据，结束后清理。先读 rabbit_lab.py 的 compare，再对着输出读 verify。

1. 看到 returned A。交换机只接了 saved 这条线，A 选 missing 且要求无法路由时退回，review 仍空。
2. 看到 dead letter B rejected。B 选 saved，已经进了 inbox，消费者拒绝且不重排。查看 x-death 中记录的原因，沿 rejected 交换机找到 review 队列。
3. 看到 before restart 2 和 after restart 1 D。两个发布都启用确认，经典队列 disk 配为持久，C 临时，D 持久。这里做一次正常的停止与重启，不模拟掉电或多副本切换。
4. 把 (b"C", 1) 改为 (b"C", 2)，保留原来的检查，再运行最后一条命令。预期 after restart 2 C D 并触发 AssertionError。说明哪个设置改变了比较结果，再恢复代码。

若找不到 pika，检查运行命令是否使用刚才创建的虚拟环境。启动失败时先核对目录位置和 Erlang 版本。路由练习超时先对照 inbox 的死信参数、review 的绑定与拒绝时的 requeue 值。

## 投票、追认和提交

用 Python 3.11+ 运行 `python3 votes.py`。程序在纸面规则下做三道相互独立的判断，没有启动集群。

1. 单值 Paxos。三个接受者中两个给了准备回复。已经接受过的值中，编号 6 高于 4，下一次提案沿用 red。第二组回复没有旧值，才可用自己的 green。
2. Raft 投票。按照最后一条日志的任期和索引比较。四次请求依次得到 True、False、False、True。把 C 在任期 4 的日志从 (1, 9) 换成 (2, 9)，后两次的结果就会对调，原检查失败。改回再继续。
3. Raft 提交。固定三个成员，本届任期是 4，索引 6 已提交。三方复制到的位置从 8、7、6 变成 8、8、6。第一次多数到 7，但第 7 项来自第 2 任期，不能仅据此推进。第二次多数到 8，且第 8 项属于本任期，提交位置从 6 到 8。

ZooKeeper 的投票另见 election.py。不要把这几种协议的字段混在一起。

## 一次超限会不会发告警

先跑 `python3 backlog.py`。每分钟检查一次，只看 mail 的待发数是否大于 100。第 1 分钟开始超限，第 2 分钟才过了一分钟，第 3 分钟变为 firing。第 4 分钟恰好为 100，条件解除。第 5 分钟的短暂波动没有触发。这个脚本把输入固定为等间隔连续样本，不计算缺失或过期数据。

选做。按机器架构取得 [Prometheus 3.5.0](https://github.com/prometheus/prometheus/releases/tag/v3.5.0) 的官方压缩包。解压后把以下命令里的 promtool 替换成其中 promtool 的完整路径。在练习目录执行，无需启动服务器或通知任何人。

```text
promtool check rules backlog.rules.yaml
promtool test rules backlog.test.yaml
```

第一条检查规则文件，第二条用真实的规则求值器验证六个时刻的已触发告警。对照 [规则单元测试](https://prometheus.io/docs/prometheus/latest/configuration/unit_testing_rules/) 认清输入的第一项对应第 0 分钟。试把规则里的 for 从 2m 改成 1m，保持样本和预期不变，第二条命令应在第 2 分钟发现多出来的告警。恢复规则再运行。样本里 sms 一直有 999 条，但表达式明确只看 mail。

## 用同一个查询检查搜索结果

选做。先按「对照一次错误的提速」运行 search_lab.py。要验证真实行为，在支持的 macOS 或 Linux 上下载并校验 [Elasticsearch 8.19.9](https://www.elastic.co/downloads/past-releases/elasticsearch-8-19-9) 的对应压缩包，将它新解压到练习目录旁。不要使用已有服务的安装目录。使用普通用户、发行包自带的 Java 和 Python 3.11+。临时目录至少留出 4 GiB 磁盘，另留足内存，首次启动稍慢。

```text
python3 search_live.py ../elasticsearch-8.19.9
```

search_node.py 给单一练习节点设置随机名称和一次性认证，只允许本机回环，配置、索引和日志放在专用临时目录。仅用 512 MiB 的 Java 堆和几百条短记录，临时节点按剩余空间设置 3、2、1 GiB 的磁盘水位。不要将这组课堂数值套在业务系统上。程序结束后节点停止，无需自己启动服务器。

1. 在 search_live.py 的 first_three 里找 refresh_interval。设为 -1 后先写三篇。核对 get True search 0。显式刷新后看到 after refresh 2 rank 2 1。按编号取到一篇，和搜到包含 red 的两篇，是两个问题。
2. 从解释接口看第一篇和第二篇的分数，四位小数约为 0.4700 和 0.6463。第二篇的 red 多一次，同样三个词，分数并未翻倍。两篇在同一主分片，避免分片间词项统计不同。
3. 看分配解释。单节点不能同时承载同一分片的主副本，预期 replica unassigned same_shard True。如果连主分片都无法分配，先检查可用空间和分配限制。
4. compare 把另外 600 篇文档写入有两个主分片的索引。Profile 显示查了两片。需要打分和只过滤两种方案都找到预期的 20 个编号。限定 n 不超过 300 则只剩 10 个。试把条件里的 300 改成 150，保留检查不变，预测 missing 数再重跑。恢复原值再做下一步。
5. 最后两行是同一台机器上的演示测量。只比较满足编号集合要求的两个查询。交替发请求，每种预热 5 次，正式测 25 次。每次从建立 HTTP 连接到解析完响应，按耗时升序取第 24 个作 p95。绝对值会波动。测量时关闭 Profile，且不返回原始文档。这里只要求集合相同，若产品需要相关性排序还要比较顺序和质量。

[官方归档安装说明](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/targz.html) · [磁盘水位](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/modules-cluster.html) · [对应写入与刷新机制](https://www.elastic.co/guide/en/elasticsearch/reference/8.19/docs-refresh.html)

## 一次保存为什么会留下两条记录

运行 `python3 patterns.py`。先看不可变的 Save，保留请求编号、提交人和内容。再看 submit 检查权限和非空，最后才进入 send。两个被拒请求不应触及写入。第一次写入已经完成，程序故意在返回结果前抛出超时。重试使用同一请求编号。

- retry(record(...)) 让重试包着记录。两次尝试分别留下一条记录，输出 records 2 writes 1。
- record(retry(...)) 只记录整体调用，输出 records 1 writes 1。
- 两次试验中的事件列表各只有 n2，计数各是 1。把两处 send 都改成第二种写法。第一种的原检查会失败。再改回去。

这些数据只存在本进程里，监听函数在同一线程里运行。真正的可靠通知还要考虑进程退出、接收失败、跨机器的重复。回到 lab.py 对照本地事务。

## 只有部署清单时先验证什么

在本练习目录执行 `docker compose config --quiet` 检查配置，再用 `docker compose config` 找到 notes 服务的构建目录和端口。把虚拟环境等本地文件留在构建上下文之外，见 Dockerfile.dockerignore。解析通过只能证明配置可读。

有 Docker 引擎且前面的本机服务已停止时，可以按顺序执行下列命令。每步都在练习目录内，首次构建需联网。

```text
docker compose build
docker compose create
docker compose ps --all
docker compose up -d --build
docker compose ps
docker compose logs notes
```

构建完成时只有镜像也正常。首次创建后容器可处于已创建但未启动状态。up 后用浏览器检查 /notes/7 与 /health，刷新日志。最后在同一目录用 `docker compose down` 停止并移除这次练习的容器和默认网络。不要在其他项目里运行收尾命令。
