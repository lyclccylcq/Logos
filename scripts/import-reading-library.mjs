import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  initializeReadingLibrary,
  importReadingBundle,
} from "../server/reading-library.mjs";
import { linkedReadingCatalog } from "../server/reading-catalog.mjs";
import { handbookId } from "../server/handbooks.mjs";
const args = process.argv.slice(2);
const get = (flag, fallback) =>
  args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback;
const source = resolve(get("--bundle", "data/library/repository-library.json"));
const database = new DatabaseSync(
  resolve(get("--database", process.env.LOGOS_DB_PATH || "data/logos.sqlite")),
);
try {
  database.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
  const bundle = JSON.parse(readFileSync(source, "utf8"));
  if (bundle.id === handbookId) {
    initializeReadingLibrary(database, { bundlePath: "", handbookPath: "" });
    importReadingBundle(database, bundle);
  } else if (bundle.id === linkedReadingCatalog.id) {
    initializeReadingLibrary(database, { bundlePath: "" });
    importReadingBundle(database, bundle, {
      partial: true,
      sourceCatalog: linkedReadingCatalog,
      updateMetadata: false,
    });
  } else initializeReadingLibrary(database, { bundlePath: source });
  console.log(
    JSON.stringify({
      version: bundle.version,
      documents: bundle.documents.length,
      sections: bundle.documents.reduce((n, d) => n + d.sections.length, 0),
      assets: bundle.assets.length,
      personalTablesUnchanged: true,
    }),
  );
} finally {
  database.close();
}
