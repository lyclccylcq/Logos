import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  initializeReadingLibrary,
  readingStore,
} from "../server/reading-library.mjs";
import { linkedReadingCatalog as linked } from "../server/reading-catalog.mjs";
import { readingShelf, readingTrack } from "../shared/reading-tracks.mjs";
import {
  candidates,
  createPlan,
  planStatus,
  studyCatalog,
} from "../shared/study.mjs";

function setup(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, { bundlePath: "" });
  return readingStore(db);
}

test("guides have their own subject, series, topics and links without changing the signed supplement", (t) => {
  const store = setup(t);
  const catalog = store.catalog();
  const { subject, sections, foundations, series } = readingShelf(
    catalog,
    "java",
    "guide",
  );
  assert.equal(subject.title, "学习路径与资源导航");
  assert.equal(series.length, 1);
  assert.deepEqual(series[0].sourceIds, ["j-roadmap", "j-resources"]);
  assert.deepEqual(
    foundations.map((s) => s.id),
    ["read-foundation-review-learning"],
  );
  assert.equal(sections.length, 22);
  for (const sourceId of series[0].sourceIds) {
    const source = catalog.sources.find((s) => s.id === sourceId);
    const original = linked.sources.find((s) => s.id === sourceId);
    assert.equal(original.subjectId, sourceId === "j-roadmap" ? "java" : "git");
    assert.equal(source.subjectId, subject.id);
    assert.equal(source.bodySha256, original.bodySha256);
    assert.deepEqual(
      sections.filter((s) => s.sourceId === sourceId).map((s) => s.id),
      original.sectionIds,
    );
    assert.equal(
      catalog.series.filter((s) => s.sourceIds.includes(sourceId)).length,
      1,
    );
    assert.ok(catalog.coverage.some((s) => s.sourceId === sourceId));
  }
  for (const section of sections)
    assert.equal(
      catalog.topics.find((topic) => topic.id === section.topicId).subjectId,
      subject.id,
    );
  assert.equal(store.search("就业方向", "java").length, 0);
  assert.equal(store.search("就业方向", subject.id)[0].id, sections[0].id);
  assert.equal(store.search("视频网站", "git").length, 0);
  assert.ok(
    catalog.series
      .find((s) => s.id === "architecture")
      .sourceIds.includes("j-idea"),
  );
});

test("foundation-only stages remain visible and each reader stays in its own subject and track", (t) => {
  const catalog = setup(t).catalog();
  const knowledge = readingShelf(catalog, "java");
  const questions = readingShelf(catalog, "java", "questions");
  assert.equal(knowledge.foundations.length, 10);
  assert.equal(knowledge.sections.length, 29);
  assert.equal(questions.sections.length, 63);
  assert.equal(questions.foundations.length, 0);
  assert.equal(questions.sections[0].id, "read-j-basics-0089");
  assert.equal(knowledge.foundations[0].nextId, knowledge.foundations[1].id);
  assert.equal(readingShelf(catalog, "jvm").counts.get("jvm"), 4);
  assert.equal(readingShelf(catalog, "review").track, "questions");
  assert.ok(!knowledge.series.some((s) => s.id === "android-interviews"));
  assert.ok(questions.series.some((s) => s.id === "android-interviews"));
  assert.deepEqual(knowledge.totals, {
    knowledge: 319,
    questions: 295,
    guide: 23,
  });
  const lessons = [...catalog.sections, ...catalog.foundations];
  const index = new Map(lessons.map((s) => [s.id, s]));
  for (const item of lessons) {
    for (const [key, back] of [
      ["previousId", "nextId"],
      ["nextId", "previousId"],
    ]) {
      if (!item[key]) continue;
      const neighbor = index.get(item[key]);
      assert.equal(neighbor[back], item.id);
      assert.equal(neighbor.subjectId, item.subjectId);
      assert.equal(readingTrack(neighbor), readingTrack(item));
    }
  }
});

