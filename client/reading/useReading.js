import { useState, useEffect, useRef } from "react";
import { api } from "../api.js";

export function useReading({ id, catalog, preview, onProgress }) {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const fullSource = id.startsWith("source-");
  const completed = catalog.progress.some((p) => p.id === id && p.completed);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    const { signal } = controller;
    setData(null);
    setError("");
    api(
      "library/" + (fullSource ? "source/" + id.slice(7) : "section/" + id),
      undefined,
      { signal },
    )
      .then((value) => {
        if (!signal.aborted) setData(value);
      })
      .catch((e) => {
        if (!signal.aborted) setError(e.message);
      });
    window.scrollTo(0, 0);
    return () => {
      mounted.current = false;
      controller.abort();
    };
  }, [id, fullSource]);
  async function saveProgress(value, { study = false, ahead = false } = {}) {
    if (preview || fullSource || busy) return;
    const route = window.location.hash;
    setBusy(true);
    try {
      setError("");
      const result = await api("library/progress", {
        id,
        completed: value,
        study,
        ...(ahead && { ahead: true }),
      });
      if (result.completed !== value)
        throw new Error("阅读状态未更新，请重试。");
      onProgress(id, result.completed);
      // A slow save must not take the reader away from a newer destination.
      if (mounted.current && window.location.hash === route) return result;
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return { data, error, busy, fullSource, completed, saveProgress };
}
