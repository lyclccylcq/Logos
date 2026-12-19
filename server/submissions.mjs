import { randomUUID } from "node:crypto";
import { fail } from "./input.mjs";
import { transaction } from "./storage/transaction.mjs";
import { communityLibrary } from "./community-library.mjs";
import { publicUrl } from "./public-network.mjs";
import { articlePublisher } from "./contributions/publication.mjs";
import { submissionWorker } from "./contributions/worker.mjs";

const terminal = ["completed", "partial", "needs_attention", "needs_ai"];
export function submissionStore(database, base, dependencies) {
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

  const publisher = articlePublisher(shared, base);
  const { start, close, runOnce } = submissionWorker(
    database,
    { shared, publisher, update, detail },
    dependencies,
  );

  function requeue(job, change) {
    transaction(database, () => {
      change();
      update(job.id, "queued");
    });
    start();
  }

  return {
    start,
    close,
    runOnce,
    list(actor) {
      return database
        .prepare(
          "SELECT id FROM content_submissions WHERE user_id=? ORDER BY created_at DESC LIMIT 50",
        )
        .all(actor.id)
        .map((r) => detail(actor, r.id));
    },
    detail,
    manuscript: publisher.manuscript,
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
      start();
      return detail(actor, id);
    },
    retry(actor, id) {
      const job = owned(actor, id);
      if (!terminal.includes(job.status)) fail("任务仍在处理中。", 409);
      requeue(job, () => {
        database
          .prepare(
            "UPDATE submission_items SET status='queued' WHERE submission_id=? AND status='needs_attention'",
          )
          .run(id);
      });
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
      if (!publisher.validStage(subjectId, stage)) fail("分类或阶段无效。");
      const row = database
        .prepare("SELECT submission_id FROM submission_items WHERE id=?")
        .get(itemId);
      const job = owned(actor, row.submission_id);
      if (!terminal.includes(job.status)) fail("请等待当前采集结束。", 409);
      requeue(job, () => {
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
      });
      return detail(actor, job.id);
    },
  };
}
