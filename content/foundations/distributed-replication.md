# 传播一条消息与决定一个值

## 基本原理

对一个值取得共同决定，要遵守提案与确认规则。只把新消息尽量扩散到更多节点，解决的是信息传播问题。某一时刻各节点看到的版本可能不同。

## 两轮 Gossip

从 A、B、C、D、E 五个节点开始，只有 A 知道服务地址变化。假设第一轮 A 告诉 B，第二轮 A 告诉 D、B 告诉 C。此时 E 仍不知道。Gossip 的随机交换和定期对账可让更多节点追上。重复传输和收敛延迟是代价。若 E 长期失联，不能承诺两轮内所有人一致。

同样的机制适合传播成员状态。若要决定某个编号的写入只能属于一个人，还需要另一套决策保证。

## 用两轮提案决定一个值

单值 Paxos 中，先给准备请求分配唯一、可比较的编号。接受者承诺拒绝更低编号，并返回已接受的最高编号及其值。提议者拿到多数承诺后，必须采用这些回复中已接受编号最高的值。都没接受过时才能选自己的候选值。

再发送接受请求。若接受者没有作出更高承诺，就可按协议接受。多数接受同一提案时值被选定，学习者还需获知结果。五个节点中两组各三人的集合必有交集，配合上述规则才能保持决定。竞争提议者互相抢先可能反复重试，实际系统还需处理活性和多条日志的效率。

## 换成 Raft 的选举

几个跟随者启动后等待心跳。A 先超时，递增任期，投给自己并向其他节点拉票。同一任期每个节点最多投给一名候选者，还要检查候选日志是否足够新。A 得三票后成为领导者，发心跳并复制日志。若分票无人过半，随机等待后可能进入下一任期。

领导者以多数复制直接推进提交位置时要求该位置属于当前任期，较早的条目可随之被间接提交。节点按顺序应用已提交的记录。不要把单值提案的两个阶段硬套成每条 Raft 日志都要重新选举。

## 换成 ZooKeeper，再算一次票

先限定在 ZooKeeper 3.9.3 的普通等权投票成员和同一选举轮次。LOOKING 表示正在找领导者。参与选举的服务器可以成为领导者或跟随者，Observer 可以学习变更，但不参加投票。投票者只有 1、2、3 时，多数是 2 票。只有 1 能与观察者 8 通信，仍拿不到多数。

当前选举的逻辑轮次用来分清收到的是哪次选举的消息。比较候选提案时，还有另一组字段。先比较候选的 peer epoch，表示相应的领导时期，再比最近的事务标识 zxid。两者相同才看服务器编号，较大者优先。换一张选票不必然开启新一轮。

| 编号 | peer epoch | zxid | 是否投票 |
| --- | --- | --- | --- |
| 1 | 4 | 22 | 是 |
| 2 | 4 | 19 | 是 |
| 3 | 4 | 19 | 是 |
| 8 | 4 | 28 | 否 |

只看 2、3 时比较到编号，偏好 3。加入 1 后，1 的 zxid 更大，偏好 1。这里给的是为便于比较而简写的事务序号。运行 notes-ops 里的 `python3 election.py`，核对 preferred 1、tie 3、votes required 2。候选比较只能帮助选择提案，实际还要收集选票、判断法定人数、完成同步与协议状态转换。这个练习不会启动服务。

[候选比较规则](https://github.com/apache/zookeeper/blob/release-3.9.3/zookeeper-server/src/main/java/org/apache/zookeeper/server/quorum/FastLeaderElection.java#L671-L695) · [事务顺序](https://zookeeper.apache.org/doc/r3.9.3/zookeeperInternals.html) · [Observer](https://zookeeper.apache.org/doc/r3.9.3/zookeeperObservers.html)

## 延伸核对

[Consul 的 Gossip](https://developer.hashicorp.com/consul/docs/concept/gossip) · [Paxos Made Simple](https://www.microsoft.com/en-us/research/publication/paxos-made-simple/) · [Raft 的选举和提交](https://raft.github.io/raft.pdf)
