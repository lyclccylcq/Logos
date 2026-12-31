# 存储引擎、聚簇索引与回表

## 基本原理

存储引擎负责表在磁盘和内存里的实际读写。MySQL 8.4 的 InnoDB 支持事务、崩溃恢复与行级锁。旧资料常对比 MyISAM，它缺少事务支持，主要使用表级锁。按是否需要回滚和并发更新来选，不能简单背“谁查询快”。

## 沿姓名找到正文

在 InnoDB 表 `note(id, name, body)` 中用 id 作主键、name 建二级索引。假设按 name 找到 (A, 8)。只需要 name 和 id 时，索引已经能提供所需列。还要 body 时，通常要拿 8 去聚簇索引找整行，这一步叫回表。

B+ 树的上层用于选方向，完整记录或定位信息集中在叶子层，叶子按顺序相连，沿着它们做范围扫描。一般的 B 树也可在内部节点存放记录。同样大小的页中，内部节点少放大记录通常能容纳更多分支。

## 元数据和业务数据放在哪里

InnoDB 优先用主键建立聚簇索引。没有主键时找第一个所有键列都非空的合适唯一索引，再没有就用隐藏行 ID。MySQL 8.4 数据字典表在 mysql.ibd。用户表可采用独立或共享表空间，因此不能仅凭是否有同名 .ibd 文件判断表是否存在。

有符号 INT 通常占 4 字节。旧式 INT(4) 的 4 是显示宽度，不改变范围。整数显示宽度与 ZEROFILL 已弃用。新格式 DATETIME 基础 5 字节，小数秒精度每两位再增加 1 字节，奇数位向上取整，最多再加 3 字节。

## 一棵树为什么会有很多分支

磁盘通常按页读写。一次读入一页，若这页能存下许多有序的分隔键和指向子页的位置，一次比较后可以排除许多候选。多路平衡树让叶子保持在相同深度，树高通常比同规模的普通二叉搜索树低。

比较教科书里的 B 树与 B+ 树。前者内部节点也可以保留记录或其位置，查找有机会在中间结束。后者内部节点主要用键来指路，数据条目集中在叶子，叶子往往顺序相连，有利于范围扫描。不同文档用 B-tree 泛称一族实现，先看实际节点与页的组织。

在纸上画根节点的两个分隔值 4、8 和三片叶子 [1,2,3]、[4,5,6]、[8,9]。本题约定等于分隔值就向右。查 5 至 8 时先去中间一片取 5、6，沿右边叶子取 8 后停。叶子有没有整行，要再看具体数据库与索引类型。

[多路搜索树](https://opendsa-server.cs.vt.edu/ODSA/Books/DSAF23notes/html/BTree.html) · [InnoDB 索引物理组织](https://dev.mysql.com/doc/refman/8.4/en/innodb-physical-structure.html)

## 两种引擎如何保存表

MyISAM 用 .MYD 存数据、.MYI 存索引。不要把历史表定义格式照搬到 8.4 的事务数据字典。InnoDB 的表空间承载数据和索引页，撤销信息可帮助回滚并构造旧版本。重做记录用于崩溃恢复，关注实际的日志刷新和持久化配置。恢复机制与独立备份是两回事。

[MyISAM](https://dev.mysql.com/doc/refman/8.4/en/myisam-storage-engine.html) · [旧版本与撤销](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html) · [重做日志](https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html)

## 两个括号都装得下六位数吗

先猜在 MySQL 8.4 里，旧式 INT(1) 与 INT(10) 能否都存入 123456。notes-db 的 innodb.sql 后半段创建临时表，显示警告后向两列插入同一个值。在 8.4.13 实测，两列都读回 123456，建表时各有一条整数显示宽度弃用警告。决定整数可用范围的是实际类型和是否无符号。新表直接写 INT，业务只允许一位数时另设约束。

[整数类型](https://dev.mysql.com/doc/refman/8.4/en/integer-types.html) · [数值属性](https://dev.mysql.com/doc/refman/8.4/en/numeric-type-attributes.html)

## 延伸核对

[MySQL 8.4 · 聚簇与二级索引](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html) · [数据类型所需空间](https://dev.mysql.com/doc/refman/8.4/en/storage-requirements.html) · [数据字典](https://dev.mysql.com/doc/refman/8.4/en/data-dictionary-transactional-storage.html)
