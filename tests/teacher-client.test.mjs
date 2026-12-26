import assert from "node:assert/strict";
import { test } from "node:test";
import { mountClient } from "./helpers/client.mjs";
import { panelRange } from "../client/teacher/usePanelSize.js";
import { stageSize } from "../shared/teacher.mjs";

test("teacher shows the first delta, finishes when collapsed and links summaries back to the saved question", async (t) => {
  const entry = {
    id: 7,
    createdAt: Date.now(),
    kind: "section",
    target: "read-example",
    title: "变量",
    question: "用白话解释一下",
    answer: "第一段和第二段",
  };
  const summary = {
    id: 2,
    createdAt: Date.now(),
    entries: [entry],
    content: {
      gaps: [{ questionId: entry.id, text: "局部变量需要先赋值再读取。" }],
    },
  };
  let feed;
  let reviewed = false;
  const requests = [];
  async function fetch(path, options) {
    const url = new URL(path, "http://localhost");
    requests.push({
      path: url.pathname,
      body: options.body && JSON.parse(options.body),
    });
    switch (url.pathname) {
      case "/api/teacher/thread":
        return Response.json([]);
      case "/api/teacher/ask":
        return new Response(
          new ReadableStream({
            start(controller) {
              feed = controller;
            },
          }),
          { headers: { "Content-Type": "text/event-stream" } },
        );
      case "/api/teacher/summary":
        reviewed = true;
        return Response.json({ id: summary.id });
      case "/api/teacher/notes":
        return Response.json({
          items:
            url.searchParams.get("view") === "summaries"
              ? [
                  summary,
                  {
                    ...summary,
                    id: 1,
                    content: {
                      gaps: [],
                      pitfalls: [],
                      checks: [
                        { questionId: entry.id, text: "旧问题还在吗？" },
                      ],
                    },
                  },
                ]
              : [entry],
          pending: 0,
          more: false,
        });
      default:
        throw new Error("Unexpected request " + path);
    }
  }
  const { ui, window, find, until } = await mountClient(
    t,
    `
        import Teacher from "./client/teacher/Teacher.jsx";
        import { useTeacherReview } from "./client/teacher/useTeacherReview.js";
        import TeacherNotes from "./client/teacher/TeacherNotes.jsx";
        const context = {
          config: {configured:true}, state: {preferences: {depth:"standard"}},
          stats: { index:{points:new Map()} }, notify() {}
        };
        const reading = {id:"read-example", sections:[{id:"read-example",title:"变量"}]};
        function App({notes, open}) {
          const review = useTeacherReview(context.notify);
          return <WorkspaceContext.Provider value={context}>
            {notes ? <TeacherNotes review={review}/> :
              <Teacher available open={open} reading={reading}
                route={{page:"library",id:reading.id}} review={review} />}
          </WorkspaceContext.Provider>;
        }
        export const render = props => flushSync(()=>root.render(<App {...props}/>));
  `,
    fetch,
  );
  window.matchMedia = () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  });
  const proto = Object.getPrototypeOf(document.createElement("dialog"));
  proto.show = function () {
    this.open = true;
  };
  proto.close = function () {
    this.open = false;
  };
  function emit(event, data) {
    feed.enqueue(
      new TextEncoder().encode(
        "event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n",
      ),
    );
  }
  ui.render({ open: true });
  (await until(() => find(".teacher-start button"))).click();
  await until(() => feed);
  assert.equal(requests.at(-1).body.target, entry.target);
  emit("delta", { text: "第一段" });
  await until(() => find(".teacher-stream")?.textContent === "第一段");
  ui.render({ open: false });
  emit("delta", { text: "和第二段" });
  emit("result", { entry, pending: stageSize });
  feed.close();
  await until(() => reviewed);
  assert.deepEqual(requests.at(-1).body, { auto: true });
  ui.render({ notes: true });
  const gap = await until(() => find(".teacher-summary"));
  assert.match(gap.textContent, /局部变量需要先赋值/);
  assert.doesNotMatch(gap.textContent, /自测题|易错|容易混淆|没有足够/);
  const old = find(".teacher-summary details");
  assert.equal(old.hasAttribute("open"), false);
  assert.match(old.textContent, /旧问题还在吗/);
  find(".teacher-summary p button").click();
  await until(() =>
    find(".teacher-answer")?.textContent.includes("第一段和第二段"),
  );
  assert.match(find(".teacher-answer").textContent, /第一段和第二段/);
  assert.equal(
    find(".teacher-answer a").getAttribute("href"),
    "#/library/read-example",
  );
  find(".tabs button:last-child").click();
  await until(() => find(".teacher-record:not(.linked)"));
  assert.equal(find(".teacher-summary"), null);
});

