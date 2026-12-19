import { useEffect, useState } from "react";
import { api } from "../api.js";

// Both the global dialog and the subject catalog search the original text.
// Key the result to the query so clearing or changing it hides stale hits at once.
export function useReadingSearch(text, subject, delay = 250, track) {
  const params = new URLSearchParams({ q: text.trim() });
  if (track) params.set("track", track);
  if (subject) params.set("subject", subject);
  const query = text.trim() ? params.toString() : "";
  const [response, setResponse] = useState(null);
  useEffect(() => {
    setResponse(null);
    if (!query) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const results = await api("library/search?" + query, undefined, {
          signal,
        });
        if (!signal.aborted) setResponse({ query, results, error: "" });
      } catch (error) {
        if (!signal.aborted)
          setResponse({ query, results: null, error: error.message });
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, delay]);
  const current = response?.query === query ? response : null;
  return {
    results: current?.results ?? null,
    searching: Boolean(query && !current),
    error: current?.error || "",
  };
}
