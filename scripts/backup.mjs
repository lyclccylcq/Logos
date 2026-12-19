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

async function copyDatabase(file, target) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    await backup(db, target);
  } finally {
    db.close();
  }
}

// The list of members must belong to the snapshot, even if an account is
// registered on the live server while the backup is running.
function snapshotMembers(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const hasAccounts = db
      .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='users'")
      .get();
    return hasAccounts
      ? db.prepare("SELECT id FROM users WHERE id!='owner'").all()
      : null;
  } finally {
    db.close();
  }
}

await mkdir(dirname(destination), { recursive: true });
const handle = await open(destination, "wx", 0o600);
await handle.close();

const sidecar = destination + ".accounts";
let createdSidecar = false;
try {
  await copyDatabase(source, destination);
  const users = snapshotMembers(destination);
  if (users) {
    await mkdir(sidecar, { mode: 0o700 });
    createdSidecar = true;
    const keyPath =
      process.env.LOGOS_SECRET_FILE || join(dirname(source), "ai-secret.key");
    await writeFile(join(sidecar, "ai-secret.key"), await readFile(keyPath), {
      flag: "wx",
      mode: 0o600,
    });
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
      await copyDatabase(file, target);
      files.push("users/" + user.id + ".sqlite");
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
      (createdSidecar ? "（含独立用户数据与密钥文件）" : ""),
  );
} catch (error) {
  if (createdSidecar) await rm(sidecar, { recursive: true, force: true });
  await unlink(destination);
  throw error;
}
