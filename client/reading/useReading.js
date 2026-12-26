import { useState, useEffect, useRef } from "react";
import { api } from "../api.js";
import { navigate } from "../context.jsx";

export function useReading({
  id,
  catalog,
  preview,
  onProgress,
  daily,
  notify,
}) {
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
  async function toggle(advance = false) {
    if (preview) return;
    setBusy(true);
    try {
      setError("");
      const result = await api("library/progress", {
        id,
        completed: advance || !completed,
        study: advance,
      });
      onProgress(id, result.completed);
      if (!mounted.current) return;
      if (advance) {
        if (result.nextId) navigate("library/" + result.nextId + "?study=1");
        else {
          notify(daily ? "今日阅读任务已完成" : "已记录本节学习");
          navigate("home");
        }
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return { data, error, busy, fullSource, completed, toggle };
}
