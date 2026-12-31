import { supplementReason } from "../content/reading-library/javaup/shelves.mjs";

// Project the existing documents into disjoint shelves. Do not edit their
// pinned metadata or change IDs used by notes, history and direct links.
export function primaryLibrary(catalog, available) {
  if (!catalog.javaUpPrimary) return catalog;
  const sources = new Map(catalog.sources.map((s) => [s.id, s]));
  const last = new Map();
  function place(row) {
    const source = sources.get(row.sourceId);
    const active = !source || available.has(source.id);
    const main = row.kind === "javaup";
    const reason = !main && active ? supplementReason(row, source) : undefined;
    const shelf = main
      ? "main"
      : row.sourceId === "a-questions" && active
        ? "interview"
        : reason
          ? "supplement"
          : "archive";
    const item = {
      ...row,
      shelf,
      reason,
      previousId: null,
      nextId: null,
      position: undefined,
    };
    if (main) {
      // The import's legacy concept hint is resolved inside the new reader.
      // It is never a lesson dependency.
      delete item.prerequisites;
      delete item.preparation;
    }
    if (active && !row.pending && !row.sample) {
      const key = [shelf, main ? row.module : row.subjectId, row.track].join(
        "/",
      );
      const prev = last.get(key);
      item.position = (prev?.position || 0) + 1;
      if (prev) {
        prev.nextId = row.id;
        item.previousId = prev.id;
      }
      last.set(key, item);
    }
    return item;
  }
  return {
    ...catalog,
    foundations: catalog.foundations.map(place),
    sections: catalog.sections.map(place),
  };
}

export function inSearch(row, track) {
  if (["supplement", "archive", "interview"].includes(track))
    return row.shelf === track;
  if (row.shelf && row.shelf !== "main" && row.shelf !== "interview")
    return false;
  return (
    !track || (track === "javaup" ? row.kind === "javaup" : row.track === track)
  );
}
