// Section, foundation, heading. Active rows also have a prompt, answer and pitfall.
export default [
  [
    "read-a-agent-0221",
    "agents-graph",
    "进程重启后还能找到吗",
    "流程图在内存里能暂停等确认。要承诺明天重启后还能接着做，今天至少做哪次验证？",
    "用虚构输入保存检查点，退出进程，以同一任务标识从持久存储恢复，再检查已完成动作没有重复。另用新标识确认任务隔离。",
    "看到框架支持暂停就假定进程重启后一定能恢复。",
  ],
];
