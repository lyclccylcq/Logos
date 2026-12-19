export const additionalSubjects = [
  ["os", "操作系统"],
  ["networks", "计算机网络"],
  ["database", "关系数据库"],
  ["algorithms", "数据结构与算法"],
  ["engineering", "设计模式与工程质量"],
].map(([id, title]) => ({
  id,
  title,
  description: "用户提交的完整技术资料，按前置关系和学习阶段阅读。",
  prerequisites: [],
  stages: ["概念入门", "基本原理", "关键机制", "实战与排查", "实现与边界"].map(
    (title, index) => ({ id: index + 1, title, description: title }),
  ),
}));

// Keep the server's subject order. Fallback for clients talking to an
// older catalog which only lists subjects with published lessons.
export function contributionSubjects(catalog) {
  if (catalog.categories) return catalog.categories;
  const subjects = catalog.subjects;
  const present = new Set(subjects.map(({ id }) => id));
  return [
    ...subjects,
    ...additionalSubjects.filter(({ id }) => !present.has(id)),
  ];
}
