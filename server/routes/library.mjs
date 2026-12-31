import { requireValue, textValue } from "../input.mjs";
import { planStatus, studyCatalog } from "../../shared/study.mjs";

function sendImage(response, asset) {
  requireValue(asset, "原图暂不可用。", 404);
  response.writeHead(200, {
    "Content-Type": asset.mime,
    "Cache-Control": "private, max-age=86400",
  });
  response.end(asset.content);
}

export function libraryRoutes(
  { get, post },
  { library, readWorkspace, accounts },
) {
  get("library", "shared", ({ user, query }) =>
    library.catalog({
      preview: user?.role === "admin",
      includeCategories: Boolean(accounts),
      since: query?.get("since"),
      metadataOnly: query?.get("metadata") === "1",
    }),
  );
  get("library/search", "shared", ({ query }) => {
    const track = query.get("track");
    requireValue(
      track === null ||
        track === "bank" ||
        track === "lesson" ||
        ["javaup", "supplement", "archive", "interview"].includes(track),
      "资料分区无效。",
    );
    return library.search(
      textValue(query.get("q"), "搜索词", 200),
      query.get("subject"),
      track,
    );
  });
  get("library/section/:id", "shared", ({ id }) => {
    const section = library.section(id);
    requireValue(section, "这节正文尚未导入，请先查看其他资料。", 404);
    return section;
  });
  get("library/source/:id", "shared", ({ id }) => {
    const source = library.document(id);
    requireValue(source, "这篇正文尚未导入，请先查看其他资料。", 404);
    return source;
  });
  get("library/asset/:id", "shared", ({ id, response }) =>
    sendImage(response, library.asset(id)),
  );
  get("library/image", "shared", ({ query, response }) =>
    sendImage(response, library.image(query.get("url") || "")),
  );

  get("library/note", "study", ({ query }) => {
    const id = query.get("id");
    requireValue(library.hasSection(id), "资料章节不存在。", 404);
    return library.note(id);
  });
  post("library/note", "study", ({ body }) => {
    requireValue(library.hasSection(body.id), "资料章节不存在。", 404);
    requireValue(
      Number.isSafeInteger(body.version) && body.version >= 0,
      "笔记版本无效。",
    );
    return library.saveNote(
      body.id,
      textValue(body.content, "笔记", 30_000, true),
      body.version,
    );
  });
  post("library/progress", "study", ({ body }) => {
    requireValue(library.hasSection(body.id), "资料章节不存在。", 404);
    requireValue(typeof body.completed === "boolean", "阅读状态无效。");
    const saved = library.complete(body.id, body.completed);
    if (body.study && body.completed) {
      const status = planStatus(
        studyCatalog(library.catalog()).lessons,
        readWorkspace().studyPlan,
      );
      // Only a reader who started ahead of schedule should go past today's goal.
      const remaining = body.ahead === true ? status?.unread : status?.queue;
      saved.nextId = remaining?.[0]?.id || null;
    }
    return saved;
  });
  if (accounts)
    post("admin/classify", "admin", ({ user, body }) =>
      library.classify(user, body),
    );
}

export function submissionRoutes({ get, post }, submissions) {
  get("submissions", "shared", ({ user }) => submissions.list(user));
  get("submissions/item/:id", "shared", ({ user, id }) =>
    submissions.preview(user, id),
  );
  get("submissions/:id", "shared", ({ user, id }) =>
    submissions.detail(user, id),
  );
  post("submissions", "shared", ({ user, body, response }) => {
    response.statusCode = 202;
    return submissions.create(user, body);
  });
  post("submissions/manuscript", "shared", ({ user, body }) =>
    submissions.manuscript(user, body),
  );
  post("submissions/retry", "shared", ({ user, body, response }) => {
    response.statusCode = 202;
    return submissions.retry(user, body.id);
  });
  post("submissions/review", "shared", ({ user, body, response }) => {
    response.statusCode = 202;
    return submissions.review(user, body);
  });
}
