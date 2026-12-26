// 从 Logos 根目录使用 Node 24+ 执行。默认仅用公开包。--local-library 仅从本地读取 4 个经授权的资料包。
// 不打开现有数据库，不读取模型配置，不请求网络。所有新建库和临时密钥均随临时目录清理。
import { mkdtemp, rm, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { initializeAnswerHistory } from "../server/storage/answer-history.mjs";
import { gzipSync } from "node:zlib";
import { performance } from "node:perf_hooks";
const project = (path) => import(pathToFileURL(resolve(path)));
const { openStore } = await project("server/store.mjs");
const { asUser } = await project("server/request-user.mjs");
const { workspaceRoutes } = await project("server/routes/workspace.mjs");
const { libraryRoutes } = await project("server/routes/library.mjs");
const { learningStats } = await project("shared/learning.mjs");
const { studyDay, activityByDay } = await project("shared/study.mjs");
const full = process.argv.includes("--local-library");
const bundle = (name) => (full ? resolve("data/library", name + ".json") : "");
const reading = {
  bundlePath: bundle("repository-library"),
  linkedPath: bundle("linked-readings"),
  androidImagesPath: bundle("android-images"),
  handbookPath: bundle("interview-handbooks"),
};
if (full) await Promise.all(Object.values(reading).map((file) => access(file)));
const member = {
  id: "00000000-0000-4000-8000-000000000001",
  role: "user",
  username: "fixture",
};
function sample(fn) {
  const samples = [];
  for (let i = 0; i < 35; i++) {
    const start = performance.now();
    fn(i);
    if (i >= 5) samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  return {
    p50: +((samples[14] + samples[15]) / 2).toFixed(2),
    p95: +samples[28].toFixed(2),
  };
}
function bytes(obj) {
  const s = JSON.stringify(obj);
  return { raw: Buffer.byteLength(s), gzip: gzipSync(s).byteLength };
}
const dir = await mkdtemp(join(tmpdir(), "logos-assessment-"));
let store;
try {
  const db = join(dir, "fixture.sqlite");
  const reopening = process.argv.includes("--migration-only");
  if (reopening) {
    // Prepare a legacy database in another process. Exclude the fixture
    // generator's heap from the real startup and migration measurement.
    execFileSync(process.execPath, [
      "--input-type=module",
      "-e",
      `
      import {DatabaseSync} from "node:sqlite";
      import {initializeWorkspace} from "./server/storage/schema.mjs";
      const db=new DatabaseSync(process.argv[1]);
      initializeWorkspace(db);
      const state=JSON.parse(db.prepare("SELECT content FROM workspace WHERE id=1").get().content);
      state.attempts=Array.from({length:5000},(_,i)=>({
        id:"synthetic-"+i,at:Date.now()-i,answer:"答".repeat(450),score:null,
        pointId:state.questions[0].pointId,questionId:state.questions[0].id,
        kind:"practice",source:"demo",mark:"answered",
      }));
      db.prepare("UPDATE workspace SET content=? WHERE id=1").run(JSON.stringify(state));
      db.close();
    `,
      db,
    ]);
  }
  const started = performance.now();
  store = openStore({
    path: db,
    multiUser: true,
    secretFile: join(dir, "test.key"),
    reading,
  });
  const routes = {};
  const router = {
    get: (p, _, handler) => {
      routes["GET " + p] = handler;
    },
    post: (p, _, handler) => {
      routes["POST " + p] = handler;
    },
  };
  workspaceRoutes(router, store);
  libraryRoutes(router, store);
  const run = (path, body, params) =>
    routes[(body ? "POST " : "GET ") + path]({
      user: member,
      body,
      query: new URLSearchParams(params),
    });
  asUser(member, () => {
    if (reopening) {
      console.log(
        "Cold start with migration",
        JSON.stringify({
          count: store.sharedDatabase
            .prepare("SELECT count(*) AS n FROM answer_history")
            .get().n,
          ms: +(performance.now() - started).toFixed(2),
          processPeakRssMiB: Math.round(process.resourceUsage().maxRSS / 1024),
        }),
      );
      return;
    }
    const catalog = run("library"),
      home = run("study"),
      start = run("workspace");
    console.log(
      "Baseline",
      JSON.stringify({
        node: process.version,
        full,
        subjects: catalog.subjects.length,
        courses: home.lessons.length,
        bank: home.questions.length,
        assets: catalog.assetCount,
        points: start.points.length,
        questions: start.questions.length,
        workspace: bytes(start),
        study: bytes(home),
        catalog: bytes(catalog),
        catalogKeys: Object.fromEntries(
          Object.entries(catalog).map(([k, v]) => [
            k,
            Buffer.byteLength(JSON.stringify(v)),
          ]),
        ),
      }),
    );
    console.log(
      "Query",
      JSON.stringify({
        scan: store.sharedDatabase
          .prepare(
            "EXPLAIN QUERY PLAN SELECT id FROM reading_sections WHERE instr(lower(markdown),lower(?))>0",
          )
          .all("java")
          .map((x) => x.detail),
        searchJava: sample(() => store.library.search("java", null, null)),
        searchMiss: sample(() =>
          store.library.search("absent-7a2c013d1fa2", null, null),
        ),
      }),
    );
    const when = Date.parse("2026-12-24T15:55:00Z");
    const now = Date.parse("2026-12-24T16:05:00Z");
    const q = start.questions[0];
    const item = {
      id: "probe",
      questionId: q.id,
      pointId: q.pointId,
      at: when,
      mark: "answered",
      kind: "review",
      score: 75,
      depth: 1,
      source: "demo",
      result: { incorrect: [] },
    };
    const dates = {};
    const old = process.env.TZ;
    try {
      for (const zone of ["UTC", "Asia/Shanghai", "Australia/Sydney"]) {
        process.env.TZ = zone;
        const r = learningStats({ ...start, attempts: [item] }, now);
        dates[zone] = {
          todayReview: r.reviewedToday.length,
          due: r.due.length,
          todayLog: activityByDay([], [item])[studyDay(now)]?.answers ?? 0,
        };
      }
    } finally {
      if (old === undefined) delete process.env.TZ;
      else process.env.TZ = old;
    }
    console.log("Calendar", JSON.stringify(dates));
    const fixed = Date.parse("2026-12-24T00:00:00Z");
    for (const count of [0, 1000, 5000]) {
      const attempts = Array.from({ length: count }, (_, i) => {
        const question = start.questions[i % start.questions.length];
        return {
          id: "fixture-" + i,
          questionId: question.id,
          pointId: question.pointId,
          text: question.text,
          reference: question.reference,
          at: fixed - i * 60000,
          answer: "例".repeat(100),
          mark: "answered",
          kind: "practice",
          source: "demo",
          score: null,
          depth: 1,
          result: {
            source: "demo",
            score: null,
            scores: null,
            summary: "测试自检",
            correct: [],
            incorrect: [],
            missing: [],
            checklist: [],
            improvements: [],
            followups: [],
          },
        };
      });
      store.mutateWorkspace((state) => {
        state.attempts = attempts;
        state.views = [];
      });
      const w = run("workspace");
      const legacy = new DatabaseSync(
        join(dir, "migration-" + count + ".sqlite"),
      );
      legacy.exec(
        "PRAGMA journal_mode=WAL; CREATE TABLE workspace (id INTEGER PRIMARY KEY,content TEXT)",
      );
      legacy
        .prepare("INSERT INTO workspace VALUES(1,?)")
        .run(JSON.stringify(w));
      const startTime = performance.now();
      initializeAnswerHistory(legacy);
      console.log(
        "Migration",
        JSON.stringify({
          count,
          ms: +(performance.now() - startTime).toFixed(2),
          processPeakRssMiB: Math.round(process.resourceUsage().maxRSS / 1024),
        }),
      );
      legacy.close();
      const action = () => run("view", { id: start.points[0].id });
      const saved = action();
      console.log(
        "History",
        JSON.stringify({
          count,
          workspace: bytes(w),
          home: bytes(run("workspace", null, { mode: "summary" })),
          history: bytes(run("history")),
          historyJson: sample(() => JSON.stringify(run("history"))),
          homeJson: sample(() =>
            JSON.stringify(run("workspace", null, { mode: "summary" })),
          ),
          viewResponseBytes: bytes(saved).raw,
          readJson: sample(() => JSON.stringify(run("workspace"))),
          viewJson: sample(() => JSON.stringify(action())),
          studyJson: sample(() => JSON.stringify(run("study"))),
          statsOnly: sample(() => learningStats(w, fixed)),
        }),
      );
    }
  });
} finally {
  store?.close();
  await rm(dir, { recursive: true, force: true });
}
