# 关系表与查询 · 情景问答

## 1. 按标题修改一条笔记，为什么可能同时改了两条？

标题能描述内容，却未必能唯一确定记录。一个条件匹配多少行，取决于当前数据和约束。想只修改一条，先找能唯一标识它的值。

### 只在练习内存库试

用 SQL 练习的 item 表，放入主键 1 和 2，name 都是 A。先执行 `SELECT id FROM item WHERE name = 'A'`，会拿到两个编号。再执行 `SELECT id FROM item WHERE id = 2`，只得到 2。把相同条件交给 UPDATE，前者会选到两行，后者至多一行。

### 追问

若表里没有 2，主键查询也会得到零行。约束保证不会有两条相同主键，不能保证目标一定存在。真实并发环境下预查之后数据还可能变化，更新本身也要带准条件并核对结果。

[SQLite查询](https://www.sqlite.org/lang_select.html) · [SQLite更新](https://www.sqlite.org/lang_update.html)
