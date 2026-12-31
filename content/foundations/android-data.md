# 本地存储与离线同步

## 基本原理

离线优先的应用可以让界面始终观察本地数据源。修改先写入本地，联网时再同步到服务端。SQLite 保存结构化数据，Room 提供实体、查询和事务等接口。少量偏好设置可以用 DataStore 保存。

## 创建表并写入

下面用 SQLite 把记录 7 标为收藏。修改基于版本 4，同时保存一条待发送的操作。

```sql
CREATE TABLE note(id INTEGER PRIMARY KEY, starred INTEGER, version INTEGER);
CREATE TABLE pending(op TEXT PRIMARY KEY, note_id INTEGER, desired INTEGER, base INTEGER);
INSERT INTO note VALUES(7, 0, 4);
BEGIN;
UPDATE note SET starred = 1 WHERE id = 7;
INSERT INTO pending VALUES('edit-42', 7, 1, 4);
COMMIT;
SELECT n.id, n.starred, p.op, p.base
FROM note AS n JOIN pending AS p ON n.id = p.note_id;
```

查询返回 `7 | 1 | edit-42 | 4`。两条写入要一起提交。中途失败时调用方应回滚事务。用 Room 的 `withTransaction` 时让异常传出事务块，避免提交部分修改。

## 读取和同步

界面通过 DAO 查询本地表，观察数据变化。恢复联网后读取待同步记录，发送操作号、目标状态和基础版本。超时重试沿用原操作号，服务端按号去重。发送“设为已收藏”能避免重复切换。

服务器确认后只清理对应的待同步操作。若本地已经产生更新的修改，旧确认不能覆盖新状态。检测到版本冲突时按约定合并，或保留冲突供用户处理。

## 从本机一行到表升级

先看 notes-android 的 LocalNote.kt。第一次打开数据库时建表。在空表保存 A 两次后行数仍是 1。程序在事务里更新主键 7，找不到才插入。第二次保存时正文不变，本地写入计数 revision 却从 1 增到 2。单看行数证明不了只执行过一次。REPLACE 可能先删除冲突行，不能把这种行为与普通原地 UPDATE 混用。上面的双表同步是独立练习。

在独立测试库为版本 1 的 draft 表增加一列，语句为 `ALTER TABLE draft ADD COLUMN revision INTEGER NOT NULL DEFAULT 0`。工程中 onUpgrade 执行这条语句，onCreate 则一步建好版本 2 的表。表结构版本、本地写入计数、同步时服务器给出的记录版本是三个不同的数。先插入旧数据，再运行迁移，核对正文没变、写入计数为 0，并用新建库与升级库对照结构。不可用清库方式掩盖数据丢失。

## 分页也会撞上离线编辑

小配置适合 DataStore，结构化正文放数据库，大封面一般放文件或受控缓存，表中保存位置和必要元数据。网络刷新一页笔记时，按记录 ID 和版本合并。保留本地有待发操作的修改，明确冲突展示，不能直接把该页全部删除再插入。

假定设备甲乙都从版本 4 修改。甲先提交到 5，乙再带 4 提交，服务应按约定检测冲突。可以保留两边内容请用户选择。分页键、查询条件、用户身份也要隔离。任务重启只重试仍有效的操作。

[Room 迁移验证](https://developer.android.com/training/data-storage/room/migrating-db-versions) · [SQLite 冲突策略](https://www.sqlite.org/lang_conflict.html)

## 从空库到带旧数据的库

SQLiteOpenHelper 第一次打开不存在的库时执行建库逻辑，版本变高时需要按旧版到新版的路径升级。预置几条演示数据可以在第一次建表后插入，不能每次打开都重复覆盖。Room 也可以从资产文件或指定文件预置，预置库的结构要与声明相符。

在数据库实验副本里，先建 `draft(id INTEGER PRIMARY KEY, body TEXT NOT NULL)`，插入 `(7, 'A')`。执行前面的增加列语句，查询 `SELECT id, body, revision FROM draft` 应得 7、A、0。对 Room 还要让实体的默认值和实际数据库定义一致，写迁移测试验证不同起始版本。已有用户数据时不能把重新预置当成常规升级。

[Room 预置数据](https://developer.android.com/training/data-storage/room/prepopulate)

## 用六次实验查分页

把游标当成“接着从哪里取”的便条。账号、筛选条件、排序共同确定一份列表。相同账号在“全部”和“已收藏”里可看到同一条 7，各有自己的顺序和游标。账号乙的 7 是另一个对象。实验把这三份列表放在内存中，函数只按传入的顺序处理事件。

在 notes-android 根目录运行 `gradle :app:testDebugUnitTest --tests "*PagesTest"`。先读 PagesTest，再按下面的顺序找 Pages.kt 的 begin 和 accept。把每步的成员、游标、当前请求编号分三列写下。

| 到达的事件 | 应保留的事实 |
| --- | --- |
| “全部”起初为 7，游标 p2，发出追加请求 2 | 还没收到下一页，成员仍是 7 |
| 发出刷新 3，成功返回 9，下一页为 next | 此例把成功的刷新定义为替换首屏，成员变成 9 |
| 追加 2 这时才返回 8 和 p3 | 当前请求已不匹配，成员仍为 9，游标仍为 next |
| 改成另一轮实验，追加失败 | 原页和游标不动，用新编号重试并按 ID 去重 |
| 本机改了版本 4 的 7，服务端返回版本 5 | 仍显示本地文字，同时保留远端内容并标明冲突 |

对比另两种空结果。权威空首屏只清这个查询的成员，别的筛选和待发编辑不受影响。空末页只结束追加，已有成员保留。若接口约定空增量表示没有变化，也不能清空首屏。

练习用不可变状态一次性返回记录和游标，未连接实际分页组件。使用 Paging 时可让 RemoteMediator 拉远端页，把记录、列表成员和远端键一起提交给本地数据库，让 PagingSource 从本地重新读取。真实并发写入还需在事务里校验请求代次。待同步的新增和删除另用操作表表达。

[网络和数据库分页](https://developer.android.com/topic/libraries/architecture/paging/v3-network-db) · [SQLiteOpenHelper](https://developer.android.com/reference/android/database/sqlite/SQLiteOpenHelper)

## 先决定哪一份丢了也能恢复

笔记 7 有三个东西。排序开关是很小的一份配置，可以由 DataStore 管。正文和标签要按账号查询、关联和做事务更新，放在结构化数据库。封面原图可能很大，适合按权限放到文件里，数据库只存位置、编号与版本。允许清掉再下载的缩略图才放可淘汰的缓存。

假设封面要从 A 换成 B。先另写一份完整的 B，校验可读，再在本地事务里把记录切到 B。确认没有其他引用后才清理旧文件。普通文件写入不会随数据库操作自动回滚。写 B 中断时记录仍应能找到 A。若 B 已完成而改表失败，要能识别并清理多余文件。再考虑并发改动，切换时也要核对记录版本。

把“封面原图是用户唯一一份”和“随时可从服务端重建”这两个条件对调，重新决定备份、清理和丢失提示。只看文件大小选存放位置，会漏掉最重要的区别。

[DataStore 的适用范围](https://developer.android.com/topic/libraries/architecture/datastore) · [应用专用文件与缓存](https://developer.android.com/training/data-storage/app-specific)

## 延伸核对

- [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first)
- [Room 存储](https://developer.android.com/training/data-storage/room)
- [DataStore](https://developer.android.com/topic/libraries/architecture/datastore)
- [管理持久工作](https://developer.android.com/develop/background-work/background-tasks/persistent/how-to/manage-work)
