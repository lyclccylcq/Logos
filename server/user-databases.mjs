import { initializeAnswerHistory } from "./storage/answer-history.mjs";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, chmodSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  initializeReadingTables,
  initializeWorkspace,
} from "./storage/schema.mjs";
import { migrateSeededActivity } from "./seed-cleanup.mjs";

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
      try {
        chmodSync(filename, 0o600);
        db.exec("PRAGMA cache_size=-2048");
        initializeWorkspace(db);
        initializeReadingTables(db);
        migrateSeededActivity(db);
        initializeAnswerHistory(db);
      } catch (error) {
        db.close();
        throw error;
      }
      connections.set(user.id, db);
      return db;
    },
    close() {
      for (const db of connections.values()) db.close();
      connections.clear();
    },
  };
}
