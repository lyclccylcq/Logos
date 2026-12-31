import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { existsSync, readFileSync } from "node:fs";
import { selectSections } from "../scripts/prepare-interview-handbooks.mjs";
import {
  concepts,
  questions,
} from "../content/reading-library/handbooks/plan.mjs";
import {
  handbookId,
  verifyHandbooks,
  withHandbooks,
} from "../server/handbooks.mjs";
import {
  initializeReadingLibrary,
  importReadingBundle,
  readingCatalog,
  readingStore,
} from "../server/reading-library.mjs";
import { communityLibrary } from "../server/community-library.mjs";
import { studyCatalog } from "../shared/study.mjs";
import {
  markdownHeadings,
  sectionMarkdown,
} from "../shared/reading-markdown.mjs";
import { handbookGuide } from "../content/foundations/handbook-guides.mjs";
import { foundationDocument } from "../server/foundations.mjs";

test("all handbook introductions follow the pinned source blocks, outside the original reading", () => {
  const bodies = new Set();
  for (const [name, rows] of Object.entries(concepts)) {
    for (const [startLine] of rows) {
      const part = {
        kind: "handbook",
        sourceId: "hb-" + name,
        startLine,
        markdown: "### Original\n\nUnchanged text",
      };
      const guide = handbookGuide(part);
      assert.ok(
        guide && foundationDocument(guide.foundationId),
        name + startLine,
      );
      bodies.add(guide.definition);
      const lesson = { ...part, guide };
      const single = sectionMarkdown(lesson);
      assert.ok(
        single.includes(guide.definition) &&
          single.indexOf(guide.definition) < single.indexOf(guide.usage) &&
          single.indexOf(guide.usage) < single.indexOf(part.markdown),
      );
      assert.ok(single.includes("#/library/" + guide.foundationId));
      assert.deepEqual(
        markdownHeadings(single).map((h) => h.text),
        ["概念与用法 · " + guide.title, "手册原文", "Original"],
      );
      assert.equal(sectionMarkdown(lesson, true), part.markdown);
      assert.equal(
        handbookGuide({ ...part, kind: "handbook-question" }),
        undefined,
      );
    }
  }
  assert.equal(bodies.size, 70);
});

const hash = (s) => createHash("sha256").update(s).digest("hex");
const setup = (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, { bundlePath: "", handbookPath: "" });
  return db;
};

test("selection keeps explanations and skips whole projects and embedded exercises", () => {
  const rows = Array.from({ length: 163 }, (_, i) => ({
    i,
    title: "Test " + i,
    anchor: "block" + i,
    md: "[" + i + "]\n",
  }));
  const { sections, excludedRanges } = selectSections("graph", rows);
  const text = sections.map((s) => s.markdown).join("");
  for (const i of [13, 27, 38, 60, 64, 71, 82, 116, 159])
    assert.ok(text.includes("[" + i + "]"));
  for (const i of [30, 52, 70, 80, 89, 100, 124, 134, 136, 142, 160])
    assert.ok(excludedRanges.some((r) => r.start <= i && i <= r.end));
  assert.equal(Object.values(concepts).flat().length, 70);
  const sets = Object.values(questions).map((groups) =>
    groups.flatMap(([, , starts]) => starts),
  );
  for (const set of sets) assert.equal(new Set(set).size, set.length);
  assert.equal(sets.flat().length, 348);
});

test("questions stop before an excluded project and keep their original heading in the full reader", () => {
  const starts = new Set(questions.llm.flatMap(([, , list]) => list));
  const rows = Array.from({ length: 582 }, (_, i) => {
    const heading = starts.has(i) || i === 378;
    return {
      i,
      title: heading ? "Question " + i : undefined,
      anchor: "block" + i,
      md: heading ? "## Question " + i + "\n\n" : "Answer " + i + "\n",
    };
  });
  const { sections, excludedRanges } = selectSections("llm", rows);
  const part = sections.find((s) => s.startLine === 373);
  assert.equal(part.endLine, 377);
  assert.ok(excludedRanges.some((r) => r.start === 378 && r.end === 517));
  assert.match(sectionMarkdown(part), /^Answer 374/);
  assert.match(sectionMarkdown(part, true), /^## Question 373/);
  assert.equal(sectionMarkdown({ ...part, kind: "handbook" }), part.markdown);
});

test("only pinned catalogs and image inventories pass, even with rewritten checksums", (t) => {
  const db = setup(t);
  const before = readingStore(db).catalog();
  assert.equal(before.sections.length, readingCatalog.sections.length + 40);
  const asset = { id: "image", sha256: "bytes", mime: "image/png" };
  const catalog = { id: handbookId, images: [asset] };
  const pin = hash(JSON.stringify(catalog));
  const bundle = {
    id: handbookId,
    catalog,
    catalogSha256: pin,
    assets: [{ ...asset }],
  };
  verifyHandbooks(bundle, pin);
  assert.throws(
    () => verifyHandbooks({ ...bundle, assets: [] }, pin),
    /manifest/,
  );
  assert.throws(
    () =>
      verifyHandbooks(
        { ...bundle, assets: [{ ...asset, sha256: "other" }] },
        pin,
      ),
    /manifest/,
  );
  assert.throws(() => importReadingBundle(db, bundle), /catalog/);
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM reading_handbooks").get().n,
    0,
  );
  assert.deepEqual(readingStore(db).catalog(), before);
});

