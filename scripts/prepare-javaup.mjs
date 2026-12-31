// Build only under ignored data/library. Never copy source text into client assets.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, basename } from "node:path";
import {
  chapters,
  modules,
  repository,
  snapshot,
} from "../content/reading-library/javaup/plan.mjs";
import {
  foundationDocument,
  foundationMetadata,
} from "../server/foundations.mjs";
import { javaUpId } from "../server/javaup.mjs";

const [, , repo, cache] = process.argv;
assert(repo && cache, "Expected a pinned checkout and private image cache");
const output = resolve("data/library/javaup.json");
const git = (...args) =>
  execFileSync("git", args, { cwd: repo, maxBuffer: 8e6 }).toString();
assert.equal(git("rev-parse", "HEAD").trim(), snapshot);
const files = new Map(
  git("ls-tree", "-rz", snapshot)
    .split("\0")
    .filter(Boolean)
    .map((row) => {
      const [header, path] = row.split("\t");
      return [path, header.split(" ")[2]];
    }),
);
const sha = (raw) => createHash("sha256").update(raw).digest("hex");
function pinned(path) {
  const raw = readFileSync(resolve(repo, path));
  const blob = createHash("sha1")
    .update("blob " + raw.length + "\0")
    .update(raw)
    .digest("hex");
  assert.equal(blob, files.get(path), path);
  return raw;
}
assert.deepEqual(
  pinned("LICENSE"),
  readFileSync("content/reading-library/javaup/LICENSE"),
);
const paths = [...files.keys()]
  .filter(
    (p) =>
      p.startsWith("docs/") &&
      p.endsWith(".md") &&
      Object.hasOwn(modules, p.slice(5, 7)),
  )
  .sort();
const documents = [],
  sections = [],
  sources = [],
  coverage = [],
  assets = [],
  topics = [];
const reviewedAt = "2026-12-31";
const seen = new Set();
const origin = "https://github.com/" + repository + "/blob/" + snapshot + "/";
const rawRoot =
  "https://raw.githubusercontent.com/" +
  repository +
  "/" +
  snapshot +
  "/static";
const courseMap = new Map(foundationMetadata.map((x) => [x.file, x]));
let charts = 0,
  uml = 0,
  questions = 0;
