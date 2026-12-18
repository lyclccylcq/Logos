import {
  multiUser,
  asUser,
  requestUser,
  setRequestUser,
} from "./request-user.mjs";
import {
  activityByDay,
  studyCatalog,
  createPlan,
  planStatus,
  studyDay,
} from "../shared/study.mjs";
import { submissionStore } from "./submissions.mjs";
import { readingCatalog } from "./reading-library.mjs";
import { questionLimit, quoteLimit, stageSize } from "../shared/teacher.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { randomUUID } from "node:crypto";
import {
  readWorkspace,
  mutateWorkspace,
  mutateAction,
  readConfig,
  saveConfig,
  readDraft,
  saveDraft,
  clearSubmittedDraft,
  DraftConflict,
  databaseReady,
  closeDatabase,
  library,
  teacher,
  accessSessions,
  accounts,
  sharedDatabase,
} from "./store.mjs";
import { removeSeededActivity } from "./seed-cleanup.mjs";
import { ReadingConflict } from "./reading-library.mjs";
import {
  AIError,
  evaluateAnswer,
  tutorReply,
  answerTeacher,
  summarizeTeacher,
  nextInterviewQuestion,
  analyzeSource,
} from "./ai.mjs";
import {
  learningStats,
  STAGES,
  INTERVIEW_MODES,
  ROLES,
} from "../shared/learning.mjs";

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "127.0.0.1";
const origins = new Set([
  "http://127.0.0.1:" + port,
  "http://localhost:" + port,
]);
if (process.env.PUBLIC_ORIGIN) {
  const configured = new URL(process.env.PUBLIC_ORIGIN);
  if (
    !["http:", "https:"].includes(configured.protocol) ||
    configured.username ||
    configured.password ||
    configured.pathname !== "/" ||
    configured.search ||
    configured.hash
  ) {
    throw new Error(
      "PUBLIC_ORIGIN 需要填写不包含路径和凭证的 HTTP 或 HTTPS 访问地址。",
    );
  }
  origins.add(configured.origin);
}
let pagesOrigin;
if (process.env.PAGES_ORIGIN) {
  const configured = new URL(process.env.PAGES_ORIGIN);
  if (
    configured.protocol !== "https:" ||
    configured.origin !== process.env.PAGES_ORIGIN
  )
    throw new Error("PAGES_ORIGIN 需要填写不包含路径的 HTTPS 来源地址。");
  pagesOrigin = configured.origin;
}
const expectedHosts = new Set(
  [...origins].map((origin) => new URL(origin).host),
);
const busyKeys = new Set();
const busy = {
  has: (key) => busyKeys.has((requestUser()?.id || "legacy") + ":" + key),
  add: (key) => busyKeys.add((requestUser()?.id || "legacy") + ":" + key),
  delete: (key) => busyKeys.delete((requestUser()?.id || "legacy") + ":" + key),
};
const submissions = multiUser
  ? submissionStore(sharedDatabase, readingCatalog, {
      accounts,
      configured: () => readConfig().configured,
      analyze: analyzeSource,
    })
  : null;
submissions?.start();

class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function requireValue(condition, message, status) {
  if (!condition) throw new InputError(message, status);
}
function limitAuthentication(username) {
  accounts.rateLimit(
    "auth:" +
      String(username || "")
        .trim()
        .toLowerCase()
        .slice(0, 40),
  );
}
function textValue(value, label, max = 10_000, optional = false) {
  requireValue(
    typeof value === "string" &&
      value.length <= max &&
      (optional || value.trim().length > 0),
    label + "内容无效或超出长度限制。",
  );
  return value;
}
function record(records, id, label = "内容") {
  const item = records.find((entry) => entry.id === id);
  requireValue(item, label + "不存在，请刷新后重试。", 404);
  return item;
}

