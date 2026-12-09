import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { validateReadingBundle } from "../server/reading-library.mjs";
import { linkedReadingCatalog as catalog } from "../server/reading-catalog.mjs";
const bundle = JSON.parse(
  readFileSync(process.argv[2] || "data/library/linked-readings.json", "utf8"),
);
validateReadingBundle(bundle, { partial: true, sourceCatalog: catalog });
for (const source of catalog.sources) {
  const document = bundle.documents.find((item) => item.id === source.id);
  if (source.resolution === "pending") {
    if (document)
      throw new Error(
        "Pending source is misrepresented as imported: " + source.id,
      );
    continue;
  }
  if (!document) throw new Error("Missing recovered document: " + source.id);
  if (source.gitBlob) {
    const raw = readFileSync(
      "data/imports/interview-2026-12-09/java/" + source.path,
    );
    const blob = createHash("sha1")
      .update("blob " + raw.length + "\0")
      .update(raw)
      .digest("hex");
    if (blob !== source.gitBlob) throw new Error("Recovered Git blob mismatch");
    const lines = raw.toString("utf8").match(/[^\n]*\n|[^\n]+$/g) || [];
    const body = source.retainedRanges
      .map((range) => lines.slice(range.start - 1, range.end).join(""))
      .join("");
    if (body !== document.markdown)
      throw new Error("Technical source text was lost");
  }
}
console.log(
  JSON.stringify({
    sourceEntries: catalog.sources.length,
    completeDocuments: bundle.documents.length,
    sections: bundle.documents.reduce(
      (sum, item) => sum + item.sections.length,
      0,
    ),
    technicalCharacters: bundle.documents.reduce(
      (sum, item) => sum + item.markdown.length,
      0,
    ),
    archivedImages: bundle.assets.length,
    pendingOriginals: catalog.sources
      .filter((item) => item.resolution === "pending")
      .map((item) => item.id),
    unresolvedDynamicFigures: catalog.sources.reduce(
      (sum, item) => sum + (item.unavailableFigures || 0),
      0,
    ),
    checksumsAndFullTextPreserved: true,
  }),
);
