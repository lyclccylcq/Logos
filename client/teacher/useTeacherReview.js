import { useEffect, useRef, useState } from "react";
import { activeAccountId, api } from "../api.js";

// Keep the review independent of the answer stream and the current route.
export function useTeacherReview(notify) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const request = useRef(null);
  const account = activeAccountId();
  useEffect(() => () => request.current?.abort(), []);
  async function run(auto = false) {
    if (request.current || account !== activeAccountId()) return;
    request.current = new AbortController();
    setBusy(true);
    setError("");
    try {
      const result = await api(
        "teacher/summary",
        { auto },
        { signal: request.current.signal },
      );
      if (result.skipped) return;
      setVersion((v) => v + 1);
      notify(
        result.count === 0
          ? "本次没有明确需要补习的知识点"
          : "待补知识点已保存到 AI 笔记",
      );
      return true;
    } catch (e) {
      if (e.name !== "AbortError") {
        setError(e.message);
        if (auto) notify("问答已保存，可到 AI 笔记重试阶段总结");
      }
    } finally {
      request.current = null;
      setBusy(false);
    }
  }
  return { busy, error, version, run, refresh: () => setVersion((v) => v + 1) };
}
