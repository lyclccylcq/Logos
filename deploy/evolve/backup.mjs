import { readdir, unlink, rm } from "node:fs/promises";
import { dirname, join } from "node:path";

await import("../../scripts/backup.mjs");

const directory = join(dirname(process.env.LOGOS_DB_PATH), "backups");
const entries = await readdir(directory, { withFileTypes: true });
const backups = entries
  .filter(
    (entry) =>
      entry.isFile() &&
      /^logos-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.\d{3}Z\.sqlite$/.test(
        entry.name,
      ),
  )
  .map((entry) => entry.name)
  .sort()
  .reverse();
for (const name of backups.slice(14)) {
  await unlink(join(directory, name));
  await rm(join(directory, name + ".accounts"), {
    recursive: true,
    force: true,
  });
}
console.log(
  "Retained the latest " + Math.min(backups.length, 14) + " backups.",
);
