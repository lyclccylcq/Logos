export const API_ORIGIN =
  typeof __LOGOS_API_ORIGIN__ === "string" ? __LOGOS_API_ORIGIN__ : "";
let authentication = "";

export function setAuthentication(username = "", password = "") {
  if (!username && !password) {
    authentication = "";
    return;
  }
  if (!username || username.includes(":") || /[\r\n]/.test(username + password))
    throw new Error("请输入有效的用户名和密码。");
  const bytes = new TextEncoder().encode(username + ":" + password);
  authentication = "Basic " + btoa(String.fromCharCode(...bytes));
}

async function request(path, body, options = {}) {
  const headers = new Headers(options.headers);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (API_ORIGIN && authentication)
    headers.set("Authorization", authentication);
  const response = await fetch(API_ORIGIN + "/api/" + path, {
    ...options,
    headers,
    credentials: API_ORIGIN ? "omit" : "same-origin",
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          body: JSON.stringify(body),
        }),
  });
  if (API_ORIGIN && response.status === 401) {
    setAuthentication();
    window.dispatchEvent(new Event("logos:authentication-required"));
    const error = new Error("用户名或密码不正确，请重新登录。");
    error.status = 401;
    throw error;
  }
  return response;
}

export async function api(path, body, options = {}) {
  const response = await request(path, body, options);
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

export async function readingImage(url, signal) {
  const response = await request(
    "library/image?url=" + encodeURIComponent(url),
    undefined,
    { signal },
  );
  if (!response.ok) throw new Error("原图暂不可用。");
  return response.blob();
}

export async function stream(path, body, onEvent, signal) {
  const response = await request(path, body, { signal });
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
