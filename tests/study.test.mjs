import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  initializeReadingLibrary,
  readingStore,
} from "../server/reading-library.mjs";
import {
  activityByDay,
  forecast,
  createPlan,
  planStatus,
  shiftDay,
  studyCalendar,
  studyCatalog,
  studyDay,
} from "../shared/study.mjs";

const start = "2026-12-31";
const ids = Array.from({ length: 11 }, (_, i) => "r" + i);
const catalog = {
  subjects: [
    { id: "java", stages: [{ id: 1 }, { id: 2 }] },
    { id: "ai", stages: [{ id: 1 }] },
  ],
  foundations: [
    { id: "intro", kind: "foundation", subjectId: "java", stage: 1 },
  ],
  sections: [
    {
      id: "unavailable",
      subjectId: "java",
      stage: 1,
      sourceId: "blocked",
      sequence: 0,
    },
    {
      id: "unrelated",
      subjectId: "ai",
      stage: 1,
      sourceId: "shared",
      sequence: 1,
    },
    ...ids
      .map((id, i) => ({
        id,
        subjectId: "java",
        stage: i < 4 ? 1 : 2,
        sourceId: "shared",
        sequence: i,
      }))
      .reverse(),
  ],
  sources: [
    { id: "shared", available: true },
    { id: "blocked", available: false },
  ],
  progress: [{ id: "r0", completed: true, updatedAt: Date.parse(start) }],
};
const current = studyCatalog(catalog);

test("the home page gets course descriptions and reading times without copying original articles", () => {
  const data = studyCatalog({
    ...catalog,
    foundations: [
      { ...catalog.foundations[0], summary: "课程导读", readingMinutes: 6 },
    ],
    sections: [
      {
        ...catalog.sections[1],
        characters: 501,
        summary: "原文章节",
        markdown: "原文",
      },
    ],
  });
  assert.equal(data.lessons[0].summary, "课程导读");
  assert.equal(data.lessons[0].minutes, 6);
  assert.equal(data.lessons[1].minutes, 3);
  assert.equal(data.lessons[1].summary, undefined);
  assert.equal(data.lessons[1].markdown, undefined);
});
const choice = { subjectIds: ["java"], count: 10, days: 3 };
const plan = createPlan(current, choice, start);

test("plans resolve available lessons in reader order and freeze the selection on the server", () => {
  assert.deepEqual(plan.ids, ["intro", ...ids.slice(1, 10)]);
  assert.equal(current.lessons[0].foundation, true);
  assert.equal(current.lessons.at(-1).id, "unrelated");
  for (const invalid of [
    { count: 12 },
    { count: -1 },
    { count: 0 },
    { count: 2.5 },
    { days: 0 },
    { days: 366 },
    { days: "7" },
    { subjectIds: ["java", "java"] },
    { subjectIds: [] },
    { subjectIds: ["absent"] },
  ]) {
    assert.equal(createPlan(current, { ...choice, ...invalid }), null);
  }
  const changed = [
    { id: "new" },
    ...current.lessons.filter((l) => l.id !== "r2"),
  ];
  const status = planStatus(changed, plan, start);
  assert.equal(status.missing, 1);
  assert.deepEqual(
    status.queue.map((l) => l.id),
    ["intro", "r1", "r3"],
  );
  assert.equal(planStatus(changed, null, start), null);
});

test("pacing holds within a day, catches up after missed days, handles early completion and deadlines", () => {
  const lessons = structuredClone(current.lessons);
  const today = () => planStatus(lessons, plan, start);
  assert.equal(today().queue.length, 4);
  lessons.find((l) => l.id === "r1").completedOn = start;
  assert.equal(today().goal, 4);
  assert.equal(today().todayDone, 1);
  assert.deepEqual(
    today().queue.map((l) => l.id),
    ["intro", "r2", "r3"],
  );
  const later = (offset) => planStatus(lessons, plan, shiftDay(start, offset));
  assert.equal(later(1).goal, 5);
  assert.equal(later(1).end, "2027-01-02");
  assert.equal(later(2).goal, 9);
  assert.equal(later(3).overdue, true);
  for (const item of lessons.filter((l) => plan.ids.slice(0, 7).includes(l.id)))
    item.completedOn = start;
  assert.equal(later(1).goal, 0);
  assert.equal(later(2).goal, 3);
  for (const l of lessons) l.completedOn = start;
  assert.equal(later(3).queue.length, 0);
  assert.equal(later(3).overdue, false);
});

