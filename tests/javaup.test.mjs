import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  initializeReadingLibrary,
  readingStore,
  importReadingBundle,
} from "../server/reading-library.mjs";
import { javaUpId } from "../server/javaup.mjs";
import { chapters } from "../content/reading-library/javaup/plan.mjs";
import { foundationMetadata } from "../server/foundations.mjs";
import { imageUrl, readingMarkdown } from "../shared/reading-markdown.mjs";
import { primaryLibrary, inSearch } from "../server/primary-library.mjs";
import { concepts } from "../content/reading-library/javaup/concepts.mjs";
import { pathOptions, planPreview } from "../shared/plan-preview.mjs";
import { studyCatalog, createPlan, planStatus } from "../shared/study.mjs";
import { readerSelection } from "../client/reading/selection.js";

const bundle = "data/library/javaup.json";
const section = {
  id: "read-up",
  sourceId: "up",
  kind: "javaup",
  module: "01",
  subjectId: "java",
  chapter: "A",
  title: "Test",
  track: "lesson",
  stage: 1,
  sequence: 1,
};
const sample = {
  ...section,
  id: "read-up-sample",
  sourceId: "sample",
  sample: true,
};
const question = {
  ...section,
  id: "read-up-bank",
  sourceId: "bank",
  track: "bank",
};
const catalog = {
  subjects: [{ id: "java", title: "Java", stages: [{ id: 1 }] }],
  sources: ["up", "sample", "bank"].map((id) => ({ id, available: true })),
  sections: [section, sample, question],
  progress: [],
  foundations: [],
};
test("JavaUp chapter links only reference known foundation courses", () => {
  const courses = new Set(foundationMetadata.map((x) => x.file));
  assert.equal(new Set(chapters.map((c) => c[0])).size, 57);
  let total = 0;
  for (const [, chapter] of chapters) assert(concepts[chapter], chapter);
  for (const [folder, , prefix, targets] of chapters)
    for (const t of targets.split(" ")) {
      assert(
        courses.has(t.includes("-") ? t : prefix + "-" + t),
        folder + " " + t,
      );
      total++;
    }
  assert.equal(total, 495);
});

test("the author's reading order crosses tracks, saved plans do not, samples are optional", () => {
  const { lessons, questions } = studyCatalog(catalog);
  assert.deepEqual(
    lessons.map((t) => t.id),
    [section.id],
  );
  assert.deepEqual(
    questions.map((t) => t.id),
    [question.id],
  );
  const selected = readerSelection({ catalog, id: sample.id, data: sample });
  assert.equal(selected.previous.id, section.id);
  assert.equal(selected.next.id, question.id);
  const saved = readerSelection({
    catalog,
    id: section.id,
    data: section,
    planIds: [section.id],
  });
  assert(!saved.next);
});
test("JavaUp display conversion only touches pinned sources, with fenced examples intact", () => {
  const meta = {
    kind: "javaup",
    repository: "owner/name",
    commit: "abc",
    title: "Page",
    url: "https://example.org/post",
  };
  const code = "```java\nString markup = \"<img src='x'>\";\n```";
  const markdown = [
    "---",
    "slug: /page",
    "title: test",
    "---",
    "# Page",
    "",
    ":::tip Note",
    "Body",
    ":::",
    code,
    '```plantuml title="Flow"',
    "@startuml",
    "@enduml",
    "```",
    "<PaidCTA />",
  ].join("\n");
  const rendered = readingMarkdown(markdown, meta);
  assert(
    rendered.includes("**Note**") &&
      rendered.includes("Body") &&
      rendered.includes(code),
  );
  assert(rendered.includes("![Flow](<https://example.org/post#plantuml-1>)"));
  assert(!rendered.includes("PaidCTA") && !rendered.includes("slug: /page"));
  assert(readingMarkdown(markdown, {}).includes("@startuml"));
  assert.equal(
    imageUrl("/img/图.png", meta),
    "https://raw.githubusercontent.com/owner/name/abc/static/img/%E5%9B%BE.png",
  );
});
test("uninstalled JavaUp does not leak into the index, corrupt bundles cannot replace data", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, { bundlePath: "", javaUpPath: "" });
  const store = readingStore(db);
  assert(!store.catalog().sections.some((s) => s.kind === "javaup"));
  assert.deepEqual(store.search("Java", null, "javaup"), []);
  const before = store.catalog().catalogRevision;
  assert.throws(
    () =>
      importReadingBundle(db, {
        id: javaUpId,
        catalog: { id: javaUpId },
        assets: [],
      }),
    /Invalid JavaUp/,
  );
  assert.equal(readingStore(db).catalog().catalogRevision, before);
});
test(
  "private JavaUp package preserves every original, navigable question group, old note and plan id",
  { skip: !existsSync(bundle) },
  (t) => {
    const db = new DatabaseSync(":memory:");
    t.after(() => db.close());
    initializeReadingLibrary(db, { bundlePath: "", javaUpPath: "" });
    const before = readingStore(db);
    const id = "read-foundation-java-proxy";
    before.saveNote(id, "fixture", 0);
    before.complete(id, true);
    const ids = new Set(before.catalog().sections.map((x) => x.id));
    initializeReadingLibrary(db, { bundlePath: "", javaUpPath: bundle });
    const store = readingStore(db);
    const index = store.catalog();
    const parts = index.sections.filter((x) => x.kind === "javaup");
    assert.equal(parts.length, 495);
    assert.equal(parts.filter((r) => r.sample).length, 74);
    assert.equal(
      parts.reduce((sum, r) => sum + (r.questionCount || 0), 0),
      191,
    );
    assert.equal(store.note(id).content, "fixture");
    assert(index.progress.find((r) => r.id === id)?.completed);
    for (const row of index.sections) ids.delete(row.id);
    assert.equal(ids.size, 0);
    const live = studyCatalog(index);
    assert.equal(
      live.lessons.filter((x) => x.id.startsWith("read-javaup-")).length,
      411,
    );
    assert.equal(
      live.questions.filter((x) => x.id.startsWith("read-javaup-")).length,
      10,
    );
    assert.equal(live.lessons.length, 411);
    assert.equal(live.questions.length, 21);
    assert.deepEqual(
      live.subjects.map((x) => x.id),
      ["01", "05", "06", "11", "16", "21", "56"].map((n) => "javaup-" + n),
    );
    assert.deepEqual(
      pathOptions(live.lessons).flatMap((path) =>
        planPreview(live.lessons, { program: path.id }).pool.map((r) => r.id),
      ),
      live.lessons.map((l) => l.id),
    );
    let recollections = 0;
    for (const row of index.sections.filter((r) => r.shelf === "interview")) {
      const b = store.section(row.id).bridge;
      for (const [i, part] of b.parts.entries()) {
        assert(part.original && part.articles.length > 0);
        for (const ref of part.articles) {
          const target = store.section(ref);
          assert(!target.sample);
          assert(
            target.pathGuide.accounts.some(
              (q) => q.part === i + 1 && q.id === row.id,
            ),
          );
        }
        recollections++;
      }
    }
    assert.equal(recollections, 97);
    assert(
      store
        .section("read-javaup-java-base-reflect-proxy")
        .pathGuide.interview.question.includes("CGLIB"),
    );
    assert.equal(store.section(id).shelf, "archive");
    assert(store.search("动态代理", null, "archive").some((x) => x.id === id));
    for (const track of [undefined, "lesson", "bank"])
      assert(
        store
          .search("Java", null, track)
          .every((x) => ["main", "interview"].includes(x.shelf)),
      );
    for (const row of parts) {
      const doc = store.section(row.id);
      const bytes = Buffer.from(doc.markdown);
      assert.equal(
        createHash("sha1")
          .update("blob " + bytes.length + "\0")
          .update(bytes)
          .digest("hex"),
        doc.source.gitBlob,
      );
      assert.equal(
        store.document(row.sourceId).sections[0].markdown,
        doc.markdown,
      );
      assert.equal(row.shelf, "main");
      assert(!doc.interviewLesson && !doc.preparation && !doc.prerequisites);
      const g = doc.pathGuide;
      assert(g.concept && (g.interview?.url || g.accounts.length), row.slug);
      assert(g.accounts.every((x) => x.original));
      const selected = readerSelection({
        catalog: index,
        id: row.id,
        data: doc,
      });
      assert.equal(selected.introductions.length, 0);
      for (const n of [
        selected.previous,
        selected.next,
        ...selected.similar,
      ].filter(Boolean)) {
        assert.equal(n.shelf, "main");
        assert(!n.sample);
        assert.equal(n.track, row.track);
      }
      assert.equal(doc.source.sample, row.sample);
      assert.equal(!!row.sample, doc.markdown.includes("<PaidCTA />"));
    }
    assert(
      store
        .search("动态代理", null, "javaup")
        .some((x) => x.slug === "/java/base/reflect-proxy"),
    );
  },
);

