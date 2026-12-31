# 关系表、SQL 与事务

## 基本原理

关系数据库把数据组织成表。每行表示一条记录，每列表示一个有类型的字段。主键唯一标识一行。SQL 是创建表、查询和修改记录的语言。

## 从空目录准备练习库

下载本课的 notes-db，解压后找到 lab.py。在该目录用 `python3 lab.py` 或 Windows 的 `py -3 lab.py` 运行。Python 3.11 的标准库自带 SQLite 接口，实验每次在新的临时目录建库，结束后清理。先找输出的 join 行。每节课会把脚本里相应的 SQL 单独拿出来读。

只想练下面三句，可在终端运行 `python3` 或 `py -3` 进入 Python，逐行执行下段。Python 中的 :memory: 表示只在这次连接里保留的空库。

```python
import sqlite3
db = sqlite3.connect(":memory:", isolation_level=None)
db.execute("CREATE TABLE item (id INTEGER PRIMARY KEY, name VARCHAR(40))")
db.execute("INSERT INTO item (id, name) VALUES (1, 'A')")
print(db.execute("SELECT name FROM item WHERE id = 1").fetchone()[0])
db.close()
```

输出 A。出现 table already exists 时检查是否在同一个连接重复建表。运行 `exit()` 可退出解释器。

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
