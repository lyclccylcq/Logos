import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  initializeReadingLibrary,
  readingCatalog,
  readingStore,
} from "../server/reading-library.mjs";
import { curriculumWithFoundations } from "../server/foundations.mjs";
import {
  isQuestion,
  isSupplement,
  readingTrack,
} from "../shared/reading-tracks.mjs";
import { studyCatalog, planStatus, subjectPath } from "../shared/study.mjs";
import { mountClient } from "./helpers/client.mjs";

test("the catalog, per-subject neighbors and assignments partition all pinned sections", async (t) => {
  const catalog = curriculumWithFoundations(readingCatalog);
  catalog.sources = catalog.sources.map((s) => ({ ...s, available: true }));
  catalog.progress = [];
  const study = studyCatalog(catalog);
  const { ui } = await mountClient(
    t,
    `
    import {selectTrack} from "./client/reading/Catalog.jsx";
    export {selectTrack}
 `,
  );
  assert.equal(study.lessons.length, 244 + 276);
  assert.equal(study.questions.length, 304);
  const originals = new Set(
    [...catalog.foundations, ...catalog.sections].map((s) => s.id),
  );
  for (const bank of [false, true]) {
    const current = ui.selectTrack(catalog, bank);
    const selected = new Set(current.sections.map((s) => s.id));
    assert.equal(current.foundations.length, bank ? 0 : 244);
    assert.deepEqual(
      new Set(current.sources.flatMap((s) => s.sectionIds)),
      selected,
    );
    const ordered = [];
    for (const subject of current.subjects) {
      const items = subjectPath(
        subject,
        current.foundations,
        current.sections,
        bank,
      );
      for (const [i, row] of items.entries()) {
        assert.equal(isQuestion(row), bank, row.id);
        assert.ok(originals.delete(row.id), row.id);
        assert.equal(row.previousId, items[i - 1]?.id ?? null, row.id);
        assert.equal(row.nextId, items[i + 1]?.id ?? null, row.id);
        assert.equal(row.position, i + 1);
        if (i && isSupplement(items[i - 1])) assert.ok(isSupplement(row));
        ordered.push(row.id);
      }
    }
    assert.deepEqual(
      ordered,
      (bank ? study.questions : study.lessons).map((s) => s.id),
    );
  }
  assert.equal(originals.size, 0);
  const bySource = (id) =>
    catalog.sections.filter((row) => row.sourceId === id && isQuestion(row));
  assert.equal(bySource("j-basics").length, 80);
  assert.equal(bySource("j-redis-questions").length, 20);
  assert.equal(bySource("a-inference").length, 5);
  assert.equal(
    isQuestion(catalog.sections.find((s) => s.id === "read-a-inference-0124")),
    false,
  );
  assert.equal(
    readingTrack({ title: "并发面试题" }, { kind: "community" }),
    "bank",
  );
  assert.equal(
    readingTrack({ title: "并发为什么会出错？" }, { kind: "community" }),
    "lesson",
  );
});

test("body search applies the track before limiting results and skips unavailable sources during navigation", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, { bundlePath: "", handbookPath: "" });
  const store = readingStore(db);
  for (const track of ["lesson", "bank"]) {
    const rows = store.search("", null, track);
    assert.equal(rows.length, 100);
    assert.ok(rows.every((s) => s.track === track));
  }
  assert.ok(
    store.search("栈帧", "jvm", "lesson").some((s) => s.kind === "foundation"),
  );
  assert.ok(
    !store.search("栈帧", "jvm", "bank").some((s) => s.kind === "foundation"),
  );
  assert.ok(
    store
      .search("singleInstancePerTask", "android", "bank")
      .some((s) => s.id === "read-android-classic-10"),
  );
  const catalog = store.catalog();
  const { lessons, questions } = studyCatalog(catalog);
  const ready = new Set([...lessons, ...questions].map((s) => s.id));
  for (const item of [...catalog.foundations, ...catalog.sections]) {
    for (const id of [item.nextId, item.previousId])
      if (id) assert.ok(ready.has(id), id);
  }
  assert.deepEqual(store.catalog().progress, []);
});

test("old plan IDs and dates survive the split, bank activity does not satisfy a reading goal", () => {
  const today = "2026-12-19";
  const plan = { start: today, days: 1, ids: ["question", "a", "gone"] };
  const snapshot = structuredClone(plan);
  const questions = [{ id: "question", completedOn: today }];
  const status = planStatus([{ id: "a" }], plan, today, questions);
  assert.equal(status.moved, 1);
  assert.equal(status.missing, 1);
  assert.equal(status.todayDone, 0);
  assert.equal(status.goal, 1);
  assert.deepEqual(
    status.queue.map((s) => s.id),
    ["a"],
  );
  assert.deepEqual(plan, snapshot);
  const moved = planStatus(
    [],
    { ...plan, ids: ["question"] },
    today,
    questions,
  );
  assert.equal(moved.total, 0);
  assert.equal(moved.moved, 1);
  assert.equal(moved.missing, 0);
  assert.equal(moved.goal, 0);
});
