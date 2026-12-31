import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { createRequire } from "node:module";
import { unified } from "unified";
import parse from "remark-parse";
import {
  readingCatalog as catalog,
  publicReadingBundle,
  initializeReadingLibrary,
  importReadingBundle,
  readingStore,
  validateReadingBundle,
  ReadingConflict,
} from "../server/reading-library.mjs";
import {
  readingMarkdown,
  imageUrl,
  markdownHeadings,
} from "../shared/reading-markdown.mjs";
const hash = (value) => createHash("sha256").update(value).digest("hex");
const database = () => {
  const db = new DatabaseSync(":memory:");
  initializeReadingLibrary(db, { bundlePath: "" });
  return db;
};

test("curriculum retains all 80 Java questions, complete source ranges and a coherent dependency order", () => {
  assert.equal(catalog.sources.length, 77);
  assert.equal(catalog.sections.length, 580);
  const questions = catalog.sections
    .filter((s) => s.sourceId === "j-basics")
    .map((s) => s.questionNumber)
    .sort((a, b) => a - b);
  assert.deepEqual(
    questions,
    Array.from({ length: 80 }, (_, i) => i + 1),
  );
  assert.equal(
    new Set(catalog.sections.map((s) => s.id)).size,
    catalog.sections.length,
  );
  for (const subject of catalog.subjects) {
    const rows = catalog.sections
      .filter((s) => s.subjectId === subject.id)
      .sort((a, b) => a.sequence - b.sequence);
    assert.deepEqual(
      rows.map((s) => s.sequence),
      rows.map((_, i) => i + 1),
    );
    for (let i = 0; i < rows.length; i++) {
      assert.ok(subject.stages.some((stage) => stage.id === rows[i].stage));
      if (i) assert.ok(rows[i].stage >= rows[i - 1].stage);
      assert.equal(rows[i].previousId, rows[i - 1]?.id || null);
      assert.equal(rows[i].nextId, rows[i + 1]?.id || null);
    }
    const groups = rows
      .map((s) => s.topicId)
      .filter((id, i, ids) => i === 0 || id !== ids[i - 1]);
    assert.equal(
      new Set(groups).size,
      groups.length,
      "each topic is contiguous",
    );
    for (const prerequisite of subject.prerequisites)
      assert.ok(
        catalog.subjects.findIndex((s) => s.id === prerequisite) <
          catalog.subjects.indexOf(subject),
      );
  }
  for (const source of catalog.sources) {
    if (!source.sectionIds.length) continue;
    const rows = source.sectionIds.map((id) =>
      catalog.sections.find((s) => s.id === id),
    );
    assert.equal(rows[0].startLine, source.retainedRanges[0].start);
    assert.equal(rows.at(-1).endLine, source.retainedRanges[0].end);
    for (let i = 1; i < rows.length; i++)
      assert.equal(rows[i].startLine, rows[i - 1].endLine + 1);
  }
  const llm = catalog.sections
    .filter((s) => s.subjectId === "llm")
    .sort((a, b) => a.sequence - b.sequence);
  assert.equal(llm[0].sourceId, "a-tokenizer");
  assert.ok(
    llm.findIndex((s) => s.sourceId === "a-optimization") >
      llm.findIndex((s) => s.sourceId === "a-transformer"),
  );
  assert.ok(
    llm.findIndex((s) => s.sourceId === "a-alignment") >
      llm.findIndex((s) => s.sourceId === "a-sft"),
  );
  const redis = catalog.sections
    .filter((s) => s.subjectId === "redis")
    .sort((a, b) => a.sequence - b.sequence);
  assert.match(redis[0].title, /什么是Redis/);
  assert.ok(
    redis.findIndex((s) => s.sourceId === "j-redis-lock") >
      redis.findIndex((s) => s.sourceId === "j-redis-persistence"),
  );
});