test("daily preview partitions remaining chapters once, including catch-up and rest days", () => {
  const show = (p) => forecast(p, planStatus(current.lessons, p, start));
  assert.deepEqual(
    show(plan).map((d) => d.items.length),
    [3, 3],
  );
  assert.deepEqual(
    show(plan).flatMap((d) => d.items.map((l) => l.id)),
    plan.ids.slice(4),
  );
  const sparse = createPlan(current, { ...choice, days: 7, count: 2 }, start);
  assert.deepEqual(
    show(sparse).map((d) => d.items.length),
    [0, 0, 1],
  );
  const late = planStatus(current.lessons, plan, "2027-01-01");
  assert.deepEqual(
    forecast(plan, late).map((d) => d.items.length),
    [5],
  );
  assert.deepEqual(
    forecast(plan, planStatus(current.lessons, plan, "2027-01-04")),
    [],
  );
});

test("sparse plans allow days off and every supported pace can finish in time", () => {
  for (const [count, days] of [
    [1, 1],
    [2, 7],
    [9, 3],
    [10, 3],
    [8, 365],
    [1, 365],
  ]) {
    const p = createPlan(current, { ...choice, count, days }, start);
    const lessons = structuredClone(current.lessons);
    let n = 0;
    for (let i = 0; i < days; i++) {
      const date = shiftDay(start, i);
      const status = planStatus(lessons, p, date);
      for (const lesson of status.queue) lesson.completedOn = date;
      n += status.queue.length;
      assert.equal(planStatus(lessons, p, date).queue.length, 0);
    }
    assert.equal(n, count);
  }
});

test("logs use Beijing dates, ignore examples, and keep day totals and streaks separate", () => {
  const midnight = Date.parse("2026-12-30T16:00:00Z");
  assert.equal(studyDay(midnight), start);
  assert.equal(studyDay(midnight - 1), "2026-12-30");
  const activity = activityByDay(
    [{ day: start, id: "r1" }],
    [
      { at: midnight - 1 },
      { at: midnight },
      { at: midnight, source: "example" },
    ],
  );
  const calendar = studyCalendar(activity, "2027-01-01");
  assert.equal(calendar.days.length, 365);
  assert.equal(calendar.days.at(-2).count, 2);
  assert.equal(calendar.days.at(-2).level, 2);
  assert.equal(calendar.days.at(-1).level, 0);
  assert.equal(calendar.active, 2);
  assert.equal(calendar.streak, 2);
  assert.equal(studyCalendar(activity, "2027-01-02").streak, 0);
  assert.equal(studyCalendar({}, start).active, 0);
});

test("reading log backfills legacy progress, handles retries, undo and a later re-read", () => {
  const db = new DatabaseSync(":memory:");
  try {
    initializeReadingLibrary(db, { bundlePath: "" });
    const store = readingStore(db);
    const metadata = store.catalog({ metadataOnly: true });
    const id = metadata.foundations[0].id;
    assert.ok(metadata.catalogRevision);
    assert.equal("progress" in metadata, false);
    const first = Date.parse(start),
      next = first + 86400000;
    db.prepare("INSERT INTO reading_progress VALUES(?,1,?)").run(id, first);
    store.complete(id, true, next);
    assert.equal(store.catalog().progress[0].updatedAt, first);
    const latest = store.catalog({ since: metadata.catalogRevision });
    assert.deepEqual(latest, {
      catalogRevision: metadata.catalogRevision,
      progress: store.catalog().progress,
    });
    assert.deepEqual(
      store.catalog({ preview: true, since: metadata.catalogRevision })
        .progress,
      [],
    );
    assert.deepEqual(
      store.activity().map((r) => r.day),
      [start],
    );
    store.complete(id, false, next);
    assert.equal(store.activity().length, 1);
    store.complete(id, true, next);
    store.complete(id, true, next + 100);
    assert.equal(store.activity().length, 2);
    store.complete(id, false, next + 200);
    assert.deepEqual(
      store.activity().map((r) => r.day),
      [start],
    );
    assert.equal(store.catalog().progress[0].completed, false);
  } finally {
    db.close();
  }
});
