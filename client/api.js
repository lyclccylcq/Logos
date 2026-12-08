export async function api(path, body, options = {}) {
  const response = await fetch("/api/" + path, {
    ...options,
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  const value = await response
    .json()
    .catch(() => ({ message: "服务器返回了无法读取的内容。" }));
  if (!response.ok) {
    const error = new Error(value.message || "请求失败，请重试。");
    error.status = response.status;
    error.data = value;
    throw error;
  }
  return value;
}

export async function stream(path, body, onEvent, signal) {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    const value = await response.json().catch(() => ({}));
    throw new Error(value.message || "请求失败，请重试。");
  }
  if (!response.headers.get("Content-Type")?.includes("text/event-stream")) {
    const data = await response.json();
    onEvent("result", data);
    return;
  }
  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  let buffer = "";
  let finished = false;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let separator;
    while ((separator = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, separator);
      buffer = buffer.slice(separator + 2);
      const lines = block.split("\n");
      const event = lines
        .find((line) => line.startsWith("event:"))
        ?.slice(6)
        .trim();
      const data = lines
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("\n");
      if (!event || !data) continue;
      const parsed = JSON.parse(data);
      if (event === "error") throw new Error(parsed.message);
      if (event === "result") finished = true;
      onEvent(event, parsed);
    }
  }
  if (!finished) throw new Error("连接中断，已保留输入内容。请重试。");
}