test("licensed originals are unchanged, all source paragraphs and complete code blocks survive the reader split", () => {
  const bundle = publicReadingBundle();
  validateReadingBundle(bundle, { partial: true });
  assert.equal(bundle.documents.length, 16);
  for (const document of bundle.documents) {
    const source = catalog.sources.find((s) => s.id === document.id);
    const raw = readFileSync(
      new URL(
        "../content/reading-library/sources/" + source.id + ".md",
        import.meta.url,
      ),
      "utf8",
    );
    assert.equal(
      createHash("sha1")
        .update("blob " + Buffer.byteLength(raw) + "\0")
        .update(raw)
        .digest("hex"),
      source.gitBlob,
    );
    const lines = raw.match(/[^\n]*\n|[^\n]+$/g) || [];
    const selected = source.retainedRanges
      .map((range) => lines.slice(range.start - 1, range.end).join(""))
      .join("");
    assert.equal(document.markdown, selected);
    assert.equal(document.sections.map((s) => s.markdown).join(""), selected);
  }
  const cache = database();
  try {
    const store = readingStore(cache);
    assert.equal(
      store.catalog().sources.filter((s) => s.available).length,
      36 + 13,
    );
    const attention = catalog.sections.find(
      (s) => s.sourceId === "a-transformer" && /Self-Attention/.test(s.title),
    );
    assert.match(store.section(attention.id).markdown, /数学证明/);
    assert.match(store.section(attention.id).markdown, /Q = XW/);
    assert.ok(store.search("sqrt").some((s) => s.id === attention.id));
  } finally {
    cache.close();
  }
});

test("reimport is a no-op for existing content and preserves personal tables, notes and progress", () => {
  const db = database();
  try {
    db.exec(
      "CREATE TABLE user_data(content TEXT); INSERT INTO user_data VALUES ('personal record');",
    );
    let store = readingStore(db);
    const id = catalog.sections.find((s) => s.sourceId === "a-transformer").id;
    const saved = store.saveNote(id, "my full explanation", 0);
    assert.equal(saved.version, 1);
    store.complete(id, true);
    const before = db.prepare("SELECT total_changes() AS total").get().total;
    importReadingBundle(db, publicReadingBundle(), { partial: true });
    assert.equal(
      db.prepare("SELECT total_changes() AS total").get().total,
      before,
    );
    store = readingStore(db);
    assert.equal(store.note(id).content, "my full explanation");
    assert.ok(store.catalog().progress.some((p) => p.id === id && p.completed));
    assert.equal(
      db.prepare("SELECT content FROM user_data").get().content,
      "personal record",
    );
    assert.throws(
      () => store.saveNote(id, "stale overwrite", 0),
      ReadingConflict,
    );
    assert.equal(store.note(id).content, "my full explanation");
    const invalid = publicReadingBundle();
    invalid.documents[0].sections[0].markdown += "lost context";
    assert.throws(
      () => importReadingBundle(db, invalid, { partial: true }),
      /complete body coverage/,
    );
    assert.equal(store.note(id).content, "my full explanation");
    assert.equal(store.export().notes[0].content, "my full explanation");
  } finally {
    db.close();
  }
});

test("private images require valid bytes and resolve escaped Chinese and parenthesized filenames", () => {
  const db = database();
  try {
    const bundle = publicReadingBundle();
    const url = "https://example.com/![图片](name).png";
    const normalized = new URL(url).href;
    const bytes = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jN1sAAAAASUVORK5CYII=",
      "base64",
    );
    const asset = {
      id: hash(normalized),
      url: normalized,
      mime: "image/png",
      base64: bytes.toString("base64"),
      sha256: hash(bytes),
    };
    bundle.assets = [asset];
    importReadingBundle(db, bundle, { partial: true });
    const store = readingStore(db);
    assert.equal(store.image(normalized).mime, "image/png");
    assert.equal(
      store.image(normalized.replace("[", "%5B").replace("]", "%5D")).mime,
      "image/png",
    );
    assert.equal(store.image("https://unregistered.example/x.png"), null);
    const invalid = publicReadingBundle();
    const wrong = Buffer.from('<svg onload="alert(1)"></svg>');
    invalid.assets = [
      { ...asset, base64: wrong.toString("base64"), sha256: hash(wrong) },
    ];
    assert.throws(
      () => validateReadingBundle(invalid, { partial: true }),
      /asset format/,
    );
  } finally {
    db.close();
  }
});

