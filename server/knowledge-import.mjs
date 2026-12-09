import { createHash } from "node:crypto";

const identifier = /^[a-z0-9][a-z0-9-]{0,159}$/;
const normalize = (value) => value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
const digest = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const contentKeys = new Set(["revision", "domains", "topics", "points", "questions", "contentImports"]);
const personalState = (state) => Object.fromEntries(Object.entries(state).filter(([key]) => !contentKeys.has(key)));

function ensure(condition, message) {
  if (!condition) throw new Error("Invalid knowledge pack: " + message);
}
function text(value, label, max = 20_000) {
  ensure(typeof value === "string" && value.trim() && value.length <= max && !value.includes("\0"), label);
}
function records(value, label) {
  ensure(Array.isArray(value) && value.length <= 2000, label);
  const ids = new Set();
  for (const item of value) {
    ensure(item && identifier.test(item.id) && !ids.has(item.id), label + " identifier");
    ids.add(item.id);
  }
}
function source(source) {
  text(source.title, "source title", 300);
  text(source.url, "source URL", 3000);
  const url = new URL(source.url);
  ensure(url.protocol === "https:" && !url.username && !url.password, "source protocol");
  if (source.kind === "repository") {
    ensure(/^[a-f0-9]{40}$/.test(source.commit), "source revision");
    ensure(url.hostname === "github.com" && url.pathname.includes("/blob/" + source.commit + "/"), "pinned repository source");
  }
}

export function validateKnowledgePack(pack, state) {
  ensure(pack && identifier.test(pack.id), "pack identifier");
  text(pack.version, "pack version", 100);
  for (const key of ["domains", "topics", "points", "questions"]) {
    records(pack[key], key);
    ensure(Array.isArray(state[key]), "workspace " + key);
  }
  const domains = new Set([...state.domains, ...pack.domains].map((entry) => entry.id));
  const topics = new Set([...state.topics, ...pack.topics].map((entry) => entry.id));
  const points = new Set([...state.points, ...pack.points].map((entry) => entry.id));
  for (const domain of pack.domains) {
    text(domain.name, "domain name", 100);
    text(domain.description, "domain description", 2000);
    text(domain.icon, "domain icon", 40);
    text(domain.tone, "domain tone", 40);
  }
  for (const topic of pack.topics) {
    text(topic.name, "topic name", 100);
    ensure(domains.has(topic.domainId), "topic parent");
  }
  for (const point of pack.points) {
    text(point.title, "point title", 150);
    text(point.summary, "point summary", 2000);
    text(point.explanation, "point explanation");
    text(point.example, "point example");
    ensure(typeof point.code === "string" && point.code.length <= 20_000, "point code");
    ensure(topics.has(point.topicId), "point parent");
    for (const key of ["principles", "misconceptions"]) {
      ensure(Array.isArray(point[key]) && point[key].length > 0 && point[key].length <= 20, key);
      point[key].forEach((item) => text(item, key, 3000));
    }
    ensure(Array.isArray(point.relatedIds) && point.relatedIds.every((id) => points.has(id)), "related points");
    ensure(Array.isArray(point.sources) && point.sources.length > 0 && point.sources.length <= 20, "point sources");
    point.sources.forEach(source);
  }
  for (const question of pack.questions) {
    ensure(points.has(question.pointId), "question parent");
    text(question.text, "question text", 3000);
    text(question.reference, "reference answer", 15_000);
    ensure(["basic", "intermediate", "advanced"].includes(question.difficulty), "question difficulty");
    ensure(Array.isArray(question.hints) && question.hints.length > 0, "hints");
    question.hints.forEach((item) => text(item, "hint", 2000));
    ensure(Array.isArray(question.checkpoints) && question.checkpoints.length > 0, "checkpoints");
    for (const check of question.checkpoints) {
      text(check.label, "checkpoint label", 1000);
      ensure(Array.isArray(check.terms) && check.terms.length > 0, "checkpoint terms");
      check.terms.forEach((term) => text(term, "checkpoint term", 1000));
    }
    ensure(Array.isArray(question.followups) && question.followups.length > 0, "followups");
    for (const followup of question.followups) {
      text(followup.text, "followup text", 3000);
      text(followup.reference, "followup reference", 15_000);
    }
  }
}

