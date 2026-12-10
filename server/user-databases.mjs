import { DatabaseSync } from "node:sqlite";
import { mkdirSync, chmodSync } from "node:fs";
import { dirname, join } from "node:path";
import { initialWorkspace } from "./seed.mjs";
import { repositoryKnowledgePack } from "../content/interview-2026-12/index.mjs";
import { mergeKnowledgePack } from "./knowledge-import.mjs";

export function userDatabases(shared, sharedPath) {
  const connections = new Map();
  return {
    get(user) {
      if (!user?.id)
        throw Object.assign(new Error("请先登录。"), { status: 401 });
      if (user.id === "owner") return shared;
      if (!/^[a-f0-9-]{36}$/.test(user.id))
        throw new Error("Invalid account identifier");
      if (connections.has(user.id)) return connections.get(user.id);
      if (connections.size >= 16) {
        const [id, db] = connections.entries().next().value;
        db.close();
        connections.delete(id);
      }
      const folder = join(dirname(sharedPath), "users");
      mkdirSync(folder, { recursive: true, mode: 0o700 });
      const filename = join(folder, user.id + ".sqlite");
      const db = new DatabaseSync(filename);
      chmodSync(filename, 0o600);
      db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA cache_size=-2048;
        CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS ai_settings(id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY,content TEXT NOT NULL,version INTEGER NOT NULL,updated_at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS reading_notes(id TEXT PRIMARY KEY,content TEXT NOT NULL,version INTEGER NOT NULL,updated_at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS reading_progress(id TEXT PRIMARY KEY,completed INTEGER NOT NULL,updated_at INTEGER NOT NULL);`);
      const before = db
        .prepare("SELECT content FROM workspace WHERE id=1")
        .get();
      const workspace = before
        ? JSON.parse(before.content)
        : initialWorkspace();
      const imported = mergeKnowledgePack(workspace, repositoryKnowledgePack);
      if (!before || imported.report.changed)
        db.prepare(
          "INSERT INTO workspace(id,content) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content",
        ).run(JSON.stringify(imported.state));
      connections.set(user.id, db);
      return db;
    },
    close() {
      for (const db of connections.values()) db.close();
      connections.clear();
    },
  };
}
