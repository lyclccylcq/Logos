import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { existsSync, readFileSync } from "node:fs";
import {
  practicalBundle,
  practicalCatalog,
  practicalBridges,
} from "../server/practical-interviews.mjs";
import { questionBridges } from "../content/reading-library/bridges/index.mjs";
import { foundationMetadata } from "../server/foundations.mjs";
import {
  initializeReadingLibrary,
  readingStore,
  validateReadingBundle,
  readingCatalog,
} from "../server/reading-library.mjs";
import { studyCatalog, subjectPath } from "../shared/study.mjs";
const minimal = {
  bundlePath: "",
  linkedPath: "",
  androidImagesPath: "",
  handbookPath: "",
};
const full = { bundlePath: "data/library/repository-library.json" };
const installed = [
  "repository-library",
  "interview-handbooks",
  "linked-readings",
].every((n) => existsSync("data/library/" + n + ".json"));
const fixture = (t, options) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, options);
  return { db, store: readingStore(db) };
};

test("original practice documents are complete, ordered, independently checked and available without private archives", (t) => {
  const { store } = fixture(t, minimal);
  const c = store.catalog();
  assert.equal(practicalCatalog.sources.length, 13);
  assert.equal(practicalCatalog.sections.length, 40);
  assert.equal(readingCatalog.sources.length, 77);
  assert.equal(c.sources.length, 90);
  assert.equal(c.sources.filter((s) => s.available).length, 49);
  assert.ok(
    validateReadingBundle(practicalBundle, { sourceCatalog: practicalCatalog }),
  );
  const broken = structuredClone(practicalBundle);
  broken.documents[0].sections[0].markdown += "changed";
  assert.throws(
    () => validateReadingBundle(broken, { sourceCatalog: practicalCatalog }),
    /complete body coverage/,
  );
  for (const source of practicalCatalog.sources) {
    const text = readFileSync(source.path, "utf8");
    const doc = store.document(source.id);
    assert.deepEqual(
      doc.sections.map((d) => d.id),
      source.sectionIds,
    );
    assert.equal(doc.sections.map((d) => d.markdown).join(""), text);
    const lines = text.match(/[^\n]*\n|[^\n]+$/g);
    for (const part of doc.sections) {
      const item = store.section(part.id);
      assert.equal(
        item.markdown,
        lines.slice(part.startLine - 1, part.endLine).join(""),
      );
      assert.equal(lines[part.headingLine - 1].trim(), part.originalHeading);
      assert.equal(item.chapter, item.practicalChapter);
      assert.equal(item.track, "bank");
      assert.equal(
        item.id,
        item.bridge.primary[0].id.replace(
          "read-foundation-",
          "read-practical-",
        ),
      );
      assert.ok(
        store
          .search(item.bridge.prompt, item.subjectId, "bank")
          .some((q) => q.id === item.id),
      );
      assert.equal(
        store.search(item.bridge.prompt, item.subjectId, "lesson").length,
        0,
      );
    }
  }
});

test("every original lesson is a primary prerequisite and all subjects have an interview route", () => {
  const ids = new Set(
    [...questionBridges, ...practicalBridges].flatMap(([, links]) =>
      links.map(([file]) => "read-foundation-" + file),
    ),
  );
  assert.deepEqual(ids, new Set(foundationMetadata.map((f) => f.id)));
});

test("an identical restart preserves source metadata, notes, progress and activity without rewriting documents", (t) => {
  const { db, store } = fixture(t, minimal);
  const targets = [
    "read-foundation-os-files",
    practicalCatalog.sections[0].id,
    studyCatalog(store.catalog()).questions.find(
      (q) => !q.id.startsWith("read-practical-"),
    ).id,
  ];
  for (const [i, id] of targets.entries()) {
    store.saveNote(id, "练习 " + i, 0);
    store.complete(id, true, 1770000000000 + i);
  }
  const snapshot = (s) => ({
    notes: targets.map((id) => s.note(id)),
    catalog: s.catalog(),
    activity: s.activity(),
    metadata: db.prepare("SELECT content FROM reading_meta").get(),
  });
  const captured = snapshot(store);
  const changes = () => db.prepare("SELECT total_changes() AS n").get().n;
  const before = changes();
  initializeReadingLibrary(db, minimal);
  assert.equal(changes(), before);
  assert.deepEqual(snapshot(readingStore(db)), captured);
});

test(
  "installing practice chapters keeps established positions and per-subject order across all original questions",
  { skip: !installed },
  (t) => {
    const { store } = fixture(t, full),
      c = store.catalog();
    const available = new Set(
      c.sources.filter((s) => s.available).map((s) => s.id),
    );
    const active = c.sections.filter((s) => available.has(s.sourceId));
    assert.equal(available.size, 94);
    assert.equal(c.sources.length, 99);
    for (const group of [c.sections, c.sources, c.topics, c.series])
      assert.equal(new Set(group.map((d) => d.id)).size, group.length);
    const original = new Set(),
      added = new Set();
    assert.equal(c.subjects.length, 24);
    for (const s of c.subjects) {
      const all = subjectPath(s, [], active, true);
      const before = subjectPath(
        s,
        [],
        active.filter((q) => !q.practicalChapter),
        true,
      );
      assert.ok(all.length > 0, s.id);
      assert.deepEqual(all.slice(0, before.length), before);
      assert.deepEqual(
        all.slice(before.length).map((q) => q.id),
        practicalCatalog.sections
          .filter((q) => q.subjectId === s.id)
          .map((q) => q.id),
      );
      for (const [index, q] of all.entries()) {
        assert.equal(q.position, index + 1, q.id);
        assert.equal(q.previousId, all[index - 1]?.id ?? null);
        assert.equal(q.nextId, all[index + 1]?.id ?? null);
        (q.practicalChapter ? added : original).add(q.id);
      }
    }
    assert.deepEqual(original, new Set(questionBridges.map(([id]) => id)));
    assert.deepEqual(added, new Set(practicalBridges.map(([id]) => id)));
  },
);
