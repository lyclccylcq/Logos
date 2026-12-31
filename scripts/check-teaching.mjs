import assert from "node:assert/strict";
import {
  foundationDocument,
  foundationMetadata,
} from "../server/foundations.mjs";
import { combinedReadingCatalog } from "../server/reading-catalog.mjs";
import { withPracticalInterviews } from "../server/practical-interviews.mjs";
import { readingArea } from "../shared/reading-tracks.mjs";
import { initialWorkspace } from "../server/seed.mjs";
import { mergeKnowledgePack } from "../server/knowledge-import.mjs";
import { repositoryKnowledgePack } from "../content/interview-2026-12/index.mjs";
import { cardGuide, cardGuides } from "../shared/card-guides.mjs";
import {
  articleGuide,
  articleGuides,
} from "../content/foundations/article-guides.mjs";
import { handbookGuide } from "../content/foundations/handbook-guides.mjs";
import {
  concepts,
  questions,
} from "../content/reading-library/handbooks/plan.mjs";
import { sectionMarkdown } from "../shared/section-markdown.mjs";

// Each lesson has an independently reviewed concept and something a reader
// should be able to do. Never count a title, bibliography or quiz as coverage.
const objectives = {
  "llm-numbers": ["条件概率", "分母", "ln", "求和"],
  "llm-neurons": ["神经元", "偏置", "ReLU", "线性"],
  "llm-tokens": ["相邻", "low", "北京", "优先级"],
  "llm-prompts": ["提示", "归档", "待确认", "错误", "长度"],
  "llm-position": ["旋转", "逆时针", "点积", "偏移"],
  "llm-normalization": ["归一化", "标准差", "RMSNorm", "Pre-Norm"],
  "llm-blocks": ["注意力头", "四个", "GQA", "前馈", "编码器"],
  "llm-schedule": ["优化器", "AdamW", "预热", "裁剪"],
  "llm-dataset": ["数据", "冲突", "assistant", "截断"],
  "llm-policy": ["策略", "奖励", "裁剪", "参考"],
  "llm-preference": ["偏好对", "归一化", "DPO", "标准差"],
  "llm-rewards": ["奖励函数", "DAPO", "REINFORCE", "请求号"],
  "inference-paging": ["物理块", "第五", "内部碎片", "连续"],
  "inference-acceleration": ["分块", "最大值", "0.3", "草稿"],
  "inference-serving": ["预热", "冷启动", "首段", "向量", "输出"],
  "rag-sources": ["原文位置", "闭馆时间", "切分策略", "输出宽度"],
  "rag-ranking": ["候选", "交叉编码器", "重复程度", "证据不够"],
  "rag-updates": ["索引", "过滤", "嵌入", "版本"],
  "agents-planning": ["预先", "分支", "ReAct", "反思"],
  "agents-routing": ["路由", "分差", "误选", "更正"],
  "agents-protocol": ["MCP", "初始化", "stdio", "调用"],
  "agents-skills": ["技能", "说明", "1000", "权限"],
  "agents-sessions": ["会话", "周六", "序号", "检查点"],
  "agents-context": ["窗口", "450", "压缩", "有效"],
  "agents-teams": ["委托", "消息", "权限", "环"],
  "agents-coordination": ["合并", "并行", "迟到", "框架"],
  "agents-framework": ["组件", "模板", "调用", "状态"],
  "safety-permissions": ["权限", "资料", "输入", "误报"],
  "safety-queries": ["查询", "闭馆", "范围", "参数"],
  "safety-evidence": ["事实", "证据", "单位", "错误"],
  "safety-metrics": ["分母", "四位", "条件", "重复"],
  "frontier-versions": ["报告", "93.3%", "共享专家", "冷启动"],
  "frontier-multimodal": ["模态", "像素", "投影", "工具"],
  "frontier-integration": ["接口", "编号", "请求", "回执"],
  "frontier-transfer": ["增强", "标签", "迁移", "基线"],
  "coding-containers": ["候选", "淘汰", "堆顶", "过期"],
  "coding-traversal": ["子问题", "层", "方向", "左上", "基准值"],
  "coding-ranking": ["方向", "点积", "零向量", "排序"],
  "coding-tokenizer": ["合并", "频次", "重叠", "边界"],
  "coding-heads": ["拆成", "头宽", "布尔", "共享"],
  "coding-positions": ["位置", "相邻", "偏移", "点积"],
  "coding-cache": ["缓存", "前三列", "左上", "全量"],
  "coding-beam": ["候选", "结束", "对数", "平局"],
  "coding-lora": ["冻结", "矩阵", "梯度", "合并"],
  "coding-flops": ["矩阵", "乘加", "两次", "词表"],
  "systems-compute": ["梯度累积", "1.025", "All-Reduce", "访问"],
  "rag-indexes": ["线索", "版本", "1.4"],
  "agents-graph": ["状态图", "条件", "A2", "进程"],
  "android-start": ["函数", "main", "listOf", "println"],
  "android-project": [
    "模拟器",
    "settings.gradle.kts",
    "assembleDebug",
    "NotesActivity",
  ],
  "android-navigation": [
    "返回栈",
    "PreviewActivity",
    "singleTop",
    "onNewIntent",
  ],
  "android-fragments": ["Fragment", "onDestroyView", "replace", "ViewPager2"],
  "android-work": ["绑定", "Service", "WorkManager", "广播"],
  "android-startup": ["冷启动", "进程", "窗口", "首帧"],
  "android-animation": ["属性动画", "scrollTo", "插值器", "SurfaceView"],
  "android-network": ["拦截器", "OkHttp", "Retrofit", "WebView"],
  "android-tests": ["断言", "ResultStateTest", "receive", "模拟器"],
  "android-modules": ["模块", "screen", "NoteKey", "runtimeClasspath"],
  "redis-types": ["字节", "STRLEN", "ZADD", "客户端"],
  "redis-access": ["事件循环", "SCAN", "游标", "MEMORY"],
  "redis-transactions": ["排队", "MULTI", "WATCH", "订阅"],
  "redis-cluster": ["复制偏移量", "Sentinel", "MOVED", "租约"],
  "kafka-messages": ["消息", "通知", "积压", "Kafka"],
  "kafka-rabbit": ["交换机", "路由键", "确认", "死信"],
  "kafka-pulsar": ["订阅", "租户", "BookKeeper", "Shared"],
  "kafka-backlog": ["吞吐量", "3000", "分区", "重试"],
  "distributed-availability": ["并发量", "吞吐量", "99.99%", "IaaS"],
  "distributed-replication": ["提案", "Gossip", "Paxos", "Raft"],
  "distributed-metrics": ["分位数", "500", "Prometheus", "Filebeat"],
  "distributed-search": ["倒排表", "red", "BM25", "主分片"],
  "engineering-boundaries": ["模块", "保存", "上下文", "重复"],
  "engineering-patterns": ["策略", "format_long", "责任链", "命令模式"],
  "engineering-containers": ["容器", "8017", "Compose", "Deployment"],
  "distributed-devices": ["总线", "设备发现", "回执", "确认"],
  "engineering-runtime": ["控制平面", "镜像层", "调度", "容器运行时"],
  "os-files": ["工作目录", "pwd", "Get-Location", "notes.txt"],
  "os-processes": ["进程", "线程", "共享"],
  "os-scheduling": ["调度", "就绪", "时间片"],
  "os-memory": ["虚拟地址", "页号", "偏移", "缺页"],
  "os-io": ["文件描述符", "阻塞", "就绪"],
  "algorithms-cost": ["时间复杂度", "有序", "中点"],
  "algorithms-linear": ["数组", "节点", "先进先出"],
  "algorithms-hashing": ["哈希函数", "余数", "桶"],
  "algorithms-trees": ["树", "中序", "最小堆"],
  "algorithms-sort": ["稳定排序", "插入", "归并"],
  "algorithms-graph": ["图", "队列", "标记", "深度优先"],
  "git-files": ["跟踪", "MM", "git add -u", ".gitignore"],
  "git-sync": ["远程跟踪分支", "origin/main", "git fetch", "--ff-only"],
  "git-conflict": ["共同祖先", "UU", "B+C", "--squash"],
  "git-history": ["可达", "git log", "git blame", "git bisect", "reflog"],
  "git-release": ["标签", "HEAD", "git archive", "子模块"],
  "git-tools": ["兼容性", "插件", "依赖树", "反例"],
  "java-access": ["顶层类", "public", "private", "package"],
  "java-nesting": ["嵌套类", "new Page", "static", "Runnable"],
  "java-strings": ["字符串", "equals", "length()", "codePointCount"],
  "java-types": ["类型参数", "Box<Integer>", "Integer", "int"],
  "java-precision": ["溢出", "BigInteger", "BigDecimal", "round"],
  "java-ordering": ["比较器", "TreeSet", "LinkedHashSet", "compareTo"],
  "java-cleanup": ["断言", "finally", "return", "assert"],
  "java-annotations": ["注解", "Override", "Retention", "isAnnotationPresent"],
  "jvm-areas": ["方法区", "Xmx", "元空间"],
  "jvm-loaders": ["加载器", "getClassLoader", "String", "委派"],
  "jvm-collection": ["碎片", "清扫", "复制", "整理"],
  "jvm-collectors": ["暂停", "G1", "ZGC", "吞吐"],
  "jvm-evidence": ["回收后占用", "GC(0)", "Thread.print", "最新"],
  "concurrency-threads": ["线程", "start()", "join()", "RUNNABLE"],
  "concurrency-pool": ["线程池", "ThreadPoolExecutor", "thenApply", "拒绝"],
  "concurrency-locks": ["监视器", "ReentrantLock", "synchronized", "死锁"],
  "concurrency-isolation": ["线程局部值", "remove()", "get()", "finally"],
  "concurrency-collections": [
    "复合操作",
    "CopyOnWriteArrayList",
    "ConcurrentHashMap",
    "merge",
  ],
  "networks-layers": ["协议", "应用层", "传输层", "链路层"],
  "networks-address": ["域名", "DNS", "下一跳", "ARP"],
  "networks-transport": ["字节流", "SYN", "UDP", "重传"],
  "python-script": ["脚本", "print", "for", "if"],
  "python-functions": ["函数", "def ", "return", "ValueError"],
  "python-iteration": ["浅复制", "deepcopy", "yield", "next"],
  "python-resources": ["上下文管理器", "with", "closed", "@trace"],
  "python-parallel": ["解释器锁", "ProcessPoolExecutor", "wait_for"],
  "python-service": ["中间件", "Depends", "before", "after"],
  "python-structures": ["字典", "scores", "zip", "strict"],
  "python-modules": ["模块", "self", "import", "venv"],
  "spring-start": ["依赖", "mvn", "Config.java", "shortLabel"],
  "spring-boot": [
    "自动配置",
    "AutoConfiguration",
    "ConditionalOnMissingBean",
    "Starter",
  ],
  "spring-wiring": ["依赖环", "refresh", "Wiring", "构造"],
  "spring-service": ["控制器", "NoteController", "409", "回滚"],
  "spring-mapping": ["映射器", "mvn", "mapper.add", "rollback", "selectOne"],
  "database-join": ["左连接", "LEFT JOIN", "COUNT(n.id)", "GROUP BY"],
  "database-transactions": ["事务", "BEGIN", "ROLLBACK", "COMMIT"],
  "database-isolation": ["快照", "WAL", "READ COMMITTED", "REPEATABLE READ"],
  "database-storage": ["存储引擎", "InnoDB", "二级索引", "回表"],
  "database-scale": ["慢查询日志", "long_query_time", "分片", "副本"],
  "database-routing": ["复制延迟", "shards.py", "分片", "版本"],
  "java-values": ["JVM", "javac Hello.java", "int n"],
  "java-numbers": ["类型", "int", "long"],
  "java-operators": ["运算符", "&&"],
  "java-branches": ["分支", "if", "switch"],
  "java-control": ["循环体", "while", "continue"],
  "java-arrays": ["下标", "new int", "length"],
  "java-methods": ["形参", "return"],
  "java-classes": ["构造方法", "new "],
  "java-objects": ["引用", "new "],
  "java-dispatch": ["接口", "implements"],
  "java-text": ["字符串", "substring", "append"],
  "java-collections": ["容器", "new ", "List", "Set", "Map", "Queue"],
  "java-list": ["位置", "get(", "set("],
  "java-set": ["不重复", "contains("],
  "java-map": ["键", "put(", "get("],
  "java-queue": ["先进先出", "offer(", "peek(", "poll("],
  "java-iteration": ["迭代器", "iterator()", "hasNext()", "next()", "remove()"],
  "java-list-storage": ["节点", "new LinkedList", "addFirst", "pollLast"],
  "java-hash": ["哈希码", "hashCode()", "get("],
  "java-generics": ["类型参数", "extends", "super"],
  "java-exceptions": ["异常", "catch", "throw"],
  "java-resources": ["输入流", "try", "read"],
  "java-serialization": ["反序列化", "write", "read"],
  "java-reflection": ["运行时", "getMethod", "invoke"],
  "java-proxy": ["代理", "newProxyInstance"],
  "java-functions": ["函数式接口", "implements"],
  "java8-lambda": ["Lambda", "->", "::"],
  "java8-functions": ["函数式接口", "test(", "apply(", "accept(", "get()"],
  "java8-stream": ["Stream", "filter(", "map("],
  "java8-collectors": ["归约", "collect(", "reduce("],
  "java8-optional": ["Optional", "ofNullable", "orElse"],
  "jvm-memory": ["栈帧", "javap"],
  "jvm-loading": ["类加载器", "初始化"],
  "jvm-gc": ["可达", "引用"],
  "jvm-diagnostics": ["内存泄漏", "OutOfMemoryError"],
  "concurrency-execution": ["线程池", "start()", "submit", "shutdown"],
  "concurrency-memory": ["可见性", "volatile"],
  "concurrency-coordination": ["互斥", "compareAndSet"],
  "concurrency-wait": ["监视器", "wait()", "notifyAll()"],
  "concurrency-tools": ["协作", "await", "remove()"],
  "redis-model": ["键值", "SET", "GET"],
  "redis-expiry": ["淘汰", "TTL", "EXPIRE"],
  "redis-durability": ["持久化", "RDB", "AOF"],
  "redis-cache": ["缓存", "删除"],
  "redis-failures": ["穿透", "击穿", "雪崩"],
  "kafka-log": ["分区", "消费者"],
  "kafka-delivery": ["消费位点", "提交"],
  "distributed-services": ["实例", "超时"],
  "distributed-consensus": ["状态机", "多数"],
  "distributed-tracing": ["Trace", "Span"],
  "git-model": ["工作区", "git add", "git commit"],
  "git-branches": ["分支", "git fetch"],
  "git-recovery": ["恢复", "git revert"],
  "llm-math": ["向量", "点积"],
  "llm-probability": ["概率", "exp("],
  "llm-text": ["token", "ID"],
  "llm-transformer": ["注意力", "softmax"],
  "llm-gradient": ["损失", "学习率"],
  "llm-training": ["梯度", "标签"],
  "llm-tuning": ["监督微调", "冻结基础权重", "缩放系数"],
  "llm-alignment": ["偏好", "奖励"],
  "inference-generation": ["解码", "温度"],
  "inference-beam": ["前缀", "分数"],
  "inference-runtime": ["缓存", "字节"],
  "inference-quantization": ["量化", "步长", "误差"],
  "rag-pipeline": ["检索", "片段"],
  "rag-retrieval": ["召回", "候选"],
  "rag-evaluation": ["证据", "召回"],
  "agents-loop": ["智能体", "状态"],
  "agents-tools": ["工具调用", "参数"],
  "agents-memory": ["上下文", "用户"],
  "agents-reliability": ["协作", "重试"],
  "safety-evaluation": ["权限", "证据"],
  "frontier-models": ["专家", "权重"],
  "frontier-budget": ["推理预算", "候选"],
  "frontier-context": ["上下文", "分辨率", "截断"],
  "coding-complexity": ["有序", "while", "mid"],
  "coding-shapes": ["张量", "掩码"],
  "systems-design": ["延迟", "首"],
  "systems-parallel": ["数据并行", "梯度"],
  "review-learning": ["已读", "复习"],
  "android-app": ["组件", "Context"],
  "android-kotlin": ["null", "copy("],
  "android-lifecycle": ["Activity", "onCreate"],
  "android-state": ["页面状态", "ViewModel"],
  "android-components": ["组件", "WorkManager"],
  "android-queue": ["消息循环", "Handler(", "post", "removeCallbacks"],
  "android-coroutines": ["挂起", "launch", "collect"],
  "android-binder": ["进程", "调用"],
  "android-view": ["View", "requestLayout", "invalidate"],
  "android-input": ["触摸", "onInterceptTouchEvent"],
  "android-recycling": ["复用", "onBindViewHolder"],
  "android-compose": ["状态", "remember"],
  "android-data": ["本地", "SELECT"],
  "android-architecture": ["单向数据流", "ViewModel"],
  "android-build": ["构建", "gradlew"],
  "android-diagnostics": ["ANR", "主线程"],
  "android-memory": ["引用", "removeCallbacks"],
  "android-interview": ["复现", "操作顺序", "回归测试"],
  "python-objects": ["对象", "iter(", "next("],
  "python-tasks": ["协程", "await", "asyncio.run"],
  "python-profile": ["接口", "cProfile", "cumtime"],
  "spring-container": ["容器", "@Bean", "getBean"],
  "spring-lifecycle": ["生命周期", "@PostConstruct", "@PreDestroy"],
  "spring-transactions": ["事务", "@Transactional", "回滚"],
  "database-sql": ["关系数据库", "SELECT", "WHERE", "COMMIT"],
  "database-index": ["索引", "CREATE", "INDEX", "WHERE"],
  "database-plan": ["执行计划", "EXPLAIN", "rows"],
  "networks-http": ["请求", "GET", "POST"],
  "networks-session": ["会话", "Cookie", "Secure"],
  "networks-push": ["双向", "EventSource", "send"],
  "engineering-design": ["模块", "接口", "Deployment"],
};
const scenario =
  /^[\s*#>]*(?:举例|假设|例如|设想|案例|小案例|示例|故事|场景|给定|假如|比如|```|\|)/u;

export function inspectLesson({ file, markdown, concepts }) {
  const [concept, ...actions] = objectives[file] || [];
  const [, opening = "", ...rest] = markdown.split(/^## /m);
  const principle = opening.replace(/^基本原理\n+/, "").trim();
  const use = rest
    .slice(0, -1)
    .map((s) => s.slice(s.indexOf("\n") + 1))
    .join("\n");
  const errors = [];
  if (
    !opening.startsWith("基本原理\n") ||
    scenario.test(principle) ||
    !concept ||
    !principle.includes(concept) ||
    /^```/m.test(principle)
  )
    errors.push("开头缺少独立的概念解释 " + (concept || file));
  for (const action of actions)
    if (!use.includes(action)) errors.push("用法部分缺少 " + action);
  const blocks = [...markdown.matchAll(/^```[^\n]*\n([\s\S]*?)^```$/gm)];
  const lines = blocks.map(([, code]) => code.trim().split("\n").length);
  if (
    lines.length > 2 ||
    lines.some((n) => n > 12) ||
    lines.reduce((a, b) => a + b, 0) > 18
  )
    errors.push("检查是否可以把大段实现缩成短操作");
  if (
    /^(?:#{2,4} |\*\*)(?:案例|示例|小案例|回到|综合案例|完整项目)/m.test(
      markdown,
    )
  )
    errors.push("案例占用了独立的讲解章节");
  const terms = new Set();
  for (const { term, definition } of concepts) {
    if (
      !term.trim() ||
      terms.has(term) ||
      !definition.trim() ||
      scenario.test(definition)
    )
      errors.push("术语缺少独立定义或重复 " + term);
    terms.add(term);
  }
  return {
    file,
    concept,
    actions,
    terms: [...terms],
    codeLines: lines,
    errors,
  };
}

export function auditTeaching() {
  const { topics, sections } = withPracticalInterviews(combinedReadingCatalog);
  const courses = foundationMetadata.map(({ id }) =>
    inspectLesson(foundationDocument(id)),
  );
  const errors = courses.flatMap((row) =>
    row.errors.map((error) => row.file + " " + error),
  );
  const assertGuide = (id, guide) => {
    if (
      !guide?.definition?.trim() ||
      !guide.usage?.trim() ||
      guide.definition === guide.usage ||
      scenario.test(guide.definition) ||
      guide.definition.length + guide.usage.length > 220
    )
      errors.push(id + " 需要简明的概念和用法");
  };
  const articleTopics = new Set();
  const rows = [];
  const checkReading = (s, guide) => {
    const area = readingArea(s);
    rows.push({ id: s.id, area, topic: s.topicId });
    if (area === "bank") {
      if (guide) errors.push(s.id + " 不应在答题前显示导读");
      return;
    }
    if (area !== "handbook") articleTopics.add(s.topicId);
    assertGuide(s.id, guide);
    if (!guide) return;
    const markdown = "Original source";
    const part = {
      ...s,
      markdown,
      ...(area === "handbook" ? { guide } : { introduction: guide }),
    };
    const single = sectionMarkdown(part);
    if (
      !single.includes(guide.definition) ||
      single.indexOf(guide.usage) <= single.indexOf(guide.definition) ||
      !single.endsWith(markdown) ||
      sectionMarkdown(part, true) !== markdown
    )
      errors.push(s.id + " 检查导读顺序与原文隔离");
  };
  for (const s of sections) checkReading(s, articleGuide(s));
  for (const [name, lessons] of Object.entries(concepts))
    for (const [startLine] of lessons) {
      const s = {
        id: name + "-" + startLine,
        kind: "handbook",
        sourceId: "hb-" + name,
        startLine,
      };
      checkReading(s, handbookGuide(s));
    }
  for (const [name, groups] of Object.entries(questions))
    for (const [, , starts] of groups)
      for (const startLine of starts) {
        const s = {
          id: name + "-" + startLine,
          kind: "handbook-question",
          sourceId: "hb-" + name,
          startLine,
        };
        checkReading(s, handbookGuide(s));
      }
  const { state } = mergeKnowledgePack(
    initialWorkspace(),
    repositoryKnowledgePack,
  );
  for (const point of state.points) assertGuide(point.id, cardGuide(point));
  assert.deepEqual(
    new Set(Object.keys(objectives)),
    new Set(courses.map((row) => row.file)),
  );
  assert.deepEqual(new Set(Object.keys(articleGuides)), articleTopics);
  assert.deepEqual(
    new Set(Object.keys(cardGuides)),
    new Set(state.points.map((p) => p.id)),
  );
  assert.deepEqual(
    new Set(sections.map((s) => s.topicId)),
    new Set(topics.map((t) => t.id)),
  );
  const summary = {
    lessons: courses.length,
    terms: courses.reduce((n, c) => n + c.terms.length, 0),
    articleTopics: articleTopics.size,
    ...Object.fromEntries(
      Object.entries(Object.groupBy(rows, (r) => r.area)).map(([k, v]) => [
        k,
        v.length,
      ]),
    ),
    practiceCards: state.points.length,
    practiceQuestions: state.questions.length,
  };
  return {
    summary,
    errors,
    courses,
    rows,
    cardIds: state.points.map((p) => p.id),
  };
}

if (import.meta.main) {
  const report = auditTeaching();
  const { summary, errors } = report;
  console.log(
    JSON.stringify(
      process.argv.includes("--details") ? report : { summary, errors },
      null,
      2,
    ),
  );
  if (errors.length) process.exitCode = 1;
}
