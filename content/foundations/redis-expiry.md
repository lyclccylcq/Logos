# 键的过期时间与内存淘汰

## 基本原理

过期是键超过设定的有效期后失效。淘汰是内存达到上限时，Redis 按淘汰策略选出并移除一些键来腾出空间。键过了有效期就不能再按有效值读取，内存可能在访问检查或后台清理时才释放。设置有效期也不保证这个键一定能保留到期满。

## 设置和查看有效期

| 命令 | 作用 |
| --- | --- |
| `SET token A EX 60` | 写入值，同时设为 60 秒后过期 |
| `EXPIRE token 30` | 把已有键的剩余有效期设为 30 秒 |
| `TTL token` | 查询剩余秒数 |
| `PTTL token` | 查询剩余毫秒数 |
| `PERSIST token` | 移除有效期，保留值 |

`TTL` 返回 `-1` 表示键存在且无过期时间，`-2` 表示键不存在。普通 `GET` 不续期，`INCR` 通常保留原有效期，直接 `SET` 覆盖会清除旧有效期。要保留它，可在支持的版本使用 `KEEPTTL`。

## 内存满时怎么判断

达到 `maxmemory` 限制后，`allkeys-lru` 从所有键中近似选出较久未使用的键，`volatile-lru` 只考虑带过期时间的键。`noeviction` 不主动淘汰，部分需要更多内存的命令会失败。用 `INFO stats` 对照 `expired_keys` 和 `evicted_keys` 的增量，再结合内存和写入错误判断原因。

## 对照两组返回值

在新的 notes-redis 命令行中分别输入 `SET draft A EX 60`、`SET draft B`、`TTL draft`、`TTL missing`。只看最后两行，结果是 -1 和 -2。接着输入 `EXPIRE draft 1`，等两秒输入 `GET draft`，结果为空。访问时会检查是否过期，后台也会主动抽查带有效期的键。不能从本次空结果推断内存在哪一毫秒释放。

再看上限。若所有键都没有有效期，volatile 系列找不到候选键，需要额外内存的写入可能失败。LRU 偏向淘汰最近少用的键，LFU 关注访问频次，random 从候选中随机选，volatile-ttl 偏向剩余时间短的键。先确定候选范围，再谈选法。保留重要数据还需要容量告警、持久化和恢复演练。

## 不设过期时间，哪个库先拒绝

运行 notes-redis 的 `python3 capacity.py`。前三轮独立启动 Redis 7.2，分别设置 4 MiB 上限，尝试给 96 个不同的键各写 64 KiB 的值。仅值就有 6 MiB，另有键名和管理成本。没有键带有效期。rejected 表示至少遇到一次内存不足，evicted 表示至少淘汰过一个键。

| 本轮设置 | rejected | evicted | 原因 |
| --- | --- | --- | --- |
| noeviction | True | False | 不选键淘汰，预算用尽后有写入被拒 |
| volatile-lru | True | False | 只能从有过期时间的键里选，这里没有 |
| allkeys-lru | False | True | 本实验还有可以淘汰的旧值 |

第四轮重试 volatile-lru，唯一变化是每个键都有 120 秒有效期。输出 volatile-lru+ttl rejected False evicted True。原先没有候选，现在确实淘汰了尚未到期的键。

脚本还会在前两轮确认，读第一个值的长度仍得到 65536，删除它返回 1。不能把拒绝增加内存的写入扩展成所有修改都会失败。不要依赖淘汰的具体数量和顺序。若把预算设得连实例本身的开销都放不下，会看到不同结果。

[Redis 淘汰规则](https://redis.io/docs/latest/develop/reference/eviction/)

## 延伸核对

[Redis 键的过期时间](https://redis.io/docs/latest/commands/expire/) · [Redis 内存淘汰](https://redis.io/docs/latest/develop/reference/eviction/)
