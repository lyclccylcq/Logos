import assert from "node:assert/strict";
import { test } from "node:test";
import { initialWorkspace } from "../server/seed.mjs";
import {
  DAY,
  learningStats,
  masteryFrom,
  nextReview,
} from "../shared/learning.mjs";

const midnight = Date.parse("2026-12-31T16:00:00Z");
const latest = { at: midnight, score: 86, mark: "answered", depth: 2 };

test("review, mastery and manual overrides agree across device time zones", () => {
  const previous = process.env.TZ;
  try {
    for (const zone of [
      "UTC",
      "Asia/Shanghai",
      "America/Los_Angeles",
      "Australia/Sydney",
    ]) {
      process.env.TZ = zone;
      const state = initialWorkspace();
      const q = state.questions[0];
      const before = { ...latest, at: midnight - 1 };
      assert.equal(masteryFrom([latest, before], midnight), "mastered");
      assert.equal(masteryFrom([latest, latest], midnight), "understood");
      assert.equal(
        masteryFrom([{ ...latest, score: 85 }, before], midnight),
        "understood",
      );
      assert.equal(
        masteryFrom([latest, before], midnight + 45 * DAY),
        "understood",
      );
      state.attempts = [
        {
          ...before,
          kind: "review",
          questionId: q.id,
          pointId: q.pointId,
          score: null,
        },
      ];
      const stats = learningStats(state, midnight);
      assert.equal(stats.due.length, 1);
      assert.equal(stats.reviewedToday.length, 0);
      assert.equal(stats.points.get(q.pointId).stage, "learning");
      state.mastery[q.pointId] = "familiar";
      const prior = learningStats(state, midnight - 1);
      assert.equal(prior.points.get(q.pointId).stage, "familiar");
      assert.equal(prior.reviewedToday.length, 1);
      assert.equal(prior.due.length, 0);
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("elapsed intervals stay anchored to answer time at score boundaries", () => {
  for (const [score, days] of [
    [null, 1],
    [49, 1 / 3],
    [50, 1],
    [71, 1],
    [72, 1],
    [77, 1],
    [78, 3],
  ])
    assert.equal(nextReview([{ ...latest, score }]), midnight + days * DAY);
  assert.equal(
    nextReview([{ ...latest, mark: "unknown" }]),
    midnight + DAY / 3,
  );
});
