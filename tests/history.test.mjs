import { DatabaseSync } from "node:sqlite";
import {
  initializeAnswerHistory,
  readAnswerPage,
  historyState,
} from "../server/storage/answer-history.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { historyPage, workspaceResponse } from "../server/learning/summary.mjs";
import { learningStats } from "../shared/learning.mjs";
import { historySources, matchesSource } from "../shared/history.mjs";
import { initialWorkspace } from "../server/seed.mjs";

function historyFixture() {
  const state = initialWorkspace();
  state.sessions = [{ id: "active", status: "active", turns: [] }];
  state.attempts = Array.from({ length: 81 }, (_, i) => ({
    id: "i" + i,
    answer: "private-" + i,
    at: 50000 - (i % 5),
    source: ["ai", "example", "demo"][i % 3],
    mark: "answered",
    pointId: state.questions[0].pointId,
    questionId: state.questions[0].id,
    score: i % 4 === 0 ? null : i,
    ...(i === 7 ? { sessionId: "active" } : {}),
  }));
  return state;
}

test("analytics buckets and stable pages match the original filtered sort, including ties", (t) => {
  const state = historyFixture();
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("CREATE TABLE workspace(id INTEGER PRIMARY KEY,content TEXT)");
  db.prepare("INSERT INTO workspace VALUES(1,?)").run(JSON.stringify(state));
  initializeAnswerHistory(db);
  const marker = historyState(db);

  const visible = learningStats({
    ...state,
    attempts: state.attempts.filter((a) => !a.sessionId),
  });
  const { summary } = workspaceResponse(state, null, "analytics");
  assert.equal(summary.weakCount, visible.weak.length);
  assert.equal(summary.dueCount, visible.due.length);
  assert.equal(JSON.stringify(summary).includes("private-"), false);
  for (const source of historySources) {
    const expected = visible.attempts.filter((a) => matchesSource(a, source));
    const items = [];
    let offset = 0;
    do {
      const page = historyPage(state, {
        source,
        limit: 7,
        offset,
        revision: String(state.revision),
      });
      const indexed = readAnswerPage(db, marker, 0, {
        source,
        limit: 7,
        offset,
        revision: String(state.revision),
      });
      assert.deepEqual(indexed, page);
      items.push(...page.items);
      offset = page.next;
    } while (offset !== null);
    assert.deepEqual(items, expected);
    assert.equal(summary.groups[source].count, expected.length);
    assert.equal(
      summary.groups[source].sum,
      expected.reduce((sum, row) => sum + (row.score ?? 0), 0),
    );
  }
});
