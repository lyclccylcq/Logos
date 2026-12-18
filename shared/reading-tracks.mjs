// Classification is independent of source format (kind) and of the subject
// and stage used to pair readings in a plan. Never infer it from punctuation.
const questionSources = new Set([
  "j-basics",
  "j-redis-questions",
  "android-classic",
  "android-libraries",
  "android-platform",
  "a-questions",
  "a-system",
  "a-transformer",
  "a-tokenizer",
  "a-optimization",
  "a-inference",
  "a-decoding",
  "a-quantization",
  "a-peft",
  "a-alignment",
  "a-sft",
  "a-rag",
  "a-agent",
  "a-safety",
  "a-hot",
]);

// Standalone explanations and reference tables within the AI Q&A articles.
const references = new Set([
  "read-a-inference-0124",
  "read-a-decoding-0003",
  "read-a-decoding-0014",
  "read-a-decoding-0056",
  "read-a-quantization-0018",
  "read-a-quantization-0037",
  "read-a-quantization-0050",
  "read-a-peft-0052",
  "read-a-agent-0221",
  "read-a-hot-0125",
]);

export function readingTrack(item) {
  if (
    item.subjectId === "learning-guides" ||
    item.sourceId === "j-roadmap" ||
    item.sourceId === "j-resources"
  )
    return "guide";
  if (
    item.kind === "handbook-question" ||
    item.kind === "interview" ||
    item.id === "read-a-coding-0374" ||
    (questionSources.has(item.sourceId) && !references.has(item.id))
  )
    return "questions";
  return "knowledge";
}

export const trackLabels = {
  knowledge: "基础知识",
  questions: "面试题",
  guide: "学习导读",
};

export const planModes = {
  mixed: "知识与面试题搭配",
  knowledge: "只学基础知识",
  questions: "只练面试题",
};

// A legacy subject link may point to a subject that only has questions.
// Include foundation-only stages even when every original is a question.
export function readingShelf(catalog, subjectId, requestedTrack) {
  const lessons = [...(catalog.foundations || []), ...catalog.sections];
  const tracks = new Set(
    lessons.filter((l) => l.subjectId === subjectId).map(readingTrack),
  );
  const track = Object.hasOwn(trackLabels, requestedTrack)
    ? requestedTrack
    : Object.keys(trackLabels).find((key) => tracks.has(key)) || "knowledge";
  const counts = new Map();
  const totals = { knowledge: 0, questions: 0, guide: 0 };
  const otherSources = new Set();
  const rows = [];
  for (const item of lessons) {
    const type = readingTrack(item);
    totals[type]++;
    if (type === track) {
      rows.push(item);
      counts.set(item.subjectId, (counts.get(item.subjectId) || 0) + 1);
    } else if (item.sourceId) otherSources.add(item.sourceId);
  }
  const subjects = catalog.subjects.filter((s) => counts.has(s.id));
  const subject = subjects.find((s) => s.id === subjectId) || subjects[0];
  const items = rows.filter((s) => s.subjectId === subject?.id);
  return {
    track,
    totals,
    series: (catalog.series || []).filter((series) =>
      series.sourceIds.every((id) => !otherSources.has(id)),
    ),
    counts,
    subjects,
    subject,
    foundations: items.filter((s) => s.kind === "foundation"),
    sections: items
      .filter((s) => s.kind !== "foundation")
      .sort((a, b) => a.sequence - b.sequence),
  };
}
