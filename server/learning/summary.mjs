import { learningStats } from "../../shared/learning.mjs";
import {
  activitySummary,
  historySources,
  matchesSource,
} from "../../shared/history.mjs";
import { requireValue } from "../input.mjs";
import { publicWorkspace } from "./workspace.mjs";

export function workspaceResponse(raw, user, mode, since) {
  if (user?.role !== "admin" && since === String(raw.revision))
    return { unchanged: true, revision: raw.revision };
  const state = publicWorkspace(raw, user);
  if (user?.role === "admin" || !["summary", "analytics"].includes(mode))
    return state;
  const stats = learningStats(state);
  const {
    revision,
    preferences,
    studyPlan,
    planVersion,
    domains,
    topics,
    examples,
  } = state;
  return {
    revision,
    preferences,
    studyPlan,
    planVersion,
    domains,
    topics,
    examples,
    points: state.points.map(({ id, topicId, title, summary }) => ({
      id,
      topicId,
      title,
      summary,
    })),
    questions: state.questions.map(({ id, pointId, text }) => ({
      id,
      pointId,
      text,
    })),
    summary: {
      mode,
      stages: Array.from(stats.points, ([id, { stage }]) => [id, { stage }]),
      answers: stats.attempts.filter((a) => a.source !== "example").length,
      dueCount: stats.due.length,
      weakCount: stats.weak.length,
      ...(mode === "analytics" && {
        groups: activitySummary(stats.attempts),
        domains: stats.domains,
        mastered: stats.mastered,
      }),
    },
  };
}

export function historyRequest(query) {
  const source = query.get("source") ?? "all";
  const limit = Number(query.get("limit") ?? 30);
  const offset = Number(query.get("offset") ?? 0);
  const revision = query.get("revision");
  requireValue(
    historySources.includes(source) &&
      Number.isSafeInteger(limit) &&
      limit > 0 &&
      limit <= 100 &&
      Number.isSafeInteger(offset) &&
      offset >= 0 &&
      (!offset || revision !== null),
    "历史记录分页参数无效。",
  );
  return { source, limit, offset, revision };
}

export function requireHistoryRevision(current, revision) {
  requireValue(
    revision === null || String(current) === revision,
    "记录已经更新，请刷新后继续。",
    409,
  );
}

export function historyPage(state, { source, limit, offset, revision }) {
  requireHistoryRevision(state.revision, revision);
  const visible = publicWorkspace(state)
    .attempts.filter((item) => matchesSource(item, source))
    .sort((a, b) => b.at - a.at);
  const end = offset + limit;
  return {
    revision: state.revision,
    items: visible.slice(offset, end),
    next: end < visible.length ? end : null,
  };
}
