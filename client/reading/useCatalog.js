import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { useWorkspace } from "../context.jsx";

export function useCatalog() {
  const { catalogCache, confirmNoteLeave } = useWorkspace();
  const [catalog, setCatalog] = useState(null);
  const [legacyBackend, setLegacyBackend] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(null);

  useEffect(() => {
    async function read() {
      if (confirmNoteLeave?.current) return;
      pending.current?.abort();
      const controller = new AbortController();
      pending.current = controller;
      const { signal } = controller;
      const cached = catalogCache.current;
      const since = cached?.catalogRevision;
      try {
        const path = since
          ? "library?since=" + encodeURIComponent(since)
          : "library";
        const { progress, ...metadata } = await api(path, undefined, {
          signal,
        });
        if (signal.aborted || confirmNoteLeave?.current) return;
        // Only the static directory survives leaving the page, never the progress.
        if (metadata.sections) catalogCache.current = metadata;
        else if (!since || since !== metadata.catalogRevision)
          throw new Error("资料目录已变化，请重新读取。");
        setCatalog({ ...catalogCache.current, progress });
        setLegacyBackend(false);
        setError("");
      } catch (problem) {
        if (signal.aborted) return;
        if ([404, 405].includes(problem.status) && !cached)
          setLegacyBackend(true);
        else setError(problem.message);
      }
    }
    read();
    window.addEventListener("focus", read);
    return () => {
      pending.current?.abort();
      window.removeEventListener("focus", read);
    };
  }, [attempt, catalogCache, confirmNoteLeave]);

  function onProgress(id, completed) {
    pending.current?.abort();
    setCatalog((value) => ({
      ...value,
      progress: [
        ...value.progress.filter((row) => row.id !== id),
        { id, completed, updatedAt: Date.now() },
      ],
    }));
  }
  return {
    catalog,
    legacyBackend,
    error,
    onProgress,
    load: () => setAttempt((n) => n + 1),
  };
}
