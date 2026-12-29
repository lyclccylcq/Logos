# 索引与组合查询

## 基本原理

索引是数据库为快速定位记录而维护的数据结构。常见的 B+ 树索引按键排序，上层节点指引查找方向，叶子节点存放记录或定位记录所需的信息。索引需要额外空间，写入时也要维护。

## 创建和使用索引

在有 `name` 和 `id` 两列的 `item` 表中，`CREATE INDEX idx_name_id ON item(name, id);` 建立复合索引。查询仍写普通的 `SELECT`，由优化器决定是否使用索引。

## 判断列顺序

索引先按 `name` 排列，名字相同时再按 `id` 排列。`WHERE name = 'A'` 可以利用最左前缀，叠加 `AND id > 10` 可以继续缩小范围。只按 `id` 查时通常不能用这个索引直接定位一段连续范围。用执行计划确认实际选择。

## 延伸核对

[MySQL 多列索引](https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html)
