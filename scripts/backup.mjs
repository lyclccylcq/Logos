import { DatabaseSync, backup } from "node:sqlite";
import { mkdir, open, unlink } from "node:fs/promises";
import { dirname, resolve } from "node:path";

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
try {
  database = new DatabaseSync(source, { readOnly: true });
  await backup(database, destination);
  console.log("数据库备份已生成 " + destination);
} catch (error) {
  await unlink(destination);
  throw error;
} finally {
  database?.close();
}
