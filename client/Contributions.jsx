import { useEffect, useState } from "react";
import { api } from "./api.js";
import { useWorkspace, navigate } from "./context.jsx";
import { Button, Field, ErrorNotice, Modal } from "./ui.jsx";
import ReadingMarkdown from "./ReadingMarkdown.jsx";
const labels = {
  queued: "排队中",
  fetching: "采集清单与正文",
  analyzing: "分析分类中",
  needs_ai: "等待你的 AI 配置",
  needs_attention: "需要处理",
  partial: "部分完成",
  completed: "处理完成",
  imported: "已入共享库",
  duplicate: "已有相同来源",
  excluded: "已排除",
};
const extra = [
  ["os", "操作系统"],
  ["networks", "计算机网络"],
  ["database", "关系数据库"],
  ["android", "Android 开发"],
  ["algorithms", "数据结构与算法"],
  ["engineering", "设计模式与工程质量"],
];
export default function Contributions() {
  const { config } = useWorkspace();
  const [url, setUrl] = useState(""),
    [rights, setRights] = useState(false),
    [jobs, setJobs] = useState([]),
    [catalog, setCatalog] = useState(null);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState(null),
    [subject, setSubject] = useState("java"),
    [stage, setStage] = useState(1);
  async function refresh() {
    const [j, c] = await Promise.all([api("submissions"), api("library")]);
    setJobs(j);
    setCatalog(c);
  }
  useEffect(() => {
    if (!config.multiUser) return;
    let active = true;
    const tick = () =>
      refresh().catch((e) => {
        if (active) setError(e.message);
      });
    tick();
    const timer = setInterval(tick, 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [config.multiUser]);
  async function act(callback) {
    setBusy(true);
    setError("");
    try {
      await callback();
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!config.multiUser)
    return (
      <div className="page">
        <h1>提供知识链接</h1>
        <p>当前服务器尚未启用多用户采集功能。</p>
      </div>
    );
  const subjects = [
    ...(catalog?.subjects || []),
    ...extra
      .filter(([id]) => !catalog?.subjects.some((s) => s.id === id))
      .map(([id, title]) => ({ id, title })),
  ];
  return (
    <div className="page contributions-page">
      <div className="page-heading">
        <div>
          <h1>提供知识链接</h1>
          <p>完整技术正文进入小组共享资料库，学习记录仍属于各自账号。</p>
        </div>
      </div>
      <section className="panel settings-section">
        <form
          className="form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            act(async () => {
              await api("submissions", { url, rightsConfirmed: rights });
              setUrl("");
              setRights(false);
            });
          }}
        >
          <Field
            label="文章或 GitHub 地址"
            hint="支持公开网页、Markdown、GitHub 仓库或目录；仓库逐篇处理，单次最多 100 篇。"
          >
            <input
              type="url"
              required
              value={url}
              maxLength={2000}
              placeholder="https://…"
              onChange={(e) => setUrl(e.target.value)}
            />
          </Field>
          <p>
            分类分析使用你配置的模型，费用由你的服务提供商结算。正文、代码和表格保留，自动分类单独标注；文章中的外部参考链接保留供核对。
          </p>
          {!config.configured && (
            <p className="contribution-warning">
              尚未配置 AI；可以先提交，任务会等待你
              <button
                type="button"
                className="text-button"
                onClick={() => navigate("ai")}
              >
                配置自己的 API
              </button>
              。
            </p>
          )}
          <label className="contribution-consent">
            <input
              type="checkbox"
              required
              checked={rights}
              onChange={(e) => setRights(e.target.checked)}
            />
            我确认有权将此内容在受邀小组内共享。
          </label>
          <Button type="submit" variant="primary" busy={busy}>
            提交并采集
          </Button>
        </form>
      </section>
      <ErrorNotice message={error} />
      <h2>我的采集任务</h2>
      {!jobs.length && <p>还没有提交过链接。</p>}
      {jobs.map((job) => (
        <section
          className="panel settings-section contribution-job"
          key={job.id}
        >
          <div className="account-list-row">
            <strong>{labels[job.status] || job.status}</strong>
            {["needs_ai", "needs_attention", "partial"].includes(
              job.status,
            ) && (
              <Button
                disabled={busy}
                onClick={() =>
                  act(() => api("submissions/retry", { id: job.id }))
                }
              >
                重试未完成项
              </Button>
            )}
          </div>
          <a href={job.url} target="_blank" rel="noopener noreferrer">
            {job.url}
          </a>
          <p>
            {job.total} 篇清单 · {job.imported} 入库 · {job.duplicates} 已有 ·{" "}
            {job.excluded} 排除 · {job.failed} 待处理
          </p>
          {job.error && <p role="status">{job.error}</p>}
          <details>
            <summary>逐篇查看结果与原因</summary>
            {job.items.map((item) => (
              <article key={item.id} className="contribution-item">
                <strong>{item.title}</strong>
                <span>{labels[item.status] || item.status}</span>
                {item.reason && <p>{item.reason}</p>}
                {item.sourceId ? (
                  <Button
                    onClick={() => navigate("library/source-" + item.sourceId)}
                  >
                    打开共享原文
                  </Button>
                ) : (
                  <Button
                    disabled={busy}
                    onClick={() =>
                      act(async () =>
                        setPreview(await api("submissions/item/" + item.id)),
                      )
                    }
                  >
                    核对采集正文
                  </Button>
                )}
              </article>
            ))}
          </details>
        </section>
      ))}
      {preview && (
        <Modal title="核对采集正文" onClose={() => setPreview(null)}>
          <div className="modal-body contribution-preview">
            <p>{preview.reason}</p>
            {preview.body ? (
              <>
                <ReadingMarkdown
                  markdown={preview.body.markdown}
                  source={{
                    url: preview.reference.fetchUrl || preview.reference.url,
                  }}
                  catalog={catalog}
                />
                {["excluded", "needs_attention"].includes(preview.status) && (
                  <form
                    className="form-stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      act(async () => {
                        await api("submissions/review", {
                          itemId: preview.id,
                          subjectId: subject,
                          stage,
                        });
                        setPreview(null);
                      });
                    }}
                  >
                    <h3>人工归类并保留原文</h3>
                    <p>
                      确认是可共享的技术材料后，可以纠正自动排除或分类失败。
                    </p>
                    <Field label="知识领域">
                      <select
                        value={subject}
                        onChange={(e) => {
                          setSubject(e.target.value);
                          setStage(1);
                        }}
                      >
                        {subjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="学习阶段">
                      <select
                        value={stage}
                        onChange={(e) => setStage(Number(e.target.value))}
                      >
                        {[
                          "概念入门",
                          "基本原理",
                          "关键机制",
                          "实战与排查",
                          "实现与边界",
                        ]
                          .slice(
                            0,
                            subjects.find((s) => s.id === subject)?.stages
                              ?.length || 5,
                          )
                          .map((title, i) => (
                            <option value={i + 1} key={title}>
                              {title}
                            </option>
                          ))}
                      </select>
                    </Field>
                    <Button type="submit" busy={busy}>
                      按此分类加入共享库
                    </Button>
                  </form>
                )}
              </>
            ) : (
              <p>暂未取得可核对正文，请提供可读的原文或备份链接。</p>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
