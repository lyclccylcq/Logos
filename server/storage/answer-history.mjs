import { transaction } from "./transaction.mjs";

// workspace.content stays complete for rollback. Sequence numbers count from
// the oldest array position, preserving even duplicate legacy IDs and times.
function fields(attempt, seq) {
  return [
    seq,
    Number.isFinite(attempt.at) ? attempt.at : 0,
    attempt.source ?? null,
    attempt.sessionId ?? null,
    attempt.id ?? null,
    JSON.stringify(attempt),
  ];
}

function matches(db, attempts) {
  let seq = attempts.length;
  const rows = db.prepare(
    "SELECT seq,at,source,session_id,request_id,content FROM answer_history ORDER BY seq DESC",
  );
  rows.setReturnArrays(true);
  for (const row of rows.iterate()) {
    if (!seq) return false;
    const expected = fields(attempts[attempts.length - seq], seq);
    if (row.some((value, index) => value !== expected[index])) return false;
    seq--;
  }
  return seq === 0;
}

function insert(db, attempts, previousCount) {
  const write = db.prepare(
    "INSERT INTO answer_history(seq,at,source,session_id,request_id,content) VALUES(?,?,?,?,?,?)",
  );
  for (let seq = previousCount + 1; seq <= attempts.length; seq++)
    write.run(...fields(attempts[attempts.length - seq], seq));
}

function rebuild(db, attempts) {
  db.exec("DELETE FROM answer_history");
  insert(db, attempts, 0);
  if (!matches(db, attempts))
    throw new Error("回答记录校验未通过，已取消迁移。");
}

function mark(db, state) {
  const active = state.sessions
    .filter((s) => s.status === "active")
    .map((s) => s.id);
  db.prepare(
    "INSERT OR REPLACE INTO answer_history_state(id,revision,total,active) VALUES(1,?,?,?)",
  ).run(state.revision, state.attempts.length, JSON.stringify(active));
}

export function initializeAnswerHistory(db) {
  return transaction(db, () => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS answer_history (
        seq INTEGER PRIMARY KEY, at INTEGER NOT NULL, source TEXT, session_id TEXT,
        request_id TEXT, content TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS answer_history_by_time ON answer_history(at DESC,seq DESC);
      CREATE TABLE IF NOT EXISTS answer_history_state (
        id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, total INTEGER NOT NULL, active TEXT NOT NULL
      );
      CREATE TRIGGER IF NOT EXISTS invalidate_answer_history AFTER UPDATE OF content ON workspace
      BEGIN DELETE FROM answer_history_state; END;
    `);
    const state = JSON.parse(
      db.prepare("SELECT content FROM workspace WHERE id=1").get().content,
    );
    if (!matches(db, state.attempts)) rebuild(db, state.attempts);
    mark(db, state);
  });
}
