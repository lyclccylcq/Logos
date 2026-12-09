import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  existsSync,
} from "node:fs";
import { resolve, join, dirname } from "node:path";
import { createHash } from "node:crypto";
import registry from "../content/interview-2026-12/source-registry.json" with { type: "json" };
import {
  subjects,
  placeSection,
  topicFor,
} from "../content/reading-library/plan.mjs";
import { annotations } from "../content/reading-library/annotations.mjs";

const args = process.argv.slice(2);
const option = (name, fallback) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const input = resolve(
  option("--source-dir", "data/imports/interview-2026-12-09"),
);
const destination = resolve(
  option("--bundle", "data/library/repository-library.json"),
);
if (!args.includes("--authorized-private-use"))
  throw new Error(
    "Java full text requires existing author authorization and private-use scope.",
  );
const sha = (value) => createHash("sha256").update(value).digest("hex");
const sources = [],
  sections = [],
  documents = [];
for (const source of registry.documents.filter(
  (d) => d.decision === "included",
)) {
  const raw = readFileSync(join(input, source.key, source.path), "utf8");
  const gitBlob = createHash("sha1")
    .update("blob " + Buffer.byteLength(raw) + "\0")
    .update(raw)
    .digest("hex");
  if (gitBlob !== source.blob)
    throw new Error("Source does not match pinned Git blob: " + source.id);
  const lines = raw.match(/[^\n]*\n|[^\n]+$/g) || [];
  let start = 1,
    end = lines.length,
    endReason = "公众号推广，不属于技术正文。";
  if (source.id === "a-questions") {
    const stats = lines.findIndex((line) => /^## .*频率统计/.test(line));
    if (stats >= 0) {
      end = stats;
      endReason = "未核验的频率统计，非技术问答，不作为学习内容。";
    }
  }
  if (source.key === "java") {
    const toc = lines.flatMap((line, index) =>
      /<!--\s*\/(?:Markdown)?TOC\s*-->/.test(line) ? [index + 1] : [],
    );
    if (toc.length) start = toc.at(-1) + 1;
    else if (/^>\s*本文首发/.test(lines[0] || "")) start = 2;
    const ad = lines.findIndex((line) =>
      /^#{1,3}\s*公众号\s*$/.test(line.trim()),
    );
    if (ad >= 0) end = ad;
  }
  const excluded = [];
  if (start > 1)
    excluded.push({
      start: 1,
      end: start - 1,
      reason: "源站宣传及重复目录；阅读器重新生成目录，归属保留在来源信息中。",
    });
  if (end < lines.length)
    excluded.push({ start: end + 1, end: lines.length, reason: endReason });
  const retained = lines.slice(start - 1, end).join("");
  const headings = [];
  let fence = null;
  for (let n = start; n <= end; n++) {
    const line = lines[n - 1].trimEnd();
    const boundary = line.match(/^\s*(`{3,}|~{3,})/);
    if (boundary) {
      if (!fence) fence = boundary[1][0];
      else if (boundary[1][0] === fence) fence = null;
      continue;
    }
    if (fence) continue;
    const match = line.match(/^(#{1,3})\s+(.+?)\s*#*$/);
    if (match)
      headings.push({ line: n, level: match[1].length, title: match[2] });
  }
  const level =
    source.key === "ai" ? 2 : Math.min(...headings.map((h) => h.level));
  const chosen = headings.filter((h) =>
    source.id === "j-git" ? true : h.level === level,
  );
  if (!chosen.length) throw new Error("No source sections: " + source.id);
  const pieces = chosen.map((h, index) => ({
    ...h,
    start: index === 0 ? start : h.line,
    end: index + 1 < chosen.length ? chosen[index + 1].line - 1 : end,
  }));
  let pending = null;
  const actual = [];
  for (const piece of pieces) {
    const own = lines
      .slice(piece.line, piece.end)
      .join("")
      .replace(/^[\s#*-]+$/gm, "")
      .trim();
    if (!own) {
      pending ??= piece.start;
      continue;
    }
    if (pending !== null) {
      piece.start = pending;
      pending = null;
    }
    actual.push(piece);
  }
  if (pending !== null) actual.at(-1).end = end;
  const sourceSections = [];
  for (let index = 0; index < actual.length; index++) {
    const p = actual[index];
    const heading = p.title.replace(/\*\*/g, "");
    const id = "read-" + source.id + "-" + String(p.line).padStart(4, "0");
    const markdown = lines.slice(p.start - 1, p.end).join("");
    const place = placeSection(
      source.id,
      chosen.findIndex((h) => h.line === p.line),
      heading,
    );
    const meta = {
      id,
      sourceId: source.id,
      title: heading
        .replace(/^\d+[.、]\s*/, "")
        .replace(/\s*⭐+\s*/g, "")
        .trim(),
      originalHeading: heading,
      ...place,
      startLine: p.start,
      endLine: p.end,
      headingLine: p.line,
      characters: markdown.length,
      codeBlocks: (markdown.match(/^\s*```/gm) || []).length / 2,
      sha256: sha(markdown),
      notes: annotations(source.id, heading),
    };
    sections.push(meta);
    sourceSections.push({ ...meta, markdown });
  }
  if (sourceSections.map((s) => s.markdown).join("") !== retained)
    throw new Error("Technical body coverage gap: " + source.id);
  const meta = {
    id: source.id,
    title: source.title,
    repository: source.repository,
    commit: source.commit,
    path: source.path,
    url: source.url,
    kind: source.key,
    gitBlob,
    sha256: sha(raw),
    bodySha256: sha(retained),
    originalCharacters: raw.length,
    retainedCharacters: retained.length,
    retainedRanges: [{ start, end }],
    excludedRanges: excluded,
    sectionIds: sourceSections.map((s) => s.id),
    rights: source.key === "ai" ? "Apache-2.0" : "已获授权的个人私用资料",
  };
  sources.push(meta);
  documents.push({
    id: source.id,
    markdown: retained,
    rawSha256: sha(raw),
    bodySha256: sha(retained),
    sections: sourceSections.map(({ id, markdown }) => ({ id, markdown })),
  });
  if (source.key === "ai")
    copyFileSync(
      join(input, source.key, source.path),
      resolve("content/reading-library/sources/" + source.id + ".md"),
    );
}
const topics = [];
for (const section of sections) {
  const topic = topicFor(section);
  const id =
    "topic-" + createHash("sha1").update(topic.key).digest("hex").slice(0, 12);
  section.topicId = id;
  section.topicTitle = topic.title;
  let group = topics.find((t) => t.id === id);
  if (!group) {
    group = {
      id,
      title: topic.title,
      subjectId: section.subjectId,
      stage: section.stage,
      order: section.order,
      sectionIds: [],
    };
    topics.push(group);
  }
  group.order = Math.min(group.order, section.order);
  group.sectionIds.push(section.id);
}
for (const subject of subjects) {
  let sequence = 0;
  const rows = sections
    .filter((s) => s.subjectId === subject.id)
    .sort(
      (a, b) =>
        a.stage - b.stage ||
        topics.find((t) => t.id === a.topicId).order -
          topics.find((t) => t.id === b.topicId).order ||
        a.order - b.order ||
        a.id.localeCompare(b.id),
    );
  for (let i = 0; i < rows.length; i++)
    Object.assign(rows[i], {
      sequence: ++sequence,
      previousId: rows[i - 1]?.id || null,
      nextId: rows[i + 1]?.id || null,
    });
}
for (const topic of topics)
  topic.sectionIds.sort(
    (a, b) =>
      sections.find((s) => s.id === a).sequence -
      sections.find((s) => s.id === b).sequence,
  );
