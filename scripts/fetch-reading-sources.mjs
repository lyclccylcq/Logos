import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { createHash } from "node:crypto";
import registry from "../content/interview-2026-12/source-registry.json" with { type: "json" };
import linked from "../content/reading-library/linked-catalog.json" with { type: "json" };
const args = process.argv.slice(2);
if (!args.includes("--authorized-private-use"))
  throw new Error(
    "Confirm existing permission for private full-text use before fetching Java articles.",
  );
const index = args.indexOf("--destination");
const destination = resolve(
  index >= 0 ? args[index + 1] : "data/imports/interview-2026-12-09",
);
let fetched = 0;
const planned = [
  ...registry.documents.filter((s) => s.decision === "included"),
  ...linked.sources
    .filter((s) => s.gitBlob)
    .map((s) => ({ ...s, key: "java", blob: s.gitBlob })),
];
for (const source of planned) {
  const raw = execFileSync(
    "gh",
    ["api", "repos/" + source.repository + "/git/blobs/" + source.blob],
    { encoding: "utf8", maxBuffer: 2_000_000, timeout: 30_000 },
  );
  const blob = JSON.parse(raw),
    bytes = Buffer.from(blob.content, "base64");
  const sha = createHash("sha1")
    .update("blob " + bytes.length + "\0")
    .update(bytes)
    .digest("hex");
  if (sha !== source.blob)
    throw new Error("Source checksum mismatch: " + source.id);
  const path = join(destination, source.key, source.path);
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, bytes, { mode: 0o600 });
  fetched++;
}
console.log(JSON.stringify({ fetched, verified: true, destination }));
