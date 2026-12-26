// 在 Logos 根目录先执行 npm run build（同源），再以 Node.js 24+ 运行。
// 参数可传已安装 Playwright 的绝对目录。只使用临时 SQLite、隔离的浏览器及本机回环地址。
import { createRequire } from "node:module";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const requireFromProject = createRequire(resolve("package.json"));
const { chromium } = requireFromProject(process.argv[2] || "playwright");
const { startTestServer } = await import(
  pathToFileURL(resolve("tests/helpers/server.mjs"))
);
const html = await readFile("dist/index.html", "utf8");
assert.ok(
  html.includes("connect-src 'self';"),
  "请使用未设置 LOGOS_API_ORIGIN 的同源构建。",
);
const dir = await mkdtemp(join(tmpdir(), "logos-eval-ui-"));
let server, browser;
try {
  server = await startTestServer(dir);
  const base = server.base;
  const get = async (name) => (await fetch(base + "/api/" + name)).json();
  const catalog = await get("library");
  const lesson = catalog.foundations.find(
    (s) => s.nextId && catalog.foundations.some((t) => t.id === s.nextId),
  );
  const point = (await get("workspace")).points[0];
  browser = await chromium.launch({ headless: true });
  console.log("Chromium", browser.version());
  const context = await browser.newContext();
  context.setDefaultTimeout(7000);
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === base
      ? route.continue()
      : route.abort(),
  );
  const errors = [];
  const dialogs = [];
  context.on("page", (p) => {
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", async (d) => {
      dialogs.push(d.type());
      await d.dismiss();
    });
  });
  for (const width of [1280, 390]) {
    const p = await context.newPage();
    await p.setViewportSize({ width, height: 850 });
    let saved = 0;
    p.on("request", (r) => {
      if (r.method() === "POST" && r.url().endsWith("/library/note")) saved++;
    });
    const text = p.getByLabel("本节个人笔记");
    const reader = base + "/#/library/" + lesson.id + "?study=1";
    await p.route("**/api/config", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        json: { ...(await response.json()), multiUser: true },
      });
    });
    await p.goto(reader);
    await text.fill("尚未保存的测试输入" + width);
    await p.getByText("请先保存笔记再继续", { exact: true }).waitFor();
    const blocked = await p.locator(".reading-end button").first().isDisabled();
    const next = p.locator(".reading-pagination button").last();
    const widthDiff = await p.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    const noteLoaded = (id) =>
      p.waitForResponse(
        (r) =>
          r.request().method() === "GET" &&
          r.url() === base + "/api/library/note?id=" + encodeURIComponent(id),
      );
    const ready = async () =>
      p.waitForFunction(
        () =>
          document.querySelector('[aria-label="本节个人笔记"]')?.disabled ===
          false,
      );
    const canGo = !(await next.isDisabled());
    assert.ok(canGo && blocked && widthDiff <= 1);
    if (width === 1280) {
      for (const action of ["切换账号", "退出登录"]) {
        await p.locator(".account-trigger").click();
        await p.getByRole("button", { name: action, exact: true }).click();
        await p.getByRole("button", { name: "继续编辑", exact: true }).click();
        assert.equal(await text.inputValue(), "尚未保存的测试输入" + width);
      }
      const before = p.waitForEvent("dialog");
      const refresh = p.reload({ timeout: 3000 }).catch(() => {});
      assert.equal((await before).type(), "beforeunload");
      await refresh;
      assert.equal(await text.inputValue(), "尚未保存的测试输入" + width);
    }
    const choose = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await next.click();
    await choose("继续编辑");
    await p.waitForURL(reader);
    assert.equal(await text.inputValue(), "尚未保存的测试输入" + width);
    await p.route("**/api/library/note", (route) => route.abort(), {
      times: 1,
    });
    await next.click();
    await choose("保存并离开");
    await p.waitForURL(reader);
    assert.equal(await text.inputValue(), "尚未保存的测试输入" + width);
    await next.click();
    await Promise.all([noteLoaded(lesson.nextId), choose("保存并离开")]);
    await ready();
    await text.fill("下一节未保存");
    await p.goBack();
    await choose("继续编辑");
    await p.waitForURL("**/library/" + lesson.nextId);
    assert.equal(await text.inputValue(), "下一节未保存");
    await p.goBack();
    await Promise.all([noteLoaded(lesson.id), choose("放弃修改")]);
    await ready();
    assert.equal(await text.inputValue(), "尚未保存的测试输入" + width);
    assert.equal(saved, 2);
    console.log({ width, widthDiff, saved });
    await p.close();
  }
  const open = async (url, label) => {
    const page = await context.newPage();
    await page.goto(base + url);
    if (label === "个人笔记")
      await page
        .locator(".tabs button")
        .filter({ hasText: "个人笔记" })
        .click();
    await page.getByLabel(label, { exact: true }).waitFor();
    return page;
  };
  for (const isCard of [true, false]) {
    const label = isCard ? "个人笔记" : "本节个人笔记";
    const url = isCard
      ? "/#/library/" + point.id + "?view=cards"
      : "/#/library/" + lesson.id;
    const endpoint = isCard ? "/api/action" : "/api/library/note";
    const a = await open(url, label),
      b = await open(url, label);
    for (const [p, value] of [
      [a, "A 的编辑"],
      [b, "B 的编辑"],
    ])
      await p.getByLabel(label, { exact: true }).fill(value);
    const save = async (page) => {
      const res = page.waitForResponse(
        (r) =>
          r.url() === base + endpoint &&
          r.request().method() === "POST" &&
          (!isCard || r.request().postDataJSON().type === "note"),
      );
      await page.getByRole("button", { name: "保存笔记", exact: true }).click();
      return (await res).status();
    };
    const s1 = await save(a);
    await b.evaluate(() => window.dispatchEvent(new Event("focus")));
    const s2 = await save(b);
    const current = isCard
      ? (await get("workspace")).notes[point.id]
      : (await get("library/note?id=" + lesson.id)).content;
    assert.deepEqual([s1, s2], [200, 409]);
    assert.equal(current, "A 的编辑");
    assert.equal(
      await b.getByLabel(label, { exact: true }).inputValue(),
      "B 的编辑",
    );
    await b.getByText("采用服务器版本", { exact: true }).click();
    assert.equal(
      await b.getByLabel(label, { exact: true }).inputValue(),
      "A 的编辑",
    );
    console.log({ label, status: [s1, s2], lastStored: current });
    await a.close();
    await b.close();
  }
  assert.deepEqual(errors, []);
  console.log({ errors, dialogs });
} finally {
  await browser?.close();
  await server?.stop();
  await rm(dir, { recursive: true, force: true });
}
