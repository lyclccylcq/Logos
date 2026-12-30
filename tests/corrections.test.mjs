import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import {
  readingMarkdown,
  markdownHeadings,
} from "../shared/reading-markdown.mjs";
import {
  readingStore,
  initializeReadingLibrary,
  readingCatalog,
} from "../server/reading-library.mjs";
import {
  revisions,
  withRevision,
} from "../content/reading-library/revisions.mjs";
import { candidates, planStatus, studyCatalog } from "../shared/study.mjs";
import { readerSelection } from "../client/reading/selection.js";
import katex from "katex";

const bundlePath = "data/library/repository-library.json";
function library(t, all = false) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(
    db,
    all
      ? { bundlePath }
      : { bundlePath: "", handbookPath: "", linkedBundlePath: "" },
  );
  return readingStore(db);
}

test("display formulas render all rows without swallowing later text or changing code", (t) => {
  const lib = library(t);
  for (const [id, qty] of [
    ["read-a-optimization-0074", 1],
    ["read-a-alignment-0085", 2],
  ]) {
    const doc = lib.section(id);
    const text = readingMarkdown(doc.markdown, doc.source);
    const blocks = [...text.matchAll(/^\$\$\n([\s\S]*?)\n\$\$$/gm)];
    assert.equal(blocks.length, qty);
    for (const [, math] of blocks)
      assert.ok(
        katex
          .renderToString(math, { displayMode: true, throwOnError: true })
          .includes("katex-display"),
      );
    assert.ok(
      markdownHeadings(doc.markdown, doc.source).some((h) =>
        /为什么需要 Warmup|GRPO vs PPO/.test(h.text),
      ),
    );
    assert.equal(readingMarkdown(text, doc.source), text);
    assert.equal(lib.section(id).markdown, doc.markdown);
  }
  const literal = [
    "```js",
    "$$x$$",
    "```",
    "",
    "    $$x$$",
    "",
    "`$$x$$`",
    "x $$x$$ y",
    "$$",
    "x",
    "$$",
  ].join("\n");
  assert.equal(readingMarkdown(literal), literal);
});

test("corrections keep the archived text and make verification exercises searchable", (t) => {
  const lib = library(t);
  const notes = Object.values(revisions);
  assert.equal(notes.length, 203);
  for (const note of notes) {
    assert.ok(note.kind && note.text && note.check && note.sources.length);
    assert.ok(
      note.sources.every((link) => new URL(link.url).protocol === "https:"),
    );
  }
  const id = "read-a-tokenizer-0003",
    src = readingCatalog.sections.find((s) => s.id === id);
  const row = lib.section(id);
  assert.match(row.notes[0].kind, /优先级/);
  assert.deepEqual(
    row.notes[0],
    lib.document(src.sourceId).sections.find((s) => s.id === id).notes[0],
  );
  assert.equal(src.notes?.length || 0, 0);
  assert.ok(lib.search("b+c", "llm", "bank").some((s) => s.id === id));
  const bpe = lib.section("read-a-coding-0127");
  assert.match(bpe.markdown, /for a, b in self\.merges/);
  assert.ok(bpe.notes.some((n) => n.code && n.text.includes("合并")));
  assert.doesNotMatch(JSON.stringify(bpe.notes), /原示例编码的最长前缀/);
  assert.match(bpe.notes[0].text, /词尾/);
  assert.ok(
    revisions["read-hb-interview-71c103d6f7baab"].matrix.some((r) =>
      r.join(" ").includes("贪心"),
    ),
  );
  assert.match(revisions["read-hb-interview-78235a6adefe0f"].text, /子进程/);
  assert.deepEqual(lib.catalog().progress, []);
  const old = {
    id: "read-hb-java-990acd2455acae",
    title: "visual host",
    notes: [{ kind: "旧注" }],
  };
  const revised = withRevision(old);
  assert.match(revised.title, /Virtual Host.*vhost/);
  assert.equal(revised.originalTitle, old.title);
  assert.equal(revised.notes[1], old.notes[0]);
  assert.equal(old.notes.length, 1);
});
test(
  "installed revisions, original search terms, placeholder and saved plans survive imports",
  {
    skip: ![bundlePath, "data/library/interview-handbooks.json"].every((p) =>
      existsSync(p),
    ),
  },
  (t) => {
    const lib = library(t, true);
    for (const [id, note] of Object.entries(revisions))
      assert.deepEqual(lib.section(id).notes[0], note, id);
    for (const term of ["vhost", "visual host", "Virtual Host"])
      assert.ok(
        lib
          .search(term, "kafka", "bank")
          .some((s) => s.id === "read-hb-java-990acd2455acae"),
      );
    const id = "read-j-redis-core-1022";
    const { lessons } = studyCatalog(lib.catalog());
    assert.ok(lessons.find((l) => l.id === id).pending);
    const { previousId, nextId } = lib.section(id);
    const select = (target, planIds) =>
      readerSelection({
        id: target,
        data: lib.section(target),
        catalog: lib.catalog(),
        planIds,
      });
    assert.equal(select(previousId).next.id, nextId);
    assert.equal(select(nextId).previous.id, previousId);
    assert.equal(select(previousId, [previousId, id, nextId]).next.id, id);
    assert.equal(select(id).next.id, nextId);
    assert.ok(!candidates(lessons, ["redis"]).some((l) => l.id === id));
    lib.saveNote(id, "我的补充", 0);
    assert.equal(lib.note(id).content, "我的补充");
    assert.equal(
      planStatus(
        lessons,
        { ids: [id], days: 1, start: "2026-01-02" },
        "2026-01-02",
      ).queue[0].id,
      id,
    );
  },
);
