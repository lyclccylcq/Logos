# 参数校验和超时

使用 Python 3.12，进入解压目录。第一步只需标准库，第二步选做，下载依赖需要联网，不连接外部模型。

## 第一次运行

执行 python3 jobs.py，Windows 可用 py -3.12 jobs.py。程序启动自己的子进程，输出 child 42。随后字符串形式的数量被明确拒绝。B 已就绪，A 永远不就绪。先按完成顺序看到 BB 和 A:timeout，按原输入顺序收到 ['A:timeout', 'BB']。

把 second 那行的 count 改为 3 应出现 BBB。把 a 的信号也打开，即在 b.set() 后面加同样缩进的 a.set()，超时就消失。两个都已就绪时不要对谁先打印作保证。恢复后继续。

## 可选的 FastAPI 对照

在本目录创建独立虚拟环境。macOS 或 Linux 依次执行

    python3 -m venv .venv
    .venv/bin/python -m pip install -r requirements.txt
    .venv/bin/python api_lab.py

Windows 依次执行

    py -3.12 -m venv .venv
    .venv\Scripts\python.exe -m pip install -r requirements.txt
    .venv\Scripts\python.exe api_lab.py

这里用 ASGITransport 将请求直接交给当前 Python 进程的应用，无需启动服务或输入凭据。检查四行状态码 200、422、422、200。每一行都有 observed，最后一行把 Lin 换成了 Bo。把第一行有效数据的数量从 2 改为 0，第一次断言就应失败。恢复后重跑。

若缺少包，确认安装与运行使用同一个虚拟环境的 python。jobs.py 面向字典手动验证，api_lab.py 演示 Pydantic 严格模式和 FastAPI 依赖注入。两份程序可独立阅读。
