import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("protected API validates persisted bearer sessions, refuses arbitrary tokens and revokes logout", async () => {
  const directory = await mkdtemp(join(tmpdir(), "logos-auth-api-"));
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const base = "http://127.0.0.1:" + port;
  const child = spawn(process.execPath, ["server/index.mjs"], {
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      LOGOS_DB_PATH: join(directory, "test.sqlite"),
      LOGOS_READING_BUNDLE: join(directory, "no-private-content.json"),
      LOGOS_AUTH_REQUIRED: "1",
      PUBLIC_ORIGIN: "",
      PAGES_ORIGIN: "https://frontend.test",
      AI_API_KEY: "",
    },
    stdio: ["ignore", "ignore", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try {
        if ((await fetch(base + "/api/health")).ok) {
          ready = true;
          break;
        }
      } catch {}
      if (child.exitCode !== null) throw new Error(stderr);
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    assert.ok(ready);
    for (const path of [
      "workspace",
      "library",
      "export",
      "library/image?url=x",
    ]) {
      assert.equal((await fetch(base + "/api/" + path)).status, 401);
      assert.equal(
        (
          await fetch(base + "/api/" + path, {
            headers: { Authorization: "Bearer " + "x".repeat(43) },
          })
        ).status,
        401,
      );
    }
    assert.equal(
      (
        await fetch(base + "/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        })
      ).status,
      401,
    );
    // The loopback-only header models the authenticated Caddy upstream, not a public login API.
    const issued = await fetch(base + "/api/auth/session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Logos-Authenticated-User": "logos",
        Origin: "https://frontend.test",
      },
      body: "{}",
    });
    assert.equal(issued.status, 200);
    assert.equal(issued.headers.get("Cache-Control"), "no-store");
    const session = await issued.json();
    const headers = {
      Authorization: "Bearer " + session.token,
      Origin: "https://frontend.test",
    };
    assert.equal(
      (await fetch(base + "/api/workspace", { headers })).status,
      200,
    );
    assert.equal(
      (await (await fetch(base + "/api/auth/session", { headers })).json())
        .username,
      "logos",
    );
    assert.equal(
      (
        await fetch(base + "/api/workspace", {
          headers: { ...headers, Origin: "https://evil.test" },
        })
      ).status,
      403,
    );
    // A bearer session cannot impersonate a freshly verified password to mint another session.
    assert.equal(
      (
        await fetch(base + "/api/auth/session", {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: "{}",
        })
      ).status,
      401,
    );
    const logout = await fetch(base + "/api/auth/logout", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(logout.status, 200);
    assert.equal((await fetch(base + "/api/library", { headers })).status, 401);
  } finally {
    if (child.exitCode === null) {
      child.kill("SIGTERM");
      await once(child, "exit");
    }
    await rm(directory, { recursive: true, force: true });
  }
});

test("generated gateway keeps Basic authentication and strips forged identities from the bearer API route", () => {
  const result = spawnSync(
    "python3",
    [
      "-c",
      `
import sys
sys.path.insert(0,'deploy/evolve')
from public_ip import build_proxy
config=build_proxy('logos','$2b$12$'+'x'*53,pages_origin='https://frontend.test')
assert 'header Authorization "Bearer *"' in config
assert 'header_up -X-Logos-Authenticated-User' in config
assert 'header_up X-Logos-Authenticated-User {http.auth.user.id}' in config
assert 'basicauth {' in config
multi=build_proxy('logos','$2b$12$'+'x'*53,pages_origin='https://frontend.test',multi_user=True)
assert multi.count('basicauth {') == 1
assert '@legacy_bootstrap path /api/auth/bootstrap' in multi
assert 'header_up X-Logos-Authenticated-User {http.auth.user.id}' in multi.split('handle @legacy_bootstrap {')[1].split('\\n\\t\\thandle {')[0]
default=multi.split('\\n\\t\\thandle {')[-1]
assert 'basicauth' not in default
assert 'header_up -X-Logos-Authenticated-User' in default
assert 'flush_interval -1' in default
assert 'Access-Control-Allow-Origin "https://frontend.test"' in multi
assert 'header Content-Type text/event-stream' not in multi
for value in ['*','https://frontend.test/','https://a.test\\nrespond 200']:
 try:build_proxy('logos','$2b$12$'+'x'*53,pages_origin=value)
 except ValueError:pass
 else:raise AssertionError('invalid origin accepted')
`,
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
});
