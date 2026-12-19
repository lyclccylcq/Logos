import { useEffect, useRef, useState } from "react";
import { api, stream } from "../api.js";
import { useWorkspace } from "../context.jsx";
import { stageSize } from "../../shared/teacher.mjs";

// The thread request and a streamed answer can complete in either order.
// Keep the most recent eight distinct entries for this lesson.
function mergeThread(current, incoming) {
  const records = new Map();
  for (const entry of [...(current || []), ...incoming])
    records.set(entry.id, entry);
  return [...records.values()].sort((a, b) => a.id - b.id).slice(-8);
}

export function useConversation(lesson, visible, review) {
  const { state, config } = useWorkspace();
  const { kind, target } = lesson || {};
  const key = kind + ":" + target;
  const [drafts, setDrafts] = useState({});
  const draft = drafts[key] || {};
  const [history, setHistory] = useState(null);
  const [retry, setRetry] = useState(0);
  const [pending, setPending] = useState(null);
  const controller = useRef(null);
  const turnNumber = useRef(0);
  const active = pending?.key === key;
  const entries = history?.key === key ? history.entries : null;
  const depth = state.preferences.depth;
  function edit(value) {
    setDrafts((old) => ({ ...old, [key]: { ...old[key], ...value } }));
  }
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!visible || !kind) return;
    setHistory((old) => (old?.key === key ? old : { key }));
    const request = new AbortController();
    api("teacher/thread?" + new URLSearchParams({ kind, target }), undefined, {
      signal: request.signal,
    })
      .then((entries) => {
        if (!request.signal.aborted)
          setHistory((old) =>
            old?.key === key
              ? { key, entries: mergeThread(old.entries, entries) }
              : old,
          );
      })
      .catch((e) => {
        if (!request.signal.aborted)
          setHistory((old) =>
            old?.key === key ? { ...old, error: e.message } : old,
          );
      });
    return () => request.abort();
  }, [visible, kind, target, key, retry]);
  async function send(value, level = depth) {
    const question = value.trim();
    if (!question || controller.current || !lesson) return;
    const quote = draft.quote || "";
    // Keep the same React key while the stream becomes a saved answer.
    const viewId = "turn-" + ++turnNumber.current;
    const turn = { key, question, quote, answer: "", viewId };
    const request = new AbortController();
    controller.current = request;
    setPending({ ...turn });
    edit({ text: question, error: "" });
    try {
      const offline = !config.configured;
      await stream(
        offline ? "tutor" : "teacher/ask",
        offline
          ? {
              pointId: target,
              depth: level,
              messages: [{ role: "user", content: question }],
            }
          : { kind, target, question, quote, depth: level },
        (event, data) => {
          if (request.signal.aborted) return;
          if (event === "delta") {
            turn.answer += data.text;
            setPending({ ...turn });
          }
          if (event === "result") {
            setPending(null);
            if (offline) {
              edit({
                text: "",
                material: { question, answer: data.text, id: level, viewId },
              });
              return;
            }
            const { entry } = data;
            setHistory((old) =>
              old?.key === key
                ? {
                    key,
                    entries: mergeThread(old.entries, [{ ...entry, viewId }]),
                  }
                : old,
            );
            edit({ text: "", quote: "" });
            review.refresh();
            if (
              data.pending >= stageSize &&
              state.preferences.autoSummary !== false
            )
              review.run(true);
          }
        },
        request.signal,
      );
    } catch (e) {
      edit({
        error: request.signal.aborted ? "已停止生成，问题已保留。" : e.message,
      });
    } finally {
      setPending(null);
      controller.current = null;
    }
  }

  return {
    draft,
    edit,
    entries,
    pending,
    active,
    send,
    historyError: history?.key === key && history.error,
    reload: () => setRetry((n) => n + 1),
    stop: () => controller.current?.abort(),
  };
}
