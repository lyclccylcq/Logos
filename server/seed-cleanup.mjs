// Remove only provenance-marked fixtures. Personal records are never inferred
// from answer text, score, timestamps or similarly named identifiers.
export function removeSeededActivity(state) {
  let changed = Boolean(state.examples);
  for (const key of ["attempts", "bookmarks", "views"]) {
    if (!Array.isArray(state[key])) continue;
    const kept = state[key].filter((item) => item?.source !== "example");
    if (kept.length !== state[key].length) changed = true;
    state[key] = kept;
  }
  state.examples = false;
  return changed;
}

export function migrateSeededActivity(database) {
  database.exec("BEGIN IMMEDIATE");
  try {
    const raw = database
      .prepare("SELECT content FROM workspace WHERE id=1")
      .get().content;
    const state = JSON.parse(raw);
    if (removeSeededActivity(state)) {
      database.exec(
        "CREATE TABLE IF NOT EXISTS workspace_seed_archive (id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL,archived_at INTEGER NOT NULL)",
      );
      database
        .prepare("INSERT OR IGNORE INTO workspace_seed_archive VALUES (1,?,?)")
        .run(raw, Date.now());
      state.revision += 1;
      database
        .prepare("UPDATE workspace SET content=? WHERE id=1")
        .run(JSON.stringify(state));
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
