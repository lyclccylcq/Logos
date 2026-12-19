import { asUser } from "../request-user.mjs";
import { InputError, requireValue } from "../input.mjs";
import { json, readBody } from "./response.mjs";

function identity(request, store, authRequired, scope) {
  // Only Caddy on loopback may supply the legacy Basic identity. In account
  // mode it can bootstrap the original owner, never authorize study requests.
  const local = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
    request.socket.remoteAddress,
  );
  const gateway =
    authRequired && local && request.headers["x-logos-authenticated-user"];
  const trustedUser =
    typeof gateway === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(gateway)
      ? gateway
      : null;
  if (scope === "public") return { trustedUser, user: null };

  const authorization = request.headers.authorization;
  const bearer = authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
  const session = bearer ? store.accessSessions.read(bearer) : null;
  const expired = "登录已过期，请重新登录。";
  let user = null;
  if (store.accounts) {
    user = session && store.accounts.byName(session.username);
    requireValue(user && !user.disabled, expired, 401);
    if (user.role === "admin")
      requireValue(
        scope === "shared" || scope === "admin",
        "管理台仅支持成员和资料管理，请使用个人账号学习。",
        403,
      );
  } else if (authorization?.startsWith("Bearer ") || authRequired) {
    requireValue(session || trustedUser, expired, 401);
  }
  if (scope === "admin")
    requireValue(user?.role === "admin", "仅管理员可以执行此操作。", 403);
  return { bearer, session, trustedUser, user };
}

// Routes are relative to /api/. Only the final segment can be a parameter.
// Access is declared on the same line as the handler, including for previews.
export function createRouter(store, authRequired) {
  const routes = new Map();
  function add(method, path, scope, handle) {
    const key = method + " " + path;
    if (routes.has(key)) throw new Error("Duplicate endpoint: " + key);
    if (!["public", "shared", "admin", "study"].includes(scope))
      throw new Error("Missing access policy: " + key);
    routes.set(key, { scope, handle });
  }

  function match(method, path) {
    const exact = routes.get(method + " " + path);
    if (exact) return { route: exact };
    const slash = path.lastIndexOf("/");
    if (slash === -1 || slash === path.length - 1) return {};
    return {
      route: routes.get(method + " " + path.slice(0, slash + 1) + ":id"),
      id: path.slice(slash + 1),
    };
  }

  async function dispatch(request, response, url) {
    const path = url.pathname.slice("/api/".length);
    const method = request.method;
    const { route, id } = match(method, path);
    const actor = identity(request, store, authRequired, route?.scope);
    if (!route) {
      const known = match("GET", path).route || match("POST", path).route;
      requireValue(!known, "不支持的请求方法。", 405);
      throw new InputError("未找到此接口。", 404);
    }
    const body = method === "POST" ? await readBody(request) : undefined;
    const value = await asUser(actor.user, () =>
      route.handle({ ...actor, response, body, id, query: url.searchParams }),
    );
    if (!response.headersSent && !response.destroyed)
      json(response, response.statusCode, value);
  }

  return {
    get: (path, scope, handle) => add("GET", path, scope, handle),
    post: (path, scope, handle) => add("POST", path, scope, handle),
    dispatch,
  };
}
