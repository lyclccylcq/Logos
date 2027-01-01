import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
import { createPublicKey, randomBytes, verify } from "node:crypto";
import { loginMessage } from "../shared/account.mjs";

// Minimal async IndexedDB interface for testing the real Web Crypto path.
function deviceDatabase(keys) {
  return {
    open() {
      const open = {
        result: {
          close() {},
          transaction() {
            const tx = {
              objectStore: () => ({
                get(name) {
                  const request = { result: keys.get(name) };
                  queueMicrotask(() => {
                    request.onsuccess();
                    tx.oncomplete();
                  });
                  return request;
                },
                add(value, name) {
                  keys.set(name, structuredClone(value));
                },
              }),
            };
            return tx;
          },
        },
      };
      queueMicrotask(() => open.onsuccess());
      return open;
    },
  };
}

test("invited accounts retain same-origin and Pages sessions without migrating another account's browser drafts", async () => {
  const previousFetch = globalThis.fetch,
    previousWindow = globalThis.window;
  try {
    for (const origin of ["", "https://backend.test"]) {
      const values = new Map();
      const storage = {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: (key) => values.delete(key),
      };
      globalThis.window = new EventTarget();
      const keys = new Map();
      // No IndexedDB exists on this new member device.
      window.localStorage = storage;
      window.sessionStorage = storage;
      const users = {
        owner: {
          id: "owner",
          username: "logos",
          role: "admin",
        },
        member: {
          id: "member-id",
          username: "alice",
          role: "user",
        },
      };
      const session = (user) => ({
        token: (user.id === "owner" ? "a" : "b").repeat(43),
        expiresAt: Date.now() + 60_000,
        user,
        username: user.username,
      });
      let signedOut = false,
        allowSwitch = false,
        challenge;
      function checkProof(options, action) {
        const body = JSON.parse(options.body);
        assert.ok(!("password" in body));
        assert.equal(body.challenge, challenge);
        const saved = keys.get(origin);
        assert.equal(saved.privateKey.extractable, false);
        assert.equal(body.publicKey, saved.publicKey);
        const key = createPublicKey({
          type: "spki",
          format: "der",
          key: Buffer.from(body.publicKey, "base64url"),
        });
        assert.equal(
          verify(
            "sha256",
            loginMessage(action, body.username, challenge),
            { key, dsaEncoding: "ieee-p1363" },
            Buffer.from(body.signature, "base64url"),
          ),
          true,
        );
        challenge = null;
        return body;
      }
      globalThis.fetch = async (url, options = {}) => {
        assert.ok(url.startsWith(origin + "/api/"));
        if (url.endsWith("/auth/options"))
          return Response.json({ multiUser: true, registration: "invite" });
        const headers = new Headers(options.headers);
        if (url.endsWith("/auth/register")) {
          const body = JSON.parse(options.body);
          assert.deepEqual(body, {
            username: "alice",
            inviteCode: "fixture-invitation",
          });
          return Response.json(session(users.member));
        }
        if (url.endsWith("/auth/login")) {
          assert.deepEqual(JSON.parse(options.body), { username: "alice" });
          return Response.json(session(users.member));
        }
        assert.equal(options.credentials, origin ? "omit" : "same-origin");
        const user =
          headers.get("Authorization") === "Bearer " + "a".repeat(43)
            ? users.owner
            : users.member;
        assert.match(headers.get("Authorization"), /^Bearer [ab]{43}$/);
        if (url.endsWith("/account/switch")) {
          const body = JSON.parse(options.body);
          const next = body.username === "logos" ? users.owner : users.member;
          assert.notEqual(user.id, next.id);
          if (next === users.member) {
            assert.deepEqual(body, { username: "alice" });
            return Response.json(session(next));
          }
          if (!body.challenge) {
            challenge = randomBytes(32).toString("base64url");
            return Response.json(
              { adminChallenge: challenge },
              { status: 400 },
            );
          }
          assert.equal(checkProof(options, "switch").username, "logos");
          if (!allowSwitch)
            return Response.json(
              { message: "browser not authorized" },
              { status: 400 },
            );
          return Response.json(session(next));
        }
        if (url.endsWith("/auth/logout")) signedOut = true;
        return Response.json({ user, username: user.username });
      };
      const built = await build({
        entryPoints: ["client/api.js"],
        bundle: true,
        write: false,
        format: "esm",
        define: { __LOGOS_API_ORIGIN__: JSON.stringify(origin) },
      });
      const compiled =
        "data:text/javascript;base64," +
        Buffer.from(built.outputFiles[0].contents).toString("base64");
      let client = await import(compiled + "#register");
      await client.authOptions();
      await client.registerAccount("alice", "fixture-invitation");
      assert.equal(client.activeAccountId(), "member-id");
      assert.equal(client.canMigrateLegacyDraft(), false);
      assert.doesNotMatch(
        [...values.values()].join(""),
        /fixture-invitation|publicKey|privateKey/,
      );
      await client.signOut();
      await client.signIn("alice");
      client = await import(compiled + "#reload");
      await client.authOptions();
      await client.restoreSession();
      assert.equal(client.activeAccountId(), "member-id");
      assert.equal((await client.api("workspace")).user.id, "member-id");
      assert.equal(keys.size, 0);
      window.indexedDB = deviceDatabase(keys);
      const saved = values.get(client.sessionKey);
      await assert.rejects(client.switchAccount("logos"), {
        status: 400,
      });
      assert.equal(values.get(client.sessionKey), saved);
      assert.equal(client.activeAccountId(), "member-id");
      allowSwitch = true;
      await client.switchAccount("logos");
      assert.equal(client.activeAccountId(), "owner");
      assert.equal((await client.api("workspace")).user.id, "owner");
      assert.equal(values.size, 1);
      assert.doesNotMatch(
        values.get(client.sessionKey),
        /challenge|signature|privateKey/,
      );
      await client.switchAccount("alice");
      assert.equal(client.activeAccountId(), "member-id");
      const regularFetch = globalThis.fetch;
      let finishRestore;
      globalThis.fetch = (url, options) =>
        url.endsWith("/auth/session")
          ? new Promise((resolve) => {
              finishRestore = resolve;
            })
          : regularFetch(url, options);
      const restoring = client.restoreSession();
      await client.switchAccount("logos");
      finishRestore(Response.json({ user: users.member }));
      assert.equal(await restoring, null);
      assert.equal(client.activeAccountId(), "owner");
      await client.switchAccount("alice");
      let finishLogout;
      globalThis.fetch = (url, options) =>
        url.endsWith("/auth/logout")
          ? new Promise((resolve) => {
              finishLogout = resolve;
            })
          : regularFetch(url, options);
      const oldLogout = client.signOut();
      assert.equal(client.activeAccountId(), null);
      assert.equal(
        values.size,
        0,
        "logout clears storage before the network responds",
      );
      storage.setItem(
        "logos:access-session:v1:" + origin,
        JSON.stringify(session(users.owner)),
      );
      client.syncSavedSession();
      finishLogout(Response.json({ signedOut: true }));
      await oldLogout;
      globalThis.fetch = regularFetch;
      assert.equal(client.activeAccountId(), "owner");
      assert.equal(client.canMigrateLegacyDraft(), true);
      assert.equal((await client.api("workspace")).user.id, "owner");
      await client.signOut();
      assert.equal(signedOut, true);
      assert.equal(client.activeAccountId(), null);
      assert.equal(values.size, 0);

      storage.setItem(client.sessionKey, JSON.stringify(session(users.member)));
      client.syncSavedSession();
      globalThis.fetch = async () => {
        storage.setItem(
          client.sessionKey,
          JSON.stringify(session(users.owner)),
        );
        return new Response(null, { status: 401 });
      };
      await assert.rejects(client.api("workspace"), { status: 401 });
      assert.ok(
        client.syncSavedSession(),
        "a late 401 kept the other tab's login",
      );
      assert.equal(client.activeAccountId(), "owner");
      globalThis.fetch = async () => {
        throw new TypeError("offline");
      };
      await assert.rejects(client.signOut(), /offline/);
      assert.equal(values.size, 0);
      assert.equal(client.activeAccountId(), null);
    }
  } finally {
    globalThis.fetch = previousFetch;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
