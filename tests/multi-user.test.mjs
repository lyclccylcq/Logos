import { testDevice } from "./helpers/devices.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { accountStore } from "../server/accounts.mjs";
import { accessSessionStore } from "../server/access-sessions.mjs";
import { secretStorage } from "../server/secret-storage.mjs";
import {
  publicAddress,
  publicUrl,
  publicFetch,
} from "../server/public-network.mjs";
import {
  articleBody,
  splitArticle,
  discoverSources,
  archiveArticleImages,
} from "../server/article-import.mjs";

test("passwordless invitations are atomic, limited, revocable and never assign an admin role", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const sessions = accessSessionStore(db);
  const accounts = accountStore(db, sessions);
  const browser = testDevice();
  const admin = browser.enroll(accounts, accounts.ownerLink());
  const invite = accounts.createInvite(admin.user);
  const concurrent = await Promise.allSettled(
    ["alice", "bobby"].map(async (username) =>
      accounts.register({
        username,
        role: "admin",
        publicKey: browser.publicKey,
        inviteCode: invite.code,
      }),
    ),
  );
  assert.equal(concurrent.filter((r) => r.status === "fulfilled").length, 1);
  const member = concurrent.find((r) => r.status === "fulfilled").value;
  assert.equal(member.user.role, "user");
  assert.throws(() => accounts.invites(member.user), { status: 403 });
  assert.doesNotMatch(
    JSON.stringify(db.prepare("SELECT * FROM users").all()),
    /password/,
  );
  assert.doesNotMatch(
    JSON.stringify(db.prepare("SELECT * FROM registration_invites").all()),
    new RegExp(invite.code),
  );
  const cancelled = accounts.createInvite(admin.user);
  accounts.revokeInvite(admin.user, cancelled.id);
  assert.throws(() => browser.enroll(accounts, cancelled, "charlie"), /邀请码/);
  const another = accounts.createInvite(admin.user);
  assert.throws(() => browser.enroll(accounts, another, "LOGOS"), /用户名/);
  assert.throws(() => browser.enroll(accounts, another, " bad name"), /32/);
  const joined = accounts.register({
    username: "  小张  ",
    inviteCode: another.code,
  });
  assert.equal(joined.user.username, "小张");
  assert.equal(accounts.devices.list(joined.user, joined.token).length, 0);
  const updated = accounts.login({ username: member.user.username });
  accounts.setDisabled(admin.user, member.user.id, true);
  assert.equal(sessions.read(updated.token), null);
  assert.ok(sessions.read(admin.token));
  assert.throws(() => browser.login(accounts, member.user.username), {
    status: 401,
  });
  accounts.setDisabled(admin.user, member.user.id, false);
  assert.equal(
    accounts.login({ username: member.user.username }).user.id,
    member.user.id,
  );
  assert.throws(() => accounts.setDisabled(admin.user, "owner", true));
});

test("an older usable invitation is still visible and revocable beyond 100 recent records", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const accounts = accountStore(db, accessSessionStore(db), () => 1000);
  const admin = accounts.byId("owner");
  const first = accounts.createInvite(admin);
  for (let i = 0; i < 101; i++) {
    const recent = accounts.createInvite(admin);
    accounts.revokeInvite(admin, recent.id);
  }
  const before = accounts.invites(admin);
  assert.equal(before.length, 101);
  assert.equal(before.at(-1).id, first.id);
  assert.equal(before.at(-1).revoked, false);
  accounts.revokeInvite(admin, first.id);
  assert.equal(accounts.invites(admin).length, 100);
  assert.throws(() => testDevice().enroll(accounts, first, "newbie"), /邀请码/);
});

test("switch rolls back a failed issue and cannot undo logout", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const sessions = accessSessionStore(db);
  const accounts = accountStore(db, sessions);
  const browser = testDevice();
  const admin = browser.enroll(accounts, accounts.ownerLink());
  const member = browser.enroll(
    accounts,
    accounts.createInvite(admin.user),
    "learner",
  );
  const switchUser = () =>
    accounts.switchAccount(admin.token, { username: "learner" });
  assert.throws(
    () => accounts.switchAccount(admin.token, { username: "missing" }),
    { status: 400 },
  );
  db.exec(`CREATE TRIGGER fail_issue BEFORE INSERT ON access_sessions
    BEGIN SELECT RAISE(ABORT, 'fixture issue failed'); END;`);
  assert.throws(() => switchUser(), /fixture issue failed/);
  assert.equal(sessions.read(admin.token).username, "logos");
  db.exec("DROP TRIGGER fail_issue");
  sessions.revoke(admin.token);
  assert.throws(() => switchUser(), { status: 401 });
  assert.equal(sessions.read(member.token).username, "learner");
});

