import { initialWorkspace } from "../seed.mjs";
import { repositoryKnowledgePack } from "../../content/interview-2026-12/index.mjs";
import { mergeKnowledgePack } from "../knowledge-import.mjs";
import { transaction } from "./transaction.mjs";

export function initializeReadingTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS reading_notes (
      id TEXT PRIMARY KEY, content TEXT NOT NULL, version INTEGER NOT NULL, updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reading_progress (
      id TEXT PRIMARY KEY, completed INTEGER NOT NULL, updated_at INTEGER NOT NULL
    );
  `);
}

// The owner's database also holds the shared content. Member databases need
// the same personal tables and reviewed cards, never copies of the articles.
export function initializeWorkspace(db) {
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS workspace (
      id INTEGER PRIMARY KEY CHECK(id=1), content TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ai_settings (
      id INTEGER PRIMARY KEY CHECK(id=1), content TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS drafts (
      id TEXT PRIMARY KEY, content TEXT NOT NULL, version INTEGER NOT NULL, updated_at INTEGER NOT NULL
    );
  `);
  return transaction(db, () => {
    const row = db.prepare("SELECT content FROM workspace WHERE id=1").get();
    const before = row ? JSON.parse(row.content) : initialWorkspace();
    const { state, report } = mergeKnowledgePack(
      before,
      repositoryKnowledgePack,
    );
    if (!row || report.changed) {
      state.revision = before.revision + 1;
      db.prepare(
        "INSERT INTO workspace(id,content) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content",
      ).run(JSON.stringify(state));
    }
    return report;
  });
}
