import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { asUser } from "../server/request-user.mjs";
import { initialWorkspace } from "../server/seed.mjs";
import { openStore } from "../server/store.mjs";
import { transaction } from "../server/storage/transaction.mjs";
import {
  DraftConflict,
  ReadingConflict,
} from "../server/storage/versioned-text.mjs";

function fixture(t, multiUser = false) {
  const directory = mkdtempSync(join(tmpdir(), "logos-storage-"));
  const store = openStore({
    path: join(directory, "main.sqlite"),
    multiUser,
    secretFile: join(directory, "test.key"),
    reading: {
      bundlePath: "",
      linkedPath: "",
      androidImagesPath: "",
      handbookPath: "",
    },
  });
  t.after(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return { directory, store };
}

test("rollback preserves the original SQLite failure and releases the write lock", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(`CREATE TABLE sample (value TEXT);
    CREATE TRIGGER guard BEFORE INSERT ON sample WHEN NEW.value='fail'
    BEGIN SELECT RAISE(ROLLBACK, 'fixture rollback'); END;`);
  const insert = db.prepare("INSERT INTO sample VALUES(?)");
  assert.throws(
    () =>
      transaction(db, () => {
        insert.run("first");
        insert.run("fail");
      }),
    /fixture rollback/,
  );
  assert.throws(
    () =>
      transaction(db, () => {
        insert.run("second");
        return Promise.resolve();
      }),
    /synchronous/,
  );
  assert.equal(db.isTransaction, false);
  assert.equal(transaction(db, () => insert.run("last")).changes, 1);
  assert.deepEqual(
    db
      .prepare("SELECT value FROM sample")
      .all()
      .map((r) => r.value),
    ["last"],
  );
});

test("drafts and reading notes retry identical edits, report the winning version, and stay independent", (t) => {
  const { store } = fixture(t);
  const id = store.library.catalog().foundations[0].id;
  for (const [read, save, Conflict, key] of [
    [store.readDraft, store.saveDraft, DraftConflict, "draft"],
    [store.library.note, store.library.saveNote, ReadingConflict, "note"],
  ]) {
    assert.equal(read(id).version, 0);
    const current = save(id, key, 0);
    const retry = save(id, key, 0);
    assert.equal(retry.version, 1);
    assert.equal(retry.updatedAt, current.updatedAt);
    assert.throws(
      () => save(id, "stale", 0),
      (error) => {
        assert.ok(error instanceof Conflict);
        assert.equal(error.status, 409);
        assert.deepEqual({ ...error[key] }, current);
        return true;
      },
    );
  }
  assert.equal(store.readDraft(id).content, "draft");
  assert.equal(store.library.note(id).content, "note");
});

test("draft clearing commits with its answer and preserves a different edit", (t) => {
  const { store } = fixture(t);
  const id = "practice:test";
  store.saveDraft(id, "now", 0);
  const version = store.readWorkspace().revision;
  assert.throws(
    () =>
      store.mutateWorkspace((state, clear) => {
        state.attempts.push({ id: "attempt" });
        clear(id, "now");
        throw new Error("stop");
      }),
    /stop/,
  );
  assert.equal(store.readWorkspace().revision, version);
  assert.equal(store.readWorkspace().attempts.length, 0);
  assert.equal(store.readDraft(id).content, "now");
  store.mutateWorkspace((state, clear) => clear(id, "old"));
  assert.equal(store.readDraft(id).content, "now");
  store.mutateWorkspace((state, clear) => {
    state.attempts.push({ id: "attempt" });
    clear(id, "now");
  });
  assert.equal(store.readDraft(id).version, 2);
  assert.equal(store.readDraft(id).content, "");
  assert.throws(() => store.saveDraft(id, "old", 1), DraftConflict);
  assert.equal(store.readWorkspace().attempts.length, 1);
});

test("a legacy member gets the same one-time import as the owner, even after profile eviction", (t) => {
  const { store, directory } = fixture(t, true);
  const member = { id: randomUUID(), role: "user" };
  mkdirSync(join(directory, "users"));
  const db = new DatabaseSync(join(directory, "users", member.id + ".sqlite"));
  db.exec("CREATE TABLE workspace (id INTEGER PRIMARY KEY, content TEXT)");
  const state = initialWorkspace();
  state.revision = 30;
  state.notes = { hashmap: "member note" };
  state.questions[0].reference = "edited";
  state.attempts = [{ id: "keep", source: "personal" }];
  db.prepare("INSERT INTO workspace VALUES (1,?)").run(JSON.stringify(state));
  db.close();
  assert.throws(() => store.readWorkspace(), { status: 401 });
  const before = asUser(member, () => {
    const current = store.readWorkspace();
    assert.equal(current.revision, 31);
    assert.deepEqual(current.notes, state.notes);
    assert.deepEqual(current.attempts, state.attempts);
    assert.equal(current.questions[0].reference, "edited");
    assert.equal(current.contentImports.length, 1);
    store.saveDraft("draft", "mine", 0);
    return current;
  });
  for (let i = 0; i < 16; i++) {
    asUser({ id: randomUUID(), role: "user" }, () => {
      assert.equal(store.readDraft("draft").content, "");
    });
  }
  asUser(member, () => {
    assert.deepEqual(store.readWorkspace(), before);
    const page = store.readHistory({
      limit: 3,
      offset: 0,
      source: "all",
      revision: String(before.revision),
    });
    assert.deepEqual(page.items, before.attempts);
    assert.equal(store.readDraft("draft").content, "mine");
  });
});

test("history write failure rolls back the draft, original response, session and index together", (t) => {
  const { store } = fixture(t);
  const db = store.sharedDatabase;
  const id = "practice:fixture";
  const before = store.readWorkspace();
  store.saveDraft(id, "answer", 0);
  const attempt = {
    id: "request",
    sessionId: "session",
    at: 123,
    answer: "answer",
  };
  const submit = () =>
    store.submitAnswer(attempt, (state, clear) => {
      state.sessions.push({
        id: "session",
        status: "active",
        turns: [attempt],
      });
      clear(id, attempt.answer);
    });
  db.exec(
    "CREATE TRIGGER fail_index BEFORE INSERT ON answer_history BEGIN SELECT RAISE(ABORT, 'injected failure'); END;",
  );
  assert.throws(submit, /injected failure/);
  assert.deepEqual(store.readWorkspace(), before);
  assert.equal(store.readDraft(id).content, "answer");
  const page = () =>
    store.readHistory({ offset: 0, limit: 5, source: "all", revision: null });
  assert.equal(page().revision, before.revision);
  assert.equal(page().items.length, 0);
  db.exec("DROP TRIGGER fail_index");
  submit();
  assert.equal(store.readDraft(id).content, "");
  assert.equal(page().items.length, 0);
  store.mutateWorkspace((state) => {
    state.sessions.at(-1).status = "completed";
  });
  assert.deepEqual(page().items, [attempt]);
  const oldView = JSON.parse(
    db.prepare("SELECT content FROM workspace").get().content,
  );
  assert.deepEqual(oldView.attempts, [attempt]);
  oldView.revision++;
  oldView.attempts.unshift({
    ...attempt,
    id: "another",
    answer: "written after rollback",
  });
  db.prepare("UPDATE workspace SET content=?").run(JSON.stringify(oldView));
  assert.deepEqual(page().items, oldView.attempts);
  store.mutateWorkspace((state) => {
    state.notes.keep = "saved";
  });
  assert.deepEqual(page().items, oldView.attempts);
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM answer_history").get().n,
    2,
  );
});
