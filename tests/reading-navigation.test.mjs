import test from "node:test";
import assert from "node:assert/strict";
import { curriculumWithFoundations } from "../server/foundations.mjs";
import { combinedReadingCatalog } from "../server/reading-catalog.mjs";
import { studyDay } from "../shared/study.mjs";
import { mountClient } from "./helpers/client.mjs";

const catalog = curriculumWithFoundations(combinedReadingCatalog);
const lessons = [...catalog.foundations, ...catalog.sections];
const lesson = (id) => lessons.find((item) => item.id === id);
const iterator = lesson("read-foundation-java-iteration");
const storage = lesson(iterator.nextId);
const hash = lesson(storage.nextId);
const article = lesson("read-a-decoding-0003");
const question = catalog.sections.find(
  (s) => s.track === "bank" && s.nextId && s.sourceId === article.sourceId,
);

async function reader(t, { plan, read = [], save } = {}) {
  const writes = [];
  const progress = read.map((id) => ({
    id,
    completed: true,
    updatedAt: Date.now(),
  }));
  const controls = await mountClient(
    t,
    `
    import Library from "./client/reading/Library.jsx";
    const catalogCache = { current: null };
    export const confirmNoteLeave = { current: null };
    export function render(id, bank, study, studyPlan) {
      const query = new URLSearchParams(study ? "study=1" : "");
      const value = {state: {studyPlan}, notify() {}, catalogCache, confirmNoteLeave};
      flushSync(() => root.render(
        <WorkspaceContext.Provider value={value}>
          <Library pointId={id} query={query} bank={bank} />
        </WorkspaceContext.Provider>
      ));
    }`,
    async (url, options) => {
      if (url === "/api/library")
        return Response.json({
          ...catalog,
          sources: catalog.sources.map((s) => ({ ...s, available: true })),
          progress,
        });
      if (url.startsWith("/api/library/section/")) {
        const item = lesson(url.split("/").at(-1));
        return Response.json({
          ...item,
          source: catalog.sources.find((s) => s.id === item.sourceId) || {},
          markdown: "正文",
        });
      }
      if (url.startsWith("/api/library/note?"))
        return Response.json({ content: "", version: 0 });
      assert.equal(url, "/api/library/progress");
      const body = JSON.parse(options.body);
      writes.push(body);
      return save ? save(body) : Response.json(body);
    },
  );
  const { ui, window, find, until } = controls;
  window.scrollTo = () => {};
  async function open(item, study = false) {
    const bank = item.track === "bank";
    window.location = {
      hash:
        "#/" +
        (bank ? "bank/" : "library/") +
        item.id +
        (study ? "?study=1" : ""),
    };
    ui.render(item.id, bank, study, plan);
    await until(() => find(".reading-title h1")?.textContent === item.title);
    return window.location.hash;
  }
  async function click(selector = ".reading-end .primary") {
    const button = find(selector);
    assert.ok(button && !button.disabled, selector);
    ui.click(button);
    await until(() => !find(".reading-end button:disabled"));
    return window.location.hash;
  }
  return { ...controls, open, click, writes };
}

test("finishing a lesson crosses chapters and keeps articles and questions on their own tracks", async (t) => {
  const { open, click, writes } = await reader(t);
  assert.notEqual(iterator.chapter, storage.chapter);
  for (const item of [iterator, article, question]) {
    await open(item);
    const path = item.track === "bank" ? "/bank/" : "/library/";
    assert.equal(await click(), path + item.nextId);
    assert.deepEqual(writes.at(-1), {
      id: item.id,
      completed: true,
      study: false,
    });
  }
  assert.equal(writes.length, 3);
});

test("free reading from home advances without a plan, including after manual pagination", async (t) => {
  const { open, click, window, ui, find } = await reader(t);
  await open(iterator, true);
  assert.equal(await click(), "/library/" + storage.id + "?study=1");
  await open(storage, true);
  ui.click(find(".reading-pagination button:last-child"));
  assert.equal(window.location.hash, "/library/" + hash.id + "?study=1");
});

