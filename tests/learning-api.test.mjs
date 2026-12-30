import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { asUser, requestUser } from "../server/request-user.mjs";
import { inFlight } from "../server/in-flight.mjs";
import { DIMENSIONS } from "../shared/learning.mjs";
import { readEvents } from "../shared/event-stream.mjs";
import { startTestServer } from "./helpers/server.mjs";
import { planPreview } from "../shared/plan-preview.mjs";

async function fixture(t, env) {
  const directory = await mkdtemp(join(tmpdir(), "logos-learning-api-"));
  const server = await startTestServer(directory, env);
  t.after(async () => {
    await server.stop();
    await rm(directory, { force: true, recursive: true });
  });
  return function api(path, body, options = {}) {
    return fetch(server.base + "/api/" + path, {
      ...(body === undefined
        ? {}
        : {
            method: "POST",
            headers: { "Content-Type": "application/json; charset=utf-8" },
            body: JSON.stringify(body),
          }),
      ...options,
    });
  };
}

async function result(response) {
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^text\/event-stream/);
  const events = await Array.fromAsync(readEvents(response.body));
  const last = events.at(-1);
  assert.equal(
    last?.event,
    "result",
    last?.event === "error" ? last.data : "no result",
  );
  return JSON.parse(last.data);
}

test("request validation and stale actions leave the saved workspace unchanged", async (t) => {
  const api = await fixture(t);
  const before = await (await api("workspace")).json();
  for (const [path, body, status] of [
    ["action", null, 400],
    ["action", [], 400],
    [
      "action",
      { type: "mastery", id: before.points[0].id, value: "constructor" },
      400,
    ],
    [
      "action",
      { type: "question-add", pointId: before.points[0].id, hints: false },
      400,
    ],
    ["action", { type: "study-plan", version: 99, value: null }, 409],
    ["interview/start", { mode: "toString", limit: 3 }, 400],
    ["config", { baseUrl: [], model: "test" }, 400],
    ["action", { value: "测".repeat(100_001) }, 413],
  ]) {
    const response = await api(path, body);
    assert.equal(response.status, status, path);
    assert.ok((await response.json()).message);
  }
  assert.equal(
    (await api("action", {}, { headers: { "Content-Type": "text/plain" } }))
      .status,
    415,
  );
  assert.equal(
    (await api("workspace", undefined, { method: "DELETE" })).status,
    405,
  );
  assert.equal((await api("library/source/missing/extra")).status, 404);
  assert.equal((await api("practice")).status, 405);
  assert.equal((await api("library/section/missing", {})).status, 405);
  assert.deepEqual(await (await api("workspace")).json(), before);
});

test("a path preview is rechecked against the current account before saving, including stale progress and individual waivers", async (t) => {
  const api = await fixture(t);
  const read = async () => (await api("study")).json();
  const save = (value, version = 0) =>
    api("action", { type: "study-plan", version, value });
  const initial = await read();
  assert.equal(initial.planningVersion, 2);
  const input = { program: "backend", count: 4, days: 1 };
  const previewIds = planPreview(initial.lessons, input)
    .pool.slice(0, 4)
    .map((l) => l.id);
  for (const changed of [undefined, [], previewIds.toReversed()]) {
    const res = await save({ ...input, previewIds: changed });
    assert.equal(res.status, 409);
    assert.match((await res.json()).message, /预览/);
  }
  assert.equal(
    (await api("library/progress", { id: previewIds[0], completed: true }))
      .status,
    200,
  );
  assert.equal((await save({ ...input, previewIds })).status, 409);
  const after = await read();
  assert.equal(after.version, initial.version);
  assert.deepEqual(after.plan, initial.plan);
  const request = {
    program: "custom",
    subjectIds: ["spring"],
    tutorialsOnly: true,
    order: "focus",
    days: 2,
    count: 4,
    knownIds: ["read-foundation-os-files"],
  };
  const fresh = planPreview(after.lessons, request)
    .pool.slice(0, 4)
    .map((l) => l.id);
  const response = await save({ ...request, previewIds: fresh });
  assert.equal(response.status, 200);
  const plan = (await response.json()).studyPlan;
  assert.deepEqual(plan.ids, fresh);
  assert.deepEqual(plan.knownIds, request.knownIds);
  assert.equal(plan.previewIds, undefined);
  assert.equal((await save(null)).status, 409);
  const saved = await read();
  assert.deepEqual(saved.plan, plan);
  assert.equal(
    saved.lessons.find((l) => l.id === request.knownIds[0]).completedOn,
    null,
  );
  assert.ok(saved.lessons.find((l) => l.id === previewIds[0]).completedOn);
});

