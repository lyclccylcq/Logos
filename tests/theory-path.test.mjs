import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  initializeReadingLibrary,
  readingStore,
} from "../server/reading-library.mjs";
import { foundationMetadata } from "../server/foundations.mjs";
import { studyLinks } from "../server/question-bridges.mjs";
import { mountClient } from "./helpers/client.mjs";

function bundled(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  initializeReadingLibrary(db, {
    bundlePath: "",
    linkedPath: "",
    handbookPath: "",
    androidImagesPath: "",
  });
  return readingStore(db);
}

test("all introductory courses teach an oral question without requiring lab files or private bundles", (t) => {
  const store = bundled(t);
  const catalog = store.catalog();
  const seen = new Set(),
    originals = new Set(),
    sources = new Set();
  let sourced = 0;
  for (const meta of catalog.foundations) {
    const lesson = store.section(meta.id);
    assert.ok(!meta.oral && !meta.interview);
    assert.ok(!("project" in lesson) && !("programs" in lesson));
    assert.doesNotMatch(
      JSON.stringify(lesson),
      /配套练习|练习包|按 README|下载 notes-|解压后|运行与下载|\.zip 文件/,
    );
    const [prompt, answer] = lesson.oral;
    assert.ok(prompt.length > 7 && answer.length > 12, meta.id);
    assert.ok(!seen.has(prompt), meta.id);
    seen.add(prompt);
    assert.ok(lesson.transfer[0] && lesson.transfer[1]);
    const entry = lesson.interview;
    if (entry) {
      const url = new URL(entry.url);
      assert.equal(url.origin, "https://www.nowcoder.com");
      assert.match(
        url.pathname,
        /^\/(discuss\/\d+|feed\/main\/detail\/[a-f0-9]+)$/,
      );
      assert.ok(
        entry.topic && entry.title && entry.question && entry.answer,
        meta.id,
      );
      assert.notEqual(entry.question, prompt);
      sources.add(url.href);
    }
    const links = lesson.relatedPractice || [];
    if (entry || links.length) sourced++;
    for (const { id, part, original } of links) {
      const doc = store.section(id);
      assert.equal(doc.track, "bank");
      const row = doc.bridge.parts[part - 1];
      assert.ok(
        original && row.worked && row.primary.some((p) => p.id === meta.id),
      );
      assert.equal(original, row.original);
      assert.equal(
        original,
        [...doc.markdown.matchAll(/^\d+\. (.+)$/gm)][part - 1][1].trim(),
      );
      originals.add(id + "/" + part);
    }
  }
  assert.equal(seen.size, 244);
  assert.equal(originals.size, 97);
  assert.equal(sourced, seen.size);
  assert.ok(sources.size >= 40);
  const proxy = store.section("read-foundation-java-proxy");
  for (const text of [proxy.oral[0], proxy.interview.question]) {
    assert.ok(store.search(text).some((x) => x.id === proxy.id));
  }
  assert.deepEqual(store.catalog().progress, []);
});

test("do not attribute a variant when the interview is missing or its number of questions changes", (t) => {
  const store = bundled(t);
  const catalog = store.catalog();
  const entry = store.section("read-foundation-llm-text").relatedPractice[0];
  const section = catalog.sections.find((x) => x.id === entry.id);
  const input = { foundations: foundationMetadata, sections: [section] };
  const hidden = studyLinks(input, new Set(), () => assert.fail("unavailable"));
  assert.equal(hidden.relatedPractice.size, 0);
  const drift = studyLinks(
    input,
    new Set([section.sourceId]),
    () => "1. missing rows",
  );
  const part = drift.forward.get(entry.id).parts[entry.part - 1];
  assert.ok(part.prompt);
  assert.equal(part.original, undefined);
});

test("the three stops keep sourced answers folded and identify original mock questions", async (t) => {
  const store = bundled(t);
  const { ui, find } = await mountClient(
    t,
    `
    import {PathNav,LessonPath} from "./client/reading/LessonPath.jsx";
    export function render(lesson){
      flushSync(()=>root.render(<WorkspaceContext.Provider value={{practiceDrafts:new Map()}}>
         <PathNav id={lesson.id} sourced={!!lesson.interview} />
         <LessonPath key={lesson.id} lesson={lesson} questions={[]} accounts={[]} toc={[]} />
      </WorkspaceContext.Provider>));
    }
  `,
  );
  const lesson = store.section("read-foundation-java-proxy");
  ui.render(lesson);
  assert.match(find("nav").textContent, /概念.*八股.*面试真题/);
  assert.equal(find(".oral-prompt").textContent, lesson.oral[0]);
  assert.ok(!find(".oral-answer").hasAttribute("open"));
  assert.ok(!find(".extra-followup").hasAttribute("open"));
  assert.equal(
    find(".interview-source a").getAttribute("href"),
    lesson.interview.url,
  );
  assert.ok(
    find('[aria-label="面试真题"]').textContent.includes(
      lesson.interview.question,
    ),
  );
  assert.equal(find("[download]"), null);
  ui.render({
    ...store.section("read-foundation-os-files"),
    interview: undefined,
  });
  assert.match(find("nav").textContent, /概念.*八股.*模拟追问/);
  assert.equal(find(".interview-source"), null);
  assert.equal(find(".extra-followup"), null);
  assert.ok(find(".lesson-transfer").textContent.includes("Logos 原创"));
});