test("ordinary names select the same profile from any device and cannot grant an administrator role", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const sessions = accessSessionStore(db);
  const accounts = accountStore(db, sessions);
  const owner = accounts.byId("owner");
  const { code: inviteCode } = accounts.createInvite(owner, { maxUses: 2 });
  const first = accounts.register({ username: "ALICE", inviteCode });
  const second = accounts.login({ username: "  Alice  " });
  assert.equal(first.user.id, second.user.id);
  assert.notEqual(first.token, second.token);
  assert.equal(
    accounts.login({ username: "alice", role: "admin", id: "owner" }).user.role,
    "user",
  );
  assert.equal(accounts.users(owner)[1].devices, 0);
  const bob = accounts.register({ username: "小明", inviteCode });
  const switched = accounts.switchAccount(second.token, { username: "小明" });
  assert.equal(switched.user.id, bob.user.id);
  assert.equal(sessions.read(second.token), null);
  assert.equal(sessions.read(first.token).username, "alice");
  assert.throws(
    () =>
      accounts.switchAccount(switched.token, {
        username: "logos",
        role: "user",
      }),
    { status: 400 },
  );
  assert.equal(sessions.read(switched.token).username, "小明");
  assert.throws(() => accounts.login({ username: "missing" }), { status: 401 });
  assert.equal(accounts.byName("missing"), undefined);
  assert.throws(
    () =>
      accounts.devices.migrate(first.user, first.token, testDevice().publicKey),
    { status: 403 },
  );
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM login_devices").get().n,
    0,
  );
});

test("only an enrolled admin browser can sign in with fresh proof scoped to the account and operation", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  let time = 50_000;
  const now = () => time;
  const sessions = accessSessionStore(db, now);
  const accounts = accountStore(db, sessions, now);
  const first = testDevice(),
    other = testDevice();
  const link = accounts.ownerLink();
  assert.throws(
    () => accounts.register({ username: "logos", inviteCode: link.code }),
    /浏览器/,
  );
  assert.throws(() => first.enroll(accounts, link, "another"), /管理员链接/);
  const admin = first.enroll(accounts, link);
  assert.throws(() => first.enroll(accounts, link), /邀请码/);
  const challenge = () => accounts.devices.challenge();
  assert.throws(() => accounts.login({ username: "logos" }), { status: 401 });
  assert.throws(() => other.login(accounts, "logos"), { status: 401 });
  const proof = first.proof(" LOGOS ", challenge());
  assert.equal(accounts.login(proof).user.id, "owner");
  assert.throws(() => accounts.login(proof), { status: 401 });
  assert.throws(
    () =>
      accounts.login({
        ...first.proof("alice", challenge()),
        username: "logos",
      }),
    { status: 401 },
  );
  assert.throws(
    () => accounts.login(first.proof("logos", challenge(), "switch")),
    { status: 401 },
  );
  const expired = first.proof("logos", challenge());
  time += 120_000;
  assert.throws(() => accounts.login(expired), { status: 401 });
  const second = other.enroll(accounts, accounts.ownerLink());
  assert.equal(other.login(accounts, "logos").user.id, "owner");
  accounts.devices.logout(admin.user, second.token, true);
  assert.throws(() => other.login(accounts, "logos"), { status: 401 });
  assert.ok(first.login(accounts, "logos").token);
  const tooLate = accounts.ownerLink();
  time += 900_000;
  assert.throws(() => other.enroll(accounts, tooLate), /邀请码/);
  assert.equal(accounts.invites(admin.user).length, 0);
});

