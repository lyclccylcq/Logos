# 用 MyBatis 验证一条记录是否真的保存

## 基本原理

映射器让我们从 Java 方法找到对应的 SQL。调用查询方法时想拿到符合条件的数据，调用写入方法时要看这次语句影响了几行。数据最终有没有留下，还要看事务如何结束。跟一次保存时，给这三个结果分别留一列。

## 从四个文件入手

下载 notes-mapper。用 `java -version` 和 `mvn -v` 核对都用 JDK 21。在有 pom.xml 的目录执行 `mvn -q compile exec:java`。第一次需要网络下载依赖。只用全新 H2 内存库，进程结束后不保存。

Lab.java 建一张两列表，id 是主键，body 不能为空。Notes.java 给方法标出 SQL。`mapper.add(7, "A")` 把两个值按名称交给插入语句，`#{id}` 和 `#{body}` 标明绑定位置。`mapper.find(7)` 则按编号查一条正文。Plain.java 和 Managed.java 各负责一种事务边界。

## 先查，再写，再换一个会话

| 执行步骤 | 应观察到什么 |
| --- | --- |
| 还没写入就查询 7 | missing 为 null |
| 普通会话关闭自动提交，插入 7 和 A | 影响 1 行，本次事务内可读到 A |
| 调 rollback，离开后另开会话 | after rollback 为 null |
| 重新插入 7 和 A，这次 commit | 仍影响 1 行，after commit 为 A |
| 再写 8 和 B，用单对象方法查全部正文 | 返回多条触发 TooManyResultsException |

selectOne 适合至多一个结果，预期多个时要按集合读取。示例把打开会话、正常提交、异常回滚和关闭都放在 Plain.run，具体操作由传入的函数提供。在练习副本里只去掉 run 中的 commit 再跑。写入仍报告 1，关闭之后另开会话就读不到 A，程序会报告预期和实测不同。

## 换成 Spring 后谁管提交

Managed.java 让映射器和事务管理器使用同一个数据源。SqlSessionTemplate 参与 Spring 的事务，TransactionTemplate 在回调外面管理边界。第 1 次写 9 和 C 后标记只回滚，另查为 null。第 2 次不作这个标记，事务正常完成，另查为 C。最后直接查表有 7、8、9 共三行。不要在 Spring 管理的模板上自行提交、回滚或关闭。

## 为什么错用查询可能留下记录

仅在练习包用 `mvn -q -Dmistake=true compile exec:java`。这次固定 MyBatis 3.5.19、普通 JDBC 事务和 H2 2.3.232。错把插入映射交给 selectOne，返回 null，但数据库已执行写入。本例没有其他写入把会话标为已修改。普通 rollback 未要求底层执行回滚，关闭时连接从手动提交恢复成自动提交，挂起的变化被提交。独立查询数到 1 行。

这是刻意错用接口的反例。换驱动、配置、调用次序或事务管理方式都不能据此预测结果。复核时去看 README 的单变量对照。真正的修复从选择 insert 或正确映射方法开始，写入失败要用新的会话验证持久结果。

## 延伸核对

[MyBatis 的查询和写操作](https://mybatis.org/mybatis-3/zh_CN/java-api.html) · [Spring 事务](https://mybatis.org/spring/transactions.html) · [会话模板](https://mybatis.org/spring/using-api.html) · [3.5.19 会话的状态标记](https://github.com/mybatis/mybatis-3/blob/mybatis-3.5.19/src/main/java/org/apache/ibatis/session/defaults/DefaultSqlSession.java) · [JDBC 事务关闭](https://github.com/mybatis/mybatis-3/blob/mybatis-3.5.19/src/main/java/org/apache/ibatis/transaction/jdbc/JdbcTransaction.java) · [切换提交模式](https://docs.oracle.com/en/java/javase/21/docs/api/java.sql/java/sql/Connection.html#setAutoCommit(boolean))