test("finishing today's goal stops the daily queue while explicit early study continues", async (t) => {
  const api = await fixture(t);
  const plan = await api("action", {
    type: "study-plan",
    value: { subjectIds: ["java"], tutorialsOnly: true, count: 3, days: 3 },
  });
  assert.equal(plan.status, 200);
  const [today, early, last] = (await plan.json()).studyPlan.ids;
  async function finish(id, ahead = false) {
    const response = await api("library/progress", {
      id,
      completed: true,
      study: true,
      ahead,
    });
    assert.equal(response.status, 200);
    return (await response.json()).nextId;
  }
  assert.equal(await finish(today), null);
  assert.equal(await finish(early, true), last);
  assert.equal(await finish(last, true), null);
});

test("card notes compare the edited version, not the workspace revision", async (t) => {
  const api = await fixture(t);
  const {
    points: [{ id }],
  } = await (await api("workspace")).json();
  const save = (value, version) =>
    api("action", { type: "note", id, value, version });
  assert.equal((await save("第一页")).status, 200);
  await api("action", { type: "view", id });
  const retry = await (await save("第一页", 0)).json();
  assert.equal(retry.noteVersions[id], 1);
  for (const version of [undefined, 0]) {
    const collision = await save("第二页", version);
    assert.equal(collision.status, 409);
    assert.deepEqual((await collision.json()).note, {
      content: "第一页",
      version: 1,
    });
  }
  assert.equal((await save("第三页", 1)).status, 200);
  assert.equal((await save("第二页", 1)).status, 409);
  assert.equal((await save("第二页", 2)).status, 200);
  assert.equal((await save("", 3)).status, 200);
  assert.equal((await save("旧页面")).status, 409);
  const current = await (await api("workspace")).json();
  assert.equal(current.notes[id], "");
  assert.equal(current.noteVersions[id], 4);
});

test("a practice retry reuses the saved result without clearing another draft", async (t) => {
  const api = await fixture(t);
  const questionId = (await (await api("workspace")).json()).questions[0].id;
  const draft = { kind: "practice", targetId: questionId };
  const body = {
    questionId,
    answer: "draft",
    mark: "answered",
    kind: "review",
    requestId: "one",
  };
  assert.equal(
    (await api("draft", { ...draft, version: 0, content: body.answer })).status,
    200,
  );
  const submitted = await result(await api("practice", body));
  assert.equal(submitted.attempt.kind, "review");
  assert.equal(submitted.state.attempts.length, 1);
  assert.equal(submitted.draft.version, 2);
  assert.equal(submitted.draft.content, "");
  const conflict = await api("draft", {
    ...draft,
    version: 1,
    content: "stale",
  });
  assert.equal(conflict.status, 409);
  assert.deepEqual((await conflict.json()).draft, submitted.draft);
  await api("draft", { ...draft, version: 2, content: "a later edit" });
  const retried = await (await api("practice", body)).json();
  assert.equal(retried.draft.content, "a later edit");
  assert.equal(retried.state.revision, submitted.state.revision);
  assert.deepEqual(retried.attempt, submitted.attempt);
  assert.equal(
    (await api("practice", { ...body, answer: "other" })).status,
    409,
  );
});

