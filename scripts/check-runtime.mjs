import { generateKeyPairSync } from "node:crypto";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApplication } from "../server/app.mjs";
import { openStore } from "../server/store.mjs";

// Exercise the packaged server without opening a deployed database or loading
// private reading bundles. Only a loopback listener on a free port is used.
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const directory = await mkdtemp(join(tmpdir(), "logos-check-"));
let store;
let app;
try {
  store = openStore({
    path: join(directory, "check.sqlite"),
    multiUser: true,
    secretFile: join(directory, "check.key"),
    reading: {
      bundlePath: "",
      linkedPath: "",
      androidImagesPath: "",
      handbookPath: "",
    },
  });
  app = createApplication(store, { authRequired: true });
  app.server.listen(0, "127.0.0.1");
  await once(app.server, "listening");
  const base = "http://127.0.0.1:" + app.server.address().port;
  const get = (path, method = "GET") =>
    fetch(base + path, {
      method,
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });
  const health = await get("/api/health");
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, "ok");
  const options = await get("/api/auth/options");
  assert.equal(options.status, 200);
  const mode = await options.json();
  assert.equal(mode.multiUser, true);
  assert.equal(mode.login, "username");
  const denied = await get("/api/workspace");
  assert.equal(denied.status, 401);
  await denied.body.cancel();
  const post = (path, body, token) =>
    fetch(base + "/api/" + path, {
      method: "POST",
      signal: AbortSignal.timeout(5000),
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: "Bearer " + token }),
      },
      body: JSON.stringify(body),
    });
  const cli = execFileSync(
    process.execPath,
    ["scripts/bootstrap-user.mjs", "--admin-link"],
    {
      encoding: "utf8",
      env: {
        LOGOS_DB_PATH: join(directory, "check.sqlite"),
        LOGOS_MULTI_USER: "1",
        PUBLIC_ORIGIN: base,
      },
    },
  );
  const entry = new URL(cli.trim());
  assert.equal(entry.origin, base);
  const params = new URLSearchParams(entry.hash.split("?")[1]);
  const username = params.get("username");
  const deniedOwner = await post("auth/login", { username });
  assert.equal(deniedOwner.status, 401);
  await deniedOwner.body.cancel();
  const { publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const enrollment = await post("auth/register", {
    username,
    inviteCode: params.get("invite"),
    publicKey: publicKey
      .export({ type: "spki", format: "der" })
      .toString("base64url"),
  });
  assert.equal(enrollment.status, 200);
  const session = await enrollment.json();
  assert.equal(session.user.role, "admin");
  const issued = await post("admin/v1/invites", {}, session.token);
  assert.equal(issued.status, 200);
  const invitation = await issued.json();
  assert.equal(new URL(invitation.url).origin, base);
  const memberName = username === "learner" ? "member" : "learner";
  const joined = await post("auth/register", {
    username: memberName,
    inviteCode: invitation.code,
  });
  assert.equal(joined.status, 200);
  const member = await joined.json();
  assert.equal(member.user.role, "user");
  const again = await post("auth/login", { username: memberName });
  assert.equal(again.status, 200);
  const otherDevice = await again.json();
  assert.equal(otherDevice.user.id, member.user.id);
  assert.notEqual(otherDevice.token, member.token);
  const deniedSwitch = await post(
    "account/switch",
    { username },
    otherDevice.token,
  );
  assert.equal(deniedSwitch.status, 400);
  await deniedSwitch.body.cancel();
  for (const path of ["/", "/app.js", "/app.css", "/mark.svg"]) {
    assert.equal((await get(path, "HEAD")).status, 200, path);
  }
  const chunks = (await readdir("dist/assets")).filter((file) =>
    file.endsWith(".js"),
  );
  assert.ok(chunks.length);
  for (const file of chunks) {
    const response = await get("/assets/" + file, "HEAD");
    assert.equal(response.status, 200, file);
    assert.match(response.headers.get("content-type"), /^text\/javascript/);
  }
  console.log(
    "Runtime OK: health, passwordless accounts, invitations and frontend assets",
  );
} finally {
  try {
    if (app) await app.close();
    else store?.close();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
