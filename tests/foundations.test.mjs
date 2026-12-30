import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import {
  foundationMetadata,
  foundationDocument,
} from "../server/foundations.mjs";
import {
  readingCatalog,
  initializeReadingLibrary,
  readingStore,
} from "../server/reading-library.mjs";

test("foundations start with a principle, teach its use and keep a separate practice question and sources", () => {
  assert.equal(foundationMetadata.length, 243);
  const ids = new Set();
  for (const item of foundationMetadata) {
    assert.ok(!ids.has(item.id));
    ids.add(item.id);
    for (const prerequisite of item.prerequisites)
      assert.ok(
        ids.has(prerequisite),
        "prerequisite must already exist: " + prerequisite,
      );
    const { markdown, example } = foundationDocument(item.id);
    assert.equal(example.length, 2, item.id);
    for (const sentence of example)
      assert.ok(sentence.trim().length > 3 && sentence.length < 150, item.id);
    const [title, principle, ...sections] = markdown.trim().split(/^## /m);
    assert.equal(title.trim(), "# " + item.title);
    assert.match(principle, /^基本原理\n\n\S.+。/u, item.id);
    const references = sections.pop();
    assert.match(references, /^延伸核对\n\n[\s\S]*\]\(https?:\/\//, item.id);
    assert.ok(sections.length >= 2, item.id);
    for (const section of sections) {
      assert.match(section, /^.+\n\n\S/, item.id);
    }
    assert.doesNotMatch(
      markdown,
      /^\*\*(小案例 · |回到)|^### 示例 · |^## 自检与推演/m,
      item.id,
    );
    assert.ok(item.concepts.length >= 3);
  }
  for (const subject of readingCatalog.subjects)
    for (const stage of subject.stages) {
      assert.ok(
        foundationMetadata.some(
          (item) =>
            item.subjectId === subject.id && item.stages.includes(stage.id),
        ),
        subject.id + ":" + stage.id,
      );
    }
  const memory = foundationDocument("read-foundation-jvm-memory").markdown;
  assert.match(memory, /后进先出/);
  assert.match(memory, /操作数栈/);
  assert.match(memory, /mainExample/);
});

test("method lookup prioritizes the Queue lesson and preserves its notes, position and progress", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, { bundlePath: "", handbookPath: "" });
  const store = readingStore(db);
  assert.equal(
    store.search("单向链表", "java", "lesson")[0].file,
    "java-list-storage",
  );
  assert.equal(
    store.search("hasNext", "java", "lesson")[0].file,
    "java-iteration",
  );
  const id = "read-foundation-java-queue";
  store.saveNote(id, "旧笔记", 0);
  store.complete(id, true);
  const reopened = readingStore(db);
  const queue = reopened.section(id);
  assert.equal(queue.previousId, "read-foundation-java-map");
  assert.equal(queue.nextId, "read-foundation-java-iteration");
  assert.doesNotMatch(queue.summary + queue.example.join(""), /打包|小票/);
  for (const method of ["offer", "peek", "POLL", "poll()"]) {
    assert.equal(reopened.search(method, "java", "lesson")[0].id, id, method);
    assert.ok(
      !reopened.search(method, "java", "bank").some((row) => row.id === id),
    );
  }
  assert.equal(reopened.note(id).content, "旧笔记");
  assert.ok(
    reopened.catalog().progress.some((p) => p.id === id && p.completed),
  );
});

test("foundation reading, body search, notes and explicit progress coexist with unchanged repository originals", () => {
  const db = new DatabaseSync(":memory:");
  initializeReadingLibrary(db, { bundlePath: "" });
  const store = readingStore(db),
    catalog = store.catalog();
  const id = "read-foundation-jvm-memory";
  assert.equal(catalog.sections.length, 580 + 40);
  assert.equal(catalog.foundations.length, 243);
  assert.equal(store.hasSection(id), true);
  assert.match(store.section(id).markdown, /后进先出/);
  assert.ok(store.search("栈帧", "jvm").some((item) => item.id === id));
  assert.ok(!store.search("栈帧", "java").some((item) => item.id === id));
  assert.deepEqual(
    store.catalog().progress,
    [],
    "reading/searching must not create completion",
  );
  const following = catalog.foundations.find((item) => item.previousId === id);
  assert.equal(following.id, "read-foundation-jvm-areas");
  assert.ok(
    !catalog.sections.some(
      (item) => item.track === "bank" && item.previousId === id,
    ),
  );
  assert.equal(
    catalog.foundations.find((item) => item.id === id).nextId,
    following.id,
  );
  store.saveNote(id, "my understanding of frames", 0);
  store.complete(id, true);
  initializeReadingLibrary(db, { bundlePath: "" });
  const again = readingStore(db);
  assert.equal(again.note(id).content, "my understanding of frames");
  assert.equal(again.catalog().progress[0].completed, true);
  assert.equal(again.export().foundations.length, 243);
  db.close();
});
