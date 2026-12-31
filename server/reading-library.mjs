import { createHash } from "node:crypto";
import { handbookExample } from "../content/foundations/handbook-examples.mjs";
import { articleGuide } from "../content/foundations/article-guides.mjs";
import { handbookGuide } from "../content/foundations/handbook-guides.mjs";
import { handbookTransfer } from "../content/foundations/handbook-transfer.mjs";
import { studyDay } from "../shared/study.mjs";
import {
  javaUpGuides,
  readingGuide,
  interviewBridge,
} from "./javaup-guides.mjs";
import { primaryLibrary, inSearch } from "./primary-library.mjs";
import { communityLibrary } from "./community-library.mjs";
import { studyLinks } from "./question-bridges.mjs";
import { withPracticalInterviews } from "./practical-interviews.mjs";
import { storedHandbooks, withHandbooks } from "./handbooks.mjs";
import { withJavaUp, withLicense } from "./javaup.mjs";
import { combinedReadingCatalog as readingCatalog } from "./reading-catalog.mjs";
import { transaction } from "./storage/transaction.mjs";
import { readingNotes } from "./storage/versioned-text.mjs";
import {
  foundationDocument,
  curriculumWithFoundations,
} from "./foundations.mjs";

export { readingCatalog };
export { ReadingConflict } from "./storage/versioned-text.mjs";
export {
  initializeReadingLibrary,
  importReadingBundle,
  publicReadingBundle,
  validateReadingBundle,
} from "./reading-bundles.mjs";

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

function canonicalImage(value) {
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
}

