# 参数校验和超时

用 Python 3.11 或更新版本，进入解压目录。前面的基础实验只需标准库。最后的接口实验选做，下载依赖需要联网，不连接外部模型。

## 从两个普通函数开始

执行 `python3 inputs.py`，Windows 可将 python3 换成 py -3。第一行是 7，第二行是 12 None。再比对 3、0 和 x，结果依次为 6、0 和 invalid。把 `count is None` 换成 `not count` 后，0 也会被拒绝，这是一次故意的错误，试完恢复。

学到接口时先运行 `python3 order.py`。只看 before、dependency、hello Lin 和 after 的先后顺序。把 Lin 换成 Bo，只有第三行会变。这个例子在普通函数间传值。完整框架的四个请求按最后一节另做。

## 字典与异步任务

执行 python3 jobs.py，Windows 可用 py -3.12 jobs.py。程序启动自己的子进程，输出 child 42。随后字符串形式的数量被明确拒绝。B 已就绪，A 永远不就绪。先按完成顺序看到 BB 和 A:timeout，按原输入顺序收到 ['A:timeout', 'BB']。

把 second 那行的 count 改为 3 应出现 BBB。把 a 的信号也打开，即在 b.set() 后面加同样缩进的 a.set()，超时就消失。两个都已就绪时不要对谁先打印作保证。恢复后继续。

## 先失败，还能拿到成功的吗

执行 python3 race.py，Windows 可用 py -3.12 race.py。A 最早结束却给出无效数据，B 等到调用者认出这个错误才放行。第三个任务一直在等，程序有两秒总时限。依次检查

    skipped A
    answer B
    cancelled True cleaned True

最后一行分别证明慢任务被取消且执行了 finally。把 valid 里的 return "B" 换成 raise ValueError("B")。这次会跳过两项，最后一个任务迟迟不返回，应看到 TimeoutError。把代码改回去，再确认三行输出。整个实验在内存里完成。

## 进程做计算，线程读文件

执行 python3 workers.py，Windows 可用 py -3.12 workers.py。程序自己在临时目录中建四个很小的文件，最后清理。先串行计算 1 到 6 的平方和，再把文件两两分组。每组交给工作进程，组内用最多两个线程读取文件。最后应看到

    serial 91
    batches [14, 77] total 91

将最后一个文件的内容从 6 改成 7，后一组会变为 90，合计 104，原先的第一条比较会失败。确认原因后恢复。若报错涉及无法启动进程，请确认已保存整个文件并在终端执行，保留入口处的 __main__ 判断。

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

若缺少包，确认安装与运行使用同一个虚拟环境的 python。jobs.py 面向字典手动验证，api_lab.py 演示 Pydantic 严格模式和 FastAPI 依赖注入。各程序可独立运行。
