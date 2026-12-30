// Section ID, lesson/heading pairs, independent prompt, self-check, further reading.
export default [
  [
    "read-hb-java-8d826a38ca2e65",
    [["engineering-design", "同一个保存动作画三次"]],
    "同事问保存成功后为什么通知晚到，哪张图能帮助讨论？",
    "用时序图说明先返回再异步发送。换接口看模块依赖，停机影响看部署。画图前确定读者和待回答的问题。",
  ],
  [
    "read-hb-java-67b13be6c344da",
    [["engineering-design", "让 4+1 视图互相核对"]],
    "去掉图例后两个人对一条箭头理解相反，怎样检查整张图？",
    "写清目的、边界、箭头方向、对象类型与版本，再用一次正常操作和一次故障推演核对。",
  ],
  [
    "read-hb-java-0595268cadd3dd",
    [["engineering-design", "让 4+1 视图互相核对"]],
    "同一个保存动作，在四种视图与一个场景里各检查什么？",
    "逻辑看职责，开发看模块，进程看运行交接，物理看节点。用正常与异常场景验证四者能互相解释。",
  ],
  [
    "read-hb-interview-e7e28e0c2413f7",
    [["engineering-boundaries", "领域驱动设计从哪一步开始"]],
    "编辑团队和搜索团队说的“笔记”一定要用同一个对象吗？",
    "先统一各自上下文的术语和规则。按身份、值和一致性要求确定模型与聚合，跨边界约定编号、版本与事件。",
  ],
  [
    "read-hb-interview-fbcebc9ddf69ed",
    [["engineering-patterns", "把同一个新需求换三次"]],
    "校验要逐步放行、操作要排队重试、节点稳定而处理方式常加，各适合什么模式？",
    "分别比较责任链、命令和访问者。指出变化点、具体调用路径和维护成本，并说明何时直接实现更简单。",
  ],
  [
    "read-hb-interview-b03c5cc5a01587",
    [["engineering-containers", "选做的容器部署"]],
    "只有 Dockerfile 为什么还打不开页面？说清 Compose 可以做哪几步。",
    "镜像是构建产物，运行需要容器和正确端口。解释 build、run、ps、logs 与 stop，Compose 可按配置构建并创建启动服务。",
  ],
  [
    "read-hb-interview-c2ef3ada87b9d1",
    [
      ["engineering-containers", "三个副本，为什么只能找到两个"],
      ["engineering-runtime", "追踪一个没有流量的副本"],
    ],
    "三个副本中一个进程还活着却不能接客，谁能发现并调整？",
    "说明 Pod、Deployment、Service 和就绪探测各自职责，分清期望、实际和可用数量。共享依赖故障还需另查。",
  ],
];
