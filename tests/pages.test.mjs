import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";

const pages = "https://lyclccylcq.github.io";
let processHandle, directory, base;
before(async () => {
  directory = await mkdtemp(join(tmpdir(), "logos-pages-test-"));
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  processHandle = spawn(process.execPath, ["server/index.mjs"], {
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      LOGOS_DB_PATH: join(directory, "test.sqlite"),
      LOGOS_READING_BUNDLE: join(directory, "no-private-materials.json"),
      PUBLIC_ORIGIN: "https://35.252.204.250",
      PAGES_ORIGIN: pages,
      AI_API_KEY: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  base = "http://127.0.0.1:" + port;
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const response = await fetch(base + "/api/health");
      if (response.status === 200) return;
    } catch {}
    if (processHandle.exitCode !== null) throw new Error("Test server exited");
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("Test server failed to start");
});
after(async () => {
  if (processHandle?.exitCode === null) {
    processHandle.kill("SIGTERM");
    await once(processHandle, "exit");
  }
  if (directory) await rm(directory, { recursive: true, force: true });
});

test("only the configured Pages origin may read and save through the API", async () => {
  const headers = { Origin: pages };
  const response = await fetch(base + "/api/workspace", { headers });
  assert.equal(response.status, 200);
  const workspace = await response.json();
  const saved = await fetch(base + "/api/action", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "preferences", value: { theme: "dark" } }),
  });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).preferences.theme, "dark");
  const again = await fetch(base + "/api/workspace", { headers });
  assert.equal((await again.json()).preferences.theme, "dark");
  assert.ok(workspace.points.length > 0);
  for (const Origin of [
    "https://attacker.example",
    pages + ".attacker.example",
    pages + "/",
  ]) {
    for (const path of ["workspace", "action"]) {
      const result = await fetch(base + "/api/" + path, {
        method: path === "action" ? "POST" : "GET",
        headers: { Origin, "Content-Type": "application/json" },
        ...(path === "action"
          ? {
              body: JSON.stringify({
                type: "preferences",
                value: { theme: "light" },
              }),
            }
          : {}),
      });
      assert.equal(result.status, 403);
    }
  }
  const invalidHostStatus = await new Promise((resolve, reject) => {
    httpRequest(
      base + "/api/health",
      {
        headers: { Host: "attacker.example", Origin: pages },
      },
      (response) => {
        response.resume();
        resolve(response.statusCode);
      },
    )
      .on("error", reject)
      .end();
  });
  assert.equal(invalidHostStatus, 403);
  assert.equal((await fetch(base + "/", { headers })).status, 403);
  assert.equal(
    (await fetch(base + "/api/health", { headers: { Origin: base } })).status,
    200,
  );
});

