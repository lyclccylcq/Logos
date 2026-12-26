import { useLayoutEffect, useState } from "react";
import { useWorkspace } from "../context.jsx";

// Hash routes include normal links, scripted navigation and browser history.
// Hold the route event until the user has decided, before any router sees it.
export function useNoteLeave(dirty) {
  const { confirmNoteLeave } = useWorkspace();
  const [pending, setPending] = useState(null);
  useLayoutEffect(() => {
    if (!dirty) return;
    const original = window.location.href;
    const key = window.navigation?.currentEntry?.key;
    let replay;
    function changed(event) {
      if (event === replay) return false;
      event.stopImmediatePropagation();
      const target = window.location.href;
      if (target === original) {
        setPending(null);
        return true;
      }
      setPending({
        leave() {
          replay = new HashChangeEvent("hashchange", {
            oldURL: original,
            newURL: target,
          });
          window.dispatchEvent(replay);
        },
        stay() {
          const restore = () => window.history.replaceState(null, "", original);
          if (
            key &&
            window.navigation.entries().some((entry) => entry.key === key)
          )
            window.navigation.traverseTo(key).finished.catch(restore);
          else restore();
        },
      });
      return true;
    }
    function unload(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    if (confirmNoteLeave)
      confirmNoteLeave.current = {
        changed,
        ask: (leave) => setPending({ leave }),
      };
    window.addEventListener("beforeunload", unload);
    return () => {
      if (confirmNoteLeave) confirmNoteLeave.current = null;

      window.removeEventListener("beforeunload", unload);
    };
  }, [dirty, confirmNoteLeave]);
  if (!pending) return null;
  return (approved) => {
    setPending(null);
    if (approved) pending.leave();
    else pending.stay?.();
  };
}
