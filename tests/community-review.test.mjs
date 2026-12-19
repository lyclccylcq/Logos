import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import {
  initializeReadingLibrary,
  readingStore,
  readingCatalog,
} from "../server/reading-library.mjs";
import { submissionStore } from "../server/submissions.mjs";

test("excluded originals stay inspectable, can be manually restored, are deduplicated and survive worker recreation", async () => {
  const db = new DatabaseSync(":memory:");
  initializeReadingLibrary(db, { bundlePath: "" });
  const user = { id: "test-user", username: "alice", role: "user" },
    other = { id: "other", username: "bobby", role: "user" };
  const source =
    "# Full source\n\n## Beginner concepts\n\n" +
    "Teaching with its original explanation, examples and context. ".repeat(8) +
    "\n\n## Boundaries\n\nAll boundary conditions stay intact.\n";
  let fetched = 0,
    analyses = 0;
  const dependencies = {
    accounts: { byId: () => user },
    configured: () => true,
    discover: async (url) => [
      { url, fetchUrl: url, title: "Technical source" },
    ],
    fetchDocument: async (url) => {
      fetched++;
      return { url, contentType: "text/markdown", text: source };
    },
    analyze: async () => {
      analyses++;
      return { technical: false, reason: "Mock mistaken exclusion" };
    },
    images: async () => ({ assets: [], missing: [] }),
  };
  const shared = readingStore(db);
  const original = shared.catalog();
  let submissions = submissionStore(db, readingCatalog, dependencies);
  const job = submissions.create(user, {
    url: "https://example.com/source.md",
    rightsConfirmed: true,
  });
  await submissions.runOnce();
  let row = submissions.detail(user, job.id);
  assert.equal(row.excluded, 1);
  assert.equal(row.imported, 0);
  assert.equal(
    submissions.preview(user, row.items[0].id).body.markdown,
    source,
  );
  assert.throws(() => submissions.preview(other, row.items[0].id), {
    status: 404,
  });
  submissions.review(user, {
    itemId: row.items[0].id,
    subjectId: "java",
    stage: 1,
  });
  await submissions.runOnce();
  row = submissions.detail(user, job.id);
  assert.equal(row.imported, 1);
  assert.equal(fetched, 1);
  assert.equal(analyses, 1);
  const published = row.items[0].sourceId;
  assert.equal(shared.catalog().sources.length, original.sources.length + 1);
  const first = shared.document(published).sections[0];
  assert.equal(first.subjectId, "java");
  shared.saveNote(first.id, "kept", 0);
  shared.classify(
    { role: "admin", username: "editor" },
    {
      sourceId: published,
      subjectId: "os",
      stages: shared.document(published).sections.map(() => 2),
      version: 0,
    },
  );
  assert.equal(shared.section(first.id).subjectId, "os");
  assert.equal(shared.document(published).subjectId, "os");
  assert.ok(
    shared.search("Beginner concepts", "os").some((s) => s.id === first.id),
  );
  assert.equal(shared.note(first.id).content, "kept");
  assert.equal(
    original.sources.some((s) => s.id === published),
    false,
  );
  assert.equal(
    shared
      .document(row.items[0].sourceId)
      .sections.map((s) => s.markdown)
      .join(""),
    source,
  );
  await submissions.close();
  submissions = submissionStore(db, readingCatalog, dependencies);
  const second = submissions.create(other, {
    url: "https://example.com/source.md",
    rightsConfirmed: true,
  });
  await submissions.runOnce();
  assert.equal(submissions.detail(other, second.id).duplicates, 1);
  assert.equal(fetched, 1);
  await submissions.close();
  db.close();
});
