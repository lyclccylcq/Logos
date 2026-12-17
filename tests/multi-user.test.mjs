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

test("invites are single-use, revocable and atomic; passwords and sessions stay private across accounts", async () => {
  const db = new DatabaseSync(":memory:"),
    sessions = accessSessionStore(db),
    accounts = accountStore(db, sessions);
  const owner = accounts.byId("owner");
  await accounts.setupOwner("owner-fixture-password");
  const adminSession = await accounts.login("logos", "owner-fixture-password");
  const invite = accounts.createInvite(owner);
  const concurrent = await Promise.allSettled(
    ["alice", "bobby"].map((username) =>
      accounts.register({
        username,
        password: "invited-fixture-password",
        inviteCode: invite.code,
      }),
    ),
  );
  assert.equal(concurrent.filter((r) => r.status === "fulfilled").length, 1);
  const member = concurrent.find((r) => r.status === "fulfilled").value;
  assert.throws(() => accounts.invites(member.user), { status: 403 });
  assert.doesNotMatch(
    JSON.stringify(db.prepare("SELECT * FROM users").all()),
    /owner-fixture-password|invited-fixture-password/,
  );
  assert.doesNotMatch(
    JSON.stringify(db.prepare("SELECT * FROM registration_invites").all()),
    new RegExp(invite.code),
  );
  const cancelled = accounts.createInvite(owner);
  accounts.revokeInvite(owner, cancelled.id);
  await assert.rejects(
    accounts.register({
      username: "charlie",
      password: "another-fixture-password",
      inviteCode: cancelled.code,
    }),
    /邀请码/,
  );
  await accounts.changePassword(
    member.user,
    "invited-fixture-password",
    "changed-fixture-password",
  );
  assert.equal(sessions.read(member.token), null);
  assert.ok(sessions.read(adminSession.token));
  await assert.rejects(
    accounts.login(member.user.username, "invited-fixture-password"),
    { status: 401 },
  );
  const updated = await accounts.login(
    member.user.username,
    "changed-fixture-password",
  );
  accounts.setDisabled(owner, member.user.id, true);
  assert.equal(sessions.read(updated.token), null);
  await assert.rejects(
    accounts.login(member.user.username, "changed-fixture-password"),
    { status: 401 },
  );
  assert.throws(() => accounts.setDisabled(owner, "owner", true));
  db.close();
});

test("switch rolls back a failed issue and a concurrent logout cannot be undone", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const sessions = accessSessionStore(db);
  const accounts = accountStore(db, sessions);
  const password = "fixture-account-password";
  await accounts.setupOwner(password);
  const admin = await accounts.login("logos", password);
  const member = await accounts.register({
    username: "learner",
    password,
    inviteCode: accounts.createInvite(admin.user).code,
  });
  const switchUser = () =>
    accounts.switchAccount(admin.token, "learner", password);
  accounts.setDisabled(admin.user, member.user.id, true);
  await assert.rejects(switchUser(), { status: 400 });
  accounts.setDisabled(admin.user, member.user.id, false);
  db.exec(`CREATE TRIGGER fail_issue BEFORE INSERT ON access_sessions
    BEGIN SELECT RAISE(ABORT, 'fixture issue failed'); END;`);
  await assert.rejects(switchUser(), /fixture issue failed/);
  assert.equal(sessions.read(admin.token).username, "logos");
  db.exec("DROP TRIGGER fail_issue");
  const pending = switchUser();
  sessions.revoke(admin.token);
  await assert.rejects(pending, { status: 401 });
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM access_sessions").get().n,
    0,
  );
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
