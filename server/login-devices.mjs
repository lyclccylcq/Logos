import {
  createHash,
  createPublicKey,
  randomBytes,
  randomUUID,
  verify,
} from "node:crypto";
import { loginMessage } from "../shared/account.mjs";
import { fail, requireValue } from "./input.mjs";
import { transaction } from "./storage/transaction.mjs";

const digest = (token) => createHash("sha256").update(token).digest("hex");
const invalidDevice =
  "管理员需要使用已授权的浏览器，首次进入请使用服务器签发的管理员链接。";

// This label is for the account holder only. Do not retain the browser's
// full User-Agent, and never use it to decide whether a device is trusted.
function browserLabel(agent = "") {
  const browser = /Edg[A-Za-z]*\//.test(agent)
    ? "Edge"
    : /Firefox|FxiOS/.test(agent)
      ? "Firefox"
      : /Chrome|CriOS/.test(agent)
        ? "Chrome"
        : /Safari/.test(agent)
          ? "Safari"
          : "浏览器";
  const system = /iPhone|iPad|Android|Windows|Macintosh|Linux/.exec(agent)?.[0];
  return system
    ? browser + " · " + (system === "Macintosh" ? "macOS" : system)
    : browser;
}

function parseKey(encoded) {
  if (typeof encoded !== "string" || !/^[A-Za-z0-9_-]{122}$/.test(encoded))
    return null;
  try {
    const key = createPublicKey({
      key: Buffer.from(encoded, "base64url"),
      type: "spki",
      format: "der",
    });
    if (
      key.asymmetricKeyType === "ec" &&
      key.asymmetricKeyDetails.namedCurve === "prime256v1" &&
      key.export({ type: "spki", format: "der" }).toString("base64url") ===
        encoded
    )
      return key;
  } catch {}
  return null;
}

export function loginDevices(db, sessions, now) {
  // Keep the existing access_sessions layout readable by the previous release.
  // A session predating this table may enroll its browser exactly once.
  db.exec(`CREATE TABLE IF NOT EXISTS login_devices (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
    public_key TEXT NOT NULL, label TEXT NOT NULL, created_at INTEGER NOT NULL, last_used INTEGER NOT NULL,
    UNIQUE(user_id, public_key));
    CREATE TABLE IF NOT EXISTS device_sessions (
    digest TEXT PRIMARY KEY REFERENCES access_sessions(digest) ON DELETE CASCADE,
    device_id TEXT NOT NULL REFERENCES login_devices(id) ON DELETE CASCADE);`);

  const pending = new Map();
  function challenge() {
    const time = now();
    for (const [key, expires] of pending) {
      if (expires > time) break;
      pending.delete(key);
    }
    if (pending.size >= 4096) fail("登录请求较多，请稍后重试。", 429);
    const challenge = randomBytes(32).toString("base64url");
    pending.set(challenge, time + 120_000);
    return { challenge };
  }
  function authenticate(user, proof, action) {
    const { publicKey, challenge, signature } = proof;
    const expires = pending.get(challenge);
    pending.delete(challenge);
    const status = action === "switch" ? 400 : 401;
    if (
      !expires ||
      expires <= now() ||
      !user ||
      user.disabled ||
      typeof signature !== "string" ||
      !/^[A-Za-z0-9_-]{86}$/.test(signature)
    )
      fail(invalidDevice, status);
    const key = parseKey(publicKey);
    if (
      !key ||
      !db
        .prepare("SELECT 1 FROM login_devices WHERE user_id=? AND public_key=?")
        .get(user.id, publicKey) ||
      !verify(
        "sha256",
        loginMessage(action, user.username, challenge),
        { key, dsaEncoding: "ieee-p1363" },
        Buffer.from(signature, "base64url"),
      )
    )
      fail(invalidDevice, status);
  }
  const binding = (token) =>
    db
      .prepare(
        `SELECT d.id,d.user_id,d.public_key FROM device_sessions s
      JOIN login_devices d ON d.id=s.device_id WHERE s.digest=?`,
      )
      .get(digest(token));

  function bind(user, token, publicKey, userAgent) {
    requireValue(
      user?.role === "admin" && !user.disabled,
      "仅管理员需要浏览器授权。",
      403,
    );
    requireValue(parseKey(publicKey), "无法识别浏览器，请更新后重试。");
    const existing = binding(token);
    if (existing) {
      requireValue(
        existing.user_id === user.id && existing.public_key === publicKey,
        "此会话已在另一台设备上启用。",
        409,
      );
      return;
    }
    const device = db
      .prepare(
        `INSERT INTO login_devices(id,user_id,public_key,label,created_at,last_used)
      VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,public_key) DO UPDATE SET last_used=excluded.last_used,label=excluded.label
      RETURNING id`,
      )
      .get(
        randomUUID(),
        user.id,
        publicKey,
        browserLabel(userAgent),
        now(),
        now(),
      );
    db.prepare("INSERT INTO device_sessions(digest,device_id) VALUES(?,?)").run(
      digest(token),
      device.id,
    );
  }
  function revokeDevice(user, id) {
    requireValue(
      typeof id === "string" &&
        db
          .prepare("SELECT 1 FROM login_devices WHERE user_id=? AND id=?")
          .get(user.id, id),
      "未找到此浏览器。",
      404,
    );
    db.prepare(
      "DELETE FROM access_sessions WHERE digest IN (SELECT digest FROM device_sessions WHERE device_id=?)",
    ).run(id);
    db.prepare("DELETE FROM login_devices WHERE user_id=? AND id=?").run(
      user.id,
      id,
    );
  }
  return {
    challenge,
    authenticate,
    bind,
    needsBinding: (token) => !binding(token),
    migrate(user, token, publicKey, userAgent) {
      return transaction(db, () => {
        requireValue(
          sessions.read(token)?.username === user.username,
          "请重新登录。",
          401,
        );
        bind(user, token, publicKey, userAgent);
        return { enrolled: true };
      });
    },
    list(user, token) {
      const current = binding(token)?.id;
      return db
        .prepare(
          `SELECT id,label,created_at AS createdAt,last_used AS lastUsed
        FROM login_devices WHERE user_id=? ORDER BY last_used DESC`,
        )
        .all(user.id)
        .map((row) => ({ ...row, current: row.id === current }));
    },
    revoke(user, id) {
      return transaction(db, () => {
        revokeDevice(user, id);
        return { revoked: true };
      });
    },
    logout(user, token, forget) {
      return transaction(db, () => {
        const device = forget && binding(token);
        if (device) revokeDevice(user, device.id);
        sessions.revoke(token);
        return { signedOut: true };
      });
    },
    reset(user) {
      db.prepare("DELETE FROM access_sessions WHERE username=?").run(
        user.username,
      );
      db.prepare("DELETE FROM login_devices WHERE user_id=?").run(user.id);
    },
  };
}
