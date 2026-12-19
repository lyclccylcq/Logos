import { transaction } from "./transaction.mjs";

export class DraftConflict extends Error {
  constructor(draft) {
    super("草稿已在其他页面更新，请选择要保留的内容。");
    this.status = 409;
    this.draft = draft;
  }
}

export class ReadingConflict extends Error {
  constructor(note) {
    super("笔记已在其他页面更新，请先刷新后核对内容。");
    this.status = 409;
    this.note = note;
  }
}

// Both tables predate multi-user support. Only the two static names below
// enter the SQL. Always resolve the account connection at the call site.
function versionedText(table, Conflict) {
  function read(db, id) {
    return (
      db
        .prepare(
          `SELECT content, version, updated_at AS updatedAt FROM ${table} WHERE id=?`,
        )
        .get(id) || { content: "", version: 0, updatedAt: null }
    );
  }

  function save(db, id, content, version) {
    return transaction(db, () => {
      const previous = read(db, id);
      // A retry after a lost response has already succeeded.
      if (previous.content === content) return previous;
      if (previous.version !== version) throw new Conflict(previous);
      const next = { content, version: version + 1, updatedAt: Date.now() };
      db.prepare(
        `INSERT INTO ${table} (id,content,version,updated_at) VALUES (?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET content=excluded.content,
           version=excluded.version, updated_at=excluded.updated_at`,
      ).run(id, content, next.version, next.updatedAt);
      return next;
    });
  }

  return { read, save };
}

export const drafts = versionedText("drafts", DraftConflict);
export const readingNotes = versionedText("reading_notes", ReadingConflict);

// Must share the answer transaction. Keep an empty, versioned row so a late
// save cannot restore the answer, or overwrite a newer edit from another tab.
export function clearSubmittedDraft(db, id, content) {
  db.prepare(
    "UPDATE drafts SET content='', version=version+1, updated_at=? WHERE id=? AND content=?",
  ).run(Date.now(), id, content);
}
