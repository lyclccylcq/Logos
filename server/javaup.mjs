import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const javaUpId = "javaup";
export const javaUpDigest =
  "17a5855a99029b16cf4c8871bdc2e56998b70d4bf5bae43b10f16ca5f8b0c61a";
const license = readFileSync(
  new URL("../content/reading-library/javaup/LICENSE", import.meta.url),
  "utf8",
);
const digest = (value) => createHash("sha256").update(value).digest("hex");

export function verifyJavaUp(bundle) {
  const { catalog, assets } = bundle;
  if (
    catalog?.id !== javaUpId ||
    digest(JSON.stringify(catalog)) !== javaUpDigest ||
    !Array.isArray(assets) ||
    assets.length !== catalog.images.length ||
    assets.some(({ id, url, mime, sha256 }, i) => {
      const pin = catalog.images[i];
      return (
        pin.id !== id ||
        pin.url !== url ||
        pin.mime !== mime ||
        pin.sha256 !== sha256
      );
    })
  )
    throw new Error("Invalid JavaUp catalog or image manifest");
}

export function withJavaUp(base, database) {
  if (
    !database
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='reading_javaup'",
      )
      .get()
  )
    return base;
  const row = database
    .prepare("SELECT content FROM reading_javaup WHERE id=1")
    .get();
  if (!row || digest(row.content) !== javaUpDigest)
    throw new Error("Unexpected JavaUp catalog in database");
  const extra = JSON.parse(row.content);
  const combined = { ...base, javaUpPrimary: true };
  for (const key of ["sources", "sections", "topics", "series", "coverage"])
    combined[key] = [...extra[key], ...base[key]];
  return combined;
}

// Include the license only when reading a document, never 495 times in the index.
export const withLicense = (source) =>
  source?.kind === "javaup" ? { ...source, license } : source;
