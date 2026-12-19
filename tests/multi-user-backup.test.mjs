import assert from "node:assert/strict";
import { test } from "node:test";
import {
  mkdtemp,
  rm,
  readFile,
  mkdir,
  stat,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { secretStorage } from "../server/secret-storage.mjs";

async function runBackup(source, target) {
  const child = spawn(process.execPath, ["scripts/backup.mjs", target], {
    env: {
      ...process.env,
      LOGOS_DB_PATH: source,
      LOGOS_SECRET_FILE: join(dirname(source), "ai-secret.key"),
    },
    stdio: ["ignore", "ignore", "pipe"],
  });
  let error = "";
  child.stderr.on("data", (b) => (error += b));
  const [code] = await once(child, "close");
  return { code, error };
}

test("failed backups remove only the files created by that run", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "logos-backup-failure-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const source = join(directory, "main.sqlite");
  const db = new DatabaseSync(source);
  db.exec("CREATE TABLE users(id TEXT PRIMARY KEY)");
  db.close();

  // Missing key after creating a new sidecar. A retry must be possible.
  const target = join(directory, "new.sqlite");
  const failed = await runBackup(source, target);
  assert.notEqual(failed.code, 0);
  await assert.rejects(stat(target), { code: "ENOENT" });
  await assert.rejects(stat(target + ".accounts"), { code: "ENOENT" });

  // The main file may have been moved off-site, leaving its sidecar behind.
  const previous = join(directory, "old.sqlite");
  const manifest = previous + ".accounts/manifest.json";
  await mkdir(previous + ".accounts");
  await writeFile(manifest, "previous backup");
  const conflict = await runBackup(source, previous);
  assert.notEqual(conflict.code, 0);
  await assert.rejects(stat(previous), { code: "ENOENT" });
  assert.equal(await readFile(manifest, "utf8"), "previous backup");
});

test("multi-user backup preserves personal databases and the decrypting key without exporting them through an API", async () => {
  const directory = await mkdtemp(join(tmpdir(), "logos-account-backup-"));
  try {
    const source = join(directory, "main.sqlite"),
      target = join(directory, "backup.sqlite"),
      id = "11111111-2222-4333-8444-555555555555";
    const db = new DatabaseSync(source);
    db.exec(
      "CREATE TABLE users(id TEXT PRIMARY KEY);INSERT INTO users VALUES('" +
        id +
        "')",
    );
    db.close();
    await mkdir(join(directory, "users"), { mode: 0o700 });
    const vault = secretStorage(join(directory, "ai-secret.key")),
      encrypted = vault.encrypt("fake-personal-key", id);
    const personal = new DatabaseSync(join(directory, "users", id + ".sqlite"));
    personal.exec("CREATE TABLE settings(value TEXT)");
    personal.prepare("INSERT INTO settings VALUES(?)").run(encrypted);
    personal.close();
    const { code, error } = await runBackup(source, target);
    assert.equal(code, 0, error);
    const manifest = JSON.parse(
      await readFile(target + ".accounts/manifest.json", "utf8"),
    );
    assert.deepEqual(manifest.personalDatabases, ["users/" + id + ".sqlite"]);
    assert.equal((await stat(target)).mode & 0o777, 0o600);
    assert.equal(
      (await stat(target + ".accounts/ai-secret.key")).mode & 0o777,
      0o600,
    );
    const copy = new DatabaseSync(
      target + ".accounts/users/" + id + ".sqlite",
      { readOnly: true },
    );
    const saved = copy.prepare("SELECT value FROM settings").get().value;
    copy.close();
    assert.equal(
      secretStorage(target + ".accounts/ai-secret.key").decrypt(saved, id),
      "fake-personal-key",
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
