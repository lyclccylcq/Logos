import { createHash } from "node:crypto";

export const handbookId = "interview-handbooks";
// Only the digest is public. The private catalog pins each document, section,
// asset and source location. Never trust a checksum supplied by the file itself.
export const handbookDigest =
  "92af68378611ecceaa4bfc4fdf632e3f7d3148af1505578b75b72e87c245f066";
const digest = (value) => createHash("sha256").update(value).digest("hex");

export function verifyHandbooks(bundle, expected = handbookDigest) {
  const { catalog, assets } = bundle;
  if (
    catalog?.id !== handbookId ||
    digest(JSON.stringify(catalog)) !== expected ||
    !Array.isArray(assets) ||
    assets.length !== catalog.images.length ||
    assets.some((a, i) => {
      const pin = catalog.images[i];
      return a.id !== pin.id || a.sha256 !== pin.sha256 || a.mime !== pin.mime;
    })
  )
    throw new Error("Invalid interview handbook catalog or image manifest");
}

export function withHandbooks(base, extra) {
  if (!extra) return base;
  const result = { ...base };
  for (const key of ["subjects", "sources", "topics", "coverage", "series"])
    result[key] = [...base[key], ...extra[key]];
  // Preserve existing topic order within each stage, then append the reviewed
  // material in plan order. communityLibrary rebuilds links on copies.
  result.sections = [
    ...base.sections,
    ...extra.sections.map((section, index) => ({
      ...section,
      sequence: base.sections.length + index + 1,
    })),
  ];
  return result;
}

export function storedHandbooks(database) {
  const row = database
    .prepare("SELECT content FROM reading_handbooks WHERE id=1")
    .get();
  if (!row) return null;
  if (digest(row.content) !== handbookDigest)
    throw new Error("Unexpected interview handbook catalog in database");
  return JSON.parse(row.content);
}
