import { AIError } from "../ai/completion.mjs";
import { InputError, requireValue } from "../input.mjs";
import { DraftConflict, ReadingConflict } from "../storage/versioned-text.mjs";

export function json(response, status, body) {
  const content = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(content);
}

export function sendError(response, error) {
  if (response.destroyed) return;
  if (response.headersSent) return response.end();
  if (error instanceof DraftConflict)
    return json(response, 409, { message: error.message, draft: error.draft });
  if (error instanceof ReadingConflict)
    return json(response, 409, { message: error.message, note: error.note });
  if (error instanceof InputError)
    return json(response, error.status, { message: error.message });
  if (error instanceof AIError)
    return json(response, 502, { message: error.message });
  json(response, 500, { message: "服务器暂时无法完成操作，请重试。" });
}

export async function readBody(request) {
  const mime = request.headers["content-type"]
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  requireValue(mime === "application/json", "请求需要使用 JSON。", 415);
  const limit = 300_000;
  const chunks = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > limit) {
      request.resume();
      throw new InputError("请求内容过长。", 413);
    }
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
  } catch {
    throw new InputError("请求需要使用有效的 JSON。");
  }
  requireValue(
    body && typeof body === "object" && !Array.isArray(body),
    "请求需要使用 JSON 对象。",
  );
  return body;
}

export async function streamResponse(response, work) {
  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  const controller = new AbortController();
  response.once("close", () => {
    if (!response.writableEnded) controller.abort();
  });
  const emit = (event, data) => {
    if (!response.destroyed)
      response.write(
        "event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n",
      );
  };
  const heartbeat = setInterval(() => {
    if (!response.destroyed) response.write(": heartbeat\n\n");
  }, 15_000);
  try {
    await work(emit, controller.signal);
  } catch (error) {
    if (!controller.signal.aborted)
      emit("error", {
        message:
          error instanceof AIError || error instanceof InputError
            ? error.message
            : "操作未完成，已保留原有记录。请重试。",
      });
  } finally {
    clearInterval(heartbeat);
    response.end();
  }
}
