import { cardGuide } from "../shared/card-guides.mjs";
import { sectionMarkdown } from "../shared/section-markdown.mjs";
import { relatedReading } from "../shared/reading-entry.mjs";

export const teachingDepths = {
  simple: {
    title: "概念入门",
    instruction:
      "先理解基本原理，再看怎么用。读代码时留意每次调用的返回值和状态变化。",
  },
  standard: {
    title: "原理与机制",
    instruction: "先明确概念和用途，再核对操作步骤、结果和适用条件。",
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
  const guide = cardGuide(point);
  const intro = guide
    ? guide.definition + "\n\n" + guide.usage
    : layer.instruction;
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
    return `## ${layer.title} · ${point.title}\n\n${intro}\n\n当前资料库尚未提供这一层的独立讲解，不能用同一段摘要冒充不同深度。\n\n${depth === "deep" ? "可先核对原理与原文，再记录需要补充的实现问题。" : "请先到学习资料库查看前置课程和原文，或补入对应正文。"}\n\n你的练习卡片仍保留：\n\n${point.explanation}`;
  return (
    `## ${layer.title} · ${point.title}\n\n${intro}\n\n` +
    available
      .map(
        (item) =>
          `### ${item.title}\n\n` +
          (item.notes || [])
            .map(
              (note) =>
                `**${note.kind}**　${note.text}${note.check ? "\n\n" + note.check : ""}${note.code ? "\n\n```\n" + note.code + "\n```" : ""}\n\n`,
            )
            .join("") +
          `${item.guide || item.introduction ? sectionMarkdown(item) : item.markdown}\n\n[在阅读器中打开完整本节](#/${item.track === "bank" ? "bank" : "library"}/${item.id})`,
      )
      .join("\n\n---\n\n")
  );
}
