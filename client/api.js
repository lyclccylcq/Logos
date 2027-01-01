import { browserDevice } from "./account/device.js";
import { browserSessions, validSession } from "./account/browserSessions.js";
import { readEvents } from "../shared/event-stream.mjs";

export const API_ORIGIN =
  typeof __LOGOS_API_ORIGIN__ === "string" ? __LOGOS_API_ORIGIN__ : "";
let authentication = "";
export const sessionKey = "logos:access-session:v1:" + API_ORIGIN;
const storage = browserSessions(sessionKey);
const device = browserDevice(API_ORIGIN);
let accessSession = storage.read();
let switchingToken;
function forgetSession() {
  storage.clear(accessSession?.token);
  accessSession = null;
}
export const hasSavedSession = () => Boolean(accessSession);

let accountMode = false;
export const activeAccountId = () =>
  accessSession?.user?.id || (accountMode ? null : "legacy");
export const syncSavedSession = () => {
  const previous = accessSession?.token;
  authentication = "";
  accessSession = storage.read();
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
  if (!validSession(session)) throw new Error("登录服务暂时不可用。");
  authentication = "";
  accessSession = session;
  storage.save(session);
  return session;
}
async function enterByName(username, token) {
  const path = token ? "account/switch" : "auth/login";
  try {
    return await api(path, { username });
  } catch (error) {
    // Members never need IndexedDB or Web Crypto. Only a protected admin
    // login asks the browser to prove it has been authorized.
    const challenge = error.data?.adminChallenge;
    if (!challenge) throw error;
    const proof = await device.proof(
      username,
      token ? "switch" : "login",
      challenge,
    );
    if (accessSession?.token !== token) throw new Error("登录状态已变化。");
    return api(path, proof);
  }
}
export async function signIn(username, gatewayPassword) {
  if (accountMode) {
    setAuthentication();
    return rememberSession(await enterByName(username));
  }
  try {
    setAuthentication(username, gatewayPassword);
    return rememberSession(await api("auth/session", {}));
  } catch (error) {
    authentication = "";
    throw error;
  }
}
export async function registerAccount(
  username,
  inviteCode,
  adminEntry = false,
) {
  setAuthentication();
  const body = { username, inviteCode };
  if (adminEntry) body.publicKey = await device.publicKey();
  return rememberSession(await api("auth/register", body));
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
  if (value.user?.role === "admin" && value.needsDevice) {
    const publicKey = await device.publicKey();
    if (accessSession?.token !== token) return null;
    await api("account/device", { publicKey });
    if (accessSession?.token !== token) return null;
  }
  if (value.user) {
    accessSession.user = value.user;
    accessSession.username = value.user.username;
  }
  return value;
}

export async function switchAccount(username) {
  const token = accessSession?.token;
  if (!accountMode || !token) throw new Error("请先登录。");
  if (switchingToken === token) throw new Error("正在切换账号。");
  switchingToken = token;
  try {
    const next = await enterByName(username, token);
    return rememberSession(next, token);
  } finally {
    if (switchingToken === token) switchingToken = undefined;
  }
}

export async function signOut(forgetDevice = false) {
  // Capture the outgoing bearer before clearing it. Even a slow or offline
  // logout must lock this browser immediately and survive a page reload.
  const revoke =
    accessSession && api("auth/logout", { forgetDevice }, { keepalive: true });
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
    !["auth/login", "auth/register", "auth/challenge", "auth/options"].includes(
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
  let value;
  try {
    value = await response.json();
  } catch (error) {
    if (error.name === "AbortError") throw error;
    const unreadable = new Error("服务器返回了无法读取的内容。");
    unreadable.status = response.status;
    throw unreadable;
  }
  if (!response.ok) {
    const error = new Error(value?.message || "请求失败，请重试。");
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
  for await (const { event, data } of readEvents(response.body)) {
    if (!event || !data) continue;
    const parsed = JSON.parse(data);
    if (event === "error") throw new Error(parsed.message);
    onEvent(event, parsed);
    if (event === "result") return;
  }
  throw new Error("连接中断，已保留输入内容。请重试。");
}
