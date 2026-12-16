// Independently reconcile upstream trees, original bytes and the active catalog.
// This checks source coverage, not whether a topic is pedagogically complete.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { unified } from "unified";
import parse from "remark-parse";
import gfm from "remark-gfm";
import {
  baseReadingCatalog as base,
  linkedReadingCatalog as linked,
  combinedReadingCatalog as catalog,
} from "../server/reading-catalog.mjs";
import { foundationMetadata } from "../server/foundations.mjs";
import {
  androidReadingBundle,
  androidReadingCatalog,
} from "../server/android-library.mjs";
import { validateReadingBundle } from "../server/reading-library.mjs";
import { initialWorkspace } from "../server/seed.mjs";
import { mergeKnowledgePack } from "../server/knowledge-import.mjs";
import { repositoryKnowledgePack } from "../content/interview-2026-12/index.mjs";

const args = process.argv.slice(2);
const option = (key, fallback) =>
  args.includes(key) ? args[args.indexOf(key) + 1] : fallback;
const input = resolve(
  option("--source-dir", "data/imports/interview-2026-12-09"),
);
const snapshots = JSON.parse(
  readFileSync(
    option(
      "--snapshots",
      "content/reading-library/audit/source-snapshots-2026-12-09.json",
    ),
    "utf8",
  ),
);
const baseBundle = JSON.parse(
  readFileSync(
    option("--bundle", "data/library/repository-library.json"),
    "utf8",
  ),
);
const supplement = JSON.parse(
  readFileSync(
    option("--linked-bundle", "data/library/linked-readings.json"),
    "utf8",
  ),
);
validateReadingBundle(baseBundle);
validateReadingBundle(supplement, { partial: true, sourceCatalog: linked });
const android = androidReadingBundle();
validateReadingBundle(android, { sourceCatalog: androidReadingCatalog });
const documents = [
  ...baseBundle.documents,
  ...supplement.documents,
  ...android.documents,
];
const androidSnapshots = androidReadingCatalog.sources.filter((s) => s.gitBlob);
const interviewArticles = androidReadingCatalog.sources.filter(
  (s) => s.kind === "interview",
);
const blob = (bytes) =>
  createHash("sha1")
    .update("blob " + bytes.length + "\0")
    .update(bytes)
    .digest("hex");
