import {
  AIError,
  foundation,
  parseOutput,
  streamCompletion,
} from "./completion.mjs";
import { assessmentScore, DIMENSIONS } from "../../shared/learning.mjs";
import { setTimeout as sleep } from "node:timers/promises";

export async function evaluateAnswer(
  config,
  { question, point, answer, mark, history, depth },
  emit,
  signal,
) {
  if (!config.apiKey) {
    const result = {
      source: "demo",
      score: null,
      scores: null,
      summary:
        mark === "unknown"
          ? "已记录这次未答出。先理解参考答案，再用自己的语言回忆。"
          : "回答已保存。配置 AI 后，可获得基于这段回答的语义评估。",
      correct: [],
      incorrect: [],
      missing: [],
      checklist: (question.checkpoints || []).map((item) => item.label),
      improvements: ["对照关键概念逐项自检，再尝试回答追问。"],
      followups: point.title
        ? [
            question.followups?.[0]?.text ||
              "请用一个具体场景解释这个机制的边界条件。",
          ]
        : [],
    };
    for (const chunk of "回答已记录，正在整理自检要点…".match(/.{1,5}/g) ||
      []) {
      emit("delta", { text: chunk });
      await sleep(30, undefined, { signal });
    }
    return result;
  }
  const output = await streamCompletion(
    config,
    [
      {
        role: "system",
        content:
          foundation +
          "\n你担任严格且专业的评估者。按语义判断用户是否理解，允许同义表述和不同实现方案。不要按关键词计分。对照版本与事实纠错。返回 JSON 对象。",
      },
      {
        role: "user",
        content: JSON.stringify({
          task: "评估此回答。正确项和错误项必须引用用户实际原文，quote 必须是 answer 中连续存在的片段。不能把参考答案当作用户回答。",
          question: question.text,
          reference: question.reference,
          topic: point.title,
          answer,
          mark,
          depth,
          recentHistory: history.slice(0, 3).map((item) => ({
            answer: item.answer,
            summary: item.result.summary,
          })),
          schema: {
            scores: Object.fromEntries(
              Object.keys(DIMENSIONS).map((key) => [key, "0-100 integer"]),
            ),
            summary: "一句总结",
            correct: [{ note: "已正确表达的内容", quote: "用户原文" }],
            missing: ["缺少的关键概念"],
            incorrect: [{ note: "错误原因与修正", quote: "用户原文" }],
            improvements: ["具体改进建议"],
            followups: ["下一道可考察理解深度的问题，至多 2 个，不提供答案"],
          },
        }),
      },
    ],
    emit,
    signal,
    true,
  );
  let data;
  try {
    data = parseOutput(output);
  } catch {
    throw new AIError("AI 评估格式不完整，回答已保留在输入框，请重试。");
  }
  const scores = {};
  for (const key of Object.keys(DIMENSIONS)) {
    if (
      !Number.isFinite(data.scores?.[key]) ||
      data.scores[key] < 0 ||
      data.scores[key] > 100
    ) {
      throw new AIError("AI 评分格式无效，请重试。");
    }
    scores[key] = Math.round(data.scores[key]);
  }
  const strings = (items) =>
    Array.isArray(items)
      ? items.filter((item) => typeof item === "string").slice(0, 8)
      : [];
  const evidence = (items) =>
    Array.isArray(items)
      ? items
          .filter(
            (item) =>
              typeof item?.note === "string" &&
              typeof item.quote === "string" &&
              item.quote.trim() &&
              answer.includes(item.quote),
          )
          .slice(0, 8)
      : [];
  if (typeof data.summary !== "string")
    throw new AIError("AI 评估缺少总结，请重试。");
  return {
    source: "ai",
    scores,
    score: assessmentScore(scores),
    summary: data.summary,
    correct: evidence(data.correct),
    incorrect: evidence(data.incorrect),
    missing: strings(data.missing),
    improvements: strings(data.improvements),
    followups: strings(data.followups),
  };
}

export async function nextInterviewQuestion(
  config,
  { session, state, current, answer, evaluation },
  emit,
  signal,
) {
  const base = state.questions.find((item) => item.id === current.questionId);
  const point = state.points.find((item) => item.id === base?.pointId);
  if (!config.apiKey) {
    const answered = session.turns.filter(
      (turn) => turn.role === "user" && turn.questionId === current.questionId,
    ).length;
    const followup = base?.followups?.[answered];
    if (followup)
      return {
        ...current,
        ...followup,
        id: crypto.randomUUID(),
        role: "assistant",
        depth: current.depth + 1,
        followup: true,
        source: "demo",
      };
    const nextId =
      session.questionIds[
        (session.questionIds.indexOf(current.questionId) + 1) %
          session.questionIds.length
      ];
    const next = state.questions.find((item) => item.id === nextId) || base;
    return {
      ...next,
      questionId: next.id,
      id: crypto.randomUUID(),
      role: "assistant",
      depth: 1,
      followup: false,
      source: "demo",
    };
  }
  let raw = "";
  let visible = "";
  const forwardQuestion = (event, data) => {
    if (event !== "delta") return;
    raw += data.text;
    const match = raw.match(/"text"\s*:\s*"((?:[^"\\]|\\.)*)/s);
    if (!match) return;
    try {
      const next = JSON.parse('"' + match[1] + '"');
      if (next.startsWith(visible) && next.length > visible.length) {
        emit("delta", { text: next.slice(visible.length) });
        visible = next;
      }
    } catch {
      /* Wait for a complete escaped character. */
    }
  };
  const output = await streamCompletion(
    config,
    [
      {
        role: "system",
        content:
          foundation +
          "\n你是技术面试官。每次只提出一道问题。严谨、直接，结合用户刚才的回答追问遗漏、矛盾或实现细节，逐步深入。不要鼓励性寒暄，不提供答案或纠错讲解。最多围绕同一知识点追问三次，之后按面试目标切换题目。返回 JSON。",
      },
      {
        role: "user",
        content: JSON.stringify({
          mode: session.mode,
          role: session.targetRole,
          point,
          allowedQuestions: session.questionIds.map((id) => {
            const q = state.questions.find((item) => item.id === id);
            return { questionId: id, text: q?.text, reference: q?.reference };
          }),
          turns: session.turns.slice(-12).map((turn) => ({
            role: turn.role,
            text: turn.role === "user" ? turn.answer : turn.text,
          })),
          currentQuestion: current.text,
          answer,
          evaluation,
          depth: current.depth,
          schema: {
            text: "下一道面试题",
            questionId: "所属知识点的原始题目 id，必须来自 allowedQuestions",
            followup: "boolean",
            reference: "只供结束后的评估使用的参考答案",
            checkpoints: [{ label: "检查点", terms: [] }],
          },
        }),
      },
    ],
    forwardQuestion,
    signal,
    true,
  );
  let data;
  try {
    data = parseOutput(output);
  } catch {
    throw new AIError("追问生成不完整，请重试。");
  }
  if (
    typeof data.text !== "string" ||
    typeof data.reference !== "string" ||
    !session.questionIds.includes(data.questionId)
  ) {
    throw new AIError("追问内容无效，请重试。");
  }
  return {
    id: crypto.randomUUID(),
    role: "assistant",
    questionId: data.questionId,
    text: data.text.slice(0, 3000),
    reference: data.reference.slice(0, 6000),
    checkpoints: Array.isArray(data.checkpoints) ? data.checkpoints : [],
    depth:
      data.followup && data.questionId === current.questionId
        ? current.depth + 1
        : 1,
    followup: Boolean(data.followup),
    source: "ai",
  };
}
