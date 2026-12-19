import { requireValue } from "./input.mjs";
import { requestUser } from "./request-user.mjs";

// Locks last only for the running request. A retry after commit is resolved
// against the persisted attempt, even if this process has restarted.
export function inFlight() {
  const active = new Set();
  const key = (kind, id) => JSON.stringify([requestUser()?.id, kind, id]);

  async function run(kind, id, message, work) {
    const token = key(kind, id);
    requireValue(!active.has(token), message, 409);
    active.add(token);
    try {
      return await work();
    } finally {
      active.delete(token);
    }
  }

  return { run, has: (kind, id) => active.has(key(kind, id)) };
}
