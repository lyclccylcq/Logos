import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { initialWorkspace } from "./seed.mjs";
import { repositoryKnowledgePack } from "../content/interview-2026-12/index.mjs";
import { mergeKnowledgePack } from "./knowledge-import.mjs";
import { initializeReadingLibrary, readingStore } from "./reading-library.mjs";
import { accessSessionStore } from "./access-sessions.mjs";
import { migrateSeededActivity } from "./seed-cleanup.mjs";

const path = process.env.LOGOS_DB_PATH || resolve("data/logos.sqlite");
mkdirSync(dirname(path), { recursive: true });
const database = new DatabaseSync(path);
database.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
database.exec(
  "CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK (id = 1), content TEXT NOT NULL)",
);
database.exec(
  "CREATE TABLE IF NOT EXISTS ai_settings (id INTEGER PRIMARY KEY CHECK (id = 1), content TEXT NOT NULL)",
);
database.exec(
  "CREATE TABLE IF NOT EXISTS drafts (id TEXT PRIMARY KEY, content TEXT NOT NULL, version INTEGER NOT NULL, updated_at INTEGER NOT NULL)",
);
database
  .prepare("INSERT OR IGNORE INTO workspace (id, content) VALUES (1, ?)")
  .run(JSON.stringify(initialWorkspace()));

// Install reviewed knowledge once, atomically, without replacing personal data.
database.exec("BEGIN IMMEDIATE");
try {
  const before = JSON.parse(
    database.prepare("SELECT content FROM workspace WHERE id = 1").get()
      .content,
  );
  const imported = mergeKnowledgePack(before, repositoryKnowledgePack);
  if (imported.report.changed) {
    imported.state.revision = before.revision + 1;
    database
      .prepare("UPDATE workspace SET content = ? WHERE id = 1")
      .run(JSON.stringify(imported.state));
    console.log(
      "Reviewed knowledge imported: " + JSON.stringify(imported.report.counts),
    );
  }
  database.exec("COMMIT");
} catch (error) {
  database.exec("ROLLBACK");
  database.close();
  throw error;
}

initializeReadingLibrary(database);
migrateSeededActivity(database);
export const library = readingStore(database);
export const accessSessions = accessSessionStore(database);

export function readWorkspace() {
  return JSON.parse(
    database.prepare("SELECT content FROM workspace WHERE id = 1").get()
      .content,
  );
}

export function readDraft(id) {
  return (
    database
      .prepare(
        "SELECT content, version, updated_at AS updatedAt FROM drafts WHERE id = ?",
      )
      .get(id) || { content: "", version: 0, updatedAt: null }
  );
}

export class DraftConflict extends Error {
  constructor(draft) {
    super("草稿已在其他页面更新，请选择要保留的内容。");
    this.status = 409;
    this.draft = draft;
  }
}

export function saveDraft(id, content, version) {
  database.exec("BEGIN IMMEDIATE");
  try {
    const existing = readDraft(id);
    if (existing.content === content) {
      database.exec("COMMIT");
      return existing;
    }
    if (existing.version !== version) throw new DraftConflict(existing);
    const next = {
      content,
      version: existing.version + 1,
      updatedAt: Date.now(),
    };
    database
      .prepare(
        "INSERT INTO drafts (id, content, version, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET content = excluded.content, version = excluded.version, updated_at = excluded.updated_at",
      )
      .run(id, content, next.version, next.updatedAt);
    database.exec("COMMIT");
    return next;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

// The empty versioned row prevents older clients from restoring submitted text.
// Run this inside the transaction that stores the corresponding answer.
export function clearSubmittedDraft(id, content) {
  database
    .prepare(
      "UPDATE drafts SET content = '', version = version + 1, updated_at = ? WHERE id = ? AND content = ?",
    )
    .run(Date.now(), id, content);
}

export function databaseReady() {
  return Boolean(
    database.prepare("SELECT 1 FROM workspace WHERE id = 1").get(),
  );
}

export function closeDatabase() {
  database.close();
}

export function mutateWorkspace(change) {
  database.exec("BEGIN IMMEDIATE");
  try {
    const state = readWorkspace();
    change(state);
    state.revision += 1;
    database
      .prepare("UPDATE workspace SET content = ? WHERE id = 1")
      .run(JSON.stringify(state));
    database.exec("COMMIT");
    return state;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

export function readConfig() {
  const row = database
    .prepare("SELECT content FROM ai_settings WHERE id = 1")
    .get();
  const saved = row ? JSON.parse(row.content) : {};
  return {
    baseUrl:
      saved.baseUrl || process.env.AI_BASE_URL || "https://api.openai.com/v1",
    model: saved.model || process.env.AI_MODEL || "gpt-4.1-mini",
    configured: Boolean(process.env.AI_API_KEY),
    preview: process.env.LOGOS_PREVIEW === "1",
  };
}

export function saveConfig({ baseUrl, model }) {
  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error("请填写有效的 API Base URL。");
  }
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "API 地址需要使用 HTTP 或 HTTPS，且不能包含密钥或查询参数。",
    );
  }
  if (
    url.protocol === "http:" &&
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  ) {
    throw new Error("远程 API 地址需要使用 HTTPS。");
  }
  if (typeof model !== "string" || !model.trim() || model.length > 200)
    throw new Error("请填写有效的模型名称。");
  database
    .prepare(
      "INSERT INTO ai_settings (id, content) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET content = excluded.content",
    )
    .run(
      JSON.stringify({
        baseUrl: baseUrl.replace(/\/+$/, ""),
        model: model.trim(),
      }),
    );
  return readConfig();
}
