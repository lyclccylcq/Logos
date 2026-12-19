import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { initialWorkspace } from "../server/seed.mjs";
import { learningStats } from "../shared/learning.mjs";
import { migrateSeededActivity } from "../server/seed-cleanup.mjs";

test("editing an initial card cannot change another account or a future workspace", () => {
  const first = initialWorkspace();
  const second = initialWorkspace();
  const original = second.questions[0].checkpoints.length;
  first.questions[0].checkpoints.push({ label: "private example" });
  first.points.pop();
  assert.equal(second.questions[0].checkpoints.length, original);
  assert.equal(second.points.length, first.points.length + 1);
  assert.deepEqual(initialWorkspace(), second);
});

test("new accounts have no activity, mastery, notes, bookmarks or synthetic completion", () => {
  const state = initialWorkspace();
  for (const key of ["attempts", "sessions", "views", "bookmarks"])
    assert.deepEqual(state[key], []);
  assert.deepEqual(state.mastery, {});
  assert.deepEqual(state.notes, {});
  assert.equal(state.examples, false);
  assert.ok(
    [...learningStats(state).points.values()].every(
      (item) => item.stage === "new",
    ),
  );
});

test("legacy cleanup archives once and removes only explicitly marked seed data, preserving personal state", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE workspace(id INTEGER PRIMARY KEY,content TEXT NOT NULL); CREATE TABLE reading_progress(id TEXT PRIMARY KEY,completed INTEGER); INSERT INTO reading_progress VALUES('personal-section',1)",
  );
  const state = structuredClone(initialWorkspace());
  state.examples = true;
  state.revision = 23;
  state.attempts = [
    { id: "fixture", source: "example", score: 99 },
    {
      id: "example-personal",
      source: "demo",
      answer: "my real demo-mode answer",
    },
  ];
  state.views = [
    { pointId: "gc", source: "example" },
    { pointId: "hashmap", at: 100 },
  ];
  state.bookmarks = [
    { questionId: "q-gc", source: "example" },
    { questionId: "q-hashmap" },
  ];
  state.notes = { gc: "my note" };
  state.mastery = { gc: "understood" };
  state.sessions = [{ id: "personal-interview" }];
  const raw = JSON.stringify(state);
  db.prepare("INSERT INTO workspace VALUES(1,?)").run(raw);
  migrateSeededActivity(db);
  const after = JSON.parse(
    db.prepare("SELECT content FROM workspace").get().content,
  );
  assert.equal(after.revision, 24);
  assert.deepEqual(after.attempts, [state.attempts[1]]);
  assert.deepEqual(after.bookmarks, [state.bookmarks[1]]);
  assert.deepEqual(after.views, [state.views[1]]);
  for (const key of [
    "notes",
    "mastery",
    "sessions",
    "preferences",
    "points",
    "questions",
  ])
    assert.deepEqual(after[key], state[key]);
  assert.equal(
    db.prepare("SELECT content FROM workspace_seed_archive").get().content,
    raw,
  );
  const changes = db.prepare("SELECT total_changes() AS n").get().n;
  migrateSeededActivity(db);
  assert.equal(db.prepare("SELECT total_changes() AS n").get().n, changes);
  assert.equal(
    db.prepare("SELECT completed FROM reading_progress").get().completed,
    1,
  );
  db.close();
});
