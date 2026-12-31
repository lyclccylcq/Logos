import test from "node:test";
import assert from "node:assert/strict";
import { curriculumWithFoundations } from "../server/foundations.mjs";
import { combinedReadingCatalog } from "../server/reading-catalog.mjs";
import { guidedPaths, orientationId } from "../shared/learning-paths.mjs";
import { planPreview, coverage, pathOptions } from "../shared/plan-preview.mjs";
import { createPlan, planStatus, studyCatalog } from "../shared/study.mjs";
import { readerSelection } from "../client/reading/selection.js";

const catalog = curriculumWithFoundations(combinedReadingCatalog);
catalog.progress = [];
catalog.sources = catalog.sources.map((s) => ({ ...s, available: true }));
const data = studyCatalog(catalog);
const { lessons, subjects } = data;
const day = "2026-12-31";
const id = (s) => "read-foundation-" + s;
const ids = (items) => items.map((l) => l.id);
const custom = (subjectIds, extra = {}) => ({
  program: "custom",
  subjectIds,
  tutorialsOnly: true,
  ...extra,
});

function checkOrder(draft, completed = []) {
  assert.equal(draft.incomplete, false);
  const seen = new Set([...ids(draft.skipped), ...completed]);
  for (const item of draft.pool) {
    assert.ok(
      !item.pending && !item.completedOn && !seen.has(item.id),
      item.id,
    );
    for (const dep of item.prerequisites || [])
      assert.ok(seen.has(dep), dep + " must precede " + item.id);
    seen.add(item.id);
  }
}

test("every beginner route starts on paper, then runs through complete stages in prerequisite order without optional sources", () => {
  const publicOnly = lessons.filter((l) => l.foundation);
  const sizes = { starter: 16, backend: 74, android: 41, ai: 36, model: 37 };
  assert.deepEqual(pathOptions(publicOnly), guidedPaths);
  assert.deepEqual(
    guidedPaths.map((p) => p.id),
    Object.keys(sizes),
  );
  for (const route of guidedPaths) {
    const input = { program: route.id, days: 14, count: sizes[route.id] };
    const draft = planPreview(publicOnly, input);
    checkOrder(draft);
    assert.deepEqual(ids(draft.pool.slice(0, 2)), [
      orientationId,
      id("os-files"),
    ]);
    assert.deepEqual(
      ids(draft.pool),
      route.stages.flatMap((s) => s.ids),
    );
    assert.equal(draft.pool.length, input.count);
    const plan = createPlan(data, input, day);
    assert.equal(plan.tutorialsOnly, true);
    assert.deepEqual(plan.ids, ids(draft.pool));
    const completed = draft.stages[0].ids;
    const next = planPreview(
      publicOnly.map((l) =>
        completed.includes(l.id) ? { ...l, completedOn: day } : l,
      ),
      input,
    );
    checkOrder(next, completed);
    assert.equal(next.stages[0].end, 0);
    assert.equal(next.pool[0].id, draft.stages[1].ids[0]);
    for (const stage of next.stages) {
      assert.ok(stage.goal && stage.title && stage.items.length);
      if (stage.unread.length)
        assert.equal(next.pool[stage.end - 1], stage.unread.at(-1));
    }
  }
});

test("the starter Git exercise passes the right working directory to each step", () => {
  const route = guidedPaths.find((p) => p.id === "starter");
  const steps = ["git-model", "git-files", "git-branches", "git-recovery"].map(
    id,
  );
  const stage = route.stages.find((s) => s.ids.includes(steps[0]));
  assert.deepEqual(stage.ids, steps);
  for (const [i, step] of steps.entries()) {
    if (i)
      assert.ok(
        lessons.find((l) => l.id === step).prerequisites.includes(steps[i - 1]),
        step,
      );
  }
});

test("custom plans preserve each chosen reading order for all domain pairs, with and without tutorials only", () => {
  assert.equal(subjects.length, 24);
  const all = ids(subjects);
  const combinations = [
    all,
    ...all.map((x) => [x]),
    ...all.flatMap((x, i) => all.slice(i + 1).map((y) => [y, x])),
  ];
  for (const chosen of combinations)
    for (const order of ["rotate", "focus"])
      for (const tutorialsOnly of [true, false]) {
        const input = custom(chosen, { order, tutorialsOnly });
        const draft = planPreview(lessons, input);
        checkOrder(draft);
        const c = coverage(draft, draft.pool.length);
        assert.deepEqual(c.absent, []);
        assert.equal(c.added.length, draft.external.length);
        assert.ok(c.allBy > 0 && c.allBy <= c.items.length);
        for (const domain of chosen) {
          const wanted = lessons.filter(
            (l) =>
              l.subjectId === domain &&
              !l.pending &&
              (!tutorialsOnly || l.foundation),
          );
          assert.deepEqual(
            ids(c.items.filter((l) => l.subjectId === domain)),
            ids(wanted),
            chosen.join(",") + " " + order,
          );
        }
      }
});

