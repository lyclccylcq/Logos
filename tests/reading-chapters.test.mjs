import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import {
  curriculumWithFoundations,
  foundationDocument,
} from "../server/foundations.mjs";
import {
  initializeReadingLibrary,
  readingCatalog,
  readingStore,
} from "../server/reading-library.mjs";
import { readingArea } from "../shared/reading-tracks.mjs";
import {
  subjectGroups,
  studyCatalog,
  createPlan,
  planStatus,
} from "../shared/study.mjs";
import {
  markdownHeadings,
  sectionMarkdown,
} from "../shared/reading-markdown.mjs";
import { mountClient } from "./helpers/client.mjs";

const catalog = curriculumWithFoundations(readingCatalog);
catalog.progress = [];
catalog.sources = catalog.sources.map((s) => ({ ...s, available: true }));
const groups = (c, id, bank = false) =>
  subjectGroups(
    c.subjects.find((s) => s.id === id),
    c.foundations,
    c.sections,
    bank,
  );
const lessons = groups(catalog, "java");
const collection = lessons.find((g) => g.title === "集合框架");

test("topic chapters isolate the type of material and keep the complete tutorial in prerequisite order", () => {
  const seen = new Set();
  for (const subject of catalog.subjects) {
    for (const bank of [false, true]) {
      const chapters = groups(catalog, subject.id, bank);
      const keys = chapters.map((c) => c.area + "-" + c.title);
      assert.equal(new Set(keys).size, chapters.length);
      let passedTutorials = false;
      for (const chapter of chapters) {
        assert.ok(chapter.title && chapter.items.length);
        if (chapter.area !== "tutorial") passedTutorials = true;
        for (const item of chapter.items) {
          assert.equal(readingArea(item), chapter.area);
          assert.ok(!seen.has(item.id), item.id);
          if (item.kind === "foundation") {
            assert.equal(passedTutorials, false);
            assert.equal(item.chapter, chapter.title);
            for (const id of item.prerequisites)
              assert.ok(seen.has(id), id + " must precede " + item.id);
            const doc = foundationDocument(item.id);
            const headings = markdownHeadings(sectionMarkdown(doc), doc.source);
            assert.equal(headings[0].level, 2);
            assert.ok(headings.length >= 4, item.id);
          }
          seen.add(item.id);
        }
      }
    }
  }
  assert.equal(seen.size, 233 + 580);
  assert.deepEqual(
    collection.items.map((s) => s.file),
    [
      "java-collections",
      "java-list",
      "java-set",
      "java-map",
      "java-queue",
      "java-iteration",
    ],
  );
  for (const item of collection.items)
    assert.doesNotMatch(
      foundationDocument(item.id).markdown,
      /hashCode|三次签到|Integer::sum/,
    );
  assert.equal(collection.items[0].nextId, "read-foundation-java-list");
  assert.match(
    foundationDocument("read-foundation-java-hash").markdown,
    /hashCode/,
  );
  assert.match(
    foundationDocument("read-foundation-java-text").markdown,
    /不可变性/,
  );
  for (const [file, pattern] of [
    ["java-resources", /动态代理|反射|序列化/],
    ["android-input", /ViewHolder/],
    ["systems-design", /数据并行/],
    ["git-model", /reflog/],
  ])
    assert.doesNotMatch(
      foundationDocument("read-foundation-" + file).markdown,
      pattern,
    );
});

test("a tutorials-only plan skips articles between subjects and keeps earlier saved selections intact", () => {
  const data = studyCatalog(catalog),
    input = {
      subjectIds: ["java", "jvm"],
      count: 48,
      days: 5,
      tutorialsOnly: true,
    };
  const plan = createPlan(data, input, "2026-12-24");
  assert.equal(plan.ids.length, 48);
  assert.equal(plan.ids[39], "read-foundation-jvm-memory");
  assert.ok(plan.ids.every((id) => id.startsWith("read-foundation-")));
  assert.equal(createPlan(data, { ...input, count: 49 }), null);
  assert.ok(createPlan(data, { ...input, count: 49, tutorialsOnly: false }));
  const old = {
    ids: ["read-foundation-java-collections", "read-foundation-java-generics"],
    start: plan.start,
    days: 1,
  };
  assert.deepEqual(
    planStatus(data.lessons, old, plan.start).queue.map((s) => s.id),
    old.ids,
  );
});

test("the Java catalog opens a single chapter and separates source reading from tutorials", async (t) => {
  const { ui, window, find } = await mountClient(
    t,
    `
    import Catalog from "./client/reading/Catalog.jsx";
    export function render(catalog,area,chapter){
      flushSync(()=>root.render(<Catalog catalog={catalog} subjectId="java" view="path" area={area} chapter={chapter} search="" setSearch={()=>{}}/>));
    }
  `,
  );
  window.location = { hash: "" };
  ui.render(catalog);
  const buttons = () =>
    Array.from(window.document.querySelectorAll(".reading-chapters button"));
  assert.equal(window.document.querySelectorAll(".reading-lesson").length, 39);
  ui.click(buttons().find((b) => b.textContent === "集合框架"));
  const params = new URLSearchParams(window.location.hash.split("?")[1]);
  assert.equal(params.get("chapter"), "集合框架");
  ui.render(catalog, params.get("area"), params.get("chapter"));
  assert.equal(window.document.querySelectorAll(".reading-stage").length, 1);
  assert.equal(window.document.querySelectorAll(".reading-lesson").length, 6);
  assert.equal(find(".reading-lesson strong").textContent, "集合框架概览");
  ui.render(catalog, "article", null);
  assert.equal(find(".reading-lesson.is-course"), null);
  assert.equal(window.document.querySelectorAll(".reading-lesson").length, 29);
});

