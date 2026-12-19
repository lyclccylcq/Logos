import { api, activeAccountId, canMigrateLegacyDraft } from "../api.js";

export const emptyDraft = {
  answer: "",
  status: "loading",
  error: "",
  conflict: null,
  loading: true,
};

function validDraft(value) {
  return (
    typeof value?.content === "string" &&
    Number.isSafeInteger(value.version) &&
    value.version >= 0
  );
}

// One instance belongs to a single account and a single question or turn.
// A read is replaceable. Writes must finish in order, including on navigation.
export function createDraft(target, legacyKey, onChange) {
  const account = activeAccountId();
  let answer = "";
  let saved;
  let conflict = null;
  let timer, reading, writing;
  let disposed = false;

  function publish(status, error = "") {
    if (disposed || account !== activeAccountId()) return;
    onChange({ answer, status, error, conflict, loading: !saved });
  }

  function cancelRead() {
    reading?.abort();
    reading = null;
  }

  async function saveChanges() {
    publish("saving");
    try {
      while (answer !== saved.content) {
        if (account !== activeAccountId())
          throw new Error("账号已切换，草稿未提交。");
        const content = answer;
        const next = await api(
          "draft",
          {
            ...target,
            content,
            version: saved.version,
          },
          { keepalive: true },
        );
        if (!validDraft(next) || next.content !== content)
          throw new Error("服务器没有确认这次草稿修改，请重试。");
        saved = next;
      }
      publish("saved");
    } catch (error) {
      conflict = validDraft(error.data?.draft) ? error.data.draft : null;
      publish(conflict ? "conflict" : "error", error.message);
      throw error;
    }
  }

  async function flush() {
    if (account !== activeAccountId())
      throw new Error("账号已切换，草稿未提交。");
    if (!saved) throw new Error("请先加载服务器草稿。");
    cancelRead();
    clearTimeout(timer);
    if (writing) return writing;
    if (conflict) throw new Error("请先核对其他页面的草稿。");
    if (answer === saved.content) return publish("saved");
    writing = saveChanges().finally(() => {
      writing = null;
    });
    return writing;
  }

  function accept(next) {
    if (!validDraft(next) || disposed || account !== activeAccountId()) return;
    cancelRead();
    clearTimeout(timer);
    saved = next;
    answer = next.content;
    conflict = null;
    publish("saved");
  }

  async function load() {
    if (
      disposed ||
      account !== activeAccountId() ||
      writing ||
      conflict ||
      (saved && saved.content !== answer)
    )
      return;
    cancelRead();
    reading = new AbortController();
    const { signal } = reading;
    if (!saved) publish("loading");
    try {
      const next = await api(
        "draft?" + new URLSearchParams(target),
        undefined,
        { signal },
      );
      if (signal.aborted || disposed || account !== activeAccountId()) return;
      if (!validDraft(next))
        throw new Error("服务器草稿格式有误，请重新加载。");
      accept(next);
    } catch (error) {
      if (!signal.aborted) publish("error", error.message);
      return;
    }

    if (saved.version !== 0 || !legacyKey || !canMigrateLegacyDraft()) return;
    // Remove only the exact browser copy that reached this account's server.
    try {
      const legacy = localStorage.getItem(legacyKey);
      if (!legacy) return;
      answer = legacy;
      await flush();
      if (localStorage.getItem(legacyKey) === legacy)
        localStorage.removeItem(legacyKey);
    } catch {
      // flush reports save failures. Browser storage itself is optional.
    }
  }

  const backgroundSave = () => {
    if (saved && !conflict) flush().catch(() => {});
  };

  function edit(value) {
    if (disposed || !saved) return;
    cancelRead();
    clearTimeout(timer);
    answer = value;
    if (conflict) return publish("conflict", "请先核对其他页面的草稿。");
    if (writing) return publish("saving");
    if (answer === saved.content) return publish("saved");
    publish("pending");
    timer = setTimeout(backgroundSave, 500);
  }

  function resolve(useServer) {
    if (!conflict) return;
    if (useServer) return accept(conflict);
    saved = conflict;
    conflict = null;
    backgroundSave();
  }

  return {
    load,
    edit,
    flush,
    accept,
    resolve,
    backgroundSave,
    beforeSwitch: () => saved && flush(),
    retry: () =>
      !saved || saved.content === answer ? load() : backgroundSave(),
    close() {
      disposed = true;
      cancelRead();
      clearTimeout(timer);
      backgroundSave();
    },
  };
}
