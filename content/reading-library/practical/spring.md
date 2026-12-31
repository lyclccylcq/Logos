# MyBatis 持久化 · 情景问答

## 1. MyBatis 插入返回 1，当次也查到了，为什么下一次请求看不见？

先分三个观察点。写方法的返回值说明本次语句的影响，当前事务可以看到自己的修改，其他请求能否读到则取决于事务结果和读取环境。

### 用同一个编号对照两次

在 notes-mapper 练习中先查 7，得到空结果。关闭自动提交，插入 A，影响一行，同一会话查到 A。回滚后另开会话，结果为空。按同样步骤再做一次，只把最后一步换成提交，新的会话这次查到 A。两次的写入返回值一样。

### 追问

换成 Spring 管理时，要查外层事务是否正常结束、管理器与会话使用的数据源是否一致。不要在受管理的模板上自己补一次提交。若读写分开，还要把本例限定为同一数据库。

[MyBatis 的查询和写操作](https://mybatis.org/mybatis-3/zh_CN/java-api.html) · [Spring 事务](https://mybatis.org/spring/transactions.html) · [会话模板](https://mybatis.org/spring/using-api.html)