test("a slow lesson history cannot displace new answers or carry them to another chapter", async (t) => {
  const initial = Promise.withResolvers();
  let sequence = 10;
  const { ui, until } = await mountClient(
    t,
    `
    import { useConversation } from "./client/teacher/useConversation.js";
    const context = {state:{preferences:{depth:"standard"}}, config:{configured:true}};
    const review = { refresh() {} };
    let view;
    function Conversation({target}) {
      view = useConversation({kind:"section", target}, true, review);
      return null;
    }
    export const read = () => view;
    export const render = target => flushSync(() => root.render(
      <WorkspaceContext.Provider value={context}><Conversation target={target}/></WorkspaceContext.Provider>
    ));
  `,
    async (path, options) => {
      if (path.startsWith("/api/teacher/thread?"))
        return path.endsWith("target=first")
          ? initial.promise
          : Response.json([]);
      assert.equal(path, "/api/teacher/ask");
      return Response.json({
        entry: { id: ++sequence, question: JSON.parse(options.body).question },
        pending: 0,
      });
    },
  );
  ui.render("first");
  await ui.read().send("one");
  await until(() => ui.read().entries?.length === 1);
  await ui.read().send("two");
  await until(() => ui.read().entries?.length === 2);
  initial.resolve(
    Response.json([{ id: 9 }, { id: 10 }, { id: 11, question: "one" }]),
  );
  await until(() => ui.read().entries?.length === 4);
  assert.deepEqual(
    ui.read().entries.map((entry) => entry.id),
    [9, 10, 11, 12],
  );
  ui.render("second");
  await until(() => ui.read().entries);
  assert.deepEqual(ui.read().entries, []);
});

test("the teacher cannot take more than half of the space left after the sidebar", () => {
  for (const space of [400, 600, 633, 933, 1203, 1710, 2600]) {
    const { min, max, initial } = panelRange(space, false);
    assert.ok(min <= initial && initial <= max);
    assert.equal(max, Math.floor(space / 2));
    assert.ok(initial <= 420);
  }
  const sheet = panelRange(844, true);
  assert.ok(
    sheet.max < 844 && sheet.initial > sheet.min && sheet.initial < sheet.max,
  );
});

test("the divider uses the actual navigation width and remembers the split on reopen", async (t) => {
  const { ui, window, find, until } = await mountClient(
    t,
    `
    import {useRef} from "react";
    import {usePanelSize} from "./client/teacher/usePanelSize.js";
    let size;
    function App(){
      const ref=useRef(null);
      size=usePanelSize(ref,true);
      return <><aside id="main-nav"/><div ref={ref}/></>;
    }
    export const render=show=>flushSync(()=>root.render(show?<App/>:null));
    export const current=()=>size;
  `,
  );
  const prev = globalThis.localStorage;
  const saved = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => saved.get(k),
      setItem: (k, v) => saved.set(k, v),
      removeItem: (k) => saved.delete(k),
    },
  });
  t.after(() => {
    if (prev === undefined) delete globalThis.localStorage;
    else
      Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: prev,
      });
  });
  window.matchMedia = () => ({ matches: false });
  Object.defineProperty(document.documentElement, "clientWidth", {
    value: 1425,
  });
  const el = Object.getPrototypeOf(document.createElement("aside"));
  const before = el.getBoundingClientRect;
  let sidebarWidth = 222;
  el.getBoundingClientRect = () => ({ right: sidebarWidth });
  t.after(() => {
    el.getBoundingClientRect = before;
  });
  ui.render(true);
  const width = () => ui.current()?.handle["aria-valuenow"];
  assert.equal(width(), 397);
  const pointer = (x) => ({
    pointerId: 1,
    isPrimary: true,
    button: 0,
    clientX: x,
    currentTarget: { setPointerCapture() {} },
  });
  ui.current().handle.onPointerDown(pointer(800));
  ui.current().handle.onPointerMove(pointer(680));
  await until(() => width() === 517);
  ui.current().handle.onPointerUp(pointer(280));
  await until(() => width() === 601);
  ui.render(false);
  assert.equal(
    find("#root").style.getPropertyValue("--teacher-width") || "",
    "",
  );
  ui.render(true);
  assert.equal(width(), 601);
  sidebarWidth = 0;
  window.dispatchEvent(new window.Event("resize"));
  await until(() => width() === 712);
  sidebarWidth = 222;
  window.dispatchEvent(new window.Event("resize"));
  await until(() => width() === 601);
  ui.current().handle.onKeyDown({ key: "ArrowRight", preventDefault() {} });
  await until(() => width() === 591);
  ui.current().handle.onDoubleClick();
  await until(() => width() === 397);
  assert.equal(saved.size, 0);
});
