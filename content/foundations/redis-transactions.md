# 排队、执行错误和冲突放弃

## 基本原理

Redis 可以先把命令排队，再顺序执行，中间不会插入其他客户端的普通命令。这里要分清隔离执行、条件检查和出错后能否撤销已经生效的修改。

## 对照三种结束方式

在 notes-redis 的 `--shell` 中逐行输入。先猜最后一行，再看 EXEC 返回的每一项。

```text
SET n 7
MULTI
INCR n
LPOP n
INCR n
EXEC
GET n
```

1. 两次加一都有效。n 是字符串，列表弹出在执行时报告 WRONGTYPE，因此依次得到 8、错误、9。Redis 不提供这种运行错误后的整组自动回滚。设计多步写入前要校验输入并准备修复办法。
2. 重新从 `SET n 7` 开始，把 LPOP n 换成缺参数的 `SET n`。排队时已发现错误，EXEC 报 EXECABORT，最后仍是 7。
3. 再重做一次，用 DISCARD 替换 EXEC。客户端主动放弃，已排队的修改也不会生效。它不能撤回已经执行完的写入。

## 两个客户端争同一个数

运行 `python3 lab.py` 看最后一组。甲 WATCH n 并读到 9，准备写 10。乙先 SET n 20。甲接着 MULTI、SET n 10、EXEC。因为被监视的键在期间被改动，EXEC 返回空结果，甲再读得到 20。若仍要加一，应重新读取、计算并设置重试上限。用 UNWATCH 可以提前取消监视。

## 订阅通知能留住消息吗

想象甲订阅 notes，乙向 notes 发布一次“笔记已改”。在线订阅者可以收到。甲断开后发出的下一条通知，重新订阅不会补发。可在断线后重新拉取版本。需要回看和确认的业务，改用带保留记录与进度的机制，并另外设计去重。

## 为什么不在失败后全部撤销

执行前就能发现的参数数量错误，整组可以直接放弃。执行时才发现值类型不匹配，前面的修改已经发生。若承诺全部撤销，系统就要为可能生效的修改准备足够的旧状态或其他恢复手段，还得维护恢复过程。Redis 官方说明把简洁性和性能列为不提供事务回滚的理由。这是设计取舍，不能从一次执行结果猜出设计者的动机。

把前面的 7 改成 20，列表操作仍报错，两个加一都成功，最终为 22。业务若要求“任何一步失败一律不写”，应选择有相应保证的存储事务，或在修改前验证全部可预见条件，并为仍可能发生的失败设计补偿与核对。换成脚本也不能无条件获得运行时回滚。

[Redis 事务的错误与回滚](https://redis.io/docs/latest/develop/using-commands/transactions/)

## 收到、确认、保留是三件事

运行 notes-redis 的 `python3 delivery.py`。看第二行起的结果。没有订阅者时，向频道发布得到 listeners 0。后来再订阅也不会收到历史内容。程序把相同文字另存为 Stream 记录 1-0，让消费组从历史起点读取。

| 动作 | 看到的值 | 能说明什么 |
| --- | --- | --- |
| XREADGROUP 取得 A | pending 1 | 已交付给这组，记录仍待确认 |
| XACK 这组的 1-0 | ack 1，pending 0 | 从这组的待确认清单移除一项 |
| XLEN 查看记录 | length 1 | 本例确认后原记录仍保留 |

把 XACK 使用的编号改成 2-0 再看。它从未被交付，ack 为 0，原来的 1-0 仍待确认。应用若在真正写入业务结果之前就确认，随后出错，确认本身找不回业务结果。相反，写入成功后没来得及确认就退出，重试时可能重复操作。要按业务编号防重，还要考虑记录裁剪、持久化和故障恢复。

[Redis Pub/Sub](https://redis.io/docs/latest/develop/pubsub/) · [消费组读取](https://redis.io/docs/latest/commands/xreadgroup/) · [XACK](https://redis.io/docs/latest/commands/xack/)

## 延伸核对

[Redis 事务与错误](https://redis.io/docs/latest/develop/using-commands/transactions/) · [发布订阅的交付语义](https://redis.io/docs/latest/develop/pubsub/)
