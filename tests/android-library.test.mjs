import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { unified } from "unified";
import parse from "remark-parse";
import gfm from "remark-gfm";
import images from "../content/reading-library/android/images.json" with { type: "json" };
import snapshots from "../content/reading-library/android/snapshots.json" with { type: "json" };
import {
  androidReadingBundle,
  androidReadingCatalog as android,
} from "../server/android-library.mjs";
import {
  initializeReadingLibrary,
  readingCatalog,
  readingStore,
  validateReadingBundle,
} from "../server/reading-library.mjs";
import { communityLibrary } from "../server/community-library.mjs";
import { foundationDocument } from "../server/foundations.mjs";
import { initialWorkspace } from "../server/seed.mjs";
import { offlineTeaching } from "../server/tutor-materials.mjs";
import { relatedReading } from "../shared/reading-entry.mjs";
import {
  readingMarkdown,
  imageUrl,
  sectionMarkdown,
  markdownHeadings,
} from "../shared/reading-markdown.mjs";
import { createPlan, studyCatalog, subjectPath } from "../shared/study.mjs";

const bundle = androidReadingBundle();
const articles = new Map(bundle.documents.map((d) => [d.id, d]));
const parts = new Map(
  bundle.documents.flatMap((d) => d.sections.map((s) => [s.id, s.markdown])),
);
const forAndroid = (item) => item.subjectId === "android";
const hashBlob = (bytes) =>
  createHash("sha1")
    .update("blob " + Buffer.byteLength(bytes) + "\0")
    .update(bytes)
    .digest("hex");
function setup(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, { bundlePath: "" });
  return { db, store: readingStore(db) };
}