test("the server decides the next daily task, including the end of today's queue", async (t) => {
  const { open, click, writes, ui, find, window } = await reader(t, {
    plan: {
      start: studyDay(),
      days: 1,
      ids: [iterator.id, storage.id, hash.id],
    },
    save: (body) =>
      Response.json({
        ...body,
        nextId: body.id === iterator.id ? hash.id : null,
      }),
  });
  await open(iterator, true);
  ui.click(find(".reading-pagination button:last-child"));
  assert.equal(window.location.hash, "/library/" + storage.id + "?study=1");
  assert.equal(writes.length, 0);
  await open(iterator, true);
  assert.equal(await click(), "/library/" + hash.id + "?study=1");
  await open(hash, true);
  assert.equal(await click(), "/home");
  assert.ok(writes.every((body) => body.study && body.completed));
});

test("starting ahead of schedule follows the remaining plan across subjects", async (t) => {
  const { open, click, writes, find } = await reader(t, {
    plan: {
      start: studyDay(),
      days: 3,
      ids: [iterator.id, storage.id, article.id],
    },
    read: [iterator.id],
    save: (body) =>
      Response.json({ ...body, nextId: body.ahead ? article.id : null }),
  });
  await open(storage, true);
  assert.ok(find(".reading-planned-next").textContent.includes(article.title));
  assert.equal(await click(), "/library/" + article.id + "?study=1");
  assert.deepEqual(writes, [
    { id: storage.id, completed: true, study: true, ahead: true },
  ]);
});

test("revisiting a read page does not rewrite its progress, and undo and the last item stay put", async (t) => {
  const { open, click, writes } = await reader(t, { read: [iterator.id] });
  await open(iterator);
  assert.equal(await click(), "/library/" + storage.id);
  assert.equal(writes.length, 0);
  const current = await open(iterator);
  assert.equal(await click(".reading-end .secondary"), current);
  assert.deepEqual(writes.pop(), {
    id: iterator.id,
    completed: false,
    study: false,
  });
  for (const track of ["lesson", "bank"]) {
    const last = catalog.sections.find((s) => s.track === track && !s.nextId);
    const end = await open(last);
    assert.equal(await click(), end);
    assert.deepEqual(writes.at(-1), {
      id: last.id,
      completed: true,
      study: false,
    });
    assert.equal(await click(".reading-end .secondary"), end);
  }
});

test("failed or unconfirmed saves keep the current lesson open for retry", async (t) => {
  const results = [
    Response.json({ message: "保存失败" }, { status: 503 }),
    Response.json({ completed: false }),
    Response.json({ completed: true }),
  ];
  const { open, click, find } = await reader(t, {
    save: () => results.shift(),
  });
  const current = await open(iterator);
  assert.equal(await click(), current);
  assert.match(find(".reading-body").textContent, /保存失败/);
  assert.equal(await click(), current);
  assert.match(find(".reading-body").textContent, /阅读状态未更新/);
  assert.equal(await click(), "/library/" + storage.id);
});

test("a pending save cannot overrule manual navigation or a newly edited note", async (t) => {
  let pending;
  const { open, writes, ui, find, window, until } = await reader(t, {
    save: () => pending.promise,
  });
  for (const item of [iterator, storage]) {
    pending = Promise.withResolvers();
    await open(item);
    ui.click(find(".reading-end .primary"));
    assert.ok(find(".reading-end .primary").disabled);
    if (item === iterator)
      ui.click(find(".reading-pagination button:first-child"));
    else ui.confirmNoteLeave.current = {};
    const current = window.location.hash;
    pending.resolve(Response.json({ completed: true }));
    await until(() => find(".reading-end .secondary"));
    assert.equal(window.location.hash, current);
  }
  assert.equal(writes.length, 2);
});
