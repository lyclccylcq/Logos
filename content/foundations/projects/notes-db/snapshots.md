# 用两个 MySQL 8.4 会话定位快照时点

仅在自己新建的空白练习库，打开两个独立 mysql 客户端，都选中同一个库。两边先执行 `SELECT DATABASE(), CONNECTION_ID(), @@autocommit;`。数据库名应一致，连接编号应不同，自动提交应为 1。以下示例需要两边看到同一张表，因此建的是普通表。若建表报已存在，停下换空白练习库。结束后表会留在练习库中。

在窗口 A 执行一次

```sql
CREATE TABLE snap_demo (id INT PRIMARY KEY, value_seen INT NOT NULL) ENGINE=InnoDB;
INSERT INTO snap_demo VALUES(7,10);
```

## 第一轮

逐行操作。等上一行执行完再换到下一行。在第 4 步以前，A 不要额外查询这张表。

| 步 | 窗口 | 输入 |
| --- | --- | --- |
| 1 | A | `SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ;` |
| 2 | A | `START TRANSACTION;` |
| 3 | B | `UPDATE snap_demo SET value_seen=20 WHERE id=7;` |
| 4 | A | `SELECT value_seen FROM snap_demo WHERE id=7;` |
| 5 | B | `UPDATE snap_demo SET value_seen=30 WHERE id=7;` |
| 6 | A | `SELECT value_seen FROM snap_demo WHERE id=7;` |
| 7 | A | `COMMIT;` |
| 8 | A | `SELECT value_seen FROM snap_demo WHERE id=7;` |

第 4、6、8 步分别应得到 20、20、30。B 在第 3、5 步都已自动提交。A 首次普通一致性读在第 4 步，随后复用快照，事务结束才读到 30。找不到新值时先核对库名、连接号、操作顺序和 B 是否真的提交了。

## 第二轮

第 8 步结束后在 A 执行 `UPDATE snap_demo SET value_seen=10 WHERE id=7;`，再重复第一轮的八步。只把第 2 步改为 `START TRANSACTION WITH CONSISTENT SNAPSHOT;`。这次应依次读到 10、10、30。快照在 B 第一次修改之前就建立了。

## 第三轮

再次在 A 将数值重置为 10，仍从第一轮的表格出发。只把第 1 步改为 `SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;`。第 2 步仍为普通的 `START TRANSACTION;`。应读到 20、30、30。每次普通一致性读重新建立快照。

核对后关闭这两个练习连接。此处不使用锁定读，也没有 A 在事务内修改同一行的情况，换了这两项不能照搬结果。

[MySQL 8.4 一致性读](https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html) · [事务起点](https://dev.mysql.com/doc/refman/8.4/en/commit.html)

## 选做第四轮，等待和死锁怎样区分

这一轮可单独做。仍用同一个**空白练习库**的两个窗口，不在业务库运行。先确保两边没有未结束的事务或未保存工作。无须更改服务器设置。在两边都查一下

```sql
SELECT DATABASE(), CONNECTION_ID(), @@autocommit, @@innodb_deadlock_detect, @@innodb_rollback_on_timeout;
```

确认数据库相同，连接编号不同，后三项依次是 1、1、0。检测或回滚配置不同就先按纸面推演。在 A 仅做一次以下准备。若同名表已经存在，换一个空白练习库。

```sql
CREATE TABLE lock_demo (id INT PRIMARY KEY, v INT NOT NULL) ENGINE=InnoDB;
INSERT INTO lock_demo VALUES (1,0),(2,0);
```

**先制造一个环。** 按行切换窗口。第 5 步没有立即返回时，**不用等它**，马上到 B 做第 6 步。操作慢时可先把两行备好，避免等到超时。

| 步 | 窗口 | 输入 |
| --- | --- | --- |
| 1 | A | `START TRANSACTION;` |
| 2 | B | `START TRANSACTION;` |
| 3 | A | `UPDATE lock_demo SET v=v+1 WHERE id=1;` |
| 4 | B | `UPDATE lock_demo SET v=v+10 WHERE id=2;` |
| 5 | A | `UPDATE lock_demo SET v=v+1 WHERE id=2;` |
| 6 | B | `UPDATE lock_demo SET v=v+10 WHERE id=1;` |

先画两根箭头。A 拿着第 1 行，等 B 放开第 2 行。B 拿着第 2 行，也等 A 放开第 1 行。开启死锁检测时的一次实测，一个窗口得到 1213，另一个更新完成。不要预先指定谁报错。收到 1213 的整个事务已回滚，另一个仍有自己的未提交修改。只在未报错的窗口执行 `SELECT id,v FROM lock_demo ORDER BY id;`，两行应同为 1 或同为 10。两边分别执行 `ROLLBACK;`，再次查，两行都应为 0。

若先收到 1205，先在两个窗口分别回滚，确认两行都为 0。可能第 6 步发出太晚，第一条等待已经超时。不要把这轮记作复现了死锁。

**只改取锁顺序。** 两边都先改 1 号，再改 2 号。这次第 4 步会等，马上切回 A 执行第 5、6 步。

| 步 | 窗口 | 输入 |
| --- | --- | --- |
| 1 | A | `START TRANSACTION;` |
| 2 | B | `START TRANSACTION;` |
| 3 | A | `UPDATE lock_demo SET v=v+1 WHERE id=1;` |
| 4 | B | `UPDATE lock_demo SET v=v+10 WHERE id=1;` |
| 5 | A | `UPDATE lock_demo SET v=v+1 WHERE id=2;` |
| 6 | A | `COMMIT;` |
| 7 | B | `UPDATE lock_demo SET v=v+10 WHERE id=2;` |
| 8 | B | `COMMIT;` |

待第 4 步返回后再做第 7 步。两边各查一次 `SELECT id,v FROM lock_demo ORDER BY id;`，两行都为 11。B 仍然等过，但 A 不再等 B。统一顺序只消除了这组操作里的环。

**再区分一次超时。** 继续沿用两行都是 11 的状态。B 临时调整本次会话的等待时间，练习结束恢复原值。

| 步 | 窗口 | 输入 |
| --- | --- | --- |
| 1 | B | `SET @old_wait = @@SESSION.innodb_lock_wait_timeout;` |
| 2 | B | `SET SESSION innodb_lock_wait_timeout = 1;` |
| 3 | A | `START TRANSACTION;` |
| 4 | A | `UPDATE lock_demo SET v=v+1 WHERE id=1;` |
| 5 | B | `START TRANSACTION;` |
| 6 | B | `UPDATE lock_demo SET v=v+10 WHERE id=2;` |
| 7 | B | `UPDATE lock_demo SET v=v+10 WHERE id=1;` |
| 8 | B | `SELECT id,v FROM lock_demo ORDER BY id;` |
| 9 | B | `ROLLBACK;` |
| 10 | A | `ROLLBACK;` |
| 11 | B | `SET SESSION innodb_lock_wait_timeout = @old_wait;` |

这次等第 7 步返回 1205，再做第 8 步。上述配置下，超时默认只撤销等锁的那条语句，B 仍能看到自己第 6 步写入的 21。第 8 步两行分别为 11、21。两边回滚后再次查询，都是 11。练习中断时也要结束两边的事务并还原会话设置，或关闭这两个专用练习连接。表只留在练习库。

参考 [MySQL 8.4 的锁](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html)、[死锁处理](https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks-handling.html)和[错误回滚范围](https://dev.mysql.com/doc/refman/8.4/en/innodb-error-handling.html)。
