import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { startTestServer } from "./helpers/server.mjs";
import { testDevice } from "./helpers/devices.mjs";
import { accessSessionStore } from "../server/access-sessions.mjs";
import { accountStore } from "../server/accounts.mjs";

test("a CLI link enrolls the owner and the versioned client API manages membership without granting a web session", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "logos-management-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const env = {
    LOGOS_DB_PATH: join(directory, "test.sqlite"),
    LOGOS_MULTI_USER: "1",
    LOGOS_AUTH_REQUIRED: "1",
    LOGOS_OWNER_USERNAME: "operator",
    PUBLIC_ORIGIN: "https://backend.test",
    PAGES_ORIGIN: "https://frontend.test",
    LOGOS_APP_URL: "https://frontend.test/Logos/",
  };
  const server = await startTestServer(directory, env);
  t.after(() => server.stop());
  const request = async (path, token, body, extra = {}) => {
    const response = await fetch(server.base + "/api/" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: "Bearer " + token }),
        ...extra,
      },
      body: JSON.stringify(body),
    });
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    return { status: response.status, value: await response.json() };
  };
  const ok = async (...args) => {
    const result = await request(...args);
    assert.equal(result.status, 200, args[0] + ": " + result.value.message);
    return result.value;
  };
  const browser = testDevice(),
    member = testDevice();
  const options = await ok("auth/options");
  assert.deepEqual(options, {
    multiUser: true,
    registration: "invite",
    login: "username",
  });
  for (const username of ["operator", "new-member"]) {
    const forged = await request(
      "auth/login",
      null,
      { username, role: "admin", password: "old" },
      { "X-Logos-Authenticated-User": "operator" },
    );
    assert.equal(forged.status, 401);
    assert.equal(
      (
        await request("auth/register", null, {
          username,
          publicKey: browser.publicKey,
        })
      ).status,
      400,
    );
  }
  function adminCode() {
    const command = spawnSync(
      process.execPath,
      ["scripts/bootstrap-user.mjs", "--admin-link"],
      {
        env: { ...process.env, ...env },
        encoding: "utf8",
      },
    );
    assert.equal(command.status, 0, command.stderr);
    const url = new URL(command.stdout.trim());
    assert.equal(url.origin, env.PUBLIC_ORIGIN);
    assert.equal(url.search, "");
    const params = new URLSearchParams(url.hash.split("?")[1]);
    assert.equal(params.get("username"), "operator");
    return params.get("invite");
  }
  const enroll = (inviteCode) => ({
    username: "operator",
    inviteCode,
    publicKey: browser.publicKey,
  });
  const first = adminCode(),
    code = adminCode();
  assert.equal(
    (await request("auth/register", null, enroll(first))).status,
    400,
  );
  const admin = await ok("auth/register", null, enroll(code));
  assert.equal(admin.user.role, "admin");
  assert.equal(
    (await request("auth/register", null, enroll(code))).status,
    400,
  );
  assert.equal(
    (await request("account/password", admin.token, {})).status,
    403,
  );
  const create = await ok("admin/clients", admin.token, {
    name: "Closure",
    days: 30,
  });
  const token = create.token;
  const client = (path, body) => ok("admin/v1/" + path, token, body);
  assert.match(token, /^loga_[A-Za-z0-9_-]{43}$/);
  const clients = await ok("admin/clients", admin.token);
  assert.equal(clients.length, 1);
  assert.doesNotMatch(JSON.stringify(clients), /loga_|digest/);
  assert.equal((await client("users")).length, 1);
  assert.deepEqual(await client("invites"), []);
  for (const path of [
    "workspace",
    "config",
    "auth/session",
    "export",
    "library",
    "admin/clients",
    "account/users",
  ]) {
    assert.equal((await request(path, token)).status, 401, path);
  }
  for (const path of [
    "auth/session",
    "account/switch",
    "account/device",
    "admin/users/login-link",
    "admin/clients",
    "admin/classify",
  ]) {
    assert.equal(
      (await request(path, token, { id: "owner" })).status,
      401,
      path,
    );
  }
  assert.equal((await request("admin/v1/users", null)).status, 401);
  assert.equal(
    (
      await request("admin/v1/users", token, undefined, {
        Origin: "https://bad.test",
      })
    ).status,
    403,
  );
  for (const [path, body] of [
    ["users/status", { id: "owner", disabled: true }],
    ["users/reset", { id: "owner" }],
    ["users/rename", { id: "owner", username: "another" }],
    ["invites", { days: 0 }],
    ["invites", { maxUses: 3.2 }],
    ["invites", { days: 31 }],
    ["invites", { maxUses: 21 }],
  ])
    assert.equal(
      (await request("admin/v1/" + path, token, body)).status,
      400,
      path,
    );

  const invite = await client("invites", {
    days: 2,
    maxUses: 2,
    role: "admin",
    targetId: "owner",
  });
  assert.equal(invite.url, env.LOGOS_APP_URL + "#/join?invite=" + invite.code);
  assert.equal(invite.expiresAt - invite.createdAt, 2 * 86400000);
  const alice = await ok("auth/register", null, {
    username: "Alice",
    inviteCode: invite.code,
    publicKey: member.publicKey,
    role: "admin",
  });
  assert.equal(alice.user.role, "user");
  const id = alice.user.id;
  assert.equal(
    (await request("account/password", alice.token, {})).status,
    404,
  );
  assert.equal(
    (
      await request("account/device", alice.token, {
        publicKey: browser.publicKey,
      })
    ).status,
    409,
  );
  const rows = await client("users");
  assert.equal(rows[1].username, "alice");
  assert.equal(rows[1].sessions, 1);
  assert.equal(rows[1].devices, 1);
  assert.doesNotMatch(
    JSON.stringify(rows),
    /secret|password|notes|apiKey|publicKey|digest|token/,
  );
  assert.equal((await client("invites"))[0].uses, 1);
  for (const path of [
    "admin/v1/users",
    "admin/v1/invites",
    "admin/v1/events",
    "admin/clients",
  ]) {
    assert.equal((await request(path, alice.token)).status, 403, path);
  }
  for (const path of [
    "admin/v1/users/status",
    "admin/v1/users/reset",
    "admin/v1/invites",
    "admin/v1/users/rename",
    "admin/v1/invites/revoke",
    "admin/clients",
    "admin/users/login-link",
  ]) {
    assert.equal(
      (await request(path, alice.token, { role: "admin", id })).status,
      403,
      path,
    );
  }
  const ownDevices = await ok("account/devices", alice.token);
  assert.equal(ownDevices.devices.length, 1);
  assert.equal(ownDevices.devices[0].current, true);
  assert.equal(ownDevices.loginLink, null);
  assert.doesNotMatch(JSON.stringify(ownDevices), /publicKey|digest|token/);
  const adminDevices = await ok("account/devices", admin.token);
  assert.equal(
    (
      await request("account/devices/revoke", alice.token, {
        id: adminDevices.devices[0].id,
      })
    ).status,
    404,
  );
  assert.equal((await request("account/devices", token)).status, 401);
  const replaced = await ok("account/login-link", alice.token, {});
  const pending = await ok("account/login-link", alice.token, {});
  assert.equal(
    (
      await request("account/login-link/revoke", alice.token, {
        id: replaced.id,
      })
    ).status,
    404,
  );
  assert.deepEqual((await ok("account/devices", alice.token)).loginLink, {
    id: pending.id,
    expiresAt: pending.expiresAt,
  });
  assert.equal(
    (await request("admin/v1/invites/revoke", token, { id: pending.id }))
      .status,
    404,
  );
  assert.ok(!(await client("invites")).some((row) => row.id === pending.id));
  await ok("account/login-link/revoke", alice.token, { id: pending.id });
  assert.equal((await ok("account/devices", alice.token)).loginLink, null);
  assert.equal(
    (
      await request("auth/register", null, {
        publicKey: member.publicKey,
        username: "alice",
        inviteCode: pending.code,
      })
    ).status,
    400,
  );
  const oldLink = await ok("account/login-link", alice.token, {});
  const renamed = await client("users/rename", { id, username: "小明" });
  assert.equal(renamed.id, id);
  assert.equal((await ok("auth/session", alice.token)).username, "小明");
  assert.equal(
    (
      await request("auth/register", null, {
        publicKey: member.publicKey,
        username: "alice",
        inviteCode: invite.code,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request("auth/register", null, {
        publicKey: browser.publicKey,
        username: "小明",
        inviteCode: oldLink.code,
      })
    ).status,
    400,
  );
  const challenge = await ok("auth/challenge", null, {});
  assert.equal(
    (await ok("auth/login", null, member.proof("小明", challenge))).user.id,
    id,
  );
  await client("users/reset", { id });
  assert.equal((await request("auth/session", alice.token)).status, 401);
  assert.equal((await client("users"))[1].devices, 0);
  const restored = await ok("admin/users/login-link", admin.token, { id });
  const params = new URLSearchParams(new URL(restored.url).hash.split("?")[1]);
  assert.equal(params.get("username"), "小明");
  assert.equal(
    (await request("admin/users/login-link", admin.token, { id: "owner" }))
      .status,
    400,
  );
  const session = await ok("auth/register", null, {
    username: "小明",
    publicKey: member.publicKey,
    inviteCode: restored.code,
  });
  assert.equal(session.user.id, id);
  await client("users/status", { id, disabled: true });
  assert.equal((await request("auth/session", session.token)).status, 401);
  assert.equal(
    (await request("admin/users/login-link", admin.token, { id })).status,
    400,
  );
  await client("users/status", { id, disabled: false });
  assert.equal((await client("users"))[1].disabled, false);
  await client("invites/revoke", { id: invite.id });
  const history = await client("invites");
  assert.equal(history.find((i) => i.id === invite.id).revoked, true);
  const events = await client("events");
  assert.ok(
    events.some(
      (event) => event.client === "Closure" && event.action === "user.renamed",
    ),
  );
  for (const secret of [
    admin.token,
    code,
    invite.code,
    oldLink.code,
    restored.code,
    token,
    browser.publicKey,
  ])
    assert.ok(!JSON.stringify([events, history, clients]).includes(secret));
  await ok("admin/clients/revoke", admin.token, { id: create.id });
  assert.equal((await request("admin/v1/users", token)).status, 401);
  assert.equal((await ok("admin/v1/users", admin.token)).length, 2);
});

test("management tokens expire, are stored by digest and cannot delegate", () => {
  const db = new DatabaseSync(":memory:");
  let now = 1000;
  try {
    const accounts = accountStore(db, accessSessionStore(db), () => now);
    const admin = accounts.byId("owner");
    const manager = accounts.management;
    const issued = manager.createClient(admin, { name: "Closure", days: 1 });
    const actor = manager.authenticate(issued.token);
    assert.equal(actor.clientId, issued.id);
    assert.throws(() => manager.createClient(actor, { name: "nested" }), {
      status: 403,
    });
    assert.throws(() => manager.revokeClient(actor, issued.id), {
      status: 403,
    });
    assert.throws(() => accounts.recoveryLink(actor, "owner"), { status: 403 });
    assert.ok(
      !JSON.stringify(
        db.prepare("SELECT * FROM management_clients").all(),
      ).includes(issued.token),
    );
    now = issued.expiresAt;
    assert.equal(manager.authenticate(issued.token), undefined);
  } finally {
    db.close();
  }
});
