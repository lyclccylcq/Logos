import { useCallback, useEffect, useRef, useState } from "react";
import { studyDay } from "../../shared/study.mjs";
import { api } from "../api.js";

function pageMode({ page, id, query }) {
  if (
    ["library", "bank"].includes(page) &&
    query.get("view") !== "cards" &&
    (!id || id.startsWith("read-") || id.startsWith("source-"))
  )
    return "summary";
  if (page === "home" || page === "plan") return "summary";
  if (page === "analytics") return "analytics";
  return "";
}

function endpoint(path, mode) {
  return mode ? path + "?mode=" + mode : path;
}

// This cache belongs to one keyed App instance. Never share it between accounts.
export function useWorkspaceState(notify, route, config, setConfig) {
  const mode = pageMode(route);
  const activeMode = useRef(mode);
  activeMode.current = mode;
  const [state, setState] = useState(null);
  const cache = useRef(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const setWorkspace = useCallback(
    (next) => {
      const previous = cache.current;
      if (previous && next.revision < previous.revision) return;
      if (next.summary && next.summary.mode !== activeMode.current) {
        retry();
        return;
      }
      if (next.unchanged) {
        if (!previous || previous.revision !== next.revision) return;
        // Recompute the calendar when the day changed without a write.
        next = { ...previous };
      }
      cache.current = next;
      setState(next);
    },
    [retry],
  );

  const ready = Boolean(config);
  useEffect(() => {
    if (ready) return;
    const controller = new AbortController();
    const { signal } = controller;
    api("config", undefined, { signal })
      .then((value) => {
        if (!signal.aborted) setConfig(value);
      })
      .catch((problem) => {
        if (!signal.aborted) setError(problem.message);
      });
    return () => controller.abort();
  }, [ready, setConfig, attempt]);

  const needsDetails = Boolean(state?.summary && state.summary.mode !== mode);
  useEffect(() => {
    let pending;
    function read(focus = false) {
      pending?.abort();
      pending = new AbortController();
      const { signal } = pending;
      let path = endpoint("workspace", mode);
      const previous = cache.current;
      if (focus && previous && !mode && !previous.summary)
        path += "?since=" + previous.revision;
      api(path, undefined, { signal })
        .then((next) => {
          if (!signal.aborted) setWorkspace(next);
        })
        .catch((problem) => {
          if (
            !signal.aborted &&
            (!focus ||
              !previous ||
              (previous.summary && previous.summary.mode !== mode))
          )
            setError(problem.message);
        });
    }
    setError("");
    read();
    let day = studyDay();
    const focus = () => {
      day = studyDay();
      read(true);
    };
    const midnight = setInterval(() => {
      if (day !== studyDay()) focus();
    }, 30000);
    window.addEventListener("focus", focus);
    return () => {
      clearInterval(midnight);
      pending?.abort();
      window.removeEventListener("focus", focus);
    };
  }, [mode, attempt, setWorkspace]);

  const action = useCallback(
    async (body) => {
      try {
        if (body.type === "view") {
          let change;
          try {
            change = await api("view", { id: body.id });
          } catch (problem) {
            if (![404, 405].includes(problem.status)) throw problem;
          }
          if (change) {
            const previous = cache.current;
            if (previous && change.revision <= previous.revision)
              return previous;
            const saved =
              previous?.views && change.revision === previous.revision + 1
                ? {
                    ...previous,
                    revision: change.revision,
                    views: [
                      change.view,
                      ...previous.views.filter(
                        (row) => row.pointId !== body.id,
                      ),
                    ],
                  }
                : await api("workspace");
            setWorkspace(saved);
            return saved;
          }
        }
        const saved = await api(endpoint("action", mode), body);
        setWorkspace(saved);
        return saved;
      } catch (problem) {
        notify(problem.message);
        throw problem;
      }
    },
    [mode, notify, setWorkspace],
  );

  return {
    state: needsDetails ? null : state,
    setWorkspace,
    action,
    error,
    retry,
    refresh: retry,
  };
}
