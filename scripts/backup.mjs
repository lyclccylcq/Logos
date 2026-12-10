import { DatabaseSync, backup } from "node:sqlite";
import {
  mkdir,
  open,
  unlink,
  readFile,
  writeFile,
  access,
  rm,
} from "node:fs/promises";
import { dirname, resolve, join } from "node:path";

const source = resolve(process.env.LOGOS_DB_PATH || "data/logos.sqlite");
const stamp = new Date().toISOString().replaceAll(":", "-");
const destination = resolve(
  process.argv[2] || dirname(source) + "/backups/logos-" + stamp + ".sqlite",
);
if (source === destination)
  throw new Error("备份路径需要与正在使用的数据库不同。");

await mkdir(dirname(destination), { recursive: true });
const handle = await open(destination, "wx", 0o600);
await handle.close();

let database;
let sidecar;
try {
  database = new DatabaseSync(source, { readOnly: true });
  await backup(database, destination);
  const hasAccounts = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='users'")
    .get();
  if (hasAccounts) {
    sidecar = destination + ".accounts";
    await mkdir(sidecar, { mode: 0o700 });
    const keyPath =
      process.env.LOGOS_SECRET_FILE || join(dirname(source), "ai-secret.key");
    await writeFile(join(sidecar, "ai-secret.key"), await readFile(keyPath), {
      flag: "wx",
      mode: 0o600,
    });
    const snapshot = new DatabaseSync(destination, { readOnly: true });
    const users = snapshot
      .prepare("SELECT id FROM users WHERE id!='owner'")
      .all();
    snapshot.close();
    const files = [];
    await mkdir(join(sidecar, "users"), { mode: 0o700 });
    for (const user of users) {
      if (!/^[a-f0-9-]{36}$/.test(user.id))
        throw new Error("账户标识无效，停止备份。");
      const file = join(dirname(source), "users", user.id + ".sqlite");
      try {
        await access(file);
      } catch (error) {
        if (error.code === "ENOENT") continue;
        throw error;
      }
      const target = join(sidecar, "users", user.id + ".sqlite");
      const handle = await open(target, "wx", 0o600);
      await handle.close();
      const db = new DatabaseSync(file, { readOnly: true });
      try {
        await backup(db, target);
        files.push("users/" + user.id + ".sqlite");
      } finally {
        db.close();
      }
    }
    await writeFile(
      join(sidecar, "manifest.json"),
      JSON.stringify(
        {
          version: 1,
          personalDatabases: files,
          encryptionKey: "ai-secret.key",
        },
        null,
        2,
      ) + "\n",
      { mode: 0o600 },
    );
  }
  console.log(
    "数据库备份已生成 " +
      destination +
      (sidecar ? "（含独立用户数据与密钥文件）" : ""),
  );
} catch (error) {
  if (sidecar) await rm(sidecar, { recursive: true, force: true });
  await unlink(destination);
  throw error;
} finally {
  database?.close();
}
