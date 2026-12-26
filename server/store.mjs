import { initializeAnswerHistory } from "./storage/answer-history.mjs";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { accessSessionStore } from "./access-sessions.mjs";
import { accountStore } from "./accounts.mjs";
import { initializeReadingLibrary, readingStore } from "./reading-library.mjs";
import { requireUser } from "./request-user.mjs";
import { secretStorage } from "./secret-storage.mjs";
import { migrateSeededActivity } from "./seed-cleanup.mjs";
import { sharedCards } from "./shared-cards.mjs";
import { initializeWorkspace } from "./storage/schema.mjs";
import { modelSettings } from "./storage/settings.mjs";
import { workspaceStore } from "./storage/workspace.mjs";
import { teacherNotes } from "./teacher-notes.mjs";
import { userDatabases } from "./user-databases.mjs";

// Opening databases and applying migrations is an explicit startup step.
// Importing this module from a script or test must not touch the live database.
export function openStore({
  path = process.env.LOGOS_DB_PATH || resolve("data/logos.sqlite"),
  multiUser = process.env.LOGOS_MULTI_USER === "1",
  secretFile = process.env.LOGOS_SECRET_FILE ||
    join(dirname(path), "ai-secret.key"),
  reading,
} = {}) {
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  const profiles = userDatabases(database, path);
  const close = () => {
    profiles.close();
    database.close();
  };
  try {
    const report = initializeWorkspace(database);
    initializeReadingLibrary(database, reading);
    migrateSeededActivity(database);
    initializeAnswerHistory(database);
    const accessSessions = accessSessionStore(database);
    const accounts = multiUser ? accountStore(database, accessSessions) : null;
    const secrets = multiUser ? secretStorage(secretFile) : null;
    const cards = multiUser ? sharedCards(database) : null;
    // Never capture a member connection across an await. It may be evicted.
    const personal = () => (multiUser ? profiles.get(requireUser()) : database);
    return {
      accounts,
      accessSessions,
      sharedDatabase: database,
      library: readingStore(database, { personal }),
      teacher: teacherNotes(personal),
      ...workspaceStore(personal, cards),
      ...modelSettings(personal, accounts, secrets),
      ready: () =>
        Boolean(database.prepare("SELECT 1 FROM workspace WHERE id=1").get()),
      close,
      report,
    };
  } catch (error) {
    close();
    throw error;
  }
}
