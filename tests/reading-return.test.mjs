import test from "node:test";
import assert from "node:assert/strict";
import { backUrl, linkedUrl } from "../client/reading/return-path.js";
import { sectionMarkdown } from "../shared/section-markdown.mjs";

const lesson = { id: "read-foundation-java-annotations", kind: "foundation" };
const article = { id: "read-j-annotation-0028" };
const question = { id: "read-hb-java-57c0eb7479e096", track: "bank" };
const query = (path) => new URLSearchParams(path.split("?")[1]);
const hash = (path) => "#/" + path;

test("a detour through an article, an exercise and a lesson restores the question and its current answer visibility", () => {
  for (const closed of [true, false]) {
    const first = linkedUrl(
      question,
      { origin: lesson.id, study: true, practice: !closed },
      "",
    );
    const second = linkedUrl(
      article,
      { origin: question.id, via: lesson.id, study: true, practice: closed },
      hash(first),
    );
    const third = linkedUrl(
      lesson,
      { origin: article.id, heading: "课文", exercise: true },
      hash(second),
    );
    assert.equal(query(third).get("focus"), "课文");
    const returnArticle = backUrl(article, {}, hash(third));
    assert.equal(query(returnArticle).get("exercise"), "1");
    assert.equal(query(returnArticle).get("from"), question.id);
    const returnQuestion = backUrl(question, {}, hash(returnArticle));
    assert.equal(query(returnQuestion).has("try"), closed);
    assert.equal(query(returnQuestion).get("from"), lesson.id);
    assert.equal(query(returnQuestion).get("study"), "1");
    assert.equal(query(returnQuestion).get("trail"), null);
    assert.equal(
      backUrl(lesson, { study: true }, hash(returnQuestion)),
      "library/" + lesson.id + "?study=1",
    );
  }
});

test("review part selection and the handbook lesson link preserve their origin", () => {
  const q = { id: "read-review-test", track: "bank" };
  const page = linkedUrl(q, { origin: article.id, part: 2 }, "");
  const next = linkedUrl(
    lesson,
    { origin: q.id, part: 7, practice: true },
    hash(page),
  );
  const restored = query(backUrl(q, {}, hash(next)));
  assert.equal(restored.get("part"), "7");
  assert.equal(restored.get("try"), "1");
  const guide = {
    id: "read-hb-lesson",
    kind: "handbook",
    markdown: "source",
    guide: {
      title: "课",
      definition: "定义",
      usage: "用法",
      foundationId: lesson.id,
      heading: "核对",
    },
  };
  const start = linkedUrl(
    guide,
    { origin: lesson.id, via: lesson.id, study: true },
    "",
  );
  const path = linkedUrl(
    lesson,
    { origin: guide.id, heading: "核对" },
    hash(start),
  );
  assert.ok(
    sectionMarkdown(guide, false, false, path).includes("(#/" + path + ")"),
  );
  assert.equal(sectionMarkdown(guide, true, false, path), "source");
  const returned = backUrl(guide, {}, hash(path));
  assert.equal(returned.split("?")[0], start.split("?")[0]);
  assert.deepEqual(
    Object.fromEntries(query(returned)),
    Object.fromEntries(query(start)),
  );
});

test("nested navigation never forwards arbitrary URLs, notes, headings, drafts, or unbounded history", () => {
  const path = "library/" + article.id;
  for (const bad of [
    "not JSON",
    "null",
    "[]",
    "[[null]]",
    '["bad"]',
    JSON.stringify([[question.id, "try=1"]]),
    JSON.stringify([[article.id, "a".repeat(3300)]]),
  ]) {
    assert.equal(
      backUrl(article, {}, hash(path + "?trail=" + encodeURIComponent(bad))),
      path,
    );
  }
  const malicious = JSON.stringify([
    [
      article.id,
      "from=https://example.org&via=bad&part=-1&try=2&focus=private&draft=predict&study=1",
    ],
  ]);
  assert.equal(
    backUrl(
      article,
      {},
      hash(path + "?trail=" + encodeURIComponent(malicious)),
    ),
    path + "?study=1",
  );
  let prior = article;
  let current =
    path + "?from=" + lesson.id + "&attempt=private&note=secret&focus=personal";
  for (let i = 0; i < 20; i++) {
    const target = i % 2 ? article : lesson;
    current = linkedUrl(
      target,
      { origin: prior.id, part: 9999, via: "https://example.org" },
      hash(current),
    );
    const state = query(current);
    assert.ok(!state.has("via") && !state.has("part"));
    assert.doesNotMatch(current, /secret|private|personal|example/);
    assert.equal(JSON.parse(state.get("trail")).length, Math.min(i + 1, 4));
    prior = target;
  }
});

test("article, concept and bank preserve the exact learning step but never a draft", () => {
  const start = linkedUrl(
    lesson,
    { origin: article.id, step: 3, destinationStep: 3 },
    hash("library/" + article.id + "?study=1&draft=private"),
  );
  assert.equal(query(start).get("step"), "3");
  for (const step of [2, 3]) {
    const intoBank = linkedUrl(
      question,
      { origin: lesson.id, practice: true, step },
      hash(start),
    );
    const returned = backUrl(lesson, {}, hash(intoBank));
    assert.equal(query(returned).get("step"), String(step));
    const end = backUrl(article, {}, hash(returned));
    assert.deepEqual(Object.fromEntries(query(end)), { step: "3", study: "1" });
  }
  const bad = linkedUrl(
    question,
    { origin: lesson.id, step: 22, destinationStep: 22 },
    hash("library/" + lesson.id + "?from=" + article.id + "&step=99"),
  );
  assert.ok(!query(bad).has("step"));
  assert.ok(!query(backUrl(lesson, {}, hash(bad))).has("step"));
});
