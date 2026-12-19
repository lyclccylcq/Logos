import { InputError, requireValue } from "../input.mjs";

export function accountRoutes(
  { get, post },
  { accounts, accessSessions, ready },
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
  get("auth/session", "shared", ({ session, user }) => {
    requireValue(session, "请先登录。", 401);
    return { ...session, ...(user ? { user: accounts.publicUser(user) } : {}) };
  });
  post("auth/session", "study", ({ trustedUser }) => {
    requireValue(!accounts && trustedUser, "请使用账号密码登录。", 401);
    return accessSessions.create(trustedUser);
  });
  post("auth/logout", "shared", ({ bearer }) => {
    accessSessions.revoke(bearer);
    return { signedOut: true };
  });

  if (!accounts) return;
  function limit(username) {
    const name =
      typeof username === "string" ? username.trim().toLowerCase() : "";
    accounts.rateLimit("auth:" + name.slice(0, 40));
  }

  post("auth/login", "public", async ({ body, response }) => {
    limit(body.username);
    try {
      return await accounts.login(body.username, body.password);
    } catch (error) {
      if (!(error instanceof InputError) || error.status !== 409) throw error;
      response.statusCode = 409;
      return { message: error.message, bootstrapRequired: true };
    }
  });
  post("auth/register", "public", ({ body }) => {
    limit(body.username);
    return accounts.register(body);
  });
  post("auth/bootstrap", "public", ({ body, trustedUser }) => {
    limit(body.username);
    return accounts.bootstrap(body.username, body.password, trustedUser);
  });
  post("account/switch", "shared", ({ body, bearer }) => {
    limit(body.username);
    return accounts.switchAccount(bearer, body.username, body.password);
  });
  post("account/password", "shared", ({ user, body }) =>
    accounts.changePassword(user, body.oldPassword, body.newPassword),
  );
  get("account/invites", "admin", ({ user }) => accounts.invites(user));
  get("account/users", "admin", ({ user }) => accounts.users(user));
  post("account/invites", "admin", ({ user, body }) =>
    accounts.createInvite(user, body),
  );
  post("account/invites/revoke", "admin", ({ user, body }) =>
    accounts.revokeInvite(user, body.id),
  );
  post("account/users", "admin", ({ user, body }) =>
    accounts.setDisabled(user, body.id, body.disabled),
  );
}