export function readingStore(database, { personal = () => database } = {}) {
  const base = withJavaUp(
    withPracticalInterviews(
      withHandbooks(readingCatalog, storedHandbooks(database)),
    ),
    database,
  );
  const community = communityLibrary(database, base);
  // Rebuild all indexes together when an article is published or reclassified.
  // Each operation sees one generation, including links through foundations.
  let previous, compiled;
  const snapshot = () => {
    const active = community.current();
    if (active !== previous) {
      const available = new Set(
        database
          .prepare("SELECT id FROM reading_documents")
          .all()
          .map((row) => row.id),
      );
      const curriculum = curriculumWithFoundations(active, available);
      const catalog = primaryLibrary(curriculum, available);
      const byId = (items) => new Map(items.map((item) => [item.id, item]));
      const links = studyLinks(
        curriculum,
        available,
        (id) =>
          database
            .prepare("SELECT markdown FROM reading_sections WHERE id=?")
            .get(id)?.markdown,
      );
      const primary = catalog.javaUpPrimary
        ? javaUpGuides(curriculum, links, available)
        : null;
      const metadata = {
        ...(primary && { interviews: primary.interviews }),
        ...catalog,
        sources: catalog.sources.map((source) => ({
          ...source,
          available: available.has(source.id),
        })),
        assetCount: database
          .prepare("SELECT count(*) AS total FROM reading_assets")
          .get().total,
      };
      const revision = createHash("sha256")
        .update(JSON.stringify([metadata, community.categories]))
        .digest("hex");
      compiled = {
        catalog,
        metadata,
        revision,
        links,
        primary,
        sections: byId(catalog.sections),
        sources: byId(catalog.sources),
        foundations: byId(catalog.foundations),
        subjectOrder: new Map(catalog.subjects.map((s, i) => [s.id, i])),
        images: new Map(
          database
            .prepare("SELECT id,url FROM reading_assets")
            .all()
            .map((row) => [canonicalImage(row.url), row.id]),
        ),
      };
      previous = active;
    }
    return compiled;
  };
  const exists = (id) => {
    const { sections, foundations } = snapshot();
    return sections.has(id) || foundations.has(id);
  };

  return {
    community,
    javaUpPrimary: base.javaUpPrimary,
    hasSection: exists,
    classify: community.classify,
    catalog({
      preview = false,
      includeCategories = false,
      since,
      metadataOnly = false,
    } = {}) {
      const { metadata, revision: catalogRevision } = snapshot();
      const progress =
        preview || metadataOnly
          ? []
          : personal()
              .prepare(
                "SELECT id,completed,updated_at AS updatedAt FROM reading_progress",
              )
              .all()
              .map((row) => ({ ...row, completed: Boolean(row.completed) }));
      if (since === catalogRevision) return { catalogRevision, progress };
      return {
        ...metadata,
        catalogRevision,
        ...(preview || includeCategories
          ? { categories: community.categories }
          : {}),
        ...(!metadataOnly && { progress }),
      };
    },
    section(id) {
      const { sections, sources, foundations, links, primary } = snapshot();
      if (foundations.has(id))
        return {
          ...foundationDocument(id),
          ...foundations.get(id),
          relatedQuestions: links.related.get(id),
          relatedPractice: links.relatedPractice.get(id),
          relatedHandbooks: links.handbooks.get(id),
          relatedArticles: links.articles.get(id),
          javaUp: links.javaUp.get(id),
        };
      const row = database
        .prepare("SELECT markdown FROM reading_sections WHERE id=?")
        .get(id);
      const meta = sections.get(id);
      if (row && meta?.shelf === "main")
        return {
          ...meta,
          markdown: row.markdown,
          source: withLicense(sources.get(meta.sourceId)),
          pathGuide: readingGuide(primary.guides.get(id), row.markdown),
        };
      if (row && meta?.shelf === "interview")
        return {
          ...meta,
          markdown: row.markdown,
          source: withLicense(sources.get(meta.sourceId)),
          bridge: interviewBridge(id, links.forward.get(id), primary.reverse),
        };
      const guide = meta && handbookGuide(meta);
      const preparation =
        meta?.preparation || links.byArticle.get(id)?.preparation;
      const basis = guide?.foundationId || preparation?.id;
      const lesson = basis && !meta.pending ? foundationDocument(basis) : null;
      return row && meta
        ? {
            ...meta,
            markdown: row.markdown,
            source: withLicense(sources.get(meta.sourceId)),
            bridge: links.forward.get(id),
            relatedQuestions: links.related.get(
              meta.kind === "javaup" ? basis : id,
            ),
            example: handbookExample(meta, sources.get(meta.sourceId)),
            guide,
            preparation,
            oral: lesson?.oral,
            // A linked article is not itself the source of an interview.
            interviewLesson:
              lesson?.interview ||
              links.relatedPractice.get(basis)?.some((q) => q.original)
                ? basis
                : undefined,
            transfer:
              links.byArticle.get(id)?.transfer || handbookTransfer(meta),
            introduction: meta.pending ? undefined : articleGuide(meta),
          }
        : null;
    },
    document(id) {
      const row = database
        .prepare("SELECT content FROM reading_documents WHERE id=?")
        .get(id);
      if (!row) return null;
      const { sources, sections } = snapshot();
      const document = JSON.parse(row.content);
      return {
        ...withLicense(sources.get(id)),
        sections: document.sections.map((section) => ({
          ...sections.get(section.id),
          markdown: section.markdown,
        })),
      };
    },
    search(query, subject, track) {
      const { catalog, sources, subjectOrder, links, primary } = snapshot();
      const normalized = query.toLowerCase();
      const matches = new Set(
        database
          .prepare(
            "SELECT id FROM reading_sections WHERE instr(lower(markdown),lower(?))>0",
          )
          .all(query)
          .map((row) => row.id),
      );
      const matchesGuide = (guide) =>
        guide &&
        [guide.title, guide.definition, guide.usage].some((value) =>
          value?.toLowerCase().includes(normalized),
        );
      const matchesBridge = (bridge) =>
        bridge &&
        ([bridge.label, bridge.prompt, bridge.check].some((text) =>
          text?.toLowerCase().includes(normalized),
        ) ||
          bridge.worked?.some((text) =>
            text.toLowerCase().includes(normalized),
          ) ||
          bridge.parts?.some(matchesBridge));
      const results = catalog.sections
        .filter(
          (section) =>
            inSearch(section, track) &&
            (!subject || section.subjectId === subject) &&
            (matches.has(section.id) ||
              (track !== "javaup" &&
                primary?.guides
                  .get(section.id)
                  ?.guide.interview?.question.toLowerCase()
                  .includes(normalized)) ||
              matchesBridge(links.forward.get(section.id)) ||
              links.byArticle
                .get(section.id)
                ?.transfer?.slice(0, 3)
                .some((text) => text.toLowerCase().includes(normalized)) ||
              handbookTransfer(section)?.some((text) =>
                text.toLowerCase().includes(normalized),
              ) ||
              section.chapter?.toLowerCase().includes(normalized) ||
              (!section.pending &&
                matchesGuide(
                  handbookGuide(section) || articleGuide(section),
                )) ||
              section.originalTitle?.toLowerCase().includes(normalized) ||
              section.notes?.some((note) =>
                [
                  note.kind,
                  note.text,
                  note.check,
                  note.code,
                  ...(note.matrix?.flat() || []),
                ].some((value) => value?.toLowerCase().includes(normalized)),
              ) ||
              section.title.toLowerCase().includes(normalized)),
        )
        .sort(
          (a, b) =>
            subjectOrder.get(a.subjectId) - subjectOrder.get(b.subjectId) ||
            a.sequence - b.sequence,
        )
        .map((section) => ({
          ...section,
          sourceTitle: sources.get(section.sourceId).title,
        }));
      const foundations = catalog.foundations
        .filter(
          (item) =>
            inSearch(item, track) &&
            (!subject || item.subjectId === subject) &&
            (item.chapter?.toLowerCase().includes(normalized) ||
              item.concepts.some(
                ({ term, definition }) =>
                  term.toLowerCase().includes(normalized) ||
                  definition.toLowerCase().includes(normalized),
              ) ||
              foundationDocument(item.id).oral.some((text) =>
                text.toLowerCase().includes(normalized),
              ) ||
              foundationDocument(item.id)
                .interview?.question.toLowerCase()
                .includes(normalized) ||
              foundationDocument(item.id)
                .transfer?.slice(0, 3)
                .some((text) => text.toLowerCase().includes(normalized)) ||
              foundationDocument(item.id).stops?.some((stop) =>
                stop.some((value) => value.toLowerCase().includes(normalized)),
              ) ||
              Object.values(foundationDocument(item.id).firstPass || {}).some(
                (value) => value.toLowerCase().includes(normalized),
              ) ||
              foundationDocument(item.id)
                .checkpoint?.scenario.toLowerCase()
                .includes(normalized) ||
              foundationDocument(item.id)
                .checkpoint?.title.toLowerCase()
                .includes(normalized) ||
              foundationDocument(item.id)
                .markdown.toLowerCase()
                .includes(normalized)),
        )
        .map((item) => ({
          ...item,
          sequence: 0,
          sourceTitle: "基础课程 · 原理与用法",
        }));
      // Prefer the named lesson, chapter or operation to an incidental mention.
      const rank = (item) =>
        !normalized
          ? 0
          : item.title.toLowerCase().includes(normalized)
            ? 0
            : item.chapter?.toLowerCase().includes(normalized)
              ? 1
              : item.concepts?.some(
                    ({ term }) => term.toLowerCase() === normalized,
                  )
                ? 2
                : 3;
      return [...foundations, ...results]
        .sort(
          (a, b) =>
            rank(a) - rank(b) ||
            Number(b.kind === "javaup") - Number(a.kind === "javaup"),
        )
        .slice(
          0,
          ["javaup", "supplement", "archive"].includes(track) ? undefined : 100,
        );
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
      const id = snapshot().images.get(canonicalImage(url));
      return id
        ? database
            .prepare(
              "SELECT mime,content,sha256 FROM reading_assets WHERE id=?",
            )
            .get(id)
        : null;
    },
    note(id) {
      if (!exists(id)) throw new Error("Invalid reading library: note target");
      return readingNotes.read(personal(), id);
    },
    saveNote(id, content, version) {
      if (!exists(id)) throw new Error("Invalid reading library: note target");
      return readingNotes.save(personal(), id, content, version);
    },
    activity() {
      return readingLog(personal())
        .prepare("SELECT day,id FROM reading_log ORDER BY day,id")
        .all();
    },
    complete(id, value, now = Date.now()) {
      const database = personal();
      if (!exists(id))
        throw new Error("Invalid reading library: progress target");
      readingLog(database);
      return transaction(database, () => {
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
        return { id, completed: value };
      });
    },
    export() {
      const { catalog } = snapshot();
      return {
        activity: this.activity(),
        version: catalog.version,
        catalog,
        foundations: catalog.foundations.map((item) =>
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
