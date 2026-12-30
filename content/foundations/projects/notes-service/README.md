# 笔记服务，从一次请求到两张表

只用提供的练习数据。这个工程只允许创建和查询笔记，默认绑定本机 127.0.0.1，在进程内新建 H2 数据库。退出后数据消失。它没有账号、权限、外网部署或备份功能。请勿接入实际业务。

## 第一次运行

1. 先装 JDK 21、Maven 3.8.5 或更新的 Maven 3 版本。解压后在包含 pom.xml 的目录打开终端。执行 `mvn -v`，其中 Java version 应为 21。若系统的 `java -version` 和它不一致，先检查 JAVA_HOME。
2. 运行 `mvn test`。第一次联网获取依赖。测试自动启动网页服务，在本机随机端口发 HTTP 请求，检查回复和两张表的行数，结束时自动关闭。无需另装数据库或启动第二个进程。
3. 找到 Tests run: 5, Failures: 0, Errors: 0, Skipped: 0。下列五行的先后次序可以变化。rows 斜线左边是这一个编号的笔记数，右边是它的回执数。

```text
replay = 404 201 200 409 200 A rows 1/1
invalid = 400 400 400 rows 0/0
rollback = 500 404 rows 0/0 retry 201 rows 1/1
overlap = [200, 201] rows 1/1
boundary = 201 200 length 100 rows 1/1
```

若看到找不到项目，确认当前目录有 pom.xml。若 release 21 不被支持，回到第 1 步。若提示无法监听端口，请在允许本机回环通信的个人开发环境重试。若测试失败，先看 target/surefire-reports 里首个断言的请求和预期值。

## 对着这五个文件追踪

- src/test/java/notes/NoteServiceTest.java 发送请求。先找 saveReplayAndConflict，只看 7 号。
- src/main/java/notes/NoteController.java 将路径里的编号取出，去掉文本两端空白。只接收正整数编号和去掉空白后 Java String.length() 在 1 至 100 的文本。这个长度按 UTF-16 代码单元计算。非法输入的三个示例都得到 400。缺少正文、无法解析编号、媒体类型不符等还有框架自己的处理规则。
- 同目录的 Notes.java 绑定参数执行 SQL。create 先写笔记再写回执，调用方在事务结束后才决定回什么。find 只读笔记。
- src/main/resources/schema.sql 用主键禁止重复记录，用外键让回执必须有对应的笔记。主键不保证两张表同时写成，事务负责让它们一起成功或回滚。
- Application.java 通过数据库构建器加载上面的建表语句。application.properties 关闭默认的重复初始化，限制监听地址，端口 0 表示让系统分配可用端口。

7 号第一次保存 A 得到 201。同编号同内容再次写入时，主键阻止重复写入。服务退出事务后读回 A，内容一致就回 200。换成 B 会返回 409，表示与本例只允许创建的约定冲突。读回仍为 A。幂等关注重复同一个请求的预期效果，响应码可以不同。这个例子仅支持新增，不实现修改或删除。

10 号向同一个地址连续发出两个异步请求，排序后断言状态码各出现一次。操作系统可能让它们先后执行，这个实验不能证明每次都发生锁等待，也不能据此估计性能。11 号写入五十个“笔记”并原样读回。

## 改坏再修好

在一份未运行过的副本里，先预测什么会失败。只删去 Notes.java 中的一行 `@Transactional`，保留其余代码，运行 `mvn test`。rollbackWhenReceiptFails 在回执表临时加一条约束，拒绝编号 9，随后移除。前两步如下。

| 保留事务 | 保存 | 读 9 号 | 解释 |
| --- | --- | --- | --- |
| 是 | 500 | 404 | 第二次写入失败，两次写入一起撤销 |
| 否 | 500 | 200 | 第一条 SQL 已单独提交，失败响应掩盖了残留 |

预期仅此一项失败，断言提示 expected 404 but was 200。把注解加回 public void create 的上一行，再次运行。全部通过时还会验证故障解除后重试，写入成功并得到一条回执。不要用删掉断言或把预期改为 200 的办法“修复”。

## 选做，手动发请求

在同一目录运行 `mvn package`，然后运行 `java -jar target/notes-service-1.0.jar`。在含有 Tomcat started on port 的日志里找到本次端口。在另一个终端把下面的 PORT 换成该数字。Windows PowerShell 使用 curl.exe。

```sh
curl -i http://127.0.0.1:PORT/notes/7
curl -i -X PUT -H "Content-Type: text/plain" --data "A" http://127.0.0.1:PORT/notes/7
curl -i -X PUT -H "Content-Type: text/plain" --data "A" http://127.0.0.1:PORT/notes/7
curl -i -X PUT -H "Content-Type: text/plain" --data "B" http://127.0.0.1:PORT/notes/7
curl -i http://127.0.0.1:PORT/notes/7
```

应依次看到 404、201、200、409、200，最后一行正文为 A。在第一个终端按 Ctrl+C 退出。重新启动后再查 7 号，换用新端口，预期又是 404。

可再设计一个变式。把测试里重复提交的 A 改为两端带空格的 A。读取控制器中 strip 的位置，先想好它会不会变成 409。
