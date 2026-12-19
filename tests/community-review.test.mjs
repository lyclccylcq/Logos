import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import {
  initializeReadingLibrary,
  readingStore,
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
  const imageUrl = "https://example.com/diagram%20with%20spaces.png";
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
    images: async () => ({
      assets: [
        {
          url: imageUrl,
          mime: "image/png",
          content: Buffer.from("mock image"),
        },
      ],
      missing: [],
    }),
  };
  const shared = readingStore(db);
  const original = shared.catalog();
  assert.equal(shared.image(imageUrl), null);
  let submissions = submissionStore(db, shared.community, dependencies);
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
  assert.equal(
    Buffer.from(shared.image(imageUrl).content).toString(),
    "mock image",
  );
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
  submissions = submissionStore(db, shared.community, dependencies);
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

function submissionFixture(t, analyze) {
  const database = new DatabaseSync(":memory:");
  initializeReadingLibrary(database, { bundlePath: "" });
  const actor = { id: "reader", username: "reviewer" };
  const text =
    "# Android\n\n## Input\n\n" +
    "Example with full context. ".repeat(15) +
    "\n\n## Output\n\nEnd.\n";
  const library = readingStore(database);
  const submissions = submissionStore(database, library.community, {
    accounts: { byId: () => actor },
    configured: () => true,
    discover: async (url) => [{ url, fetchUrl: url }],
    fetchDocument: async (url) => ({ url, contentType: "text/markdown", text }),
    images: async () => ({ assets: [], missing: [] }),
    analyze,
  });
  t.after(async () => {
    await submissions.close();
    database.close();
  });
  const job = submissions.create(actor, {
    url: "https://example.com/android.md",
    rightsConfirmed: true,
  });
  return {
    actor,
    submissions,
    text,
    library,
    detail: () => submissions.detail(actor, job.id),
  };
}

test("invalid per-section decisions preserve the original for review across all Android stages", async (t) => {
  const { actor, submissions, text, library, detail } = submissionFixture(
    t,
    async () => ({
      technical: true,
      reason: "fixture",
      subjectId: "android",
      stage: 2,
      sections: [
        { index: 0, stage: 1 },
        { index: 0, stage: 3 },
      ],
    }),
  );
  const { categories, sources } = library.catalog({ includeCategories: true });
  const android = categories.find((s) => s.id === "android");
  assert.equal(android.stages.at(-1).id, 12);
  assert.equal(new Set(categories.map((s) => s.id)).size, categories.length);
  await submissions.runOnce();
  const item = detail().items[0];
  assert.equal(item.status, "needs_attention");
  assert.match(item.reason, /未完整覆盖/);
  assert.equal(library.catalog().sources.length, sources.length);
  const review = { itemId: item.id, subjectId: android.id };
  assert.throws(() => submissions.review(actor, { ...review, stage: 13 }), {
    status: 400,
  });
  submissions.review(actor, { ...review, stage: 12 });
  await submissions.runOnce();
  const document = library.document(detail().items[0].sourceId);
  assert.deepEqual(
    document.sections.map((part) => part.stage),
    [12, 12],
  );
  assert.equal(document.sections.map((part) => part.markdown).join(""), text);
  const manuscript = {
    title: "A note",
    markdown: "Personal example",
    subjectId: android.id,
    rightsConfirmed: true,
  };
  assert.throws(
    () => submissions.manuscript(actor, { ...manuscript, stage: 13 }),
    { status: 400 },
  );
  const published = submissions.manuscript(actor, { ...manuscript, stage: 12 });
  assert.equal(library.section(published.firstId).stage, 12);
});

test("stopping a worker mid-analysis requeues the original without recording an error", async (t) => {
  const started = Promise.withResolvers();
  const { submissions, actor, text, detail } = submissionFixture(
    t,
    (_, signal) => {
      started.resolve();
      return new Promise((_, reject) =>
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        }),
      );
    },
  );
  const work = submissions.runOnce();
  await started.promise;
  await submissions.close();
  await work;
  const job = detail();
  assert.equal(job.status, "queued");
  const [item] = job.items;
  assert.equal(item.status, "queued");
  assert.equal(item.reason, "");
  assert.equal(submissions.preview(actor, item.id).body.markdown, text);
});