function draftId(
  { kind, targetId, turnId },
  state = readWorkspace(),
  writing = false,
) {
  if (kind === "practice") {
    record(state.questions, targetId, "题目");
    return "practice:" + targetId;
  }
  requireValue(kind === "interview", "草稿类型无效。");
  const session = record(state.sessions, targetId, "面试");
  requireValue(
    session.turns.some(
      (turn) => turn.id === turnId && turn.role === "assistant",
    ),
    "面试题目不存在。",
    404,
  );
  if (writing)
    requireValue(
      session.status === "active" && session.turns.at(-1).id === turnId,
      "面试题目已更新，请刷新后继续。",
      409,
    );
  return "interview:" + targetId + ":" + turnId;
}
function publicWorkspace(state) {
  // The original owner may still have a study history on disk. Never serve
  // that history to the console, including after a shared card edit.
  if (requestUser()?.role === "admin") {
    const { revision, domains, topics, points, questions, privateCards } =
      state;
    const { theme, displayName } = state.preferences;
    return {
      revision,
      domains,
      topics,
      points,
      questions,
      privateCards,
      preferences: { theme, displayName },
    };
  }
  const activeIds = new Set(
    state.sessions
      .filter((session) => session.status === "active")
      .map((session) => session.id),
  );
  return {
    ...state,
    attempts: state.attempts.filter(
      (attempt) => !activeIds.has(attempt.sessionId),
    ),
    sessions: state.sessions.map((session) =>
      session.status !== "active"
        ? session
        : {
            ...session,
            turns: session.turns.map((turn) => {
              const { reference, checkpoints, result, ...visible } = turn;
              return visible;
            }),
          },
    ),
  };
}
function consoleRequest(method, path) {
  if (
    path === "/api/config" ||
    path.startsWith("/api/account/") ||
    path.startsWith("/api/submissions/") ||
    path === "/api/submissions"
  )
    return true;
  if (method === "GET") {
    return (
      [
        "/api/auth/session",
        "/api/workspace",
        "/api/library",
        "/api/library/search",
        "/api/library/image",
      ].includes(path) || /^\/api\/library\/(section|source|asset)\//.test(path)
    );
  }
  return (
    method === "POST" &&
    ["/api/auth/logout", "/api/action", "/api/admin/classify"].includes(path)
  );
}
function respond(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}
async function bodyOf(request) {
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    requireValue(length <= 300_000, "请求内容过长。", 413);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString() || "{}");
  } catch {
    throw new InputError("请求需要使用有效的 JSON。");
  }
}
function applyAction(state, body) {
  const now = Date.now();
  const { type, id } = body;
  if (type === "note") {
    record(state.points, id);
    state.notes[id] = textValue(body.value, "笔记", 30_000, true);
  } else if (type === "bookmark") {
    record(state.questions, id, "题目");
    const existing = state.bookmarks.some((item) => item.questionId === id);
    state.bookmarks = state.bookmarks.filter((item) => item.questionId !== id);
    if (!existing) state.bookmarks.push({ questionId: id, source: "personal" });
  } else if (type === "mastery") {
    record(state.points, id);
    requireValue(
      body.value === "auto" || Boolean(STAGES[body.value]),
      "请选择有效的掌握状态。",
    );
    if (body.value === "auto") delete state.mastery[id];
    else state.mastery[id] = body.value;
  } else if (type === "view") {
    record(state.points, id);
    state.views = [
      { pointId: id, at: now, source: "personal" },
      ...state.views.filter((item) => item.pointId !== id),
    ];
  } else if (type === "study-plan") {
    requireValue(
      (body.version ?? 0) === (state.planVersion ?? 0),
      "学习计划已在其他页面更新，请刷新后再试。",
      409,
    );
    if (body.value === null) delete state.studyPlan;
    else {
      const plan = createPlan(
        studyCatalog(library.catalog()),
        body.value,
        studyDay(now),
      );
      requireValue(plan, "请选择有效的分类、可读的未读节数和 1–365 天的期限。");
      state.studyPlan = plan;
    }
    state.planVersion = (state.planVersion ?? 0) + 1;
  } else if (type === "preferences") {
    if (body.value?.displayName !== undefined)
      state.preferences.displayName = textValue(
        body.value.displayName,
        "昵称",
        32,
        true,
      ).trim();
    const { theme, depth, reviewSize, autoSummary } = body.value || {};
    if (autoSummary !== undefined) {
      requireValue(typeof autoSummary === "boolean", "自动总结设置无效。");
      state.preferences.autoSummary = autoSummary;
    }
    if (theme !== undefined) {
      requireValue(["light", "dark", "system"].includes(theme), "主题无效。");
      state.preferences.theme = theme;
    }
    if (depth !== undefined) {
      requireValue(
        ["simple", "standard", "deep"].includes(depth),
        "解释深度无效。",
      );
      state.preferences.depth = depth;
    }
    if (reviewSize !== undefined) {
      requireValue([3, 6, 10].includes(reviewSize), "每日复习题量无效。");
      state.preferences.reviewSize = reviewSize;
    }
  } else if (type === "point-edit") {
    const point = record(state.points, id, "知识点");
    requireValue(
      (point.updatedAt || 0) === body.version,
      "此知识点已在其他页面修改，请刷新后重新编辑。",
      409,
    );
    const value = body.value || {};
    record(state.topics, value.topicId || point.topicId, "主题");
    point.topicId = value.topicId || point.topicId;
    point.language = textValue(
      value.language || point.language || "text",
      "代码语言",
      40,
    );
    for (const field of [
      "title",
      "summary",
      "explanation",
      "example",
      "code",
    ]) {
      point[field] = textValue(
        value[field],
        field,
        field === "title" ? 150 : 20_000,
        ["example", "code"].includes(field),
      );
    }
    for (const field of ["principles", "misconceptions"]) {
      requireValue(
        Array.isArray(value[field]) && value[field].length <= 20,
        "要点格式无效。",
      );
      point[field] = value[field].map((item) => textValue(item, "要点", 3000));
    }
    point.updatedAt = Math.max(now, (point.updatedAt || 0) + 1);
  } else if (type === "domain-add") {
    const name = textValue(body.name, "领域名称", 100);
    requireValue(
      !state.domains.some((item) => item.name === name),
      "已有同名领域。",
    );
    state.domains.push({
      id: randomUUID(),
      name,
      description: multiUser ? "小组共享领域" : "个人知识领域",
      icon: "folder",
      tone: "indigo",
    });
  } else if (type === "topic-add") {
    record(state.domains, body.domainId, "领域");
    const name = textValue(body.name, "主题名称", 100);
    state.topics.push({ id: randomUUID(), domainId: body.domainId, name });
  } else if (type === "point-add") {
    record(state.topics, body.topicId, "主题");
    const id = randomUUID();
    state.points.push({
      id,
      topicId: body.topicId,
      title: textValue(body.title, "标题", 150),
      summary: textValue(body.summary, "定义", 2000),
      explanation: textValue(body.explanation || body.summary, "解释", 20_000),
      principles: [],
      example: "",
      code: "",
      language: "text",
      misconceptions: [],
      relatedIds: [],
      relevance: 2,
    });
    if (body.question?.trim()) {
      state.questions.push({
        id: randomUUID(),
        pointId: id,
        text: textValue(body.question, "问题", 3000),
        reference: textValue(body.reference, "参考答案", 15_000),
        hints: [],
        checkpoints: [],
        followups: [],
        difficulty: "intermediate",
      });
    }
  } else if (type === "question-add" || type === "question-edit") {
    record(state.points, body.pointId, "知识点");
    const target =
      type === "question-edit" ? record(state.questions, id, "题目") : {};
    if (type === "question-edit")
      requireValue(
        (target.updatedAt || 0) === body.version,
        "此题目已在其他页面修改，请刷新后重新编辑。",
        409,
      );
    const difficulty = body.difficulty || "intermediate";
    requireValue(
      ["basic", "intermediate", "advanced"].includes(difficulty),
      "题目难度无效。",
    );
    Object.assign(target, {
      id: target.id || randomUUID(),
      pointId: body.pointId,
      text: textValue(body.text, "题目", 3000),
      reference: textValue(body.reference, "参考答案", 15_000),
      difficulty,
      hints:
        body.hints === undefined
          ? target.hints || []
          : body.hints.map((item) => textValue(item, "提示", 2000)),
      checkpoints: target.checkpoints || [],
      followups: target.followups || [],
      updatedAt: Math.max(now, (target.updatedAt || 0) + 1),
    });
    if (type === "question-add") state.questions.push(target);
  } else if (type === "clear-examples") {
    removeSeededActivity(state);
  } else throw new InputError("不支持此操作。");
}

