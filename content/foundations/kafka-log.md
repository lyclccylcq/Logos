# Kafka 主题与分区日志

## 基本原理

Kafka 是分布式消息系统。生产者写入消息，消费者读取消息。主题（Topic）用来归类消息。每个主题由一个或多个分区（Partition）组成。消息追加到分区日志，在该分区中有自己的偏移量（Offset）。消费不会直接删除消息，日志按保留策略清理。

## 从一条笔记看到一条日志

假设我们已在纸上画好 notes 主题，有 0、1 两个分区，各自从偏移量 0 开始。生产者提交一条记录，键为 note7，值为 `{"id":"e7","op":"saved"}`。假设分区器选中分区 1，它又恰好是这里的第一条记录，那么定位它要说 notes、1、0 三项。另一条键为 note8 的消息在分区 0 也可能拥有偏移量 0。

再画三台保存记录的服务器，称为 Broker。给分区 1 放三份副本，包括一份领导副本和两份跟随副本。领导副本负责通常的写入，跟随副本复制。只有两台服务器时无法把三份放在三个不同服务器上。练习单机可用一份，不能因此推断它能抗机器丢失。

## 谁接到记录，谁负责管理

以 Kafka 4.1 为例。生产者把键和值转成字节，选择分区，在客户端按分区凑批，请求发给对应领导副本。根据 acks 配置等待确认。all 关注当前同步副本集，并配合最小同步副本数限制可接受写入的条件。它不能证明下游已经处理。

KRaft 用控制器组成的法定人数集群管理元数据，如分区由哪个 Broker 负责。运行时一个活动控制器负责协调变更，其他控制器复制元数据日志。数据记录仍在分区副本中。对照早期使用 ZooKeeper 管理元数据的部署，先说版本，再分清管理与读写。

## 写入和读取

1. 创建主题时先确定分区数和副本数。分区提供并行能力，副本提供冗余。
2. 生产者用 `send` 发送记录。需要一组消息进入同一分区时，使用稳定的键和分区策略，并留意分区数变化。
3. 消费者配置 `group.id`，用 `subscribe` 订阅主题，循环调用 `poll` 获取一批记录。读取记录的 `partition()` 和 `offset()` 可以定位它。
4. 处理完成后按分区保存消费进度。分区顺序由日志位置决定，跨分区没有统一的先后顺序。

## 消费组怎么分配

在普通消费组的订阅模式下，同一分区在同一时刻由组内一个消费者负责。主题有 3 个分区、组里有 4 个消费者，最多 3 个能同时从这个主题分到分区。不同组可以独立读取同一份日志。先看清这里用的是 [KafkaConsumer](https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html) 的普通组订阅。Kafka 4.1 另有 [KafkaShareConsumer](https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaShareConsumer.html)，共享组允许多名消费者从同一分区取记录，不能拿上面的分配结论去套。

顺序追加和批量传输可以减少单条消息的开销。增大批次时，同时检查吞吐和等待凑批带来的延迟。

## 加入一个消费者后重画分工

最初三分区由甲读 0 和 1，乙读 2。丙加入同一普通消费组，组协调机制触发分配调整。一种结果是甲读 0、乙读 2、丙读 1。具体归属由分配策略决定。转交前要处理在途工作，并让接手者从安全位置继续。换成另一个组则独立计算进度。

