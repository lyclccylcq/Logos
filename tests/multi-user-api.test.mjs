import { testDevice } from "./helpers/devices.mjs";
import { accountStore } from "../server/accounts.mjs";
import { accessSessionStore } from "../server/access-sessions.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "node:http";
import { once } from "node:events";
import { startTestServer } from "./helpers/server.mjs";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { initialWorkspace } from "../server/seed.mjs";

test("invited accounts isolate all personal data and AI calls while submitted originals become shared, persist and remain traceable", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "logos-multi-api-"));
  const databasePath = join(directory, "test.sqlite");
  const source =
    "# Complete tutorial\n\n## Basics\n\n" +
    "Full foundational explanation with an example and original context. ".repeat(
      8,
    ) +
    "\n\n## Implementation\n\n" +
    String.fromCharCode(96).repeat(3) +
    "java\nclass Lesson { int value = 2; }\n" +
    String.fromCharCode(96).repeat(3) +
    "\n";
  const calls = [];
  let invalidEvidence = false;
  const provider = createServer(async (req, res) => {
    if (req.url === "/article.md") {
      res.writeHead(200, { "content-type": "text/markdown" });
      res.end(source);
      return;
    }
    if (req.url === "/blocked.html") {
      res.writeHead(200, { "content-type": "text/html" });
      res.end(
        "<html><title>captcha verification</title><body>verify</body></html>",
      );
      return;
    }
    let body = "";
    for await (const part of req) body += part;
    const value = JSON.parse(body);
    calls.push({
      key: req.headers.authorization,
      model: value.model,
      messages: value.messages,
    });
    let output = value.model + " response";
    if (value.messages[0].content.includes("阶段的真实提问")) {
      const { entries } = JSON.parse(value.messages.at(-1).content);
      const [entry] = entries;
      const gap = {
        questionId: invalidEvidence === "id" ? -1 : entry.id,
        evidence: invalidEvidence === "quote" ? entry.quote : entry.question,
        text:
          {
            long: "长".repeat(61),
            quiz: "你能解释 trim() 吗？",
            multiple: "请记住这个。多多练习。",
          }[invalidEvidence] ?? "trim() 返回处理结果，原字符串不变。",
      };
      output = JSON.stringify({
        gaps: entry.question === "已弄懂" ? [] : [gap, gap],
        checks: [{ questionId: entry.id, text: "多余的自测题" }],
      });
    }
    if (value.messages[0].content.includes("分类员")) {
      const input = JSON.parse(value.messages.at(-1).content);
      output = JSON.stringify({
        technical: true,
        reason: "Mock classification of a complete technical lesson",
        subjectId: "java",
        stage: 1,
        sections: input.sections.map((s) => ({
          index: s.index,
          stage: s.index + 1,
        })),
      });
    }
    res.writeHead(200, { "content-type": "text/event-stream" });
    if (value.messages[0].content.includes("随课答疑")) {
      res.write('data: {"choices":[{"delta":{"content":"开头"}}]}\n\n');
      if (value.messages.at(-1).content.includes("interrupt-stream")) {
        res.end();
        return;
      }
    }
    setTimeout(
      () =>
        res.end(
          "data: " +
            JSON.stringify({
              choices: [{ delta: { content: output }, finish_reason: "stop" }],
            }) +
            "\n\ndata: [DONE]\n\n",
        ),
      30,
    );
  });
  provider.listen(0, "127.0.0.1");
  await once(provider, "listening");
  const upstream = "http://127.0.0.1:" + provider.address().port;
  const fixture = new DatabaseSync(databasePath);
  fixture.exec(
    "CREATE TABLE workspace(id INTEGER PRIMARY KEY,content TEXT); CREATE TABLE ai_settings(id INTEGER PRIMARY KEY,content TEXT); CREATE TABLE drafts(id TEXT PRIMARY KEY,content TEXT,version INTEGER,updated_at INTEGER)",
  );
  const old = initialWorkspace();
  const oldId = "abc12345-1234-4321-8123-0123456789ab";
  old.points.push({
    ...old.points[0],
    id: oldId,
    title: "Earlier addition",
    internal: "private-field",
  });
  old.notes = { hashmap: "owner-private-note", [oldId]: "old-private-note" };
  old.mastery = { hashmap: { stage: "solid", updatedAt: 1 } };
  function ownerSnapshot() {
    const db = new DatabaseSync(databasePath, { readOnly: true });
    try {
      const rows = (name) =>
        db.prepare("SELECT * FROM " + name + " ORDER BY 1").all();
      return {
        workspace: JSON.parse(rows("workspace")[0].content),
        notes: rows("reading_notes"),
        progress: rows("reading_progress"),
        drafts: rows("drafts"),
        log: db
          .prepare("SELECT 1 FROM sqlite_schema WHERE name='reading_log'")
          .get()
          ? rows("reading_log")
          : null,
      };
    } finally {
      db.close();
    }
  }
  fixture.prepare("INSERT INTO workspace VALUES(1,?)").run(JSON.stringify(old));
  fixture.close();
  let server;
  async function boot() {
    server = await startTestServer(directory, {
      LOGOS_DB_PATH: databasePath,
      LOGOS_MULTI_USER: "1",
      LOGOS_OWNER_USERNAME: "operator",
      LOGOS_AUTH_REQUIRED: "1",
      PAGES_ORIGIN: "https://frontend.test",
      AI_API_KEY: "owner-env-fake-key",
      AI_BASE_URL: upstream + "/v1",
      LOGOS_TEST_NETWORK_ORIGIN: upstream,
    });
  }
  async function api(path, token, body, headers = {}) {
    const response = await fetch(server.base + "/api/" + path, {
      headers: {
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      ...(body === undefined
        ? {}
        : { method: "POST", body: JSON.stringify(body) }),
    });
    const text = await response.text();
    let value;
    try {
      value = JSON.parse(text);
    } catch {
      value = text;
    }
    return { status: response.status, value };
  }
  try {
    await boot();
    assert.equal((await api("auth/options")).value.registration, "invite");
    assert.equal((await api("workspace")).status, 401);
    const db = new DatabaseSync(databasePath);
    const adminLink = accountStore(db, accessSessionStore(db)).ownerLink();
    db.close();
    const browser = testDevice();
    const proof = async (username, action, device = browser) =>
      device.proof(
        username,
        (await api("auth/challenge", null, {})).value,
        action,
      );
    assert.equal(
      (
        await api(
          "auth/bootstrap",
          null,
          { username: "operator" },
          { "X-Logos-Authenticated-User": "operator" },
        )
      ).status,
      401,
    );
    const bootstrap = await api("auth/register", null, {
      username: "operator",
      inviteCode: adminLink.code,
      publicKey: browser.publicKey,
    });
    assert.equal(bootstrap.status, 200, JSON.stringify(bootstrap));
    const owner = bootstrap.value.token;
    const invite = await api("account/invites", owner, { maxUses: 2, days: 1 });
    assert.equal(invite.status, 200);
    const a = (
      await api("auth/register", null, {
        username: "alice",
        inviteCode: invite.value.code,
      })
    ).value;
    const b = (
      await api("auth/register", null, {
        username: "bobby",
        inviteCode: invite.value.code,
      })
    ).value;
    assert.ok(a.token && b.token);
    await t.test(
      "switching accounts replaces only the current session, in either direction",
      async () => {
        const path = "account/switch";
        const current = (await api("auth/login", null, await proof("operator")))
          .value.token;
        assert.equal(
          (await api(path, null, { username: "alice" })).status,
          401,
        );
        assert.equal(
          (await api(path, current, { username: "missing-user" })).status,
          400,
        );
        assert.equal(
          (await api(path, current, await proof("operator", "switch"))).status,
          400,
        );
        assert.equal((await api("account/users", current)).status, 200);
        const member = await api(path, current, { username: "alice" });
        assert.equal(member.status, 200);
        assert.equal(member.value.user.id, a.user.id);
        assert.notEqual(member.value.token, a.token);
        assert.equal((await api("workspace", current)).status, 401);
        assert.equal(
          (await api("account/users", member.value.token)).status,
          403,
        );
        assert.equal((await api("study", member.value.token)).status, 200);
        assert.equal(
          (
            await api(
              path,
              member.value.token,
              await proof("operator", "switch", testDevice()),
            )
          ).status,
          400,
        );
        assert.equal(
          (await api("auth/session", member.value.token)).status,
          200,
        );
        const back = await api(
          path,
          member.value.token,
          await proof("operator", "switch"),
        );
        assert.equal(back.status, 200);
        assert.equal(back.value.user.role, "admin");
        assert.equal((await api("study", member.value.token)).status, 401);
        assert.equal((await api("study", back.value.token)).status, 403);
        assert.equal(
          (await api("auth/logout", back.value.token, {})).status,
          200,
        );
        assert.equal((await api("workspace", back.value.token)).status, 401);
        for (const token of [owner, a.token, b.token])
          assert.equal((await api("auth/session", token)).status, 200);
      },
    );
    const inherited = (await api("workspace", owner)).value;
    assert.equal(inherited.notes, undefined);
    assert.equal(ownerSnapshot().workspace.notes.hashmap, "owner-private-note");
    await t.test(
      "admin previews and direct study requests leave the archived workspace untouched",
      async () => {
        const before = ownerSnapshot();
        const admin = (path, body) => api(path, owner, body);
        assert.equal((await admin("auth/session")).value.user.role, "admin");
        assert.equal((await admin("account/users")).status, 200);
        const catalog = (await admin("library")).value;
        const id = catalog.foundations[0].id;
        assert.deepEqual(catalog.progress, []);
        assert.ok((await admin("library/section/" + id)).value.markdown);
        assert.equal((await admin("library/search?q=java")).status, 200);
        for (const key of [
          "studyPlan",
          "sessions",
          "attempts",
          "views",
          "mastery",
          "notes",
          "bookmarks",
        ])
          assert.equal(key in inherited, false, key);
        for (const path of [
          "study",
          "export",
          "history",
          "draft?kind=practice&targetId=q-hashmap",
          "library/note?id=" + id,
          "teacher/notes",
          "teacher/thread?kind=section&target=" + id,
        ])
          assert.equal((await admin(path)).status, 403, path);
        for (const path of [
          "draft",
          "view",
          "library/note",
          "library/progress",
          "practice",
          "interview/start",
          "interview/respond",
          "interview/end",
          "tutor",
          "teacher/ask",
          "teacher/summary",
        ])
          assert.equal(
            (
              await admin(path, {
                id,
                completed: true,
                role: "user",
                userId: a.user.id,
              })
            ).status,
            403,
            path,
          );
        for (const type of [
          "view",
          "note",
          "bookmark",
          "mastery",
          "study-plan",
          "clear-examples",
          "point-edit",
          "question-edit",
        ])
          assert.equal(
            (
              await admin("action", {
                type,
                id: "hashmap",
                value: "new",
                role: "user",
              })
            ).status,
            403,
            type,
          );
        assert.equal(
          (
            await admin("action", {
              type: "preferences",
              value: { theme: "dark", reviewSize: 10 },
            })
          ).status,
          403,
        );
        assert.deepEqual(ownerSnapshot(), before);
        const account = await admin("action", {
          type: "preferences",
          value: { displayName: "Admin", theme: "dark" },
        });
        assert.equal(account.status, 200);
        assert.equal(account.value.notes, undefined);
        assert.equal(account.value.preferences.displayName, "Admin");
        for (const path of ["account/users", "account/invites"]) {
          assert.equal((await api(path, a.token)).status, 403);
          assert.equal(
            (
              await api(path, a.token, {
                role: "admin",
                id: b.user.id,
                disabled: true,
              })
            ).status,
            403,
          );
        }
      },
    );
    for (const session of [a, b]) {
      const state = (await api("workspace", session.token)).value;
      assert.equal(state.notes.hashmap, undefined);
      assert.equal(state.attempts.length, 0);
      assert.deepEqual(state.mastery, {});
      assert.equal(
        (await api("config", session.token)).value.configured,
        false,
      );
      assert.equal(
        (await api("account/invites", session.token, {})).status,
        403,
      );
    }
    for (const [session, name] of [
      [a, "alice"],
      [b, "bobby"],
    ]) {
      assert.equal(
        (
          await api("config", session.token, {
            baseUrl: upstream + "/v1",
            model: name,
            apiKey: name + "-fake-key",
          })
        ).status,
        200,
      );
      const config = (await api("config", session.token)).value;
      assert.equal(config.model, name);
      assert.equal(config.configured, true);
      assert.ok(!JSON.stringify(config).includes("fake-key"));
    }
    await api("action", a.token, {
      type: "preferences",
      value: { theme: "dark" },
      userId: "owner",
    });
    assert.notEqual(
      (await api("workspace", b.token)).value.preferences.theme,
      "dark",
    );
    const section = (await api("library", a.token)).value.sections.find(
      (s) => s.sourceId === "a-transformer",
    ).id;
    await api("library/note", a.token, {
      id: section,
      content: "first-device-note",
      version: 0,
    });
    await t.test(
      "a fresh device can read and update a member note using only the username",
      async () => {
        const remote = await api(
          "auth/login",
          null,
          { username: "Alice" },
          { Origin: "https://frontend.test" },
        );
        assert.equal(remote.status, 200);
        assert.equal(remote.value.user.id, a.user.id);
        assert.notEqual(remote.value.token, a.token);
        const path = "library/note?id=" + section;
        const note = (await api(path, remote.value.token)).value;
        assert.equal(note.content, "first-device-note");
        const write = await api("library/note", remote.value.token, {
          id: section,
          version: note.version,
          content: "alice-private-reading-note",
        });
        assert.equal(write.status, 200);
        assert.equal(
          (await api(path, a.token)).value.content,
          "alice-private-reading-note",
        );
        assert.equal((await api(path, b.token)).value.content, "");
        assert.equal(
          (await api("auth/logout", remote.value.token, {})).status,
          200,
        );
        assert.equal((await api(path, remote.value.token)).status, 401);
        assert.equal((await api(path, a.token)).status, 200);
      },
    );
    await api("library/progress", a.token, { id: section, completed: true });
    assert.equal(
      (await api("library/note?id=" + section, b.token)).value.content,
      "",
    );
    assert.equal((await api("library", b.token)).value.progress.length, 0);
    await api("draft", a.token, {
      kind: "practice",
      targetId: "q-hashmap",
      turnId: "",
      content: "alice-private-draft",
      version: 0,
    });
    assert.equal(
      (await api("draft?kind=practice&targetId=q-hashmap", b.token)).value
        .content,
      "",
    );
    await Promise.all(
      [a, b].map((s) =>
        api("tutor", s.token, {
          pointId: "hashmap",
          depth: "simple",
          messages: [{ role: "user", content: "Explain" }],
        }),
      ),
    );
    assert.ok(
      calls.some(
        (c) => c.key === "Bearer alice-fake-key" && c.model === "alice",
      ),
    );
    assert.ok(
      calls.some(
        (c) => c.key === "Bearer bobby-fake-key" && c.model === "bobby",
      ),
    );
    await t.test(
      "teacher streams by lesson and summarizes each member's new questions once",
      async () => {
        const request = (path, body) => api("teacher/" + path, a.token, body);
        const ask = (question, other) =>
          request("ask", {
            kind: "section",
            target: section,
            depth: "simple",
            question,
            ...other,
          });
        const notes = () => request("notes").then((r) => r.value);
        assert.equal((await ask("missing", { target: "missing" })).status, 404);
        assert.equal((await ask("  ")).status, 400);
        assert.equal(
          (await ask("long", { quote: "x".repeat(1601) })).status,
          400,
        );
        assert.match((await ask("interrupt-stream")).value, /event: error/);
        assert.deepEqual((await notes()).items, []);
        const first = await ask(
          "alice-private-question 我不懂 trim() 为什么没有改变原文",
          {
            quote: "某段选文",
            userId: b.user.id,
          },
        );
        assert.match(
          first.value,
          /event: status[\s\S]*event: delta\ndata: {"text":"开头"}[\s\S]*event: delta[\s\S]*event: result/,
        );
        assert.equal(calls.at(-1).key, "Bearer alice-fake-key");
        const system = calls.at(-1).messages[0].content;
        assert.match(system, /1 到 3 句.*80 字/);
        assert.match(system, /它是什么、有什么用.*基本原理.*使用方法/);
        assert.match(system, /不用例子代替定义/);
        assert.match(system, /初始化.*常用方法.*返回值.*状态变化/);
        assert.doesNotMatch(system, /再回到综合案例/);
        assert.match(system, /对、不对或哪部分对/);
        assert.match(system, /明确要求展开/);
        const context = JSON.stringify(calls.at(-1).messages);
        assert.match(context, /某段选文/);
        assert.ok(
          JSON.parse(calls.at(-1).messages.at(-1).content).lesson.title,
        );
        assert.doesNotMatch(
          context,
          /private-reading-note|private-draft|fake-key/,
        );
        await ask("follow-up");
        assert.match(
          JSON.stringify(calls.at(-1).messages),
          /alice-private-question/,
        );
        const thread = "teacher/thread?kind=section&target=" + section;
        assert.equal((await api(thread, a.token)).value.length, 2);
        assert.deepEqual((await api(thread, b.token)).value, []);
        assert.deepEqual((await api("teacher/notes", b.token)).value.items, []);
        assert.equal((await request("notes?q=private")).value.items.length, 1);
        const count = calls.length;
        assert.equal(
          (await request("summary", { auto: true })).value.skipped,
          true,
        );
        assert.equal(calls.length, count);
        await ask("foundation", { target: "read-foundation-java-values" });
        assert.doesNotMatch(
          JSON.stringify(calls.at(-1).messages),
          /alice-private-question/,
        );
        await ask("card", { kind: "point", target: "hashmap" });
        await ask("practice", { kind: "practice", target: "q-hashmap" });
        assert.doesNotMatch(
          JSON.stringify(calls.at(-1).messages),
          /private-draft/,
        );
        assert.equal((await notes()).pending, 5);
        const autoMode = (autoSummary) =>
          api("action", a.token, {
            type: "preferences",
            value: { autoSummary },
          });
        await autoMode(false);
        assert.equal(
          (await request("summary", { auto: true })).value.skipped,
          true,
        );
        await autoMode(true);
        for (invalidEvidence of ["id", "quote", "long", "quiz", "multiple"]) {
          assert.equal((await request("summary", {})).status, 502);
          assert.equal((await notes()).pending, 5);
        }
        invalidEvidence = false;
        const prompt = calls.at(-1).messages;
        assert.match(prompt[0].content, /学生自己的 question 原话/);
        assert.match(prompt[0].content, /证据不足.*"gaps":\[\]/);
        assert.deepEqual(
          Object.keys(JSON.parse(prompt.at(-1).content).schema),
          ["gaps"],
        );
        assert.equal((await notes()).pending, 5);
        const summaries = await Promise.all([
          request("summary", { auto: true }),
          request("summary", {}),
        ]);
        assert.deepEqual(summaries.map((r) => r.status).sort(), [200, 409]);
        assert.equal((await notes()).pending, 0);
        const stage = (await request("notes?view=summaries")).value.items[0];
        assert.equal(stage.entries.length, 5);
        assert.equal(stage.entries[0].answer, "开头alice response");
        assert.deepEqual(stage.content, {
          pitfalls: [],
          checks: [],
          gaps: [
            {
              questionId: stage.entries[0].id,
              text: "trim() 返回处理结果，原字符串不变。",
            },
          ],
        });
        assert.deepEqual(
          (await api("teacher/notes?view=summaries", b.token)).value.items,
          [],
        );
        await ask("我还是不明白 trim() 返回了什么", {
          kind: "general",
          target: "",
        });
        assert.equal((await request("summary", {})).status, 200);
        assert.equal(
          (await request("notes?view=summaries")).value.items[0].entries.length,
          1,
        );
        await ask("已弄懂");
        const empty = await request("summary", {});
        assert.equal(empty.status, 200);
        assert.equal(empty.value.count, 0);
        assert.equal((await notes()).pending, 0);
        assert.equal(
          (await request("notes?view=summaries")).value.items.length,
          2,
        );
        assert.equal((await request("summary", {})).status, 409);
        const { teacherNotes } = (await api("export", a.token)).value;
        assert.equal(teacherNotes.questions.length, 7);
        assert.deepEqual(teacherNotes.summaries[0].content, {
          gaps: stage.content.gaps,
        });
      },
    );
    const submission = await api("submissions", a.token, {
      url: upstream + "/article.md",
      rightsConfirmed: true,
    });
    assert.equal(submission.status, 202);
    assert.equal(
      (await api("submissions/" + submission.value.id, b.token)).status,
      404,
    );
    assert.equal(
      (await api("submissions/" + submission.value.id, owner)).status,
      404,
    );
    let job;
    for (let i = 0; i < 160; i++) {
      job = (await api("submissions/" + submission.value.id, a.token)).value;
      if (["completed", "needs_attention", "partial"].includes(job.status))
        break;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.equal(job.status, "completed", JSON.stringify(job));
    assert.equal(job.imported, 1);
    const shared = (
      await api("library/source/" + job.items[0].sourceId, b.token)
    ).value;
    assert.equal(shared.sections.map((s) => s.markdown).join(""), source);
    assert.equal(
      (await api("library", b.token)).value.sources.find(
        (s) => s.id === job.items[0].sourceId,
      ).available,
      true,
    );
    const blocked = (
      await api("submissions", a.token, {
        url: upstream + "/blocked.html",
        rightsConfirmed: true,
      })
    ).value;
    for (let i = 0; i < 100; i++) {
      job = (await api("submissions/" + blocked.id, a.token)).value;
      if (job.status === "needs_attention") break;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.equal(job.status, "needs_attention");
    assert.equal(job.imported, 0);
    assert.equal((await api("study")).status, 401);
    const oldWorkspace = (await api("workspace", owner)).value;
    assert.ok(oldWorkspace.privateCards.some((item) => item.id === oldId));
    assert.ok(
      !(await api("workspace", a.token)).value.points.some(
        (item) => item.id === oldId,
      ),
    );
    const release = {
      type: "card-publish",
      id: oldId,
      version: oldWorkspace.revision,
    };
    assert.equal((await api("action", b.token, release)).status, 404);
    const published = await api("action", owner, release);
    assert.equal(published.status, 200, published.value.message);
    assert.equal(published.value.notes, undefined);
    assert.equal(ownerSnapshot().workspace.notes[oldId], "old-private-note");
    assert.equal(
      published.value.points.filter((p) => p.id === oldId).length,
      1,
    );
    const group = (await api("workspace", a.token)).value;
    assert.equal(
      group.points.find((p) => p.id === oldId).title,
      "Earlier addition",
    );
    assert.equal(group.points.find((p) => p.id === oldId).internal, undefined);
    assert.equal(group.notes[oldId], undefined);
    const asAlice = (path, body) => api(path, a.token, body);
    const asBob = (path, body) => api(path, b.token, body);
    const publish = {
      title: "Shared text",
      subjectId: "os",
      stage: 1,
      markdown:
        "## First lesson\n\nA complete example.\n\n## Second lesson\n\n|Header|\n|---|\n|Row|\n",
    };
    assert.equal(
      (await asAlice("submissions/manuscript", publish)).status,
      400,
    );
    publish.rightsConfirmed = true;
    assert.equal(
      (await asAlice("submissions/manuscript", { ...publish, stage: 9 }))
        .status,
      400,
    );
    const article = await asAlice("submissions/manuscript", publish);
    assert.equal(article.status, 200);
    assert.equal(
      (await asBob("submissions/manuscript", publish)).value.duplicate,
      true,
    );
    const copy = (await asBob("library/source/" + article.value.sourceId))
      .value;
    assert.equal(copy.submittedBy, "alice");
    assert.equal(
      copy.sections.map((s) => s.markdown).join(""),
      publish.markdown,
    );
    assert.equal(
      (await asBob("library/section/" + article.value.firstId)).value.title,
      "First lesson",
    );
    const ids = copy.sections.map((s) => s.id);
    // Finish the built-in OS lessons first. Alice must have exactly the two
    // submitted sections left, even as the tutorial series grows.
    const intro = (await asAlice("study")).value.lessons.filter(
      (l) => l.subjectId === "os" && l.foundation,
    );
    assert.ok(intro.length);
    for (const { id } of intro) {
      assert.equal(
        (await asAlice("library/progress", { id, completed: true })).status,
        200,
      );
    }
    assert.equal(
      (await asBob("study")).value.lessons.find((l) => l.id === intro[0].id)
        .completedOn,
      null,
    );
    const planRequest = {
      type: "study-plan",
      value: { subjectIds: ["os"], days: 1, count: 2, ids: ["forged"] },
    };
    assert.equal(
      (
        await asAlice("action", {
          ...planRequest,
          value: { ...planRequest.value, count: 3 },
        })
      ).status,
      400,
    );
    const saved = (await asAlice("action", planRequest)).value;
    assert.deepEqual(saved.studyPlan.ids, ids);
    assert.equal((await asAlice("action", planRequest)).status, 409);
    assert.equal((await asBob("study")).value.plan, null);
    assert.deepEqual((await asBob("study")).value.activity, {});
    const progress = { id: ids[0], completed: true, study: true };
    assert.equal(
      (await asAlice("library/progress", progress)).value.nextId,
      ids[1],
    );
    await asAlice("library/progress", progress);
    const study = (await asAlice("study")).value;
    assert.equal(
      study.activity[study.today].ids.filter((id) => id === ids[0]).length,
      1,
    );
    assert.equal(
      (await asAlice("library/progress", { ...progress, id: ids[1] })).value
        .nextId,
      null,
    );
    assert.equal(
      (await asBob("study")).value.lessons.find((l) => l.id === ids[0])
        .completedOn,
      null,
    );
    await t.test(
      "only admins can reclassify published articles without rewriting the original or a member's progress",
      async () => {
        const before = ownerSnapshot();
        const student = (await asAlice("study")).value;
        const classify = {
          sourceId: copy.id,
          subjectId: "jvm",
          stages: [1, 2],
          version: 0,
        };
        const post = (data) => api("admin/classify", owner, data);
        assert.equal(
          (await asBob("admin/classify", { ...classify, role: "admin" }))
            .status,
          403,
        );
        assert.equal(
          (await post({ ...classify, sourceId: "built-in" })).status,
          404,
        );
        assert.equal((await post({ ...classify, stages: [1] })).status, 400);
        assert.equal((await post({ ...classify, stages: [1, 5] })).status, 400);
        const beforeRevision = (await asBob("library")).value.catalogRevision;
        assert.equal((await post(classify)).status, 200);
        const changed = (await asBob("library?since=" + beforeRevision)).value;
        assert.notEqual(changed.catalogRevision, beforeRevision);
        assert.ok(changed.sections.length);
        assert.equal((await post(classify)).status, 409);
        const preview = (await api("library/source/" + copy.id, owner)).value;
        assert.equal(preview.subjectId, "jvm");
        assert.equal(preview.classification.by, "operator");
        assert.equal(preview.submittedBy, "alice");
        assert.deepEqual(
          preview.sections.map((s) => s.stage),
          [1, 2],
        );
        assert.deepEqual(
          preview.sections.map((s) => s.id),
          ids,
        );
        assert.equal(
          preview.sections.map((s) => s.markdown).join(""),
          publish.markdown,
        );
        assert.deepEqual(ownerSnapshot(), before);
        const member = (await asAlice("study")).value;
        assert.deepEqual(member.activity, student.activity);
        assert.deepEqual(member.plan, student.plan);
        assert.equal(
          (await asBob("library/section/" + ids[1])).value.subjectId,
          "jvm",
        );
      },
    );
    const cards = async (body) => {
      const result = await asAlice("action", body);
      assert.equal(result.status, 200, result.value.message);
      return result.value;
    };
    const domain = (
      await cards({ type: "domain-add", name: "Extra domain" })
    ).domains.at(-1);
    const topic = (
      await cards({
        type: "topic-add",
        domainId: domain.id,
        name: "Extra topic",
      })
    ).topics.at(-1);
    const added = await cards({
      type: "point-add",
      topicId: topic.id,
      title: "Extra point",
      summary: "Definition",
      question: "Sample?",
      reference: "Full example",
      notes: "alice-private",
    });
    const point = added.points.at(-1),
      question = added.questions.at(-1);
    assert.equal(point.sharedBy, "alice");
    assert.equal(point.canEdit, true);
    assert.equal(question.pointId, point.id);
    await cards({
      type: "note",
      id: point.id,
      value: "alice-private-note-on-shared-point",
    });
    await cards({
      type: "preferences",
      value: { displayName: "alice-private-display" },
    });
    const other = (await asBob("workspace")).value;
    assert.equal(other.points.at(-1).id, point.id);
    assert.equal(other.points.at(-1).canEdit, false);
    assert.equal(other.notes[point.id], undefined);
    assert.equal(other.preferences.displayName, undefined);
    const change = {
      type: "question-edit",
      id: question.id,
      pointId: point.id,
      text: "Updated question",
      reference: "Updated reference",
      version: 0,
    };
    assert.equal((await asBob("action", change)).status, 403);
    await cards(change);
    assert.equal((await asAlice("action", change)).status, 409);
    assert.equal(
      (await asBob("workspace")).value.questions.at(-1).text,
      "Updated question",
    );
    assert.equal(
      (
        await asBob("action", {
          type: "question-add",
          pointId: point.id,
          text: "Follow-up",
          reference: "Answer",
        })
      ).status,
      200,
    );
    assert.equal(
      (await api("workspace", owner)).value.questions.at(-1).sharedBy,
      "bobby",
    );
    const edited = await api("action", owner, {
      ...change,
      version: (await asAlice("workspace")).value.questions.find(
        (q) => q.id === question.id,
      ).updatedAt,
      text: "Reviewed question",
    });
    assert.equal(edited.status, 200);
    const visible = (await asBob("workspace")).value.questions.find(
      (q) => q.id === question.id,
    );
    assert.equal(visible.sharedBy, "alice");
    assert.equal(visible.text, "Reviewed question");
    assert.equal(visible.canEdit, false);
    assert.equal(edited.value.notes, undefined);
    const exported = JSON.stringify((await api("export", b.token)).value);
    assert.ok(
      !exported.includes("owner-private-note") &&
        !exported.includes("alice-private") &&
        !exported.includes("fake-key"),
    );
    await server?.stop();
    await boot();
    const resumed = (await api("auth/login", null, { username: "alice" }))
      .value;
    assert.equal((await api("config", resumed.token)).value.configured, true);
    assert.equal(
      (await api("teacher/notes?view=summaries", resumed.token)).value.items
        .length,
      2,
    );
    assert.equal(
      (await api("library/note?id=" + section, resumed.token)).value.content,
      "alice-private-reading-note",
    );
    assert.equal(ownerSnapshot().workspace.notes.hashmap, "owner-private-note");
    const restored = (await api("study", resumed.token)).value;
    assert.deepEqual(restored.plan.ids, ids);
    assert.ok(restored.activity[study.today].ids.includes(ids[1]));
    const again = (await api("workspace", resumed.token)).value;
    assert.equal(again.points.filter((p) => p.id === point.id).length, 1);
    assert.equal(again.preferences.displayName, "alice-private-display");
    assert.equal(again.notes[point.id], "alice-private-note-on-shared-point");
    const stopped = await api("action", resumed.token, {
      type: "study-plan",
      value: null,
      version: restored.version,
    });
    assert.equal(stopped.status, 200);
    const noPlan = (await api("study", resumed.token)).value;
    assert.equal(noPlan.plan, null);
    assert.deepEqual(noPlan.activity, restored.activity);
    const personal = new DatabaseSync(
      join(directory, "users", a.user.id + ".sqlite"),
      { readOnly: true },
    );
    assert.ok(
      !personal
        .prepare("SELECT content FROM ai_settings")
        .get()
        .content.includes("alice-fake-key"),
    );
    personal.close();
  } finally {
    await server?.stop();
    await new Promise((r) => provider.close(r));
    await rm(directory, { recursive: true, force: true });
  }
});
