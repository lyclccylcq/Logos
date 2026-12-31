import assert from "node:assert/strict";
import test from "node:test";
import {
  prerequisiteList,
  targetLesson,
} from "../client/reading/prerequisites.js";
import { backUrl, linkedUrl } from "../client/reading/return-path.js";
import { foundationMetadata as courses } from "../server/foundations.mjs";

const hash = (path) => "#/" + path;
const params = (path) => new URLSearchParams(path.split("?")[1]);
const ids = (steps) => steps.map(({ lesson }) => lesson.id);
const course = (id, prerequisites = []) => ({
  id: "read-foundation-" + id,
  kind: "foundation",
  prerequisites: prerequisites.map((x) => "read-foundation-" + x),
});

test("a shared prerequisite is listed once and explained by all its immediate uses", () => {
  const a = course("a");
  const b = course("b", ["a"]);
  const c = course("c", ["a"]);
  const d = course("d", ["b", "c"]);
  const lessons = [d, c, b, a];
  const progress = Object.freeze([
    { id: b.id, completed: true },
    { id: a.id, completed: false },
  ]);
  const { incomplete, steps, unread } = prerequisiteList(d.id, lessons, progress);
  assert.equal(incomplete, false);
  assert.deepEqual(ids(steps), [a.id, b.id, c.id]);
  assert.deepEqual(steps[0].next, [b, c]);
  assert.deepEqual(ids(unread), [a.id, c.id]);
  assert.equal(targetLesson(lessons, a.id, d.id), d);
  assert.equal(targetLesson(lessons, b.id, c.id), null);
  assert.equal(targetLesson(lessons, a.id, a.id), null);
  assert.equal(targetLesson(lessons, d.id, "read-unrelated"), null);
});

test("unavailable and cyclic foundations cannot create a false return link", () => {
  const a = course("a", ["b", "c", "none"]);
  const b = course("b", ["a"]);
  const c = { ...course("c"), pending: true };
  const list = [a, b, c];
  const path = prerequisiteList(a.id, list);
  assert.equal(path.incomplete, true);
  assert.deepEqual(ids(path.steps), [b.id]);
  assert.equal(targetLesson(list, b.id, a.id), null);
  assert.equal(targetLesson(list, a.id, c.id), null);
  assert.equal(prerequisiteList("read-absent", list).incomplete, true);
});

test("each real foundation has a complete, ordered path with a valid way back", () => {
  let count = 0;
  let deepest = 0;
  for (const root of courses) {
    const { steps, unread, incomplete } = prerequisiteList(root.id, courses);
    assert.equal(incomplete, false, root.id);
    assert.deepEqual(ids(steps), ids(unread));
    const seen = new Set();
    for (const { lesson, next } of steps) {
      assert.ok(!seen.has(lesson.id) && root.id !== lesson.id);
      assert.ok(lesson.prerequisites.every((id) => seen.has(id)), lesson.id);
      assert.ok(lesson.readingMinutes > 0);
      assert.ok(next.length);
      for (const item of next)
        assert.ok(item.prerequisites.includes(lesson.id));
      assert.equal(targetLesson(courses, lesson.id, root.id), root);
      seen.add(lesson.id);
    }
    assert.ok(root.prerequisites.every((id) => seen.has(id)));
    const covered = courses.filter((t) => seen.has(t.id));
    const allRead = prerequisiteList(
      root.id,
      courses,
      covered.map((t) => ({ id: t.id, completed: true })),
    );
    assert.equal(allRead.unread.length, 0);
    assert.deepEqual(ids(allRead.steps), ids(steps));
    deepest = Math.max(deepest, steps.length);
    count += steps.length;
  }
  assert.ok(count > 2000 && deepest >= 50);
});

test("ten prerequisite detours keep the original heading, review part, practice and plan together", () => {
  const q = { id: "read-a-questions-0007", track: "bank" };
  const main = course("java-access");
  const start = course("java-values");
  const first = linkedUrl(
    q,
    { origin: start.id, practice: true, part: 10, study: true },
    "",
  );
  const second = linkedUrl(
    main,
    { origin: q.id, heading: "课内标题", practice: true, part: 10 },
    hash(first),
  );
  let current = second + "&note=personal&answer=private";
  for (let i = 1; i <= 10; i++) {
    current = linkedUrl(
      course("step-" + i),
      { origin: main.id, prerequisiteAt: i === 1 ? 7 : 0 },
      hash(current),
    );
    const p = params(current);
    assert.equal(p.get("from"), main.id);
    assert.equal(JSON.parse(p.get("trail")).length, 2);
    assert.ok(!p.has("study") && !p.has("try"));
    assert.doesNotMatch(decodeURIComponent(current), /personal|private|课内标题|focus/);
  }
  const restored = backUrl(main, {}, hash(current));
  assert.equal(params(restored).get("at"), "7");
  assert.equal(params(restored).get("from"), q.id);
  assert.equal(params(restored).get("part"), "10");
  const returned = params(backUrl(q, {}, hash(restored)));
  assert.equal(returned.get("from"), start.id);
  for (const flag of ["study", "try"]) assert.equal(returned.get(flag), "1");
  assert.equal(returned.get("part"), "10");
  assert.equal(returned.has("at"), false);
});

test("a plan launched directly resumes even without a prior origin or a heading", () => {
  const lesson = course("java-access");
  for (const at of [0, 10001, "attack", "https://invalid.example"]) {
    const url = linkedUrl(
      course("java-dispatch"),
      { origin: lesson.id, prerequisiteAt: at },
      hash("library/" + lesson.id + "?study=1&focus=private&at=hello"),
    );
    assert.equal(
      backUrl(lesson, {}, hash(url)),
      "library/" + lesson.id + "?study=1",
    );
  }
});
