# 执行计划与慢查询定位

## 基本原理

执行计划描述数据库按什么顺序访问表、选择哪个索引和如何筛选记录。慢查询是耗时超过指定阈值的查询。延迟既可能来自扫描大量记录，也可能来自等待锁或其他资源。

## 查看计划

第一次可以跳到“让两份计划回答同一个问题”，只找两项信息，看两次返回的编号是否相同，再找哪一份遍历了整表。手头没有 MySQL 也能做。下一遍先读模拟计划再看真实输出，最后才做跨数据库比较。

在 MySQL 中给查询加上 `EXPLAIN`，例如 `EXPLAIN SELECT id FROM item WHERE name = 'A';`。传统表格输出中的 `key` 是选择的索引，`rows` 是预计检查的行数，`Extra` 提供额外步骤。估计值需要结合实际运行数据核对。

## 定位耗时

先对比筛选条件、索引列顺序和实际检查的行数。扫描量小时再检查锁等待、磁盘和网络。分库分表把记录分散到不同位置，需要核对访问了几个分片。读副本时还要考虑复制延迟。每次只调整一个条件，比较相同输入下的耗时与结果。

## 让两份计划回答同一个问题

运行 notes-db 中的 lab.py，最后两行来自同一张一万行的表。查询条件和参数都不变。只在中间建 `idx_name_id` 并收集统计信息。本机 SQLite 输出如下，括号中的 9000 是记录编号。

```text
before SCAN item [(9000,)]
after SEARCH item USING COVERING INDEX idx_name_id (name=?) [(9000,)]
```

第一次扫描表。第二次按名字定位，所需列都在索引中。两次必须返回同一结果，计划文字则可能随版本改变。用 `EXPLAIN QUERY PLAN` 看 SQLite，MySQL 传统 EXPLAIN 输出另看下表。

## 读懂一组 MySQL 模拟输出

| 条件相同 | type | key | key_len | rows | Extra |
| --- | --- | --- | --- | --- | --- |
| 无合适索引 | ALL | NULL | NULL | 50000 | Using where |
| 按非空 INT 列定位 | ref | idx_owner | 4 | 5 | Using index |

两次业务结果都可能只有一条。ALL 表示全表扫描，ref 在这里按非唯一索引等值定位，rows 是估计的检查行数。key_len 是选择的索引键使用长度，单位为字节，还要考虑空值标记、字符集和长度前缀。联合键用到前几列，要结合列定义、条件和 JSON 格式的 used_key_parts 核对，不能只数有几个字段。

优先检查第一条的过滤条件和可用索引，再测同一批数据的耗时。小表或需要大多数行时扫描也可能合理，计划变化本身不能证明提速。

[SQLite 查询计划](https://sqlite.org/eqp.html) · [MySQL 8.4 执行计划字段](https://dev.mysql.com/doc/refman/8.4/en/explain-output.html)

## 用相同目的比较 PostgreSQL

MySQL 的 InnoDB 以聚簇索引组织行，二级索引通常还保留主键。PostgreSQL 常规表的行放在堆表，索引按位置指向行版本，常见默认索引是 B-tree。PostgreSQL 还可按使用场景选择哈希、GIN、GiST 或 BRIN 等索引。不能把一个数据库说成只实现了一种树。

选做。仅在专用 PostgreSQL 16 练习库，用 psql 打开后在命令行执行 `\i compare.sql`，工作目录为 notes-db 解压目录。脚本使用临时表，最后回滚。条件相同，五万行中 owner_id 为 7 的共有 50 行，最小编号 7，最大 49007。

一次实测中，加索引前为 Seq Scan，加索引后出现 Bitmap Index Scan 和 Bitmap Heap Scan。即使所有所需列都在索引里，优化器未必选择只读索引的计划，PostgreSQL 还要考虑行版本的可见性。用实际输出核对，勿把一次计划或耗时当成固定承诺。带 ANALYZE 的 EXPLAIN 会执行语句，这里只分析练习查询。

[PostgreSQL 16 索引](https://www.postgresql.org/docs/16/indexes-types.html) · [可见性与仅索引扫描](https://www.postgresql.org/docs/16/indexes-index-only-scans.html) · [执行计划](https://www.postgresql.org/docs/16/using-explain.html)

## 真正走一次 InnoDB 的二级索引

选做。按 notes-db 的 README，在新的 MySQL 8.4 练习会话运行 `SOURCE innodb.sql`。脚本把 id 设为非空 INT 主键，owner_id 也是非空 INT。对照一次 MySQL 8.4.13 的实测，先核对 COUNT(*) 的结果 50，再追踪是否改变了取数方式。

| 查什么 | 观察到的访问方式 | 实际计划里的线索 |
| --- | --- | --- |
| 仅有主键，按 owner_id 取 id | 全表扫描 | ALL，rows 估计为 47534 |
| 建 owner_lookup 后重查 | 用二级索引找等值 | ref，key_len 为 4，Using index |
| 再限制 id 大于 45000 | 同一索引内按范围访问 | JSON 的 used_key_parts 为 owner_id、id，key_length 为 8 |
| 只按 owner_id 查正文 | 仍按 owner_lookup 找行 | 本次 Extra 不再显示 Using index |

为什么建索引只写了一列，第三次却能用两列？这里 InnoDB 的二级索引条目还包含主键值，优化器能利用这个扩展。第三次只剩 45007、46007、47007、48007、49007。第四次要取的 body 不在索引里，还要按主键找正文。估计行数、具体计划都可能因统计和环境不同而变化。重新创建一份相同的练习库再跑，第一行估计从 47534 变为 54481，真正插入的仍是五万行。

[InnoDB 二级索引中的主键列](https://dev.mysql.com/doc/refman/8.4/en/index-extensions.html)

## 索引条件下推仍可能要读正文

继续看 notes-db 的 innodb.sql 末尾。lab_owner_body 包含 owner_id 和 body，还保留主键 id。查找用户 7 且正文以 aft 结尾的行。比较 SELECT id 和 SELECT score，两次筛选条件相同。score 是后来加的列，不在这个索引里。

在 MySQL 8.4.13 的一次记录里，第一条显示 Using where 和 Using index。先按用户找到一组候选，在索引里就能检查后缀并得到编号。换成 score 后，优化器选了另一个较窄的索引。为看清差别，实验专门用 FORCE INDEX 指定复合索引，出现 Using index condition。这次可以先用索引里的 body 检查后缀，但匹配后还要从记录取 score。

结果有 50 行，score 全为 1，总和 50。把后缀改成 aftx，核对确实没有匹配行。指定索引只为了控制实验条件，不说明这条计划在真实数据上更快。Using filesort 指排序需要额外步骤，也不能据此断定一定写了磁盘。

[索引条件下推](https://dev.mysql.com/doc/refman/8.4/en/index-condition-pushdown-optimization.html) · [排序](https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html)

## 延伸核对

[MySQL EXPLAIN](https://dev.mysql.com/doc/refman/8.4/en/explain.html)
