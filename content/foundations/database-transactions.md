# 事务、提交与回滚

## 基本原理

事务把一组相关的写入划在同一条边界里。原子性要求这些写入整体生效或整体撤销。隔离性限定并发事务怎样相互观察。持久性关注提交后能否在故障中保留结果。一致性还要靠正确的业务操作、约束和事务共同维护。

## 亲自撤销一次

在练习包 lab.py 的 rollback 函数中，对照下列 SQLite 语句。第一次查询前 item 的 1 号记录仍叫 A。

```sql
BEGIN;
UPDATE item SET name = 'C' WHERE id = 1;
SELECT name FROM item WHERE id = 1;
ROLLBACK;
SELECT name FROM item WHERE id = 1;
```

先看到 C，后看到 A。把实验副本中这一处 ROLLBACK 换成 COMMIT，第二次也会读到 C。后面练习沿用这张表，因此先恢复原程序再继续。

## 哪些东西不在这个边界里

如果先写数据库再发送邮件，回滚数据库不会让收件箱里的邮件消失。可以把待发送记录与业务修改一起提交，再由独立任务读取并按编号防止重复处理。遇到数据库错误时还要检查驱动和框架是否回滚了整笔事务，不能把一条语句失败等同于所有步骤都已撤销。

## 延伸核对

[SQLite · 事务](https://sqlite.org/lang_transaction.html) · [MySQL · 事务控制](https://dev.mysql.com/doc/refman/8.4/en/commit.html)