function startSession(body) {
  const state = readWorkspace();
  requireValue(Boolean(INTERVIEW_MODES[body.mode]), "请选择面试模式。");
  requireValue([3, 5, 8].includes(body.limit), "面试题数无效。");
  const stats = learningStats(state);
  let pool = [...state.questions];
  if (body.mode === "topic") {
    record(state.domains, body.domainId, "领域");
    pool = pool.filter(
      (question) =>
        stats.index.context(question.pointId).domain?.id === body.domainId,
    );
  }
  if (body.mode === "role") {
    const role = ROLES[body.targetRole];
    requireValue(role, "请选择目标岗位。");
    pool = pool.filter((question) =>
      role.domains.includes(stats.index.context(question.pointId).domain?.id),
    );
  }
  if (body.mode === "weak") {
    const ids = new Set(stats.weak.map((item) => item.point.id));
    pool = pool.filter((question) => ids.has(question.pointId));
    requireValue(pool.length > 0, "还没有薄弱点记录，先做一次主动回忆。");
  }
  if (body.mode === "random" || body.mode === "comprehensive") {
    pool = pool
      .map((item) => ({ item, order: Math.random() }))
      .sort((a, b) => a.order - b.order)
      .map((entry) => entry.item);
  }
  requireValue(pool.length > 0, "当前范围没有题目，请先在知识库添加。");
  const first = pool[0];
  const session = {
    id: randomUUID(),
    mode: body.mode,
    targetRole: body.targetRole,
    domainId: body.domainId,
    limit: body.limit,
    startedAt: Date.now(),
    status: "active",
    questionIds: pool.map((item) => item.id),
    source: readConfig().configured ? "ai" : "demo",
    turns: [
      {
        ...first,
        id: randomUUID(),
        questionId: first.id,
        role: "assistant",
        depth: 1,
        followup: false,
      },
    ],
  };
  return mutateWorkspace((current) => current.sessions.unshift(session));
}

function streamResponse(response, work) {
  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  const controller = new AbortController();
  response.on("close", () => {
    if (!response.writableEnded) controller.abort();
  });
  const emit = (event, data) => {
    if (!response.destroyed)
      response.write(
        "event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n",
      );
  };
  const heartbeat = setInterval(() => {
    if (!response.destroyed) response.write(": heartbeat\n\n");
  }, 15_000);
  return work(emit, controller.signal)
    .catch((error) => {
      if (!controller.signal.aborted)
        emit("error", {
          message:
            error instanceof AIError || error instanceof InputError
              ? error.message
              : "操作未完成，已保留原有记录。请重试。",
        });
    })
    .finally(() => {
      clearInterval(heartbeat);
      response.end();
    });
}

