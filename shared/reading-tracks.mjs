// These legacy collections predate the explicit section kinds. Match their
// stable source IDs, never punctuation in a lesson title.
const questionSources = new Set([
  "j-basics",
  "j-redis-questions",
  "android-classic",
  "android-libraries",
  "android-platform",
  "a-questions",
  "a-coding",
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

// The pinned AI guide mixes Q&A chapters with standalone technical articles.
// Preserve whole sections, including the examples that belong to a question.
const guideLessons = new Set([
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

export function isQuestion(item) {
  if (!item) return false;
  if (item.track) return item.track === "bank";
  return (
    item.kind === "interview" ||
    item.kind === "handbook-question" ||
    (questionSources.has(item.sourceId) && !guideLessons.has(item.id))
  );
}

export function readingTrack(item, source) {
  if (
    source?.kind === "community" &&
    [source.title, item.title].some((title) =>
      /面试(?:真?题|问答)|面经|题库|interview questions/i.test(title),
    )
  )
    return "bank";
  return isQuestion(item) ? "bank" : "lesson";
}

export function isSupplement(item) {
  return item.sourceId === "j-roadmap" || item.sourceId === "j-resources";
}

export const readingAreas = {
  tutorial: "基础教程",
  javaup: "JavaUp 八股",
  handbook: "手册精读",
  article: "技术文章",
  extra: "延伸阅读",
  bank: "面试题库",
};

export function readingArea(item) {
  if (isQuestion(item)) return "bank";
  if (item.kind === "javaup") return "javaup";
  if (item.kind === "foundation") return "tutorial";
  if (item.kind === "handbook") return "handbook";
  return isSupplement(item) ? "extra" : "article";
}