test("the reviewed AI Q&A and question sets are distinct from explanations, code and reference tables", (t) => {
  const store = setup(t);
  const catalog = store.catalog();
  for (const item of catalog.sections) {
    if (
      ["j-basics", "j-redis-questions", "a-questions"].includes(item.sourceId)
    )
      assert.equal(readingTrack(item), "questions");
    else if (item.sourceId.startsWith("a-")) {
      const question =
        /^### Q:/m.test(store.section(item.id).markdown) ||
        item.id === "read-a-coding-0374";
      assert.equal(
        readingTrack(item),
        question ? "questions" : "knowledge",
        item.id,
      );
    }
  }
  assert.equal(
    readingTrack({ sourceId: "j-redis-persistence", title: "什么是持久化？" }),
    "knowledge",
  );
  assert.equal(readingTrack({ kind: "handbook" }), "knowledge");
  assert.equal(readingTrack({ kind: "handbook-question" }), "questions");
  const results = store.search("Activity", "android");
  const basic = store.search("Activity", "android", "knowledge");
  const interviews = store.search("Activity", "android", "questions");
  assert.ok(basic.length && interviews.length);
  assert.equal(basic.length + interviews.length, results.length);
  assert.ok(basic.every((s) => readingTrack(s) === "knowledge"));
  assert.ok(interviews.every((s) => readingTrack(s) === "questions"));
});

test("plans pair each stage before advancing, allow either track alone and keep old selections readable", (t) => {
  const catalog = setup(t).catalog();
  // Synthetic availability keeps CI independent of any private text.
  const study = studyCatalog({
    ...catalog,
    sources: catalog.sources.map((s) => ({ ...s, available: true })),
    progress: [
      { id: "read-j-basics-0089", completed: true, updatedAt: Date.now() },
    ],
  });
  const request = { subjectIds: ["java"], count: 4, days: 2 };
  const plan = (mode) => createPlan(study, { ...request, mode });
  assert.deepEqual(plan("knowledge").ids, [
    "read-foundation-java-values",
    "read-foundation-java-objects",
    "read-foundation-java-collections",
    "read-foundation-java-resources",
  ]);
  const questions = plan("questions");
  assert.ok(questions.ids.every((id) => id.startsWith("read-j-basics-")));
  assert.ok(!questions.ids.includes("read-j-basics-0089"));
  assert.deepEqual(plan("mixed").ids, [
    plan("knowledge").ids[0],
    ...questions.ids.slice(0, 3),
  ]);
  assert.deepEqual(plan(undefined), plan("mixed"));
  assert.equal(plan("guide"), null);
  assert.equal(plan("unknown"), null);
  assert.equal(
    createPlan(study, { ...request, count: 40, mode: "knowledge" }),
    null,
  );
  const guideId = "read-j-roadmap-0047";
  assert.ok(
    !candidates(
      study.lessons,
      study.subjects.map((s) => s.id),
    ).some((l) => l.track === "guide"),
  );
  const old = {
    ...request,
    start: questions.start,
    ids: [guideId, ...questions.ids],
  };
  const status = planStatus(study.lessons, old);
  assert.equal(status.missing, 0);
  assert.deepEqual(
    status.unread.map((s) => s.id),
    old.ids,
  );
});

const bundle = "data/library/repository-library.json";
test(
  "local guide pages retain original bytes and old notes and progress survive reinitialization",
  {
    skip:
      !existsSync(bundle) || !existsSync("data/library/linked-readings.json"),
  },
  (t) => {
    const db = new DatabaseSync(":memory:");
    t.after(() => db.close());
    const options = { bundlePath: bundle, handbookPath: "" };
    initializeReadingLibrary(db, options);
    const store = readingStore(db);
    const id = "read-j-roadmap-0047";
    store.saveNote(id, "test only", 0);
    store.complete(id, true);
    initializeReadingLibrary(db, options);
    const again = readingStore(db);
    assert.equal(again.note(id).content, "test only");
    assert.ok(again.catalog().progress.some((s) => s.id === id && s.completed));
    assert.equal(again.section(id).subjectId, "learning-guides");
    for (const key of ["j-roadmap", "j-resources"]) {
      const text = again
        .document(key)
        .sections.map((s) => s.markdown)
        .join("");
      assert.equal(
        createHash("sha256").update(text).digest("hex"),
        linked.sources.find((s) => s.id === key).bodySha256,
      );
    }
  },
);