test("interviews return assessments only after completion and keep the unfinished turn", async (t) => {
  const api = await fixture(t);
  const start = await (
    await api("interview/start", { mode: "comprehensive", limit: 3 })
  ).json();
  const session = start.sessions[0];
  const turn = session.turns[0];
  const draft = { kind: "interview", targetId: session.id, turnId: turn.id };
  const reply = {
    sessionId: session.id,
    turnId: turn.id,
    answer: "first",
    requestId: "reply",
  };
  await api("draft", { ...draft, version: 0, content: reply.answer });
  const { state } = await result(await api("interview/respond", reply));
  assert.equal(state.attempts.length, 0);
  assert.equal(state.sessions[0].turns.length, 3);
  for (const part of state.sessions[0].turns)
    for (const key of [
      "reference",
      "checkpoints",
      "followups",
      "score",
      "result",
    ])
      assert.equal(key in part, false, key);
  const exported = async () => (await (await api("export")).json()).workspace;
  assert.deepEqual(await exported(), state);
  assert.deepEqual((await (await api("history")).json()).items, []);
  assert.equal(
    (await (await api("workspace?mode=analytics")).json()).summary.groups.all
      .count,
    0,
  );
  const replay = await (await api("interview/respond", reply)).json();
  assert.deepEqual(replay.state, state);
  assert.equal(
    (
      await api("practice", {
        ...reply,
        questionId: turn.questionId,
        mark: "answered",
      })
    ).status,
    409,
  );
  assert.equal(
    (await api("draft", { ...draft, version: 1, content: "late" })).status,
    409,
  );
  const nextId = state.sessions[0].turns.at(-1).id;
  await api("draft", {
    ...draft,
    turnId: nextId,
    version: 0,
    content: "unfinished",
  });
  const ended = await (await api("interview/end", { id: session.id })).json();
  assert.equal(ended.sessions[0].endedDraft, "unfinished");
  assert.equal(ended.sessions[0].status, "completed");
  assert.equal(ended.attempts.length, 1);
  assert.equal(ended.attempts[0].answer, "first");
  assert.ok(ended.sessions[0].turns[1].result);
  assert.deepEqual(await exported(), ended);
  assert.deepEqual((await (await api("history")).json()).items, ended.attempts);
});

test(
  "aborting a running assessment leaves the draft and never records partial model output",
  { timeout: 30_000 },
  async (t) => {
    const provider = createServer((req, res) => {
      req.resume();
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write('data: {"choices":[{"delta":{"content":"partial"}}]}\n\n');
      res.on("close", () => provider.emit("cancelled"));
    });
    provider.listen(0, "127.0.0.1");
    await once(provider, "listening");
    t.after(() => {
      provider.closeAllConnections();
      provider.close();
    });
    const api = await fixture(t, {
      AI_BASE_URL: "http://127.0.0.1:" + provider.address().port,
      AI_API_KEY: "fixture",
    });
    const questionId = (await (await api("workspace")).json()).questions[0].id;
    const body = {
      questionId,
      requestId: "cancel",
      answer: "keep",
      mark: "answered",
    };
    const draft = { kind: "practice", targetId: questionId };
    await api("draft", { ...draft, content: body.answer, version: 0 });
    const controller = new AbortController();
    const response = await api("practice", body, { signal: controller.signal });
    const frames = readEvents(response.body);
    assert.equal((await frames.next()).value.event, "phase");
    assert.equal((await frames.next()).value.event, "delta");
    assert.equal((await api("practice", body)).status, 409);
    const cancelled = once(provider, "cancelled", {
      signal: AbortSignal.timeout(5000),
    });
    controller.abort();
    await frames.return();
    await cancelled;
    assert.equal((await (await api("workspace")).json()).attempts.length, 0);
    assert.equal(
      (await (await api("draft?" + new URLSearchParams(draft))).json()).content,
      "keep",
    );
  },
);

test("running tasks are scoped to both the signed-in user and the operation and release on error", async () => {
  const busy = inFlight();
  const held = Promise.withResolvers();
  const run = (id, kind, work) =>
    asUser({ id }, () => busy.run(kind, "same", "busy", work));
  const first = run("alice", "answer", async () => {
    await held.promise;
    assert.equal(requestUser().id, "alice");
    throw new Error("failed");
  });
  await assert.rejects(
    run("alice", "answer", () => {}),
    { status: 409 },
  );
  assert.equal(await run("bob", "answer", () => requestUser().id), "bob");
  assert.equal(await run("alice", "summary", () => "ok"), "ok");
  held.resolve();
  await assert.rejects(first, /failed/);
  assert.equal(await run("alice", "answer", () => "retry"), "retry");
  assert.equal(requestUser(), null);
});

