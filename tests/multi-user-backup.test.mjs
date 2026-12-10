import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm, readFile, mkdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { secretStorage } from "../server/secret-storage.mjs";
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
    const child = spawn(process.execPath, ["scripts/backup.mjs", target], {
      env: {
        ...process.env,
        LOGOS_DB_PATH: source,
        LOGOS_SECRET_FILE: join(directory, "ai-secret.key"),
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let error = "";
    child.stderr.on("data", (b) => (error += b));
    const [code] = await once(child, "exit");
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
