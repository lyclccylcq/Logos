import { sectionMarkdown } from "../shared/section-markdown.mjs";
import { relatedReading } from "../shared/reading-entry.mjs";

export const teachingDepths = {
  simple: {
    title: "概念入门",
    instruction:
      "先读每个知识点的小案例，试着预测结果，再回到完整场景检查原因。",
  },
  standard: {
    title: "原理与机制",
    instruction:
      "在前置概念之上解释执行流程、因果关系、数据或状态怎样变化，保留重要条件，用完整例子核对结果。",
  },
  deep: {
    title: "实现与边界",
    instruction:
      "在机制基础上讨论实现、完整代码、复杂度、并发或失败边界、版本约束及取舍。缺少证据时明确缺口，不能重复入门段落冒充深入内容。",
  },
};
export function offlineTeaching({
  point,
  depth,
  domainId,
  catalog,
  readSection,
}) {
  const layer = teachingDepths[depth] || teachingDepths.standard;
  const reading = relatedReading(point, catalog, domainId);
  const selected =
    depth === "simple"
      ? reading.foundations
      : depth === "deep"
        ? reading.implementation
        : reading.primary;
  const available = selected
    .map((item) => readSection(item.id))
    .filter(Boolean);
  if (!available.length)
    return `## ${layer.title}：${point.title}\n\n当前资料库尚未提供这一层的独立讲解，不能用同一段摘要冒充不同深度。\n\n${depth === "deep" ? "可先核对原理与原文，再记录需要补充的实现问题。" : "请先到学习资料库查看前置课程和原文，或补入对应正文。"}\n\n你的练习卡片仍保留：\n\n${point.explanation}`;
  return (
    `## ${layer.title}：${point.title}\n\n${layer.instruction}\n\n` +
    available
      .map(
        (item) =>
          `### ${item.title}\n\n${item.kind === "handbook" ? sectionMarkdown(item) : item.markdown}\n\n[在阅读器中打开完整本节](#/library/${item.id})\n\n` +
          (item.notes || [])
            .map(
              (note) =>
                `**${note.kind}**：${note.text}${note.code ? "\n\n```\n" + note.code + "\n```" : ""}`,
            )
            .join("\n\n"),
      )
      .join("\n\n---\n\n")
  );
}
