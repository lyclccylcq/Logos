# 关系表、SQL 与事务

## 基本原理

关系数据库把数据组织成表。每行表示一条记录，每列表示一个有类型的字段。主键唯一标识一行。SQL 是创建表、查询和修改记录的语言。

## 先约定表结构和初始数据

这一组例子从空表开始。SQLite 用于说明行、列和查询结果，后面的 MySQL 例子会另行说明引擎与隔离条件。

以下片段展示怎样得到初始表。:memory: 表示这里使用内存数据库，连接关闭后不保留。阅读时关注 CREATE TABLE 里有哪些列和约束。

```python
import sqlite3
db = sqlite3.connect(":memory:", isolation_level=None)
db.execute("CREATE TABLE item (id INTEGER PRIMARY KEY, name VARCHAR(40))")
db.execute("INSERT INTO item (id, name) VALUES (1, 'A')")
print(db.execute("SELECT name FROM item WHERE id = 1").fetchone()[0])
db.close()
```

输出 A。若同一连接重复建表，可能出现 table already exists。

## 建表和查询

下面三句作用于同一个初始状态，按先后顺序理解。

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
