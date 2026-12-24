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

test("every learning stage has substantive concept teaching, examples and self-checks before interview material", () => {
  assert.equal(foundationMetadata.length, 67);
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
    assert.ok(markdown.length > 800, item.id);
    assert.match(markdown, /## 自检与推演/);
    assert.match(markdown, /## 延伸核对/);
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

test("foundation reading, body search, notes and explicit progress coexist with unchanged repository originals", () => {
  const db = new DatabaseSync(":memory:");
  initializeReadingLibrary(db, { bundlePath: "" });
  const store = readingStore(db),
    catalog = store.catalog();
  const id = "read-foundation-jvm-memory";
  assert.equal(catalog.sections.length, 580);
  assert.equal(catalog.foundations.length, 67);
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
  assert.equal(following.id, "read-foundation-jvm-loading");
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
  assert.equal(again.export().foundations.length, 67);
  db.close();
});
