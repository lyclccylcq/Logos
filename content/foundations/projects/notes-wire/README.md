# 在本机观察 HTTP 与 SSE

使用 Python 3.11 或更新版本，在此目录执行 `python3 serve.py`，Windows 可执行 `py -3 serve.py`。用浏览器打开终端打印的完整地址，每次端口可能不同。不要直接双击 page.html。

1. 打开浏览器开发者工具的网络面板并刷新。主页状态是 200。
2. 点击“开始订阅”。看到笔记 A 和 B，两条消息经过同一个 /events 响应。前端收到编号 2 后主动关闭连接。
3. 点击“测试断线补发”。网页依次显示 1 A、断开、2 B、3 C。第一次 /resume 只发送 1 就结束。浏览器重连时带回编号，终端先后打印 Last-Event-ID None 和 Last-Event-ID 1。后一次请求才拿到 2、3。在断开后点“停止重试”可以观察主动关闭的差别。
4. 点击“连续搜索”。旧请求 ja 延迟约 0.8 秒，java 可以先到。无论两个响应怎样到达，最后都应显示 java。可在 page.html 的副本里临时去掉更新文字这一行前的 if (id === latest)，保存并刷新。在 ja 晚到的一轮，旧内容会盖住新内容。恢复判断，再刷新重试。
5. 点击测试链接，在 /missing 看到 404。服务器仍在运行，返回主页后可以再次订阅。
6. 返回终端，按 Control+C 停止服务。用新标签页访问刚才的主页地址，对比连接失败和收到 HTTP 错误的区别。

serve.py 只使用本机回环地址上的明文 HTTP，不包含真实账号、Cookie、登录、加密传输或 WebSocket 服务。仅用于本地练习。

## 地址与传输

在本目录运行 `python3 path.py`。只用 Python 标准库作计算。到 192.0.2.20 直接交付，到 198.51.100.8 和 192.0.3.20 都经 192.0.2.1。只改主机的 /24 为 /23 后，最后一个断言应失败。看第三行下一跳的变化，再恢复。

另运行 `python3 stream.py`。未使用上面的网页。前四行模拟下一个期待的字节编号，依次为 11、12、12、14。随后用临时回环端口收发，TCP 先读 a，再凑齐 bcd。UDP 每次收完一份才发送下一份，分别收到 ab 和 cd。若本机禁止回环通信，可以先按课文手算。结束时会自行关闭连接。

## 选做双向消息

单独运行 duplex.py 即可，无需打开网页。脚本在回环地址创建一个临时 WebSocket 服务和一个客户端。安装依赖需要网络，运行时不连外部服务器。推荐 Python 3.12。

macOS 或 Linux

    python3 -m venv .venv
    .venv/bin/python -m pip install -r requirements.txt
    .venv/bin/python duplex.py

Windows

    py -3.12 -m venv .venv
    .venv\Scripts\python.exe -m pip install -r requirements.txt
    .venv\Scripts\python.exe duplex.py

先收到 ready，再收到 1 A、2 B。数字由服务器给出。只将客户端循环中的 B 改成 Z，收到 2 Z，原检查会失败。改回后再运行。练习固定传两条消息，超时应检查双方是否都发够、收够了两条。

## 单独观察 TLS 验证

1. 在终端执行 `openssl version` 和 `python3 --version`。使用带 ssl 的 Python 3.11+ 和 openssl 命令。Windows 可改用 `py -3`。如果没有 openssl，可在 Linux 练习环境用发行版的软件管理器安装 openssl，或先做课程表格推演。不需要启动 serve.py。
2. 在本目录运行 `python3 trust.py`。临时目录中生成只供本次练习使用的自签名证书，身份为 notes.test。客户端与服务器用本机的一对套接字通信，没有域名解析、浏览器设置或对外请求。每轮客户端都要求证书和主机名通过校验。只有后两轮为当前连接环境单独加载该证书。文件在正常结束时自动清理，无需导入系统信任库。
3. 第一轮没有受信证书，第二轮名字不符，预期各打印一行 rejected。第三轮才能看到 accepted 和 reply 7。具体异常文字和协议版本可能随环境变化。程序只交换一个问号和一个数字。成功并不能证明用户已登录。
4. 试在副本中只把第二个 trial 的 other.test 改成 notes.test。第二轮也应接受，末尾关于三次结果的断言会失败。恢复后再跑。真实应用请按平台信任配置验证正式服务，此处没有改动系统证书、增加网络权限或模拟用户登录。
