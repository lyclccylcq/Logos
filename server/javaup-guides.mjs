import { concepts } from "../content/reading-library/javaup/concepts.mjs";
import { foundationDocument } from "./foundations.mjs";

// The pinned import used prerequisites to link back to entire legacy courses.
// Resolve only the relevant vocabulary and the separately attributed question.
// When the source is adjacent rather than exact, make the connection explicit.
const articles = {
  "/java/base/equals-hashcode": ["java-hash"],
  "/java/base/reflect-proxy": [
    "java-proxy",
    "反射在运行时查找或调用成员。代理接管方法调用，把附加操作与目标对象的业务行为分开。",
    "java-reflection",
  ],
  "/java/base/jdk-features": [
    "java8-optional",
    "从标准库的演进看，Optional 如何显式表达可能缺少返回值的情况？",
  ],
  "/java/base/primitives-wrappers": [
    "java-types",
    "基本类型直接表示一个值，包装类让这个值可以作为对象使用。",
  ],
  "/java/base/datetime": [
    "concurrency-isolation",
    "日期格式化器的线程安全问题与可变状态有关。可以从隔离各线程的数据理解一种解决思路。",
  ],
  "/java/base/uuid": [
    "spring-service",
    "标识符区分不同对象。使用同一个请求标识识别业务重试，还需要保存并核对处理结果。",
  ],
  "/java/base/charset": [
    "java-text",
    "字符编码约定文本与字节之间如何转换。同一串字节使用不同字符集解码，可能得到不同文本。",
  ],
  "/java/collect/set-collection-and-sorting": ["java-set"],
  "/java/collect/hashmap-resize-and-capacity": ["java-map"],
  "/java/collect/hashmap-operations": ["java-map"],
  "/tools/git/github-advanced-tips": [
    "git-sync",
    "本地分支和远端分支各自记录提交位置。协作时需要先弄清远端有什么改动，再决定如何整合。",
  ],
  "/tools/git/version-control-system": ["git-files"],
  "/database/mysql/replication-synchronization": ["database-routing"],
  "/database/mysql/transaction-isolation": [
    "database-isolation",
    "隔离级别决定并发事务能观察到哪些变化。分析时先列出不同事务的读取、写入和提交顺序。",
  ],
  "/database/mysql/isolation-implementation": [
    "database-isolation",
    "多版本并发控制让同一行保留多个版本。快照读依据可见性规则选择一个版本，锁定读还要考虑锁与等待。",
  ],
  "/framework/spring/core-concepts": ["spring-start"],
  "/framework/spring/transaction-failure": [
    "spring-transactions",
    "基于代理管理事务时，只有经过代理拦截的调用才会触发对应的事务逻辑。检查调用路径后，再看传播行为和回滚条件。",
  ],
  "/architecture/solution-design/payment-concurrency": ["spring-service"],
  "/architecture/solution-design/large-scale-notification": [
    "distributed-devices",
  ],
  "/architecture/microservice/design-philosophy": ["engineering-design"],
  "/architecture/microservice/split-strategy": ["engineering-boundaries"],
  "/ai-interview/spring-ai-detail/structured-output": ["frontier-integration"],
  "/ai-interview/spring-ai-detail/advisor-mechanism": ["agents-framework"],
  "/ai-interview/llm-intro/training-finetuning-landscape": ["llm-alignment"],
};
function target(row) {
  const hint = row.preparation.id.slice("read-foundation-".length);
  if (articles[row.slug]) return articles[row.slug];
  if (
    row.slug.endsWith("/spring-ai") ||
    (hint === "spring-service" && row.module === "56")
  )
    return ["agents-framework"];
  if (row.chapter === "Maven")
    return [
      "git-release",
      "构建依赖需要明确来源与版本。可对照 Git 子模块的版本固定方式，区分源码依赖与构建时解析的制品依赖。",
    ];
  if (row.chapter === "分布式 ID" || row.slug.endsWith("distributed-id"))
    return [
      "spring-service",
      "业务中用请求编号识别重试，生成编号和保证同一请求只执行一次是两层问题。",
    ];
  if (row.chapter === "RocketMQ" && hint === "kafka-delivery")
    return [
      "kafka-rabbit",
      "用另一种消息中间件的可靠投递问题作对照，分别观察发送、存储和消费三个环节。",
    ];
  if (row.chapter === "RocketMQ" && hint === "kafka-log")
    return ["spring-service"];
  if (row.chapter === "日志") return ["distributed-tracing"];
  if (row.chapter === "Tomcat" && hint === "spring-service")
    return ["networks-http"];
  if (row.chapter === "XXL-JOB") return ["spring-service"];
  if (row.chapter === "微服务" && hint === "spring-service")
    return ["engineering-design"];
  if (
    row.chapter === "Redis" &&
    /redisson|distributed-lock|redlock/.test(row.slug)
  )
    return [
      "redis-cluster",
      "分布式锁协调多个进程对共享资源的访问。除了加锁是否成功，还要考虑持有者宕机、锁过期和主从切换。",
    ];
  if (row.chapter === "Kafka" && row.slug.endsWith("/reliability"))
    return ["kafka-log"];
  if (row.chapter === "面试技巧" && hint === "review-learning")
    return ["review-learning"];
  return [hint];
}