test("existing member sessions remain usable and a legacy admin can enroll just its own browser once", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,username TEXT UNIQUE,password_hash TEXT,role TEXT,disabled INTEGER DEFAULT 0,created_at INTEGER);
    INSERT INTO users VALUES('owner','original','old-hash','admin',0,1),('stable','alice','legacy','user',0,1);`);
  const sessions = accessSessionStore(db);
  const old = sessions.create("alice");
  const accounts = accountStore(db, sessions),
    device = testDevice();
  const alice = accounts.byName("alice");
  assert.equal(accounts.byId("owner").username, "original");
  assert.equal(accounts.login({ username: "alice" }).user.id, "stable");
  assert.equal(sessions.read(old.token).username, "alice");
  assert.throws(
    () => accounts.login({ username: "original", password: "old-hash" }),
    { status: 401 },
  );
  const ownerSession = sessions.create("original");
  const admin = accounts.byId("owner");
  assert.equal(accounts.devices.needsBinding(ownerSession.token), true);
  accounts.devices.migrate(admin, ownerSession.token, device.publicKey);
  assert.equal(accounts.devices.needsBinding(ownerSession.token), false);
  assert.throws(
    () =>
      accounts.devices.migrate(
        admin,
        ownerSession.token,
        testDevice().publicKey,
      ),
    { status: 409 },
  );
  const restarted = accountStore(db, sessions);
  assert.equal(device.login(restarted, "original").user.id, "owner");
  assert.equal(restarted.login({ username: "alice" }).user.id, "stable");
  assert.deepEqual(Object.keys(restarted.publicUser(alice)).sort(), [
    "id",
    "role",
    "username",
  ]);
});

test("shared originals archive reference and HTML figures and explicitly report unsafe or unsupported images", async () => {
  const calls = [];
  const image = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]);
  const result = await archiveArticleImages(
    '![reference][figure]\n\n[figure]: ./figure.png\n\n<img src = "./figure.png">\n\n![blocked](http://example.com/old.png)\n\n![unsupported](./diagram.svg)',
    { url: "https://example.com/lesson.md" },
    undefined,
    async (url) => {
      calls.push(url);
      return new Response(url.endsWith(".png") ? image : "<svg/>");
    },
  );
  assert.deepEqual(calls, [
    "https://example.com/figure.png",
    "https://example.com/diagram.svg",
  ]);
  assert.equal(result.assets.length, 1);
  assert.equal(result.assets[0].url, calls[0]);
  assert.deepEqual(result.missing, [
    "http://example.com/old.png",
    "https://example.com/diagram.svg",
  ]);
});

test("API secrets remain encrypted after restart and cannot be decrypted for another account", async () => {
  const folder = await mkdtemp(join(tmpdir(), "logos-secret-test-"));
  const path = join(folder, "secret.key");
  try {
    let vault = secretStorage(path);
    const encrypted = vault.encrypt("fake-user-api-key", "alice-id");
    assert.ok(!encrypted.includes("fake-user-api-key"));
    vault = secretStorage(path);
    assert.equal(vault.decrypt(encrypted, "alice-id"), "fake-user-api-key");
    assert.throws(() => vault.decrypt(encrypted, "bob-id"));
    assert.equal(
      (await import("node:fs/promises")).stat
        ? (await (await import("node:fs/promises")).stat(path)).mode & 0o777
        : 0,
      0o600,
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("public link fetch rejects private, metadata, mapped and reserved addresses before opening a socket", async () => {
  for (const address of [
    "127.0.0.1",
    "10.0.0.2",
    "172.16.4.3",
    "192.168.2.1",
    "169.254.169.254",
    "100.100.100.200",
    "0.0.0.0",
    "::1",
    "::ffff:7f00:1",
    "fc00::1",
    "fe80::1",
    "2002:7f00:1::1",
    "2001::7f00:1",
    "2001:0000:0:0:0:0:7f00:1",
  ])
    assert.equal(publicAddress(address), false, address);
  assert.equal(publicAddress("8.8.8.8"), true);
  assert.equal(publicAddress("2606:4700:4700::1111"), true);
  for (const url of [
    "http://example.com",
    "https://127.0.0.1",
    "https://0x7f000001",
    "https://user:pass@example.com",
    "https://[::1]/",
  ])
    assert.throws(() => publicUrl(url));
  await assert.rejects(
    publicFetch(
      "https://public.example",
      {},
      { lookup: async () => [{ address: "169.254.169.254", family: 4 }] },
    ),
    /内网/,
  );
});

test("article extraction retains code, tables and the complete split, rejects challenge pages and inventories every repository file", async () => {
  const body = articleBody({
    url: "https://example.com/post",
    contentType: "text/html",
    text:
      "<html><head><title>Article</title></head><body><article><h1>Full article</h1><p>" +
      "Original explanation. ".repeat(30) +
      "</p><pre><code>if (x &lt; 2) {\n  run();\n}</code></pre><table><tr><th>key</th><th>value</th></tr><tr><td>A</td><td>B</td></tr></table><img src='/figure.png'></article></body></html>",
  });
  assert.match(body.markdown, /if \(x < 2\) \{\n  run\(\);\n\}/);
  assert.match(body.markdown, /\| key \| value \|/);
  assert.match(body.markdown, /https:\/\/example.com\/figure.png/);
  assert.equal(
    splitArticle(body.markdown)
      .map((s) => s.markdown)
      .join(""),
    body.markdown,
  );
  assert.throws(
    () =>
      articleBody({
        url: "https://example.com",
        contentType: "text/html",
        text: "<title>Access verification captcha</title><body>Verify</body>",
      }),
    /验证/,
  );
  const commit = "a".repeat(40);
  const fetcher = async (url) => ({
    text: JSON.stringify(
      url.includes("/commits/")
        ? { sha: commit }
        : url.includes("/git/trees/")
          ? {
              truncated: false,
              tree: [
                { type: "blob", path: "README.md", sha: "1" },
                { type: "blob", path: "docs/basics.md", sha: "2" },
                { type: "blob", path: "docs/deep.md", sha: "3" },
              ],
            }
          : { default_branch: "main" },
    ),
  });
  const sources = await discoverSources(
    "https://github.com/test/repo",
    fetcher,
  );
  assert.equal(sources.length, 3);
  assert.ok(sources.every((s) => s.commit === commit));
  await assert.rejects(
    discoverSources("https://github.com/test/repo", async (url) => ({
      text: JSON.stringify(
        url.includes("/commits/")
          ? { sha: commit }
          : url.includes("/git/trees/")
            ? { truncated: true, tree: [] }
            : { default_branch: "main" },
      ),
    })),
    /不完整/,
  );
});
