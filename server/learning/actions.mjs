import { randomUUID } from "node:crypto";
import { DIFFICULTIES, STAGES } from "../../shared/learning.mjs";
import { studyCatalog, createPlan, studyDay } from "../../shared/study.mjs";
import { InputError, requireValue, textValue, record } from "../input.mjs";
import { ReadingConflict } from "../storage/versioned-text.mjs";
import { removeSeededActivity } from "../seed-cleanup.mjs";

const actions = new Map([
  ["note", note],
  ["bookmark", bookmark],
  ["mastery", mastery],
  ["view", view],
  ["study-plan", studyPlan],
  ["preferences", preferences],
  ["point-edit", editPoint],
  ["domain-add", addDomain],
  ["topic-add", addTopic],
  ["point-add", addPoint],
  ["question-add", saveQuestion],
  ["question-edit", saveQuestion],
  ["clear-examples", removeSeededActivity],
]);

export function applyAction(state, body, context) {
  const update = actions.get(body.type);
  if (!update) throw new InputError("不支持此操作。");
  update(state, body, context);
}

function note(state, body) {
  const { id } = body;
  record(state.points, id);
  const content = textValue(body.value, "笔记", 30_000, true);
  const previous = state.notes[id] || "";
  const version = state.noteVersions?.[id] ?? 0;
  if (previous === content) return;
  // Legacy clients can create a note, but cannot replace an existing edit blindly.
  if ((body.version === undefined && !previous ? 0 : body.version) !== version)
    throw new ReadingConflict({ content: previous, version });
  state.notes[id] = content;
  (state.noteVersions ??= {})[id] = version + 1;
}

function bookmark(state, body) {
  const { id } = body;
  record(state.questions, id, "题目");
  const existing = state.bookmarks.some((item) => item.questionId === id);
  state.bookmarks = state.bookmarks.filter((item) => item.questionId !== id);
  if (!existing) state.bookmarks.push({ questionId: id, source: "personal" });
}

function mastery(state, body) {
  const { id } = body;
  record(state.points, id);
  requireValue(
    body.value === "auto" ||
      (typeof body.value === "string" && Object.hasOwn(STAGES, body.value)),
    "请选择有效的掌握状态。",
  );
  if (body.value === "auto") delete state.mastery[id];
  else state.mastery[id] = body.value;
}

function view(state, body) {
  const { id } = body;
  record(state.points, id);
  state.views = [
    { pointId: id, at: Date.now(), source: "personal" },
    ...state.views.filter((item) => item.pointId !== id),
  ];
}

function studyPlan(state, body, { library }) {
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
      studyDay(),
    );
    requireValue(plan, "请选择有效的分类、可读的未读节数和 1–365 天的期限。");
    if (body.value?.program !== undefined) {
      const expected = body.value.previewIds;
      requireValue(
        Array.isArray(expected) &&
          expected.length === plan.ids.length &&
          plan.ids.every((id, i) => id === expected[i]),
        "当前未读课程和预览不一致，请刷新并核对新安排后再保存。",
        409,
      );
    }
    state.studyPlan = plan;
  }
  state.planVersion = (state.planVersion ?? 0) + 1;
}

function preferences(state, body) {
  requireValue(
    body.value && typeof body.value === "object" && !Array.isArray(body.value),
    "设置格式无效。",
  );
  if (body.value.displayName !== undefined)
    state.preferences.displayName = textValue(
      body.value.displayName,
      "昵称",
      32,
      true,
    ).trim();
  const { theme, depth, reviewSize, autoSummary } = body.value;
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
}

function editPoint(state, body) {
  const { id } = body;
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
  for (const field of ["title", "summary", "explanation", "example", "code"]) {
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
  point.updatedAt = Math.max(Date.now(), (point.updatedAt || 0) + 1);
}

function addDomain(state, body, { multiUser }) {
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
}

function addTopic(state, body) {
  record(state.domains, body.domainId, "领域");
  const name = textValue(body.name, "主题名称", 100);
  state.topics.push({ id: randomUUID(), domainId: body.domainId, name });
}

function addPoint(state, body) {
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
  requireValue(
    body.question == null || typeof body.question === "string",
    "问题格式无效。",
  );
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
}

function saveQuestion(state, body) {
  const { type, id } = body;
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
    typeof difficulty === "string" && Object.hasOwn(DIFFICULTIES, difficulty),
    "题目难度无效。",
  );
  requireValue(
    body.hints === undefined || Array.isArray(body.hints),
    "提示格式无效。",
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
    updatedAt: Math.max(Date.now(), (target.updatedAt || 0) + 1),
  });
  if (type === "question-add") state.questions.push(target);
}