export function mergeKnowledgePack(state, pack, now = Date.now()) {
  validateKnowledgePack(pack, state);
  const checksum = digest(pack);
  const previous = (state.contentImports || []).find((entry) => entry.id === pack.id && entry.version === pack.version);
  if (previous) {
    ensure(previous.checksum === checksum, "changed content requires a new version");
    return { state, report: { changed: false, alreadyImported: true, counts: previous.counts } };
  }
  const next = structuredClone(state);
  const counts = { domainsAdded: 0, topicsAdded: 0, pointsAdded: 0, pointsMerged: 0, questionsAdded: 0, questionsSkipped: 0, sourcesAdded: 0 };
  const domainIds = new Map();
  const topicIds = new Map();
  const pointIds = new Map();
  for (const domain of pack.domains) {
    const existing = next.domains.find((entry) => entry.id === domain.id || normalize(entry.name) === normalize(domain.name));
    domainIds.set(domain.id, existing?.id || domain.id);
    if (!existing) { next.domains.push(structuredClone(domain)); counts.domainsAdded++; }
  }
  for (const topic of pack.topics) {
    const domainId = domainIds.get(topic.domainId) || topic.domainId;
    const existing = next.topics.find((entry) => entry.id === topic.id || (entry.domainId === domainId && normalize(entry.name) === normalize(topic.name)));
    topicIds.set(topic.id, existing?.id || topic.id);
    if (!existing) { next.topics.push({ ...structuredClone(topic), domainId }); counts.topicsAdded++; }
  }
  for (const point of pack.points) {
    const topicId = topicIds.get(point.topicId) || point.topicId;
    const existing = next.points.find((entry) => entry.id === point.id || normalize(entry.title) === normalize(point.title));
    pointIds.set(point.id, existing?.id || point.id);
    if (existing) {
      // Keep personal explanations, titles, edits and learning references intact.
      const urls = new Set((existing.sources || []).map((item) => item.url));
      const additions = point.sources.filter((item) => !urls.has(item.url));
      if (additions.length) existing.sources = [...(existing.sources || []), ...structuredClone(additions)];
      counts.pointsMerged++;
      counts.sourcesAdded += additions.length;
    } else {
      next.points.push({ ...structuredClone(point), topicId, contentPack: { id: pack.id, version: pack.version } });
      counts.pointsAdded++;
      counts.sourcesAdded += point.sources.length;
    }
  }
  for (const point of next.points) {
    if (point.contentPack?.id === pack.id && point.contentPack.version === pack.version)
      point.relatedIds = [...new Set(point.relatedIds.map((id) => pointIds.get(id) || id))].filter((id) => id !== point.id);
  }
  const byId = new Map(next.questions.map((question) => [question.id, question]));
  const byMeaning = new Set(next.questions.map((question) => question.pointId + "\0" + normalize(question.text)));
  for (const question of pack.questions) {
    const pointId = pointIds.get(question.pointId) || question.pointId;
    const meaning = pointId + "\0" + normalize(question.text);
    const collision = byId.get(question.id);
    if (collision) {
      ensure(collision.pointId === pointId && normalize(collision.text) === normalize(question.text), "question identifier collision");
      counts.questionsSkipped++;
      continue;
    }
    if (byMeaning.has(meaning)) { counts.questionsSkipped++; continue; }
    const entry = { ...structuredClone(question), pointId, contentPack: { id: pack.id, version: pack.version } };
    next.questions.push(entry);
    byId.set(entry.id, entry);
    byMeaning.add(meaning);
    counts.questionsAdded++;
  }
  const finalTopics = new Set(next.topics.map((topic) => topic.id));
  const finalPoints = new Set(next.points.map((point) => point.id));
  ensure(next.points.every((point) => finalTopics.has(point.topicId)), "resolved point parent");
  ensure(next.questions.every((question) => finalPoints.has(question.pointId)), "resolved question parent");
  ensure(digest(personalState(next)) === digest(personalState(state)), "personal data changed");
  next.contentImports = [...(next.contentImports || []), {
    id: pack.id, version: pack.version, checksum, importedAt: now,
    repositories: structuredClone(pack.repositories), counts,
  }];
  return { state: next, report: { changed: true, alreadyImported: false, counts, personalDataPreserved: true } };
}
