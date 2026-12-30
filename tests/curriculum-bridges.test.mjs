import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { questionBridges } from "../content/reading-library/bridges/index.mjs";
import { reviewPractice } from "../content/reading-library/review-practice.mjs";
import {
  concepts,
  questions,
} from "../content/reading-library/handbooks/plan.mjs";
import { handbookGuide } from "../content/foundations/handbook-guides.mjs";
import { handbookTransfer } from "../content/foundations/handbook-transfer.mjs";
import { practicalBridges } from "../server/practical-interviews.mjs";
import { articlePractice } from "../content/foundations/article-practice/index.mjs";
import { readerSelection } from "../client/reading/selection.js";
import {
  foundationMetadata,
  foundationDocument,
} from "../server/foundations.mjs";
import {
  readingStore,
  initializeReadingLibrary,
  readingCatalog,
} from "../server/reading-library.mjs";
import { isQuestion } from "../shared/reading-tracks.mjs";
import {
  markdownHeadings,
  sectionMarkdown,
} from "../shared/reading-markdown.mjs";
import { studyCatalog } from "../shared/study.mjs";

const home = "data/library/";
const complete = [
  "repository-library.json",
  "linked-readings.json",
  "interview-handbooks.json",
].every((name) => existsSync(home + name));
function fixture(t, full = false) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(
    db,
    full
      ? { bundlePath: home + "repository-library.json" }
      : {
          bundlePath: "",
          linkedPath: "",
          handbookPath: "",
          androidImagesPath: "",
        },
  );
  return readingStore(db);
}

const headings = (doc) =>
  markdownHeadings(sectionMarkdown(doc), doc.source).map((h) => h.text);
const targets = new Map(
  foundationMetadata.map(({ id }) => [id, headings(foundationDocument(id))]),
);
function exact(id, heading) {
  assert.equal(
    targets.get(id)?.filter((h) => h === heading).length,
    1,
    id + " / " + heading,
  );
  assert.ok(!["延伸核对", "手册原文"].includes(heading));
}
function transfer(doc, anchors) {
  const t = doc.transfer;
  assert.equal(t?.length, 4, doc.id);
  assert.ok(
    t.slice(0, 3).every((s) => s.trim().length >= 6),
    doc.id,
  );
  assert.equal(new Set(t.slice(0, 3)).size, 3, doc.id);
  assert.equal(anchors.filter((h) => h === t[3]).length, 1, doc.id);
  assert.notEqual(doc.example?.[0], t[0], doc.id);
}

test("all active lessons have a distinct changed-condition task, answer, pitfall and exact place to revisit", () => {
  const prompts = new Set();
  for (const { id } of foundationMetadata) {
    const doc = foundationDocument(id);
    transfer(doc, targets.get(id));
    prompts.add(doc.transfer[0]);
  }
  for (const [name, rows] of Object.entries(concepts))
    for (const [startLine] of rows) {
      const ref = {
        kind: "handbook",
        sourceId: "hb-" + name,
        startLine,
        id: name + "-" + startLine,
      };
      const doc = {
        ...ref,
        markdown: "Original",
        guide: handbookGuide(ref),
        transfer: handbookTransfer(ref),
      };
      exact(doc.guide.foundationId, doc.guide.heading);
      transfer(doc, headings(doc));
      prompts.add(doc.transfer[0]);
      assert.equal(sectionMarkdown(doc, true), "Original");
    }
  assert.equal(prompts.size, foundationMetadata.length + 70);
  assert.equal(articlePractice.length, 276);
  assert.equal(new Set(articlePractice.map(([id]) => id)).size, 276);
  for (const [id, file, heading, ...items] of articlePractice) {
    const target = "read-foundation-" + file;
    exact(target, heading);
    if (id === "read-j-redis-core-1022") {
      assert.deepEqual(items, []);
      continue;
    }
    transfer({ id, transfer: [...items, heading] }, targets.get(target));
    prompts.add(items[0]);
  }
  assert.equal(prompts.size, foundationMetadata.length + 70 + 275);
});

