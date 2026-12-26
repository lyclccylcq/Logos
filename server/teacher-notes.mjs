import { transaction } from "./storage/transaction.mjs";
import { stageSize } from "../shared/teacher.mjs";

// Resolve the account's connection for each synchronous operation. A connection
// may be evicted from the profile cache while a model response is streaming.
export function teacherNotes(personal) {
  const initialized = new WeakSet();
  function database() {
    const db = personal();
    if (!initialized.has(db)) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS teacher_summaries (
          id INTEGER PRIMARY KEY, createdAt INTEGER NOT NULL, content TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS teacher_questions (
          id INTEGER PRIMARY KEY, createdAt INTEGER NOT NULL,
          kind TEXT NOT NULL, target TEXT NOT NULL, title TEXT NOT NULL,
          question TEXT NOT NULL, quote TEXT NOT NULL, answer TEXT NOT NULL,
          summaryId INTEGER REFERENCES teacher_summaries(id)
        );
        CREATE INDEX IF NOT EXISTS teacher_thread ON teacher_questions(kind, target, id);
        CREATE INDEX IF NOT EXISTS teacher_stage ON teacher_questions(summaryId, id);
      `);
      initialized.add(db);
    }
    return db;
  }
  function pending() {
    return database()
      .prepare(
        "SELECT count(*) AS n FROM teacher_questions WHERE summaryId IS NULL",
      )
      .get().n;
  }
  function thread(kind, target, limit = 8) {
    return database()
      .prepare(
        "SELECT * FROM teacher_questions WHERE kind=? AND target=? ORDER BY id DESC LIMIT ?",
      )
      .all(kind, target, limit)
      .reverse();
  }
  return {
    thread,
    save({ kind, target, title, question, quote }, answer) {
      const entry = database()
        .prepare(
          `
        INSERT INTO teacher_questions(createdAt,kind,target,title,question,quote,answer)
        VALUES(?,?,?,?,?,?,?) RETURNING *
      `,
        )
        .get(Date.now(), kind, target, title, question, quote, answer);
      return { entry, pending: pending() };
    },
    stage() {
      return database()
        .prepare(
          "SELECT * FROM teacher_questions WHERE summaryId IS NULL ORDER BY id LIMIT ?",
        )
        .all(stageSize);
    },
    summarize(entries, content) {
      const db = database();
      return transaction(db, () => {
        const { lastInsertRowid } = db
          .prepare(
            "INSERT INTO teacher_summaries(createdAt,content) VALUES(?,?)",
          )
          .run(Date.now(), JSON.stringify(content));
        const assign = db.prepare(
          "UPDATE teacher_questions SET summaryId=? WHERE id=? AND summaryId IS NULL",
        );
        for (const item of entries) {
          if (!assign.run(lastInsertRowid, item.id).changes)
            throw new Error("Stage already summarized");
        }
        return lastInsertRowid;
      });
    },
    page({ summaries, before, search }) {
      const db = database();
      const limit = summaries ? 5 : 15;
      const rows = summaries
        ? db
            .prepare(
              // Empty reviews close a batch without adding a blank note. Filter
              // before LIMIT so older notes (including legacy reviews) stay reachable.
              `SELECT * FROM teacher_summaries WHERE id < ?
               AND (json_array_length(content, '$.gaps') > 0
                 OR json_array_length(content, '$.pitfalls') > 0
                 OR json_array_length(content, '$.checks') > 0)
               ORDER BY id DESC LIMIT ?`,
            )
            .all(before, limit + 1)
        : db
            .prepare(
              `
            SELECT * FROM teacher_questions WHERE id < ?
              AND (?='' OR instr(lower(title||question||quote||answer),lower(?))>0)
            ORDER BY id DESC LIMIT ?
          `,
            )
            .all(before, search, search, limit + 1);
      const more = rows.length > limit;
      if (more) rows.pop();
      if (summaries) {
        const sources = db.prepare(
          "SELECT * FROM teacher_questions WHERE summaryId=? ORDER BY id",
        );
        for (const row of rows) {
          // Older open tabs read .length on all three fields. New notes only store gaps.
          row.content = {
            pitfalls: [],
            checks: [],
            ...JSON.parse(row.content),
          };
          row.entries = sources.all(row.id);
        }
      }
      return { items: rows, more, pending: pending() };
    },
    export() {
      const db = database();
      return {
        questions: db
          .prepare("SELECT * FROM teacher_questions ORDER BY id")
          .all(),
        summaries: db
          .prepare("SELECT * FROM teacher_summaries ORDER BY id")
          .all()
          .map((row) => ({ ...row, content: JSON.parse(row.content) })),
      };
    },
  };
}
