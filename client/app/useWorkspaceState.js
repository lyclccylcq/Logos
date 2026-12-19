import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

export function useWorkspaceState(notify) {
  const [state, setState] = useState(null);
  const [config, setConfig] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // A refresh that started before a write can finish after it.
  const setWorkspace = useCallback((next) => {
    setState((previous) =>
      !previous || next.revision >= previous.revision ? next : previous,
    );
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    Promise.all([
      api("workspace", undefined, { signal }),
      api("config", undefined, { signal }),
    ])
      .then(([workspace, ai]) => {
        if (signal.aborted) return;
        setWorkspace(workspace);
        setConfig(ai);
      })
      .catch((error) => {
        if (!signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [attempt, setWorkspace]);

  useEffect(() => {
    if (!config) return;
    let pending;
    function focus() {
      pending?.abort();
      pending = new AbortController();
      const { signal } = pending;
      api("workspace", undefined, { signal })
        .then((next) => {
          if (!signal.aborted) setWorkspace(next);
        })
        .catch(() => {}); // Keep the open workspace usable when offline.
    }
    window.addEventListener("focus", focus);
    return () => {
      window.removeEventListener("focus", focus);
      pending?.abort();
    };
  }, [config, setWorkspace]);

  const action = useCallback(
    async (body) => {
      try {
        const saved = await api("action", body);
        setWorkspace(saved);
        return saved;
      } catch (error) {
        notify(error.message);
        throw error;
      }
    },
    [notify, setWorkspace],
  );

  return {
    state,
    setWorkspace,
    config,
    setConfig,
    action,
    error,
    retry: () => setAttempt((n) => n + 1),
  };
}
