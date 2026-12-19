import { randomUUID, createHash } from "node:crypto";
import { transaction } from "../storage/transaction.mjs";
import {
  articleBody,
  splitArticle,
  discoverSources,
  archiveArticleImages,
} from "../article-import.mjs";
import { fetchDocument } from "../public-network.mjs";
import { asUser } from "../request-user.mjs";

export function submissionWorker(
  database,
  { shared, publisher, update, detail },
  dependencies,
) {
  const { accounts, configured, analyze } = dependencies;
  const fetcher =
    dependencies.fetchDocument ||
    ((url) => fetchDocument(url, { signal: controller?.signal }));
  const discover =
    dependencies.discover || ((url) => discoverSources(url, fetcher));
  const imageArchive = dependencies.images || archiveArticleImages;
  let running = false,
    closed = false,
    timer,
    controller,
    work;
  function markDuplicate(item, url) {
    const duplicate = shared.existing(url);
    if (!duplicate) return false;
    database
      .prepare(
        "UPDATE submission_items SET status='duplicate',source_id=? WHERE id=?",
      )
      .run(duplicate.id, item.id);
    return true;
  }

  async function processItem(job, item, actor) {
    const reference = JSON.parse(item.reference);
    if (markDuplicate(item, reference.url)) return;
    let body;
    if (item.body) {
      body = JSON.parse(item.body);
    } else {
      const response = await fetcher(reference.fetchUrl);
      controller.signal.throwIfAborted();
      const original = response.text;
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
    if (markDuplicate(item, reference.url)) return;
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
          subjects: publisher.subjects,
        },
        controller.signal,
      );
    }
    controller.signal.throwIfAborted();
    publisher.validate(decision, parts.length);
    if (!decision.technical) {
      database
        .prepare(
          "UPDATE submission_items SET status='excluded',reason=? WHERE id=?",
        )
        .run(decision.reason.slice(0, 800), item.id);
      return;
    }
    const images = await imageArchive(
      body.markdown,
      reference,
      controller.signal,
    );
    if (accounts.byId(actor.id)?.disabled)
      throw new Error("账号已停用，已停止共享入库。");
    controller.signal.throwIfAborted();
    const result = publisher.publish({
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
          controller.signal.throwIfAborted();
          if (!references.length || references.length > 100)
            throw new Error("采集清单为空或超过单次上限。");
          transaction(database, () => {
            for (const reference of references)
              database
                .prepare(
                  "INSERT INTO submission_items(id,submission_id,reference,status) VALUES(?,?,?,'queued')",
                )
                .run(randomUUID(), job.id, JSON.stringify(reference));
          });
        }
        update(job.id, "analyzing");
        for (const item of database
          .prepare(
            "SELECT * FROM submission_items WHERE submission_id=? AND status='queued' ORDER BY rowid",
          )
          .all(job.id)) {
          if (closed) return update(job.id, "queued");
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
            if (closed) {
              database
                .prepare(
                  "UPDATE submission_items SET status='queued' WHERE id=?",
                )
                .run(item.id);
              return update(job.id, "queued");
            }
            database
              .prepare(
                "UPDATE submission_items SET status='needs_attention',reason=? WHERE id=?",
              )
              .run((e.message || "采集失败").slice(0, 800), item.id);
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
        if (closed) return update(job.id, "queued");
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
    runOnce: tick,
  };
}
