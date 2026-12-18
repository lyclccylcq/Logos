import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { handbookNotes } from "../content/reading-library/handbooks/annotations.mjs";
import {
  concepts,
  questions,
  cuts,
} from "../content/reading-library/handbooks/plan.mjs";
import { additionalSubjects } from "../server/community-library.mjs";
import { combinedReadingCatalog } from "../server/reading-catalog.mjs";
import { validateReadingBundle } from "../server/reading-library.mjs";
import { handbookId, verifyHandbooks } from "../server/handbooks.mjs";

const hash = (s) => createHash("sha256").update(s).digest("hex");
const subjects = [
  [
    "python",
    "Python 语言与并发",
    ["对象与语言机制", "进程、线程与协程", "性能分析与接口机制"],
    [],
  ],
  [
    "spring",
    "Spring 框架",
    ["容器与依赖注入", "生命周期与自动配置", "声明式事务"],
    ["java"],
  ],
].map(([id, title, names, prerequisites]) => ({
  id,
  title,
  prerequisites,
  description: names.join("、") + "的基础知识与面试问答。",
  stages: names.map((title, i) => ({ id: i + 1, title, description: title })),
}));
const domains = [
  ...combinedReadingCatalog.subjects,
  ...additionalSubjects,
  ...subjects,
];

function boundaries(key, row) {
  if (key === "java") return row.title || row.type === "chapter";
  if (key === "llm") return row.title;
  // The interview collection switches from H3 questions to H1 and then H2.
  if (row.i < 1803) return /^heading[123]$/.test(row.type);
  if (row.i < 2194) return row.type === "heading1" || row.i === 2160;
  return /^heading[12]$/.test(row.type) || row.i === 2388;
}

