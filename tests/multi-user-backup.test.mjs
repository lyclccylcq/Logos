import { testDevice } from "./helpers/devices.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cp,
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
import { createApplication } from "../server/app.mjs";
import { openStore } from "../server/store.mjs";
import { asUser } from "../server/request-user.mjs";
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

test("an isolated restored app reopens learning records, settings and the right member's data", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "logos-recovery-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const source = join(directory, "source", "main.sqlite");
  const target = join(directory, "backup.sqlite");
  const restored = join(directory, "restored");
  const open = (path) =>
    openStore({
      path,
      multiUser: true,
      secretFile: join(dirname(path), "ai-secret.key"),
      reading: {
        bundlePath: "",
        linkedPath: "",
        androidImagesPath: "",
        handbookPath: "",
      },
    });
  const store = open(source);
  const device = testDevice();
  let expected, alice, bob, section, original, admin;
  try {
    admin = store.accounts.byId("owner");
    const inviteCode = store.accounts.createInvite(admin, { maxUses: 2 }).code;
    const register = async (username) =>
      (
        await store.accounts.register({
          username,
          publicKey: device.publicKey,
          inviteCode,
        })
      ).user;
    alice = await register("alice");
    bob = await register("bob");
    asUser(bob, () => store.saveDraft("practice:other", "other", 0));
    asUser(admin, () =>
      store.mutateWorkspace((state) => {
        state.notes[state.points[0].id] = "owner archive";
      }),
    );
    asUser(alice, () => {
      const draft = "practice:" + store.readWorkspace().questions[0].id;
      store.saveDraft(draft, "recovered draft", 0);
      store.mutateWorkspace((state) => {
        const point = state.points[0];
        point.title = "edited card";
        state.notes[point.id] = "legacy note";
        state.attempts.unshift({
          id: "old-answer",
          pointId: point.id,
          questionId: state.questions[0].id,
          at: 123456,
          mark: "answered",
          answer: "personal response",
          score: null,
          kind: "practice",
          source: "demo",
        });
      });
      section = store.library.catalog().foundations[0].id;
      original = store.library.section(section).markdown;
      store.library.saveNote(section, "chapter note", 0);
      store.library.complete(section, true);
      store.teacher.save(
        {
          kind: "section",
          target: section,
          title: "test",
          question: "how?",
          quote: "",
        },
        "example reply",
      );
      store.saveConfig({
        baseUrl: "https://api.example.com/v1",
        model: "fixture",
        apiKey: "test-only-key",
      });
      expected = {
        workspace: store.readWorkspace(),
        draft: store.readDraft(draft),
        library: store.library.export(),
        teacher: store.teacher.export(),
      };
    });
    const { code, error } = await runBackup(source, target);
    assert.equal(code, 0, error);
    // Changes after the backup must remain in the source database.
    asUser(alice, () =>
      store.saveDraft(
        "practice:" + expected.workspace.questions[0].id,
        "later",
        1,
      ),
    );
  } finally {
    store.close();
  }
  await mkdir(restored, { mode: 0o700 });
  const path = join(restored, "main.sqlite");
  await cp(target, path);
  await cp(target + ".accounts/users", join(restored, "users"), {
    recursive: true,
  });
  await cp(target + ".accounts/ai-secret.key", join(restored, "ai-secret.key"));
  const copy = open(path);
  const app = createApplication(copy, { authRequired: true });
  try {
    app.server.listen(0, "127.0.0.1");
    await once(app.server, "listening");
    const base = "http://127.0.0.1:" + app.server.address().port + "/api/";
    const request = (route, token) =>
      fetch(base + route, {
        headers: token ? { Authorization: "Bearer " + token } : {},
      });
    assert.equal((await request("workspace")).status, 401);
    const { token } = device.login(copy.accounts, alice.username);
    const other = device.login(copy.accounts, bob.username);
    const data = await (await request("export", token)).json();
    assert.deepEqual(data.workspace, expected.workspace);
    assert.deepEqual(
      data.teacherNotes,
      JSON.parse(JSON.stringify(expected.teacher)),
    );
    assert.deepEqual(
      data.readingLibrary,
      JSON.parse(JSON.stringify(expected.library)),
    );
    assert.equal(
      (await (await request("library/section/" + section, token)).json())
        .markdown,
      original,
    );
    const draft = await (
      await request(
        "draft?kind=practice&targetId=" + expected.workspace.questions[0].id,
        token,
      )
    ).json();
    assert.deepEqual(draft, { ...expected.draft });
    assert.equal(
      asUser(alice, () => copy.aiCredentials().apiKey),
      "test-only-key",
    );
    const otherData = await (await request("export", other.token)).json();
    assert.equal(otherData.workspace.attempts.length, 0);
    assert.equal(otherData.teacherNotes.questions.length, 0);
    assert.equal(otherData.readingLibrary.notes.length, 0);
    assert.equal(Object.keys(otherData.workspace.notes).length, 0);
    assert.ok(
      Object.values(asUser(admin, () => copy.readWorkspace()).notes).includes(
        "owner archive",
      ),
    );
    assert.equal(
      (
        await request(
          "export",
          device.enroll(copy.accounts, copy.accounts.ownerLink()).token,
        )
      ).status,
      403,
    );
  } finally {
    await app.close();
  }
  const live = open(source);
  try {
    assert.equal(
      asUser(alice, () =>
        live.readDraft("practice:" + expected.workspace.questions[0].id),
      ).content,
      "later",
    );
  } finally {
    live.close();
  }
});
