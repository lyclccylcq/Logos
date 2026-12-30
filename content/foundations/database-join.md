# 两表连接、分组与没有匹配的行

## 基本原理

连接按条件组合两张表的行。内连接只保留匹配组合，左连接还保留左表里没有匹配的行。一个类别有多条笔记时，连接会产生多行，想回答“每类多少条”还要按类别分组。

## 先展开，再统计

练习包的 tables 函数从空库建立 item 和 note。类别有 (1, A)、(2, B)。两条笔记为 (10, 1, red)、(11, 1, blue)，中间的 1 都指向类别 1。这里用列值建立关联，未声明外键约束。先按连接条件列出 A-red、A-blue 和 B-NULL。

```sql
SELECT i.name, COUNT(n.id)
FROM item AS i
LEFT JOIN note AS n ON i.id = n.item_id
GROUP BY i.id, i.name
ORDER BY i.id;
```

`i`、`n` 是两张表的简写。COUNT(n.id) 只数非空编号，结果 A 为 2，B 为 0。把 SQL 里的 LEFT 换成 INNER，结果只剩 A 为 2。运行 lab.py 的前两行可以核对。

## 让查询和修改使用相同条件

要把有笔记的类别标为“已整理”，先用 `SELECT id FROM item WHERE id IN (SELECT item_id FROM note);` 确认只有 1。然后在练习库单独开事务，用相同条件 UPDATE，检查变动后撤销。

MySQL 8.4 也支持 `UPDATE item i JOIN note n ON i.id=n.item_id SET i.name='已整理';`。同一个目标行即使匹配多次也只更新一次。多个匹配值不同且要取其中一个时，先按业务规则确定唯一来源。这个写法不要直接粘到 SQLite 中。

## 在练习库撤销一次多表更新

在 notes-db 的 innodb.sql 中看前半段。两条 lab_note 都连向 1 号类别。先猜 changed_rows 是 1 还是 2。MySQL 8.4 的一次实测返回 1，查询得到 changed 和 B，回滚后又得到 A 和 B。连接时数匹配组合，更新时数实际改动的目标行。

把条件改到只匹配笔记 10 再在新连接重做。这里目标仍是 1 号，结果不变。换成不存在的笔记编号后，目标集合为空，changed_rows 变为 0。

## 延伸核对

[SQLite · 查询顺序](https://sqlite.org/lang_select.html) · [MySQL 8.4 · UPDATE](https://dev.mysql.com/doc/refman/8.4/en/update.html)
