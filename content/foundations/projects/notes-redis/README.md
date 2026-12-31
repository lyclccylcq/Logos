# 本机 Redis 实验

在 macOS、Linux 或 WSL 里准备 Python 3.11+ 以及 Redis 7.2 系列的 redis-server、redis-cli。分别用 --version 检查。可参考 [Redis 安装说明](https://redis.io/docs/latest/operate/oss_and_stack/install/)。只需要命令可用，无须把 Redis 注册成后台服务。

在解压目录运行 python3 lab.py。预期列表长 2、集合大小 1，TTL 依次为 -1 和 -2，执行期类型错误前后的加一都生效，最后观察冲突时乙写入的 20 仍在。看到 WRONGTYPE 是本次预期结果。

再运行 python3 lab.py --shell。输入 PING，收到 PONG 后按照课程逐行练习。输入 quit 正常结束。本例每次只为当前进程创建空数据库，用临时 Unix 套接字连接，关闭后删除。不占用 TCP 端口。不要把练习命令粘贴到已有库里。

若环境不支持本地套接字或没有安装软件，可先按课内表格做纸面演算。两种方式使用相同的初始条件。

## 两个独立选项

- `python3 lab.py --threads` 在新实例配置三个 I/O 线程并启用线程读，核对 io-threads、3、io-threads-do-reads、yes 和 PONG。只说明该配置可以启动并应答，不是吞吐测试。
- `python3 lab.py --restart` 使用三个不同的临时目录，各启动两次同配置实例。两次启动共享本轮的临时目录。第一轮不保存，第二轮只在数字 1 时手做快照，第三轮开 AOF 逐次同步。关闭前都读到 3，分别恢复为缺失、1、3。程序用 0 表示缺失，未实际写入 0。

改条件时只在副本里操作。在第二轮的 SAVE 之前再加一句 `run_cli(path, "SET draft 2")`，预测能从快照恢复什么。预期旧检查失败，实际恢复值为 2。改回后重试，三个检查都应通过。实验结束后自动清理自身的目录。
## 从同一解压目录运行

这几个小程序都依赖 lab.py。使用普通方式运行 Python，保留断言。每次运行都会自动新建临时目录，使用合成数据。只有最后一项还需要本机回环网络。遇到版本、网络权限或输出差异时先保留错误记录，不要关掉保护模式或借用已有服务。

- `python3 structures.py` 对照一个汉字的字节数、修改已有字段的返回值、列表与集合计数、有序集合的更新和同分排序。最后在 Redis 7.2 默认配置下观察 intset、listpack 和 hashtable 三种编码。缩短最后一串 x 到十个，预期最后一次编码仍为 listpack，原检查失败。
- `python3 snapshot.py` 用一次 SAVE 得到一张快照，分别复制到两个没有追加日志的临时目录。启用 AOF 的那一组在 7.2.17 下不会自动用独立的 RDB 找回记录。对照 AOF no found 1、AOF yes found 0。这个反例只用于本练习，不能拿已有数据库尝试开关切换。
- `python3 cache.py` 用变量模拟权威数据源，用临时 Redis 对照旧值回填和带版本检查的回填。第一次看到 source new cache old，接着是 old accepted 0 new accepted 1 cache new。把条件改成不相等会选错旧值。最后一段按十二个键模拟访问，分四组后回源峰值由每秒 12 变 3，总量仍为 12。没有对数据库进行压测。
- `python3 owner.py` 用过去的时刻让练习租约失效，B 获得租约后，A 的旧释放请求不应删除 B。预期 old removed 0 owner B。第二段用两个整数独立模拟资源端拒绝旧写入，结果 latest 2 page current。这里的 A、B 只是两张标签，实际租约每次获取都需要新的唯一持有值。程序未实现分布式锁服务，也未颁发真正的授权序号。

## 满了以后和消息确认

- 执行 `python3 capacity.py`。前三份独立空库都设置 4 MiB 上限，每次分别尝试写入 96 个 64 KiB 的值，无过期时间。rejected 表示观察到内存不足的写入失败，evicted 表示观察到淘汰。前两行应为 True、False，第三行为 False、True。第四轮为每个键设了有效期，volatile-lru 也会得到 False、True。脚本还会检查即使因内存不足拒绝新增，仍能读取并删除原有的一个值。如果第一笔就失败，先核对 Redis 版本、启动配置和本机资源。
- 执行 `python3 delivery.py`。前半段逐页遍历 32 个键，去重后有 16 个笔记键。轮数可能变化。后半段没有订阅者，发布返回 0。另一条记录写入 Stream 后由新建的消费组读取。核对 pending 1 ack 1 pending 0 length 1。再把最后确认的编号从 1-0 改为 2-0，预计 ack 为 0，pending 仍是 1，原断言失败。

## 一主两副本

运行 `python3 copies.py`。脚本为三个 Redis 进程创建不同目录，保留保护模式并使用临时随机口令。只有主节点在 127.0.0.1 的临时端口监听复制。练习客户端用各自目录的 Unix 套接字，副本不监听 TCP。脚本没有接受自定义服务器地址的选项。若临时端口碰巧被占用，结束后重新运行。

| 谁做了什么 | 预期 |
| --- | --- |
| 主库已有 A，启动两个副本 | initial A A |
| 在同一个连接写 B，再等待两份复制确认 | ack 2 copies B B |
| 尝试绕开主库直接改副本 | replica READONLY |
| 停止第二个副本，再写 C，仍等待两个确认 | ack 1 primary C one C |

只把最后一次的 WAIT 目标从 2 改成 1，可以在收到一份确认后就满足要求，返回的计数仍可相同。要改变实验结论，可再把最后一次写入从 C 换成 D，保留原验证值，观察等待副本核对失败。两处都改成 D 后也要把输出和期望一起改。

WAIT 返回本连接此前写入得到的复制确认数，未达到请求数量时不会替你撤销写入。示例没有演练自动选主、磁盘持久化和整机故障。所有进程都在同一台机器上。

[Redis 复制](https://redis.io/docs/latest/operate/oss_and_stack/management/replication/) · [WAIT](https://redis.io/docs/latest/commands/wait/) · [本机访问范围](https://redis.io/docs/latest/operate/oss_and_stack/management/security/)
