import { randomUUID } from "node:crypto";
import {
  normalizeUsername,
  validUsername,
  usernameHint,
} from "../shared/account.mjs";
import { accountInvites } from "./account-invites.mjs";
import { fail, requireValue } from "./input.mjs";
import { loginDevices } from "./login-devices.mjs";
import { managementStore, requireAdmin } from "./management.mjs";
import { transaction } from "./storage/transaction.mjs";

export function accountStore(db, sessions, now = Date.now) {
  db.exec(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL, disabled INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS former_usernames (
    username TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id));`);
  const ownerName = normalizeUsername(
    process.env.LOGOS_OWNER_USERNAME || "logos",
  );
  if (!validUsername(ownerName)) throw new Error("管理员用户名无效。");
  const byName = (username) =>
    db
      .prepare("SELECT id,username,role,disabled FROM users WHERE username=?")
      .get(normalizeUsername(username));
  const byId = (id) =>
    typeof id === "string" &&
    db
      .prepare("SELECT id,username,role,disabled FROM users WHERE id=?")
      .get(id);
  if (!byId("owner"))
    transaction(db, () => {
      // Never adopt an unrelated single-user gateway session as an administrator.
      db.prepare("DELETE FROM access_sessions WHERE username=?").run(ownerName);
      db.prepare(
        "INSERT INTO users(id,username,role,created_at) VALUES('owner',?,'admin',?)",
      ).run(ownerName, now());
    });

  const management = managementStore(db, now);
  const links = accountInvites(db, now, management.log);
  const devices = loginDevices(db, sessions, now);
  const publicUser = ({ id, username, role }) => ({ id, username, role });
  const counters = new Map();
  function rateLimit(key) {
    const time = now();
    if (counters.size >= 5000)
      for (const [k, row] of counters)
        if (row.until <= time) counters.delete(k);
    const existing = counters.get(key);
    if (!existing || existing.until <= time) {
      if (counters.size >= 6000) fail("登录请求较多，请稍后重试。", 429);
      counters.set(key, { count: 1, until: time + 15 * 60_000 });
    } else if (++existing.count > 30) fail("尝试次数较多，请稍后重试。", 429);
  }

  // Member names select a shared profile, including on a first visit. Only
  // the server's stored role can select the protected admin path.
  function authenticate(input, action) {
    const user = byName(input.username);
    requireValue(
      user && !user.disabled && (user.role === "user" || user.role === "admin"),
      "该账号不存在或已停用，请检查用户名或联系管理员。",
      action === "switch" ? 400 : 401,
    );
    if (user.role === "admin") devices.authenticate(user, input, action);
    return user;
  }
  function issue(user, publicKey, userAgent) {
    const session = sessions.create(user.username);
    if (user.role === "admin")
      devices.bind(user, session.token, publicKey, userAgent);
    return { ...session, user: publicUser(user) };
  }
  function available(name, userId) {
    requireValue(validUsername(name), usernameHint);
    const former = db
      .prepare("SELECT user_id FROM former_usernames WHERE username=?")
      .get(name);
    requireValue(
      !byName(name) && (!former || former.user_id === userId),
      "此用户名不可用。",
    );
    // Ensure a stale gateway session can never take over a newly claimed name.
    db.prepare("DELETE FROM access_sessions WHERE username=?").run(name);
  }
  function member(actor, id) {
    requireAdmin(actor);
    const user = byId(id);
    requireValue(user, "用户不存在。", 404);
    requireValue(
      user.role === "user" && id !== "owner" && id !== actor.id,
      "不能修改管理员账号。",
    );
    return user;
  }
  function revokeAccess(user) {
    devices.reset(user);
    links.invalidate(user);
  }
  return {
    byName,
    byId,
    publicUser,
    rateLimit,
    devices,
    management,
    options: () => ({
      multiUser: true,
      registration: "invite",
      login: "username",
    }),
    login(input, userAgent) {
      return transaction(db, () => {
        const user = authenticate(input, "login");
        return issue(user, input.publicKey, userAgent);
      });
    },
    switchAccount(token, input, userAgent) {
      return transaction(db, () => {
        const current = sessions.read(token);
        requireValue(current, "登录已过期，请重新登录。", 401);
        const user = authenticate(input, "switch");
        requireValue(current.username !== user.username, "请使用另一个账号。");
        sessions.revoke(token);
        return issue(user, input.publicKey, userAgent);
      });
    },
    register({ username, inviteCode, publicKey }, userAgent) {
      const name = normalizeUsername(username);
      return transaction(db, () => {
        const invite = links.consume(inviteCode);
        if (invite.targetId) {
          const user = byId(invite.targetId);
          requireValue(
            user?.id === "owner" &&
              user.role === "admin" &&
              !user.disabled &&
              user.username === name,
            "管理员链接无效。普通成员请直接输入用户名。",
          );
          return issue(user, publicKey, userAgent);
        }
        available(name);
        const user = { id: randomUUID(), username: name, role: "user" };
        db.prepare(
          "INSERT INTO users(id,username,role,created_at) VALUES(?,?,?,?)",
        ).run(user.id, name, user.role, now());
        management.log(user, "user.joined", invite.id);
        return issue(user, publicKey, userAgent);
      });
    },
    // This operation is intentionally only exposed to the server-side CLI.
    ownerLink() {
      const owner = byId("owner");
      return links.ownerLink(owner);
    },
    invites: links.list,
    createInvite: links.createInvite,
    revokeInvite: links.revokeInvite,
    users(actor) {
      requireAdmin(actor);
      return db
        .prepare(
          `SELECT id,username,role,disabled,created_at AS createdAt,
        (SELECT count(*) FROM access_sessions s WHERE s.username=users.username AND s.expires_at>?) AS sessions,
        CASE WHEN role='admin' THEN (SELECT count(*) FROM login_devices d WHERE d.user_id=users.id) ELSE 0 END AS devices
        FROM users ORDER BY role,created_at`,
        )
        .all(now())
        .map((row) => ({ ...row, disabled: Boolean(row.disabled) }));
    },
    setDisabled(actor, id, disabled) {
      return transaction(db, () => {
        const user = member(actor, id);
        requireValue(typeof disabled === "boolean", "请选择启用或停用。");
        if (Boolean(user.disabled) !== disabled) {
          db.prepare("UPDATE users SET disabled=? WHERE id=?").run(
            disabled ? 1 : 0,
            id,
          );
          if (disabled) revokeAccess(user);
          management.log(
            actor,
            disabled ? "user.disabled" : "user.enabled",
            user.username,
          );
        }
        return { disabled };
      });
    },
    resetAccess(actor, id) {
      return transaction(db, () => {
        const user = member(actor, id);
        revokeAccess(user);
        management.log(actor, "user.reset", user.username);
        return { revoked: true };
      });
    },
    rename(actor, id, username) {
      return transaction(db, () => {
        const user = member(actor, id);
        const name = normalizeUsername(username);
        if (name === user.username) return publicUser(user);
        available(name, id);
        // Published contributions retain their byline. Keep the old name
        // reserved for the same immutable account.
        db.prepare(
          "INSERT OR IGNORE INTO former_usernames(username,user_id) VALUES(?,?)",
        ).run(user.username, id);
        db.prepare("UPDATE users SET username=? WHERE id=?").run(name, id);
        db.prepare(
          "UPDATE access_sessions SET username=? WHERE username=?",
        ).run(name, user.username);
        links.invalidate(user);
        management.log(actor, "user.renamed", user.username + " → " + name);
        return publicUser(byId(id));
      });
    },
  };
}
