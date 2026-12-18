import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { initialWorkspace } from "./seed.mjs";
import { repositoryKnowledgePack } from "../content/interview-2026-12/index.mjs";
import { mergeKnowledgePack } from "./knowledge-import.mjs";
import { initializeReadingLibrary, readingStore } from "./reading-library.mjs";
import { accessSessionStore } from "./access-sessions.mjs";
import { migrateSeededActivity } from "./seed-cleanup.mjs";
import { multiUser, requestUser, requireUser } from "./request-user.mjs";
import { sharedCards } from "./shared-cards.mjs";
import { userDatabases } from "./user-databases.mjs";
import { accountStore } from "./accounts.mjs";
import { secretStorage } from "./secret-storage.mjs";
import { publicUrl } from "./public-network.mjs";
import { teacherNotes } from "./teacher-notes.mjs";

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
export const sharedDatabase = database;
const profiles = userDatabases(database, path);
const personalDatabase = () =>
  multiUser ? profiles.get(requireUser()) : database;
const secrets = multiUser
  ? secretStorage(
      process.env.LOGOS_SECRET_FILE || join(dirname(path), "ai-secret.key"),
    )
  : null;
export const library = readingStore(database, { personal: personalDatabase });
export const teacher = teacherNotes(personalDatabase);
export const accessSessions = accessSessionStore(database);
export const accounts = multiUser
  ? accountStore(database, accessSessions)
  : null;

const cards = multiUser ? sharedCards(database) : null;
export function mutateAction(body, apply) {
  if (cards?.handles(body))
    return cards.change(body, requireUser(), readWorkspace, apply);
  if (
    requestUser()?.role === "admin" &&
    !(
      body?.type === "preferences" &&
      body.value &&
      typeof body.value === "object" &&
      !Array.isArray(body.value) &&
      Object.keys(body.value).every((key) =>
        ["theme", "displayName"].includes(key),
      )
    )
  ) {
    throw Object.assign(new Error("管理员只能维护共享卡片和账号设置。"), {
      public: true,
      status: 403,
    });
  }
  return mutateWorkspace((state) => apply(state, body));
}

export function readWorkspace() {
  const database = personalDatabase();
  const state = JSON.parse(
    database.prepare("SELECT content FROM workspace WHERE id = 1").get()
      .content,
  );
  return cards ? cards.attach(state, requireUser()) : state;
}

export function readDraft(id) {
  const database = personalDatabase();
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
  const database = personalDatabase();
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
  const database = personalDatabase();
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
  profiles.close();
  database.close();
}

export function mutateWorkspace(change) {
  const database = personalDatabase();
  database.exec("BEGIN IMMEDIATE");
  try {
    const state = readWorkspace();
    change(state);
    state.revision += 1;
    database
      .prepare("UPDATE workspace SET content = ? WHERE id = 1")
      .run(JSON.stringify(cards ? cards.personal(state) : state));
    database.exec("COMMIT");
    return state;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

export function readConfig() {
  const database = personalDatabase();
  const row = database
    .prepare("SELECT content FROM ai_settings WHERE id = 1")
    .get();
  const saved = row ? JSON.parse(row.content) : {};
  const owner = !multiUser || requestUser()?.id === "owner";
  const apiKey = multiUser
    ? saved.keyCipher
      ? secrets.decrypt(saved.keyCipher, requireUser().id)
      : owner && !saved.disableEnvironmentKey
        ? process.env.AI_API_KEY
        : ""
    : process.env.AI_API_KEY;
  return {
    baseUrl:
      saved.baseUrl ||
      (owner && process.env.AI_BASE_URL) ||
      "https://api.openai.com/v1",
    model: saved.model || (owner && process.env.AI_MODEL) || "gpt-4.1-mini",
    configured: Boolean(apiKey),
    preview: process.env.LOGOS_PREVIEW === "1",
    ...(multiUser
      ? {
          multiUser: true,
          user: accounts.publicUser(requireUser()),
          keyConfigured: Boolean(apiKey),
        }
      : {}),
  };
}
export function aiCredentials() {
  const config = readConfig();
  if (!multiUser) return { ...config, apiKey: process.env.AI_API_KEY || "" };
  const saved = JSON.parse(
    personalDatabase()
      .prepare("SELECT content FROM ai_settings WHERE id=1")
      .get()?.content || "{}",
  );
  return {
    ...config,
    apiKey: saved.keyCipher
      ? secrets.decrypt(saved.keyCipher, requireUser().id)
      : requireUser().id === "owner" && !saved.disableEnvironmentKey
        ? process.env.AI_API_KEY || ""
        : "",
  };
}

export function saveConfig({ baseUrl, model, apiKey, clearKey = false }) {
  const database = personalDatabase();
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
  if (multiUser) publicUrl(baseUrl);
  if (typeof model !== "string" || !model.trim() || model.length > 200)
    throw new Error("请填写有效的模型名称。");
  let extra = {};
  if (multiUser) {
    const old = JSON.parse(
      database.prepare("SELECT content FROM ai_settings WHERE id=1").get()
        ?.content || "{}",
    );
    if (
      apiKey !== undefined &&
      (typeof apiKey !== "string" ||
        apiKey.length > 2000 ||
        /[\r\n]/.test(apiKey))
    )
      throw new Error("API Key 格式无效。");
    if (
      old.keyCipher &&
      !apiKey &&
      !clearKey &&
      new URL(old.baseUrl).origin !== url.origin
    )
      throw new Error("更换服务提供商时，请重新填写 API Key。");
    extra = {
      keyCipher: clearKey
        ? null
        : apiKey
          ? secrets.encrypt(apiKey.trim(), requireUser().id)
          : old.keyCipher || null,
      disableEnvironmentKey:
        clearKey ||
        old.disableEnvironmentKey ||
        (requireUser().id === "owner" &&
          new URL(
            old.baseUrl ||
              process.env.AI_BASE_URL ||
              "https://api.openai.com/v1",
          ).origin !== url.origin) ||
        false,
    };
  }
  database
    .prepare(
      "INSERT INTO ai_settings (id, content) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET content = excluded.content",
    )
    .run(
      JSON.stringify({
        baseUrl: baseUrl.replace(/\/+$/, ""),
        model: model.trim(),
        ...extra,
      }),
    );
  return readConfig();
}
