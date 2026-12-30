# 本机 Redis 实验

在 macOS、Linux 或 WSL 里准备 Python 3.11+ 以及 Redis 7.2 系列的 redis-server、redis-cli。分别用 --version 检查。可参考 [Redis 安装说明](https://redis.io/docs/latest/operate/oss_and_stack/install/install-stack/)；这里只需要命令可用，无须把 Redis 注册成后台服务。

在解压目录运行 python3 lab.py。预期列表长 2、集合大小 1，TTL 依次为 -1 和 -2，执行期类型错误前后的加一都生效，最后观察冲突时乙写入的 20 仍在。看到 WRONGTYPE 是本次预期结果。

再运行 python3 lab.py --shell。输入 PING，收到 PONG 后按照课程逐行练习。输入 quit 正常结束。本例每次只为当前进程创建空数据库，用临时 Unix 套接字连接，关闭后删除。不占用 TCP 端口。不要把练习命令粘贴到已有库里。

若环境不支持本地套接字或没有安装软件，可先按课内表格做纸面演算。两种方式使用相同的初始条件。

## 两个独立选项

- `python3 lab.py --threads` 在新实例配置三个 I/O 线程并启用线程读，核对 io-threads、3、io-threads-do-reads、yes 和 PONG。只说明该配置可以启动并应答，不是吞吐测试。
- `python3 lab.py --restart` 使用三个不同的临时目录，各启动两次同配置实例。两次启动共享本轮的临时目录。第一轮不保存，第二轮只在数字 1 时手做快照，第三轮开 AOF 逐次同步。关闭前都读到 3，分别恢复为缺失、1、3。程序用 0 表示缺失，未实际写入 0。

改条件时只在副本里操作。在第二轮的 SAVE 之前再加一句 `run_cli(path, "SET draft 2")`，预测能从快照恢复什么。预期旧检查失败，实际恢复值为 2。改回后重试，三个检查都应通过。实验结束后自动清理自身的目录。
