import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

const pending = (job) =>
  ["queued", "fetching", "analyzing"].includes(job.status);

export function useSubmissions(enabled) {
  const [jobs, setJobs] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((n) => n + 1), []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer;
    let imported;
    async function load() {
      try {
        const next = await api("submissions", undefined, { signal });
        if (signal.aborted) return;
        setJobs(next);
        // Only reload the large catalog when a new article may be visible.
        const count = next.reduce((sum, job) => sum + job.imported, 0);
        if (count !== imported) {
          const library = await api("library", undefined, { signal });
          if (signal.aborted) return;
          setCatalog(library);
          imported = count;
        }
        setError("");
        if (next.some(pending)) timer = setTimeout(load, 4000);
      } catch (e) {
        if (signal.aborted) return;
        setError(e.message);
        timer = setTimeout(load, 15000);
      }
    }
    load();
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      controller.abort();
      clearTimeout(timer);
    };
  }, [enabled, revision, refresh]);

  return { jobs, catalog, error, refresh };
}
