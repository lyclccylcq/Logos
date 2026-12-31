# Redis 数据类型与基础命令

## 基本原理

Redis 是主要在内存中保存数据的键值数据库。键是用来查找数据的名字，值是这个名字对应的数据。不同类型支持不同的命令。先决定要按键读整段内容、按字段修改、保留顺序、去重还是按分数排序，再选择数据结构。

## 键、值和初始状态

先做纸面版。画两列“名字、当前值”，起初留空。把表中第一条命令写成一行 n → 7，执行一次加一，擦掉 7 改成 8。下一行 HSET 换了一个键，所以 n 仍是 8。

以 Redis 7.2 为例。收到 PING 的回应 PONG 只能说明连接有响应。要知道一个键里放了什么，还需要认清数据类型。对不支持这种操作的类型下命令可能得到 WRONGTYPE。

## 创建键和读取值

对于不存在的键，首次写入通常就会创建相应类型。下表每行使用一个新键。

| 类型 | 写入 | 读取或更新 |
| --- | --- | --- |
| 字符串 | `SET n 7` | `INCR n` 返回 8，`GET n` 读到 8 |
| 哈希 | `HSET user name Lin` | `HGET user name` 返回 Lin |
| 列表 | `RPUSH jobs A B` | `LPOP jobs` 取走 A，剩 B |
| 集合 | `SADD tags A A` | `SCARD tags` 返回 1 |
| 有序集合 | `ZADD rank 8 A 5 B` | `ZRANGE rank 0 1` 按分数升序返回 B、A |

用 `TYPE n` 查看类型，`EXISTS n` 判断键是否存在，`EXPIRE n 60` 设置 60 秒有效期，`TTL n` 查询剩余秒数，`DEL n` 删除键。

## 单条命令与多个命令

单次 `INCR` 原子地完成加一。先 `GET` 再 `SET` 有两次请求，其他客户端可能在中间写入，导致更新丢失。Pipeline 可以减少网络往返，但不保证整批操作隔离。多步条件更新可以用合适的事务或短脚本完成。读取大集合时限制每次返回的数量。

## 延伸核对

[Redis 数据类型入门](https://redis.io/docs/latest/develop/get-started/data-store/) · [Redis 命令索引](https://redis.io/docs/latest/commands/)

[核对 SADD 的返回值](https://redis.io/docs/latest/commands/sadd/) · [核对 INCR 的初值](https://redis.io/docs/latest/commands/incr/)
