# 从本地函数接出第一条 LangChain 链

## 基本原理

一条链把上一组件的输出交给下一组件。LangChain 提供消息、模板、模型和工具等抽象，能减少重复接线工作。输入、输出和失败条件仍要逐个核对。需要按执行结果选择下一动作时，可以再加有状态的循环。

## 先用没有网络的函数

先运行 `python3 formats.py`，用普通函数把“恢复记录、检查权限、转换格式、显示时间”串起来。预期先看到两次 18:05。读完下一段的格式对照就可以结束第一次练习。接着想试框架时，再按 README 安装选做依赖，运行 `chains.py`。项目用 LangChain Core 1.9.8。这里把“日期”放进用户消息的模板，稳定指令单独作为系统消息。用户内容当变量传入。中间的本地函数只查虚构的周日记录，无模型和第三方调用。

```python
from chains import template, stub, parse
chain = template | stub | parse
print(chain.invoke({"day": "周日"}))
```

保持终端在能看到 chains.py 的目录。把这三行保存成同级的 try_chain.py，在 README 的虚拟环境中用 `.venv/bin/python try_chain.py`，Windows 用 `.venv\Scripts\python.exe try_chain.py`，预期打印 `18:00 [A2]`。竖线在这里组合可运行组件（LCEL）。单次调用用 `invoke`，一批输入可用 `batch`。两次独立提问可以批量提交，但批处理并不保证底层只发出一次请求。

## 把每一步的类型打印出来

| 步骤 | 得到的对象 | 检查 |
| --- | --- | --- |
| 模板填入 day | ChatPromptValue | 转为消息后角色依次为 system、human |
| 本地替代函数 | AIMessage | 包含文字和可单独读取的字段 |
| StrOutputParser | 可当字符串的文本 | 本练习版本打印的具体类型为 TextAccessor |

运行原文件 chains.py，其中最后一次故意用 `date` 代替要求的 `day`，捕获错误后打印 missing day。若在自己写的三行版改错，最后会看到 KeyError，因为它没有捕获错误。第二个批量样本为周六，看到资料不足。真实模型还有服务超时、长度、内容为空、工具请求和答案失实等分支。结构化结果要校验字段与证据，不能只靠提取文本。需要异步或流式输出时还应检查中间组件能否逐段处理。

## 恢复旧记录，换一种返回格式

回到不依赖框架的 formats.py。旧工具的 v1 记录保存字符串 18:05，新工具的 v2 保存从零点开始的 1085 分钟，另有单位 minute。用 `minute_of_day` 把两个版本转换为同一个数。18×60+5=1085。展示时用 `divmod(1085, 60)` 取商和余数，得到 18 和 5。末位补零显示为 18:05。

| 旧或新记录 | 恢复时的条件 | 预期 |
| --- | --- | --- |
| 前两条 | 允许读西馆，版本与格式匹配 | 都是 18:05 |
| 接下来两条 | 现在只允许东馆或完全撤权 | 都是 denied |
| 最后三条 | 单位意外、分钟越界、版本和类型不合 | 都是 unknown |

保留旧记录，只把第一条的允许集合从 `{"west"}` 改成 `{"east"}`。首行会变成 denied，原断言失败。恢复后再把新格式的单位 minute 改成 second，第二行应变成 unknown。一次只改一项。这里用固定结构的本地记录，生产系统还要核实来源、账号和过期时间。

## 同名工具的两次结果怎样配回去

支持工具调用的聊天模型通常可以用 `model.bind_tools([add])` 提供加法工具的描述。模型提议调用时，返回的消息里能看到工具名、编号和参数。应用还要检查、执行和送回结果。仅绑定工具不会替你算完一次加法。

不接模型也能练后半段。按 README 运行 `messages.py`。先看文件下方的 plan，它用固定的 AIMessage 代替一次模型回复。两个请求都叫 add，r1 算 2+3，r2 算 4+5。按下面三行读结果。

| 步骤 | 观察 |
| --- | --- |
| check | 调用之前逐项核对授权、编号、参数和最多两步的限制 |
| received | 程序先执行 r2。工具收到完整调用，返回带 tool_call_id 的 ToolMessage，依次为 r2 的 9、r1 的 5 |
| ordered | 用编号逐个找回结果，再按本次请求顺序排成 r1 的 5、r2 的 9 |

把 match 最后一行换成 `return replies` 试一次。若按到达顺序把 9 交给第一个问题，相加本身没错，配对却错了。恢复原行，继续看权限不足、参数不合规、标识缺失或重复时的六次停止。真实调用要按所用接口要求把工具结果接回原消息，再判断需要继续还是结束。

[工具调用](https://docs.langchain.com/oss/python/langchain/models#tool-calling) · [绑定工具](https://reference.langchain.com/python/langchain-core/language_models/chat_models/BaseChatModel/bind_tools) · [工具回执](https://reference.langchain.com/python/langchain-core/messages/tool/ToolMessage)

## 哪一层值得引入

- 结构固定时，用模板、函数和解析器组成链，独立替换其中一步做测试。让执行者按返回值动态选工具时，要明确状态和停止条件。
- Core 提供基本接口。LangChain 有集成和智能体入口。LangGraph 面向有状态编排和恢复，LangSmith 可用于链路观测与评测。历史部署项目 LangServe 的仓库已归档。做本练习不用托管追踪。
- 读产品题时区分给开发者的框架与给用户的成品。ChatGPT agent 是曾公开介绍的产品功能，Manus Wide Research 是公开的并行研究功能，不能用产品示例推出框架的市场占有率。

## 怎样定位慢的一步

把总时长分到模板、模型、检索、工具和后处理。一次分别花 5、700、100、150、45 毫秒，共 1000。哪怕模板降到 0，也只省 0.5%。先比较模型输入长度与等待，复用允许缓存的稳定结果，独立步骤设并发上限。固定题集比较任务成功率、首段等待、总时长分位数、成本与重复副作用。

## 延伸核对

[LangChain](https://docs.langchain.com/oss/python/langchain/overview) · [RunnableSequence](https://reference.langchain.com/python/langchain-core/runnables/base/RunnableSequence) · [提示模板](https://reference.langchain.com/python/langchain-core/prompts/chat/ChatPromptTemplate) · [LangGraph](https://docs.langchain.com/oss/python/langgraph/overview) · [LangSmith](https://docs.langchain.com/langsmith/home) · [LangServe 归档](https://github.com/langchain-ai/langserve) · [产品发布示例](https://openai.com/index/introducing-chatgpt-agent/)
