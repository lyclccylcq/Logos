import { learningStats } from "../../shared/learning.mjs";
import { questionLimit, quoteLimit, stageSize } from "../../shared/teacher.mjs";
import { answerTeacher, summarizeTeacher, tutorReply } from "../ai/teacher.mjs";
import { streamResponse } from "../http/response.mjs";
import { requireValue, textValue, record } from "../input.mjs";

// Use server-owned titles and explicit lesson fields. Never send a full article,
// private notes, practice drafts or the hidden answers from an interview.
function teacherLesson({ library, readWorkspace }, kind, target) {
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

export function teacherRoutes({ get, post }, store, busy) {
  const { teacher, library, readWorkspace, aiCredentials } = store;

  get("teacher/thread", "study", ({ query }) => {
    const { kind, target } = Object.fromEntries(query);
    teacherLesson(store, kind, target);
    return teacher.thread(kind, target);
  });
  get("teacher/notes", "study", ({ query }) => {
    const before = Number(query.get("before") ?? Number.MAX_SAFE_INTEGER);
    requireValue(
      Number.isSafeInteger(before) && before > 0,
      "无效的分页位置。",
    );
    return teacher.page({
      summaries: query.get("view") === "summaries",
      before,
      search: textValue(query.get("q") ?? "", "搜索", 100, true).trim(),
    });
  });
  post("teacher/ask", "study", ({ body, response }) => {
    const { kind, target, depth } = body;
    const question = textValue(body.question, "问题", questionLimit).trim();
    const quote = textValue(body.quote ?? "", "引用", quoteLimit, true).trim();
    requireValue(
      ["simple", "standard", "deep"].includes(depth),
      "讲解层次无效。",
    );
    const lesson = teacherLesson(store, kind, target);
    const config = aiCredentials();
    requireValue(config.apiKey, "请先完成 AI 配置。", 409);
    return busy.run("teacher", null, "上一个问题还在回答中。", () =>
      streamResponse(response, async (emit, signal) => {
        emit("status", { text: "正在思考…" });
        const history = teacher.thread(kind, target, 4);
        const answer = await answerTeacher(
          config,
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
      }),
    );
  });
  post("teacher/summary", "study", ({ body, response }) =>
    busy.run("summary", null, "正在生成总结，请稍后查看。", async () => {
      const config = aiCredentials();
      requireValue(config.apiKey, "请先完成 AI 配置。", 409);
      const entries = teacher.stage();
      if (
        body.auto &&
        (entries.length < stageSize ||
          readWorkspace().preferences.autoSummary === false)
      )
        return { skipped: true };
      requireValue(entries.length, "暂无待总结的提问。", 409);
      const controller = new AbortController();
      response.once("close", () => controller.abort());
      const content = await summarizeTeacher(
        config,
        entries,
        controller.signal,
      );
      controller.signal.throwIfAborted();
      return {
        id: teacher.summarize(entries, content),
        count: content.gaps.length,
      };
    }),
  );

  post("tutor", "study", ({ body, response }) => {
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
        ["user", "assistant"].includes(item?.role),
        "对话角色无效。",
      );
      textValue(item.content, "消息", 10_000);
    }
    return streamResponse(response, async (emit, signal) => {
      const text = await tutorReply(
        aiCredentials(),
        {
          library,
          domainId: state.topics.find((topic) => topic.id === point.topicId)
            ?.domainId,
          point,
          question: state.questions.find((item) => item.pointId === point.id),
          messages: body.messages,
          depth: body.depth || state.preferences.depth,
          mastery: learningStats(state).points.get(point.id)?.stage,
          history: state.attempts.filter((item) => item.pointId === point.id),
        },
        emit,
        signal,
      );
      emit("result", { text });
    });
  });
}
