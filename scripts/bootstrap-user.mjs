import { secretStorage } from "../server/secret-storage.mjs";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { accountStore } from "../server/accounts.mjs";
import { accessSessionStore } from "../server/access-sessions.mjs";
if (!process.argv.includes("--password-stdin"))
  throw new Error(
    "Use --password-stdin; passwords must not appear in command arguments",
  );
let password = "";
for await (const data of process.stdin) {
  password += data;
  if (password.length > 512) throw new Error("Password too long");
}
password = password.replace(/\r?\n$/, "");
const path = resolve(process.env.LOGOS_DB_PATH || "data/logos.sqlite");
mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
secretStorage(
  process.env.LOGOS_SECRET_FILE || join(dirname(path), "ai-secret.key"),
);
const db = new DatabaseSync(path);
try {
  await accountStore(db, accessSessionStore(db)).setupOwner(password);
  console.log("管理员已初始化；原有学习数据保持不变。");
} finally {
  password = "";
  db.close();
}