test("Android retains all technical lines, provenance and licenses separately from the Chinese interview articles", () => {
  validateReadingBundle(bundle, { sourceCatalog: android });
  assert.equal(bundle.documents.length, 20);
  assert.equal(Object.keys(snapshots).length, 8);
  const exclusions = [];
  for (const [key, snapshot] of Object.entries(snapshots)) {
    const id = "android-" + key;
    const source = android.sources.find((s) => s.id === id);
    const raw = readFileSync(
      "content/reading-library/sources/" + id + ".md",
      "utf8",
    );
    const license = readFileSync(
      "content/reading-library/android/licenses/" +
        snapshot.repository.split("/")[1] +
        ".txt",
    );
    assert.equal(hashBlob(license), snapshot.licenseBlob);
    assert.equal(hashBlob(raw), source.gitBlob);
    assert.match(source.commit, /^[a-f0-9]{40}$/);
    assert.ok(
      decodeURIComponent(source.url).endsWith(
        "/" + snapshot.commit + "/" + snapshot.path,
      ),
    );
    const lines = raw.match(/[^\n]*\n|[^\n]+$/g);
    const kept = source.retainedRanges.flatMap(({ start, end }) =>
      lines.slice(start - 1, end),
    );
    assert.equal(articles.get(id).markdown, kept.join(""));
    let nextLine = kept.length + 1;
    for (const { start, end, reason } of source.excludedRanges) {
      assert.equal(nextLine, start);
      assert.ok(reason);
      exclusions.push([id, start, end]);
      nextLine = end + 1;
    }
    assert.equal(nextLine, lines.length + 1, id);
  }
  assert.deepEqual(exclusions, [
    ["android-launch", 633, 635],
    ["android-recycler", 73, 75],
    ["android-debounce", 82, 84],
  ]);
  const originals = android.sections.filter((s) => s.kind !== "interview");
  assert.equal(originals.length, 66);
  for (const section of originals) {
    assert.ok(section.notes.length > 0);
    for (const note of section.notes) {
      assert.ok(note.text && !parts.get(section.id).includes(note.text));
      assert.ok(note.sources.length > 0);
      for (const ref of note.sources) {
        assert.ok(ref.title);
        assert.equal(new URL(ref.url).protocol, "https:");
      }
    }
  }
  const questions = android.sections.filter((s) => s.kind === "interview");
  assert.equal(questions.length, 74);
  assert.equal(new Set(questions.map((s) => s.title)).size, questions.length);
  for (const section of questions) {
    const text = parts.get(section.id);
    assert.ok(
      text.includes("## " + section.questionNumber + ". " + section.title),
    );
    assert.match(text, /^### .*追问/m);
    const article = { ...section, markdown: text };
    assert.equal(sectionMarkdown(article, true), text);
    const single = sectionMarkdown(article);
    assert.ok(!single.includes(section.originalHeading));
    assert.ok(markdownHeadings(single).some((h) => h.text.includes("追问")));
    assert.match(text, /核对依据.*\(https:\/\//);
    if (section.stage === 12) assert.match(text, /第二轮追问/);
  }
  for (const section of android.sections)
    assert.ok(
      Number.isInteger(section.codeBlocks),
      "split fence " + section.id,
    );
});

test("Android's 12 stages introduce each prerequisite once, with the same order in reading, navigation and plans", (t) => {
  const { store } = setup(t);
  const catalog = store.catalog();
  const subject = catalog.subjects.find((s) => s.id === "android");
  const path = subjectPath(subject, catalog.foundations, catalog.sections);
  const foundations = catalog.foundations.filter(forAndroid);
  assert.equal(foundations.length, 28);
  assert.equal(foundations.flatMap((f) => f.concepts).length, 110);
  assert.equal(subject.stages.length, 12);
  assert.equal(catalog.topics.filter(forAndroid).length, 35 + 3);
  const bank = subjectPath(
    subject,
    catalog.foundations,
    catalog.sections,
    true,
  );
  assert.equal(path.length, 41);
  assert.equal(bank.length, 127 + 3);
  assert.equal(new Set([...path, ...bank].map((s) => s.id)).size, 171);
  for (const [index, item] of bank.entries()) {
    const answer = store.section(item.id);
    assert.ok(answer.markdown.length, item.id);
    assert.equal(answer.track, "bank");
    assert.equal(answer.previousId, bank[index - 1]?.id ?? null);
    assert.equal(answer.nextId, bank[index + 1]?.id ?? null);
  }
  const seen = new Set();
  for (const [index, item] of path.entries()) {
    const lesson = store.section(item.id);
    assert.ok(lesson.markdown.length, item.id);
    assert.equal(lesson.previousId, path[index - 1]?.id ?? null);
    assert.equal(lesson.nextId, path[index + 1]?.id ?? null);
    for (const id of lesson.prerequisites || []) {
      if (id.startsWith("read-foundation-android-"))
        assert.ok(seen.has(id), id);
    }
    seen.add(item.id);
  }
  for (const stage of subject.stages) {
    const lessons = path.filter((s) => s.stage === stage.id);
    assert.equal(lessons[0].kind, "foundation");
    assert.ok(lessons.every((s) => s.track === "lesson"));
    assert.ok(bank.some((s) => s.stage === stage.id && s.kind === "interview"));
  }
  assert.deepEqual(
    path.slice(0, 5).map((s) => s.id),
    ["start", "kotlin", "project", "app", "build"].map(
      (name) => "read-foundation-android-" + name,
    ),
  );
  assert.equal(
    path.at(foundations.length - 1).id,
    "read-foundation-android-interview",
  );
  assert.ok(
    path.slice(foundations.length).every((s) => s.kind !== "foundation"),
  );
  assert.equal(bank[126].id, "read-android-cases-6");
  assert.deepEqual(
    bank.slice(127).map((s) => s.id),
    ["start", "project", "modules"].map((s) => "read-practical-android-" + s),
  );
  const study = studyCatalog(catalog);
  const plan = createPlan(study, {
    subjectIds: ["android"],
    count: path.length,
    days: 28,
  });
  assert.deepEqual(
    plan.ids,
    path.map((s) => s.id),
  );
  assert.equal(
    catalog.series.find((s) => s.id === "android-interviews").sourceIds.length,
    12,
  );
});

test("Android supports full-body and correction searches and repeat imports without overwriting old or new learning records", (t) => {
  const { db, store } = setup(t);
  assert.equal(
    db
      .prepare(
        "SELECT count(*) AS n FROM reading_sections WHERE document_id LIKE 'android-%'",
      )
      .get().n,
    140,
  );
  for (const doc of bundle.documents) {
    const full = store.document(doc.id);
    assert.equal(full.sections.map((s) => s.markdown).join(""), doc.markdown);
    assert.deepEqual(
      full.sections.map((s) => s.id),
      doc.sections.map((s) => s.id),
    );
  }
  for (const [term, id] of [
    ["edit-42", "read-foundation-android-data"],
    ["NiaPreferencesDataSource", "read-android-architecture-166"],
    ["singleInstancePerTask", "read-android-classic-10"],
    ["Ticket", "read-android-cases-1"],
  ]) {
    assert.ok(
      store.search(term, "android").some((s) => s.id === id),
      term,
    );
    assert.ok(!store.search(term, "java").some((s) => s.id === id));
  }
  assert.deepEqual(store.catalog().progress, []);
  const ids = [
    "read-foundation-jvm-memory",
    "read-foundation-android-app",
    "read-android-cases-1",
  ];
  for (const id of ids) {
    store.saveNote(id, "test " + id, 0);
    store.complete(id, true);
  }
  const total = () => db.prepare("SELECT total_changes() AS n").get().n;
  const before = total();
  initializeReadingLibrary(db, { bundlePath: "" });
  assert.equal(total(), before);
  const restarted = readingStore(db);
  for (const id of ids) {
    assert.equal(restarted.note(id).content, "test " + id);
    assert.ok(
      restarted.catalog().progress.some((p) => p.id === id && p.completed),
    );
  }
  assert.equal(
    restarted.export().documents.filter((doc) => doc.id.startsWith("android-"))
      .length,
    20,
  );
  const { lessons, questions } = studyCatalog(restarted.catalog());
  const done = (rows) =>
    rows.filter((l) => forAndroid(l) && l.completedOn).map((l) => l.id);
  assert.deepEqual(done(lessons), [ids[1]]);
  assert.deepEqual(done(questions), [ids[2]]);
});

test("the four old Android cards route by stable ID to three distinct teaching depths, even after a personal title edit", (t) => {
  const { store } = setup(t);
  const catalog = store.catalog();
  const points = initialWorkspace().points.filter((p) =>
    p.topicId.startsWith("android-"),
  );
  assert.equal(points.length, 4);
  for (const card of points) {
    const point = { ...card, title: "本地标题" };
    const links = relatedReading(point, catalog, "android");
    const all = Object.values(links).flat();
    assert.equal(new Set(all.map((s) => s.id)).size, all.length);
    for (const [depth, list] of [
      ["simple", links.foundations],
      ["standard", links.primary],
      ["deep", links.implementation],
    ]) {
      assert.ok(list.length > 0 && list.every(forAndroid));
      const lesson = offlineTeaching({
        point,
        depth,
        domainId: "android",
        catalog,
        readSection: store.section,
      });
      assert.ok(
        lesson.includes(
          parts.get(list[0].id) ?? store.section(list[0].id).markdown,
        ),
      );
    }
  }
});

test("community Android articles keep their IDs and personal records and share a single category with the new curriculum", (t) => {
  const { db, store } = setup(t);
  const community = communityLibrary(db, readingCatalog);
  const id = "read-community-android-test";
  const source = {
    id: "community-android-test",
    title: "test",
    url: "https://example.test/notes",
    subjectId: "android",
    sectionIds: [id],
    manual: true,
  };
  community.publish(
    source,
    [
      {
        id,
        subjectId: source.subjectId,
        sourceId: source.id,
        topicId: "community-topic-test",
        title: "test",
        stage: 4,
        markdown: "test submitted article",
      },
    ],
    "test-user",
  );
  store.saveNote(id, "personal note", 0);
  store.complete(id, true);
  initializeReadingLibrary(db, { bundlePath: "" });
  const restarted = readingStore(db);
  const preview = restarted.catalog({ preview: true });
  for (const list of [preview.subjects, preview.categories])
    assert.equal(list.filter((s) => s.id === "android").length, 1);
  assert.deepEqual(preview.progress, []);
  assert.equal(restarted.section(id).markdown, "test submitted article");
  assert.equal(restarted.section(id).stage, 4);
  assert.equal(restarted.note(id).content, "personal note");
  assert.ok(
    restarted.catalog().progress.some((p) => p.id === id && p.completed),
  );
});

test("the reader resolves all 21 pinned figures, three HTML tables and both Mermaid listings without enabling raw HTML", () => {
  const parser = unified().use(parse).use(gfm);
  const urls = [],
    tables = [],
    diagrams = [];
  for (const { id, sections } of bundle.documents) {
    const source = android.sources.find((s) => s.id === id);
    const visit = (node) => {
      if (node.type === "image") urls.push(imageUrl(node.url, source));
      if (node.type === "table" && source.repository === "android/nowinandroid")
        tables.push(node.children.length);
      if (node.type === "code" && node.lang === "mermaid")
        diagrams.push(node.value);
      if (node.type === "html") assert.equal(node.value, "<!-- more -->");
      node.children?.forEach(visit);
    };
    for (const { markdown } of sections)
      visit(parser.parse(readingMarkdown(markdown, source)));
  }
  assert.equal(urls.length, 21);
  assert.deepEqual(urls.sort(), images.map((image) => image.url).sort());
  assert.deepEqual(tables, [13, 4, 13]);
  assert.equal(diagrams.length, 2);
  const journey = { repository: "android/nowinandroid" };
  const literal = "```html\n<table><tr><td>literal</td></tr></table>\n```";
  assert.equal(readingMarkdown(literal, journey), literal);
  const http = images
    .find((i) => i.mime === "image/gif")
    .url.replace("https:", "http:");
  assert.equal(imageUrl(http, journey), "");
  assert.equal(
    imageUrl(http + "?x", { repository: "Blankj/AndroidOfferKiller" }),
    "",
  );
  for (const malformed of [
    null,
    {},
    [],
    images.slice(1),
    images,
    Array(21).fill(null),
  ])
    assert.throws(() => androidReadingBundle(malformed), /Android image/);
});

test("SQLite examples preserve the offline action, migration data and newer revisions", () => {
  const cases = [
    [
      foundationDocument("read-foundation-android-data").markdown,
      [[7, 1, "edit-42", 4]],
    ],
    [
      parts.get("read-android-data-5"),
      [
        [7, "Alpha", 0],
        [9, "Beta", 0],
      ],
    ],
    [parts.get("read-android-data-6"), [[9, "new"]]],
  ];
  for (const [text, expected] of cases) {
    const db = new DatabaseSync(":memory:");
    try {
      const sql = text.match(/```sql\n([\s\S]+?)\n```/)[1];
      const split = sql.lastIndexOf("SELECT ");
      db.exec(sql.slice(0, split));
      assert.deepEqual(
        db.prepare(sql.slice(split)).all().map(Object.values),
        expected,
      );
    } finally {
      db.close();
    }
  }
});

test("self-contained Kotlin/JVM examples compile and print their documented results when kotlinc is available", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "logos-android-kotlin-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const examples = [
    [
      foundationDocument("read-foundation-android-start").markdown,
      ["note 7", "note 9"],
    ],
    [
      foundationDocument("read-foundation-android-kotlin").markdown,
      ["0", "[ADA]"],
    ],
    [
      foundationDocument("read-foundation-android-kotlin").markdown.split(
        "## 复制对象和列表",
      )[1],
      ["[A, B]", "[A]"],
    ],
    [
      foundationDocument("read-foundation-android-architecture").markdown,
      ["[false, false]", "[true, false]"],
    ],
    [parts.get("read-android-runtime-5"), ["true", "true", "false"]],
    [parts.get("read-android-cases-1"), ["false", "true", "false"]],
    [
      parts.get("read-android-delivery-5"),
      ["[true, true, true]", "[true, false, false]", "[false, false, true]"],
      `open class Note
       class RichNote : Note()
       fun main() {
           val type = Note::class.java
           println(inspect(type, Note()))
           val location = type.protectionDomain.codeSource.location
           java.net.URLClassLoader(arrayOf(location), null).use { loader ->
               val other = loader.loadClass(type.name).getDeclaredConstructor().newInstance()
               println(inspect(type, other))
           }
           println(inspect(type, RichNote()))
       }`,
    ],
    [
      parts.get("read-android-runtime-4"),
      ["未登录", "尚未命名", "Ada"],
      'fun main() { listOf(null, "   ", " Ada ").forEach { println(label(it)) } }',
    ],
    [
      parts.get("read-android-performance-2"),
      ["true", "false", "[new]"],
      'fun main() { val c = Cache(); val base = c.read().revision; println(c.publish(base, listOf("new"))); println(c.publish(base, listOf("old"))); println(c.read().rows) }',
    ],
  ];
  const files = examples.map(([text, , harness = ""], index) => {
    const kotlin = text.match(/```kotlin\n([\s\S]+?)\n```/)[1];
    const file = join(dir, "Example" + index + ".kt");
    writeFileSync(
      file,
      "package demo" + index + "\n" + kotlin + "\n" + harness + "\n",
    );
    return file;
  });
  const jar = join(dir, "examples.jar");
  const compile = spawnSync(
    "kotlinc",
    [...files, "-include-runtime", "-d", jar],
    { encoding: "utf8", timeout: 90000 },
  );
  if (compile.error?.code === "ENOENT") return t.skip("kotlinc unavailable");
  assert.equal(compile.status, 0, compile.error?.message || compile.stderr);
  for (const [index, [, expected]] of examples.entries()) {
    const run = spawnSync(
      "java",
      ["-cp", jar, "demo" + index + ".Example" + index + "Kt"],
      { encoding: "utf8" },
    );
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(run.stdout.trim().split(/\r?\n/), expected);
  }
});
