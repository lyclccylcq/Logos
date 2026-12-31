import { withBundleFile } from "./bundle-file.mjs";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { handbookId, verifyHandbooks } from "./handbooks.mjs";
import { javaUpId, verifyJavaUp } from "./javaup.mjs";
import { practicalBundle, practicalCatalog } from "./practical-interviews.mjs";
import {
  androidReadingBundle,
  androidReadingCatalog,
} from "./android-library.mjs";
import {
  baseReadingCatalog,
  linkedReadingCatalog,
  combinedReadingCatalog as catalog,
} from "./reading-catalog.mjs";
import { initializeReadingTables } from "./storage/schema.mjs";
import { transaction } from "./storage/transaction.mjs";

const hash = (value) => createHash("sha256").update(value).digest("hex");
const sections = new Map(
  catalog.sections.map((section) => [section.id, section]),
);
function check(condition, message) {
  if (!condition) throw new Error("Invalid reading library: " + message);
}
export function validateReadingBundle(bundle, options) {
  return validateAndVisit(bundle, options);
}

function validateAndVisit(
  bundle,
  { partial = false, sourceCatalog = baseReadingCatalog } = {},
  visit,
) {
  const catalog = sourceCatalog;
  const sources = new Map(catalog.sources.map((item) => [item.id, item]));
  const sections = new Map(catalog.sections.map((item) => [item.id, item]));
  check(
    bundle?.id === catalog.id && bundle.version === catalog.version,
    "version",
  );
  check(
    bundle.catalogSha256 === hash(JSON.stringify(catalog)),
    "catalog checksum",
  );
  check(
    Array.isArray(bundle.documents) && bundle.documents.length <= sources.size,
    "documents",
  );
  const seen = new Set();
  for (const document of bundle.documents) {
    const source = sources.get(document.id);
    check(source && !seen.has(document.id), "document identifier");
    seen.add(document.id);
    check(
      document.rawSha256 === source.sha256 &&
        document.bodySha256 === source.bodySha256,
      "source checksum",
    );
    check(
      typeof document.markdown === "string" &&
        hash(document.markdown) === source.bodySha256,
      "document body",
    );
    check(
      Array.isArray(document.sections) &&
        document.sections.length === source.sectionIds.length,
      "section coverage",
    );
    check(
      document.sections.map((section) => section.id).join("\0") ===
        source.sectionIds.join("\0"),
      "source section order",
    );
    check(
      document.sections.map((section) => section.markdown).join("") ===
        document.markdown,
      "complete body coverage",
    );
    for (const section of document.sections)
      check(
        typeof section.markdown === "string" &&
          hash(section.markdown) === sections.get(section.id)?.sha256,
        "section checksum",
      );
  }
  check(partial || seen.size === sources.size, "missing source documents");
  check(Array.isArray(bundle.assets) && bundle.assets.length <= 2000, "assets");
  for (const asset of bundle.assets) {
    check(
      /^[a-f0-9]{64}$/.test(asset.id) &&
        ["image/png", "image/jpeg", "image/gif", "image/webp"].includes(
          asset.mime,
        ),
      "asset metadata",
    );
    const buffer = Buffer.from(asset.base64, "base64");
    check(
      buffer.length <= 8_000_000 &&
        hash(buffer) === asset.sha256 &&
        hash(asset.url) === asset.id,
      "asset bytes",
    );
    const signature =
      asset.mime === "image/png"
        ? buffer
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        : asset.mime === "image/jpeg"
          ? buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255
          : asset.mime === "image/gif"
            ? /^GIF8[79]a/.test(buffer.subarray(0, 6).toString())
            : buffer.subarray(0, 4).toString() === "RIFF" &&
              buffer.subarray(8, 12).toString() === "WEBP";
    check(signature, "asset format");
    visit?.(asset, buffer);
  }
  return true;
}
export function publicReadingBundle() {
  const documents = [];
  for (const source of catalog.sources.filter(
    (source) => source.kind === "ai",
  )) {
    const raw = readFileSync(
      new URL(
        "../content/reading-library/sources/" + source.id + ".md",
        import.meta.url,
      ),
      "utf8",
    );
    check(hash(raw) === source.sha256, "bundled licensed source");
    const lines = raw.match(/[^\n]*\n|[^\n]+$/g) || [];
    const parts = source.sectionIds.map((id) => {
      const meta = sections.get(id);
      return {
        id,
        markdown: lines.slice(meta.startLine - 1, meta.endLine).join(""),
      };
    });
    documents.push({
      id: source.id,
      rawSha256: source.sha256,
      bodySha256: source.bodySha256,
      markdown: parts.map((p) => p.markdown).join(""),
      sections: parts,
    });
  }
  return {
    id: baseReadingCatalog.id,
    version: baseReadingCatalog.version,
    catalogSha256: hash(JSON.stringify(baseReadingCatalog)),
    documents,
    assets: [],
  };
}
export function importReadingBundle(database, bundle, options) {
  return transaction(database, () => writeBundle(database, bundle, options));
}

