import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  initializeReadingLibrary,
  readingStore,
  publicReadingBundle,
} from "../server/reading-library.mjs";

test("a broken last bundle rolls back earlier replacements, retry preserves personal data", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "logos-batch-"));
  const db = new DatabaseSync(join(dir, "fixture.sqlite"));
  t.after(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const options = {
    bundlePath: "",
    linkedPath: "",
    androidImagesPath: "",
    handbookPath: "",
  };
  initializeReadingLibrary(db, options);
  const library = readingStore(db);
  const doc = publicReadingBundle().documents[0];
  const section = doc.sections[0];
  const note = library.saveNote(section.id, "keep note", 0);
  library.complete(section.id, true);
  // A different, readable edition is still installed when the update starts.
  db.prepare("UPDATE reading_sections SET markdown=? WHERE id=?").run(
    "previous edition",
    section.id,
  );
  db.prepare("UPDATE reading_documents SET content=? WHERE id=?").run(
    JSON.stringify({ ...doc, markdown: "previous edition" }),
    doc.id,
  );
  const handbookPath = join(dir, "broken.json");
  writeFileSync(handbookPath, "{}");
  assert.throws(
    () => initializeReadingLibrary(db, { ...options, handbookPath }),
    /handbook identifier/,
  );
  assert.equal(db.isTransaction, false);
  assert.equal(library.section(section.id).markdown, "previous edition");
  assert.equal(
    JSON.parse(
      db.prepare("SELECT content FROM reading_documents WHERE id=?").get(doc.id)
        .content,
    ).markdown,
    "previous edition",
  );
  assert.deepEqual({ ...library.note(section.id) }, note);
  for (let i = 0; i < 2; i++) {
    initializeReadingLibrary(db, options);
    assert.equal(library.section(section.id).markdown, section.markdown);
    assert.deepEqual({ ...library.note(section.id) }, note);
    assert.equal(library.catalog().progress[0].completed, true);
  }
});

test("large bundle images across read boundaries preserve Unicode and fail closed on corruption", async (t) => {
  const { withBundleFile } = await import("../server/bundle-file.mjs");
  const dir = mkdtempSync(join(tmpdir(), "logos-images-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "large.json");
  const prefix = '{"title":"资料😀","padding":"';
  const middle = '","assets":[{"base64":"';
  const padding = "x".repeat(
    256 * 1024 - Buffer.byteLength(prefix + middle) + 4,
  );
  const first = "abcd".repeat(2_000_001);
  const content =
    prefix + padding + middle + first + '"},{"base64":"YQ=="}],"end":"𠮷"}';
  writeFileSync(path, content);
  withBundleFile(path, (bundle) => {
    assert.equal(bundle.title, "资料😀");
    assert.equal(bundle.end, "𠮷");
    assert.equal(bundle.assets[0].base64 === first, true);
    assert.equal(bundle.assets[1].base64, "YQ==");
  });
  writeFileSync(path, content.slice(0, -50));
  assert.throws(() => withBundleFile(path, () => {}), /Incomplete/);
  writeFileSync(path, content.replace("YQ==", "Y?=="));
  assert.throws(
    () => withBundleFile(path, (bundle) => bundle.assets[1].base64),
    /Invalid/,
  );
});
