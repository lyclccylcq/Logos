# 没有网络时点了收藏，接下来会怎样？

你在地铁上把第 7 条笔记加入收藏。手机暂时没有网络。页面可以立即变成已收藏，服务器却还不知道这件事。这时必须先说清两种承诺。用户的意图是否已经安全保存在本机？其他设备是否已经能看见更新？

## 以本地数据作为界面的读取入口

网络调用的结果会受连接和服务影响。若列表直接显示最后一次网络响应，离线重新打开时可能什么都看不到。离线优先的一种做法是让页面始终观察本地的笔记表。网络请求成功后更新本地表，观察者收到改变后再刷新界面。

SQLite 能持久保存表与记录，Room 在它之上提供实体、数据访问接口和查询检查。它适合需要查询、排序、关联或多条记录一起修改的数据。仅仅保存“默认按时间排序”这样的少量设置，则可以考虑 DataStore。

## 一次点击要留下两条证据

假设创建笔记时已经在本地写入第 7 行。点击后需要更新本地收藏状态，还要留下一条待发操作。下面用可执行的 SQLite 演示核心约束，表结构经过简化，省略账号列和外键。初始版本为 4。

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

成功提交后查询得到 `7 | 1 | edit-42 | 4`。若第二条写入失败，调用方必须回滚整笔事务。仅仅执行 BEGIN 不会把每种错误都自动变成整笔回滚。Room 的事务块也要让失败传播，不能吞掉异常后把部分修改提交。

## 恢复网络之后

后台任务取出 edit-42，发送“把第 7 条设为已收藏”并携带操作编号。若服务端只提供“反转当前状态”，重试两次可能又变回未收藏。提交目标状态比提交反转动作容易推理。服务端还可以按账号与操作编号去重，让响应丢失后的再次发送得到同一个处理结果。

如果另一台设备也修改了第 7 条，当前服务端版本可能已经大于 4。此时要执行约定好的冲突策略，例如返回冲突并重新读取后合并。服务端确认 edit-42 时，只清理这条操作，不能顺便清空用户后来新增的取消收藏。

## 自检与推演

**如果本机事务提交后、加入调度队列前进程退出，会丢吗？** 待发记录还在，但需要恢复入口。应用启动或合适的同步任务可再次扫描未确认记录。**若网络一直失败，页面应该怎样表示？** 保留本地收藏状态，同时明确哪些改动还未同步，提供重试或处理冲突入口。

## 延伸核对

- [离线优先架构](https://developer.android.com/topic/architecture/data-layer/offline-first)
- [Room 存储](https://developer.android.com/training/data-storage/room)
- [DataStore](https://developer.android.com/topic/libraries/architecture/datastore)
- [管理持久工作](https://developer.android.com/develop/background-work/background-tasks/persistent/how-to/manage-work)
