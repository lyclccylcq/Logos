import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { initialWorkspace } from "../server/seed.mjs";
import { mergeKnowledgePack, validateKnowledgePack } from "../server/knowledge-import.mjs";
import { repositoryKnowledgePack as pack } from "../content/interview-2026-12/index.mjs";
import registry from "../content/interview-2026-12/source-registry.json" with { type: "json" };

const workspace = () => structuredClone(initialWorkspace());

test("reviewed material has complete references and excludes rejected documents", () => {
  validateKnowledgePack(pack, workspace());
  assert.equal(pack.points.length, 134);
  assert.equal(pack.questions.length, 134);
  assert.equal(pack.questions.flatMap((question) => question.followups).length, 134);
  const used = new Set(pack.points.flatMap((point) => point.sources.map((source) => source.id)));
  const documents = new Map(registry.documents.map((document) => [document.id, document]));
  for (const point of pack.points) for (const source of point.sources) {
    const match = new URL(source.url).hash.match(/^#L(\d+)(?:-L(\d+))?$/);
    if (match) {
      const lines = documents.get(source.id).lineCount;
      assert.ok(Number(match[1]) >= 1 && Number(match[2] || match[1]) <= lines, source.url);
    }
  }
  const included = registry.documents.filter((document) => document.decision === "included");
  assert.equal(included.length, 45);
  for (const document of registry.documents) {
    if (document.decision === "included") assert.ok(used.has(document.id), document.path);
    else assert.ok(!used.has(document.id), document.path);
  }
});

test("import enriches existing topics while preserving personal work and edited content", () => {
  const before = workspace();
  Object.assign(before, {
    notes: { hashmap: "my explanation" },
    attempts: [{ id: "my-attempt", questionId: before.questions[0].id, answer: "my answer" }],
    sessions: [{ id: "my-session", status: "active" }],
    mastery: { hashmap: { stage: "solid", score: 87 } },
    bookmarks: ["hashmap"], views: { hashmap: 7 },
    preferences: { role: "backend", theme: "dark" },
    customFutureData: { keep: true },
  });
  before.points.find((point) => point.id === "hashmap").explanation = "my edited article";
  before.questions[0].reference = "my edited reference answer";
  const snapshot = structuredClone(before);
  const { state, report } = mergeKnowledgePack(before, pack, 12345);
  assert.deepEqual(before, snapshot, "input workspace must not be mutated");
  for (const [key, value] of Object.entries(before)) {
    if (!["domains", "topics", "points", "questions"].includes(key)) assert.deepEqual(state[key], value, key);
  }
  for (const point of before.points) {
    const { sources: ignoredBefore, ...oldContent } = point;
    const { sources: ignoredAfter, ...newContent } = state.points.find((entry) => entry.id === point.id);
    assert.deepEqual(newContent, oldContent, point.id);
  }
  assert.deepEqual(state.questions.slice(0, before.questions.length), before.questions);
  assert.deepEqual(state.domains.slice(0, before.domains.length), before.domains);
  assert.deepEqual(state.topics.slice(0, before.topics.length), before.topics);
  assert.equal(report.counts.pointsAdded, 121);
  assert.equal(report.counts.pointsMerged, 13);
  assert.equal(report.counts.questionsAdded, 134);
  assert.equal(state.points.length, 147);
  assert.equal(state.questions.length, 160);
  assert.equal(report.personalDataPreserved, true);
  assert.equal(state.contentImports[0].importedAt, 12345);
});

test("repeated import is a no-op, and a changed pack must have a new version", () => {
  const first = mergeKnowledgePack(workspace(), pack, 1);
  const saved = structuredClone(first.state);
  const second = mergeKnowledgePack(first.state, pack, 2);
  assert.equal(second.report.changed, false);
  assert.equal(second.report.alreadyImported, true);
  assert.deepEqual(second.state, saved);
  const changedPack = structuredClone(pack);
  changedPack.points[0].summary += " updated";
  assert.throws(() => mergeKnowledgePack(first.state, changedPack), /new version/);
  assert.deepEqual(first.state, saved);
});

test("existing semantic matches resolve parent and question references without duplication", () => {
  const before = workspace();
  before.domains.push({ ...pack.domains[0], id: "my-redis" });
  const topic = pack.topics.find((entry) => entry.domainId === "redis");
  before.topics.push({ ...topic, id: "my-redis-data", domainId: "my-redis" });
  const point = pack.points.find((entry) => entry.topicId === topic.id);
  before.points.push({ ...structuredClone(point), id: "my-redis-point", topicId: "my-redis-data", relatedIds: [], explanation: "personal version" });
  const question = pack.questions.find((entry) => entry.pointId === point.id);
  before.questions.push({ ...structuredClone(question), id: "my-redis-question", pointId: "my-redis-point", reference: "personal answer" });
  const result = mergeKnowledgePack(before, pack);
  assert.equal(result.state.domains.filter((entry) => entry.name === pack.domains[0].name).length, 1);
  assert.equal(result.state.topics.filter((entry) => entry.domainId === "my-redis" && entry.name === topic.name).length, 1);
  assert.equal(result.state.points.filter((entry) => entry.title === point.title).length, 1);
  assert.equal(result.state.points.find((entry) => entry.id === "my-redis-point").explanation, "personal version");
  assert.equal(result.state.questions.filter((entry) => entry.pointId === "my-redis-point" && entry.text === question.text).length, 1);
  assert.equal(result.state.questions.find((entry) => entry.id === "my-redis-question").reference, "personal answer");
  assert.equal(result.report.counts.questionsSkipped, 1);
  assert.ok(result.state.topics.some((entry) => entry.domainId === "my-redis"));
});

test("invalid sources, dangling links and question collisions fail without touching the workspace", () => {
  for (const corrupt of [
    (value) => { value.points[0].sources[0].url = "javascript:alert(1)"; },
    (value) => { value.points[0].sources[0].url = value.points[0].sources[0].url.replace(value.points[0].sources[0].commit, "main"); },
    (value) => { value.points[0].relatedIds = ["missing-point"]; },
    (value) => { value.points[0].topicId = "missing-topic"; },
    (value) => { value.questions[0].id = workspace().questions[0].id; },
  ]) {
    const before = workspace();
    const snapshot = structuredClone(before);
    const badPack = structuredClone(pack);
    corrupt(badPack);
    assert.throws(() => mergeKnowledgePack(before, badPack));
    assert.deepEqual(before, snapshot);
  }
});

test("SQLite startup imports once across restarts and preserves drafts and model settings", () => {
  const directory = mkdtempSync(join(tmpdir(), "logos-import-"));
  const path = join(directory, "workspace.sqlite");
  const before = workspace();
  before.revision = 45;
  before.notes = { hashmap: "persistent personal note" };
  try {
    let database = new DatabaseSync(path);
    database.exec("CREATE TABLE workspace (id INTEGER PRIMARY KEY, content TEXT NOT NULL); CREATE TABLE ai_settings (id INTEGER PRIMARY KEY, content TEXT NOT NULL); CREATE TABLE drafts (id TEXT PRIMARY KEY, content TEXT NOT NULL, version INTEGER NOT NULL, updated_at INTEGER NOT NULL)");
    database.prepare("INSERT INTO workspace VALUES (1, ?)").run(JSON.stringify(before));
    database.prepare("INSERT INTO ai_settings VALUES (1, ?)").run(JSON.stringify({ model: "personal-model" }));
    database.prepare("INSERT INTO drafts VALUES (?, ?, ?, ?)").run("my-draft", "unfinished answer", 8, 123);
    database.close();
    let first;
    for (let attempt = 0; attempt < 2; attempt++) {
      const child = spawnSync(process.execPath, ["--input-type=module", "-e", 'import { openStore } from "./server/store.mjs"; openStore({ multiUser: false, reading: { bundlePath: "" } }).close();'], {
        cwd: new URL("..", import.meta.url), env: { ...process.env, LOGOS_DB_PATH: path, LOGOS_LINKED_BUNDLE: "", LOGOS_HANDBOOK_BUNDLE: "", LOGOS_ANDROID_IMAGES: "" }, encoding: "utf8", timeout: 20_000,
      });
      assert.equal(child.status, 0, child.stderr);
      database = new DatabaseSync(path);
      const state = JSON.parse(database.prepare("SELECT content FROM workspace WHERE id = 1").get().content);
      assert.deepEqual(state.notes, before.notes);
      assert.equal(state.revision, 46);
      assert.equal(state.contentImports.length, 1);
      assert.equal(state.points.length, 147);
      assert.equal(database.prepare("SELECT content FROM ai_settings WHERE id = 1").get().content, '{"model":"personal-model"}');
      assert.deepEqual({ ...database.prepare("SELECT * FROM drafts WHERE id = ?").get("my-draft") }, { id: "my-draft", content: "unfinished answer", version: 8, updated_at: 123 });
      if (first) assert.deepEqual(state, first);
      first = state;
      database.close();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
