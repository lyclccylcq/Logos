# Redis 持久化与故障恢复

## 基本原理

持久化是把内存中的数据保存到磁盘，方便重启后恢复。写入得到成功响应时，数据可能只在内存中。复制负责把数据传到其他节点。能恢复到哪里取决于实际留存的快照、日志和副本进度。

## 选择持久化方式

| 方式 | 保存的内容 | 常用配置或操作 |
| --- | --- | --- |
| RDB | 某一时刻的数据快照 | 用 `save` 配置触发条件，`BGSAVE` 请求后台生成快照 |
| AOF | 可用于重建状态的写入记录 | `appendonly yes` 开启，`appendfsync` 决定同步频率 |

RDB 只覆盖快照时已有的状态。AOF 的 `always` 更频繁地同步，`everysec` 通常每秒同步一次，故障时仍可能丢失最近的写入。日志重写可以缩小恢复所需的文件体积。

## 核对恢复进度

用 `INFO persistence` 查看最近一次快照和 AOF 的状态，用 `INFO replication` 对照主从角色和复制进度。异步复制可能滞后，主节点确认的写入可能还没到副本。误删除也可能同步到副本，因此需要独立备份。

在隔离环境恢复副本，核对关键键的值、有效期和最后一笔确认写入。分别记录缺失的数据范围和恢复耗时。

## 延伸核对

[Redis 持久化](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/) · [Redis 复制](https://redis.io/docs/latest/operate/oss_and_stack/management/replication/)
