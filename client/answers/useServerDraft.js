import { useEffect, useRef, useState } from "react";
import { useWorkspace } from "../context.jsx";
import { createDraft, emptyDraft } from "./draft.js";

export function useServerDraft({ kind, targetId, turnId = "", legacyKey }) {
  const { flushDraft } = useWorkspace();
  const current = useRef(null);
  const [view, setView] = useState(emptyDraft);
  useEffect(() => {
    const draft = createDraft({ kind, targetId, turnId }, legacyKey, setView);
    current.current = draft;
    draft.load();
    flushDraft.current = draft.beforeSwitch;
    window.addEventListener("focus", draft.load);
    window.addEventListener("pagehide", draft.backgroundSave);
    return () => {
      window.removeEventListener("focus", draft.load);
      window.removeEventListener("pagehide", draft.backgroundSave);
      if (flushDraft.current === draft.beforeSwitch) flushDraft.current = null;
      draft.close();
    };
  }, [kind, targetId, turnId, legacyKey, flushDraft]);

  return {
    ...view,
    setAnswer: (value) => current.current.edit(value),
    flush: () => current.current.flush(),
    accept: (saved) => current.current.accept(saved),
    resolve: (useServer) => current.current.resolve(useServer),
    retry: () => current.current.retry(),
  };
}