test("all pinned questions and review prompts have distinct exercises with one or two unambiguous anchors", () => {
  const publicIds = readingCatalog.sections.filter(isQuestion).map((s) => s.id);
  const handbookCount = Object.values(questions)
    .flat()
    .reduce((n, [, , starts]) => n + starts.length, 0);
  const main = new Set(questionBridges.map(([id]) => id));
  assert.equal(main.size, 652);
  assert.equal(main.size, questionBridges.length);
  assert.equal(main.size, publicIds.length + handbookCount);
  for (const id of publicIds) assert.ok(main.has(id), id);
  assert.equal(
    [...main].filter((id) => id.startsWith("read-hb-")).length,
    handbookCount,
  );
  const prompts = new Set(),
    answers = new Set();
  function exercise([id, links, prompt, check, more = []]) {
    assert.ok(links.length === 1 || links.length === 2, id);
    assert.ok(prompt.trim().length >= 7 && check.trim().length > 10, id);
    assert.ok(!prompts.has(prompt) && !answers.has(check), id);
    prompts.add(prompt);
    answers.add(check);
    const ids = links.map(([file, h]) => {
      const course = "read-foundation-" + file;
      exact(course, h);
      return course;
    });
    assert.equal(
      new Set([...ids, ...more]).size,
      links.length + more.length,
      id,
    );
    assert.ok(!more.some((id) => main.has(id)), id);
  }
  for (const row of questionBridges) exercise(row);
  assert.equal(Object.keys(reviewPractice).length, 11);
  for (const [id, rows] of Object.entries(reviewPractice)) {
    assert.ok(main.has(id), id);
    assert.equal(new Set(rows.map(([label]) => label)).size, rows.length, id);
    for (const row of rows) exercise(row);
  }
  assert.equal(prompts.size, 652 + 97);
  for (const row of practicalBridges) exercise(row);
  assert.equal(prompts.size, 652 + 97 + 40);
});

function verifyLinks(store, c) {
  const { lessons, questions } = studyCatalog(c);
  const active = new Set(lessons.filter((l) => !l.pending).map((l) => l.id));
  const bank = new Set(questions.map((q) => q.id));
  const byId = new Map(
    [...active, ...bank].map((id) => [id, store.section(id)]),
  );
  for (const id of bank) {
    const b = byId.get(id).bridge;
    assert.ok(b?.primary.length, id);
    for (const target of [...b.primary.map((p) => p.id), ...b.extra]) {
      assert.ok(active.has(target), id + " -> " + target);
      assert.ok(
        byId.get(target).relatedQuestions.includes(id),
        target + " -> " + id,
      );
    }
    for (const [i, part] of (b.parts || []).entries()) {
      for (const p of part.primary) {
        assert.ok(
          byId
            .get(p.id)
            .relatedPractice.some(
              (r) => r.id === id && r.part === i + 1 && r.label === part.label,
            ),
          p.id,
        );
      }
    }
  }
  for (const id of active) {
    const doc = byId.get(id);
    for (const ref of doc.relatedQuestions || []) assert.ok(bank.has(ref), ref);
    for (const ref of doc.relatedPractice || [])
      assert.ok(bank.has(ref.id), ref.id);
    for (const ref of doc.relatedHandbooks || [])
      assert.ok(active.has(ref), ref);
    for (const ref of doc.relatedArticles || []) {
      const data = store.section(ref);
      assert.equal(data?.preparation?.id, id, ref);
      assert.ok(active.has(ref) || data.pending, ref);
    }
    if (doc.guide) {
      assert.ok(
        byId.get(doc.guide.foundationId).relatedHandbooks.includes(id),
        id,
      );
      transfer(doc, headings(doc));
    }
  }
  assert.deepEqual(store.catalog().progress, []);
  return { byId, bank, active };
}