test("a private catalog adds existing subject categories once without changing the public course", (t) => {
  const db = setup(t);
  const extra = {
    subjects: [],
    sources: [],
    topics: [],
    series: [],
    coverage: [],
    sections: ["java", "networks", "networks"].map((subjectId, i) => ({
      id: "example-" + i,
      subjectId,
      stage: 1,
      sequence: 1,
    })),
  };
  const base = withHandbooks(readingCatalog, extra);
  const catalog = communityLibrary(db, base).current();
  assert.equal(catalog.subjects.filter((s) => s.id === "networks").length, 1);
  assert.equal(
    catalog.sections.find((s) => s.id === "example-1").nextId,
    "example-2",
  );
  assert.equal(
    catalog.sections
      .filter((s) => s.subjectId === "java" && s.stage === 1)
      .sort((a, b) => a.sequence - b.sequence)
      .at(-1).id,
    "example-0",
  );
  assert.equal(withHandbooks(readingCatalog, null), readingCatalog);
  assert.equal(
    readingCatalog.sections.some((s) => s.id === "example-0"),
    false,
  );
});

const path = "data/library/interview-handbooks.json";
test(
  "local private archive imports atomically, remains readable after restart and preserves personal data",
  { skip: !existsSync(path) },
  (t) => {
    const bundle = JSON.parse(readFileSync(path, "utf8"));
    const db = setup(t);
    let store = readingStore(db);
    const old = readingCatalog.sections[0].id;
    store.saveNote(old, "old note", 0);
    store.complete(old, true);
    const before = db.prepare("SELECT content FROM reading_meta").get().content;
    const { documents, sections, assets } = importReadingBundle(db, bundle);
    assert.deepEqual([documents, sections, assets], [9, 418, 266]);
    const hashes = new Set(readingCatalog.sections.map((s) => s.sha256));
    for (const part of bundle.catalog.sections) {
      assert.ok(!hashes.has(part.sha256), "duplicate body " + part.id);
      hashes.add(part.sha256);
    }
    store = readingStore(db);
    const fresh = bundle.catalog.sections[0].id;
    store.saveNote(fresh, "new note", 0);
    store.complete(fresh, true);
    const changes = () => db.prepare("SELECT total_changes() AS n").get().n;
    const count = changes();
    importReadingBundle(db, bundle);
    assert.equal(changes(), count);
    initializeReadingLibrary(db, { bundlePath: "", handbookPath: "" });
    store = readingStore(db);
    const catalog = store.catalog();
    assert.equal(
      db.prepare("SELECT content FROM reading_meta").get().content,
      before,
    );
    for (const [id, note] of [
      [old, "old note"],
      [fresh, "new note"],
    ]) {
      assert.equal(store.note(id).content, note);
      assert.ok(catalog.progress.some((p) => p.id === id && p.completed));
    }
    const { lessons, questions } = studyCatalog(catalog);
    const isHandbook = (s) => s.id.startsWith("read-hb-");
    const courses = lessons.filter(isHandbook);
    const bank = questions.filter(isHandbook);
    assert.equal(courses.length, 70);
    assert.equal(bank.length, 348);
    assert.equal(courses.length + bank.length, sections);
    for (const item of courses)
      assert.ok(store.section(item.id).guide, item.id);
    assert.ok(
      store
        .search("先把文档分块并建立索引", "rag", "lesson")
        .some((item) => item.sourceId === "hb-rag" && item.startLine === 3),
    );
    assert.deepEqual(store.search("先把文档分块并建立索引", "rag", "bank"), []);
    const examples = courses.map((s) => store.section(s.id).example);
    assert.equal(new Set(examples.map((e) => e[0])).size, 70);
    for (const pair of examples)
      assert.ok(
        pair.length === 2 &&
          pair.every((x) => x.trim().length > 3 && x.length < 150),
      );
    for (const item of bank) {
      assert.equal(store.section(item.id).example, undefined);
      assert.equal(store.section(item.id).guide, undefined);
    }
    assert.ok(
      store
        .search("Harness", "agents")
        .some((s) => s.sourceId === "hb-harness"),
    );
    for (const source of bundle.catalog.sources) {
      const article = store.document(source.id);
      assert.equal(
        hash(article.sections.map((s) => s.markdown).join("")),
        source.bodySha256,
      );
      assert.doesNotMatch(
        article.sections.map((s) => s.markdown).join(""),
        /手把手|实战项目|编码实战|完整项目|智能化云盘|环境搭建步骤|\(cid:\d+\)/,
      );
      for (const section of article.sections) {
        assert.equal(section.guide, undefined);
        assert.ok(Number.isInteger(section.codeBlocks));
        assert.equal(hash(store.section(section.id).markdown), section.sha256);
        const next = section.nextId && store.section(section.nextId);
        if (next) assert.equal(next.previousId, section.id);
      }
    }
    for (const asset of bundle.assets)
      assert.equal(hash(store.image(asset.url).content), asset.sha256);
    bundle.documents.at(-1).sections.at(-1).markdown += "modified";
    assert.throws(() => importReadingBundle(db, bundle), /coverage/);
    assert.equal(store.note(fresh).content, "new note");
  },
);
