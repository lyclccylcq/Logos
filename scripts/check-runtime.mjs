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
  assert.equal((await options.json()).multiUser, true);
  const denied = await get("/api/workspace");
  assert.equal(denied.status, 401);
  await denied.body.cancel();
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
  console.log("Runtime OK: health, account boundary and frontend assets");
} finally {
  try {
    if (app) await app.close();
    else store?.close();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
