import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "node:http";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { initialWorkspace } from "../server/seed.mjs";

test("invited accounts isolate all personal data and AI calls while submitted originals become shared, persist and remain traceable", async () => {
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
    calls.push({ key: req.headers.authorization, model: value.model });
    let output = value.model + " response";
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
  old.notes = { hashmap: "owner-private-note" };
  old.mastery = { hashmap: { stage: "solid", updatedAt: 1 } };
  fixture.prepare("INSERT INTO workspace VALUES(1,?)").run(JSON.stringify(old));
  fixture.close();
  let child,
    base,
    stderr = "";
  async function boot() {
    const probe = createServer();
    probe.listen(0, "127.0.0.1");
    await once(probe, "listening");
    const port = probe.address().port;
    await new Promise((r) => probe.close(r));
    base = "http://127.0.0.1:" + port;
    child = spawn(process.execPath, ["server/index.mjs"], {
      env: {
        ...process.env,
        NODE_ENV: "test",
        HOST: "127.0.0.1",
        PORT: String(port),
        LOGOS_DB_PATH: databasePath,
        LOGOS_MULTI_USER: "1",
        LOGOS_AUTH_REQUIRED: "1",
        LOGOS_READING_BUNDLE: join(directory, "no-private.json"),
        LOGOS_LINKED_BUNDLE: "",
        PUBLIC_ORIGIN: "",
        PAGES_ORIGIN: "https://frontend.test",
        AI_API_KEY: "owner-env-fake-key",
        AI_BASE_URL: upstream + "/v1",
        LOGOS_TEST_NETWORK_ORIGIN: upstream,
      },
      stdio: ["ignore", "ignore", "pipe"],
    });
    child.stderr.on("data", (b) => (stderr += b));
    for (let i = 0; i < 250; i++) {
      try {
        if ((await fetch(base + "/api/health")).ok) return;
      } catch {}
      if (child.exitCode !== null) throw Error(stderr);
      await new Promise((r) => setTimeout(r, 40));
    }
    throw Error("Server failed to boot: " + stderr);
  }
  async function api(path, token, body, headers = {}) {
    const response = await fetch(base + "/api/" + path, {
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
  async function stop() {
    if (child?.exitCode === null) {
      child.kill("SIGTERM");
      await once(child, "exit");
    }
  }
  try {
    await boot();
    assert.equal((await api("auth/options")).value.registration, "invite");
    assert.equal((await api("workspace")).status, 401);
    const bootstrap = await api(
      "auth/bootstrap",
      null,
      { username: "logos", password: "owner-fixture-password" },
      { "X-Logos-Authenticated-User": "logos" },
    );
    assert.equal(bootstrap.status, 200, JSON.stringify(bootstrap));
    const owner = bootstrap.value.token;
    const invite = await api("account/invites", owner, { maxUses: 2, days: 1 });
    assert.equal(invite.status, 200);
    const a = (
      await api("auth/register", null, {
        username: "alice",
        password: "alice-fixture-password",
        inviteCode: invite.value.code,
      })
    ).value;
    const b = (
      await api("auth/register", null, {
        username: "bobby",
        password: "bobby-fixture-password",
        inviteCode: invite.value.code,
      })
    ).value;
    assert.ok(a.token && b.token);
    const inherited = (await api("workspace", owner)).value;
    assert.equal(inherited.notes.hashmap, "owner-private-note");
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
      content: "alice-private-reading-note",
      version: 0,
    });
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
    const submission = await api("submissions", a.token, {
      url: upstream + "/article.md",
      rightsConfirmed: true,
    });
    assert.equal(submission.status, 202);
    assert.equal(
      (await api("submissions/" + submission.value.id, b.token)).status,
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
    const exported = JSON.stringify((await api("export", b.token)).value);
    assert.ok(
      !exported.includes("owner-private-note") &&
        !exported.includes("alice-private") &&
        !exported.includes("fake-key"),
    );
    await stop();
    await boot();
    const resumed = (
      await api("auth/login", null, {
        username: "alice",
        password: "alice-fixture-password",
      })
    ).value;
    assert.equal((await api("config", resumed.token)).value.configured, true);
    assert.equal(
      (await api("library/note?id=" + section, resumed.token)).value.content,
      "alice-private-reading-note",
    );
    assert.equal(
      (await api("workspace", owner)).value.notes.hashmap,
      "owner-private-note",
    );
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
    await stop();
    await new Promise((r) => provider.close(r));
    await rm(directory, { recursive: true, force: true });
  }
});
