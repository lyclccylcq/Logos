import { AsyncLocalStorage } from "node:async_hooks";

const context = new AsyncLocalStorage();
export const multiUser = process.env.LOGOS_MULTI_USER === "1";
export const requestUser = () => context.getStore() || null;
export const asUser = (user, action) => context.run(user, action);
export function requireUser() {
  const user = requestUser();
  if (!user) throw Object.assign(new Error("请先登录。"), { status: 401 });
  return user;
}

export const setRequestUser = (user) => context.enterWith(user);
