import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { androidPlan } from "../content/reading-library/android/plan.mjs";
import { androidParts } from "../content/reading-library/android/annotations.mjs";
import snapshots from "../content/reading-library/android/snapshots.json" with { type: "json" };
import images from "../content/reading-library/android/images.json" with { type: "json" };

const hash = (value) => createHash("sha256").update(value).digest("hex");
const blob = (value) =>
  createHash("sha1")
    .update("blob " + Buffer.byteLength(value) + "\0")
    .update(value)
    .digest("hex");
const reviewedAt = "2026-12-16";
const subjectId = "android";
const sectionId = (key) => "read-android-" + key;
const practiceLink = (id, foundations, implementation) => ({
  id,
  foundations: foundations.map((key) => "read-foundation-android-" + key),
  implementation: implementation.map(sectionId),
});
const practice = {
  "screen-2": practiceLink("activity", ["lifecycle", "state"], ["screen-3"]),
  "async-1": practiceLink(
    "android-handler",
    ["queue"],
    ["async-2", "classic-520"],
  ),
  "compose-1": practiceLink(
    "compose-state",
    ["compose"],
    ["compose-3", "compose-5"],
  ),
  "performance-1": practiceLink(
    "anr",
    ["queue", "diagnostics"],
    ["performance-2"],
  ),
};

function questions(lines) {
  const parts = [];
  let fence = false;
  lines.forEach((line, index) => {
    if (/^```/.test(line)) fence = !fence;
    const match = !fence && /^## (\d+)\. (.+)/.exec(line);
    if (match)
      parts.push({
        key: match[1],
        startLine: parts.length ? index + 1 : 1,
        headingLine: index + 1,
        title: match[2].trim(),
        notes: [],
      });
  });
  return parts;
}

// Read each file once in source order. Learning order is a separate index.
// Never reserialize Markdown or normalize whitespace when slicing a document.
const documents = [];
const partsByKey = new Map();
function article(file, snapshot) {
  const id = "android-" + file;
  const path = snapshot
    ? "content/reading-library/sources/" + id + ".md"
    : "content/reading-library/android/interviews/" + file + ".md";
  const raw = readFileSync(new URL("../" + path, import.meta.url), "utf8");
  if (snapshot && blob(raw) !== snapshot.gitBlob)
    throw new Error("Android Git blob mismatch: " + id);
  const lines = raw.match(/[^\n]*\n|[^\n]+$/g);
  const end = snapshot?.retainedEnd ?? lines.length;
  const parts = snapshot
    ? Object.entries(androidParts[file]).map(([key, value]) => ({
        key,
        startLine: Number(key),
        headingLine: Number(key),
        ...value,
      }))
    : questions(lines);
  if (parts[0]?.startLine !== 1 || end > lines.length)
    throw new Error("Invalid Android source range: " + id);
  const sections = parts.map((part, index) => {
    const key = file + "-" + part.key;
    const startLine = part.startLine;
    const endLine = (parts[index + 1]?.startLine ?? end + 1) - 1;
    const markdown = lines.slice(startLine - 1, endLine).join("");
    if (!markdown.trim() || partsByKey.has(key))
      throw new Error("Empty or duplicate Android section: " + key);
    partsByKey.set(key, {
      id: sectionId(key),
      sourceId: id,
      subjectId,
      title: part.title,
      originalHeading: lines[part.headingLine - 1].trim(),
      headingLine: part.headingLine,
      startLine,
      endLine,
      characters: markdown.length,
      sha256: hash(markdown),
      codeBlocks: (markdown.match(/^\s*```/gm) || []).length / 2,
      notes: part.notes,
      ...(snapshot
        ? {}
        : { kind: "interview", questionNumber: Number(part.key) }),
      ...(practice[key] ? { practice: practice[key] } : {}),
    });
    return { id: sectionId(key), markdown };
  });
  const markdown = lines.slice(0, end).join("");
  const rawSha256 = hash(raw);
  const bodySha256 = hash(markdown);
  documents.push({ id, rawSha256, bodySha256, markdown, sections });
  const repository = snapshot?.repository ?? "lyclccylcq/Logos";
  const sourcePath = snapshot?.path ?? path;
  return {
    id,
    subjectId,
    kind: snapshot ? "android" : "interview",
    title: snapshot?.title ?? lines[0].replace(/^# /, "").trim(),
    repository,
    path: sourcePath,
    reviewedAt,
    url:
      "https://github.com/" +
      repository +
      "/blob/" +
      (snapshot?.commit ?? "main") +
      "/" +
      sourcePath.split("/").map(encodeURIComponent).join("/"),
    rights: snapshot?.license ?? "Logos 原创 · Android 面试问答",
    ...(snapshot ? { commit: snapshot.commit, gitBlob: snapshot.gitBlob } : {}),
    sha256: rawSha256,
    bodySha256,
    retainedCharacters: markdown.length,
    retainedRanges: [{ start: 1, end }],
    excludedRanges:
      end === lines.length
        ? []
        : [
            {
              start: end + 1,
              end: lines.length,
              reason: snapshot.excludeReason,
            },
          ],
    sectionIds: sections.map((s) => s.id),
  };
}

