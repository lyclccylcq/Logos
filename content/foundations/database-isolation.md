# 两条连接看到的值为什么不同

## 基本原理

两个连接可以在不同时间开始事务。读取时，数据库按隔离规则决定它能看到哪些已经提交的版本。快照给出某次读取或一组读取可见的状态。读到旧值和读到未提交的值是两种不同现象。

## 一台机器模拟两个人

在 lab.py 的 snapshots 函数中，a 和 b 是同一临时文件的两条连接。练习明确使用 SQLite 的 WAL 日志模式，允许这里的读者与写者并存。让 A 先读一次取得快照，再交给 B 写。

| 顺序 | 连接 A | 连接 B |
| --- | --- | --- |
| 1 | BEGIN，读取 A | |
| 2 | | BEGIN，改成 C，自己读取 C |
| 3 | 仍读到 A | COMMIT |
| 4 | 原事务里仍为 A | |
| 5 | COMMIT，下一次读到 C | |

如果系统提示文件被锁，先确认这是独立临时库，WAL 已开启且没有其他写者。这个现象不能直接推广到所有数据库。

## 再看 MySQL 8.4 的四个名字

以 InnoDB 普通一致性读为主。READ UNCOMMITTED 可能读到未提交值。READ COMMITTED 的每次一致性读取得新快照，同一行可能前后两次读值不同。默认的 REPEATABLE READ 通常复用事务内首次一致性读建立的快照。SERIALIZABLE 增强隔离，可能需要更多等待。

“同一行数值变了”与“范围里多出匹配行”分开记录。后者叫幻读。锁定读与普通快照读的规则不同，InnoDB 的范围锁定还涉及索引和间隙，不能仅凭级别名字预测所有交错结果。

## 延伸核对

[SQLite · WAL 模式下的快照](https://sqlite.org/isolation.html) · [MySQL 8.4 · 隔离级别](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)
