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
    outcome: "能说明文件、进程和版本的关系，解释数据结构的选择。",
    stages: [
      stage(
        "从文件开始",
        "同一份程序打开两次，文件、进程和线程的数量一定相同吗？",
        setup + " os-processes os-scheduling",
      ),
      stage(
        "内存和读写",
        "读文件时，哪些步骤可能要等待？数据会经过哪里？",
        "os-memory os-io",
      ),
      stage(
        "保存可回退的版本",
        "暂存后又编辑，提交会保留哪一版？取消暂存会丢掉编辑吗？",
        "git-model git-files git-branches git-recovery",
      ),
      stage(
        "选数据结构",
        "查重、按顺序取出、按编号查找，分别适合哪种结构？",
        "algorithms-cost algorithms-linear algorithms-hashing algorithms-trees",
      ),
      stage(
        "走一遍算法",
        "怎样判断排序是否稳定？图里有环时，怎样避免重复访问？",
        "algorithms-sort algorithms-graph",
      ),
    ],
  },
  {
    id: "backend",
    title: "Java 后端",
    outcome: "从变量和对象讲到请求、数据库和服务失败后的处理。",
    stages: [
      stage(
        "从源码到执行结果",
        "源码改了，为什么输出没变？两个整数相除，结果一定有小数吗？",
        setup +
          " java-values java-numbers java-operators java-branches java-control",
      ),
      stage(
        "给笔记一个对象",
        "两个变量指向同一份笔记，改对象与改变量的结果有何不同？",
        "java-arrays java-methods java-classes java-objects java-dispatch java-access java-text java-strings",
      ),
      stage(
        "按编号查、按顺序取",
        "列表、集合、映射和队列在顺序、重复与查找上有何区别？",
        "java-types java-collections java-list java-set java-map java-queue java-iteration java-generics",
      ),
      stage(
        "异常与并发",
        "异常发生后谁来处理？两个线程各加一次，结果为何可能只多一？",
        "java-exceptions java-cleanup java-resources java-functions java8-lambda os-processes os-scheduling jvm-memory jvm-areas concurrency-threads concurrency-execution concurrency-memory concurrency-coordination concurrency-locks",
      ),
      stage(
        "数据库如何保存笔记",
        "查到一行是否只读了一行？事务失败后，哪些修改还会留下？",
        "python-script " +
          sql +
          " algorithms-cost algorithms-linear algorithms-trees database-storage database-index database-plan",
      ),
      stage(
        "追踪请求",
        "收到 404 与连接失败有何区别？哪些环节已经完成？",
        http + " networks-session",
      ),
      stage(
        "让 Spring 管理依赖",
        "依赖由谁选择？调用绕过代理时，为什么事务可能没有生效？",
        "java-annotations java-reflection java-proxy spring-start spring-container spring-lifecycle spring-wiring spring-boot spring-transactions spring-mapping spring-service",
      ),
      stage(
        "面对过期与重复通知",
        "旧缓存为什么会重新出现？同一事件到达两次，怎样避免重复保存？",
        "redis-model redis-types redis-expiry redis-access redis-durability redis-transactions redis-cache kafka-messages kafka-log kafka-delivery",
      ),
    ],
  },
  {
    id: "android",
    title: "Android",
    outcome: "沿着一页笔记解释启动、旋转、保存和旧请求晚到。",
    stages: [
      stage(
        "从代码到第一帧",
        "从 Kotlin 代码到第一帧，中间经过哪些步骤？生成安装包能保证页面显示吗？",
        setup +
          " android-start android-kotlin android-project android-app android-build",
      ),
      stage(
        "让页面记住输入",
        "旋转屏幕后谁负责恢复草稿？返回上页和重新创建页面有何区别？",
        "android-lifecycle android-state android-navigation android-fragments android-components",
      ),
      stage(
        "处理后台工作",
        "先发出的请求最后才返回，怎样判断还能不能更新界面？",
        "os-processes os-scheduling android-work android-queue android-coroutines android-binder",
      ),
      stage(
        "交互和界面更新",
        "谁接收触摸？事件取消或列表复用后，哪些状态要清理？",
        "android-startup android-view android-input android-animation android-recycling android-compose",
      ),
      stage(
        "保存后重新读取",
        "保存后断网，再打开页面看到的是哪一版？重复请求会新增记录吗？",
        "python-script " +
          http +
          " networks-session android-network " +
          sql +
          " android-data android-architecture",
      ),
      stage(
        "定位错误与延迟",
        "只检查新装应用会漏掉什么？怎样从时间线判断哪一步慢？",
        "android-tests android-diagnostics android-memory android-interview",
      ),
    ],
  },
  {
    id: "ai",
    title: "AI 应用",
    outcome: "用公告问答解释证据从哪里来，区分漏检、错排和答错。",
    stages: [
      stage(
        "从脚本到记录",
        "读一段 Python，怎样从字典取出记录？函数把结果交给谁？",
        setup + " " + python,
      ),
      stage(
        "算一次匹配",
        "相似度如何比较？相同分数为什么会平分权重？",
        math + " llm-text llm-prompts",
      ),
      stage(
        "找出证据",
        "换用同义词或改了公告日期，检索结果和引用可能怎样变化？",
        "rag-pipeline rag-sources rag-retrieval rag-ranking rag-indexes",
      ),
      stage(
        "分清哪里出错",
        "怎样区分资料没找到、找到了却没选中、选对了又答错？",
        "rag-evaluation rag-updates",
      ),
      stage(
        "让工具有停止条件",
        "什么情况下要先澄清或停止？工具返回空结果时，回答应受什么限制？",
        "agents-loop agents-planning agents-tools agents-routing safety-permissions",
      ),
      stage(
        "测量是否可靠",
        "怎样用回答、来源和操作记录判断可靠性？为什么要留出未参与调试的题？",
        "safety-evidence safety-evaluation safety-metrics",
      ),
      stage(
        "多轮对话与恢复",
        "用户更正偏好和任务中途暂停时，分别需要保留什么信息？",
        sql +
          " agents-memory agents-sessions python-iteration python-resources python-modules agents-framework agents-graph",
      ),
    ],
  },
  {
    id: "model",
    title: "模型原理与推理",
    outcome: "能解释注意力、参数更新与缓存怎样影响模型的输出。",
    stages: [
      stage(
        "读懂代码和数字",
        "怎样从向量得到点积？连续两步的概率如何计算？",
        setup + " " + python + " " + math,
      ),
      stage(
        "走完一层",
        "每个位置能看到哪些值？多头如何拆开和合并？",
        attention,
      ),
      stage(
        "训练与验证",
        "学习率为零时参数怎样变化？训练集和未见样本的表现为何不同？",
        "python-iteration python-resources python-modules llm-gradient llm-training llm-schedule",
      ),
      stage(
        "注意力的计算过程",
        "从输入形状到位置偏移，一次注意力计算各步如何衔接？",
        "coding-shapes coding-heads coding-positions",
      ),
      stage(
        "让缓存不偷看",
        "分块生成时哪些结果可以复用？为什么未来的值不应改变先前的输出？",
        "inference-generation inference-runtime coding-cache coding-flops",
      ),
      stage(
        "比较更新方式",
        "冻结的参数不变，输出为什么还能改变？低秩更新如何合并？",
        "llm-prompts llm-tuning coding-lora llm-dataset llm-alignment llm-policy llm-preference llm-rewards",
      ),
    ],
  },
];
// Derive modules and stages from the same ordered, available lesson list that
// the server will use for assigning the plan. Samples never enter this list.
export function learningPaths(lessons) {
  if (!lessons?.some((l) => l.javaUp)) return guidedPaths;
  const paths = new Map();
  for (const item of lessons) {
    if (!item.javaUp || item.pending) continue;
    if (!paths.has(item.subjectId))
      paths.set(item.subjectId, {
        id: item.subjectId,
        title: item.moduleTitle,
        stages: [],
      });
    const route = paths.get(item.subjectId);
    let stage = route.stages.find((s) => s.title === item.chapter);
    if (!stage) {
      stage = {
        title: item.chapter,
        goal: "从《" + item.title + "》开始，读完原文后用面经问题检验理解。",
        ids: [],
      };
      route.stages.push(stage);
    }
    stage.ids.push(item.id);
  }
  return [...paths.values()].map((route) => ({
    ...route,
    outcome:
      route.stages
        .slice(0, 3)
        .map((s) => s.title)
        .join(" · ") +
      (route.stages.length > 3 ? " 等 " + route.stages.length + " 章" : ""),
  }));
}
export const findPath = (id, lessons) =>
  learningPaths(lessons).find((route) => route.id === id);
