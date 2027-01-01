import { inviteUrl, normalizeUsername } from "../../shared/account.mjs";
import { requireValue } from "../input.mjs";

function invitationLinks({ appUrl, pagesOrigin, publicOrigin }) {
  const base = appUrl || publicOrigin;
  if (base) {
    const url = new URL(base);
    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      ![pagesOrigin, publicOrigin && new URL(publicOrigin).origin].includes(
        url.origin,
      ) ||
      !(
        url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["localhost", "127.0.0.1"].includes(url.hostname))
      )
    )
      throw new Error("LOGOS_APP_URL 必须指向已配置的 Pages 或直连站点。");
  }
  return (invite, localBase) => ({
    ...invite,
    url: inviteUrl(base || localBase, invite.code, invite.username),
  });
}

export function accountRoutes(
  { get, post },
  { accounts, accessSessions, ready },
  options = {},
) {
  get("health", "public", ({ response }) => {
    if (ready()) return { status: "ok" };
    response.statusCode = 503;
    return { status: "unavailable" };
  });
  get(
    "auth/options",
    "public",
    () => accounts?.options() || { multiUser: false },
  );
  get("auth/session", "shared", ({ session, user, bearer }) => {
    requireValue(session, "请先登录。", 401);
    return user
      ? {
          ...session,
          user: accounts.publicUser(user),
          needsDevice:
            user.role === "admin" && accounts.devices.needsBinding(bearer),
        }
      : session;
  });
  post("auth/logout", "shared", ({ bearer, user, body }) => {
    if (user?.role === "admin")
      return accounts.devices.logout(user, bearer, body.forgetDevice === true);
    accessSessions.revoke(bearer);
    return { signedOut: true };
  });
  if (!accounts) {
    post("auth/session", "study", ({ trustedUser }) => {
      requireValue(trustedUser, "请先登录。", 401);
      return accessSessions.create(trustedUser);
    });
    return;
  }

  const link = invitationLinks(options);
  function limit(body) {
    accounts.rateLimit("auth:" + normalizeUsername(body.username).slice(0, 40));
  }
  post("auth/challenge", "public", () => accounts.devices.challenge());
  function enter(action) {
    const switching = action === "switch";
    return ({ body, userAgent, bearer, response }) => {
      limit(body);
      // A first request from an ordinary browser contains only a username.
      // Admin access still requires the signed proof in accountStore.
      if (!body.challenge && accounts.byName(body.username)?.role === "admin") {
        response.statusCode = switching ? 400 : 401;
        return {
          message: "管理员需要使用已授权的浏览器。",
          adminChallenge: accounts.devices.challenge().challenge,
        };
      }
      return switching
        ? accounts.switchAccount(bearer, body, userAgent)
        : accounts.login(body, userAgent);
    };
  }
  post("auth/login", "public", enter("login"));
  post("auth/register", "public", ({ body, userAgent }) => {
    limit(body);
    return accounts.register(body, userAgent);
  });
  post("account/switch", "shared", enter("switch"));
  post("account/device", "admin", ({ user, bearer, body, userAgent }) =>
    accounts.devices.migrate(user, bearer, body.publicKey, userAgent),
  );
  get("account/devices", "admin", ({ user, bearer }) => ({
    devices: accounts.devices.list(user, bearer),
  }));
  post("account/devices/revoke", "admin", ({ user, body }) =>
    accounts.devices.revoke(user, body.id),
  );

  const users = ({ user }) => accounts.users(user);
  const invites = ({ user }) => accounts.invites(user);
  const invite = ({ user, body, localBase }) =>
    link(accounts.createInvite(user, body), localBase);
  const revoke = ({ user, body }) => accounts.revokeInvite(user, body.id);
  const status = ({ user, body }) =>
    accounts.setDisabled(user, body.id, body.disabled);

  // Support already-open management pages during the rollout.
  get("account/invites", "admin", invites);
  get("account/users", "admin", users);
  post("account/invites", "admin", invite);
  post("account/invites/revoke", "admin", revoke);
  post("account/users", "admin", status);

  // Explicit allowlist for native clients. The remaining operations require
  // a real web administrator session, even with a valid client credential.
  get("admin/v1/users", "management", users);
  post("admin/v1/users/status", "management", status);
  post("admin/v1/users/rename", "management", ({ user, body }) =>
    accounts.rename(user, body.id, body.username),
  );
  post("admin/v1/users/reset", "management", ({ user, body }) =>
    accounts.resetAccess(user, body.id),
  );
  get("admin/v1/invites", "management", invites);
  post("admin/v1/invites", "management", invite);
  post("admin/v1/invites/revoke", "management", revoke);
  get("admin/v1/events", "management", ({ user }) =>
    accounts.management.events(user),
  );

  get("admin/clients", "admin", ({ user }) =>
    accounts.management.clients(user),
  );
  post("admin/clients", "admin", ({ user, body }) =>
    accounts.management.createClient(user, body),
  );
  post("admin/clients/revoke", "admin", ({ user, body }) =>
    accounts.management.revokeClient(user, body.id),
  );
}
