# 画一张能暂停、核对和恢复的状态图

## 基本原理

状态图用节点表示任务中的处理步骤，用边表示下一步去哪。一次任务持有自己的状态。某个节点只返回它要更新的部分，合并规则决定保留旧值、追加、去重或覆盖。需要人来核对时，可以先保存进度，等到答复后再继续。

## 把三条路径分开跑

基础部分先运行 `python3 recover.py`，确认重复事件不用反复写入。图的选做部分请按 README 安装依赖，运行 `graph_lab.py`。示例使用 LangGraph 1.3.6，仅用本地函数查一条模拟记录。先看条件边如何决定下一步，再照图手推。

```text
开始 → scan 查找 → 有命中 → verify 等待核对 → finish 给出结果 → 结束
                   没有命中 → missing 报资料不足 → 结束
```

| 编号 | 输入 | 预期 |
| --- | --- | --- |
| one | 周日、确认 | 停一次，返回周日 18:00 [A2] |
| two | 周六 | 不暂停，资料不足 |
| three | 周日、不同意 | 停一次，未确认 |

查找故意返回两个 A2。`merge_ids` 用集合合并，所以核对页面只列一项。这里编号顺序不重要。若要保存真实的检索名次，就要把来源、版本和排名一起保留，不能简单按文字排序。程序里的确认值由测试输入提供，没有真实用户审批或外部操作。

## 把路径对回代码

只打开 `graph_lab.py` 中的 build。先把纸上的四个动作与四次 `add_node` 对上。箭头有两种。固定去向使用 `add_edge`，所以 START 只到 scan。根据结果改变去向时，使用 `add_conditional_edges`。查找后有 hits 就去 verify，否则去 missing。这里的 hits 是公告编号列表，空列表会走资料不足。

在副本里只把选择去向的 `if s["hits"]` 改为 `if not s["hits"]`，保留程序里的预期。重新执行，首次周日查询明明有命中，却没有等人确认就给出资料不足。查表时先看 scan 写入什么，再看条件边选到哪里，定位后恢复原值。

再在同一文件找到短实验 retry_demo。它让条件边有机会回到原来的 read。每次只把 attempts 加一，成功或满三次就停止。模拟资料到第二次读取才可见，输出 `attempts 2 success True`。改成第五次才可见，输出 `attempts 3 success False`。两个例子都能正常结束，只有第一个达成目标。这里只重复读，没有需要撤销的写入。

### 自己给图加一个状态字段

在 graph_lab.py 的副本中完成一次修改。希望调用方传入每次任务最多尝试几次。只练习正整数，原来的上限 3 先改为 1。

1. 在 Count 声明里与 attempts 同级写 `limit: int`。保留 `StateGraph(Count)`、read 节点、起点和条件边的注册。
2. 在 route 里把 `state["attempts"] >= 3` 改成 `state["attempts"] >= state["limit"]`。让原有的 `flow.compile()` 根据这个定义创建可运行的图。
3. 只改 retry_demo 中的调用，把输入换成 `{"attempts": 0, "ready_at": ready_at, "limit": 1}`。先保留旧的断言。预期打印一次尝试且未成功，并在旧的期望值 2 处停下。
4. 把这一段的预期改为 `assert tries == min(ready_at, 1)`，重跑后两项都应为一次尝试、未成功。再把调用与预期中的上限同时改回 3，核对恢复为两次成功、三次未成功。这里练习的是定义和调用，重启后恢复另看下面的检查点。

[状态图的节点与边](https://docs.langchain.com/oss/python/langgraph/graph-api)

## 更正一条消息

有两条消息，编号 q 写着“周六”，编号 place 写着“西馆”。现在把 q 改为“周日”。LangGraph 的 `add_messages` 收到相同编号时可更新原项，结果仍是两条。若换成普通列表相加，结果是三条，两个日期都在，下一步可能选错。新消息用新编号，修正消息先核对它确实属于当前任务。

## 进程重启后还能找到吗

先读 `graph_lab.py` 的 run。运行到 `interrupt` 时保存状态与等待信息。用同一个内存保存器和相同的 thread_id，通过 `Command(resume=...)` 继续。这里的 thread_id 是流程标识，与操作系统的线程、身份凭证不同。恢复会从中断所在节点开头重跑，放在中断前的动作可能再发生一次。

再运行 `restart.py`。脚本创建一份临时 SQLite 文件。第一个子进程把任务停在 verify 并退出。第二个子进程使用同一文件重新建立图，在另一个编号下查不到进度，回到原编号才能继续并给出 18:00。程序结束后删除本次临时目录。新建内存保存器不能提供这种跨进程恢复。

实际审批还须核对身份、权限、资源版本和请求参数。内容已改变就重新确认。对可能产生外部影响的动作，还要把确认、去重与外部回执一同考虑，防止重放造成重复写入。

## 延伸核对

[图与状态更新](https://docs.langchain.com/oss/python/langgraph/graph-api) · [中断和重放](https://docs.langchain.com/oss/python/langgraph/interrupts) · [检查点](https://docs.langchain.com/oss/python/langgraph/persistence) · [SqliteSaver](https://reference.langchain.com/python/langgraph.checkpoint.sqlite/SqliteSaver)
