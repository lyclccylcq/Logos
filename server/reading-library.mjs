import { studyDay } from "../shared/study.mjs";
import { readingTrack } from "../shared/reading-tracks.mjs";
import { additionalSubjects, communityLibrary } from "./community-library.mjs";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  handbookId,
  storedHandbooks,
  verifyHandbooks,
  withHandbooks,
} from "./handbooks.mjs";
import {
  androidReadingBundle,
  androidReadingCatalog,
} from "./android-library.mjs";
import {
  baseReadingCatalog,
  linkedReadingCatalog,
  combinedReadingCatalog as catalog,
} from "./reading-catalog.mjs";
import {
  foundationMetadata,
  foundationDocument,
  curriculumWithFoundations,
} from "./foundations.mjs";

const hash = (value) => createHash("sha256").update(value).digest("hex");
const sources = new Map(catalog.sources.map((source) => [source.id, source]));
const sections = new Map(
  catalog.sections.map((section) => [section.id, section]),
);
export const readingCatalog = catalog;
function check(condition, message) {
  if (!condition) throw new Error("Invalid reading library: " + message);
}
export function validateReadingBundle(
  bundle,
  { partial = false, sourceCatalog = baseReadingCatalog } = {},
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
export function importReadingBundle(
  database,
  bundle,
  {
    partial = false,
    sourceCatalog = baseReadingCatalog,
    updateMetadata = true,
  } = {},
) {
  if (bundle?.id === handbookId) {
    verifyHandbooks(bundle);
    sourceCatalog = bundle.catalog;
    partial = false;
    updateMetadata = false;
  }
  validateReadingBundle(bundle, { partial, sourceCatalog });
  database.exec("BEGIN IMMEDIATE");
  try {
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
    const assetStatement = database.prepare(
      "INSERT INTO reading_assets (id,url,mime,content,sha256) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET url=excluded.url,mime=excluded.mime,content=excluded.content,sha256=excluded.sha256",
    );
    for (const asset of bundle.assets) {
      const before = database
        .prepare("SELECT sha256,url,mime FROM reading_assets WHERE id=?")
        .get(asset.id);
      if (
        before?.sha256 === asset.sha256 &&
        before.url === asset.url &&
        before.mime === asset.mime
      )
        continue;
      assetStatement.run(
        asset.id,
        asset.url,
        asset.mime,
        Buffer.from(asset.base64, "base64"),
        asset.sha256,
      );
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
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
  return {
    documents: bundle.documents.length,
    sections: bundle.documents.reduce((n, d) => n + d.sections.length, 0),
    assets: bundle.assets.length,
  };
}
export function initializeReadingLibrary(
  database,
  {
    bundlePath = process.env.LOGOS_READING_BUNDLE ||
      resolve("data/library/repository-library.json"),
    androidImagesPath = process.env.LOGOS_ANDROID_IMAGES,
    handbookPath = process.env.LOGOS_HANDBOOK_BUNDLE,
  } = {},
) {
  database.exec(`CREATE TABLE IF NOT EXISTS reading_meta (id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_handbooks (id INTEGER PRIMARY KEY CHECK(id=1),content TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_documents (id TEXT PRIMARY KEY,content TEXT NOT NULL,version TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_sections (id TEXT PRIMARY KEY,document_id TEXT NOT NULL,markdown TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_notes (id TEXT PRIMARY KEY,content TEXT NOT NULL,version INTEGER NOT NULL,updated_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_progress (id TEXT PRIMARY KEY,completed INTEGER NOT NULL,updated_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS reading_assets (id TEXT PRIMARY KEY,url TEXT NOT NULL,mime TEXT NOT NULL,content BLOB NOT NULL,sha256 TEXT NOT NULL);`);
  const supplied =
    bundlePath && existsSync(bundlePath)
      ? JSON.parse(readFileSync(bundlePath, "utf8"))
      : null;
  if (supplied) validateReadingBundle(supplied);
  const sibling = bundlePath && resolve(bundlePath, "../android-images.json");
  const archive =
    androidImagesPath ?? (sibling && existsSync(sibling) ? sibling : "");
  const images = archive
    ? JSON.parse(readFileSync(archive, "utf8"))
    : undefined;
  const android = androidReadingBundle(images);
  if (images)
    validateReadingBundle(android, { sourceCatalog: androidReadingCatalog });
  importReadingBundle(database, supplied || publicReadingBundle(), {
    partial: !supplied,
  });
  importReadingBundle(database, android, {
    sourceCatalog: androidReadingCatalog,
    updateMetadata: false,
  });
  const linkedPath =
    process.env.LOGOS_LINKED_BUNDLE ??
    (bundlePath ? resolve(bundlePath, "../linked-readings.json") : "");
  if (linkedPath && existsSync(linkedPath)) {
    importReadingBundle(
      database,
      JSON.parse(readFileSync(linkedPath, "utf8")),
      {
        partial: true,
        sourceCatalog: linkedReadingCatalog,
        updateMetadata: false,
      },
    );
  }
  const siblingBook =
    bundlePath && resolve(bundlePath, "../interview-handbooks.json");
  const book =
    handbookPath ?? (siblingBook && existsSync(siblingBook) ? siblingBook : "");
  if (book) {
    const bundle = JSON.parse(readFileSync(book, "utf8"));
    check(bundle?.id === handbookId, "handbook identifier");
    importReadingBundle(database, bundle);
  }
}
export class ReadingConflict extends Error {
  constructor(note) {
    super("笔记已在其他页面更新，请先刷新后核对内容。");
    this.status = 409;
    this.note = note;
  }
}
// Created per personal database. Backfill only genuine completed readings from
// before the log was introduced. Later unmarks leave past days intact.
const initializedLogs = new WeakSet();
function readingLog(db) {
  if (!initializedLogs.has(db)) {
    db.exec(
      "CREATE TABLE IF NOT EXISTS reading_log (day TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY(day,id))",
    );
    db.exec(
      "INSERT OR IGNORE INTO reading_log SELECT date(updated_at/1000,'unixepoch','+8 hours'),id FROM reading_progress WHERE completed=1",
    );
    initializedLogs.add(db);
  }
  return db;
}
export function readingStore(database, { personal = () => database } = {}) {
  const base = withHandbooks(readingCatalog, storedHandbooks(database));
  const community = communityLibrary(database, base);
  let previous, compiled;
  const snapshot = () => {
    const active = community.current();
    if (active !== previous) {
      compiled = curriculumWithFoundations(active);
      previous = active;
    }
    return compiled;
  };
  const catalog = new Proxy(base, {
    get: (_, key) => community.current()[key],
  });
  const curriculum = new Proxy(curriculumWithFoundations(base), {
    get: (_, key) => snapshot()[key],
  });
  const sections = {
    has: (id) => snapshot().sections.some((s) => s.id === id),
    get: (id) => snapshot().sections.find((s) => s.id === id),
  };
  const sources = { get: (id) => snapshot().sources.find((s) => s.id === id) };
  const exists = (id) => sections.has(id) || Boolean(foundationDocument(id));
  const canonicalImage = (value) => {
    try {
      const url = new URL(value);
      url.pathname = url.pathname
        .split("/")
        .map((part) => encodeURIComponent(decodeURIComponent(part)))
        .join("/");
      return url.href;
    } catch {
      return "";
    }
  };
  const images = new Map(
    database
      .prepare("SELECT id,url FROM reading_assets")
      .all()
      .map((row) => [canonicalImage(row.url), row.id]),
  );
  const note = (id) => {
    const database = personal();
    check(exists(id), "note target");
    return (
      database
        .prepare(
          "SELECT content,version,updated_at AS updatedAt FROM reading_notes WHERE id=?",
        )
        .get(id) || { content: "", version: 0, updatedAt: null }
    );
  };
  return {
    hasSection: exists,
    classify: community.classify,
    catalog({ preview = false } = {}) {
      const available = new Set(
        database
          .prepare("SELECT id FROM reading_documents")
          .all()
          .map((row) => row.id),
      );
      return {
        ...curriculum,
        sources: catalog.sources.map((source) => ({
          ...source,
          available: available.has(source.id),
        })),
        ...(preview
          ? { categories: [...readingCatalog.subjects, ...additionalSubjects] }
          : {}),
        progress: preview
          ? []
          : personal()
              .prepare(
                "SELECT id,completed,updated_at AS updatedAt FROM reading_progress",
              )
              .all()
              .map((row) => ({ ...row, completed: Boolean(row.completed) })),
        assetCount: database
          .prepare("SELECT count(*) AS total FROM reading_assets")
          .get().total,
      };
    },
    section(id) {
      if (foundationDocument(id))
        return {
          ...foundationDocument(id),
          ...curriculum.foundations.find((item) => item.id === id),
        };
      const row = database
        .prepare("SELECT markdown FROM reading_sections WHERE id=?")
        .get(id);
      const meta = sections.get(id);
      return row && meta
        ? {
            ...meta,
            markdown: row.markdown,
            source: sources.get(meta.sourceId),
          }
        : null;
    },
    document(id) {
      const row = database
        .prepare("SELECT content FROM reading_documents WHERE id=?")
        .get(id);
      if (!row) return null;
      const document = JSON.parse(row.content);
      return {
        ...sources.get(id),
        sections: document.sections.map((section) => ({
          ...sections.get(section.id),
          markdown: section.markdown,
        })),
      };
    },
    search(query, subject, track) {
      const inScope = (item) =>
        (!subject || item.subjectId === subject) &&
        (!track || readingTrack(item) === track);
      const matches = new Set(
        database
          .prepare(
            "SELECT id FROM reading_sections WHERE instr(lower(markdown),lower(?))>0",
          )
          .all(query)
          .map((row) => row.id),
      );
      const results = curriculum.sections
        .filter(
          (section) =>
            inScope(section) &&
            (matches.has(section.id) ||
              section.notes?.some((note) =>
                [note.text, note.code].some((value) =>
                  value?.toLowerCase().includes(query.toLowerCase()),
                ),
              ) ||
              section.title.toLowerCase().includes(query.toLowerCase())),
        )
        .sort(
          (a, b) =>
            catalog.subjects.findIndex((s) => s.id === a.subjectId) -
              catalog.subjects.findIndex((s) => s.id === b.subjectId) ||
            a.sequence - b.sequence,
        )
        .map((section) => ({
          ...section,
          sourceTitle: sources.get(section.sourceId).title,
        }));
      const foundations = foundationMetadata
        .filter(
          (item) =>
            inScope(item) &&
            foundationDocument(item.id)
              .markdown.toLowerCase()
              .includes(query.toLowerCase()),
        )
        .map((item) => ({
          ...item,
          sequence: 0,
          sourceTitle: "基础课程 · 概念与示例",
        }));
      return [...foundations, ...results].slice(0, 100);
    },
    asset(id) {
      return /^[a-f0-9]{64}$/.test(id)
        ? database
            .prepare(
              "SELECT mime,content,sha256 FROM reading_assets WHERE id=?",
            )
            .get(id)
        : null;
    },
    image(url) {
      let id = images.get(canonicalImage(url));
      if (!id) {
        for (const row of database
          .prepare("SELECT id,url FROM reading_assets")
          .all())
          images.set(canonicalImage(row.url), row.id);
        id = images.get(canonicalImage(url));
      }
      return id
        ? database
            .prepare(
              "SELECT mime,content,sha256 FROM reading_assets WHERE id=?",
            )
            .get(id)
        : null;
    },
    note,
    saveNote(id, content, version) {
      const database = personal();
      check(exists(id), "note target");
      database.exec("BEGIN IMMEDIATE");
      try {
        const before = note(id);
        if (before.content === content) {
          database.exec("COMMIT");
          return before;
        }
        if (before.version !== version) throw new ReadingConflict(before);
        const next = { content, version: version + 1, updatedAt: Date.now() };
        database
          .prepare(
            "INSERT INTO reading_notes (id,content,version,updated_at) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content,version=excluded.version,updated_at=excluded.updated_at",
          )
          .run(id, content, next.version, next.updatedAt);
        database.exec("COMMIT");
        return next;
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
    activity() {
      return readingLog(personal())
        .prepare("SELECT day,id FROM reading_log ORDER BY day,id")
        .all();
    },
    complete(id, value, now = Date.now()) {
      const database = personal();
      check(exists(id), "progress target");
      readingLog(database);
      database.exec("BEGIN IMMEDIATE");
      try {
        const changed = database
          .prepare(
            "INSERT INTO reading_progress (id,completed,updated_at) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET completed=excluded.completed,updated_at=excluded.updated_at WHERE reading_progress.completed<>excluded.completed",
          )
          .run(id, value ? 1 : 0, now);
        if (changed.changes) {
          database
            .prepare(
              value
                ? "INSERT OR IGNORE INTO reading_log(day,id) VALUES(?,?)"
                : "DELETE FROM reading_log WHERE day=? AND id=?",
            )
            .run(studyDay(now), id);
        }
        database.exec("COMMIT");
        return { id, completed: value };
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
    export() {
      return {
        activity: this.activity(),
        version: catalog.version,
        catalog: snapshot(),
        foundations: foundationMetadata.map((item) =>
          foundationDocument(item.id),
        ),
        documents: database
          .prepare("SELECT content FROM reading_documents")
          .all()
          .map((row) => JSON.parse(row.content)),
        notes: personal()
          .prepare(
            "SELECT id,content,version,updated_at AS updatedAt FROM reading_notes",
          )
          .all(),
        progress: personal()
          .prepare(
            "SELECT id,completed,updated_at AS updatedAt FROM reading_progress",
          )
          .all(),
      };
    },
  };
}
