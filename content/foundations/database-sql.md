# 关系表、SQL 与事务

## 基本原理

关系数据库把数据组织成表。每行表示一条记录，每列表示一个有类型的字段。主键唯一标识一行。SQL 是创建表、查询和修改记录的语言。

## 建表和查询

在空白练习库里按顺序执行。

```sql
CREATE TABLE item (id INTEGER PRIMARY KEY, name VARCHAR(40));
INSERT INTO item (id, name) VALUES (1, 'A');
SELECT name FROM item WHERE id = 1;
```

查询返回一行 `A`。`SELECT` 指定列，`FROM` 指定表，`WHERE` 限定行。跨表查询时用 `JOIN ... ON ...` 指定匹配条件。`UPDATE` 修改行，`DELETE` 删除行，执行前先用相同条件查询范围。

## 控制事务

事务把多条操作作为一个整体完成。使用 MySQL 的 InnoDB 表时，用 `START TRANSACTION` 开始，`COMMIT` 提交，`ROLLBACK` 撤销尚未提交的更改。隔离级别决定并发事务之间能看见哪些修改。

## 延伸核对

[MySQL 事务控制](https://dev.mysql.com/doc/refman/8.4/en/commit.html)
