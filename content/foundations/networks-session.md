# HTTPS、Cookie 与会话

## 基本原理

HTTPS 通过 TLS 保护浏览器与服务之间传输的内容。会话是应用在多次请求之间保留的交互状态。常见的登录方式由服务器保存会话，浏览器用 Cookie 携带对应的会话标识。

## 查看登录过程

在自己的测试页面打开网络面板。登录成功时检查响应是否有 `Set-Cookie`。浏览器接受后，符合条件的后续请求会带上 `Cookie`。服务端据此查会话，并检查是否有效和是否有权访问当前资源。

## 判断为什么没有发送

先看有效期、域名和路径，再查 `Secure` 对安全连接的要求以及 `SameSite` 对跨站请求的限制。`HttpOnly` 限制脚本读取 Cookie，浏览器仍可按规则把它随请求发送。调试记录中不要保存或分享真实会话值。

## 延伸核对

[MDN 的 Cookie 指南](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies) · [MDN 的 TLS 说明](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Transport_Layer_Security)