// Use server-owned titles and explicit lesson fields. Never send a full article,
// private notes, practice drafts or the hidden answers from an interview.
function teacherLesson(kind, target) {
  if (kind === "general" && target === "") return { title: "自由提问" };
  textValue(target, "学习内容", 300);
  if (kind === "section") {
    const section = library.section(target);
    requireValue(section, "资料章节不存在。", 404);
    return {
      title: section.title,
      topic: section.topicTitle,
      overview: section.summary?.slice(0, 800),
    };
  }
  requireValue(["point", "practice"].includes(kind), "学习内容类型无效。");
  const state = readWorkspace();
  const practice =
    kind === "practice" && record(state.questions, target, "题目");
  const point = record(
    state.points,
    practice ? practice.pointId : target,
    "知识点",
  );
  return {
    title: practice ? practice.text : point.title,
    topic: point.title,
    overview: point.explanation.slice(0, 1500),
  };
}

async function askTeacher(body, response) {
  const { kind, target, depth } = body;
  const question = textValue(body.question, "问题", questionLimit).trim();
  const quote = textValue(body.quote ?? "", "引用", quoteLimit, true).trim();
  requireValue(
    ["simple", "standard", "deep"].includes(depth),
    "讲解层次无效。",
  );
  const lesson = teacherLesson(kind, target);
  requireValue(readConfig().configured, "请先完成 AI 配置。", 409);
  requireValue(!busy.has("teacher"), "上一个问题还在回答中。", 409);
  busy.add("teacher");
  try {
    await streamResponse(response, async (emit, signal) => {
      emit("status", { text: "正在思考…" });
      const history = teacher.thread(kind, target, 4);
      const answer = await answerTeacher(
        { lesson, depth, history, question, quote },
        emit,
        signal,
      );
      signal.throwIfAborted();
      emit(
        "result",
        teacher.save(
          { kind, target, title: lesson.title, question, quote },
          answer,
        ),
      );
    });
  } finally {
    busy.delete("teacher");
  }
}

async function reviewTeacher(body, response) {
  requireValue(readConfig().configured, "请先完成 AI 配置。", 409);
  requireValue(!busy.has("summary"), "正在生成总结，请稍后查看。", 409);
  const entries = teacher.stage();
  if (
    body.auto &&
    (entries.length < stageSize ||
      readWorkspace().preferences.autoSummary === false)
  )
    return respond(response, 200, { skipped: true });
  requireValue(entries.length, "暂无待总结的提问。", 409);
  busy.add("summary");
  const controller = new AbortController();
  response.on("close", () => controller.abort());
  try {
    const content = await summarizeTeacher(entries, controller.signal);
    if (!controller.signal.aborted)
      respond(response, 200, { id: teacher.summarize(entries, content) });
  } catch (error) {
    if (error instanceof AIError) throw new InputError(error.message, 502);
    throw error;
  } finally {
    busy.delete("summary");
  }
}

async function submitAnswer(body, response) {
  const state = readWorkspace();
  const id = textValue(body.requestId, "请求标识", 100);
  const previous = state.attempts.find((item) => item.id === id);
  if (previous)
    return respond(response, 200, {
      attempt: previous,
      state: publicWorkspace(state),
      draft: readDraft("practice:" + previous.questionId),
    });
  const question = record(state.questions, body.questionId, "题目");
  const point = record(state.points, question.pointId, "知识点");
  requireValue(
    ["answered", "unknown", "uncertain"].includes(body.mark),
    "回答标记无效。",
  );
  const answer = textValue(
    body.answer,
    "回答",
    20_000,
    body.mark === "unknown",
  );
  requireValue(!busy.has(id), "回答正在评估，请稍候。", 409);
  busy.add(id);
  await streamResponse(response, async (emit, signal) => {
    try {
      emit("phase", {
        text: readConfig().configured ? "正在逐项评估回答" : "正在整理自检要点",
      });
      const result = await evaluateAnswer(
        {
          question,
          point,
          answer,
          mark: body.mark,
          depth: 1,
          history: state.attempts.filter((item) => item.pointId === point.id),
        },
        emit,
        signal,
      );
      const attempt = {
        id,
        pointId: point.id,
        questionId: question.id,
        text: question.text,
        reference: question.reference,
        at: Date.now(),
        answer,
        mark: body.mark,
        depth: 1,
        score: result.score,
        result,
        kind: body.kind === "review" ? "review" : "practice",
        source: result.source,
      };
      const saved = mutateWorkspace((current) => {
        if (!current.attempts.some((item) => item.id === id)) {
          current.attempts.unshift(attempt);
          clearSubmittedDraft("practice:" + question.id, answer);
        }
      });
      emit("result", {
        attempt,
        state: publicWorkspace(saved),
        draft: readDraft("practice:" + question.id),
      });
    } finally {
      busy.delete(id);
    }
  });
}

