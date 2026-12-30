# 状态恢复 · 情景问答

## 1. 流程暂停后换一个进程，怎样保证接着同一件事做？

要保留流程标识和可跨进程读取的进度。还要判断恢复会从哪一步重跑，不能把恢复点误当成上一次执行停住的那一行。

### 让原进程真正退出

notes-agent 的 restart.py 用两个子进程和一份临时 SQLite 文件。第一个查到资料，等待确认后退出。第二个进程连接同一个文件，用另一个任务编号查不到原进度。换回原编号才可以继续，最终得到 18:00。换成新的内存保存器就没有这份跨进程记录。

### 追问

同一个编号只帮助找到进度，不代表当前操作人有权确认。恢复前还得检查操作人、资源版本和参数。对外写入若可能已执行，应先核对回执并处理重放。

[中断和重放](https://docs.langchain.com/oss/python/langgraph/interrupts) · [检查点](https://docs.langchain.com/oss/python/langgraph/persistence) · [SqliteSaver](https://reference.langchain.com/python/langgraph.checkpoint.sqlite/SqliteSaver)
