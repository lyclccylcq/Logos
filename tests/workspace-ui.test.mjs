import { test } from "node:test";
import assert from "node:assert/strict";
import { mountClient } from "./helpers/client.mjs";

test("reading controls remember typography only and stay open until dismissed", async (t) => {
  const { ui, window, find, until } = await mountClient(
    t,
    `
    import {useTypography} from "./client/app/ReaderOptions.jsx";
    function Reader(){
      const {style,controls}=useTypography();
      return <div style={style} id="text">{controls}</div>
    }
    export const render=n=>flushSync(()=>root.render(<Reader key={n}/>));`,
  );
  const data = new Map([["logos:typography", '{"size":55,"face":"other"}']]);
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => data.get(key),
      setItem: (key, v) => data.set(key, v),
    },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  });
  ui.render(1);
  const size = () => find("#text").style.getPropertyValue("--reading-size");
  assert.equal(size(), "14px");
  ui.click(find(".menu-trigger"));
  assert.equal(find('[aria-label="减小字号"]').disabled, true);
  for (const size of [16, 18, 20]) {
    ui.click(find('[aria-label="增大字号"]'));
    assert.equal(find("output").textContent, size + " px");
  }
  ui.click(find(".font-row:last-child button:last-child"));
  assert.deepEqual(JSON.parse(data.get("logos:typography")), {
    size: 20,
    face: "song",
  });
  assert.equal(data.size, 1);
  assert.equal(size(), "20px");
  const escape = new window.Event("keydown", { bubbles: true });
  escape.key = "Escape";
  find("output").dispatchEvent(escape);
  await until(() => !find(".menu-sheet"));
  ui.render(2);
  assert.equal(size(), "20px");
  assert.equal(
    find("#text").style.getPropertyValue("--reading-font"),
    "var(--serif)",
  );
  ui.click(find(".menu-trigger"));
  ui.click(find('[aria-label="增大字号"]'));
  assert.equal(find('[aria-label="增大字号"]').disabled, true);
  document.body.dispatchEvent(
    new window.Event("pointerdown", { bubbles: true }),
  );
  await until(() => !find(".menu-sheet"));
});

test("home displays today's lesson, progress, recommendations and the interactive year together", async (t) => {
  const lessons = Array.from({ length: 6 }, (_, i) => ({
    id: "course" + i,
    title: "课文" + i,
    subjectId: "s",
    foundation: true,
    summary: "试读",
    minutes: i + 1,
  }));
  const { ui, find, window, until } = await mountClient(
    t,
    `
   import StudyHome from "./client/study/StudyHome.jsx";
   export const render=()=>flushSync(()=>root.render(
     <WorkspaceContext.Provider value={{stats:{due:[],weak:[]},state:{attempts:[]}}}>
       <StudyHome/>
     </WorkspaceContext.Provider>
   ));`,
    async (path) => {
      assert.equal(path, "/api/study");
      return Response.json({
        subjects: [{ id: "s", title: "基础课" }],
        lessons,
        questions: [],
        today: "2026-12-31",
        activity: {},
      });
    },
  );
  window.location = { hash: "#/home" };
  const old = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  t.after(() => {
    if (old) globalThis.ResizeObserver = old;
    else delete globalThis.ResizeObserver;
  });
  ui.render();
  await until(() => find(".study-today"));
  assert.ok(find(".study-today .study-landscape"));
  assert.equal(find(".study-today h2").textContent, "课文0");
  assert.equal(find(".study-summary progress").getAttribute("max"), "6");
  assert.equal(document.querySelectorAll(".study-kpis button").length, 3);
  assert.equal(find(".study-lesson strong").textContent, "课文0");
  assert.equal(document.querySelectorAll(".study-lesson").length, 4);
  assert.ok(find(".study-categories"));
  assert.equal(document.querySelectorAll(".study-grid button").length, 365);
  ui.click(find('.study-grid button[aria-current="date"]'));
  assert.equal(
    find('.study-grid button[aria-pressed="true"]')
      .getAttribute("aria-label")
      .startsWith("2026-12-31"),
    true,
  );
  assert.ok(find(".study-history"));
  ui.click(find('[aria-label="收起当天记录"]'));
  assert.equal(find(".study-history"), null);
  ui.click(find(".study-today .primary"));
  assert.equal(window.location.hash, "/library/course0?study=1");
});