test("primary mode isolates old articles, cards and unique supplements in planning, search and navigation", () => {
  const old = {
    id: "read-old",
    sourceId: "j-basics",
    subjectId: "java",
    track: "bank",
  };
  const plus = {
    ...old,
    id: "read-extra",
    sourceId: "android-classic",
    subjectId: "android",
  };
  const account = { ...old, id: "read-recalled", sourceId: "a-questions" };
  const more = { ...section, id: "read-up-2", chapter: "B", sourceId: "more" };
  const base = {
    ...catalog,
    javaUpPrimary: true,
    sections: [section, old, sample, account, plus, question, more],
    foundations: [
      {
        id: "read-foundation-java-proxy",
        file: "java-proxy",
        kind: "foundation",
        subjectId: "java",
        track: "lesson",
      },
    ],
    sources: [
      ...catalog.sources,
      ...[old, account, plus, more].map((r) => ({
        id: r.sourceId,
        sectionIds: [r.id],
        available: true,
      })),
    ],
  };
  const primary = primaryLibrary(base, new Set(base.sources.map((r) => r.id)));
  const [first, legacy, trial, interview, supplement] = primary.sections;
  assert.equal(first.nextId, more.id);
  assert.equal(trial.nextId, null);
  assert(legacy.shelf === "archive" && supplement.shelf === "supplement");
  for (const row of [legacy, supplement, ...primary.foundations]) {
    for (const filter of [null, "bank", "lesson", "javaup"])
      assert(!inSearch(row, filter));
    assert(inSearch(row, row.shelf));
  }
  assert(inSearch(interview, "bank"));
  assert(inSearch(first, undefined));
  assert.equal(primaryLibrary(catalog, new Set()), catalog);
  const study = studyCatalog(primary);
  const route = pathOptions(study.lessons)[0];
  assert.deepEqual(
    route.stages.map((s) => s.title),
    ["A", "B"],
  );
  const plan = createPlan(study, { program: route.id, count: 2, days: 1 });
  assert.deepEqual(plan.ids, [section.id, more.id]);
  assert(!plan.tutorialsOnly);
  assert.equal(
    createPlan(study, { subjectIds: ["java"], count: 1, days: 1 }),
    null,
  );
  assert.equal(
    planStatus(study.lessons, { ...plan, ids: [old.id, ...plan.ids] }).missing,
    1,
  );
  assert.equal(
    readerSelection({
      id: section.id,
      catalog: primary,
      data: first,
      planIds: [section.id, primary.foundations[0].id, more.id],
    }).next.id,
    more.id,
  );
});
