import { useEffect, useRef, useState } from "react";
import { activeAccountId, stream } from "../api.js";
import { useWorkspace } from "../context.jsx";

export function useAnswerSubmission(endpoint, draft) {
  const { setWorkspace } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const pending = useRef(null);
  const attempt = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function send(body, { initial, receiving, onDelta, onResult }) {
    if (pending.current || draft.loading) return;
    const controller = new AbortController();
    pending.current = controller;
    const account = activeAccountId();
    const { signal } = controller;
    setBusy(true);
    setError("");
    setPhase(initial);
    try {
      await draft.flush();
      if (signal.aborted || account !== activeAccountId()) return;
      // A retry following a lost response must identify the same answer.
      // Editing that answer starts a fresh attempt.
      const payload = JSON.stringify(body);
      if (attempt.current?.payload !== payload)
        attempt.current = { payload, id: crypto.randomUUID() };
      await stream(
        endpoint,
        { ...body, requestId: attempt.current.id },
        (event, data) => {
          if (signal.aborted || account !== activeAccountId()) return;
          if (event === "phase") setPhase(data.text);
          if (event === "delta") {
            if (receiving) setPhase(receiving);
            onDelta?.(data.text);
          }
          if (event === "result") {
            attempt.current = null;
            setWorkspace(data.state);
            onResult(data);
          }
        },
        signal,
      );
    } catch (error) {
      if (!signal.aborted) setError(error.message);
    } finally {
      pending.current = null;
      if (!signal.aborted) setBusy(false);
    }
  }

  return { busy, phase, error, send };
}
