import { fail } from "./input.mjs";
import { AsyncLocalStorage } from "node:async_hooks";

const context = new AsyncLocalStorage();
export const requestUser = () => context.getStore() || null;
export const asUser = (user, action) => context.run(user, action);
export function requireUser() {
  const user = requestUser();
  if (!user) fail("请先登录。", 401);
  return user;
}
