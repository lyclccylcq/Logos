# 从一次 HTTP 请求追到数据库提交

## 基本原理

浏览器或程序发出一次请求，控制器接住它，把要保存的内容交给服务。服务把两次写入放在同一笔事务中，一次写笔记，一次写回执。最后才把处理结果交还给请求方。先预测四种情况，再看测试是否支持你的判断。

## 用一个命令把各层接起来

假设有一个接收保存请求的服务。按请求标识记录回执，同一标识不能代表两份不同内容。下面用五个测试场景说明成功、重试与回滚。

1. 客户端先发请求。`PUT /notes/7` 传入正文，`GET /notes/7` 读取结果。
2. 控制器 NoteController 的 put 方法接收请求。`@PathVariable` 取路径里的 7，`@RequestBody` 取正文。先去掉两端空白，空白正文或过长文本会被拒绝。`ResponseEntity` 让方法一起返回状态码和正文。
3. 服务层的 create 经过事务代理，向 notes 和 receipts 表各插入一行。`?` 是 SQL 参数位置，值交给数据库驱动绑定。控制器在调用返回后给出 201。查询用 find，查不到就给 404。

## 按 7 号追踪一次保存和两次重试

| 操作 | 响应 | 笔记数 / 回执数 | 应该看哪里 |
| --- | --- | --- | --- |
| 先读 | 404 | 0 / 0 | 此前没有写过 |
| 保存 A | 201 | 1 / 1 | 新建成功 |
| 又保存 A | 200 | 1 / 1 | 主键冲突，回滚后查到相同内容 |
| 改为 B 再保存 | 409 | 1 / 1 | 本例约定只新增，已有内容不同 |
| 再读 | 200，正文 A | 1 / 1 | 原记录保留 |

这里的约定只允许创建和查询。重复请求可能得到不同的响应码，业务效果仍然可以幂等。把冲突都当作成功会让 B 的提交者误以为更新完成。测试还异步发出两次相同请求，检查状态码排序后是 200、201，表里仍各一行。这不能证明两次一定在同一时刻写入。

## 用失败验证事务边界

在测试 rollbackWhenReceiptFails 里，数据库临时拒绝 9 号回执。第一条 SQL 能写入，第二条失败。异常离开 create 时触发回滚，控制器再返回 500。紧接着读取应得到 404。解除故障后重试，得到 201。

另一个版本只去掉了 create 上的 `@Transactional`。这时也会收到 500，但重读得到了 200，第一行已单独提交。预期 404、实际 200 的差异提示我们检查事务边界。回到“提交后没收到应答”的情境，说说为什么要保留原编号。

## 延伸核对

[Spring Boot 3.5 · 测试真实端口](https://docs.spring.io/spring-boot/3.5/reference/testing/spring-boot-applications.html) · [Spring · 事务回滚](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html) · [Spring · 控制器响应](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responseentity.html) · [RFC 9110 · 409](https://www.rfc-editor.org/rfc/rfc9110#section-15.5.10)