export function selectSections(key, rows) {
  const order =
    concepts[key] ||
    questions[key].flatMap(([domain, stage, starts]) =>
      starts.map((first) => {
        const next = rows.find((r) => r.i > first && boundaries(key, r));
        return [first, (next?.i ?? rows.at(-1).i + 1) - 1, domain, stage];
      }),
    );
  const used = new Set();
  const sections = order.map(([start, end, subjectId, stage, label], index) => {
    const subject = domains.find((s) => s.id === subjectId);
    const level = subject?.stages.find((s) => s.id === stage);
    const selected = rows.filter(
      (r) =>
        r.i >= start &&
        r.i <= end &&
        !cuts[key]?.some(([a, b]) => a <= r.i && r.i <= b),
    );
    const first = selected[0];
    const title =
      key === "interview" && start === 8
        ? "Agent 的定义与核心能力"
        : key === "interview" && start === 15
          ? "Agent 与大语言模型的区别"
          : label || first?.title;
    if (!level || !title || first?.i !== start || end > rows.at(-1).i)
      throw new Error("Invalid selection " + key + " " + start);
    for (const r of selected) {
      if (used.has(r.i))
        throw new Error("Overlapping selection " + key + " " + r.i);
      used.add(r.i);
    }
    const markdown = selected.map((r) => r.md).join("");
    if (!markdown.trim() || !selected.slice(1).some((r) => r.md.trim()))
      throw new Error("Missing body " + key + " " + start);
    const sourceId = "hb-" + key;
    const id =
      "read-" + sourceId + "-" + hash(first.anchor || title).slice(0, 14);
    const topicId = "topic-" + sourceId + "-" + subjectId + "-" + stage;
    const last = selected.findLast((r) => r.md);
    const location = first.page
      ? { startPage: first.page, endPage: last.page }
      : { anchor: first.anchor };
    return {
      id,
      sourceId,
      title,
      subjectId,
      stage,
      topicId,
      topicTitle: level.title,
      kind: concepts[key] ? "handbook" : "handbook-question",
      startLine: start,
      endLine: end,
      ...location,
      sequence: index + 1,
      characters: markdown.length,
      codeBlocks: (markdown.match(/^`{3,}/gm) || []).length / 2,
      notes: handbookNotes[key]?.[start] ? [handbookNotes[key][start]] : [],
      sha256: hash(markdown),
      markdown,
    };
  });
  const excludedRanges = [];
  for (const r of rows) {
    if (used.has(r.i)) continue;
    const last = excludedRanges.at(-1);
    if (last?.end === r.i - 1) last.end = r.i;
    else excludedRanges.push({ start: r.i, end: r.i });
  }
  return { sections, excludedRanges };
}

export function prepareHandbooks(input, readImage) {
  const version = "2026-12-18";
  const catalog = {
    id: handbookId,
    version,
    subjects,
    sources: [],
    sections: [],
    topics: [],
    series: [],
    coverage: [],
    images: [],
  };
  const documents = [],
    assets = [];
  const expected = [...Object.keys(concepts), ...Object.keys(questions)];
  if (input.sources.length !== expected.length) throw new Error("Source count");
  const images = new Set();
  for (const key of expected) {
    const src = input.sources.find((s) => s.key === key);
    if (
      !src ||
      !/^https:\/\/[a-z0-9-]+\.feishu\.cn\/wiki\/[a-zA-Z0-9]+$/.test(src.url) ||
      src.rows.some((r, i) => r.i !== i + (key === "java" ? 0 : 2))
    )
      throw new Error("Invalid snapshot " + key);
    const id = "hb-" + key;
    const { sections, excludedRanges } = selectSections(key, src.rows);
    // Learning order and original source order are independent.
    const original = [...sections].sort((a, b) => a.startLine - b.startLine);
    const markdown = original.map((r) => r.markdown).join("");
    const bodySha256 = hash(markdown);
    const repository = "小滴课堂 · 飞书资料";
    catalog.sources.push({
      id,
      title: src.title,
      originalTitle: src.originalTitle,
      repository,
      kind: "handbook",
      url: src.url,
      rights: "私有学习资料 · 请勿转载",
      reviewedAt: version,
      sha256: src.sha256,
      bodySha256,
      retainedCharacters: markdown.length,
      excludedRanges,
      sectionIds: original.map((s) => s.id),
    });
    catalog.coverage.push({
      sourceId: id,
      title: src.title,
      repository,
      url: src.url,
      status: "handbook",
      reason: "选录基础知识与技术面试问答，排除实战教程和工程项目。",
    });
    for (const { markdown, ...meta } of sections) {
      catalog.sections.push(meta);
      for (const match of markdown.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
        const url = match[1];
        if (images.has(url)) continue;
        const path = input.files[url];
        if (
          !url.startsWith(src.url + "#") ||
          !/^[a-z]+\/[\w-]+\.(png|jpeg|gif|webp)$/.test(path)
        )
          throw new Error("Missing local image in " + meta.id);
        const bytes = readImage(path);
        const info = {
          id: hash(url),
          mime: "image/" + path.split(".").at(-1),
          sha256: hash(bytes),
        };
        catalog.images.push(info);
        assets.push({ ...info, url, base64: bytes.toString("base64") });
        images.add(url);
      }
    }
    documents.push({
      id,
      rawSha256: src.sha256,
      bodySha256,
      markdown,
      sections: original.map(({ id, markdown }) => ({ id, markdown })),
    });
  }
  if (
    new Set(catalog.sections.map((s) => s.id)).size !== catalog.sections.length
  )
    throw new Error("Duplicate section identifier");
  for (const [id, parts] of Object.entries(
    Object.groupBy(catalog.sections, (s) => s.topicId),
  )) {
    const { subjectId, stage, topicTitle } = parts[0];
    catalog.topics.push({
      id,
      subjectId,
      stage,
      title: topicTitle,
      sectionIds: parts.map((r) => r.id),
    });
  }
  catalog.series.push({
    id: handbookId,
    title: "AI 与后端基础知识和面试题",
    description: "先读模型、检索与智能体的基础概念，再按领域复习技术问答。",
    sourceIds: catalog.sources.map((s) => s.id),
  });
  const bundle = {
    id: handbookId,
    version,
    catalog,
    catalogSha256: hash(JSON.stringify(catalog)),
    documents,
    assets,
  };
  validateReadingBundle(bundle, { sourceCatalog: catalog });
  return bundle;
}

if (import.meta.main) {
  const root = resolve("data/imports/handbooks");
  const dest = resolve("data/library/interview-handbooks.json");
  const bundle = prepareHandbooks(
    JSON.parse(readFileSync(join(root, "normalized.json"), "utf8")),
    (path) => readFileSync(join(root, path)),
  );
  console.table(
    bundle.catalog.sources.map((s) => ({
      id: s.id,
      sections: s.sectionIds.length,
      characters: s.retainedCharacters,
    })),
  );
  console.log(
    bundle.catalogSha256,
    bundle.catalog.sections.length,
    bundle.assets.length,
  );
  if (process.argv.includes("--write")) {
    verifyHandbooks(bundle);
    mkdirSync(dirname(dest), { recursive: true, mode: 0o700 });
    const tmp = dest + "." + process.pid;
    writeFileSync(tmp, JSON.stringify(bundle), { flag: "wx", mode: 0o600 });
    renameSync(tmp, dest);
  }
}
