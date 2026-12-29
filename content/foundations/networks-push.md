# WebSocket 与服务端推送

## 基本原理

服务端推送让客户端在建立连接后持续接收新消息。SSE 沿 HTTP 响应从服务端向浏览器发送文本事件，WebSocket 支持双向收发。双方都需要主动发消息时通常选 WebSocket。

## 订阅事件

浏览器中用 `const events = new EventSource("/events")` 连接支持 SSE 的地址。在 `events.onmessage` 回调里用 `event.data` 读取默认消息。离开页面时调用 `events.close()` 停止订阅。

## 双向收发

用 `const ws = new WebSocket(url)` 连接已提供服务的 `wss://` 地址。等到 `open` 事件后再用 `ws.send(text)` 发送，通过 `message` 事件读取 `event.data`，结束时调用 `ws.close()`。断线重连后按消息编号核对是否需要补收或去重。

## 延伸核对

[MDN 的事件流](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) · [MDN 的 WebSocket](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
