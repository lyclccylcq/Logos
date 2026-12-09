import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { validateReadingBundle } from "../server/reading-library.mjs";
import { baseReadingCatalog as catalog } from "../server/reading-catalog.mjs";
const args = process.argv.slice(2),
  option = (key, fallback) =>
    args.includes(key) ? args[args.indexOf(key) + 1] : fallback;
const bundle = JSON.parse(
  readFileSync(
    option("--bundle", "data/library/repository-library.json"),
    "utf8",
  ),
);
validateReadingBundle(bundle);
const root = option("--source-dir", "data/imports/interview-2026-12-09");
let verified = 0;
for (const source of catalog.sources) {
  const raw = readFileSync(join(root, source.kind, source.path), "utf8");
  const actual = createHash("sha1")
    .update("blob " + Buffer.byteLength(raw) + "\0")
    .update(raw)
    .digest("hex");
  if (actual !== source.gitBlob)
    throw new Error("Original Git blob mismatch: " + source.id);
  const lines = raw.match(/[^\n]*\n|[^\n]+$/g) || [];
  const original = source.retainedRanges
    .map((range) => lines.slice(range.start - 1, range.end).join(""))
    .join("");
  const document = bundle.documents.find(
    (document) => document.id === source.id,
  );
  if (original !== document.markdown)
    throw new Error("Body changed: " + source.id);
  verified++;
}
console.log(
  JSON.stringify({
    verifiedSourceBlobs: verified,
    subjects: catalog.subjects.length,
    topics: catalog.topics.length,
    sections: catalog.sections.length,
    javaBasicsQuestions: catalog.sections.filter(
      (s) => s.sourceId === "j-basics",
    ).length,
    technicalCharacters: catalog.sources.reduce(
      (n, s) => n + s.retainedCharacters,
      0,
    ),
    archivedImages: bundle.assets.length,
    allRetainedTechnicalTextPreserved: true,
  }),
);
