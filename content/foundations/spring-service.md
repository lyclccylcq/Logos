# 从一次 HTTP 请求追到数据库提交

## 基本原理

浏览器或程序发出一次请求，控制器接住它，把要保存的内容交给服务。服务把两次写入放在同一笔事务中，一次写笔记，一次写回执。最后才把处理结果交还给请求方。先预测四种情况，再看测试是否支持你的判断。

## 用一个命令把各层接起来

下载 notes-service，在有 pom.xml 的目录运行 `mvn -v`，确认 Maven 3.8.5 或更新的 3 系列版本、JDK 21。运行 `mvn test`。首次需要联网下载依赖。测试会在本机临时启动真实 HTTP 服务和 H2 内存数据库，结束后自动关闭。找到 5 项测试全部通过的汇总。若提示端口不可用，核对环境是否允许本机回环访问。

1. 从 `src/test/java/notes/NoteServiceTest.java` 的 saveReplayAndConflict 开始。`PUT /notes/7` 传入正文，`GET /notes/7` 读取结果。
2. 到 `src/main/java/notes/NoteController.java` 找到 put。`@PathVariable` 取路径里的 7，`@RequestBody` 取正文。先去掉两端空白，空白正文或过长文本会被拒绝。`ResponseEntity` 让方法一起返回状态码和正文。
3. 同目录 Notes.java 中的 create 经过事务代理，向 notes 和 receipts 表各插入一行。`?` 是 SQL 参数位置，值交给数据库驱动绑定。控制器在调用返回后给出 201。查询用 find，查不到就给 404。建表语句在 `src/main/resources/schema.sql`。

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

只在工程副本里删去 create 上的 `@Transactional`，再运行 `mvn test`。这时也会收到 500，但重读得到了 200，第一行已单独提交。找出预期 404、实际 200 的失败断言，恢复注解再跑。回到“提交后没收到应答”的情境，说说为什么要保留原编号。

README 还给出了启动独立服务、发送五个请求和关闭进程的命令。练习只使用本机假数据，重启会清空，不提供账号或生产环境保护。

## 延伸核对

[Spring Boot 3.5 · 测试真实端口](https://docs.spring.io/spring-boot/3.5/reference/testing/spring-boot-applications.html) · [Spring · 事务回滚](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html) · [Spring · 控制器响应](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responseentity.html) · [RFC 9110 · 409](https://www.rfc-editor.org/rfc/rfc9110#section-15.5.10)