test("first 30 lessons show actual coverage and absent subjects, and prerequisites wait until needed", () => {
  const all = planPreview(lessons, custom(ids(subjects)));
  const preview = coverage(all, 30);
  assert.equal(preview.items.length, 30);
  assert.equal(preview.counts.size, 11);
  assert.equal(preview.absent.length, 13);
  assert.ok(preview.absent.every((s) => preview.position.get(s) > 30));
  assert.equal(coverage(all, preview.allBy - 1).absent.length, 1);
  assert.equal(coverage(all, preview.allBy).absent.length, 0);
  const both = planPreview(lessons, custom(["spring", "java"]));
  const first = coverage(both, 5);
  assert.deepEqual(
    ids(first.items),
    [
      "os-files",
      "java-values",
      "java-numbers",
      "java-operators",
      "java-branches",
    ].map(id),
  );
  assert.deepEqual(first.absent, ["spring"]);
  assert.equal(first.allBy, 35);
  const single = planPreview(lessons, custom(["spring"]));
  assert.equal(single.external.length, 35);
  assert.equal(coverage(single, 5).allBy, 23);
  assert.ok(
    single.pool.findIndex((l) => l.id === id("database-sql")) >
      single.pool.findIndex((l) => l.id === id("spring-start")),
  );
  const knownIds = ids(single.external);
  const input = custom(["spring"], { knownIds, days: 7, count: 8 });
  const saved = createPlan(data, input, day);
  assert.deepEqual(saved.knownIds, knownIds);
  assert.equal(saved.ids[0], id("spring-start"));
  assert.equal(saved.ids.at(-1), id("spring-service"));
  assert.equal(planStatus(lessons, saved, day).done, 0);
  assert.equal(lessons.filter((l) => l.completedOn).length, 0);
});

test("past completions and a single waiver expose older unread prerequisites before, not after, the next lesson", () => {
  const items = [
    { id: "a", subjectId: "one", foundation: true },
    { id: "b", subjectId: "one", foundation: true, prerequisites: ["a"] },
    { id: "c", subjectId: "two", foundation: true, prerequisites: ["b"] },
  ];
  for (const order of ["focus", "rotate"]) {
    const input = custom(["two"], { order });
    assert.deepEqual(
      ids(planPreview(items, { ...input, knownIds: ["b"] }).pool),
      ["a", "c"],
    );
    assert.deepEqual(
      ids(
        planPreview(
          items.map((l) => (l.id === "b" ? { ...l, completedOn: day } : l)),
          input,
        ).pool,
      ),
      ["a", "c"],
    );
    assert.equal(
      planPreview(
        items.map((l) => (l.id === "b" ? { ...l, pending: true } : l)),
        input,
      ).incomplete,
      true,
    );
    assert.equal(planPreview(items.slice(1), input).incomplete, true);
    assert.equal(
      planPreview(
        [{ ...items[0], prerequisites: ["c"] }, ...items.slice(1)],
        input,
      ).incomplete,
      true,
    );
  }
});

test("a damaged route, an invented waiver, and malformed requests cannot replace a plan", () => {
  const input = { ...custom(["spring"]), days: 7, count: 4 };
  for (const change of [
    { subjectIds: ["spring", "spring"] },
    { subjectIds: ["missing"] },
    { program: "unknown" },
    { order: "unknown" },
    { tutorialsOnly: "true" },
    { knownIds: [id("spring-boot")] },
    { knownIds: ["missing"] },
    { knownIds: [id("os-files"), id("os-files")] },
    { knownIds: "yes" },
    { program: "android", knownIds: [id("os-files")] },
    { program: "backend", knownIds: {} },
  ])
    assert.equal(
      createPlan(data, { ...input, ...change }),
      null,
      JSON.stringify(change),
    );
  const partial = lessons.filter((l) => l.id !== id("android-project"));
  assert.ok(!pathOptions(partial).some((p) => p.id === "android"));
  assert.equal(planPreview(partial, { program: "android" }), null);
  assert.equal(
    planPreview(
      lessons.map((l) =>
        l.id === id("android-project")
          ? { ...l, prerequisites: [id("android-interview")] }
          : l,
      ),
      { program: "android" },
    ),
    null,
  );
  assert.equal(
    planPreview(
      lessons.map((l) =>
        l.id === id("android-project") ? { ...l, foundation: false } : l,
      ),
      { program: "android" },
    ),
    null,
  );
});

test("planned navigation follows the saved order across subjects while free reading retains catalog neighbors", () => {
  const current = id("os-files");
  const selection = {
    catalog,
    id: current,
    data: catalog.foundations.find((l) => l.id === current),
  };
  const classic = readerSelection(selection);
  assert.equal(classic.next.id, id("os-processes"));
  const planIds = [
    orientationId,
    current,
    "no-longer-readable",
    id("android-start"),
  ];
  const saved = readerSelection({ ...selection, planIds });
  assert.equal(saved.previous.id, orientationId);
  assert.equal(saved.next.id, id("android-start"));
  assert.equal(saved.neighborLabel(saved.next, true), "计划下一节");
  const old = {
    ids: [id("java-queue"), id("java-collections")],
    days: 1,
    start: day,
  };
  assert.deepEqual(ids(planStatus(lessons, old, day).queue), old.ids);
});