async function respondToInterview(body, response) {
  const state = readWorkspace();
  const session = record(state.sessions, body.sessionId, "面试");
  const id = textValue(body.requestId, "请求标识", 100);
  if (session.turns.some((turn) => turn.id === id))
    return respond(response, 200, { state: publicWorkspace(state) });
  requireValue(session.status === "active", "本场面试已结束。", 409);
  const current = session.turns.at(-1);
  requireValue(
    current.role === "assistant" && current.id === body.turnId,
    "当前题目已更新，请刷新。",
    409,
  );
  const answer = textValue(body.answer, "回答", 20_000);
  requireValue(!busy.has(session.id), "上一条回答正在处理，请稍候。", 409);
  busy.add(session.id);
  await streamResponse(response, async (emit, signal) => {
    try {
      emit("phase", { text: "正在分析回答" });
      const base = record(state.questions, current.questionId, "题目");
      const point = record(state.points, base.pointId);
      const quiet = () => {};
      const result = await evaluateAnswer(
        {
          question: { ...base, ...current },
          point,
          answer,
          mark: "answered",
          depth: current.depth,
          history: state.attempts.filter((item) => item.pointId === point.id),
        },
        quiet,
        signal,
      );
      const attempt = {
        id,
        questionId: current.questionId,
        pointId: point.id,
        sessionId: session.id,
        text: current.text,
        reference: current.reference,
        answer,
        at: Date.now(),
        depth: current.depth,
        result,
        score: result.score,
        source: result.source,
        mark: "answered",
        kind: "interview",
      };
      const count =
        session.turns.filter((turn) => turn.role === "user").length + 1;
      let next;
      if (count < session.limit) {
        emit("phase", {
          text: readConfig().configured ? "正在生成追问" : "正在准备示例追问",
        });
        next = await nextInterviewQuestion(
          { session, state, current, answer, evaluation: result },
          emit,
          signal,
        );
        for (const chunk of readConfig().configured
          ? []
          : next.text.match(/[\s\S]{1,10}/g) || []) {
          emit("delta", { text: chunk });
          if (!readConfig().configured)
            await new Promise((resolve) => setTimeout(resolve, 15));
        }
      }
      const saved = mutateWorkspace((workspace) => {
        const latest = record(workspace.sessions, session.id, "面试");
        requireValue(
          latest.status === "active" && latest.turns.at(-1).id === current.id,
          "面试状态已更新，请刷新。",
          409,
        );
        latest.turns.push({ ...attempt, role: "user" });
        workspace.attempts.unshift(attempt);
        clearSubmittedDraft(
          "interview:" + session.id + ":" + current.id,
          answer,
        );
        if (next) latest.turns.push(next);
        else {
          latest.status = "completed";
          latest.endedAt = Date.now();
        }
      });
      emit("result", { state: publicWorkspace(saved) });
    } finally {
      busy.delete(session.id);
    }
  });
}

