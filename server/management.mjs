import { createHash, randomBytes, randomUUID } from "node:crypto";
import { requireValue } from "./input.mjs";
import { transaction } from "./storage/transaction.mjs";

const digest = (value) => createHash("sha256").update(value).digest("hex");

export function requireAdmin(actor, webOnly = false) {
  requireValue(
    actor?.role === "admin" && !actor.disabled && (!webOnly || !actor.clientId),
    "仅管理员可以执行此操作。",
    403,
  );
}

// A native client credential has its own namespace and cannot be exchanged
// for a browser session. Only a signed-in admin may issue or revoke one.
export function managementStore(db, now) {
  db.exec(`CREATE TABLE IF NOT EXISTS management_clients (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, digest TEXT NOT NULL UNIQUE,
    created_by TEXT NOT NULL REFERENCES users(id), created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS management_events (
    id INTEGER PRIMARY KEY, actor_id TEXT NOT NULL, client_id TEXT,
    action TEXT NOT NULL, target TEXT NOT NULL, created_at INTEGER NOT NULL);`);
  function log(actor, action, target) {
    db.prepare(
      `INSERT INTO management_events(actor_id,client_id,action,target,created_at)
      VALUES(?,?,?,?,?)`,
    ).run(actor.id, actor.clientId ?? null, action, target, now());
  }
  return {
    log,
    authenticate(token) {
      if (!/^loga_[A-Za-z0-9_-]{43}$/.test(token)) return null;
      return db
        .prepare(
          `SELECT u.id,u.username,u.role,c.id AS clientId FROM management_clients c
        JOIN users u ON u.id=c.created_by WHERE c.digest=? AND c.revoked=0
        AND c.expires_at>? AND u.disabled=0 AND u.role='admin'`,
        )
        .get(digest(token), now());
    },
    events(actor) {
      requireAdmin(actor);
      return db
        .prepare(
          `SELECT e.id,u.username AS actor,c.name AS client,e.action,
        e.target,e.created_at AS createdAt FROM management_events e
        JOIN users u ON u.id=e.actor_id LEFT JOIN management_clients c ON c.id=e.client_id
        ORDER BY e.id DESC LIMIT 100`,
        )
        .all();
    },
    clients(actor) {
      requireAdmin(actor, true);
      return db
        .prepare(
          `SELECT id,name,created_at AS createdAt,expires_at AS expiresAt,revoked
        FROM management_clients ORDER BY created_at DESC`,
        )
        .all();
    },
    createClient(actor, { name, days = 90 }) {
      requireAdmin(actor, true);
      requireValue(
        typeof name === "string" &&
          name.trim() &&
          name.length <= 48 &&
          !/[\u0000-\u001f]/.test(name),
        "请填写 1–48 字的应用名称。",
      );
      requireValue(
        Number.isInteger(days) && days >= 1 && days <= 365,
        "有效期需为 1–365 天。",
      );
      return transaction(db, () => {
        const token = "loga_" + randomBytes(32).toString("base64url");
        const id = randomUUID(),
          createdAt = now(),
          expiresAt = createdAt + days * 86400000;
        db.prepare(
          `INSERT INTO management_clients(id,name,digest,created_by,created_at,expires_at)
          VALUES(?,?,?,?,?,?)`,
        ).run(id, name.trim(), digest(token), actor.id, createdAt, expiresAt);
        log(actor, "client.created", name.trim());
        return { id, name: name.trim(), token, createdAt, expiresAt };
      });
    },
    revokeClient(actor, id) {
      requireAdmin(actor, true);
      return transaction(db, () => {
        const row =
          typeof id === "string" &&
          db
            .prepare(
              "UPDATE management_clients SET revoked=1 WHERE id=? AND revoked=0 RETURNING name",
            )
            .get(id);
        requireValue(row, "未找到有效的应用授权。", 404);
        log(actor, "client.revoked", row.name);
        return { revoked: true };
      });
    },
  };
}
