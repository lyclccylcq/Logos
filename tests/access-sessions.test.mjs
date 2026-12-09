import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import {
  accessSessionStore,
  SESSION_LIFETIME,
} from "../server/access-sessions.mjs";
import { build } from "esbuild";

test("access sessions store hashes, survive store recreation, expire and revoke independently", () => {
  const db = new DatabaseSync(":memory:");
  let time = 1000;
  let sessions = accessSessionStore(db, () => time);
  const first = sessions.create("logos"),
    second = sessions.create("logos");
  assert.notEqual(first.token, second.token);
  assert.equal(first.expiresAt, time + SESSION_LIFETIME);
  assert.doesNotMatch(
    JSON.stringify(db.prepare("SELECT * FROM access_sessions").all()),
    new RegExp(first.token),
  );
  sessions = accessSessionStore(db, () => time);
  assert.equal(sessions.read(first.token).username, "logos");
  assert.equal(sessions.read("x".repeat(43)), null);
  sessions.revoke(first.token);
  assert.equal(sessions.read(first.token), null);
  assert.equal(sessions.read(second.token).username, "logos");
  time = second.expiresAt;
  assert.equal(sessions.read(second.token), null);
  sessions.create("logos");
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM access_sessions").get().n,
    1,
  );
  db.close();
});

const storage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
    dump: () => [...values.values()].join(""),
  };
};
test("refresh restores an opaque session, temporary network errors retain it, logout and 401 clear it", async () => {
  const built = await build({
    entryPoints: ["client/api.js"],
    bundle: true,
    write: false,
    format: "esm",
    define: { __LOGOS_API_ORIGIN__: JSON.stringify("https://backend.test") },
  });
  const compiled =
    "data:text/javascript;base64," +
    Buffer.from(built.outputFiles[0].contents).toString("base64");
  const priorWindow = globalThis.window,
    priorFetch = globalThis.fetch;
  const db = new DatabaseSync(":memory:"),
    sessions = accessSessionStore(db);
  let live,
    disconnected = false;
  globalThis.window = new EventTarget();
  window.localStorage = storage();
  window.sessionStorage = storage();
  globalThis.fetch = async (url, options) => {
    if (disconnected) throw new TypeError("offline");
    const auth = options.headers.get("Authorization");
    if (url.endsWith("/auth/session") && options.method === "POST") {
      assert.equal(auth, "Basic " + btoa("logos:fixture-password"));
      live = sessions.create("logos");
      return Response.json(live);
    }
    assert.ok(
      !auth?.startsWith("Basic "),
      "password is never resent after login",
    );
    const token = auth?.slice(7),
      session = sessions.read(token);
    if (!session) return new Response("unauthorized", { status: 401 });
    if (url.endsWith("/auth/logout")) sessions.revoke(token);
    return Response.json(session);
  };
  try {
    let client = await import(compiled + "#first");
    assert.equal(client.hasSavedSession(), false);
    await client.signIn("logos", "fixture-password");
    assert.ok(!window.localStorage.dump().includes("fixture-password"));
    const token = live.token;
    client = await import(compiled + "#reload");
    assert.equal(client.hasSavedSession(), true);
    assert.equal((await client.restoreSession()).username, "logos");
    disconnected = true;
    await assert.rejects(client.restoreSession(), /offline/);
    assert.equal(client.hasSavedSession(), true);
    disconnected = false;
    await client.signOut();
    assert.equal(sessions.read(token), null);
    assert.equal(window.localStorage.dump(), "");
    assert.equal(
      (await import(compiled + "#signed-out")).hasSavedSession(),
      false,
    );
    await client.signIn("logos", "fixture-password");
    sessions.revoke(live.token);
    let rejected = false;
    window.addEventListener("logos:authentication-required", () => {
      rejected = true;
    });
    await assert.rejects(client.api("workspace"), { status: 401 });
    assert.equal(rejected, true);
    assert.equal(window.localStorage.dump(), "");
    window.localStorage.setItem(
      "logos:access-session:v1:https://backend.test",
      JSON.stringify({ token, expiresAt: Date.now() - 1 }),
    );
    assert.equal(
      (await import(compiled + "#expired")).hasSavedSession(),
      false,
    );
    await client.signIn("logos", "fixture-password");
    const regularFetch = globalThis.fetch;
    let finishOldRequest;
    globalThis.fetch = (url, options) =>
      url.endsWith("/slow")
        ? new Promise((resolve) => {
            finishOldRequest = resolve;
          })
        : regularFetch(url, options);
    const pending = client.api("slow").catch((error) => error);
    await client.signIn("logos", "fixture-password");
    const newest = live.token;
    finishOldRequest(new Response("unauthorized", { status: 401 }));
    assert.equal((await pending).status, 401);
    assert.equal(
      client.hasSavedSession(),
      true,
      "a late 401 cannot erase a newer login",
    );
    assert.ok(window.localStorage.dump().includes(newest));
  } finally {
    globalThis.fetch = priorFetch;
    if (priorWindow === undefined) delete globalThis.window;
    else globalThis.window = priorWindow;
    db.close();
  }
});
