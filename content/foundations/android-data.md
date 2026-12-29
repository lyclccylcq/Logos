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

## 延伸核对

- [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first)
- [Room 存储](https://developer.android.com/training/data-storage/room)
- [DataStore](https://developer.android.com/topic/libraries/architecture/datastore)
- [管理持久工作](https://developer.android.com/develop/background-work/background-tasks/persistent/how-to/manage-work)