const sourceByBlob = new Map(
  catalog.sources.filter((s) => s.gitBlob).map((s) => [s.gitBlob, s]),
);
function pinnedFile(repository, file) {
  let bytes = readFileSync(resolve(input, repository.key, file.path));
  const normalizedExtraFinalNewline =
    blob(bytes) !== file.sha &&
    bytes.at(-1) === 10 &&
    blob(bytes.subarray(0, -1)) === file.sha;
  if (normalizedExtraFinalNewline) bytes = bytes.subarray(0, -1);
  assert.equal(
    blob(bytes),
    file.sha,
    "Upstream Git blob mismatch: " + file.path,
  );
  assert.equal(bytes.length, file.size, "Upstream byte count: " + file.path);
  return { bytes, normalizedExtraFinalNewline };
}
const repositories = snapshots.repositories.map((repository) => {
  assert.equal(repository.truncated, false, "Upstream tree must be complete");
  const technical = repository.files.filter((file) =>
    repository.key === "ai"
      ? /\.md$/.test(file.path) && file.path !== "README.md"
      : /^docs\/.*\.md$/.test(file.path),
  );
  const files = technical.map((file) => {
    const source = sourceByBlob.get(file.sha);
    assert.ok(source, "Technical file omitted from catalog: " + file.path);
    const document = documents.find((d) => d.id === source.id);
    assert.ok(document, "Technical file has no archived body: " + file.path);
    const { bytes, normalizedExtraFinalNewline } = pinnedFile(repository, file);
    const lines = bytes.toString("utf8").match(/[^\n]*\n|[^\n]+$/g) || [];
    const retained = source.retainedRanges
      .map((r) => lines.slice(r.start - 1, r.end).join(""))
      .join("");
    assert.equal(retained, document.markdown, "Source text lost: " + source.id);
    const covered = new Uint8Array(lines.length);
    for (const range of [...source.retainedRanges, ...source.excludedRanges]) {
      assert.ok(
        range.start >= 1 &&
          range.end <= lines.length &&
          range.end >= range.start,
        "Invalid source line range: " + source.id,
      );
      for (let n = range.start - 1; n < range.end; n++) covered[n]++;
    }
    assert.ok(
      covered.every((n) => n === 1),
      "Unaccounted or overlapping original lines: " + source.id,
    );
    return {
      path: file.path,
      sourceId: source.id,
      gitBlob: file.sha,
      originalBytes: bytes.length,
      rawLines: lines.length,
      retainedCharacters: source.retainedCharacters,
      excludedRanges: source.excludedRanges,
      normalizedExtraFinalNewline,
    };
  });
  for (const file of repository.files.filter((f) =>
    ["README.md", "_sidebar.md"].includes(f.path),
  ))
    pinnedFile(repository, file);
  return {
    repository: repository.repository,
    commit: repository.commit,
    technicalFiles: files.length,
    allFilesHaveVerifiedOriginals: true,
    files,
  };
});
const categories = catalog.subjects.map((subject) => {
  const sections = catalog.sections.filter((s) => s.subjectId === subject.id);
  const originals = sections.filter((s) => s.kind !== "interview");
  const interviews = sections.filter((s) => s.kind === "interview");
  const foundations = foundationMetadata.filter(
    (s) => s.subjectId === subject.id,
  );
  return {
    id: subject.id,
    title: subject.title,
    sourceIds: [...new Set(sections.map((s) => s.sourceId))],
    pendingSourceIds: catalog.sources
      .filter((s) => s.subjectId === subject.id && s.resolution === "pending")
      .map((s) => s.id),
    originalSections: originals.length,
    originalCharacters: originals.reduce((n, s) => n + s.characters, 0),
    interviewSections: interviews.length,
    interviewCharacters: interviews.reduce((n, s) => n + s.characters, 0),
    foundationCourses: foundations.length,
    foundationCharacters: foundations.reduce((n, s) => n + s.characters, 0),
    stages: subject.stages.map((stage) => ({
      id: stage.id,
      title: stage.title,
      originalSections: originals.filter((s) => s.stage === stage.id).length,
      interviewSections: interviews.filter((s) => s.stage === stage.id).length,
      introducedFoundations: foundations.filter((s) => s.stage === stage.id)
        .length,
      prerequisiteReviews: foundations.filter(
        (s) => s.stage !== stage.id && s.stages.includes(stage.id),
      ).length,
    })),
  };
});
const plain = (node) => node.value || (node.children || []).map(plain).join("");
const walk = (node, visit) => {
  visit(node);
  for (const child of node.children || []) walk(child, visit);
};
const bodyLinks = [];
for (const document of documents) {
  let heading = "";
  const tree = unified().use(parse).use(gfm).parse(document.markdown);
  walk(tree, (node) => {
    if (node.type === "heading") heading = plain(node);
    if (node.type === "link" && !node.url.startsWith("#"))
      bodyLinks.push({
        sourceId: document.id,
        bodyLine: node.position.start.line,
        heading,
        title: plain(node),
        url: node.url,
        status: "reference-body-not-recursively-archived",
      });
    if (node.type === "html")
      for (const match of node.value.matchAll(
        /<a\b[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gis,
      ))
        bodyLinks.push({
          sourceId: document.id,
          bodyLine: node.position.start.line,
          heading,
          title: match[2].replace(/<[^>]+>/g, ""),
          url: match[1],
          status: "reference-body-not-recursively-archived",
        });
  });
}
const java = snapshots.repositories.find((r) => r.key === "java");
const readme = pinnedFile(
  java,
  java.files.find((f) => f.path === "README.md"),
).bytes.toString("utf8");
const titleOnly = [];
walk(unified().use(parse).use(gfm).parse(readme), (node) => {
  if (
    node.type === "listItem" &&
    /死磕Java并发编程系列.*(?:07|08|09)/.test(plain(node))
  ) {
    let linked = false;
    walk(node, (n) => {
      if (n.type === "link") linked = true;
    });
    if (!linked)
      titleOnly.push({
        repository: java.repository,
        line: node.position.start.line,
        title: plain(node),
        status: "upstream-title-without-article-link",
      });
  }
});
const report = {
  checkedAt: new Date().toISOString(),
  baseSnapshotsCheckedAt: snapshots.checkedAt,
  scope:
    "Pinned default-branch snapshots, README placeholders, original line ranges and linked references. File coverage is not teaching completeness.",
  repositories,
  // These three repositories were screened for selected documents, not mirrored.
  android: {
    reviewedAt: androidReadingCatalog.reviewedAt,
    selectedFiles: androidSnapshots,
    interviewArticles: interviewArticles.map((s) => s.id),
  },
  archivedDocuments: documents.length - interviewArticles.length,
  authoredInterviewDocuments: interviewArticles.length,
  pendingOriginals: catalog.sources
    .filter((s) => s.resolution === "pending")
    .map(({ id, title, url, originalUrl }) => ({
      id,
      title,
      url,
      originalUrl,
    })),
  historicalSources: catalog.sources
    .filter((s) => s.resolution === "historical")
    .map(({ id, commit, gitBlob, path }) => ({ id, commit, gitBlob, path })),
  titleOnly,
  bodyLinks,
  categories,
};
// The older practice screen uses a different taxonomy. Empty source coverage
// there must not disappear just because the reading screen has other subjects.
const practice = mergeKnowledgePack(
  structuredClone(initialWorkspace()),
  repositoryKnowledgePack,
).state;
const readingSubjects = {
  java: ["java"],
  jvm: ["jvm"],
  concurrency: ["concurrency"],
  android: ["android"],
  algorithms: ["coding"],
  os: [],
  networks: [],
  database: [],
  ai: [
    "llm",
    "inference",
    "agents",
    "safety",
    "frontier",
    "systems",
    "coding",
    "review",
  ],
  rag: ["rag"],
  engineering: ["git"],
  redis: ["redis"],
  messaging: ["kafka"],
  distributed: ["distributed"],
};
report.practiceDomains = practice.domains.map((domain) => {
  const topicIds = new Set(
    practice.topics.filter((t) => t.domainId === domain.id).map((t) => t.id),
  );
  const points = practice.points.filter((p) => topicIds.has(p.topicId));
  return {
    id: domain.id,
    title: domain.name,
    practiceCards: points.length,
    originalSeedCards: points.filter(
      (p) => !p.sources?.some((s) => s.kind === "repository"),
    ).length,
    repositoryLinkedCards: points.filter((p) =>
      p.sources?.some((s) => s.kind === "repository"),
    ).length,
    readingSubjects: readingSubjects[domain.id] || [],
  };
});
const output = resolve(option("--report", "data/audit/library-coverage.json"));
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
console.log(
  JSON.stringify({
    currentTechnicalFiles: repositories.reduce(
      (n, r) => n + r.technicalFiles,
      0,
    ),
    unmappedTechnicalFiles: 0,
    selectedAndroidFiles: androidSnapshots.length,
    archivedDocuments: report.archivedDocuments,
    authoredInterviewDocuments: report.authoredInterviewDocuments,
    pendingOriginals: report.pendingOriginals.length,
    titleOnlyEntries: titleOnly.length,
    retainedBodyReferences: bodyLinks.length,
    categories: categories.length,
    practiceDomains: report.practiceDomains.length,
    stages: categories.reduce((n, c) => n + c.stages.length, 0),
    stagesWithNewFoundation: categories.reduce(
      (n, c) => n + c.stages.filter((s) => s.introducedFoundations > 0).length,
      0,
    ),
    report: output,
  }),
);
