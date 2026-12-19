import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isBuiltin } from "node:module";
import { test } from "node:test";
import { build } from "esbuild";
import manifest from "../package.json" with { type: "json" };

test("client and server have acyclic imports and only use their own runtime dependencies", async () => {
  // Inspect resolved imports, including re-exports and dynamic imports.
  const {
    metafile: { inputs },
  } = await build({
    entryPoints: ["client/main.jsx", "server/index.mjs"],
    bundle: true,
    outdir: "dist",
    write: false,
    metafile: true,
    packages: "external",
    format: "esm",
    platform: "node",
    jsx: "automatic",
  });
  for (const [entry, allowed] of [
    ["client/main.jsx", ["client", "shared"]],
    ["server/index.mjs", ["server", "shared", "content"]],
  ]) {
    const visited = new Set();
    function visit(file, stack = []) {
      const chain = [...stack, file];
      assert.ok(!stack.includes(file), chain.join(" -> "));
      if (visited.has(file)) return;
      visited.add(file);
      const group = file.split("/")[0];
      assert.ok(allowed.includes(group), chain.join(" -> "));
      for (const { path, external } of inputs[file].imports) {
        const edge = file + " -> " + path;
        if (!external) {
          if (group === "shared") assert.ok(path.startsWith("shared/"), edge);
          visit(path, chain);
          continue;
        }
        if (isBuiltin(path)) {
          assert.equal(group, "server", edge);
        } else if (entry === "server/index.mjs") {
          const name = path
            .split("/")
            .slice(0, path.startsWith("@") ? 2 : 1)
            .join("/");
          assert.ok(
            Object.hasOwn(manifest.dependencies, name),
            edge + " must be available with npm ci --omit=dev",
          );
        }
      }
    }
    visit(entry);
  }
});

test("loading application modules neither opens SQLite nor writes account secrets", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "logos-import-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    await import("./server/store.mjs");
    await import("./server/app.mjs");
    await import("./server/reading-bundles.mjs");
  `,
    ],
    {
      env: {
        ...process.env,
        LOGOS_DB_PATH: join(dir, "check.sqlite"),
        LOGOS_MULTI_USER: "1",
        LOGOS_SECRET_FILE: join(dir, "check.key"),
        LOGOS_READING_BUNDLE: join(dir, "none.json"),
        LOGOS_LINKED_BUNDLE: "",
        LOGOS_ANDROID_IMAGES: "",
        LOGOS_HANDBOOK_BUNDLE: "",
      },
      encoding: "utf8",
      timeout: 60000,
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(dir), []);
});
