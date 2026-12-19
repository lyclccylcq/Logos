import { randomUUID } from "node:crypto";
import {
  learningStats,
  INTERVIEW_MODES,
  ROLES,
} from "../../shared/learning.mjs";
import { requireValue, record } from "../input.mjs";

export function startSession(state, body, configured) {
  requireValue(
    typeof body.mode === "string" && Object.hasOwn(INTERVIEW_MODES, body.mode),
    "请选择面试模式。",
  );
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
    requireValue(
      typeof body.targetRole === "string" &&
        Object.hasOwn(ROLES, body.targetRole),
      "请选择目标岗位。",
    );
    const role = ROLES[body.targetRole];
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
    source: configured ? "ai" : "demo",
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
  state.sessions.unshift(session);
}

export function endSession(state, id, readDraft) {
  const session = record(state.sessions, id, "面试");
  if (session.status !== "active") return;
  const turn = session.turns.at(-1);
  session.endedDraft = readDraft(
    "interview:" + session.id + ":" + turn.id,
  ).content;
  session.status = "completed";
  session.endedAt = Date.now();
}
