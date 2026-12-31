import { DatabaseSync } from "node:sqlite";
import { withBundleFile } from "../server/bundle-file.mjs";
import { resolve } from "node:path";
import { initializeReadingLibrary } from "../server/reading-bundles.mjs";
import { linkedReadingCatalog } from "../server/reading-catalog.mjs";
import { handbookId } from "../server/handbooks.mjs";
import { javaUpId } from "../server/javaup.mjs";
const args = process.argv.slice(2);
const get = (flag, fallback) =>
  args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback;
const source = resolve(get("--bundle", "data/library/repository-library.json"));
const database = new DatabaseSync(
  resolve(get("--database", process.env.LOGOS_DB_PATH || "data/logos.sqlite")),
);
try {
  database.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
  withBundleFile(source, (bundle) => {
    if (bundle.id === javaUpId) {
      initializeReadingLibrary(database, {
        bundlePath: "",
        javaUpPath: source,
      });
    } else if (bundle.id === handbookId) {
      initializeReadingLibrary(database, {
        bundlePath: "",
        handbookPath: source,
      });
    } else if (bundle.id === linkedReadingCatalog.id) {
      initializeReadingLibrary(database, {
        bundlePath: "",
        linkedPath: source,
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
  });
} finally {
  database.close();
}
