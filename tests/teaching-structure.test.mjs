import test from "node:test";
import assert from "node:assert/strict";
import { auditTeaching, inspectLesson } from "../scripts/check-teaching.mjs";
import {
  curriculumWithFoundations,
  foundationDocument,
} from "../server/foundations.mjs";
import { combinedReadingCatalog } from "../server/reading-catalog.mjs";
import { articleGuide } from "../content/foundations/article-guides.mjs";
import { cardGuide } from "../shared/card-guides.mjs";
import { initialWorkspace } from "../server/seed.mjs";
import { mountClient } from "./helpers/client.mjs";

test("all curated lessons, concepts, source topics, handbook sections and cards have a teaching path", () => {
  const { errors, summary } = auditTeaching();
  assert.deepEqual(errors, []);
  assert.deepEqual(summary, {
    lessons: 244,
    terms: 856,
    articleTopics: 104,
    article: 254,
    extra: 22,
    handbook: 70,
    bank: 692,
    practiceCards: 147,
    practiceQuestions: 160,
  });
});

test("headings alone cannot hide a missing explanation, missing operation or oversized example", () => {
  const original = foundationDocument("read-foundation-java-iteration");
  const broken = [
    original.markdown.replace("**遍历**", "例如，**遍历**"),
    original.markdown.replaceAll("hasNext()", "hasMore()"),
    original.markdown.replace(
      "while (it.hasNext())",
      "it.next();\n".repeat(20) + "while (it.hasNext())",
    ),
  ];
  for (const markdown of broken)
    assert.ok(inspectLesson({ ...original, markdown }).errors.length > 0);
  for (const [file, concepts, call] of [
    ["java-iteration", ["遍历", "迭代器", "记录读取进度"], "list.iterator()"],
    ["java-list-storage", ["节点", "单向链表", "双向链表"], "new LinkedList"],
    ["java-queue", ["队首", "队尾", "先进先出"], "new ArrayDeque"],
  ]) {
    const { markdown } = foundationDocument("read-foundation-" + file);
    for (const term of concepts)
      assert.ok(
        markdown.indexOf(term) >= 0 &&
          markdown.indexOf(term) < markdown.indexOf(call),
        term,
      );
  }
});

test("the reader keeps terminology accessible, exercises optional, and topic help separate from questions and archives", async (t) => {
  const catalog = {
    ...curriculumWithFoundations(combinedReadingCatalog),
    progress: [],
  };
  const lesson = foundationDocument("read-foundation-java-list-storage");
  const section = catalog.sections.find((s) => s.id === "read-a-decoding-0003");
  const question = catalog.sections.find(
    (s) => s.sourceId === section.sourceId && s.track === "bank",
  );
  const source = catalog.sources.find((s) => s.id === section.sourceId);
  const article = {
    ...section,
    markdown: "Original article",
    source,
    introduction: articleGuide(section),
  };
  const quiz = { ...question, source, markdown: "Question text" };
  const data = [
    lesson,
    article,
    quiz,
    { ...source, id: "source-" + source.id, sections: [article, quiz] },
  ];
  const { ui, window, until, find } = await mountClient(
    t,
    `
    import { Reader } from "./client/reading/Reader.jsx";
    export function render(id,catalog,preview) {
      flushSync(()=>root.render(
        <WorkspaceContext.Provider value={{notify(){}}}>
          <Reader key={id} id={id} catalog={catalog} preview={preview} />
        </WorkspaceContext.Provider>
      ));
    }
  `,
    async (url) => {
      const part = data.find(
        (d) =>
          url.endsWith("/" + d.id) ||
          (d.sections && url.endsWith("/source/" + source.id)),
      );
      return Response.json(part);
    },
  );
  window.scrollTo = () => {};
  async function open(item) {
    ui.render(item.id, catalog, !item.sections);
    return until(() => find(".reading-original-section"));
  }
  const body = await open(lesson);
  assert.ok(find(".lesson-terms").textContent.includes("单向链表"));
  assert.equal(
    find(".lesson-terms").querySelectorAll("dt").length,
    lesson.concepts.length,
  );
  assert.equal(
    body
      .querySelector(".lesson-apply > details.oral-answer")
      .hasAttribute("open"),
    false,
  );
  assert.equal(
    body.querySelector(".lesson-step details.oral-answer").hasAttribute("open"),
    false,
  );
  assert.ok(!find(".reading-source-meta").textContent.includes("例题"));
  assert.ok(
    body.textContent.indexOf("基本原理") < body.textContent.indexOf("八股问答"),
  );
  assert.ok(body.textContent.includes(lesson.example[0]));
  assert.equal(find(".lesson-path-nav").children.length, 3);
  assert.equal(find("[download]"), null);
  const single = (await open(article)).textContent;
  assert.ok(single.includes(article.introduction.definition));
  assert.ok(
    single.indexOf(article.introduction.usage) <
      single.indexOf("Original article"),
  );
  assert.ok(find(".reading-foundation-context .reading-concepts"));
  const bank = await open(quiz);
  assert.ok(!bank.textContent.includes("Logos 导读"));
  assert.ok(find(".reading-foundation-context"));
  assert.equal(find(".reading-concepts"), null);
  const full = await open(data.at(-1));
  assert.match(full.textContent, /Original article/);
  assert.doesNotMatch(full.textContent, /Logos 导读/);
  assert.match(find(".reading-source-meta").textContent, /查看完整原文/);
});

test("practice aids never replace edited, custom or shared explanations", () => {
  const original = initialWorkspace().points[0];
  assert.ok(cardGuide(original));
  for (const patch of [
    { updatedAt: 123 },
    { sharedBy: "student" },
    { id: "custom" },
    { id: "constructor" },
  ])
    assert.equal(cardGuide({ ...original, ...patch }), undefined);
});

test("the practice reader renders the definition and how to use it before optional code without changing saved content", async (t) => {
  const { ui, find } = await mountClient(
    t,
    `
    import PointDetail from "./client/cards/PointDetail.jsx";
    import {learningStats} from "./shared/learning.mjs";
    export function render(state,id){
      flushSync(()=>root.render(
        <WorkspaceContext.Provider value={{state,stats:learningStats(state),action:async()=>{},notify(){}}}>
          <PointDetail id={id}/>
        </WorkspaceContext.Provider>
      ));
    }
  `,
  );
  const state = initialWorkspace();
  const point = state.points.find((p) => p.id === "hashmap");
  const { definition, usage } = cardGuide(point);
  const original = structuredClone(point);
  ui.render(state, point.id);
  assert.equal(find(".detail-heading p").textContent, definition);
  assert.equal(find(".knowledge-article p").textContent, usage);
  assert.equal(find("details.card-example").hasAttribute("open"), false);
  assert.equal(find(".card-example code").textContent, point.code);
  assert.equal(find(".example-callout p").textContent, point.example);
  assert.deepEqual(point, original);
  point.updatedAt = 1;
  point.summary = "我的定义";
  point.explanation = "我的使用方法";
  ui.render(state, point.id);
  assert.equal(find(".detail-heading p").textContent, point.summary);
  assert.equal(find(".knowledge-article p").textContent, point.explanation);
  assert.ok(!find(".knowledge-article").textContent.includes(usage));
});