test("Pages requests carry explicit authentication, including streams, and clear it on rejection", async () => {
  const result = await build({
    entryPoints: ["client/api.js"],
    bundle: true,
    write: false,
    format: "esm",
    define: { __LOGOS_API_ORIGIN__: JSON.stringify("https://35.252.204.250") },
  });
  const client = await import(
    "data:text/javascript;base64," +
      Buffer.from(result.outputFiles[0].contents).toString("base64")
  );
  const previousFetch = globalThis.fetch;
  const previousWindow = globalThis.window;
  let rejected = false;
  globalThis.window = new EventTarget();
  window.addEventListener("logos:authentication-required", () => {
    rejected = true;
  });
  try {
    const calls = [];
    globalThis.fetch = async (url, options) => {
      calls.push({ url, options });
      return new Response(JSON.stringify({ status: "ok" }), {
        headers: { "Content-Type": "application/json" },
      });
    };
    client.setAuthentication("logos", "test-only-password");
    await client.api("action", { type: "preferences" });
    assert.equal(calls[0].url, "https://35.252.204.250/api/action");
    assert.equal(calls[0].options.credentials, "omit");
    assert.equal(
      calls[0].options.headers.get("Authorization"),
      "Basic " + btoa("logos:test-only-password"),
    );
    assert.equal(
      calls[0].options.headers.get("Content-Type"),
      "application/json",
    );
    globalThis.fetch = async (url, options) => {
      assert.equal(
        options.headers.get("Authorization"),
        calls[0].options.headers.get("Authorization"),
      );
      return new Response(
        'event: token\ndata: {"text":"你好"}\n\nevent: result\ndata: {"text":"你好"}\n\n',
        {
          headers: { "Content-Type": "text/event-stream" },
        },
      );
    };
    const events = [];
    await client.stream("tutor", {}, (...event) => events.push(event));
    assert.deepEqual(
      events.map(([name]) => name),
      ["token", "result"],
    );
    globalThis.fetch = async () =>
      new Response("Unauthorized", { status: 401 });
    await assert.rejects(client.api("workspace"), { status: 401 });
    assert.equal(rejected, true);
    globalThis.fetch = async (url, options) => {
      assert.equal(options.headers.has("Authorization"), false);
      return new Response("{}");
    };
    await client.api("health");
    assert.throws(() => client.setAuthentication("bad:user", "password"));
  } finally {
    globalThis.fetch = previousFetch;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test("reading API serves complete originals and searches their body without changing learning history", async () => {
  const headers = { Origin: pages };
  const before = await (
    await fetch(base + "/api/workspace", { headers })
  ).json();
  const response = await fetch(base + "/api/library", { headers });
  assert.equal(response.status, 200);
  const catalog = await response.json();
  assert.equal(catalog.sources.length, 77);
  assert.equal(
    catalog.sections.filter((s) => s.sourceId === "j-basics").length,
    80,
  );
  assert.equal(catalog.sources.filter((s) => s.available).length, 36);
  const meta = catalog.sections.find(
    (s) => s.sourceId === "a-transformer" && s.title.includes("Self-Attention"),
  );
  const section = await (
    await fetch(base + "/api/library/section/" + meta.id, { headers })
  ).json();
  assert.match(section.markdown, /数学证明/);
  assert.match(section.markdown, /Q = XW/);
  const original = await (
    await fetch(base + "/api/library/source/a-transformer", { headers })
  ).json();
  assert.equal(original.sections.length, 7);
  assert.equal(
    original.sections.map((s) => s.markdown).join("").length,
    original.retainedCharacters,
  );
  const found = await (
    await fetch(base + "/api/library/search?q=sqrt", { headers })
  ).json();
  assert.ok(found.some((s) => s.id === meta.id));
  const scoped = async (track) =>
    (
      await fetch(
        base + "/api/library/search?q=sqrt&subject=llm&track=" + track,
        { headers },
      )
    ).json();
  assert.ok((await scoped("questions")).some((s) => s.id === meta.id));
  assert.ok(!(await scoped("knowledge")).some((s) => s.id === meta.id));
  assert.deepEqual(
    await (await fetch(base + "/api/workspace", { headers })).json(),
    before,
  );
  for (const path of ["/api/library", "/api/library/section/" + meta.id])
    assert.equal(
      (
        await fetch(base + path, {
          headers: { Origin: "https://attacker.example" },
        })
      ).status,
      403,
    );
  assert.equal(
    (
      await fetch(
        base +
          "/api/library/image?url=https%3A%2F%2Funknown.example%2Fimage.png",
        { headers },
      )
    ).status,
    404,
  );
});

test("reading notes and completion persist independently, reject stale writes and appear in export", async () => {
  const headers = { Origin: pages, "Content-Type": "application/json" };
  const catalog = await (
    await fetch(base + "/api/library", { headers })
  ).json();
  const id = catalog.sections.find((s) => s.sourceId === "a-transformer").id;
  const before = await (
    await fetch(base + "/api/workspace", { headers })
  ).json();
  const save = (content) =>
    fetch(base + "/api/library/note", {
      method: "POST",
      headers,
      body: JSON.stringify({ id, content, version: 0 }),
    });
  const result = await save("a personal reading note");
  assert.equal(result.status, 200);
  assert.equal((await result.json()).version, 1);
  const stale = await save("stale overwrite");
  assert.equal(stale.status, 409);
  assert.equal((await stale.json()).note.content, "a personal reading note");
  assert.equal(
    (
      await (
        await fetch(base + "/api/library/note?id=" + id, { headers })
      ).json()
    ).content,
    "a personal reading note",
  );
  assert.equal(
    (
      await fetch(base + "/api/library/progress", {
        method: "POST",
        headers,
        body: JSON.stringify({ id, completed: true }),
      })
    ).status,
    200,
  );
  const updated = await (
    await fetch(base + "/api/library", { headers })
  ).json();
  assert.ok(updated.progress.some((p) => p.id === id && p.completed));
  const exported = await (
    await fetch(base + "/api/export", { headers })
  ).json();
  assert.ok(
    exported.readingLibrary.notes.some(
      (n) => n.id === id && n.content === "a personal reading note",
    ),
  );
  assert.deepEqual(exported.workspace, before);
  assert.equal(
    (
      await fetch(base + "/api/library/progress", {
        method: "POST",
        headers,
        body: JSON.stringify({ id, completed: "yes" }),
      })
    ).status,
    400,
  );
});
