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

## 延伸核对

[Redis 键的过期时间](https://redis.io/docs/latest/commands/expire/) · [Redis 内存淘汰](https://redis.io/docs/latest/develop/reference/eviction/)