test("Queue renders a copyable initializer and comparable results in the reader", async (t) => {
  const { ui, find, window } = await mountClient(
    t,
    `
    import ReadingMarkdown from "./client/reading/ReadingMarkdown.jsx";
    export function render(markdown) {
      flushSync(() => root.render(
        <WorkspaceContext.Provider value={{notify(){}}}>
          <ReadingMarkdown markdown={markdown} prefix="queue" />
        </WorkspaceContext.Provider>
      ));
    }
  `,
  );
  ui.render(sectionMarkdown(foundationDocument("read-foundation-java-queue")));
  const body = find(".reading-markdown");
  assert.equal(body.querySelectorAll("pre").length, 1);
  assert.equal(
    body.querySelector("pre code").textContent.trim(),
    "Queue<Integer> q = new ArrayDeque<>();",
  );
  assert.ok(body.querySelector(".reading-copy-code"));
  const rows = Array.from(window.document.querySelectorAll("tbody tr"), (row) =>
    Array.from(row.querySelectorAll("td"), (cell) => cell.textContent),
  );
  assert.deepEqual(rows.slice(2, 4), [
    ["q.peek()", "10", "[10, 20]"],
    ["q.poll()", "10", "[20]"],
  ]);
});

test("the previous collection URL preserves notes, supports chapter search and ranks the named lesson first", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, { bundlePath: "", handbookPath: "" });
  const library = readingStore(db);
  const id = "read-foundation-java-collections";
  library.saveNote(id, "旧版笔记", 0);
  library.complete(id, true);
  const reopened = readingStore(db);
  assert.equal(reopened.section(id).chapter, "集合框架");
  assert.equal(reopened.note(id).content, "旧版笔记");
  assert.ok(
    reopened.catalog().progress.some((p) => p.id === id && p.completed),
  );
  assert.equal(
    reopened.search("hashCode", "java", "lesson")[0].file,
    "java-hash",
  );
  assert.equal(
    reopened
      .search("集合实现原理", "java", "lesson")
      .filter((item) => item.kind === "foundation").length,
    2,
  );
});

const localBundle = "data/library/repository-library.json";
test(
  "all locally installed source sections appear once and resolve within their reading type",
  {
    skip: ![
      localBundle,
      "data/library/linked-readings.json",
      "data/library/interview-handbooks.json",
    ].every((file) => existsSync(file)),
  },
  (t) => {
    const db = new DatabaseSync(":memory:");
    t.after(() => db.close());
    initializeReadingLibrary(db, { bundlePath: localBundle });
    const store = readingStore(db),
      c = store.catalog();
    const counts = {},
      seen = new Set();
    for (const s of c.subjects)
      for (const bank of [false, true]) {
        const path = groups(c, s.id, bank).flatMap((group) => group.items);
        for (const [index, item] of path.entries()) {
          const doc = store.section(item.id);
          assert.ok(doc?.markdown?.trim(), item.id);
          assert.equal(doc.previousId, path[index - 1]?.id ?? null);
          assert.equal(doc.nextId, path[index + 1]?.id ?? null);
          assert.ok(!seen.has(doc.id), item.id);
          seen.add(doc.id);
          const type = readingArea(item);
          counts[type] = (counts[type] || 0) + 1;
          if (doc.pending) {
            assert.equal(doc.id, "read-j-redis-core-1022");
            assert.match(doc.markdown, /todo/i);
            assert.equal(doc.introduction, undefined);
            assert.match(doc.notes[0].kind, /原文待补/);
          } else if (type === "article" || type === "extra") {
            assert.ok(
              doc.introduction?.definition && doc.introduction?.usage,
              item.id,
            );
            assert.equal(sectionMarkdown(doc, true), doc.markdown, item.id);
            assert.ok(sectionMarkdown(doc).endsWith(doc.markdown), item.id);
          } else assert.equal(doc.introduction, undefined, item.id);
          if (type === "bank") {
            assert.equal(doc.guide, undefined, item.id);
            assert.ok(
              c.foundations.some(
                (f) =>
                  f.subjectId === item.subjectId &&
                  f.stages.includes(item.stage),
              ),
              item.id,
            );
          }
          if (doc.guide)
            assert.equal(
              foundationDocument(doc.guide.foundationId).subjectId,
              item.subjectId,
            );
        }
      }
    assert.deepEqual(counts, {
      tutorial: 233,
      handbook: 70,
      article: 254,
      extra: 22,
      bank: 652,
    });
    assert.ok(
      groups(c, "networks", true).some((g) => g.title === "HTTP 方法与会话"),
    );
    assert.ok(
      groups(c, "agents", true).some((g) => g.title === "记忆存储与更新"),
    );
    assert.ok(
      groups(c, "database", true).some((g) => g.title === "索引设计与失效"),
    );
  },
);
