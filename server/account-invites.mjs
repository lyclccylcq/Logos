import { createHash, randomBytes, randomUUID } from "node:crypto";
import { requireValue } from "./input.mjs";
import { requireAdmin } from "./management.mjs";
import { transaction } from "./storage/transaction.mjs";

const digest = (value) => createHash("sha256").update(value).digest("hex");
const invalid = "邀请码无效、已过期或已用完，请重新获取链接。";

export function accountInvites(db, now, log) {
  db.exec(`CREATE TABLE IF NOT EXISTS registration_invites (
    id TEXT PRIMARY KEY, digest TEXT NOT NULL UNIQUE, created_by TEXT NOT NULL,
    max_uses INTEGER NOT NULL, uses INTEGER NOT NULL DEFAULT 0, expires_at INTEGER NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);`);
  const columns = db.prepare("PRAGMA table_info(registration_invites)").all();
  if (!columns.some((column) => column.name === "target_id"))
    db.exec(
      "ALTER TABLE registration_invites ADD COLUMN target_id TEXT REFERENCES users(id)",
    );

  function create(actor, maxUses, lifetime, target = null) {
    const code = randomBytes(24).toString("base64url"),
      id = randomUUID();
    const createdAt = now(),
      expiresAt = createdAt + lifetime;
    db.prepare(
      `INSERT INTO registration_invites(id,digest,created_by,max_uses,expires_at,created_at,target_id)
      VALUES(?,?,?,?,?,?,?)`,
    ).run(
      id,
      digest(code),
      actor.id,
      maxUses,
      expiresAt,
      createdAt,
      target?.id ?? null,
    );
    return {
      id,
      code,
      createdAt,
      expiresAt,
      maxUses,
      username: target?.username ?? null,
    };
  }

  function invalidate(user) {
    db.prepare(
      "UPDATE registration_invites SET revoked=1 WHERE target_id=? AND uses<max_uses AND expires_at>?",
    ).run(user.id, now());
  }
  return {
    invalidate,
    // Called within the same transaction as user creation, device and session issuance.
    consume(code) {
      requireValue(
        typeof code === "string" && /^[A-Za-z0-9_-]{32}$/.test(code.trim()),
        invalid,
      );
      const row = db
        .prepare(
          `UPDATE registration_invites SET uses=uses+1
        WHERE digest=? AND revoked=0 AND uses<max_uses AND expires_at>?
        RETURNING id,target_id AS targetId`,
        )
        .get(digest(code.trim()), now());
      requireValue(row, invalid);
      return row;
    },
    list(actor) {
      requireAdmin(actor);
      return db
        .prepare(
          `WITH visible AS (
        SELECT i.id,i.max_uses AS maxUses,i.uses,i.expires_at AS expiresAt,
          i.revoked,i.created_at AS createdAt,NULL AS username,i.rowid AS seq
        FROM registration_invites i
        WHERE i.target_id IS NULL
      )
      SELECT id,maxUses,uses,expiresAt,revoked,createdAt,username FROM visible
      WHERE (revoked=0 AND uses<maxUses AND expiresAt>?)
        OR seq IN (SELECT seq FROM visible ORDER BY createdAt DESC,seq DESC LIMIT 100)
      ORDER BY createdAt DESC,seq DESC`,
        )
        .all(now())
        .map((row) => ({ ...row, revoked: Boolean(row.revoked) }));
    },
    createInvite(actor, { maxUses = 1, days = 7 } = {}) {
      requireAdmin(actor);
      requireValue(
        Number.isInteger(maxUses) &&
          maxUses >= 1 &&
          maxUses <= 20 &&
          Number.isInteger(days) &&
          days >= 1 &&
          days <= 30,
        "邀请限 1–20 人使用，有效期为 1–30 天。",
      );
      return transaction(db, () => {
        const result = create(actor, maxUses, days * 86400000);
        log(actor, "invite.created", result.id);
        return result;
      });
    },
    // The server-side entry point is the only source of targeted links.
    ownerLink(owner) {
      requireAdmin(owner, true);
      return transaction(db, () => {
        requireValue(owner.id === "owner", "管理员账号无效。");
        invalidate(owner);
        return create(owner, 1, 15 * 60_000, owner);
      });
    },
    revokeInvite(actor, id) {
      requireAdmin(actor);
      return transaction(db, () => {
        const row =
          typeof id === "string" &&
          db
            .prepare(
              `UPDATE registration_invites SET revoked=1
          WHERE id=? AND revoked=0 AND uses<max_uses AND expires_at>?
          AND target_id IS NULL RETURNING id`,
            )
            .get(id, now());
        requireValue(row, "没有找到可撤销的邀请。", 404);
        log(actor, "invite.revoked", row.id);
        return { revoked: true };
      });
    },
  };
}
