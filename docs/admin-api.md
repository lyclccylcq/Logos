# Logos 成员管理接口 v1

Closure 可以直接调用 Logos 后端，使用独立的应用令牌。管理台与桌面端共用成员、邀请和管理记录，学习工作区仍按账号隔离。协议见 [OpenAPI 3.0](admin-api.openapi.yaml)，Java 21 示例见 [LogosAdminClient.java](closure/LogosAdminClient.java)。

## 接入 Closure

1. 在管理台打开「应用接入 → 授权应用」。为每台设备单独命名，例如「Closure · 个人电脑」。有效期默认为 90 天，可选择 1–365 天。
2. 将仅展示一次的令牌保存到系统钥匙串等安全存储。令牌和包含邀请码的响应都不能写入源码、日志、崩溃报告或截图。泄露或停用设备时，在原页面点「撤销」。需要轮换时先配置新令牌，确认可用再撤销旧令牌。
3. 连接固定的受信任地址 `https://35.252.204.250/api/admin/v1/`。每次请求使用 `Authorization: Bearer <应用令牌>`。POST 需要 `Content-Type: application/json` 和 JSON 对象。无需浏览器会话、Cookie 或自定义 Origin。不要向重定向地址转发凭据。
4. 先请求 `GET users` 核对连接。管理令牌仅能访问下表中的操作。生成和撤销应用令牌需要网页管理员会话。学习记录、资料正文、AI 配置和管理员登录不接受应用令牌。

普通成员的用户名可直接用于登录。管理令牌本身无法读取学习记录，但能列出用户名。知道用户名的人可以通过普通成员入口读写对应账号的记录、使用 AI 额度。请按此范围保护成员名单。

示例中 `credentialProvider` 是从本机安全存储获取令牌的 `Supplier<String>`。客户端返回异步的 UTF-8 JSON 文本，便于交给 Closure 的解析器。将 UI 更新调度回 JavaFX 线程。窗口或应用退出时在后台调用 `close()`。模块化项目需要 `requires java.net.http;`。

```java
var client = new LogosAdminClient(
    URI.create("https://35.252.204.250/api/admin/v1/"), credentialProvider);
client.users().thenAccept(json -> Platform.runLater(() -> renderUsers(json)));
// 仅在管理员明确点击生成时调用，提取响应的 url 字段供本人复制。
client.createInvite(1, 7).thenAccept(json -> Platform.runLater(() -> showInvite(json)));
```

## 操作

| 方法与路径 | 请求体 | 成功结果 |
| --- | --- | --- |
| GET `users` | 无 | 全部账号，含管理员、状态和有效会话数量。仅管理员使用浏览器授权，普通成员的 `devices` 固定为 0 |
| POST `users/status` | `{"id":"<成员 ID>","disabled":true}` | 返回 `disabled`。停用即撤销全部会话并拒绝登录。重新启用后只需用户名即可登录 |
| POST `users/rename` | `{"id":"<成员 ID>","username":"小明"}` | 返回原 `id`、新 `username` 和 `role`。保留已有会话、学习记录和历史署名，旧名保留给原账号 |
| POST `users/reset` | `{"id":"<成员 ID>"}` | 返回 `{"revoked":true}`。撤销已有会话，不影响学习记录，仍可立即用用户名登录 |
| GET `invites` | 无 | 全部可用邀请及最近 100 条记录。仅包含新成员邀请，省略邀请码和地址 |
| POST `invites` | `{"maxUses":1,"days":7}` 或 `{}` | 生成普通成员注册链接。唯一一次返回完整 `url` 和 `code`，有效人数 1–20，有效期 1–30 天 |
| POST `invites/revoke` | `{"id":"<邀请 ID>"}` | 返回 `{"revoked":true}`。已注册的账号不受影响 |
| GET `events` | 无 | 最近 100 条成员、邀请和应用操作记录，按新到旧排序 |

`id` 是稳定标识。普通成员、邀请使用 UUID，管理员为 `owner`，不能改名、停用或重置。请以 `role` 判断账号类型。时间均为 Unix 毫秒，Java 可用 `Instant.ofEpochMilli` 处理。会话数不表示实时在线人数。邀请的 `username` 保留为 `null`，由受邀者选择用户名。默认邀请限 1 人、7 天内使用。未撤销、`uses < maxUses` 且当前时间小于 `expiresAt` 才可使用，最终以服务端校验为准。

## 失败处理

成功状态为 200。错误体为 `{"message":"…"}`。400 表示参数不合法或操作受限，401 表示授权无效、过期或被撤销，403 表示权限或来源不符，404 表示目标不存在或不可撤销，415 表示提交格式不对。Java 示例将非 200 状态包装为 `ApiException`，可读取 `status` 决定提示。

网络超时时先重新读取状态。创建邀请不会自动去重，重复发送会生成不同的链接。未收到创建响应时，可在记录中核对并撤销未使用的邀请，再重新生成。授权验证与会话检查可参见 [管理接口测试](../tests/management-api.test.mjs)。
