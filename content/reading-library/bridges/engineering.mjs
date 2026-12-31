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
    "用 4+1 架构视图分析一次保存笔记。四种视图与一个场景里各检查什么？",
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
    [["engineering-patterns", "为什么记了两次只写入一次"]],
    "写入成功但第一次回执丢失，同一请求号再试一次。把记录器放在重试内侧和外侧，各记几次？怎样保证只写一次？",
    "重试包装记录器时每次尝试都记录，共两次。记录器包装重试时只看到一次总调用。用请求号绑定载荷并原子地保存写入结果，再次提交复用原回执。",
  ],
  [
    "read-hb-interview-b03c5cc5a01587",
    [["engineering-containers", "构建完为什么还没有服务"]],
    "只有 Dockerfile 为什么还打不开页面？说清 Compose 可以做哪几步。",
    "镜像是构建产物，运行需要容器和正确端口。解释 build、run、ps、logs 与 stop，Compose 可按配置构建并创建启动服务。",
  ],
  [
    "read-hb-interview-c2ef3ada87b9d1",
    [
      ["engineering-containers", "三个副本，为什么只能找到两个"],
      ["engineering-runtime", "追踪一个没有流量的副本"],
    ],
    "Kubernetes 的三个副本中，一个进程还活着却不能正常接收请求。谁能发现并调整？需要立刻重启吗？",
    "就绪探测失败可让该 Pod 退出正常服务流量，不必立即重启。Service 按可用后端转发，Deployment 维护副本期望。还要区分存活探测与就绪探测，排查公共依赖。",
  ],
];
