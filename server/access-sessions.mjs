import { createHash, randomBytes } from "node:crypto";

export const SESSION_LIFETIME = 30 * 24 * 60 * 60 * 1000;
const digest = (token) => createHash("sha256").update(token).digest("hex");

// Only an opaque random credential leaves the server; the database keeps its hash.
export function accessSessionStore(database, now = Date.now) {
  database.exec(`CREATE TABLE IF NOT EXISTS access_sessions (
    digest TEXT PRIMARY KEY, username TEXT NOT NULL,
    created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL
  )`);
  return {
    create(username) {
      const createdAt = now(),
        expiresAt = createdAt + SESSION_LIFETIME;
      const token = randomBytes(32).toString("base64url");
      database
        .prepare("DELETE FROM access_sessions WHERE expires_at <= ?")
        .run(createdAt);
      database
        .prepare("INSERT INTO access_sessions VALUES (?,?,?,?)")
        .run(digest(token), username, createdAt, expiresAt);
      return { token, username, expiresAt };
    },
    read(token) {
      if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token))
        return null;
      const row = database
        .prepare(
          "SELECT username,expires_at AS expiresAt FROM access_sessions WHERE digest=?",
        )
        .get(digest(token));
      if (!row || row.expiresAt <= now()) return null;
      return { ...row };
    },
    revoke(token) {
      if (typeof token === "string")
        database
          .prepare("DELETE FROM access_sessions WHERE digest=?")
          .run(digest(token));
    },
  };
}
