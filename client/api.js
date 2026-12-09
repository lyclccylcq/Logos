export const API_ORIGIN =
  typeof __LOGOS_API_ORIGIN__ === "string" ? __LOGOS_API_ORIGIN__ : "";
let authentication = "";
const sessionKey = "logos:access-session:v1:" + API_ORIGIN;
function loadSession() {
  if (!API_ORIGIN || typeof window === "undefined") return null;
  for (const name of ["localStorage", "sessionStorage"]) {
    try {
      const value = JSON.parse(window[name].getItem(sessionKey));
      if (
        /^[A-Za-z0-9_-]{43}$/.test(value?.token) &&
        Number.isSafeInteger(value.expiresAt) &&
        value.expiresAt > Date.now()
      )
        return value;
      window[name].removeItem(sessionKey);
    } catch {}
  }
  return null;
}
let accessSession = loadSession();
function forgetSession() {
  accessSession = null;
  if (typeof window === "undefined") return;
  for (const name of ["localStorage", "sessionStorage"]) {
    try {
      window[name].removeItem(sessionKey);
    } catch {}
  }
}
export const hasSavedSession = () => Boolean(accessSession);

export async function signIn(username, password) {
  setAuthentication(username, password);
  try {
    const session = await api("auth/session", {});
    if (
      !/^[A-Za-z0-9_-]{43}$/.test(session.token) ||
      !Number.isSafeInteger(session.expiresAt) ||
      session.expiresAt <= Date.now()
    )
      throw new Error("登录服务暂时不可用，请稍后重试。");
    authentication = "";
    accessSession = session;
    for (const name of ["localStorage", "sessionStorage"]) {
      try {
        window[name].setItem(sessionKey, JSON.stringify(session));
        break;
      } catch {}
    }
    return session;
  } catch (error) {
    setAuthentication();
    throw error;
  }
}
export async function restoreSession() {
  if (!accessSession) return null;
  if (accessSession.expiresAt <= Date.now()) {
    setAuthentication();
    return null;
  }
  return api("auth/session");
}
export async function signOut() {
  try {
    if (accessSession) await api("auth/logout", {});
  } finally {
    setAuthentication();
  }
}

export function setAuthentication(username = "", password = "") {
  forgetSession();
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
  if (API_ORIGIN && (authentication || accessSession))
    headers.set(
      "Authorization",
      authentication || "Bearer " + accessSession.token,
    );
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
    // A delayed response from a previous login must not erase a newer session.
    const current =
      authentication ||
      (accessSession ? "Bearer " + accessSession.token : null);
    if (headers.get("Authorization") === current) {
      setAuthentication();
      window.dispatchEvent(new Event("logos:authentication-required"));
    }
    const error = new Error(
      headers.get("Authorization")?.startsWith("Basic ")
        ? "用户名或密码不正确，请重新登录。"
        : "登录已过期，请重新登录。",
    );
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
