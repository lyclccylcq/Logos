import {
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const digest = (value) => createHash("sha256").update(value).digest("hex");
const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { status, public: true });
};
let hashing = 0;
async function passwordHash(password, salt = randomBytes(16).toString("hex")) {
  if (hashing >= 2) fail("登录请求较多，请稍后重试。", 429);
  hashing++;
  try {
    const key = await derive(password, salt, 64, { N: 16384, r: 8, p: 1 });
    return "scrypt$" + salt + "$" + key.toString("hex");
  } finally {
    hashing--;
  }
}
async function passwordMatches(password, saved) {
  const parts = (saved || "").split("$");
  const result = await passwordHash(
    password,
    parts[1] || "00000000000000000000000000000000",
  );
  return Boolean(
    saved && timingSafeEqual(Buffer.from(result), Buffer.from(saved)),
  );
}
const validPassword = (value, minimum = 10) =>
  typeof value === "string" && value.length >= minimum && value.length <= 128;
const normalize = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const validName = (value) => /^[a-z][a-z0-9_-]{2,31}$/.test(value);

export function accountStore(database, sessions, now = Date.now) {
  database.exec(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT,
    role TEXT NOT NULL, disabled INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS registration_invites (
    id TEXT PRIMARY KEY, digest TEXT NOT NULL UNIQUE, created_by TEXT NOT NULL,
    max_uses INTEGER NOT NULL, uses INTEGER NOT NULL DEFAULT 0, expires_at INTEGER NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);`);
  const ownerName = normalize(process.env.LOGOS_OWNER_USERNAME || "logos");
  if (!validName(ownerName)) throw new Error("管理员用户名无效。");
  database
    .prepare(
      "INSERT OR IGNORE INTO users(id,username,role,created_at) VALUES('owner',?,'admin',?)",
    )
    .run(ownerName, now());
  const byName = (username) =>
    database
      .prepare("SELECT id,username,role,disabled FROM users WHERE username=?")
      .get(normalize(username));
  const byId = (id) =>
    database
      .prepare("SELECT id,username,role,disabled FROM users WHERE id=?")
      .get(id);
  const publicUser = (user) => ({
    id: user.id,
    username: user.username,
    role: user.role,
    passwordInitialized: Boolean(
      database
        .prepare("SELECT password_hash FROM users WHERE id=?")
        .get(user.id)?.password_hash,
    ),
  });
  const issue = (user) => ({
    ...sessions.create(user.username),
    user: publicUser(user),
  });
  const counters = new Map();
  function rateLimit(key) {
    const existing = counters.get(key);
    if (!existing || existing.until < now())
      counters.set(key, { count: 1, until: now() + 15 * 60_000 });
    else if (++existing.count > 20) fail("尝试次数较多，请稍后重试。", 429);
    if (counters.size > 5000)
      for (const [key, row] of counters)
        if (row.until < now()) counters.delete(key);
    if (counters.size > 6000) fail("登录请求较多，请稍后重试。", 429);
  }
  function admin(actor) {
    if (actor?.role !== "admin") fail("仅管理员可以管理邀请和用户。", 403);
  }
  async function authenticate(username, password, invalidStatus) {
    const name = normalize(username);
    if (!validName(name) || !validPassword(password, 1))
      fail("用户名或密码不正确。", invalidStatus);
    const user = database
      .prepare("SELECT * FROM users WHERE username=?")
      .get(name);
    if (user?.id === "owner" && !user.password_hash)
      fail("管理员需完成首次登录。", 409);
    const matches = await passwordMatches(password, user?.password_hash);
    // The target may have been disabled or its password changed during scrypt.
    if (
      !matches ||
      !user ||
      !database
        .prepare(
          "SELECT 1 FROM users WHERE id=? AND disabled=0 AND password_hash=?",
        )
        .get(user.id, user.password_hash)
    )
      fail("用户名或密码不正确。", invalidStatus);
    return user;
  }
  return {
    byName,
    byId,
    publicUser,
    issue,
    rateLimit,
    options() {
      return {
        multiUser: true,
        registration: "invite",
        ownerUsername: ownerName,
      };
    },
    async bootstrap(username, password, gatewayUser) {
      const user = byName(username);
      if (
        !user ||
        user.id !== "owner" ||
        gatewayUser !== user.username ||
        !validPassword(password, 1)
      )
        fail("用户名或密码不正确。", 401);
      const hash = await passwordHash(password);
      const result = database
        .prepare(
          "UPDATE users SET password_hash=? WHERE id='owner' AND password_hash IS NULL",
        )
        .run(hash);
      if (!result.changes) fail("账户已初始化，请使用账号密码登录。", 401);
      return issue(user);
    },
    async setupOwner(password) {
      if (!validPassword(password)) fail("密码需为 10–128 个字符。");
      const hash = await passwordHash(password);
      if (
        !database
          .prepare(
            "UPDATE users SET password_hash=? WHERE id='owner' AND password_hash IS NULL",
          )
          .run(hash).changes
      )
        fail("管理员已初始化。");
    },
    async login(username, password) {
      return issue(await authenticate(username, password, 401));
    },
    async switchAccount(token, username, password) {
      // Only an expired current session warrants a 401. A bad target
      // password must leave the current workspace and its session intact.
      const user = await authenticate(username, password, 400);
      database.exec("BEGIN IMMEDIATE");
      try {
        const current = sessions.read(token);
        if (!current) fail("登录已过期，请重新登录。", 401);
        if (current.username === user.username) fail("请使用另一个账号。");
        sessions.revoke(token);
        const next = issue(user);
        database.exec("COMMIT");
        return next;
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
    async register({ username, password, inviteCode }) {
      const name = normalize(username);
      if (!validName(name))
        fail("用户名需为 3–32 位字母、数字、下划线或短横线，并以字母开头。");
      if (!validPassword(password)) fail("密码需为 10–128 个字符。");
      if (typeof inviteCode !== "string" || inviteCode.length > 200)
        fail("邀请码无效或已过期。");
      const invite = database
        .prepare("SELECT * FROM registration_invites WHERE digest=?")
        .get(digest(inviteCode.trim()));
      if (
        !invite ||
        invite.revoked ||
        invite.uses >= invite.max_uses ||
        invite.expires_at <= now()
      )
        fail("邀请码无效或已过期。");
      const hash = await passwordHash(password);
      database.exec("BEGIN IMMEDIATE");
      try {
        const accepted = database
          .prepare(
            "UPDATE registration_invites SET uses=uses+1 WHERE id=? AND revoked=0 AND uses<max_uses AND expires_at>?",
          )
          .run(invite.id, now());
        if (!accepted.changes) fail("邀请码无效或已过期。");
        if (byName(name)) fail("此用户名不可用。");
        const user = { id: randomUUID(), username: name, role: "user" };
        database
          .prepare(
            "INSERT INTO users(id,username,password_hash,role,created_at) VALUES(?,?,?,?,?)",
          )
          .run(user.id, name, hash, "user", now());
        const session = issue(user);
        database.exec("COMMIT");
        return session;
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
    invites(actor) {
      admin(actor);
      return database
        .prepare(
          "SELECT id,max_uses AS maxUses,uses,expires_at AS expiresAt,revoked,created_at AS createdAt FROM registration_invites ORDER BY created_at DESC LIMIT 100",
        )
        .all();
    },
    createInvite(actor, { maxUses = 1, days = 7 } = {}) {
      admin(actor);
      if (
        !Number.isInteger(maxUses) ||
        maxUses < 1 ||
        maxUses > 20 ||
        !Number.isInteger(days) ||
        days < 1 ||
        days > 30
      )
        fail("邀请码使用次数或有效期无效。");
      const code = randomBytes(24).toString("base64url"),
        id = randomUUID(),
        expiresAt = now() + days * 86400000;
      database
        .prepare(
          "INSERT INTO registration_invites(id,digest,created_by,max_uses,expires_at,created_at) VALUES(?,?,?,?,?,?)",
        )
        .run(id, digest(code), actor.id, maxUses, expiresAt, now());
      return { id, code, expiresAt, maxUses };
    },
    revokeInvite(actor, id) {
      admin(actor);
      database
        .prepare("UPDATE registration_invites SET revoked=1 WHERE id=?")
        .run(id);
      return { revoked: true };
    },
    users(actor) {
      admin(actor);
      return database
        .prepare(
          "SELECT id,username,role,disabled,created_at AS createdAt FROM users ORDER BY created_at",
        )
        .all();
    },
    setDisabled(actor, id, disabled) {
      admin(actor);
      if (id === "owner" || id === actor.id || typeof disabled !== "boolean")
        fail("不能禁用当前管理员。");
      const user = byId(id);
      if (!user) fail("用户不存在。", 404);
      database
        .prepare("UPDATE users SET disabled=? WHERE id=?")
        .run(disabled ? 1 : 0, id);
      if (disabled)
        database
          .prepare("DELETE FROM access_sessions WHERE username=?")
          .run(user.username);
      return { disabled };
    },
    async changePassword(actor, oldPassword, newPassword) {
      if (!validPassword(oldPassword, 1) || !validPassword(newPassword))
        fail("新密码需为 10–128 个字符。");
      const row = database
        .prepare("SELECT password_hash FROM users WHERE id=?")
        .get(actor.id);
      if (!(await passwordMatches(oldPassword, row?.password_hash)))
        fail("原密码不正确。", 400);
      const hash = await passwordHash(newPassword);
      database.exec("BEGIN IMMEDIATE");
      try {
        database
          .prepare("UPDATE users SET password_hash=? WHERE id=?")
          .run(hash, actor.id);
        database
          .prepare("DELETE FROM access_sessions WHERE username=?")
          .run(actor.username);
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
      return { signedOut: true };
    },
  };
}
