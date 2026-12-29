# Spring 声明式事务

## 基本原理

事务把一组数据操作作为整体提交或回滚。声明式事务让程序通过注解规定边界。Spring 在常用的代理模式下，先由代理处理事务，再进入目标方法。

## 标注方法

确认项目有合适的事务管理器并启用了事务管理。在容器管理的服务类上，将 `@Transactional` 放在需要一起提交的公共方法上。由其他对象通过注入的服务调用这个方法。类内直接调用通常绕过代理。

## 判断提交和回滚

方法正常结束时，若当前边界负责完成事务且未标记回滚，会尝试提交。默认规则下一般对未捕获的 `RuntimeException` 或 `Error` 回滚。受检异常需要时可以配置 `rollbackFor`。若捕获异常后直接正常返回，代理可能无法据此判断操作失败。

## 延伸核对

[Spring 声明式事务](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html)
