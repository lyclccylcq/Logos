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

test("every technical stage has substantive concept teaching, examples and self-checks before interview material", () => {
  assert.equal(foundationMetadata.length, 57);
  const ids = new Set();
  for (const item of foundationMetadata) {
    assert.ok(!ids.has(item.id));
    ids.add(item.id);
    for (const prerequisite of item.prerequisites)
      assert.ok(
        ids.has(prerequisite),
        "prerequisite must already exist: " + prerequisite,
      );
    const { markdown } = foundationDocument(item.id);
    assert.ok(markdown.length > 800, item.id);
    assert.match(markdown, /## 自检与推演/);
    assert.match(markdown, /## 延伸核对/);
    assert.ok(item.concepts.length >= 3);
  }
  const subjects = readingCatalog.subjects.filter(
    (s) => s.kind !== "guide" && s.id !== "review",
  );
  assert.equal(subjects.flatMap((s) => s.stages).length, 79);
  assert.equal(
    foundationDocument("read-foundation-review-learning").subjectId,
    "learning-guides",
  );
  for (const subject of subjects)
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

test("foundation reading, body search, notes and explicit progress coexist with unchanged repository originals", () => {
  const db = new DatabaseSync(":memory:");
  initializeReadingLibrary(db, { bundlePath: "" });
  const store = readingStore(db),
    catalog = store.catalog();
  const id = "read-foundation-jvm-memory";
  assert.equal(catalog.sections.length, 580);
  assert.equal(catalog.foundations.length, 57);
  assert.equal(store.hasSection(id), true);
  assert.match(store.section(id).markdown, /后进先出/);
  assert.ok(store.search("栈帧", "jvm").some((item) => item.id === id));
  assert.ok(!store.search("栈帧", "java").some((item) => item.id === id));
  assert.deepEqual(
    store.catalog().progress,
    [],
    "reading/searching must not create completion",
  );
  // JVM originals are all questions. The next knowledge lesson is a
  // foundation, while subjects with concept articles still link to them.
  assert.equal(store.section(id).nextId, "read-foundation-jvm-loading");
  assert.equal(store.section("read-foundation-jvm-loading").previousId, id);
  const original = catalog.sections.find(
    (item) => item.previousId === "read-foundation-java-resources",
  );
  assert.equal(original.sourceId, "j-annotation");
  assert.equal(store.section(original.previousId).nextId, original.id);
  store.saveNote(id, "my understanding of frames", 0);
  store.complete(id, true);
  initializeReadingLibrary(db, { bundlePath: "" });
  const again = readingStore(db);
  assert.equal(again.note(id).content, "my understanding of frames");
  assert.equal(again.catalog().progress[0].completed, true);
  assert.equal(again.export().foundations.length, 57);
  db.close();
});