test("public readers cannot discover unavailable exercises via a reverse link, counts, or question search", (t) => {
  const store = fixture(t);
  const c = store.catalog();
  const { bank } = verifyLinks(store, c);
  assert.ok(bank.size > 0 && bank.size < 652);
  const absent = questionBridges.find(([id]) => id.startsWith("read-hb-"));
  assert.equal(store.section(absent[0]), null);
  assert.equal(store.search(absent[2], null, "bank").length, 0);
  const missing = articlePractice.filter(([id]) => !store.section(id));
  assert.ok(missing.length);
  const [id, file, , prompt] = missing.find((row) => row[3]);
  const intro = store.section("read-foundation-" + file);
  assert.ok(!intro.relatedArticles?.includes(id));
  assert.equal(store.search(prompt, null, "lesson").length, 0);
  for (const row of [...c.sections, ...c.foundations]) {
    for (const key of [
      "bridge",
      "transfer",
      "checkpoint",
      "project",
      "programs",
      "relatedPractice",
      "relatedQuestions",
      "relatedHandbooks",
      "relatedArticles",
      "preparation",
    ])
      assert.equal(row[key], undefined, row.id);
  }
  const question = [...bank].find((id) => reviewPractice[id]);
  const ex = store.section(question).bridge.parts[0];
  assert.ok(
    store.search(ex.prompt, null, "bank").some((s) => s.id === question),
  );
  assert.ok(
    !store.search(ex.check, null, "lesson").some((s) => s.id === question),
  );
  const lesson = store.section("read-foundation-spring-service");
  assert.ok(
    store
      .search(lesson.transfer[2], "spring", "lesson")
      .some((s) => s.id === lesson.id),
  );
  assert.ok(!store.search(lesson.transfer[2], "spring", "bank").length);
});

test(
  "with authorized bundles every primary, optional reading, handbook and grouped exercise round-trips without a progress write",
  { skip: !complete },
  (t) => {
    const store = fixture(t, true);
    const c = store.catalog();
    const { bank, byId } = verifyLinks(store, c);
    assert.equal(bank.size, 652 + 40);
    for (const [id, links, prompt, check, more = []] of [
      ...questionBridges,
      ...practicalBridges,
    ]) {
      const doc = byId.get(id);
      assert.deepEqual(doc.bridge.extra, more, id);
      assert.equal(doc.bridge.primary.length, links.length, id);
      assert.equal(doc.bridge.prompt, prompt);
      assert.equal(doc.bridge.check, check);
      assert.equal(sectionMarkdown(doc, true), doc.markdown);
    }
    const handbooks = c.sections.filter((s) => s.kind === "handbook");
    assert.equal(handbooks.length, 70);
    const articles = c.sections.filter(
      (s) => !isQuestion(s) && s.kind !== "handbook",
    );
    assert.deepEqual(
      new Set(articles.map((s) => s.id)),
      new Set(articlePractice.map(([id]) => id)),
    );
    for (const [id, file, heading, ...task] of articlePractice) {
      const doc = store.section(id);
      const anchor = "read-foundation-" + file;
      assert.deepEqual(doc.preparation, { id: anchor, heading });
      assert.equal(doc.guide, undefined);
      assert.equal(sectionMarkdown(doc, true), doc.markdown);
      const backed = byId.get(anchor).relatedArticles;
      assert.equal(backed.filter((ref) => ref === id).length, 1, id);
      const selection = readerSelection({ catalog: c, id, data: doc });
      assert.deepEqual(
        selection.introductions.map(({ id, heading }) => ({ id, heading })),
        [doc.preparation],
      );
      if (doc.pending) {
        assert.equal(id, "read-j-redis-core-1022");
        assert.equal(doc.transfer, undefined);
        assert.equal(doc.introduction, undefined);
      } else {
        assert.deepEqual(doc.transfer, [...task, heading]);
      }
    }
    for (const s of ["read-j-annotation-0028", "read-a-decoding-0056"]) {
      const d = byId.get(s);
      assert.ok(
        store
          .search(d.transfer[0], d.subjectId, "lesson")
          .some((r) => r.id === s),
      );
      assert.equal(store.search(d.transfer[0], d.subjectId, "bank").length, 0);
    }
    const h = byId.get(handbooks[0].id);
    assert.ok(
      store
        .search(h.transfer[0], h.subjectId, "lesson")
        .some((s) => s.id === h.id),
    );
    assert.deepEqual(store.catalog().progress, []);
  },
);
