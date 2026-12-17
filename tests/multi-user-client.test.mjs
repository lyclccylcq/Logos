import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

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
      window.localStorage = storage;
      window.sessionStorage = storage;
      const users = {
        owner: {
          id: "owner",
          username: "logos",
          role: "admin",
          passwordInitialized: true,
        },
        member: {
          id: "member-id",
          username: "alice",
          role: "user",
          passwordInitialized: true,
        },
      };
      const session = (user) => ({
        token: (user.id === "owner" ? "a" : "b").repeat(43),
        expiresAt: Date.now() + 60_000,
        user,
        username: user.username,
      });
      let signedOut = false;
      globalThis.fetch = async (url, options = {}) => {
        assert.ok(url.startsWith(origin + "/api/"));
        if (url.endsWith("/auth/options"))
          return Response.json({ multiUser: true, registration: "invite" });
        const headers = new Headers(options.headers);
        if (url.endsWith("/auth/register")) {
          const body = JSON.parse(options.body);
          assert.equal(body.inviteCode, "fixture-invitation");
          return Response.json(session(users.member));
        }
        assert.equal(options.credentials, origin ? "omit" : "same-origin");
        const user =
          headers.get("Authorization") === "Bearer " + "a".repeat(43)
            ? users.owner
            : users.member;
        assert.match(headers.get("Authorization"), /^Bearer [ab]{43}$/);
        if (url.endsWith("/account/switch")) {
          const { username, password } = JSON.parse(options.body);
          const next = username === "logos" ? users.owner : users.member;
          assert.notEqual(user.id, next.id);
          if (password !== "switch-fixture")
            return Response.json(
              { message: "wrong password" },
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
      await client.registerAccount(
        "alice",
        "fixture-member-password",
        "fixture-invitation",
      );
      assert.equal(client.activeAccountId(), "member-id");
      assert.equal(client.canMigrateLegacyDraft(), false);
      assert.ok(
        ![...values.values()].join("").includes("fixture-member-password"),
      );
      client = await import(compiled + "#reload");
      await client.authOptions();
      await client.restoreSession();
      assert.equal(client.activeAccountId(), "member-id");
      assert.equal((await client.api("workspace")).user.id, "member-id");
      const saved = values.get(client.sessionKey);
      await assert.rejects(client.switchAccount("logos", "wrong"), {
        status: 400,
      });
      assert.equal(values.get(client.sessionKey), saved);
      assert.equal(client.activeAccountId(), "member-id");
      await client.switchAccount("logos", "switch-fixture");
      assert.equal(client.activeAccountId(), "owner");
      assert.equal((await client.api("workspace")).user.id, "owner");
      assert.equal(values.size, 1);
      assert.ok(!values.get(client.sessionKey).includes("switch-fixture"));
      await client.switchAccount("alice", "switch-fixture");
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
      await client.switchAccount("logos", "switch-fixture");
      finishRestore(Response.json({ user: users.member }));
      assert.equal(await restoring, null);
      assert.equal(client.activeAccountId(), "owner");
      await client.switchAccount("alice", "switch-fixture");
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
