# 不接模型也能走通一次 MCP

## 基本原理

模型上下文协议（MCP）规定应用与提供能力的服务怎样交换消息。宿主管理连接和权限，客户端与服务端协商版本、发现和使用能力。模型提出工具调用是可选的一种上游决策方式。

## 从协商到回执

这里只按 2025-11-25 版说明。JSON-RPC 是用 JSON 表达方法、参数、请求编号和结果或错误的一套约定。请求用编号与响应配对，通知不需要回应。

| 顺序 | 线路上的动作 | 核对点 |
| --- | --- | --- |
| 1 | 客户端发 `initialize`，服务端响应 | 协议版本、各自支持的能力与实现信息 |
| 2 | 客户端发 `notifications/initialized` | 初始化成功后再正常工作 |
| 3 | `tools/list` | 有哪些工具、需要什么输入，长列表还要处理分页 |
| 4 | `tools/call` | 指定工具和参数，核对错误、内容和调用编号 |

服务端还可提供资源供读取、提示模板供选用。采样方向不同，要由客户端支持并决定是否接受服务端发来的模型请求。声明能调用工具与获准读取某一份记录是两件事。协议错误、工具返回失败、查询成功但没有记录也要区分。

## 做一次真正的本地调用

基础部分先跑 `loop.py` 认识查和读。选做按 README 在独立环境安装固定版本，运行 `mcp_lab.py`。脚本用 MCP Python SDK 1.30.0 启动同一文件的子进程，客户端调用 `initialize()` 和 `list_tools()`，看到版本 2025-11-25、`close_at` 和必填的 `day`。不用配置模型。

三次调用分别传周日、周六、空对象。看到 `18:00 [A2]`、`资料不足`、`invalid`。前两次参数都合法。第三次由工具输入校验拒绝。改成其他 SDK 主版本时先核对接口名称和协商版本，不照搬输出。

## 选择接入点与传输

本地 stdio 用子进程标准输入输出，每条协议消息占一行，普通调试日志写到标准错误。只启动可信且权限受限的程序。远程 Streamable HTTP 可以返回单个 JSON 响应或用 SSE 传事件。早期 HTTP+SSE 与新传输中的事件流需要区分。会话编号不能替代身份认证，远程请求仍须检查来源和授权。

只有一个内部接口时，直接调用可能更省维护。多个宿主需要统一发现和复用时，可在已有 API 外面接 MCP。两者都能异步工作，业务一致性还看后端。若接不通，分开查模型接口的函数调用、宿主客户端、连接、协商、服务工具列表和业务权限。历史 o3 接口资料列出函数调用支持。不要从一个模型名推断整个系统能否使用协议。

## 延伸核对

[生命周期](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) · [工具](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [传输](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · [安全实践](https://modelcontextprotocol.io/specification/2025-11-25/basic/security_best_practices) · [SDK 1.30](https://pypi.org/project/mcp/1.30.0/) · [o3 资料](https://developers.openai.com/api/docs/models/o3)