function asset(url, bytes) {
  const mime =
    bytes[0] === 137
      ? "image/png"
      : bytes[0] === 255
        ? "image/jpeg"
        : "image/webp";
  if (!assets.some((a) => a.url === url))
    assets.push({
      id: sha(url),
      url,
      mime,
      sha256: sha(bytes),
      base64: bytes.toString("base64"),
    });
}
for (const [folder, chapter, prefix, targets] of chapters) {
  const rows = paths.filter((p) => p.split("/")[2] === folder);
  const lessons = targets
    .split(" ")
    .map((s) => (s.includes("-") ? s : prefix + "-" + s));
  assert.equal(rows.length, lessons.length, folder);
  const primary = courseMap.get(lessons[0]);
  const subjectId =
    {
      "03-面试题速刷手册": "llm",
      "10-SpringAI详细解析": "agents",
      "28-Netty": "networks",
      "30-Tomcat": "spring",
      "10-设计模式": "engineering",
      "30-方案设计": "distributed",
    }[folder] || primary.subjectId;
  const module = rows[0].slice(5, 7);
  const topic = {
    id: "topic-up-" + module + "-" + folder.slice(0, 2),
    title: chapter,
    subjectId,
    stage: 1,
    order: topics.length + 1,
    sectionIds: [],
  };
  topics.push(topic);
  for (const [index, path] of rows.entries()) {
    const markdown = pinned(path).toString("utf8");
    const sample = /^<PaidCTA \/>\s*$/m.test(markdown);
    assert.equal(
      sample,
      /^sidebar_class_name: has-paid-badge$/m.test(markdown),
      path,
    );
    const slug = markdown.match(/^slug: (\/[-a-zA-Z0-9_/]+)$/m)[1];
    const title = markdown.match(/^sidebar_label: "(.+)"$/m)[1];
    const id = "javaup-" + slug.slice(1).replaceAll("/", "-"),
      sectionId = "read-" + id;
    assert(!seen.has(id) && sectionId.length < 140, id);
    seen.add(id);
    const url = new URL(origin + path).href;
    const course = courseMap.get(lessons[index]);
    assert(course, lessons[index]);
    const heading = foundationDocument(course.id).markdown.match(
      /^## (.+)$/m,
    )[1];
    const bank =
      folder === "36-Agent面经系列" ||
      (folder === "03-面试题速刷手册" && index > 0 && index < 10);
    const count = bank
      ? [...markdown.matchAll(/^### (?:Q\d+|\d+\.)/gm)].length
      : 0;
    questions += count;
    const group =
      path.split("/").length > 4
        ? path.split("/")[3].replace(/^\d+-/, "")
        : undefined;
    const hash = sha(markdown);
    const endLine = markdown.trimEnd().split("\n").length;
    const chartCount = (markdown.match(/^`{3}mermaid/gm) || []).length;
    charts += chartCount;
    let diagram = 0;
    for (const block of markdown.matchAll(
      /^`{3}plantuml[^\n]*\n([\s\S]+?)^`{3}[ \t]*$/gm,
    )) {
      const png = readFileSync(resolve(cache, sha(block[1]) + ".png"));
      asset(url + "#plantuml-" + ++diagram, png);
      uml++;
    }
    for (const match of markdown.matchAll(
      /(?:<img [^>\n]*?src="|!\[[^\]\n]*\]\()([^")\n]+)/g,
    )) {
      const src = match[1];
      if (src.startsWith("/img/"))
        asset(new URL(rawRoot + src).href, pinned("static" + src));
      if (src.startsWith("https://multimedia-javaup.cn/"))
        asset(src, readFileSync(resolve(cache, basename(src))));
    }
    const chars = markdown.length;
    const seq = sections.length + 1;
    const notes = [];
    if (path.endsWith("10.MySQL死锁问题分析与解决.md"))
      notes.push({
        kind: "Logos · 图解显示说明",
        text: "锁持有时间对比图沿用原文秒数。绘制时将起点写为秒数，时长保留单位，原始图代码可展开核对。",
      });
    const section = {
      id: sectionId,
      kind: "javaup",
      sourceId: id,
      subjectId,
      stage: 1,
      track: bank ? "bank" : "lesson",
      title,
      topicId: topic.id,
      topicTitle: chapter,
      module,
      moduleTitle: modules[module],
      chapter,
      group,
      slug,
      upOrder: seq,
      sequence: seq,
      order: seq,
      prerequisites: [course.id],
      preparation: { id: course.id, heading },
      startLine: 1,
      endLine,
      characters: chars,
      sha256: hash,
      ...(sample && { sample }),
      ...(count && { questionCount: count }),
      ...((diagram || chartCount) && { diagramCount: diagram + chartCount }),
      notes,
    };
    sections.push(section);
    topic.sectionIds.push(sectionId);
    sources.push({
      id,
      kind: "javaup",
      subjectId,
      title,
      url,
      path,
      commit: snapshot,
      repository,
      reviewedAt,
      gitBlob: files.get(path),
      ...(sample && { sample }),
      sha256: hash,
      bodySha256: hash,
      retainedCharacters: chars,
      retainedRanges: [{ start: 1, end: endLine }],
      excludedRanges: [],
      sectionIds: [sectionId],
      rights: "码力全开 · JavaUp · Copyright 2023 shining-stars-l · Apache-2.0",
    });
    documents.push({
      id,
      rawSha256: hash,
      bodySha256: hash,
      markdown,
      sections: [{ id: sectionId, markdown }],
    });
    coverage.push({
      title,
      url,
      repository,
      sourceId: id,
      status: sample ? "sample" : "full",
      reason: sample
        ? "作者只在公开仓库提供了试读内容。保留全部公开段落，不补写未公开部分。"
        : "公开原文完整收录，含文档头、代码、图表与案例。",
    });
  }
}
assert.equal(paths.length, 495);
assert.equal(documents.length, paths.length);
assert.equal(sources.filter((s) => s.sample).length, 74);
assert.equal(questions, 191);
assert.equal(uml, 167);
assert.equal(charts, 1932);
assert.equal(assets.length, 217);
const series = Object.entries(modules).map(([module, name]) => ({
  id: "javaup-" + module,
  title: "JavaUp · " + name,
  description:
    "码力全开 · " + (module === "56" ? "AI 大模型面试详解" : "超级八股文"),
  sourceIds: sections.filter((s) => s.module === module).map((s) => s.sourceId),
}));
const catalog = {
  id: javaUpId,
  version: snapshot,
  subjects: [],
  sections,
  sources,
  topics,
  coverage,
  series,
  images: assets.map(({ base64, ...rest }) => rest),
};
const catalogSha256 = sha(JSON.stringify(catalog));
mkdirSync(resolve("data/library"), { recursive: true });
writeFileSync(
  output,
  JSON.stringify({
    id: javaUpId,
    version: snapshot,
    catalogSha256,
    catalog,
    documents,
    assets,
  }),
  { mode: 0o600 },
);
console.log({
  catalogSha256,
  documents: documents.length,
  chapters: topics.length,
  questions,
  charts,
  uml,
  images: assets.length,
  bytes: documents.reduce((n, d) => n + Buffer.byteLength(d.markdown), 0),
});
