import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { foundationPlan } from "../content/foundations/index.mjs";
import { practicalPlan } from "../content/reading-library/practical/plan.mjs";

// These are original, versioned interviews. Keep the hashes, order and
// access rules of upstream snapshots and private handbooks independent.
const hash = (text) => createHash("sha256").update(text).digest("hex");
const reviewedAt = "2026-12-31";
const repository = "lyclccylcq/Logos";
const documents = [],
  sections = [],
  sources = [],
  topics = [];
export const practicalBridges = [];
const lessons = new Map(foundationPlan.map((f) => [f.file, f]));
const grouped = new Map();
for (const row of practicalPlan) {
  const lesson = lessons.get(row[0]);
  if (!lesson) throw new Error("Unknown practical course " + row[0]);
  if (!grouped.has(lesson.subjectId)) grouped.set(lesson.subjectId, []);
  grouped.get(lesson.subjectId).push(row);
}
for (const [subjectId, rows] of grouped) {
  const id = "practical-" + subjectId;
  const path = "content/reading-library/practical/" + subjectId + ".md";
  const markdown = readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const lines = markdown.match(/[^\n]*\n|[^\n]+$/g) || [];
  const starts = lines.flatMap((line, i) =>
    line.startsWith("## ") ? [i] : [],
  );
  if (!lines[0]?.startsWith("# ") || starts.length !== rows.length)
    throw new Error("Interview count mismatch in " + id);
  const parts = rows.map(
    ([file, heading, chapter, title, prompt, check], i) => {
      const lesson = lessons.get(file);
      const sectionId = "read-practical-" + file;
      const originalHeading = lines[starts[i]].trim();
      if (originalHeading !== "## " + (i + 1) + ". " + title)
        throw new Error("Interview heading mismatch in " + sectionId);
      const begin = i ? starts[i] : 0;
      const end = starts[i + 1] ?? lines.length;
      const body = lines.slice(begin, end).join("");
      const stage = lesson.stages[0];
      const topicId = "topic-practical-" + file;
      topics.push({
        id: topicId,
        title,
        subjectId,
        stage,
        order: topics.length + 1,
        sectionIds: [sectionId],
      });
      sections.push({
        id: sectionId,
        sourceId: id,
        subjectId,
        kind: "interview",
        questionNumber: i + 1,
        title,
        originalHeading,
        stage,
        topicId,
        topicTitle: title,
        practicalChapter: chapter,
        headingLine: starts[i] + 1,
        startLine: begin + 1,
        endLine: end,
        characters: body.length,
        sha256: hash(body),
        codeBlocks: (body.match(/^```/gm) || []).length / 2,
        notes: [],
        sequence: sections.length + 1,
        order: sections.length + 1,
      });
      practicalBridges.push([sectionId, [[file, heading]], prompt, check]);
      return { id: sectionId, markdown: body };
    },
  );
  const sha256 = hash(markdown);
  documents.push({
    id,
    rawSha256: sha256,
    bodySha256: sha256,
    markdown,
    sections: parts,
  });
  sources.push({
    id,
    subjectId,
    kind: "interview",
    title: lines[0].slice(2).trim(),
    repository,
    path,
    reviewedAt,
    url: "https://github.com/" + repository + "/blob/main/" + path,
    rights: "Logos 原创 · 情景问答",
    sha256,
    bodySha256: sha256,
    retainedCharacters: markdown.length,
    retainedRanges: [{ start: 1, end: lines.length }],
    excludedRanges: [],
    sectionIds: parts.map((s) => s.id),
  });
}
if (new Set(sections.map((s) => s.id)).size !== sections.length)
  throw new Error("Duplicate practical interview");
export const practicalCatalog = {
  id: "practical-interviews",
  version: "2026-12-31.1",
  reviewedAt,
  sections,
  sources,
  topics,
  series: [
    {
      id: "practical-interviews",
      title: "从基础操作到面试",
      description:
        "用小输入把结论算一遍，再练一次条件变化。每题都能回到对应的基础步骤。",
      sourceIds: sources.map((s) => s.id),
    },
  ],
  coverage: sources.map(({ id: sourceId, title, url, repository }) => ({
    title,
    repository,
    sourceId,
    url,
    status: "interview",
    reason: "Logos 独立编写的情景题与推演，另配变式、解题要点和课内定位。",
  })),
};
export const practicalBundle = {
  id: practicalCatalog.id,
  version: practicalCatalog.version,
  catalogSha256: hash(JSON.stringify(practicalCatalog)),
  documents,
  assets: [],
};
export function withPracticalInterviews(base) {
  const result = { ...base };
  for (const key of ["sources", "topics", "series", "coverage"])
    result[key] = [...base[key], ...practicalCatalog[key]];
  result.sections = [
    ...base.sections,
    ...sections.map((s, i) => ({
      ...s,
      sequence: base.sections.length + i + 1,
    })),
  ];
  return result;
}
