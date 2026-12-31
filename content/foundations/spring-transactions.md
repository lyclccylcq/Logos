# Spring 声明式事务

## 基本原理

事务把一组数据操作作为整体提交或回滚。声明式事务让程序通过注解规定边界。Spring 在常用的代理模式下，先由代理处理事务，再进入目标方法。

## 标注方法

确认项目有合适的事务管理器并启用了事务管理。在容器管理的服务类上，将 `@Transactional` 放在需要一起提交的公共方法上。由其他对象通过注入的服务调用这个方法。类内直接调用通常绕过代理。

## 判断提交和回滚

方法正常结束时，若当前边界负责完成事务且未标记回滚，会尝试提交。默认规则下一般对未捕获的 `RuntimeException` 或 `Error` 回滚。受检异常需要时可以配置 `rollbackFor`。若捕获异常后直接正常返回，代理可能无法据此判断操作失败。

## 读懂默认设置

传播方式默认 REQUIRED，外面已有事务就加入，否则新开。默认隔离是 DEFAULT，交给底层数据库决定，不能直接回答成 MySQL 某个级别。若加入同一笔事务，通常沿用它已有的隔离设置。REQUIRES_NEW 则尝试挂起外层并开启独立事务，还要考虑连接数量和失败后的业务含义。

## 给三次写入逐笔对账

回到 notes-spring 的 App.java。这里没有外层事务，数据库连接正常情况下自动提交。

| 入口 | 现象 | 查询行数 |
| --- | --- | --- |
| 代理调用 add 写入 A，正常返回 | 提交 A | 1 |
| 代理调用 add 写入 B 后抛运行时异常 | 异常离开代理，回滚 B | 1 |
| 外部调用普通 addBySelf，在内部调用 add 写入 C 后报错 | 没有新的代理事务，C 已单独提交 | 2 |

程序专门在调用方捕获实验异常，方便继续查行数。在 NotesService 的 addBySelf 上也加 `@Transactional` 再跑，从外面进入该方法就会建立边界。第 6 步会变为 1，原本预期 2 的检查将失败，这正是条件发生变化的证据。恢复文件后再跑应全部通过。

## 在表里画出外层和内层

假设调用经过代理，使用同一事务管理器，底层支持相应能力。外层有事务 T 时，REQUIRED、SUPPORTS、MANDATORY 都可以加入 T。外层没有事务时，这三种分别为新建、按无事务执行、报错。NEVER 遇到已有事务报错，NOT_SUPPORTED 则要求无事务执行，必要时挂起当前事务。

REQUIRES_NEW 使用独立事务，内层提交不随外层随后回滚自动撤销。NESTED 在允许保存点的已有事务内可只撤销内层部分，但外层整笔回滚仍会一起撤销。外层没有事务时通常按 REQUIRED 开始。还要核对事务管理器是否支持这些场景。

[传播行为](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html) · [传播选项](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/annotation/Propagation.html)

## 延伸核对

[Spring 声明式事务](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html)
