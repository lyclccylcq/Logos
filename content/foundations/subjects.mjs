import { additionalSubjects } from "../../shared/contributions.mjs";
import { foundationPlan } from "./index.mjs";

// A self-contained foundation course must not require a private handbook
// installation. Keep the existing IDs so imported lessons still join it.
const extra = [
  ...additionalSubjects,
  ...[
    [
      "python",
      "Python 语言与并发",
      ["对象与语言机制", "进程、线程与协程", "性能分析与接口机制"],
    ],
    [
      "spring",
      "Spring 框架",
      ["容器与依赖注入", "生命周期与自动配置", "声明式事务"],
    ],
  ].map(([id, title, stages]) => ({
    id,
    title,
    prerequisites: id === "spring" ? ["java"] : [],
    stages: stages.map((title, i) => ({
      id: i + 1,
      title,
      description: title,
    })),
  })),
];

const descriptions = {
  os: "先找到文件，再追踪程序、线程、内存和输入输出。",
  algorithms: "从数操作次数开始，手推查找、排序和图遍历。",
  python: "先跑普通脚本，跟踪对象和函数，再练异步与性能定位。",
  spring: "用一个可启动的 Java 工程观察装配、生命周期与事务。",
  networks: "沿一条请求认识地址、传输、会话和持续推送。",
  database: "在小表里练查询、关联与事务，再比较索引与执行计划。",
  engineering: "从模块职责到服务部署，用同一项需求检查设计。",
  coding: "普通二分查找可直接入门，模型实现按每课标出的前置选学。",
  review: "先学自检方法。完成一个方向后，再做跨领域综合题。",
};
const order = [...new Set(foundationPlan.map((item) => item.subjectId))];
const domains = new Map(foundationPlan.map((l) => [l.id, l.subjectId]));
const alsoUses = new Map(order.map((id) => [id, new Set()]));
for (const lesson of foundationPlan) {
  for (const id of lesson.prerequisites) {
    const related = domains.get(id);
    if (related && related !== lesson.subjectId)
      alsoUses.get(lesson.subjectId).add(related);
  }
}
export function teachingSubjects(subjects) {
  const all = new Map([...extra, ...subjects].map((s) => [s.id, s]));
  return [...new Set([...order, ...subjects.map((s) => s.id)])].map((id) => {
    const s = all.get(id);
    if (!s) throw new Error("Missing teaching subject: " + id);
    return {
      ...s,
      ...(descriptions[id] && { description: descriptions[id] }),
      ...(alsoUses.has(id) && { prerequisites: [...alsoUses.get(id)] }),
    };
  });
}