[Kafka 4.1 控制器](https://kafka.apache.org/41/operations/kraft/) · [写入与确认配置](https://kafka.apache.org/41/configuration/producer-configs/)

## 对照早期部署

查 3.x 的资料要先看小版本以及部署选择，ZooKeeper 和 KRaft 模式都曾存在。KRaft 把集群元数据的管理交还给 Kafka 自己的控制器，减少单独维护另一套协调系统的工作。仍要部署足以形成多数派的控制器并验证迁移与失效场景。增加控制器并不能直接让普通消费者领到更多数据分区。

[Kafka 3.9 的 KRaft 操作说明](https://kafka.apache.org/39/operations/kraft/)

## 先数总副本，再数同步副本

以 Kafka 4.1.2 的 Java 生产者为例。acks 默认为 all。设 0 表示不等服务器确认，1 等领导副本的本地追加，all 等当前同步副本集合确认。这个集合常写成 ISR，包含领导者。若要求 all，还要看生效的最小同步副本数，配置名是 min.insync.replicas。ISR 有 3 份时，即使最小值为 2，也不能把 all 说成永远只等 2 份。

| 总共分配 | 配置最小值 | 当前同步 | 本次条件能否通过 |
| --- | --- | --- | --- |
| 3 | 2 | 2 | 可以，仍要等同步集合确认 |
| 3 | 2 | 1 | 不可以 |
| 1 | 2 | 1 | 4.1.2 下这个特殊配置的生效门槛只有 1 |

先手推表格。最后一行容易算错。4.1.2 实现取配置值和分区副本总数的较小值。即使写成功，也只有一份，承受不了这唯一副本永久丢失。不要通过夸大配置值来增加实际副本。

选做实测。在个人练习环境里解压 notes-ops，按 README 准备 JDK 21、Python 3.11+ 和 Kafka 4.1.2 二进制包。两个解压目录并列时，在 notes-ops 运行 `python3 broker.py ../kafka_2.13-4.1.2 --pair`。它为本机回环上的临时进程生成空目录，退出时清理。请给练习留下足够内存，只有本机模拟事件。

先看单副本那行的 stored 0。接着看最后两行，另一个分区实际分配两份、要求两份。两份同步时成功写到位置 0。停止第二台并等待同步集合降到一份，再写得到 NotEnoughReplicasException。这三个结果都只说明生产者这一段，未证明消费、业务落库或断电恢复。

[4.1 生产者设置](https://kafka.apache.org/41/configuration/producer-configs/) · [同步副本限制](https://kafka.apache.org/41/configuration/broker-configs/) · [4.1.2 实际取值](https://github.com/apache/kafka/blob/4.1.2/core/src/main/scala/kafka/cluster/Partition.scala#L359-L361)

## 一条记录经过文件的哪一段

在纸上写分区 0 的两段日志。为方便计算，旧段放偏移 0 到 99，新段从 100 开始。收到新的普通消息，通常追加在活动段末尾。要读 105，先定位分区和合适的段，再借索引缩小查找范围。消费进度归消费组和分区，旧段可按保留策略清理。分区不等于一份永远只增不删的文件。

操作系统的页缓存可以保留近期访问的文件内容。内存映射让程序把文件的一段当作可寻址的区域。4.1.2 的索引可以使用映射，普通记录追加则可以沿 FileRecords 看到写入文件通道。不能由索引使用映射就推出每条正文都通过映射写入。写入系统缓存、刷到可靠介质、得到复制确认是三件事。

发送时，适合的文件到网络路径可以使用 sendfile 一类机制，减少数据在用户空间与内核间的往返。这常被称为零拷贝。文件系统、加密路径、已经命中缓存与否都会影响实际成本，不能据名字承诺固定搬运次数或提速比例。

[文件追加实现](https://github.com/apache/kafka/blob/4.1.2/clients/src/main/java/org/apache/kafka/common/record/FileRecords.java) · [索引实现](https://github.com/apache/kafka/blob/4.1.2/storage/src/main/java/org/apache/kafka/storage/internals/log/AbstractIndex.java) · [Kafka 的文件和网络路径](https://kafka.apache.org/41/design/design/)

## 一次发送中有两个等待点

笔记 7 要发“保存完成”。以 Kafka 4.1 的 Java 生产者为例，先把键 7 和值转换为字节。若指定了分区就用它。否则在默认规则下，有键且未忽略键时按键的字节散列选分区。想让同一笔记落在同一处，要保持序列化方式、分区规则和分区数量等条件一致。没有键时可能连续几条选同一个分区来凑一批，不必每条轮流换。

第一处等待可能在 `send` 返回前。它可能需要先拿到分区信息或等缓冲区腾出空间。`batch.size` 影响同一分区凑一批的大小，`buffer.memory` 是生产者为缓冲待发送记录配置的总量，并不等于进程全部内存。即使每批很小，多处分区的积压也可能让新的发送受阻。

第二处在返回后。后台把批次送到负责该分区的领导副本，按 `acks` 等待相应级别的确认。要检查异步结果，可以看回调或等待返回对象的 `get()`。超时后不能仅凭本地没收到答复断定服务端没写入，重试时要考虑重复。即便收到了写入确认，也还没有证据说搜索服务已更新。

[生产者调用契约](https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/producer/KafkaProducer.html) · [分区、批次与缓冲区](https://kafka.apache.org/41/configuration/producer-configs/)

## 十个分区交给三名成员

先把 0 到 9 写成十张纸条。index 组有两人，各拿五张。第三人加入时，仍然只有十张，按范围均衡分配，可以是一人四张、两人各三张。一个新来的 audit 组想独立核对每条记录，就再给它一套相同的十张。两个组可以分别保存自己的处理位置。组内分工也不保证每人流量均等，例如 90% 的请求都在分区 0。

选做。练习包 README 的 `--pair` 模式会运行 Groups.java。使用 Kafka 4.1.2、单主题、经典消费组协议和范围分配器。先看 index 从 [5, 5] 变为 [3, 3, 4]，再看 audit 得到 [10]，index 仍是 [3, 3, 4]。这里按数量排序，具体归属要看分配器结果。把主题改为九个分区，第一次检查会得到 [4, 5] 而失败。

回看 Replay.java 的手工指定分区。它用于验证重读和提交进度，不能拿它证明组内自动分工。实际交接时还得处理在途任务，按每个分区连续完成的进度提交，防止跳过没做完的记录。

[订阅、手动分配与进度](https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html)

## 延伸核对

[Kafka 核心概念](https://kafka.apache.org/41/getting-started/introduction/) · [Kafka 设计与语义](https://kafka.apache.org/41/design/design/)
