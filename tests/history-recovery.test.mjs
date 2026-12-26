import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initializeAnswerHistory } from "../server/storage/answer-history.mjs";

test("process exit mid-backfill, retry and rollback to a legacy writer preserve both histories", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "logos-interrupted-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "user.sqlite");
  const db = new DatabaseSync(path);
  t.after(() => db.close());
  db.exec(
    "PRAGMA journal_mode=WAL; CREATE TABLE workspace(id INTEGER PRIMARY KEY,content TEXT NOT NULL)",
  );
  const first = { id: "same", at: 5, answer: "earlier" };
  const legacy = {
    revision: 1,
    sessions: [],
    attempts: [first],
    notes: { n: "legacy note" },
  };
  const json = () => db.prepare("SELECT content FROM workspace").get().content;
  const check = () =>
    db
      .prepare("SELECT content FROM answer_history ORDER BY seq DESC")
      .all()
      .map((row) => JSON.parse(row.content));
  db.prepare("INSERT INTO workspace VALUES(1,?)").run(JSON.stringify(legacy));
  initializeAnswerHistory(db);
  legacy.attempts.unshift({ ...first, answer: "newer" });
  legacy.revision++;
  db.prepare("UPDATE workspace SET content=?").run(JSON.stringify(legacy));
  assert.equal(
    db.prepare("SELECT revision FROM answer_history_state").get(),
    undefined,
  );
  const child = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import { DatabaseSync } from "node:sqlite";
    import { initializeAnswerHistory } from "./server/storage/answer-history.mjs";
    const db=new DatabaseSync(process.argv[1]);
    db.function("stop_now",()=>process.exit(75));
    db.exec("CREATE TEMP TRIGGER stop AFTER INSERT ON answer_history WHEN NEW.seq=1 BEGIN SELECT stop_now(); END;");
    initializeAnswerHistory(db);
  `,
      path,
    ],
    { encoding: "utf8", timeout: 20000 },
  );
  assert.equal(child.status, 75, child.stderr);
  assert.equal(
    db.prepare("PRAGMA integrity_check").get().integrity_check,
    "ok",
  );
  assert.equal(json(), JSON.stringify(legacy));
  assert.deepEqual(check(), [first]);
  for (let i = 0; i < 2; i++) {
    initializeAnswerHistory(db);
    assert.deepEqual(check(), legacy.attempts);
    assert.equal(json(), JSON.stringify(legacy));
  }
});
