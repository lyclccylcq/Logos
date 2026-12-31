# 图书馆助手的决策、工具与恢复

解压后在本目录打开终端。推荐 Python 3.12，基础部分 3.10 以上、仅用标准库。Windows 可将 python3 换成 py -3。每次启动都用虚构数据重新开始。没有真实预订、在线模型或持久记录。

## 基础部分

1. `python3 loop.py`。先在纸上列“还缺什么、允许做什么、拿到什么”。正常走 search、read 两步，周日 18:00 [A2]。其余路径分别为资料不足、补日期、预算耗尽、拒绝读取、版本不符和重复动作停止。策略函数代替模型，执行器只读允许的字段。
2. `python3 route.py`。六组分数为手工练习值。三次对照分别答对 4、6、5 个，误选变更的次数为 1、0、0。改阈值并预测哪一行会变。本例选中变更也不执行。末行用两维向量先求中心，再比较方向，依次得到 lookup、change、ask、ask。
3. `python3 preferences.py`。未授权时不存。获准保存中文，另一人看不到。本轮临时切到 English，下轮恢复中文。更新长期值、拒绝过期版本、删除再模拟晚到的写入，最后仍未指定。
4. `python3 window.py`。扣掉固定预算后余 450。四种候选组合各剩 −250、−90、−10、100。顺序 1、1、3、2、3 会包含一次重复和一次缺口。不同用户的同名会话长度分别为 3 和 0。最后在 135、75 和 74 三种可用额度下，保留两组、压缩旧组、停止并重新规划。
5. `python3 recover.py`。先成功预订再丢失响应。重复同号同参数不新增记录。取消后重试仍然是取消。另一组事件只接纳西馆新版 18:00。B 试图委托回 A 会被阻止。末行再核对 A 到 B 到 C 之后试图回 A 的路径。本例只模拟顺序操作，实际并发服务需要持久化和原子约束。
6. `python3 test_agent.py -v`。十项都应为 ok。可在副本里把 loop.py 的预算默认值改成 1。test_answer_not_instruction 和 test_stop 应失败，因为只能找到编号，既不能核对正文也来不及发现下一次重复动作。改回 3 再验证。

7. `python3 decisions.py`。先看否定句中搜索肯定词为什么会误通过，再试八次完整核对，只有第一条通过。旧循环仍列出 use-old，新循环只执行 check、read-new、verify-new，预算改为两步时显示 unfinished。删除 pending.clear() 一行，原计划未清除，检查应失败，随后恢复。
8. `python3 receipts.py`。五份模拟回执倒序到达，按调用编号配回。第一份的公告时间是 18:00，第二份没有资料，后三份分别是资源不可读、动作未授权、参数名重复。少一份、多一份或混入未知编号时都会停止。保留同目录的 loop.py 和 decisions.py。

9. `python3 history_lab.py`。先看最近两条和第一次保存的中文。清空会话队列并重开临时 SQLite 文件，队列为空，偏好仍在。另一个人、另一个项目和另一个空间都查不到，打印 isolated 3。两个连接先后提交，第二个遇到 conflict。删除后旧版更新也被拒，最后一行是 deleted late conflict 3 None。试着把 recent.append(event) 换成 pass，第一项检查就会失败。结束时临时目录自动清理。

10. `python3 breaker.py`。模拟一次只发一个请求。连续超时两次后，第 3 秒暂停到第 8 秒。试探失败后再暂停到第 13 秒，成功才恢复。把第 8 秒的结果从 timeout 改成 ok，先预测之后哪些请求会放行。原结果断言将失败，核对后恢复。
11. `python3 catalog.py`。1000 个工具分 20 组，只有读权限。先列三个候选，指定目标 4 不在其中，放宽到四个才出现。若把只读过滤移除，工具 0 也会进入候选，原断言失败。排序用手写词项重合数，仅演示候选遗漏，不调用任何工具。

12. `python3 formats.py`。同一闭馆时刻有两个存储版本。先用旧字符串和新分钟数得到两次 18:05，再看撤权后的两次 denied 与格式不合的三次 unknown。按框架课只改第一条的权限范围，或者只改第二条的时间单位，分别观察失败行并恢复。

## 选做部分

在独立的虚拟环境安装指定版本，只需安装时联网。请先阅读本目录的脚本，不要配置账号、访问密钥或在线追踪。示例用 Python 3.12 测过。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python typed_args.py
.venv/bin/python mcp_lab.py
.venv/bin/python chains.py
.venv/bin/python messages.py
.venv/bin/python graph_lab.py
.venv/bin/python restart.py
```

Windows 第一行用 `py -3.12 -m venv .venv`，其余行把 `.venv/bin/python` 换成 `.venv\Scripts\python.exe`。若提示无法导入模块，核对安装和执行是否都用这个解释器。

- typed_args.py 用 Pydantic 严格检查，只有第一行通过。把第二条的字符串改成整数后应多通过一条。
- mcp_lab.py 用 MCP Python SDK 1.30.0，客户端启动同一文件作为 stdio 子进程。不用手动先启动服务，不要带 serve 参数。核对协商版本 2025-11-25，工具 close_at 需要 day。三次依次为 18:00 [A2]、资料不足、invalid。
- chains.py 使用 LangChain Core 1.9.8 的模板、RunnableLambda 和解析器。打印 system / human、ChatPromptValue / AIMessage / TextAccessor（可作字符串）。单次返回周日时间，批处理多了周六，错传变量名显示 missing day。输出由本地函数确定，不能用来评价模型质量。
- messages.py 从一份固定的 AIMessage 读两个加法请求。用真实的本地 LangChain 工具完成调用，比较 received 的 r2、r1 与 ordered 的 r1、r2。六个 stop 分别是未授权、把布尔值当作数、空编号、重复编号、缺少回执、回执重复。将 match 末行改为 return replies，第二行会仍然先显示 r2，随后断言失败。恢复后应重新看到六次 stop。这里没绑定在线模型，也没让模型选择工具。
- graph_lab.py 使用 LangGraph 1.3.6，在同一进程中运行三次独立任务。one 暂停，确认后得到周日 18:00 [A2]。two 直接报资料不足。three 暂停，未确认时不返回时间。最后按编号把周六改成周日，消息总数仍是两条。看 retry_demo 的最后两行。第二次能读到的任务尝试 2 次后成功，第五次才能读到的任务在上限 3 次处停止，仍未成功。把第一组 True 换成字符串 "yes"，预期断言失败，因为只接受布尔真。恢复原值再执行。
- restart.py 用 langgraph-checkpoint-sqlite 3.2.0 和一次性临时目录。第一个子进程结束前输出 start ('verify',) ['A2']。等它退出，第二个独立进程从同一检查点恢复，先确认另一个任务编号没有状态，再打印 resume 周日 18:00 [A2]。两个子进程结束后自动清理练习数据库。无需自备或打开已有数据库。

分数、词元长度和回执均为指定的练习输入。检查点、权限、删除和失败恢复在生产中还需覆盖认证、持久化、隔离和并发，不能直接把模拟器当作服务。
## 人工接手后还会接受旧任务吗

运行 `python3 handoff.py`。内存数据库的 q7 起初为第 1 版，归 auto。第一次交接写到一半故意报错，两次写入作为一个本地事务撤回。再试应在第 2 版改归 review，队列有一项。重放旧请求仍是一项。结尾两个 0 分别表示旧版本、当前版本的自动执行者都不能更新已接手的任务。把 try_automatic_update 的 owner 检查暂时删掉，猜哪一次会误写。此例用固定的练习角色，没有网络发送、临床处置或真实会话。
