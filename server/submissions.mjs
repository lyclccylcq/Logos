import { randomUUID, createHash } from "node:crypto";
import {
  communityLibrary,
  additionalSubjects,
  hash,
} from "./community-library.mjs";
import {
  articleBody,
  splitArticle,
  discoverSources,
  archiveArticleImages,
} from "./article-import.mjs";
import { fetchDocument, publicUrl } from "./public-network.mjs";
import { asUser } from "./request-user.mjs";

const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { status, public: true });
};
const terminal = ["completed", "partial", "needs_attention", "needs_ai"];
export function submissionStore(database, base, dependencies) {
  const { accounts, configured, analyze } = dependencies;
  const fetcher =
    dependencies.fetchDocument ||
    ((url) => fetchDocument(url, { signal: controller?.signal }));
  const discover =
    dependencies.discover || ((url) => discoverSources(url, fetcher));
  const imageArchive = dependencies.images || archiveArticleImages;
  const shared = communityLibrary(database, base);
  database.exec(`CREATE TABLE IF NOT EXISTS content_submissions(
    id TEXT PRIMARY KEY,user_id TEXT NOT NULL,url TEXT NOT NULL,status TEXT NOT NULL,
    error TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS submission_items(
    id TEXT PRIMARY KEY,submission_id TEXT NOT NULL,reference TEXT NOT NULL,status TEXT NOT NULL,
    reason TEXT NOT NULL DEFAULT '',raw TEXT,body TEXT,source_id TEXT,review TEXT);`);
  database.exec(
    "UPDATE content_submissions SET status='queued' WHERE status IN ('fetching','analyzing')",
  );
  database.exec(
    "UPDATE submission_items SET status='queued' WHERE status='analyzing'",
  );
  let running = false,
    closed = false,
    timer,
    controller,
    work;
  const statuses = (id) =>
    database
      .prepare(
        "SELECT id,reference,status,reason,source_id AS sourceId FROM submission_items WHERE submission_id=? ORDER BY rowid",
      )
      .all(id)
      .map(({ reference, ...row }) => ({ ...row, ...JSON.parse(reference) }));
  function owned(actor, id) {
    const row = database
      .prepare("SELECT * FROM content_submissions WHERE id=?")
      .get(id);
    if (!row || row.user_id !== actor.id) fail("采集任务不存在。", 404);
    return row;
  }
  function detail(actor, id) {
    const row = owned(actor, id),
      items = statuses(id);
    return {
      id: row.id,
      url: row.url,
      status: row.status,
      error: row.error,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      items,
      total: items.length,
      imported: items.filter((s) => s.status === "imported").length,
      excluded: items.filter((s) => s.status === "excluded").length,
      duplicates: items.filter((s) => s.status === "duplicate").length,
      failed: items.filter((s) => s.status === "needs_attention").length,
    };
  }
  const update = (id, status, error = "") =>
    database
      .prepare(
        "UPDATE content_submissions SET status=?,error=?,updated_at=? WHERE id=?",
      )
      .run(status, error.slice(0, 800), Date.now(), id);
  async function processItem(job, item, actor) {
    const reference = JSON.parse(item.reference);
    const duplicate = shared.existing(reference.url);
    if (duplicate) {
      database
        .prepare(
          "UPDATE submission_items SET status='duplicate',source_id=? WHERE id=?",
        )
        .run(duplicate.id, item.id);
      return;
    }
    let body, original;
    if (item.body) {
      body = JSON.parse(item.body);
      original = item.raw;
    } else {
      const response = await fetcher(reference.fetchUrl);
      original = response.text;
      if (reference.gitBlob) {
        const bytes = Buffer.from(original);
        if (
          createHash("sha1")
            .update("blob " + bytes.length + "\0")
            .update(bytes)
            .digest("hex") !== reference.gitBlob
        )
          throw new Error("取得的 Markdown 与固定 Git Blob 不一致，未导入。");
      }
      body = articleBody(response);
      const retained = database
        .prepare(
          "SELECT coalesce(sum(length(raw)),0) AS n FROM submission_items WHERE submission_id=?",
        )
        .get(job.id).n;
      if (retained + original.length > 20_000_000)
        throw new Error(
          "此任务正文总量超过 2000 万字符，请分目录提交，未截断原文。",
        );
      if (!reference.repository) {
        reference.url = response.url;
        reference.fetchUrl = response.url;
      }
      database
        .prepare(
          "UPDATE submission_items SET raw=?,body=?,reference=? WHERE id=?",
        )
        .run(
          original,
          JSON.stringify(body),
          JSON.stringify(reference),
          item.id,
        );
    }
    const resolvedDuplicate = shared.existing(reference.url);
    if (resolvedDuplicate) {
      database
        .prepare(
          "UPDATE submission_items SET status='duplicate',source_id=? WHERE id=?",
        )
        .run(resolvedDuplicate.id, item.id);
      return;
    }
    const parts = splitArticle(body.markdown);
    let decision = item.review ? JSON.parse(item.review) : null;
    if (!decision) {
      if (!configured()) {
        update(
          job.id,
          "needs_ai",
          "请先保存你自己的 AI API 配置，再重试此任务。",
        );
        return "needs_ai";
      }
      decision = await analyze(
        {
          title: body.title,
          url: reference.url,
          sample: body.markdown.slice(0, 16000),
          sections: parts.map((p, index) => ({ index, title: p.title })),
          subjects: [...base.subjects, ...additionalSubjects].map((s) => ({
            id: s.id,
            title: s.title,
            stages: s.stages.map((stage) => ({
              id: stage.id,
              title: stage.title,
            })),
          })),
        },
        controller.signal,
      );
    }
    if (
      typeof decision.technical !== "boolean" ||
      typeof decision.reason !== "string"
    )
      throw new Error("模型分类结果不完整，请重试或人工归类。");
    if (!decision.technical) {
      database
        .prepare(
          "UPDATE submission_items SET status='excluded',reason=? WHERE id=?",
        )
        .run(decision.reason.slice(0, 800), item.id);
      return;
    }
    const allowed = new Set(
      [...base.subjects, ...additionalSubjects].map((s) => s.id),
    );
    const maxStage =
      [...base.subjects, ...additionalSubjects].find(
        (s) => s.id === decision.subjectId,
      )?.stages.length || 0;
    if (
      !allowed.has(decision.subjectId) ||
      !Number.isInteger(decision.stage) ||
      decision.stage < 1 ||
      decision.stage > maxStage
    )
      throw new Error("模型给出的分类或阶段无效，未发布正文。");
    const levels = decision.sections;
    if (
      levels !== undefined &&
      (!Array.isArray(levels) ||
        levels.length !== parts.length ||
        !parts.every((_, i) =>
          levels.some(
            (s) =>
              s.index === i &&
              Number.isInteger(s.stage) &&
              s.stage >= 1 &&
              s.stage <= maxStage,
          ),
        ))
    )
      throw new Error("章节阶段未完整覆盖原文，请重试或人工归类。");
    const images = await imageArchive(
      body.markdown,
      reference,
      controller.signal,
    );
    if (accounts.byId(actor.id)?.disabled)
      throw new Error("账号已停用，已停止共享入库。");
    controller.signal.throwIfAborted();
    const result = publish({
      actor,
      reference,
      body,
      parts,
      decision,
      images,
      reviewed: item.review,
    });
    database
      .prepare(
        "UPDATE submission_items SET status=?,reason=?,source_id=? WHERE id=?",
      )
      .run(
        result.duplicate ? "duplicate" : "imported",
        decision.reason.slice(0, 800),
        result.sourceId,
        item.id,
      );
  }
  function publish({
    actor,
    reference,
    body,
    parts,
    decision,
    images,
    reviewed,
    manual = false,
  }) {
    const levels = decision.sections;
    const sourceId = "shared-" + hash(reference.url).slice(0, 24);
    const source = {
      id: sourceId,
      title: body.title,
      ...(manual ? { manual: true } : {}),
      url: reference.url,
      kind: "community",
      repository: reference.repository || "用户共享 · " + actor.username,
      commit: reference.commit || "",
      path: reference.path || "",
      gitBlob: reference.gitBlob || null,
      subjectId: decision.subjectId,
      sectionIds: parts.map((_, i) => "read-" + sourceId + "-" + (i + 1)),
      sha256: body.rawSha256,
      bodySha256: body.bodySha256,
      retainedCharacters: body.markdown.length,
      lineCount: body.markdown.split("\n").length,
      retainedRanges: [{ start: 1, end: body.markdown.split("\n").length }],
      excludedRanges: [],
      rights: manual
        ? "成员提供的补充资料，仅供受邀小组学习。"
        : "提交者确认有权在受邀小组内共享；来源许可仍以原站为准。",
      submittedBy: actor.username,
      extraction: body.extraction,
      resolution: "community",
      note: manual
        ? "成员按学习阶段手动归类，完整保留提交的正文。"
        : "正文完整保存；分类依据为目录与正文样本，未用模型摘要替换原文。",
      unavailableFigures: images.missing.length,
    };
    const sections = parts.map((p, index) => ({
      id: source.sectionIds[index],
      sourceId,
      subjectId: decision.subjectId,
      stage: levels?.find((s) => s.index === index)?.stage || decision.stage,
      title: p.title,
      originalHeading: p.title,
      sequence: 1e6 + index,
      topicId: "topic-" + sourceId,
      topicTitle: source.title,
      characters: p.markdown.length,
      startLine: body.markdown.slice(0, p.start).split("\n").length,
      endLine: body.markdown.slice(0, p.end).split("\n").length,
      codeBlocks:
        p.markdown
          .split("\n")
          .filter((line) =>
            line.trimStart().startsWith(String.fromCharCode(96).repeat(3)),
          ).length / 2,
      markdown: p.markdown,
      sha256: hash(p.markdown),
      notes: [
        {
          kind: reviewed ? "提交者人工分类" : "自动分类 · 待核对",
          text: decision.reason.slice(0, 800),
        },
        ...(images.missing.length
          ? [
              {
                kind: "配图缺口",
                text: images.missing.length + " 张图片暂未归档，原图链接保留。",
              },
            ]
          : []),
      ],
    }));
    const result = shared.publish(source, sections, actor.id, images.assets);
    return { ...result, firstId: source.sectionIds[0] };
  }
  async function process(job) {
    const actor = accounts.byId(job.user_id);
    if (!actor || actor.disabled) {
      update(job.id, "needs_attention", "提交账号已停用。");
      return;
    }
    await asUser(actor, async () => {
      update(job.id, "fetching");
      try {
        if (
          !database
            .prepare("SELECT 1 FROM submission_items WHERE submission_id=?")
            .get(job.id)
        ) {
          const references = await discover(job.url);
          if (!references.length || references.length > 100)
            throw new Error("采集清单为空或超过单次上限。");
          database.exec("BEGIN IMMEDIATE");
          try {
            for (const reference of references)
              database
                .prepare(
                  "INSERT INTO submission_items(id,submission_id,reference,status) VALUES(?,?,?,'queued')",
                )
                .run(randomUUID(), job.id, JSON.stringify(reference));
            database.exec("COMMIT");
          } catch (e) {
            database.exec("ROLLBACK");
            throw e;
          }
        }
        update(job.id, "analyzing");
        for (const item of database
          .prepare(
            "SELECT * FROM submission_items WHERE submission_id=? AND status='queued' ORDER BY rowid",
          )
          .all(job.id)) {
          if (closed) return;
          database
            .prepare(
              "UPDATE submission_items SET status='analyzing' WHERE id=?",
            )
            .run(item.id);
          try {
            const state = await processItem(job, item, actor);
            if (state === "needs_ai") {
              database
                .prepare(
                  "UPDATE submission_items SET status='queued' WHERE id=?",
                )
                .run(item.id);
              return;
            }
          } catch (e) {
            database
              .prepare(
                "UPDATE submission_items SET status='needs_attention',reason=? WHERE id=?",
              )
              .run((e.message || "采集失败").slice(0, 800), item.id);
            if (closed)
              database
                .prepare(
                  "UPDATE submission_items SET status='queued' WHERE id=?",
                )
                .run(item.id);
          }
        }
        if (closed) {
          update(job.id, "queued");
          return;
        }
        const results = detail(actor, job.id);
        update(
          job.id,
          results.failed
            ? results.imported
              ? "partial"
              : "needs_attention"
            : "completed",
        );
      } catch (e) {
        update(
          job.id,
          "needs_attention",
          (e.message || "采集失败").slice(0, 800),
        );
      }
    });
  }
  async function tick() {
    if (running || closed) return;
    const job = database
      .prepare(
        "SELECT * FROM content_submissions WHERE status='queued' ORDER BY created_at LIMIT 1",
      )
      .get();
    if (!job) return;
    running = true;
    controller = new AbortController();
    try {
      work = process(job);
      await work;
    } finally {
      running = false;
      if (!closed) wake();
    }
  }
  function wake() {
    clearTimeout(timer);
    if (!closed) {
      timer = setTimeout(tick, 50);
      timer.unref();
    }
  }
  return {
    start: wake,
    async close() {
      closed = true;
      clearTimeout(timer);
      controller?.abort();
      await work;
    },
    list(actor) {
      return database
        .prepare(
          "SELECT id FROM content_submissions WHERE user_id=? ORDER BY created_at DESC LIMIT 50",
        )
        .all(actor.id)
        .map((r) => detail(actor, r.id));
    },
    detail,
    manuscript(actor, { title, markdown, subjectId, stage, rightsConfirmed }) {
      if (rightsConfirmed !== true)
        fail("发布前请确认可在受邀小组内共享此内容。");
      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.length > 150 ||
        typeof markdown !== "string" ||
        !markdown.trim() ||
        markdown.length > 60000
      )
        fail("请填写标题和正文，标题最多 150 字，正文最多 60000 字。");
      const subject = [...base.subjects, ...additionalSubjects].find(
        (s) => s.id === subjectId,
      );
      if (!subject?.stages.some((s) => s.id === stage))
        fail("请选择有效的分类和阶段。");
      const parts = splitArticle(markdown);
      if (parts.length > 200) fail("每次最多可发布 200 节，请按专题分篇发布。");
      if (parts.length === 1) parts[0].title = title.trim();
      const digest = hash(markdown);
      return publish({
        actor,
        manual: true,
        reviewed: true,
        parts,
        reference: {
          url: "urn:logos:article:" + digest,
          repository: "小组补充 · " + actor.username,
        },
        body: {
          title: title.trim(),
          markdown,
          rawSha256: digest,
          bodySha256: digest,
          extraction: "markdown",
        },
        decision: {
          subjectId,
          stage,
          reason: "作者在发布时选择了分类和学习阶段。",
        },
        images: { missing: [], assets: [] },
      });
    },
    create(actor, { url, rightsConfirmed }) {
      if (rightsConfirmed !== true)
        fail("提交前请确认可在受邀小组内共享此内容。");
      if (typeof url !== "string" || url.length > 2000)
        fail("链接需要为不超过 2000 字符的地址。");
      let normalized;
      try {
        normalized = publicUrl(url);
      } catch (e) {
        fail(e.message);
      }
      normalized.hash = "";
      const active = database
        .prepare(
          "SELECT count(*) AS n FROM content_submissions WHERE user_id=? AND status IN ('queued','fetching','analyzing')",
        )
        .get(actor.id).n;
      if (active >= 3) fail("你已有 3 个采集任务在处理，请等待完成。", 429);
      const id = randomUUID(),
        now = Date.now();
      database
        .prepare(
          "INSERT INTO content_submissions(id,user_id,url,status,created_at,updated_at) VALUES(?,?,?,'queued',?,?)",
        )
        .run(id, actor.id, normalized.href, now, now);
      wake();
      return detail(actor, id);
    },
    retry(actor, id) {
      const job = owned(actor, id);
      if (!terminal.includes(job.status)) fail("任务仍在处理中。", 409);
      database
        .prepare(
          "UPDATE submission_items SET status='queued' WHERE submission_id=? AND status='needs_attention'",
        )
        .run(id);
      update(id, "queued");
      wake();
      return detail(actor, id);
    },
    preview(actor, itemId) {
      const item = database
        .prepare("SELECT * FROM submission_items WHERE id=?")
        .get(itemId);
      if (!item) fail("采集条目不存在。", 404);
      owned(actor, item.submission_id);
      return {
        id: item.id,
        status: item.status,
        reason: item.reason,
        reference: JSON.parse(item.reference),
        body: item.body ? JSON.parse(item.body) : null,
      };
    },
    review(actor, { itemId, subjectId, stage }) {
      const item = this.preview(actor, itemId);
      if (!item.body || !["excluded", "needs_attention"].includes(item.status))
        fail("此条目暂不能人工归类。");
      if (
        ![...base.subjects, ...additionalSubjects].some(
          (s) => s.id === subjectId,
        ) ||
        !Number.isInteger(stage) ||
        stage < 1 ||
        stage >
          [...base.subjects, ...additionalSubjects].find(
            (s) => s.id === subjectId,
          )?.stages.length
      )
        fail("分类或阶段无效。");
      const row = database
        .prepare("SELECT submission_id FROM submission_items WHERE id=?")
        .get(itemId);
      const job = owned(actor, row.submission_id);
      if (!terminal.includes(job.status)) fail("请等待当前采集结束。", 409);
      database
        .prepare(
          "UPDATE submission_items SET status='queued',review=? WHERE id=?",
        )
        .run(
          JSON.stringify({
            technical: true,
            subjectId,
            stage,
            reason: "提交者核对完整正文后人工归类。",
          }),
          itemId,
        );
      update(job.id, "queued");
      wake();
      return detail(actor, job.id);
    },
    async runOnce() {
      await tick();
    },
  };
}