// More advanced recollections extend a chapter. Keep their attribution and
// question index, even when the original numbering restarts between rounds.
const extensions = {
  "/ai-interview/llm-intro/transformer-attention-deep-dive": [
    "coding-shapes",
    "coding-heads",
    "coding-flops",
    "llm-position",
    "llm-normalization",
  ],
  "/ai-interview/llm-intro/training-finetuning-landscape": [
    "llm-preference",
    "llm-policy",
    "llm-schedule",
    "llm-tuning",
    "coding-lora",
    "llm-dataset",
    "systems-parallel",
    "systems-compute",
  ],
  "/ai-interview/llm-intro/inference-generation-strategies": [
    "coding-beam",
    "inference-acceleration",
    "inference-runtime",
    "inference-paging",
    "coding-cache",
    "frontier-budget",
  ],
  "/ai-interview/llm-intro/moe-deployment-selection": [
    "systems-design",
    "inference-quantization",
  ],
  "/ai-interview/llm-intro/core-concepts": ["coding-tokenizer"],
  "/ai-interview/agent/multi-agent": ["agents-coordination"],
  "/ai-interview/rag/embedding": ["coding-ranking"],
  "/system/data-structure/linear-structures": ["coding-containers"],
  "/system/data-structure/tree-basics": ["coding-traversal"],
};
export function javaUpGuides(curriculum, links, available) {
  const guides = new Map(),
    reverse = new Map(),
    questions = new Map();
  for (const row of curriculum.sections) {
    if (row.kind !== "javaup" || !available.has(row.sourceId)) continue;
    const [file, note, secondary] = target(row);
    const course = foundationDocument("read-foundation-" + file);
    const extra =
      secondary && foundationDocument("read-foundation-" + secondary);
    const interview = course.interview;
    const candidates = [file, ...(extensions[row.slug] || [])].flatMap(
      (key) => links.relatedPractice.get("read-foundation-" + key) || [],
    );
    const accounts = [
      ...new Map(
        candidates
          .filter((r) => r.original)
          .map((r) => [r.id + "/" + r.part, r]),
      ).values(),
    ];
    const guide = {
      concept: note || concepts[row.chapter],
      topic: course.title,
      interview,
      accounts,
    };
    guides.set(row.id, {
      guide,
      terms: [...course.concepts, ...(extra?.concepts || [])],
    });
    if (!row.sample && interview) {
      // Prefer a matching named topic over a passing comparison in the index.
      const rank =
        course.concepts.filter((c) =>
          row.title.toLowerCase().includes(c.term.toLowerCase()),
        ).length +
        Number(row.subjectId === course.subjectId) * 2 +
        Number(!row.questionCount);
      if ((questions.get(file)?.rank ?? -1) < rank)
        questions.set(file, { rank, row, interview });
    }
    if (!row.sample)
      for (const q of accounts) {
        const key = q.id + "/" + q.part;
        if (!reverse.has(key)) reverse.set(key, []);
        reverse.get(key).push(row.id);
      }
  }
  const interviews = [...questions.values()]
    .sort((a, b) => a.row.upOrder - b.row.upOrder)
    .map(
      ({
        row: { id, track, title, chapter },
        interview: { question, topic },
      }) => ({ id, title, chapter, track, question, topic }),
    );
  return { guides, reverse, interviews };
}

export function readingGuide(entry, markdown) {
  const { guide, terms } = entry;
  const content = markdown.toLowerCase();
  const headings = content.match(/^#{1,5} .+$/gm)?.join(" ") || "";
  const weight = (term) => (headings.includes(term.toLowerCase()) ? 1 : 0);
  const glossary = terms
    .filter(({ term }) => content.includes(term.toLowerCase()))
    .sort((a, b) => weight(b.term) - weight(a.term))
    .slice(0, 3);
  return { ...guide, glossary };
}

export function interviewBridge(id, bridge, reverse) {
  if (!bridge?.parts) return;
  const parts = bridge.parts.map((part, i) => ({
    ...part,
    primary: [],
    articles: reverse.get(id + "/" + (i + 1)) || [],
  }));
  return {
    ...bridge,
    primary: [],
    extra: [],
    parts,
    articles: [...new Set(parts.flatMap((p) => p.articles))],
  };
}
