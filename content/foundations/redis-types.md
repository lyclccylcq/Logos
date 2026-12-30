# 从笔记的访问方式选择键和值

## 基本原理

一条记录可以整体编码成一段字节，也可以拆成若干字段。先决定要执行的操作。存得下、能读懂、读一次足够快是三个不同的要求。

## 数长度与还原值

在 notes-redis 空库输入 `SET title "abc"` 和 `STRLEN title`，结果为 3。换成 UTF-8 的“书”，占 3 字节，屏幕上只有一个字。这里字符串可以放二进制数据。Redis 默认单个字符串的上限为 512 MB，实际还受版本配置、内存和协议限制，设计时应远低于上限。

把一条笔记编码成 JSON 字节，约定编码、字段名、时间单位与版本。读取方按约定还原。老客户端不认识新增字段时可忽略，关键字段缺失则明确报错。单个整数计数可用十进制文本并直接 INCR，整段 JSON 不能这样加一。

## 按操作选择结构

| 需求 | 输入或操作 | 验证 |
| --- | --- | --- |
| 只读作者 | `HSET note:7 author Lin` | HGET 同一字段得到 Lin |
| 按次保留 | `RPUSH visits A A` | LLEN 得 2 |
| 标签去重 | `SADD tags A A` | SCARD 得 1 |
| 分数排名 | `ZADD board 4 A 9 B` | ZRANGE 加 REV 可先取 B |
| 记录带编号的变更 | `XADD events * note 7` | XRANGE events - + 能读回记录及编号 |

同一进程的内存队列省去网络往返，进程退出会丢失未移交的内存项。需要跨实例处理就要决定共享位置、确认方式和失败重放。普通列表弹出即移除。想追踪待确认消息时可学习 Streams 消费组。

## 把选择说给同事听

只有短时整块键值缓存时也可比较 Memcached。需要服务端按字段修改、集合去重或按分数查找时，先验证 Redis 对应命令。两者都要比较容量、失效、监控和维护成本。

客户端要能匹配语言版本、部署形态和并发方式。Java 可考察 Jedis 或 Lettuce，Python 可从 redis-py 入手。先检查它是否支持所需的集群重定向、连接管理与超时，再实测连接中断时一次写入会不会被重复提交。

## 先说清楚比较条件

比较同一条小笔记时，Memcached 通常作为简单的分布式内存对象缓存，服务器按键处理不透明的值。Redis 还提供字段、集合、服务端命令以及可选的持久化与复制。不要脱离数据大小、客户端、可用性目标和部署方式断言哪一个一定更快。客户端可以按二进制或 JSON 等格式组织数据，跨语言时还要约定字段和版本。

Python 进程内的 queue.Queue 适合同进程线程交接，另一个独立服务不能直接读这份内存。共享 Redis 要付出编码、网络和运维成本。普通列表也不能自动保证处理结束再确认。需要持久的聊天历史，关系库能承担权威记录与条件查询，Redis 可为最近少量上下文加速。先确定保留、删除和恢复要求，再决定是否需要两层。

[Memcached 使用方式](https://docs.memcached.org/userguide/) · [Python 队列](https://docs.python.org/zh-cn/3/library/queue.html)

## 缓存在内存里，能否从磁盘恢复

比较同一份 4 KB 的练习数据。Memcached 常以多个工作线程处理请求，缓存项按大小进入不同的 slab 类，向相应尺寸的空闲块申请空间。某一类缺块时，即使其他尺寸还有空位，也要看是否能重新分配页面或淘汰。可选 extstore 可以把部分值移到闪存，键和管理信息仍占内存。这里要问的是容量和访问开销。

常规 Redis 的普通命令核心执行主要在一个线程上，网络读写可由其他线程协助。数据结构有不同内部编码，内存开销不能只数值的字节。RDB、AOF 负责保存可恢复的状态。旧虚拟内存 VM 在 2.4 弃用，2.6 移除。别把它和 RDB、AOF 混在一起。

同样写入 A 后覆盖为 B，假设服务器只有保存 A 时的一份快照、没有更新日志，重启最多从这份快照找回 A。若它只是缓存，则还可以向权威存储重新读取 B。能否重新取到最新值，比“有没有磁盘”更能解释故障后的行为。

[Memcached 线程选项](https://github.com/memcached/memcached/blob/master/doc/memcached.1) · [空间分配](https://docs.memcached.org/serverguide/performance/) · [外部存储](https://docs.memcached.org/features/flashstorage/) · [Redis 旧 VM](https://redis.io/docs/latest/operate/oss_and_stack/reference/internals/internals-vm/)

## 用一组操作选出五种结构

假设同一条笔记既要保存标题，又要保留访问次序、统计不同访客、排名。下载 notes-redis，运行 `python3 structures.py`。每次从全新的本机临时库开始。以下是 Redis 7.2 默认配置下的结果。

| 要解决的事 | 这一步拿什么验证 |
| --- | --- |
| 标题占多少字节 | 字符串“书”的 UTF-8 长度为 3 |
| 只改标题字段，作者会丢吗 | 哈希首次加两个字段返回 2，修改已有字段返回 0，再读作者仍是 Lin |
| 保存两次到访 | 列表追加 A、A 后长 2 |
| 数不同的人 | 空集合加入 A、A，新增 1 名 |
| 同一人更新积分 | 有序集合给已有的 A 改分，新增人数为 0，A 的新分数为 8 |

接着给 C 也设 8 分。按分数升序查看，B 是 5 分排在前面，A 和 C 都是 8 分，按成员的字节顺序排 A、C。用 `ZRANGE top 0 -1 WITHSCORES` 同时看名字和分数。命令里索引 -1 表示最后一项。

最后比较集合内部编码。只放小整数得到 intset，两个短文本得到 listpack，加长一个新成员到 65 字节后变为 hashtable。三种对外的集合操作规则相同。换版本和阈值后内部结果可能不同。若要保留带编号的修改事件，再看本课前面的 XADD 和 XRANGE。

[看内部编码](https://redis.io/docs/latest/commands/object-encoding/) · [有序集合修改分数](https://redis.io/docs/latest/commands/zadd/) · [紧凑表示的阈值](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/)

## 延伸核对

[Redis 字符串](https://redis.io/docs/latest/develop/data-types/strings/) · [各语言客户端](https://redis.io/docs/latest/develop/clients/) · [Memcached 基本用法](https://docs.memcached.org/userguide/)