const server = createServer((request, response) =>
  asUser(null, async () => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "same-origin");
    response.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'",
    );
    try {
      requireValue(
        expectedHosts.has(request.headers.host),
        "请求的访问地址未配置。",
        403,
      );
      const url = new URL(request.url, "http://" + request.headers.host);
      if (request.headers.origin)
        requireValue(
          (origins.has(request.headers.origin) &&
            new URL(request.headers.origin).host === request.headers.host) ||
            (url.pathname.startsWith("/api/") &&
              pagesOrigin === request.headers.origin),
          "请求来源不匹配。",
          403,
        );
      if (url.pathname.startsWith("/api/")) {
        if (request.method === "GET" && url.pathname === "/api/health") {
          const ready = databaseReady();
          return respond(response, ready ? 200 : 503, {
            status: ready ? "ok" : "unavailable",
          });
        }
        const bearer = request.headers.authorization?.match(
          /^Bearer ([A-Za-z0-9_-]{43})$/,
        )?.[1];
        const session = bearer ? accessSessions.read(bearer) : null;
        const loopback = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
          request.socket.remoteAddress,
        );
        // Caddy replaces this header after Basic authentication, or removes it
        // on the Bearer route. The app remains bound to loopback in production.
        const gatewayUser =
          process.env.LOGOS_AUTH_REQUIRED === "1" && loopback
            ? request.headers["x-logos-authenticated-user"]
            : null;
        const trustedUser =
          typeof gatewayUser === "string" &&
          /^[A-Za-z0-9_-]{1,128}$/.test(gatewayUser)
            ? gatewayUser
            : null;
        if (url.pathname === "/api/auth/options" && request.method === "GET")
          return respond(
            response,
            200,
            accounts?.options() || { multiUser: false },
          );
        if (
          multiUser &&
          request.method === "POST" &&
          [
            "/api/auth/login",
            "/api/auth/register",
            "/api/auth/bootstrap",
          ].includes(url.pathname)
        ) {
          requireValue(
            request.headers["content-type"]?.includes("application/json"),
            "请求需要使用 JSON。",
            415,
          );
          const body = await bodyOf(request);
          limitAuthentication(body.username);
          if (url.pathname === "/api/auth/register")
            return respond(response, 200, await accounts.register(body));
          if (url.pathname === "/api/auth/bootstrap")
            return respond(
              response,
              200,
              await accounts.bootstrap(
                body.username,
                body.password,
                trustedUser,
              ),
            );
          try {
            return respond(
              response,
              200,
              await accounts.login(body.username, body.password),
            );
          } catch (error) {
            if (error.status === 409)
              return respond(response, 409, {
                message: error.message,
                bootstrapRequired: true,
              });
            throw error;
          }
        }
        if (multiUser) {
          const user = session && accounts.byName(session.username);
          requireValue(user && !user.disabled, "登录已过期，请重新登录。", 401);
          requireValue(
            user.role !== "admin" ||
              consoleRequest(request.method, url.pathname),
            "管理台仅支持成员和资料管理，请使用个人账号学习。",
            403,
          );
          setRequestUser(user);
        } else if (
          request.headers.authorization?.startsWith("Bearer ") ||
          process.env.LOGOS_AUTH_REQUIRED === "1"
        ) {
          requireValue(
            Boolean(session || trustedUser),
            "登录已过期，请重新登录。",
            401,
          );
        }
        if (request.method === "GET" && url.pathname === "/api/auth/session") {
          requireValue(session, "请先登录。", 401);
          return respond(response, 200, {
            ...session,
            ...(multiUser ? { user: accounts.publicUser(requestUser()) } : {}),
          });
        }
        if (multiUser && request.method === "GET") {
          if (url.pathname === "/api/account/invites")
            return respond(response, 200, accounts.invites(requestUser()));
          if (url.pathname === "/api/account/users")
            return respond(response, 200, accounts.users(requestUser()));
          if (url.pathname === "/api/submissions")
            return respond(response, 200, submissions.list(requestUser()));
          if (url.pathname.startsWith("/api/submissions/item/"))
            return respond(
              response,
              200,
              submissions.preview(
                requestUser(),
                url.pathname.slice("/api/submissions/item/".length),
              ),
            );
          if (url.pathname.startsWith("/api/submissions/"))
            return respond(
              response,
              200,
              submissions.detail(
                requestUser(),
                url.pathname.slice("/api/submissions/".length),
              ),
            );
        }
        if (request.method === "GET" && url.pathname === "/api/draft") {
          const id = draftId(Object.fromEntries(url.searchParams));
          return respond(response, 200, readDraft(id));
        }
        if (request.method === "GET" && url.pathname === "/api/workspace")
          return respond(response, 200, publicWorkspace(readWorkspace()));
        if (request.method === "GET" && url.pathname === "/api/config")
          return respond(response, 200, readConfig());
        if (request.method === "GET" && url.pathname === "/api/study") {
          const state = publicWorkspace(readWorkspace());
          return respond(response, 200, {
            today: studyDay(),
            ...studyCatalog(library.catalog()),
            activity: activityByDay(library.activity(), state.attempts),
            plan: state.studyPlan || null,
            version: state.planVersion || 0,
          });
        }
        if (request.method === "GET" && url.pathname === "/api/library")
          return respond(
            response,
            200,
            library.catalog({ preview: requestUser()?.role === "admin" }),
          );
        if (
          request.method === "GET" &&
          url.pathname === "/api/library/search"
        ) {
          const query = textValue(url.searchParams.get("q"), "搜索词", 200);
          return respond(
            response,
            200,
            library.search(query, url.searchParams.get("subject")),
          );
        }
        if (
          request.method === "GET" &&
          url.pathname.startsWith("/api/library/section/")
        ) {
          const section = library.section(
            url.pathname.slice("/api/library/section/".length),
          );
          requireValue(section, "这节正文尚未导入，请先查看其他资料。", 404);
          return respond(response, 200, section);
        }
        if (
          request.method === "GET" &&
          url.pathname.startsWith("/api/library/source/")
        ) {
          const source = library.document(
            url.pathname.slice("/api/library/source/".length),
          );
          requireValue(source, "这篇正文尚未导入，请先查看其他资料。", 404);
          return respond(response, 200, source);
        }
        if (
          request.method === "GET" &&
          url.pathname.startsWith("/api/library/asset/")
        ) {
          const asset = library.asset(
            url.pathname.slice("/api/library/asset/".length),
          );
          requireValue(asset, "原图暂不可用。", 404);
          response.writeHead(200, {
            "Content-Type": asset.mime,
            "Cache-Control": "private, max-age=86400",
          });
          return response.end(asset.content);
        }
        if (request.method === "GET" && url.pathname === "/api/library/image") {
          const asset = library.image(url.searchParams.get("url") || "");
          requireValue(asset, "原图暂不可用。", 404);
          response.writeHead(200, {
            "Content-Type": asset.mime,
            "Cache-Control": "private, max-age=86400",
          });
          return response.end(asset.content);
        }
        if (request.method === "GET" && url.pathname === "/api/library/note") {
          const id = url.searchParams.get("id");
          requireValue(library.hasSection(id), "资料章节不存在。", 404);
          return respond(response, 200, library.note(id));
        }
        if (
          request.method === "GET" &&
          url.pathname === "/api/teacher/thread"
        ) {
          const { kind, target } = Object.fromEntries(url.searchParams);
          teacherLesson(kind, target);
          return respond(response, 200, teacher.thread(kind, target));
        }
        if (request.method === "GET" && url.pathname === "/api/teacher/notes") {
          const before = Number(
            url.searchParams.get("before") ?? Number.MAX_SAFE_INTEGER,
          );
          requireValue(
            Number.isSafeInteger(before) && before > 0,
            "无效的分页位置。",
          );
          return respond(
            response,
            200,
            teacher.page({
              summaries: url.searchParams.get("view") === "summaries",
              before,
              search: textValue(
                url.searchParams.get("q") ?? "",
                "搜索",
                100,
                true,
              ).trim(),
            }),
          );
        }
        if (request.method === "GET" && url.pathname === "/api/export") {
          response.setHeader(
            "Content-Disposition",
            'attachment; filename="logos-learning-data.json"',
          );
          return respond(response, 200, {
            exportedAt: Date.now(),
            workspace: readWorkspace(),
            readingLibrary: library.export(),
            teacherNotes: teacher.export(),
          });
        }
        requireValue(request.method === "POST", "不支持的请求方法。", 405);
        requireValue(
          request.headers["content-type"]?.startsWith("application/json"),
          "请求需要使用 JSON。",
          415,
        );
        const body = await bodyOf(request);
        if (multiUser) {
          if (url.pathname === "/api/account/switch") {
            limitAuthentication(body.username);
            return respond(
              response,
              200,
              await accounts.switchAccount(
                bearer,
                body.username,
                body.password,
              ),
            );
          }
          if (url.pathname === "/api/admin/classify") {
            requireValue(
              requestUser().role === "admin",
              "仅管理员可以调整资料分类。",
              403,
            );
            return respond(
              response,
              200,
              library.classify(requestUser(), body),
            );
          }
          if (url.pathname === "/api/account/invites")
            return respond(
              response,
              200,
              accounts.createInvite(requestUser(), body),
            );
          if (url.pathname === "/api/account/invites/revoke")
            return respond(
              response,
              200,
              accounts.revokeInvite(requestUser(), body.id),
            );
          if (url.pathname === "/api/account/users")
            return respond(
              response,
              200,
              accounts.setDisabled(requestUser(), body.id, body.disabled),
            );
          if (url.pathname === "/api/account/password")
            return respond(
              response,
              200,
              await accounts.changePassword(
                requestUser(),
                body.oldPassword,
                body.newPassword,
              ),
            );
          if (url.pathname === "/api/submissions")
            return respond(
              response,
              202,
              submissions.create(requestUser(), body),
            );
          if (url.pathname === "/api/submissions/manuscript")
            return respond(
              response,
              200,
              submissions.manuscript(requestUser(), body),
            );
          if (url.pathname === "/api/submissions/retry")
            return respond(
              response,
              202,
              submissions.retry(requestUser(), body.id),
            );
          if (url.pathname === "/api/submissions/review")
            return respond(
              response,
              202,
              submissions.review(requestUser(), body),
            );
        }
        if (url.pathname === "/api/auth/session") {
          requireValue(!multiUser && trustedUser, "请使用账号密码登录。", 401);
          return respond(response, 200, accessSessions.create(trustedUser));
        }
        if (url.pathname === "/api/auth/logout") {
          accessSessions.revoke(bearer);
          return respond(response, 200, { signedOut: true });
        }
        if (url.pathname === "/api/library/note") {
          requireValue(library.hasSection(body.id), "资料章节不存在。", 404);
          requireValue(
            Number.isSafeInteger(body.version) && body.version >= 0,
            "笔记版本无效。",
          );
          return respond(
            response,
            200,
            library.saveNote(
              body.id,
              textValue(body.content, "笔记", 30_000, true),
              body.version,
            ),
          );
        }
        if (url.pathname === "/api/library/progress") {
          requireValue(library.hasSection(body.id), "资料章节不存在。", 404);
          requireValue(typeof body.completed === "boolean", "阅读状态无效。");
          const saved = library.complete(body.id, body.completed);
          if (body.study && body.completed) {
            const state = readWorkspace();
            const status = planStatus(
              studyCatalog(library.catalog()).lessons,
              state.studyPlan,
            );
            saved.nextId = status?.queue[0]?.id || null;
          }
          return respond(response, 200, saved);
        }
        if (url.pathname === "/api/draft") {
          const id = draftId(body, readWorkspace(), true);
          const content = textValue(body.content, "草稿", 20_000, true);
          requireValue(
            Number.isSafeInteger(body.version) && body.version >= 0,
            "草稿版本无效。",
          );
          return respond(response, 200, saveDraft(id, content, body.version));
        }
        if (url.pathname === "/api/action")
          return respond(
            response,
            200,
            publicWorkspace(mutateAction(body, applyAction)),
          );
        if (url.pathname === "/api/config") {
          try {
            return respond(response, 200, saveConfig(body));
          } catch (error) {
            throw new InputError(error.message);
          }
        }
        if (url.pathname === "/api/practice")
          return await submitAnswer(body, response);
        if (url.pathname === "/api/interview/start")
          return respond(response, 200, publicWorkspace(startSession(body)));
        if (url.pathname === "/api/interview/respond")
          return await respondToInterview(body, response);
        if (url.pathname === "/api/interview/end") {
          requireValue(!busy.has(body.id), "请等待当前回答处理完成。", 409);
          return respond(
            response,
            200,
            publicWorkspace(
              mutateWorkspace((state) => {
                const session = record(state.sessions, body.id, "面试");
                if (session.status === "active") {
                  const turn = session.turns.at(-1);
                  session.endedDraft = readDraft(
                    "interview:" + session.id + ":" + turn.id,
                  ).content;
                  session.status = "completed";
                  session.endedAt = Date.now();
                }
              }),
            ),
          );
        }
        if (url.pathname === "/api/teacher/ask")
          return await askTeacher(body, response);
        if (url.pathname === "/api/teacher/summary")
          return await reviewTeacher(body, response);
        if (url.pathname === "/api/tutor") {
          if (body.depth !== undefined)
            requireValue(
              ["simple", "standard", "deep"].includes(body.depth),
              "讲解层次无效。",
            );
          const state = readWorkspace();
          const point = record(state.points, body.pointId, "知识点");
          requireValue(
            Array.isArray(body.messages) &&
              body.messages.length > 0 &&
              body.messages.length <= 20,
            "对话长度无效。",
          );
          for (const item of body.messages) {
            requireValue(
              ["user", "assistant"].includes(item.role),
              "对话角色无效。",
            );
            textValue(item.content, "消息", 10_000);
          }
          return await streamResponse(response, async (emit, signal) => {
            const text = await tutorReply(
              {
                point,
                question: state.questions.find(
                  (item) => item.pointId === point.id,
                ),
                messages: body.messages,
                depth: body.depth || state.preferences.depth,
                mastery: learningStats(state).points.get(point.id)?.stage,
                history: state.attempts.filter(
                  (item) => item.pointId === point.id,
                ),
              },
              emit,
              signal,
            );
            emit("result", { text });
          });
        }
        throw new InputError("未找到此接口。", 404);
      }
      requireValue(
        request.method === "GET" || request.method === "HEAD",
        "不支持的请求方法。",
        405,
      );
      const files = {
        "/app.js": "app.js",
        "/app.css": "app.css",
        "/mark.svg": "mark.svg",
      };
      const file =
        files[url.pathname] ||
        (/^\/assets\/[a-zA-Z0-9_.-]+\.(?:woff2?|ttf)$/.test(url.pathname)
          ? url.pathname.slice(1)
          : null) ||
        (extname(url.pathname) ? null : "index.html");
      requireValue(file, "未找到文件。", 404);
      const contents = await readFile(resolve("dist", file)).catch(() => {
        throw new InputError("应用尚未构建，请运行 npm run build。", 503);
      });
      const types = {
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".html": "text/html",
        ".woff2": "font/woff2",
        ".woff": "font/woff",
        ".ttf": "font/ttf",
      };
      response.writeHead(200, {
        "Content-Type":
          types[extname(file)] +
          (/\.(?:woff2?|ttf)$/.test(file) ? "" : "; charset=utf-8"),
        "Cache-Control": file === "index.html" ? "no-store" : "no-cache",
      });
      response.end(request.method === "HEAD" ? undefined : contents);
    } catch (error) {
      if (response.headersSent) {
        response.end();
        return;
      }
      respond(response, error.status || 500, {
        message:
          error.public === true ||
          error instanceof InputError ||
          error instanceof DraftConflict ||
          error instanceof ReadingConflict
            ? error.message
            : "服务器暂时无法完成操作，请重试。",
        ...(error instanceof DraftConflict ? { draft: error.draft } : {}),
        ...(error instanceof ReadingConflict ? { note: error.note } : {}),
      });
    }
  }),
);
server.listen(port, host, () =>
  console.log("Logos is ready at http://" + host + ":" + port),
);
server.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? "端口已被占用，请修改 PORT 后重试。"
      : "服务无法启动，请检查本机权限。",
  );
  process.exit(1);
});

function shutdown() {
  server.close(async () => {
    await submissions?.close();
    closeDatabase();
    process.exit(0);
  });
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
