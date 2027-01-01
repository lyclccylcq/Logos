import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { accountStore } from "../server/accounts.mjs";
import { accessSessionStore } from "../server/access-sessions.mjs";
import { inviteUrl } from "../shared/account.mjs";

// Local server access only. Stdout intentionally contains a single short-lived
// link, suitable for piping to a trusted launcher without logging the token.
if (process.argv.length !== 3 || process.argv[2] !== "--admin-link")
  throw new Error("使用 --admin-link 在服务器本机签发一次性管理员链接。");
if (process.env.LOGOS_MULTI_USER !== "1")
  throw new Error("请指定 LOGOS_MULTI_USER=1 和正确的 LOGOS_DB_PATH。");
const base = new URL(
  process.env.PUBLIC_ORIGIN || "http://127.0.0.1:" + (process.env.PORT || 4173),
);
if (
  (base.protocol !== "https:" &&
    !(
      base.protocol === "http:" &&
      ["127.0.0.1", "localhost"].includes(base.hostname)
    )) ||
  base.username ||
  base.password ||
  base.search ||
  base.hash ||
  base.pathname !== "/"
)
  throw new Error("请检查 PUBLIC_ORIGIN。");
const path = resolve(process.env.LOGOS_DB_PATH || "data/logos.sqlite");
mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
const db = new DatabaseSync(path, { timeout: 5000 });
try {
  const { code, username } = accountStore(
    db,
    accessSessionStore(db),
  ).ownerLink();
  process.stdout.write(inviteUrl(base, code, username) + "\n");
} finally {
  db.close();
}
