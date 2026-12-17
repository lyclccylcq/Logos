import { useCallback, useEffect, useRef, useState } from "react";
import { api, activeAccountId, canMigrateLegacyDraft } from "./api.js";
import { useWorkspace } from "./context.jsx";

export function useServerDraft({ kind, targetId, turnId = "", legacyKey }) {
  const { flushDraft } = useWorkspace();
  const current = useRef(null);
  const [answer, updateAnswer] = useState("");
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(null);
  const key = [kind, targetId, turnId].join(":");

  function publish(document, nextStatus, message = "") {
    if (current.current !== document || document.disposed) return;
    setStatus(nextStatus);
    setError(message);
    setConflict(document.conflict || null);
  }

  async function persist(document) {
    clearTimeout(document.timer);
    if (document.accountId !== activeAccountId()) return;
    if (!document.loaded) throw new Error("请先加载服务器草稿。");
    if (document.pending) {
      await document.pending;
      return persist(document);
    }
    if (document.answer === document.saved) return;
    const content = document.answer;
    publish(document, "saving");
    document.pending = api(
      "draft",
      {
        ...document.target,
        content,
        version: document.version,
      },
      { keepalive: true },
    )
      .then((saved) => {
        document.version = saved.version;
        document.saved = saved.content;
        document.conflict = null;
        publish(
          document,
          document.answer === saved.content ? "saved" : "pending",
        );
      })
      .catch((problem) => {
        document.conflict = problem.data?.draft || null;
        publish(
          document,
          document.conflict ? "conflict" : "error",
          problem.message,
        );
        throw problem;
      })
      .finally(() => {
        document.pending = null;
      });
    await document.pending;
    if (document.answer !== document.saved) await persist(document);
  }

  useEffect(() => {
    const document = {
      target: { kind, targetId, turnId },
      accountId: activeAccountId(),
      answer: "",
      saved: "",
      version: 0,
      loaded: false,
      disposed: false,
      pending: null,
      timer: null,
      conflict: null,
    };
    current.current = document;
    updateAnswer("");
    setStatus("loading");
    setError("");
    setConflict(null);

    document.load = async () => {
      publish(document, "loading");
      try {
        const saved = await api(
          "draft?" + new URLSearchParams(document.target),
        );
        if (document.disposed) return;
        document.answer = saved.content;
        document.saved = saved.content;
        document.version = saved.version;
        document.loaded = true;
        document.conflict = null;
        let legacy = "";
        try {
          if (saved.version === 0 && legacyKey && canMigrateLegacyDraft())
            legacy = localStorage.getItem(legacyKey) || "";
        } catch {
          /* The server draft also works when browser storage is unavailable. */
        }
        if (legacy) document.answer = legacy;
        updateAnswer(document.answer);
        publish(document, legacy ? "pending" : "saved");
        if (legacy) {
          await persist(document);
          try {
            localStorage.removeItem(legacyKey);
          } catch {}
        }
      } catch (problem) {
        publish(document, "error", problem.message);
      }
    };
    document.load();

    const flush = () => {
      if (document.loaded) persist(document).catch(() => {});
    };
    // Finish the last debounced edit before the current token is revoked.
    flushDraft.current = () => document.loaded && persist(document);
    const refresh = () => {
      if (
        document.loaded &&
        !document.pending &&
        document.answer === document.saved
      )
        document.load();
    };
    window.addEventListener("pagehide", flush);
    window.addEventListener("focus", refresh);
    return () => {
      flushDraft.current = null;
      clearTimeout(document.timer);
      flush();
      document.disposed = true;
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("focus", refresh);
    };
  }, [key]);

  const setAnswer = useCallback((value) => {
    const document = current.current;
    if (!document?.loaded) return;
    document.answer = value;
    updateAnswer(value);
    publish(document, "pending");
    clearTimeout(document.timer);
    document.timer = setTimeout(() => persist(document).catch(() => {}), 500);
  }, []);

  async function flush() {
    const document = current.current;
    if (!document.loaded) throw new Error("服务器草稿还没有加载完成。");
    await persist(document);
  }

  function accept(saved) {
    if (!saved) return;
    const document = current.current;
    clearTimeout(document.timer);
    document.answer = saved.content;
    document.saved = saved.content;
    document.version = saved.version;
    document.conflict = null;
    updateAnswer(saved.content);
    publish(document, "saved");
  }

  function resolve(useServer) {
    const document = current.current;
    if (!document.conflict) return;
    const saved = document.conflict;
    if (useServer) accept(saved);
    else {
      document.version = saved.version;
      document.saved = saved.content;
      document.conflict = null;
      persist(document).catch(() => {});
    }
  }

  function retry() {
    const document = current.current;
    if (document.loaded) persist(document).catch(() => {});
    else document.load();
  }

  return {
    answer,
    setAnswer,
    status,
    error,
    conflict,
    flush,
    accept,
    resolve,
    retry,
    loading: status === "loading",
  };
}