test("malformed scores and interrupted follow-ups do not commit an interview turn", async (t) => {
  const replies = [];
  const provider = createServer((req, res) => {
    req.resume();
    const [content, cut] = replies.shift() || ["unplanned call", true];
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.write(
      "data: " + JSON.stringify({ choices: [{ delta: { content } }] }) + "\n\n",
    );
    res.end(cut ? "" : "data: [DONE]\n\n");
  });
  provider.listen(0, "127.0.0.1");
  await once(provider, "listening");
  t.after(() => {
    provider.closeAllConnections();
    provider.close();
  });
  const api = await fixture(t, {
    AI_BASE_URL: "http://127.0.0.1:" + provider.address().port,
    AI_API_KEY: "fixture",
  });
  const start = await (
    await api("interview/start", { mode: "comprehensive", limit: 3 })
  ).json();
  const {
    id,
    turns: [turn],
  } = start.sessions[0];
  const draft = { kind: "interview", targetId: id, turnId: turn.id };
  const body = {
    sessionId: id,
    turnId: turn.id,
    answer: "answer",
    requestId: "retry",
  };
  await api("draft", { ...draft, version: 0, content: body.answer });
  const score = (value) =>
    JSON.stringify({
      summary: "ok",
      scores: Object.fromEntries(
        Object.keys(DIMENSIONS).map((k) => [k, value]),
      ),
    });
  const question = JSON.stringify({
    text: "next",
    reference: "test",
    questionId: turn.questionId,
    followup: true,
  });
  const reply = () => api("interview/respond", body);
  for (const batch of [
    [["{"]],
    [[score(101)]],
    [[score(-1)]],
    [[score(80)], [question, true]],
  ]) {
    replies.push(...batch);
    const frames = await Array.fromAsync(readEvents((await reply()).body));
    assert.equal(frames.at(-1).event, "error");
    assert.deepEqual(await (await api("workspace")).json(), start);
    assert.equal(
      (await (await api("draft?" + new URLSearchParams(draft))).json()).content,
      "answer",
    );
  }
  replies.push([score(80)], [question]);
  const { state } = await result(await reply());
  assert.deepEqual((await (await reply()).json()).state, state);
  const ended = await (await api("interview/end", { id })).json();
  assert.equal(ended.attempts.length, 1);
  assert.equal(ended.attempts[0].score, 80);
  assert.equal(ended.sessions[0].turns.at(-1).text, "next");
  assert.equal(replies.length, 0);
});

test("small reads preserve search and revisions and support legacy clients", async (t) => {
  const api = await fixture(t);
  const get = async (path) => (await api(path)).json();
  const before = await get("workspace");
  const id = before.points[0].id;
  const change = await (await api("view", { id, type: "mastery" })).json();
  assert.ok(Buffer.byteLength(JSON.stringify(change)) < 2048);
  assert.equal(change.revision, before.revision + 1);
  const current = await get("workspace?since=" + before.revision);
  assert.deepEqual(current.views[0], change.view);
  assert.deepEqual(await get("workspace?since=" + current.revision), {
    unchanged: true,
    revision: current.revision,
  });
  const legacy = await (await api("action", { type: "view", id })).json();
  const summary = await get("workspace?mode=summary");
  assert.equal(summary.revision, legacy.revision);
  assert.deepEqual(
    summary.points.map((p) => p.title),
    legacy.points.map((p) => p.title),
  );
  assert.deepEqual(
    summary.questions.map((q) => q.text),
    legacy.questions.map((q) => q.text),
  );
  for (const field of ["sessions", "notes", "attempts", "views"])
    assert.equal(field in summary, false);
  assert.equal((await api("history?limit=101")).status, 400);
  assert.equal((await api("history?offset=1")).status, 400);
  assert.equal((await api("history?revision=" + current.revision)).status, 409);
});
