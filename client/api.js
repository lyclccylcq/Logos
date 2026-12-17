export const API_ORIGIN =
  typeof __LOGOS_API_ORIGIN__ === "string" ? __LOGOS_API_ORIGIN__ : "";
let authentication = "";
export const sessionKey = "logos:access-session:v1:" + API_ORIGIN;
function loadSession() {
  if (typeof window === "undefined") return null;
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
let switchingToken;
function forgetSession() {
  const token = accessSession?.token;
  accessSession = null;
  if (typeof window === "undefined") return;
  for (const name of ["localStorage", "sessionStorage"]) {
    try {
      // A different tab can replace the shared token before its storage
      // event arrives here. Do not delete that login on a late 401.
      if (
        token &&
        JSON.parse(window[name].getItem(sessionKey))?.token !== token
      )
        continue;
      window[name].removeItem(sessionKey);
    } catch {}
  }
}
export const hasSavedSession = () => Boolean(accessSession);

let accountMode = false;
export const activeAccountId = () =>
  accessSession?.user?.id || (accountMode ? null : "legacy");
export const syncSavedSession = () => {
  const previous = accessSession?.token;
  authentication = "";
  accessSession = loadSession();
  return accessSession?.token !== previous;
};
export const canMigrateLegacyDraft = () =>
  !accountMode || activeAccountId() === "owner";
export async function authOptions() {
  const response = await fetch(API_ORIGIN + "/api/auth/options", {
    credentials: API_ORIGIN ? "omit" : "same-origin",
  });
  if ([401, 404, 405].includes(response.status)) {
    accountMode = false;
    return { multiUser: false };
  }
  if (!response.ok) throw new Error("暂时无法连接登录服务。");
  const value = await response.json();
  accountMode = value.multiUser === true;
  return value;
}
function rememberSession(session, replacingToken) {
  if (accessSession?.token !== replacingToken)
    throw new Error("登录状态已变化，请重新确认当前账号。");
  if (
    !/^[A-Za-z0-9_-]{43}$/.test(session.token) ||
    !Number.isSafeInteger(session.expiresAt) ||
    session.expiresAt <= Date.now()
  )
    throw new Error("登录服务暂时不可用。");
  authentication = "";
  accessSession = session;
  try {
    window.localStorage.setItem(sessionKey, JSON.stringify(session));
  } catch {
    try {
      window.sessionStorage.setItem(sessionKey, JSON.stringify(session));
    } catch {}
    return session;
  }
  try {
    if (window.sessionStorage !== window.localStorage)
      window.sessionStorage.removeItem(sessionKey);
  } catch {}
  return session;
}
export async function signIn(username, password) {
  try {
    if (accountMode) {
      setAuthentication();
      try {
        return rememberSession(await api("auth/login", { username, password }));
      } catch (error) {
        if (accessSession || !error.data?.bootstrapRequired) throw error;
      }
      setAuthentication(username, password);
      return rememberSession(
        await api("auth/bootstrap", { username, password }),
      );
    }
    setAuthentication(username, password);
    return rememberSession(await api("auth/session", {}));
  } catch (error) {
    authentication = "";
    throw error;
  }
}
export async function registerAccount(username, password, inviteCode) {
  setAuthentication();
  return rememberSession(
    await api("auth/register", { username, password, inviteCode }),
  );
}
export async function restoreSession() {
  if (!accessSession) return null;
  if (accessSession.expiresAt <= Date.now()) {
    setAuthentication();
    return null;
  }
  const token = accessSession.token;
  const value = await api("auth/session");
  if (accessSession?.token !== token) return null;
  if (value.user?.passwordInitialized === false) {
    setAuthentication();
    return null;
  }
  if (value.user) accessSession.user = value.user;
  return value;
}

export async function switchAccount(username, password) {
  const token = accessSession?.token;
  if (!accountMode || !token) throw new Error("请先登录。");
  if (switchingToken === token) throw new Error("正在切换账号。");
  switchingToken = token;
  try {
    const next = await api("account/switch", { username, password });
    return rememberSession(next, token);
  } finally {
    if (switchingToken === token) switchingToken = undefined;
  }
}

export async function signOut() {
  // Capture the outgoing bearer before clearing it. Even a slow or offline
  // logout must lock this browser immediately and survive a page reload.
  const revoke = accessSession && api("auth/logout", {}, { keepalive: true });
  setAuthentication();
  await revoke;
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
  if (authentication || accessSession)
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
  if (
    response.status === 401 &&
    !["auth/login", "auth/register", "auth/bootstrap", "auth/options"].includes(
      path,
    )
  ) {
    // A delayed response from a previous login must not erase a newer session.
    const current =
      authentication ||
      (accessSession ? "Bearer " + accessSession.token : null);
    // Other requests can observe revocation just before the new token arrives.
    const replacing = switchingToken && switchingToken === accessSession?.token;
    if (
      headers.get("Authorization") === current &&
      (!replacing || path === "account/switch")
    ) {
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