function writeBundle(
  database,
  bundle,
  {
    partial = false,
    sourceCatalog = baseReadingCatalog,
    updateMetadata = true,
  } = {},
) {
  if (bundle?.id === handbookId || bundle?.id === javaUpId) {
    if (bundle.id === javaUpId) verifyJavaUp(bundle);
    else verifyHandbooks(bundle);
    sourceCatalog = bundle.catalog;
    partial = false;
    updateMetadata = false;
  }
  const assetStatement = database.prepare(
    "INSERT INTO reading_assets (id,url,mime,content,sha256) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET url=excluded.url,mime=excluded.mime,content=excluded.content,sha256=excluded.sha256",
  );
  validateAndVisit(bundle, { partial, sourceCatalog }, (asset, buffer) => {
    const before = database
      .prepare("SELECT sha256,url,mime FROM reading_assets WHERE id=?")
      .get(asset.id);
    if (
      before?.sha256 === asset.sha256 &&
      before.url === asset.url &&
      before.mime === asset.mime
    )
      return;
    assetStatement.run(asset.id, asset.url, asset.mime, buffer, asset.sha256);
  });
  if (bundle.id === javaUpId) {
    database.exec(
      "CREATE TABLE IF NOT EXISTS reading_javaup (id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL)",
    );
    database
      .prepare(
        `INSERT INTO reading_javaup(id,content) VALUES(1,?)
        ON CONFLICT(id) DO UPDATE SET content=excluded.content WHERE content<>excluded.content`,
      )
      .run(JSON.stringify(sourceCatalog));
  }
  if (bundle.id === handbookId) {
    database
      .prepare(
        `INSERT INTO reading_handbooks(id,content) VALUES(1,?)
         ON CONFLICT(id) DO UPDATE SET content=excluded.content
         WHERE content<>excluded.content`,
      )
      .run(JSON.stringify(sourceCatalog));
  }
  const sourceStatement = database.prepare(
    "INSERT INTO reading_documents (id,content,version) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content,version=excluded.version",
  );
  const sectionStatement = database.prepare(
    "INSERT INTO reading_sections (id,document_id,markdown) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET document_id=excluded.document_id,markdown=excluded.markdown",
  );
  for (const document of bundle.documents) {
    const serialized = JSON.stringify(document);
    if (
      database
        .prepare("SELECT content FROM reading_documents WHERE id=?")
        .get(document.id)?.content === serialized
    )
      continue;
    sourceStatement.run(document.id, serialized, bundle.version);
    for (const section of document.sections)
      sectionStatement.run(section.id, document.id, section.markdown);
  }
  const oldMeta = database
    .prepare("SELECT content FROM reading_meta WHERE id=1")
    .get();
  if (
    updateMetadata &&
    (!oldMeta ||
      JSON.parse(oldMeta.content).catalogSha256 !== bundle.catalogSha256)
  )
    database
      .prepare(
        "INSERT INTO reading_meta (id,content) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content",
      )
      .run(
        JSON.stringify({
          version: catalog.version,
          catalogSha256: bundle.catalogSha256,
          updatedAt: Date.now(),
        }),
      );
  return {
    documents: bundle.documents.length,
    sections: bundle.documents.reduce((n, d) => n + d.sections.length, 0),
    assets: bundle.assets.length,
  };
}
// Read and validate one package at a time to bound peak memory. A missing
// or damaged final package rolls back the whole batch, including its schema.
export function initializeReadingLibrary(database, options) {
  return transaction(database, () => initializeBatch(database, options));
}

function initializeBatch(
  database,
  {
    bundlePath = process.env.LOGOS_READING_BUNDLE ||
      resolve("data/library/repository-library.json"),
    linkedPath = process.env.LOGOS_LINKED_BUNDLE ??
      (bundlePath ? resolve(bundlePath, "../linked-readings.json") : ""),
    androidImagesPath = process.env.LOGOS_ANDROID_IMAGES,
    handbookPath = process.env.LOGOS_HANDBOOK_BUNDLE,
    javaUpPath = process.env.LOGOS_JAVAUP_BUNDLE,
  } = {},
) {
  database.exec(`CREATE TABLE IF NOT EXISTS reading_meta (id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_handbooks (id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_documents (id TEXT PRIMARY KEY,content TEXT NOT NULL,version TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_sections (id TEXT PRIMARY KEY,document_id TEXT NOT NULL,markdown TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_assets (id TEXT PRIMARY KEY,url TEXT NOT NULL,mime TEXT NOT NULL,content BLOB NOT NULL,sha256 TEXT NOT NULL);`);
  initializeReadingTables(database);
  if (bundlePath && existsSync(bundlePath))
    withBundleFile(bundlePath, (bundle) => writeBundle(database, bundle));
  else writeBundle(database, publicReadingBundle(), { partial: true });
  const sibling = bundlePath && resolve(bundlePath, "../android-images.json");
  const archive =
    androidImagesPath ?? (sibling && existsSync(sibling) ? sibling : "");
  const images = archive
    ? JSON.parse(readFileSync(archive, "utf8"))
    : undefined;
  const android = androidReadingBundle(images);
  writeBundle(database, android, {
    sourceCatalog: androidReadingCatalog,
    updateMetadata: false,
  });
  writeBundle(database, practicalBundle, {
    sourceCatalog: practicalCatalog,
    updateMetadata: false,
  });
  if (linkedPath && existsSync(linkedPath)) {
    withBundleFile(linkedPath, (bundle) =>
      writeBundle(database, bundle, {
        partial: true,
        sourceCatalog: linkedReadingCatalog,
        updateMetadata: false,
      }),
    );
  }
  const siblingBook =
    bundlePath && resolve(bundlePath, "../interview-handbooks.json");
  const book =
    handbookPath ?? (siblingBook && existsSync(siblingBook) ? siblingBook : "");
  if (book) {
    withBundleFile(book, (bundle) => {
      check(bundle?.id === handbookId, "handbook identifier");
      writeBundle(database, bundle);
    });
  }
  // Explicit opt-in. A checkout with no authorized bundle never advertises it.
  if (javaUpPath) {
    withBundleFile(javaUpPath, (bundle) => {
      check(bundle?.id === javaUpId, "JavaUp identifier");
      writeBundle(database, bundle);
    });
  }
}
