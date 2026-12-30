# 从本地函数接出第一条 LangChain 链

## 基本原理

一条链把上一组件的输出交给下一组件。LangChain 提供消息、模板、模型和工具等抽象，能减少重复接线工作。输入、输出和失败条件仍要逐个核对。需要按执行结果选择下一动作时，可以再加有状态的循环。

## 先用没有网络的函数

基础部分先看 `loop.py` 中 `propose` 选择动作、`dispatch` 检查和执行的分工。接着按 README 安装选做依赖，运行 `chains.py`。项目用 LangChain Core 1.9.8。这里把“日期”放进用户消息的模板，稳定指令单独作为系统消息。用户内容当变量传入。中间的本地函数只查虚构的周日记录，无模型和第三方调用。

```python
from chains import template, stub, parse
chain = template | stub | parse
print(chain.invoke({"day": "周日"}))
```

在练习目录的虚拟环境中运行这三行，预期打印 `18:00 [A2]`。竖线在这里组合可运行组件（LCEL）。单次调用用 `invoke`，一批输入可用 `batch`。两次独立提问可以批量提交，但批处理并不保证底层只发出一次请求。

## 把每一步的类型打印出来

| 步骤 | 得到的对象 | 检查 |
| --- | --- | --- |
| 模板填入 day | ChatPromptValue | 转为消息后角色依次为 system、human |
| 本地替代函数 | AIMessage | 包含文字和可单独读取的字段 |
| StrOutputParser | 可当字符串的文本 | 本练习版本打印的具体类型为 TextAccessor |

把 `day` 改成 `date`，看到脚本捕获缺变量的错误。第二个批量样本为周六，看到资料不足。真实模型还有服务超时、长度、内容为空、工具请求和答案失实等分支。结构化结果要校验字段与证据，不能只靠提取文本。需要异步或流式输出时还应检查中间组件能否逐段处理。

## 哪一层值得引入

- 结构固定时，用模板、函数和解析器组成链，独立替换其中一步做测试。让执行者按返回值动态选工具时，要明确状态和停止条件。
- Core 提供基本接口。LangChain 有集成和智能体入口。LangGraph 面向有状态编排和恢复，LangSmith 可用于链路观测与评测。历史部署项目 LangServe 的仓库已归档。做本练习不用托管追踪。
- 读产品题时区分给开发者的框架与给用户的成品。ChatGPT agent 是曾公开介绍的产品功能，Manus Wide Research 是公开的并行研究功能，不能用产品示例推出框架的市场占有率。

## 怎样定位慢的一步

把总时长分到模板、模型、检索、工具和后处理。一次分别花 5、700、100、150、45 毫秒，共 1000。哪怕模板降到 0，也只省 0.5%。先比较模型输入长度与等待，复用允许缓存的稳定结果，独立步骤设并发上限。固定题集比较任务成功率、首段等待、总时长分位数、成本与重复副作用。

## 延伸核对

[LangChain](https://docs.langchain.com/oss/python/langchain/overview) · [RunnableSequence](https://reference.langchain.com/python/langchain-core/runnables/base/RunnableSequence) · [提示模板](https://reference.langchain.com/python/langchain-core/prompts/chat/ChatPromptTemplate) · [LangGraph](https://docs.langchain.com/oss/python/langgraph/overview) · [LangSmith](https://docs.langchain.com/langsmith/home) · [LangServe 归档](https://github.com/langchain-ai/langserve) · [产品发布示例](https://openai.com/index/introducing-chatgpt-agent/)
