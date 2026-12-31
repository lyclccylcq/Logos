# WebSocket 与服务端推送

## 基本原理

服务端推送让客户端在建立连接后持续接收新消息。SSE 沿 HTTP 响应从服务端向浏览器发送文本事件，WebSocket 支持双向收发。双方都需要主动发消息时通常选 WebSocket。

## 收到两条更新再关闭

第一遍只做接收 A、B 和停止订阅。第二遍再处理断线，最后比较双向通信。先用 `python3 serve.py` 运行 notes-wire 中的服务（Windows 可用 `py -3 serve.py`）。用浏览器打开终端打印的完整地址，先开网络面板再点“开始订阅”。看到笔记 A、B 和“订阅已关闭”。两项来自同一条 /events 响应。双击打开本地 HTML 文件不会启动服务。

打开 page.html 找到 `events.onmessage = event => { ... }`。箭头右边是每次消息到来时执行的函数，event 代表这一条消息。服务端每个事件以空行结束，编号 2 到来时 stop 会调用 close。终端按 Control+C 可结束整个练习服务。

## 订阅事件

浏览器中用 `const events = new EventSource("/events")` 连接支持 SSE 的地址。在 `events.onmessage` 回调里用 `event.data` 读取默认消息。离开页面时调用 `events.close()` 停止订阅。

## 双向收发

用 `const ws = new WebSocket(url)` 连接已提供服务的 `wss://` 地址。等到 `open` 事件后再用 `ws.send(text)` 发送，通过 `message` 事件读取 `event.data`，结束时调用 `ws.close()`。断线重连后按消息编号核对是否需要补收或去重。

## 断开后要等多久

服务端可写 `retry: 5000`，表示重连等待时间设置为 5000 毫秒。初始等待由浏览器实现决定，断网或退避还可能延长间隔。第一个“开始订阅”实验在收满两条或出错时主动关闭，因此不会继续自动重连。

只订阅比分适合 SSE，客户端另有少量操作可单独发 HTTP 请求。实时对战双方都频繁发消息时可考虑 WebSocket。输入搜索词每改一次就发送普通查询也可行，关键是合并连续输入、丢弃迟到的旧结果，先明确是否需要服务器主动推送。

## 看三个限制再选

SSE 主要从服务端向客户端按文本事件流发送信息，需要反向操作时可另发 HTTP 请求。大量二进制数据和频繁双向互动未必适合这样组织。还要核对代理是否缓冲、空闲超时、并发连接与断线恢复。HTTP/1.x 和 HTTP/2 的连接与流限制不同，不能把某个浏览器的数字当成协议统一上限。

一次搜索可先用普通 HTTP。输入框连续改变时减少无效请求，给本轮查询编号，旧结果不能替换最新值。需要持续收到新增结果时，再按方向选择事件流或双向消息。传统 WebSocket 握手可以从 HTTP/1.1 升级，之后按消息帧双向交换数据，应用自己约定确认、重连和补发。

[浏览器的 SSE 使用说明](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) · [WebSocket 协议](https://www.rfc-editor.org/rfc/rfc6455)

## 重连和补发分开验证

普通 HTTP/1.1 也能在一条连接上先后处理多次请求。比较 WebSocket 时，要看握手后能否主动双向收发消息，别只看连接是否一直开着。

在纸上安排服务端发送 1、2、3 三条带 id 的事件。浏览器收完 1 后掉线，直到 3 生成之后才重连。原生 EventSource 在满足条件的重连请求中可以带上 Last-Event-ID，让服务端知道上一次的编号。服务端还得能按编号查回 2、3 并重新发送。若只保存当前状态，就需要重新获取一份快照。收到重复编号时也要有明确的处理规则。

保持 serve.py 运行。点击“测试断线补发”。第一次响应在第 1 条后结束，浏览器尝试重新连接。核对终端的 Last-Event-ID 从 None 变为 1。第二次响应发回 B 和 C，收到编号 3 后网页关闭订阅。这里用固定的三条记录模拟可回放的历史，重试设置为 500 毫秒。再试一次手动停止，观察它和连接意外断开的差别。

[事件流重连与编号](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-last-event-id-header) · [HTTP/1.1 连接复用](https://www.rfc-editor.org/rfc/rfc9112#section-9.3)

## 同一条连接上双方都发消息

选做 notes-wire 的 duplex.py。按 README 单独安装依赖。脚本在本机同时启动服务和客户端，无需真实账号。这里用明文 ws 回环连接，线上传输还要按部署要求使用安全连接。

服务先发 ready，此时客户端没有发送任何业务消息。客户端随后连续发 A 和 B，服务对每条消息分别回 1 A 和 2 B。单独把客户端的 B 改成 Z 会看到 2 Z，原有断言失败。由此可以确认编号来自服务端，回执内容取决于客户端。这份代码中的回执是我们自己约定的消息。

[WebSocket 的双向通信](https://www.rfc-editor.org/rfc/rfc6455) · [Python 练习所用服务端接口](https://websockets.readthedocs.io/en/stable/reference/asyncio/server.html)

## 不让迟到的结果覆盖最新输入

运行 serve.py，在网页按“连续搜索”。同一轮发两次普通 GET，先搜 ja，再搜 java。服务故意给前一次多加 0.8 秒等待。一次实测先收到编号 2 的 java，随后才收到编号 1 的 ja。最终显示 java。

阅读 page.html 里的 search。每次调用先给最新编号加一，保留这次的编号。响应到来时，如果它的编号已经落后，就只记下到达顺序，不再改显示区。只在副本去掉这个条件，刷新后重复。在旧请求后到的一轮，结果会倒退为 ja。合并连续输入能减少请求数，编号检查则解决已经发出去的请求谁可以更新页面。

[浏览器 Fetch 的请求与响应](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)

## 延伸核对

[MDN 的事件流](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) · [MDN 的 WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
