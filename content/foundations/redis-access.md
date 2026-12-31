# 一条慢命令怎样影响其他连接

## 基本原理

许多连接可以同时处于等待状态。事件循环通过操作系统获知哪些连接已就绪，依次安排读取、处理与返回。典型 Redis 实例中，普通命令的核心执行主要由一个线程串行完成。这和“整个进程里只有一个线程”是两回事。

## 手算等待

甲的命令从 0 到 80 毫秒占住执行线程，乙的 GET 在第 5 毫秒就绪。忽略其他工作，乙至少先等 75 毫秒。数据常在内存中，合适的结构能少做查找，串行执行能减少共享数据的锁竞争。耗时命令仍会影响其他连接。部分版本和配置能让其他线程辅助网络输入输出，后台也有释放资源等工作。

## 把一次全量工作拆小

在练习库写 `SET book:1 A`、`SET book:2 B`、`SET user:1 Lin`。输入 `SCAN 0 MATCH book:* COUNT 1`。记下第一部分的游标和第二部分的键，把命令中的 0 换成返回的游标再查，直到返回 0。顺序和轮数不固定，静态小库去重后应有 book:1 与 book:2。

KEYS 一次遍历键空间，在大库会长时间占用执行机会。SCAN 拆成多次，每次可穿插其他请求，总工作量仍会随规模增长，期间有增删时也没有一致快照。集群还要考虑每个分片的覆盖。

## 比较访问次数和字节数

甲每秒读一万个 64 字节小值，乙每秒读一次 4 MB 文本。甲的请求更集中，乙的单次数据更大。业务侧按匿名键标识抽样统计次数和返回长度。再用 `MEMORY USAGE book:1` 观察单键内存，用 LLEN 或 HLEN 查看成员量。内存统计包含开销，不能拿它直接当作网络字节数。

## 不死记每秒请求数

同一机器，10000 次成功操作用 2 秒，平均每秒 5000 次。换成大值、慢网络或不同批次后结果会改变。报告时固定版本、机器、键和值大小、读写比、连接数、流水线和持久化配置，同时记录 p95 耗时与失败率。不要把一台测试机的结果当产品承诺。

[Redis 性能测量边界](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/benchmarks/)

## 用 7.2 的一次读事件对齐术语

把连接看成一排暂时空着的取件窗口。操作系统一次告诉事件循环哪些窗口有数据。收到新连接要登记它的可读事件。收到数据时，读取字节、按协议解析，排好等待执行的命令。执行后产生回复，有需要时继续监听可写事件，把没发完的字节送出去。哪个连接可读与哪个命令已经完成是两张不同的表。

在 Redis 7.2 中，只用一个 I/O 线程时由主线程处理。配置多个线程后，写回复可分工，额外打开 io-threads-do-reads 还允许把部分读取和解析交出去。主线程仍要接回等待处理的普通命令。想对照源码时，先找 `readQueryFromClient`，再看 `handleClientsWithPendingReadsUsingThreads` 怎样等待和接回处理。

在 notes-redis 运行 `python3 lab.py --threads`。输出的 3 包含主线程，随后看到 yes 和 PONG。这里看见的是配置和连通性。连接很少时，不能由此断言三个线程同时忙，更不能推出三条普通写命令同时修改数据。

[Redis 7.2 配置说明](https://github.com/redis/redis/blob/7.2/redis.conf) · [网络读写路径](https://github.com/redis/redis/blob/7.2/src/networking.c)

## 没有返回键，怎么知道是否结束

在 notes-redis 里运行 `python3 delivery.py`。看第一行。新建 16 个 note 开头的键和 16 个其他键，限制只匹配 note:*。程序从游标 0 开始，每轮把服务器返回的新游标交给下一次 SCAN。COUNT 3 是工作量提示，并不承诺每页三项。匹配是在遍历中进行的，某页可能没有匹配的键。

用集合把重复名字合并。即使某页的列表为空，只要新游标不为 0，就还得继续。一次实测分十次，最后 unique notes 16。轮数和顺序会变。只有在这份不再修改的练习库中才拿固定名单来核对，边增删边扫描不会得到某一时刻的完整快照。

[Redis SCAN 的范围与保证](https://redis.io/docs/latest/commands/scan/)

## 延伸核对

[Redis 延迟诊断](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/latency/) · [SCAN 的保证与限制](https://redis.io/docs/latest/commands/scan/) · [MEMORY USAGE](https://redis.io/docs/latest/commands/memory-usage/)
