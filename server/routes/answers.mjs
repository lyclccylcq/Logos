import { setTimeout as sleep } from "node:timers/promises";
import { evaluateAnswer, nextInterviewQuestion } from "../ai/assessment.mjs";
import { streamResponse } from "../http/response.mjs";
import { requireValue, record, textValue } from "../input.mjs";
import { startSession, endSession } from "../learning/interview.mjs";
import { publicWorkspace } from "../learning/workspace.mjs";

const duplicate = "此请求标识已用于其他回答，请刷新后重试。";
const processing = "回答正在评估，请稍候。";

async function assess(
  config,
  state,
  { id, question, point, answer, mark, sessionId, kind },
  emit,
  signal,
) {
  const depth = sessionId ? question.depth : 1;
  const result = await evaluateAnswer(
    config,
    {
      question,
      point,
      answer,
      mark,
      depth,
      history: state.attempts.filter((item) => item.pointId === point.id),
    },
    emit,
    signal,
  );
  signal.throwIfAborted();
  return {
    id,
    pointId: point.id,
    questionId: sessionId ? question.questionId : question.id,
    ...(sessionId ? { sessionId } : {}),
    text: question.text,
    reference: question.reference,
    at: Date.now(),
    answer,
    mark,
    depth,
    score: result.score,
    result,
    kind,
    source: result.source,
  };
}

export function answerRoutes({ post }, store, busy) {
  const { readWorkspace, mutateWorkspace, readDraft, aiCredentials } = store;
  function practiceResult(state, attempt) {
    return {
      attempt,
      state: publicWorkspace(state),
      draft: readDraft("practice:" + attempt.questionId),
    };
  }

  post("practice", "study", ({ body, response }) => {
    const state = readWorkspace();
    const id = textValue(body.requestId, "请求标识", 100);
    const previous = state.attempts.find((item) => item.id === id);
    if (previous) {
      requireValue(
        !previous.sessionId &&
          previous.questionId === body.questionId &&
          previous.answer === body.answer &&
          previous.mark === body.mark,
        duplicate,
        409,
      );
      return practiceResult(state, previous);
    }
    const question = record(state.questions, body.questionId, "题目");
    const point = record(state.points, question.pointId, "知识点");
    const { mark } = body;
    requireValue(
      ["answered", "unknown", "uncertain"].includes(mark),
      "回答标记无效。",
    );
    const answer = textValue(body.answer, "回答", 20_000, mark === "unknown");
    const kind = body.kind === "review" ? "review" : "practice";
    return busy.run("answer", id, processing, () =>
      streamResponse(response, async (emit, signal) => {
        const config = aiCredentials();
        emit("phase", {
          text: config.apiKey ? "正在逐项评估回答" : "正在整理自检要点",
        });
        const attempt = await assess(
          config,
          state,
          { id, question, point, answer, mark, kind },
          emit,
          signal,
        );
        const saved = mutateWorkspace((current, clearDraft) => {
          requireValue(
            !current.attempts.some((item) => item.id === id),
            duplicate,
            409,
          );
          current.attempts.unshift(attempt);
          clearDraft("practice:" + question.id, answer);
        });
        emit("result", practiceResult(saved, attempt));
      }),
    );
  });

  post("interview/start", "study", ({ body }) => {
    const { configured } = store.readConfig();
    return publicWorkspace(
      mutateWorkspace((state) => startSession(state, body, configured)),
    );
  });
  post("interview/end", "study", ({ body }) => {
    requireValue(
      !busy.has("interview", body.id),
      "请等待当前回答处理完成。",
      409,
    );
    return publicWorkspace(
      mutateWorkspace((state) => endSession(state, body.id, readDraft)),
    );
  });

  post("interview/respond", "study", ({ body, response }) => {
    const state = readWorkspace();
    const session = record(state.sessions, body.sessionId, "面试");
    const id = textValue(body.requestId, "请求标识", 100);
    const index = session.turns.findIndex((turn) => turn.id === id);
    if (index !== -1) {
      const previous = session.turns[index];
      requireValue(
        previous.role === "user" &&
          session.turns[index - 1]?.id === body.turnId &&
          previous.answer === body.answer,
        duplicate,
        409,
      );
      return { state: publicWorkspace(state) };
    }
    requireValue(
      !state.attempts.some((item) => item.id === id),
      duplicate,
      409,
    );
    requireValue(session.status === "active", "本场面试已结束。", 409);
    const current = session.turns.at(-1);
    requireValue(
      current.role === "assistant" && current.id === body.turnId,
      "当前题目已更新，请刷新。",
      409,
    );
    const answer = textValue(body.answer, "回答", 20_000);

    async function respond(emit, signal) {
      emit("phase", { text: "正在分析回答" });
      const base = record(state.questions, current.questionId, "题目");
      const point = record(state.points, base.pointId);
      const config = aiCredentials();
      // The interviewer sees the assessment. Only the next question is streamed.
      const attempt = await assess(
        config,
        state,
        {
          id,
          question: { ...base, ...current },
          point,
          answer,
          mark: "answered",
          kind: "interview",
          sessionId: session.id,
        },
        () => {},
        signal,
      );
      const count =
        session.turns.filter((turn) => turn.role === "user").length + 1;
      let next;
      if (count < session.limit) {
        emit("phase", {
          text: config.apiKey ? "正在生成追问" : "正在准备示例追问",
        });
        next = await nextInterviewQuestion(
          config,
          {
            session,
            state,
            current,
            answer,
            evaluation: attempt.result,
          },
          emit,
          signal,
        );
        if (!config.apiKey) {
          for (const chunk of next.text.match(/[\s\S]{1,10}/g) || []) {
            emit("delta", { text: chunk });
            await sleep(15, undefined, { signal });
          }
        }
      }
      signal.throwIfAborted();
      const saved = mutateWorkspace((workspace, clearDraft) => {
        const latest = record(workspace.sessions, session.id, "面试");
        requireValue(
          latest.status === "active" && latest.turns.at(-1).id === current.id,
          "面试状态已更新，请刷新。",
          409,
        );
        latest.turns.push({ ...attempt, role: "user" });
        workspace.attempts.unshift(attempt);
        clearDraft("interview:" + session.id + ":" + current.id, answer);
        if (next) latest.turns.push(next);
        else {
          latest.status = "completed";
          latest.endedAt = Date.now();
        }
      });
      emit("result", { state: publicWorkspace(saved) });
    }

    return busy.run(
      "interview",
      session.id,
      "上一条回答正在处理，请稍候。",
      () =>
        busy.run("answer", id, processing, () =>
          streamResponse(response, respond),
        ),
    );
  });
}