const catalog = {
  id: "repository-reading-library",
  version: "2026-12-09.2",
  reviewedAt: "2026-12-09",
  subjects,
  topics,
  sources,
  sections,
  excludedDocuments: registry.documents
    .filter((d) => d.decision === "excluded")
    .map(({ id, title, url, note }) => ({ id, title, url, reason: note })),
};
writeFileSync(
  "content/reading-library/catalog.json",
  JSON.stringify(catalog, null, 2) + "\n",
);
mkdirSync(dirname(destination), { recursive: true, mode: 0o700 });
const bundle = {
  id: catalog.id,
  version: catalog.version,
  catalogSha256: sha(JSON.stringify(catalog)),
  authorization: {
    java: "User confirmed full-text permission and private non-commercial use on 2026-12-09",
  },
  documents,
  assets: existsSync("data/library/image-assets.json")
    ? JSON.parse(readFileSync("data/library/image-assets.json", "utf8"))
    : [],
};
writeFileSync(destination, JSON.stringify(bundle) + "\n", { mode: 0o600 });
console.log(
  JSON.stringify({
    sources: sources.length,
    sections: sections.length,
    javaBasicsQuestions: sections.filter((s) => s.sourceId === "j-basics")
      .length,
    sourceCharacters: sources.reduce((n, s) => n + s.originalCharacters, 0),
    retainedCharacters: sources.reduce((n, s) => n + s.retainedCharacters, 0),
    privateBundle: destination,
    allPinnedGitBlobsVerified: true,
    allRetainedLinesCovered: true,
  }),
);
