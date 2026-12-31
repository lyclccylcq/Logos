// Stable public lesson identifiers only. The same order is resolved in the
// preview and when saving. Stage outcomes are observable, not completion flags.
export const orientationId = "read-foundation-review-learning";
const stage = (title, goal, files) => ({
  title,
  goal,
  ids: files.split(" ").map((file) => "read-foundation-" + file),
});

const setup = "review-learning os-files";
const python =
  "python-script python-functions python-objects python-structures";
const math = "llm-numbers llm-math llm-probability";
const http =
  "os-io networks-layers networks-address networks-transport networks-http";
const sql = "database-sql database-join database-transactions";
const attention =
  "llm-neurons llm-text llm-tokens llm-transformer llm-position llm-normalization llm-blocks";

export const guidedPaths = [
  {
    id: "starter",
    title: "通用起步",
    outcome: "会用终端、读懂进程，能独立检查一次修改。",
    stages: [
      stage(
        "从文件开始",
        "在终端找到练习文件，区分文件、运行中的程序和它的线程。",
        setup + " os-processes os-scheduling",
      ),
      stage(
        "内存和读写",
        "画出程序读一段文件的过程，指出可能在哪一步等待。",
        "os-memory os-io",
      ),
      stage(
        "保存可回退的版本",
        "提交一份文件，快进合并，再取消一次暂存并验证磁盘上的编辑仍在。",
        "git-model git-files git-branches git-recovery",
      ),
      stage(
        "选数据结构",
        "比较查找与遍历成本，手推队列、树和查重。",
        "algorithms-cost algorithms-linear algorithms-hashing algorithms-trees",
      ),
      stage(
        "走一遍算法",
        "手推排序和图搜索，给重复值和环各举一个反例。",
        "algorithms-sort algorithms-graph",
      ),
    ],
  },
  {
    id: "backend",
    title: "Java 后端",
    outcome: "从第一行代码到一个能保存、查询和处理失败的服务。",
    stages: [
      stage(
        "跑通第一个 Java 文件",
        "编译并运行，改掉一处整数运算，先预测再核对输出。",
        setup +
          " java-values java-numbers java-operators java-branches java-control",
      ),
      stage(
        "给笔记一个对象",
        "写方法创建笔记，画出两个引用如何指向同一个对象。",
        "java-arrays java-methods java-classes java-objects java-dispatch java-access java-text java-strings",
      ),
      stage(
        "按编号查、按顺序取",
        "分别用列表、集合、映射和队列处理顺序、重复与查找，再合上课文解释选择。",
        "java-types java-collections java-list java-set java-map java-queue java-iteration java-generics",
      ),
      stage(
        "看见失败和并发",
        "让一次坏输入有明确结果，再复现两个线程更新同一数字时的差异。",
        "java-exceptions java-cleanup java-resources java-functions java8-lambda os-processes os-scheduling jvm-memory jvm-areas concurrency-threads concurrency-execution concurrency-memory concurrency-coordination concurrency-locks",
      ),
      stage(
        "把笔记写进库",
        "关联两张表，验证失败回滚，读一次执行计划并区分找到的行和查过的行。",
        "python-script " +
          sql +
          " algorithms-cost algorithms-linear algorithms-trees database-storage database-index database-plan",
      ),
      stage(
        "追踪请求",
        "发出两次请求，分别解释正常响应与未找到，指出数据从哪里来。",
        http + " networks-session",
      ),
      stage(
        "让 Spring 管理依赖",
        "替换服务依赖，再发请求保存、查询，复现重试、冲突和事务回滚。",
        "java-annotations java-reflection java-proxy spring-start spring-container spring-lifecycle spring-wiring spring-boot spring-transactions spring-mapping spring-service",
      ),
      stage(
        "面对过期与重复通知",
        "让一次旧缓存过期。重放同一个事件，解释业务结果为什么不能增加两次。",
        "redis-model redis-types redis-expiry redis-access redis-durability redis-transactions redis-cache kafka-messages kafka-log kafka-delivery",
      ),
    ],
  },
  {
    id: "android",
    title: "Android",
    outcome: "做一页笔记，检查旋转、重复保存和旧请求晚到。",
    stages: [
      stage(
        "先把页面跑起来",
        "运行第一段 Kotlin，构建示例并在设备上打开笔记页面。",
        setup +
          " android-start android-kotlin android-project android-app android-build",
      ),
      stage(
        "让页面记住输入",
        "输入草稿，旋转再返回，区分重建、取回结果和重新提交。",
        "android-lifecycle android-state android-navigation android-fragments android-components",
      ),
      stage(
        "处理后台工作",
        "画出两次请求，故意让旧结果最后到，确认新内容不被覆盖。",
        "os-processes os-scheduling android-work android-queue android-coroutines android-binder",
      ),
      stage(
        "交互和界面更新",
        "记录触摸如何到达目标，检查取消、复用和状态更新后的界面。",
        "android-startup android-view android-input android-animation android-recycling android-compose",
      ),
      stage(
        "保存后重新读取",
        "只保存一次笔记，模拟断开、重试或重新打开，核对返回的版本。",
        "python-script " +
          http +
          " networks-session android-network " +
          sql +
          " android-data android-architecture",
      ),
      stage(
        "让错误复现",
        "跑测试，改变请求号判断，观察哪条失败。用时间线定位一个慢步骤。",
        "android-tests android-diagnostics android-memory android-interview",
      ),
    ],
  },
  {
    id: "ai",
    title: "AI 应用",
    outcome: "用本地公告做带出处的问答，区分漏检、错排和答错。",
    stages: [
      stage(
        "从脚本到记录",
        "从空目录运行 Python，用函数和字典取出指定记录。",
        setup + " " + python,
      ),
      stage(
        "算一次匹配",
        "算出两个向量的相似度，再解释为什么相同分数会平分权重。",
        math + " llm-text llm-prompts",
      ),
      stage(
        "找出证据",
        "加载样例公告，改掉一个同义词和日期，检查命中与引用。",
        "rag-pipeline rag-sources rag-retrieval rag-ranking rag-indexes",
      ),
      stage(
        "分清哪里出错",
        "分别撤下正确公告、让正确段落落选、把答案中的时间改错，逐次定位。",
        "rag-evaluation rag-updates",
      ),
      stage(
        "让工具有停止条件",
        "从问题走到一次本地工具回执。拒绝未获准的动作，空结果不能编答案。",
        "agents-loop agents-planning agents-tools agents-routing safety-permissions",
      ),
      stage(
        "测量是否可靠",
        "独立核对回答、来源和操作记录，保留一组没用来调规则的题。",
        "safety-evidence safety-evaluation safety-metrics",
      ),
      stage(
        "多轮对话与恢复",
        "演练一次更正与一次暂停，区分临时偏好、长期记录和检查点。",
        sql +
          " agents-memory agents-sessions python-iteration python-resources python-modules agents-framework agents-graph",
      ),
    ],
  },
  {
    id: "model",
    title: "模型原理与手写",
    outcome: "手算注意力，训练一个小模型，核对缓存和低秩更新。",
    stages: [
      stage(
        "读懂代码和数字",
        "手算一个点积与两步概率，再用 Python 对照。",
        setup + " " + python + " " + math,
      ),
      stage("走完一层", "写出每个位置能看到哪些值，拆头再拼回去。", attention),
      stage(
        "训练与验证",
        "从固定数据跑一次训练，学习率设成零再试，比较训练集与未见样本。",
        "python-iteration python-resources python-modules llm-gradient llm-training llm-schedule",
      ),
      stage(
        "手写注意力",
        "先只用列表算一遍，再用可选的框架实现核对数值和位置偏移。",
        "coding-shapes coding-heads coding-positions",
      ),
      stage(
        "让缓存不偷看",
        "比较整段与分块输出，改变未来的值，确认此前各行都不变。",
        "inference-generation inference-runtime coding-cache coding-flops",
      ),
      stage(
        "比较更新方式",
        "验证冻结参数不变，检查低秩旁路合并，手算一组偏好对与相对分数。",
        "llm-prompts llm-tuning coding-lora llm-dataset llm-alignment llm-policy llm-preference llm-rewards",
      ),
    ],
  },
];
export const findPath = (id) => guidedPaths.find((route) => route.id === id);
