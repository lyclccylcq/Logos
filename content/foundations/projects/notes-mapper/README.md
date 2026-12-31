# 两个会话看同一条笔记

1. 安装 JDK 21 和 Maven 3.8.5 或更新的兼容版本。用 `java -version` 和 `mvn -v` 检查两者。Maven 的 Java 版本也应为 21。解压后进入看得到 pom.xml 的目录。
2. 执行 `mvn -q compile exec:java`。首次需联网从 Maven Central 获取依赖。全程使用程序内的新 H2 内存库，不需要安装数据库或设置账号。若找不到项目，先检查所在目录。若编译器不支持目标版本，查 mvn -v 中的 Java 路径。
3. 从 Lab.java 看表结构，Notes.java 看 SQL 和参数，Plain.java 看手动会话，Managed.java 看交由 Spring 管理的事务。练习使用 MyBatis 3.5.19、MyBatis-Spring 3.0.5、Spring 6.2.15、H2 2.3.232。以下是正常路径应得到的结果。

```text
missing = null
pending affected = 1
inside transaction = A
after rollback = null
committed affected = 1
after commit = A
two rows -> TooManyResultsException
spring affected = 1
spring rollback = null
spring commit = C
final count = 3
```

查询返回单条正文时，零条与多条需分开。onlyBody 故意在两条记录时尝试读单个对象，异常已在示例内核对。没有值和查询失败属于不同结果。最后保留 7、8、9 三条笔记。

## 改一个条件

在展开的练习副本中，只把 Plain.run 中的 session.commit() 那一行注释掉，重新运行。插入仍报告 1，随后另一个会话查到 null，程序会因断言失败而退出。恢复后只注释 Managed.practice 第一次调用中的 status.setRollbackOnly()，观察为什么查询 9 得到 C 导致断言失败。最后恢复，再次运行核对 11 行输出。

## 选做的错用对照

只在本练习的内存库执行 `mvn -q -Dmistake=true compile exec:java`。这次只运行 Plain.mismatch。先用 insert 调插入映射，回滚后新会话读到 null。再故意用 selectOne 调同一个插入映射。固定环境下，返回 null，但 SQL 已经写入。随后普通 rollback 和关闭之后，新会话仍能读到 A，独立 JDBC 查询的行数为 1。

只把 mismatch 最后一次 session.rollback() 换成 session.rollback(true)，在此独立 JDBC 实验中能观察到真正回滚后新会话读回 null，原本预期 A 的断言失败。恢复后重跑。错用查询接口的表现不构成可依赖的 API 约定。实际开发应从源头选对接口，并使用匹配的事务管理方式。不要把这个反例用于真实数据，也不要在 Spring 管理的 SqlSessionTemplate 上自行提交或回滚。
