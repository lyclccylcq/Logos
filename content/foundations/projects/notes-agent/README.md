# 图书馆助手的决策、工具与恢复

解压后在本目录打开终端。推荐 Python 3.12，基础部分 3.10 以上、仅用标准库。Windows 可将 python3 换成 py -3。每次启动都用虚构数据重新开始。没有真实预订、在线模型或持久记录。

## 基础部分

1. `python3 loop.py`。先在纸上列“还缺什么、允许做什么、拿到什么”。正常走 search、read 两步，周日 18:00 [A2]。其余路径分别为资料不足、补日期、预算耗尽、拒绝读取、版本不符和重复动作停止。策略函数代替模型，执行器只读允许的字段。
2. `python3 route.py`。六组分数为手工练习值。三次对照分别答对 4、6、5 个，误选变更的次数为 1、0、0。改阈值并预测哪一行会变。本例选中变更也不执行。
3. `python3 preferences.py`。未授权时不存。获准保存中文，另一人看不到。本轮临时切到 English，下轮恢复中文。更新长期值、拒绝过期版本、删除再模拟晚到的写入，最后仍未指定。
4. `python3 window.py`。扣掉固定预算后余 450。四种候选组合各剩 −250、−90、−10、100。顺序 1、1、3、2、3 会包含一次重复和一次缺口。不同用户的同名会话长度分别为 3 和 0。
5. `python3 recover.py`。先成功预订再丢失响应。重复同号同参数不新增记录。取消后重试仍然是取消。另一组事件只接纳西馆新版 18:00。B 试图委托回 A 会被阻止。本例只模拟顺序操作，实际并发服务需要持久化和原子约束。
6. `python3 test_agent.py -v`。七项都应为 ok。可在副本里把 loop.py 的预算默认值改成 1。test_answer_not_instruction 和 test_stop 应失败，因为只能找到编号，既不能核对正文也来不及发现下一次重复动作。改回 3 再验证。

## 选做部分

在独立的虚拟环境安装指定版本，只需安装时联网。请先阅读本目录的脚本，不要配置账号、访问密钥或在线追踪。示例用 Python 3.12 测过。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python typed_args.py
.venv/bin/python mcp_lab.py
.venv/bin/python chains.py
.venv/bin/python graph_lab.py
.venv/bin/python restart.py
```

Windows 第一行用 `py -3.12 -m venv .venv`，其余行把 `.venv/bin/python` 换成 `.venv\Scripts\python.exe`。若提示无法导入模块，核对安装和执行是否都用这个解释器。

- typed_args.py 用 Pydantic 严格检查，只有第一行通过。把第二条的字符串改成整数后应多通过一条。
- mcp_lab.py 用 MCP Python SDK 1.30.0，客户端启动同一文件作为 stdio 子进程。不用手动先启动服务，不要带 serve 参数。核对协商版本 2025-11-25，工具 close_at 需要 day。三次依次为 18:00 [A2]、资料不足、invalid。
- chains.py 使用 LangChain Core 1.9.8 的模板、RunnableLambda 和解析器。打印 system / human、ChatPromptValue / AIMessage / TextAccessor（可作字符串）。单次返回周日时间，批处理多了周六，错传变量名显示 missing day。输出由本地函数确定，不能用来评价模型质量。
- graph_lab.py 使用 LangGraph 1.3.6，在同一进程中运行三次独立任务。one 暂停，确认后得到周日 18:00 [A2]。two 直接报资料不足。three 暂停，未确认时不返回时间。最后按编号把周六改成周日，消息总数仍是两条。把第一组 True 换成字符串 "yes"，预期断言失败，因为只接受布尔真。恢复原值再执行。
- restart.py 用 langgraph-checkpoint-sqlite 3.2.0 和一次性临时目录。第一个子进程结束前输出 start ('verify',) ['A2']。等它退出，第二个独立进程从同一检查点恢复，先确认另一个任务编号没有状态，再打印 resume 周日 18:00 [A2]。两个子进程结束后自动清理练习数据库。无需自备或打开已有数据库。

分数、词元长度和回执均为指定的练习输入。检查点、权限、删除和失败恢复在生产中还需覆盖认证、持久化、隔离和并发，不能直接把模拟器当作服务。
## 人工接手后还会接受旧任务吗

运行 `python3 handoff.py`。内存数据库的 q7 起初为第 1 版，归 auto。第一次交接写到一半故意报错，两次写入作为一个本地事务撤回。再试应在第 2 版改归 review，队列有一项。重放旧请求仍是一项。结尾两个 0 分别表示旧版本、当前版本的自动执行者都不能更新已接手的任务。把 try_automatic_update 的 owner 检查暂时删掉，猜哪一次会误写。此例用固定的练习角色，没有网络发送、临床处置或真实会话。
