import assert from "node:assert/strict";
import { test } from "node:test";
import { readEvents } from "../shared/event-stream.mjs";
import { api, stream } from "../client/api.js";
import { AIError, streamCompletion } from "../server/ai/completion.mjs";

const encoder = new TextEncoder();

test("unreadable successful HTTP responses are never treated as saved records", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("<html>unavailable</html>"),
  );
  await assert.rejects(api("action", {}), /无法读取/);
});
const mockConfig = {
  baseUrl: "https://fixture.invalid",
  model: "fixture",
  apiKey: "fake",
};

function chunks(text) {
  return new ReadableStream({
    start(controller) {
      for (const byte of encoder.encode(text))
        controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  });
}

test("SSE parses split UTF-8, CRLF, multiline data and comments without accepting an incomplete frame", async () => {
  const body = chunks(
    ": heartbeat\r\n\r\nevent: delta\r\ndata: 第一行\r\ndata: 第二行\r\n\r\ndata: [DONE]\n\nevent: result\ndata: {}\n",
  );
  assert.deepEqual(await Array.fromAsync(readEvents(body)), [
    { event: "delta", data: "第一行\n第二行" },
    { event: "", data: "[DONE]" },
  ]);
  assert.equal(body.locked, false);
});

test("the browser closes a finished reader and reports interrupted or failed requests", async (t) => {
  let cancelled = false;
  const response = (body) =>
    new Response(body, { headers: { "Content-Type": "text/event-stream" } });
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    response(
      new ReadableStream({
        start(c) {
          c.enqueue(
            encoder.encode('event: result\r\ndata: {"ok":true}\r\n\r\n'),
          );
        },
        cancel() {
          cancelled = true;
        },
      }),
    ),
  );
  const events = [];
  const run = () => stream("tutor", {}, (...args) => events.push(args));
  await run();
  assert.equal(cancelled, true);
  assert.deepEqual(events, [["result", { ok: true }]]);
  fetch.mock.mockImplementation(async () =>
    response(chunks("event: result\ndata: {}")),
  );
  await assert.rejects(run(), /连接中断/);
  fetch.mock.mockImplementation(async () =>
    response(chunks('event: error\ndata: {"message":"未完成"}\n\n')),
  );
  await assert.rejects(run(), /未完成/);
  assert.equal(events.length, 1);
});

test("the model client rejects a malformed event instead of saving a partial answer", async (t) => {
  const valid = 'data: {"choices":[{"delta":{"content":"你好"}}]}\r\n\r\n';
  const done = "data: [DONE]\r\n\r\n";
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(chunks(valid + done)),
  );
  const run = () =>
    streamCompletion(mockConfig, [], () => {}, new AbortController().signal);
  assert.equal(await run(), "你好");
  for (const data of [valid, valid + "data: {invalid}\n\n" + done, done]) {
    fetch.mock.mockImplementation(async () => new Response(chunks(data)));
    await assert.rejects(run(), AIError);
  }
});
