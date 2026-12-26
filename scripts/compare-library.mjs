// Run from this checkout. Pass a second, trusted checkout as an argument.
// Both versions read the same local bundles into independent in-memory databases.
// Only identifiers and aggregate counts may appear in diagnostics.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { accessSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";

if (!process.argv[2]) throw new Error("请指定待比较的本地 Logos 代码目录。");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const moduleAt = (root, name) => import(pathToFileURL(resolve(root, name)));
async function fingerprints(root) {
  const { initializeReadingLibrary, readingStore } = await moduleAt(
    root,
    "server/reading-library.mjs",
  );
  const { studyCatalog } = await moduleAt(root, "shared/study.mjs");
  const db = new DatabaseSync(":memory:");
  try {
    const bundle = (name) => {
      const file = resolve("data/library", name + ".json");
      accessSync(file);
      return file;
    };
    initializeReadingLibrary(db, {
      bundlePath: bundle("repository-library"),
      linkedPath: bundle("linked-readings"),
      androidImagesPath: bundle("android-images"),
      handbookPath: bundle("interview-handbooks"),
    });
    const library = readingStore(db);
    const catalog = library.catalog();
    const { subjects, lessons, questions } = studyCatalog(catalog);
    const hashes = new Map();
    for (const [track, items] of Object.entries({ lessons, questions })) {
      for (const [index, item] of items.entries()) {
        const section = library.section(item.id);
        assert.ok(section?.markdown, item.id);
        assert.ok(!hashes.has(item.id), item.id);
        hashes.set(
          item.id,
          digest(JSON.stringify([track, index, item, section])),
        );
      }
    }
    for (const asset of db
      .prepare(
        "SELECT id,url,mime,content,sha256 FROM reading_assets ORDER BY id",
      )
      .iterate()) {
      const check = digest(asset.content);
      assert.equal(check, asset.sha256, asset.id);
      hashes.set(
        "asset:" + asset.id,
        digest(JSON.stringify([asset.url, asset.mime, check])),
      );
    }
    const counts = [
      subjects.length,
      lessons.length,
      questions.length,
      catalog.assetCount,
    ];
    hashes.set(
      "directory",
      digest(
        JSON.stringify([
          subjects,
          catalog.sources,
          catalog.sections,
          catalog.foundations,
        ]),
      ),
    );
    return { counts, hashes };
  } finally {
    db.close();
  }
}
const baseline = await fingerprints(process.argv[2]);
const current = await fingerprints(".");
assert.deepEqual(current.counts, baseline.counts);
assert.equal(current.hashes.size, baseline.hashes.size);
for (const [id, hash] of baseline.hashes)
  assert.equal(current.hashes.get(id), hash, id);
console.log("一致的领域、课程、面试问答、归档配图", current.counts);