test("presentation retains fenced source code and correctly parses HTML images with complex URLs", () => {
  const code = '```java\nString text = "<img src=\"example\">";\n```';
  assert.equal(readingMarkdown(code), code);
  assert.equal(readingMarkdown("`List<T>`"), "`List<T>`");
  assert.equal(
    readingMarkdown('``Consumer<T>\nString s = "<img>";``'),
    '``Consumer<T>\nString s = "<img>";``',
  );
  assert.equal(readingMarkdown("    List<T> values;"), "    List<T> values;");
  assert.equal(readingMarkdown("$<T>$"), "$<T>$");
  assert.equal(markdownHeadings("## Stream<String>")[0].text, "Stream<String>");
  assert.equal(
    readingMarkdown("Consumer<T> and Stream<String>"),
    "Consumer&lt;T&gt; and Stream&lt;String&gt;",
  );
  const source = {
    repository: "owner/repo",
    commit: "a".repeat(40),
    path: "docs/article.md",
  };
  const converted = readingMarkdown(
    '<div><img src="https://example.com/![图片](name).png" alt="架构图"></div>',
  );
  const tree = unified().use(parse).parse(converted);
  const image = tree.children[0].children.find((n) => n.type === "image");
  assert.equal(image.alt, "架构图");
  assert.equal(
    imageUrl(image.url, source),
    "https://example.com/![%E5%9B%BE%E7%89%87](name).png",
  );
  assert.equal(imageUrl("javascript:alert(1)", source), "");
});

test("reader renders tables and mathematics while excluding active HTML and unsafe links", async () => {
  const result = await build({
    stdin: {
      contents: `import React from 'react';import{renderToStaticMarkup}from'react-dom/server';import ReadingMarkdown from './client/reading/ReadingMarkdown.jsx';import{Reader}from'./client/reading/Reader.jsx';import{WorkspaceContext}from'./client/context.jsx';export function render(markdown){return renderToStaticMarkup(<WorkspaceContext.Provider value={{notify:()=>{}}}><ReadingMarkdown markdown={markdown} source={{repository:'owner/repo',commit:'a'.repeat(40),path:'readme.md',url:'https://github.com/owner/repo/blob/main/readme.md'}}/></WorkspaceContext.Provider>);}export function initialRoute(id,catalog){return renderToStaticMarkup(<Reader id={id} catalog={catalog} onProgress={()=>{}}/>);}`,
      resolveDir: process.cwd(),
      loader: "jsx",
    },
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    jsx: "automatic",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".css": "empty" },
  });
  const compiled = { exports: {} };
  new Function("require", "module", "exports", result.outputFiles[0].text)(
    createRequire(import.meta.url),
    compiled,
    compiled.exports,
  );
  const module = compiled.exports;
  assert.match(
    module.initialRoute("source-j-basics", { ...catalog, progress: [] }),
    /正在读取完整正文/,
  );
  assert.match(
    module.initialRoute(catalog.sections[0].id, { ...catalog, progress: [] }),
    /正在读取完整正文/,
  );
  const html = module.render(
    '| left | right |\n| --- | --- |\n| a | b |\n\n$$QK^T/\\sqrt{d_k}$$\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert(1))\n\n<img src="javascript:alert(1)" onerror="alert(1)" alt="x"/>',
  );
  const generics = module.render("Consumer<T> and `List<T>`");
  assert.match(generics, /Consumer&lt;T&gt;/);
  assert.match(generics, /<code[^>]*>List&lt;T&gt;<\/code>/);
  assert.doesNotMatch(generics, /&amp;lt;/);
  assert.match(html, /reading-table-scroll/);
  assert.match(html, /class="katex/);
  assert.doesNotMatch(html, /<script|onerror=|href="javascript:/i);
});
