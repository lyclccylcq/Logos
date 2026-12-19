import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { mountClient } from "./helpers/client.mjs";

async function openDraft(t, fetch) {
  const view = await mountClient(
    t,
    `
    import { useServerDraft } from "./client/answers/useServerDraft.js";
    const context = { flushDraft: { current: null } };
    let draft;
    function Editor({id}) {
      draft = useServerDraft({kind: "practice", targetId: id});
      return null;
    }
    export const render = id => flushSync(() => root.render(
      <WorkspaceContext.Provider value={context}><Editor id={id} /></WorkspaceContext.Provider>
    ));
    export const read = () => draft;
    export const edit = value => flushSync(() => draft.setAnswer(value));
    export const beforeSwitch = () => context.flushDraft.current();
  `,
    fetch,
  );
  view.ui.render("q1");
  await view.until(() => view.ui.read().status === "saved");
  return view;
}

test("a delayed focus refresh cannot replace edits or restore a submitted draft", async (t) => {
  let reads = 0;
  const late = Promise.withResolvers();
  const { ui, window, until } = await openDraft(t, async (_, opts) => {
    if (opts.body)
      return Response.json({
        content: JSON.parse(opts.body).content,
        version: 2,
      });
    if (++reads === 1) return Response.json({ content: "old", version: 1 });
    return late.promise;
  });
  window.dispatchEvent(new window.Event("focus"));
  await until(() => reads === 2);
  ui.edit("write while loading");
  await ui.read().flush();
  await until(() => ui.read().status === "saved");
  assert.equal(ui.read().answer, "write while loading");
  ui.read().accept({ content: "", version: 3 });
  await until(() => ui.read().answer === "");
  late.resolve(Response.json({ content: "old", version: 1 }));
  await setImmediate();
  await setImmediate();
  assert.equal(ui.read().answer, "");
});

test("concurrent flushes serialize the final edit and undoing an edit reports saved", async (t) => {
  const pending = Promise.withResolvers();
  const writes = [];
  const { ui, until } = await openDraft(t, async (_, opts) => {
    if (!opts.body) return Response.json({ content: "", version: 0 });
    const { content, version } = JSON.parse(opts.body);
    writes.push([content, version]);
    if (!version) await pending.promise;
    return Response.json({ content, version: version + 1 });
  });
  ui.edit("one");
  const first = ui.read().flush();
  ui.edit("two");
  const leaving = ui.beforeSwitch();
  pending.resolve();
  await Promise.all([first, leaving]);
  await until(() => ui.read().status === "saved");
  assert.deepEqual(writes, [
    ["one", 0],
    ["two", 1],
  ]);
  ui.edit("temporary");
  ui.edit("two");
  await ui.read().flush();
  await setImmediate();
  assert.equal(ui.read().status, "saved");
  assert.equal(writes.length, 2);
});

test("a conflict blocks submission until the user selects the saved or local version", async (t) => {
  const writes = [];
  const { ui, until } = await openDraft(t, async (_, opts) => {
    if (!opts.body)
      return Response.json({ content: "starting point", version: 1 });
    const { content, version } = JSON.parse(opts.body);
    writes.push([content, version]);
    if (version === 1)
      return Response.json(
        { message: "conflict", draft: { content: "another tab", version: 2 } },
        { status: 409 },
      );
    return Response.json({ content, version: version + 1 });
  });
  ui.edit("my work");
  await assert.rejects(ui.read().flush(), /conflict/);
  await until(() => ui.read().status === "conflict");
  assert.equal(ui.read().conflict.content, "another tab");
  ui.edit("updated locally");
  await assert.rejects(ui.beforeSwitch());
  assert.equal(writes.length, 1);
  ui.read().resolve(false);
  await until(() => ui.read().status === "saved");
  assert.deepEqual(writes, [
    ["my work", 1],
    ["updated locally", 2],
  ]);
  assert.equal(ui.read().conflict, null);
});

test("lost answer responses reuse their request ID, edited and completed answers get a fresh ID", async (t) => {
  const requests = [];
  const { ui } = await mountClient(
    t,
    `
    import { useAnswerSubmission } from "./client/answers/useAnswerSubmission.js";
    const draft = { flush: async () => {} };
    const context = { setWorkspace() {} };
    let submission;
    function Editor() {
      submission = useAnswerSubmission("practice", draft);
      return null;
    }
    export const render = () => flushSync(() => root.render(
      <WorkspaceContext.Provider value={context}><Editor/></WorkspaceContext.Provider>
    ));
    export const send = answer => submission.send({answer}, {initial:"sending", onResult(){}});
  `,
    async (_, { body }) => {
      requests.push(JSON.parse(body));
      if (requests.length <= 2) throw new Error("offline");
      return Response.json({ state: { revision: requests.length } });
    },
  );
  ui.render();
  await Promise.all([ui.send("first"), ui.send("first")]);
  assert.equal(requests.length, 1);
  await ui.send("first");
  await ui.send("changed");
  await ui.send("changed");
  assert.equal(requests.length, 4);
  assert.equal(requests[0].requestId, requests[1].requestId);
  assert.notEqual(requests[1].requestId, requests[2].requestId);
  assert.notEqual(requests[2].requestId, requests[3].requestId);
});

test("an invalid draft acknowledgement stops after one request and preserves the current answer", async (t) => {
  let writes = 0;
  const { ui, until } = await openDraft(t, async (_, opts) => {
    if (!opts.body) return Response.json({ content: "", version: 0 });
    writes++;
    return Response.json({});
  });
  ui.edit("local answer");
  await assert.rejects(ui.read().flush(), /没有确认/);
  await until(() => ui.read().status === "error");
  assert.equal(ui.read().answer, "local answer");
  assert.equal(writes, 1);
});