const sources = [
  ...Object.entries(snapshots).map(([file, snapshot]) =>
    article(file, snapshot),
  ),
  ...androidPlan.map(({ file }) => article(file)),
];
const topics = [];
const sections = [];
const stages = androidPlan.map(
  ({ file, title, description, topics: groups }, index) => {
    const stage = index + 1;
    for (const [topicTitle, ...keys] of groups) {
      const topicId = "topic-android-" + keys[0];
      topics.push({
        id: topicId,
        title: topicTitle,
        subjectId,
        stage,
        order: topics.length + 1,
        sectionIds: keys.map(sectionId),
      });
      for (const key of keys) {
        const part = partsByKey.get(key);
        if (!part || (part.kind === "interview" && !key.startsWith(file + "-")))
          throw new Error(
            "Unknown, duplicate or misplaced Android lesson: " + key,
          );
        partsByKey.delete(key);
        sections.push({
          ...part,
          stage,
          topicTitle,
          topicId,
          sequence: sections.length + 1,
          order: sections.length + 1,
        });
      }
    }
    return { id: stage, title, description };
  },
);
if (partsByKey.size)
  throw new Error(
    "Unassigned Android lessons: " + [...partsByKey.keys()].join(", "),
  );

export const androidReadingCatalog = {
  id: "android-library",
  version: "2026-12-16.1",
  reviewedAt,
  subjects: [
    {
      id: subjectId,
      title: "Android 开发",
      description:
        "从阅读 Kotlin 和理解一个应用开始，逐步进入组件、线程、界面、架构与面试实战。历史题目先读版本校正，再结合源码和案例复盘。",
      prerequisites: ["java", "concurrency"],
      stages,
    },
  ],
  topics,
  sections,
  sources,
  series: [
    {
      id: "android-interviews",
      title: "Android 面试实战",
      description:
        "按阶段编写的中文问答，每篇包含推演、追问和可核对的依据。初学者建议从 Android 开发学习路径的基础课开始。",
      sourceIds: androidPlan.map(({ file }) => "android-" + file),
    },
  ],
  coverage: sources.map(
    ({ title, repository, id, url, kind, excludedRanges }) => ({
      title,
      repository,
      sourceId: id,
      url,
      status: kind,
      reason:
        kind === "interview"
          ? "Logos 独立编写的情景问答，逐题列出核对依据，与上游原文分开。"
          : "已核对固定版本和原文行范围。" +
            (excludedRanges[0]?.reason ?? "保留全文。"),
    }),
  ),
};

export function androidReadingBundle(assets) {
  // Private images must match the reviewed list, including bytes and URL.
  if (assets !== undefined) {
    if (!Array.isArray(assets) || assets.length !== images.length)
      throw new Error("Incomplete Android image archive");
    const pending = new Map(images.map((image) => [image.url, image]));
    for (const asset of assets) {
      const expected = pending.get(asset?.url);
      if (
        !expected ||
        expected.sha256 !== asset.sha256 ||
        expected.mime !== asset.mime ||
        typeof asset.base64 !== "string" ||
        Buffer.byteLength(asset.base64, "base64") !== expected.size
      )
        throw new Error("Unrecognized Android image: " + asset?.url);
      if (
        expected.gitBlob &&
        blob(Buffer.from(asset.base64, "base64")) !== expected.gitBlob
      )
        throw new Error("Android image Git blob mismatch: " + asset.url);
      pending.delete(asset.url);
    }
  }
  return {
    id: androidReadingCatalog.id,
    version: androidReadingCatalog.version,
    catalogSha256: hash(JSON.stringify(androidReadingCatalog)),
    documents,
    assets: assets ?? [],
  };
}
