import assert from "node:assert/strict";
import {
  foundationDocument,
  foundationMetadata,
} from "../server/foundations.mjs";
import { combinedReadingCatalog } from "../server/reading-catalog.mjs";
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
  const { topics, sections } = combinedReadingCatalog;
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
