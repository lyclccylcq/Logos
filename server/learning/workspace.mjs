import { requireValue, record } from "../input.mjs";

export function draftId({ kind, targetId, turnId }, state, writing = false) {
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
export function publicWorkspace(state, user) {
  // The original owner may still have a study history on disk. Never serve
  // that history to the console, including after a shared card edit.
  if (user?.role === "admin") {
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
              const {
                reference,
                checkpoints,
                result,
                followups,
                hints,
                score,
                ...visible
              } = turn;
              return visible;
            }),
          },
    ),
  };
}
