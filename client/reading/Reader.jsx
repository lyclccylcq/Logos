import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { navigate } from "../context.jsx";
import { Icon, Button, ErrorNotice } from "../ui.jsx";
import ReadingMarkdown from "../ReadingMarkdown.jsx";
import {
  markdownHeadings,
  sectionMarkdown,
} from "../../shared/reading-markdown.mjs";
import { studyCatalog, planStatus } from "../../shared/study.mjs";
import { characters, subjectPath } from "./format.js";
import NoteEditor from "./NoteEditor.jsx";

function originalLink(source, section) {
  if (!section) return source.url;
  if (source.kind === "handbook")
    return section.anchor ? source.url + "#" + section.anchor : source.url;
  return source.url + `#L${section.startLine}-L${section.endLine}`;
}
const scrollTo = (id) =>
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
function Annotations({ notes }) {
  return (
    notes.length > 0 && (
      <aside className="reading-annotations" aria-label="校正与版本说明">
        <h3>
          <Icon name="info" size={17} />
          校正与版本说明
        </h3>
        {notes.map((note, index) => (
          <details key={index} open>
            <summary>{note.kind}</summary>
            <p>{note.text}</p>
            {note.sources?.length > 0 && (
              <div className="reading-verification-links">
                {note.sources.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.title}
                  </a>
                ))}
              </div>
            )}
            {note.code && (
              <details className="reading-corrected-code">
                <summary>查看补充的修正示例（保留原代码）</summary>
                <pre>
                  <code>{note.code}</code>
                </pre>
              </details>
            )}
          </details>
        ))}
      </aside>
    )
  );
}
export function Reader({
  id,
  catalog,
  onProgress,
  preview = false,
  study = false,
  plan,
  notify,
  onReading,
}) {
  const [dirty, setDirty] = useState(false);
  const daily = useMemo(
    () =>
      study && plan ? planStatus(studyCatalog(catalog).lessons, plan) : null,
    [study, catalog, plan],
  );
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const fullSource = id.startsWith("source-");
  const lessons = [...(catalog.foundations || []), ...catalog.sections];
  const meta = fullSource ? null : data || lessons.find((s) => s.id === id);
  const foundation = meta?.kind === "foundation";
  const subject = meta
    ? catalog.subjects.find((s) => s.id === meta.subjectId)
    : null;
  const stage = subject?.stages.find((s) => s.id === meta.stage);
  const completed = catalog.progress.some((p) => p.id === id && p.completed);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setData(null);
    setError("");
    api(
      "library/" + (fullSource ? "source/" + id.slice(7) : "section/" + id),
      undefined,
      { signal },
    )
      .then((value) => {
        if (!signal.aborted) setData(value);
      })
      .catch((e) => {
        if (!signal.aborted) setError(e.message);
      });
    window.scrollTo(0, 0);
    return () => {
      controller.abort();
    };
  }, [id, fullSource]);
  const parts = data ? (fullSource ? data.sections : [data]) : [];
  useEffect(() => {
    if (!onReading || !data || preview) return;
    onReading({
      id,
      sections: parts.map(({ id, title }) => ({ id, title })),
    });
    return () => onReading(null);
  }, [id, data, onReading, preview]);
  const source = data && (fullSource ? data : data.source);
  const interview = source?.kind === "interview";
  const handbook = source?.kind === "handbook";
  const android = source?.subjectId === "android";
  const FoundationContext = android ? "details" : "aside";
  const introductions = foundation
    ? []
    : (catalog.foundations || []).filter((course) =>
        (fullSource ? parts : meta ? [meta] : []).some(
          (part) =>
            part.subjectId === course.subjectId &&
            course.stages.includes(part.stage),
        ),
      );
  const toc = useMemo(
    () =>
      fullSource
        ? parts.map((part) => ({
            id: "section-" + part.id,
            text: part.title,
            level: 2,
          }))
        : parts.flatMap((part) =>
            markdownHeadings(sectionMarkdown(part), source).map((h) => ({
              ...h,
              id: part.id + "-h" + h.line,
            })),
          ),
    [data],
  );
  async function toggle(advance = false) {
    if (preview) return;
    setBusy(true);
    try {
      setError("");
      const result = await api("library/progress", {
        id,
        completed: advance || !completed,
        study: advance,
      });
      onProgress(id, result.completed);
      if (advance) {
        if (result.nextId) navigate("library/" + result.nextId + "?study=1");
        else {
          notify(daily ? "今日阅读任务已完成" : "已记录本节学习");
          navigate("home");
        }
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (error && !data)
    return (
      <div className="page reading-page">
        <Button onClick={() => navigate("library")}>返回资料库</Button>
        <ErrorNotice message={error} />
      </div>
    );
  if (!data)
    return (
      <div className="page reading-page reading-loading" role="status">
        正在读取完整正文…
      </div>
    );
  if (!fullSource && (!subject || (!foundation && !stage))) {
    return (
      <div className="page reading-page">
        <ErrorNotice
          message="这节资料的分类已更新，请重新载入目录。"
          retry={() => window.location.reload()}
        />
      </div>
    );
  }
  const similar = !fullSource
    ? catalog.sections.filter(
        (s) => s.id !== meta.id && s.topicId === meta.topicId,
      )
    : [];
  return (
    <div className="page reading-page">
      {preview && (
        <div className="admin-preview">
          <Icon name="eye" size={17} /> 只读预览 · 不记录学习进度
        </div>
      )}
      {!preview && study && !fullSource && (
        <div className="study-reader">
          <button disabled={dirty} onClick={() => navigate("home")}>
            <Icon name="home" size={15} /> 学习首页
          </button>
          <span>
            {daily?.queue.length
              ? "今日计划 · 已完成 " +
                daily.todayDone +
                " / " +
                daily.goal +
                " 节"
              : daily?.unread.length
                ? "提前学习"
                : "今日学习"}
          </span>
          <button disabled={dirty} onClick={() => navigate("plan")}>
            学习计划 <Icon name="chevron" size={14} />
          </button>
        </div>
      )}
      <div className="reading-breadcrumb">
        <button onClick={() => navigate("library")}>
          {preview ? "资料管理" : "八股资料库"}
        </button>
        <span>/</span>
        {subject ? (
          <button onClick={() => navigate(subjectPath(subject.id))}>
            {subject.title}
          </button>
        ) : (
          <button onClick={() => navigate("library?view=sources")}>
            来源文章
          </button>
        )}
        {stage && (
          <>
            <span>/</span>
            <span>{stage.title}</span>
          </>
        )}
      </div>
      <header className="reading-title">
        <div className="reading-eyebrow">
          {interview
            ? fullSource
              ? "Logos 原创面试问答"
              : `第 ${meta.sequence} 节 · 面试问答`
            : fullSource
              ? handbook
                ? "手册选读"
                : "按原文章阅读"
              : foundation
                ? `基础课程 · 约 ${meta.readingMinutes} 分钟`
                : `第 ${meta.sequence} 节 · ${stage.title}`}
        </div>
        <h1>{fullSource ? source.title : meta.title}</h1>
        <p>
          {interview
            ? "先独立作答，再对照推演与追问。每题末尾附有核对依据。"
            : handbook
              ? fullSource
                ? `共 ${parts.length} 节，按来源顺序保留基础知识和技术面试问答。`
                : "选自私有学习资料，核对原文可能需要分享密码。"
              : fullSource
                ? `${parts.length} 个原文章节 · 技术正文完整保留`
                : foundation
                  ? meta.summary
                  : "沿着学习顺序阅读，正文保留原作者的问答、代码、表格和上下文。"}
        </p>
        <div className="reading-source-meta">
          <span>{source.repository}</span>
          {handbook && meta?.startPage && (
            <span>
              原文第 {meta.startPage}
              {meta.endPage !== meta.startPage && "–" + meta.endPage} 页
            </span>
          )}
          {source.classification && (
            <span>
              分类已由 @{source.classification.by} 核对 ·{" "}
              {new Date(source.classification.at).toLocaleDateString()}
            </span>
          )}
          <span>
            {characters(parts.reduce((n, p) => n + p.markdown.length, 0))}
          </span>
          {!foundation && !interview && !source.manual && (
            <a
              href={originalLink(source, meta)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {source.resolution === "mirror" ? "核对公开备份 ↗" : "核对原文 ↗"}
            </a>
          )}
          {source.originalUrl && source.originalUrl !== source.url && (
            <a
              href={source.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              仓库所列原文入口 ↗
            </a>
          )}
          {!fullSource && !foundation && (
            <button onClick={() => navigate("library/source-" + source.id)}>
              {handbook ? "阅读本册选文" : "阅读整篇资料"}
            </button>
          )}
        </div>
      </header>
      {!fullSource && (
        <div className="reading-learning-context">
          <strong>
            {foundation ? "本课学习目标" : "学习主题"}：{meta.topicTitle}
          </strong>
          {(foundation || stage.description !== meta.topicTitle) && (
            <p>
              {foundation
                ? preview
                  ? meta.summary
                  : "先理解概念，跟着例子推演，再用自检确认；已读只记录阅读进度，不自动代表已掌握。"
                : stage.description}
            </p>
          )}
          {foundation && meta.prerequisites?.length > 0 && (
            <div>
              本课前置：
              {meta.prerequisites.map((id) => (
                <button key={id} onClick={() => navigate("library/" + id)}>
                  {lessons.find((item) => item.id === id)?.title}
                </button>
              ))}
            </div>
          )}
          {subject.prerequisites.length > 0 && (
            <div>
              前置领域：
              {subject.prerequisites.map((id) => (
                <button key={id} onClick={() => navigate(subjectPath(id))}>
                  {catalog.subjects.find((s) => s.id === id).title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {introductions.length > 0 && (
        <FoundationContext
          className="reading-foundation-context"
          aria-label="本节前置概念"
        >
          {android ? (
            <summary>复习前置知识 · {introductions.length} 节基础课</summary>
          ) : (
            <h2>先理解概念，再读原文</h2>
          )}
          <p>
            如果术语还不熟悉，从下面的基础课开始。讲解、示例和自检与原文分别保留。
          </p>
          <div className="reading-foundation-links">
            {introductions.map((course) => (
              <button
                key={course.id}
                onClick={() => navigate("library/" + course.id)}
              >
                <span>基础课</span>
                {course.title}
                <small>约 {course.readingMinutes} 分钟 ↗</small>
              </button>
            ))}
          </div>
          {!fullSource && (
            <dl className="reading-concepts">
              {introductions
                .flatMap((course) => course.concepts)
                .slice(0, android ? undefined : 7)
                .map(({ term, definition }) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{definition}</dd>
                  </div>
                ))}
            </dl>
          )}
        </FoundationContext>
      )}
      <div className="reading-reader-layout">
        <article className="reading-body">
          <details className="reading-mobile-toc">
            <summary>本页目录 · {toc.length}</summary>
            {toc.map((h) => (
              <button key={h.id} onClick={() => scrollTo(h.id)}>
                {h.text}
              </button>
            ))}
          </details>
          {parts.map((part) => (
            <section
              key={part.id}
              id={"section-" + part.id}
              className="reading-original-section"
            >
              {fullSource && (
                <div className="reading-source-section-label">
                  <span>
                    {interview || part.kind === "handbook-question"
                      ? "面试问答"
                      : "原文章节"}
                  </span>
                  <button onClick={() => navigate("library/" + part.id)}>
                    按学习顺序读本节 ↗
                  </button>
                </div>
              )}
              <Annotations notes={part.notes || []} />
              <ReadingMarkdown
                markdown={sectionMarkdown(part, fullSource)}
                source={source}
                prefix={part.id}
                catalog={catalog}
              />
            </section>
          ))}
          {!fullSource && (
            <>
              {!preview && (
                <>
                  <ErrorNotice message={error} />
                  <div className="reading-end">
                    {study && (
                      <Button
                        icon="check"
                        variant="primary"
                        disabled={busy || dirty}
                        onClick={() => toggle(true)}
                      >
                        {completed
                          ? "继续学习"
                          : daily && daily.queue.length > 1
                            ? "完成并学习下一节"
                            : "完成并返回首页"}
                      </Button>
                    )}
                    <Button
                      icon="check"
                      variant={completed || study ? "secondary" : "primary"}
                      onClick={() => toggle()}
                      disabled={busy}
                    >
                      {completed
                        ? "已读完 · 点击取消"
                        : foundation
                          ? "标记本课已读"
                          : "标记本节已读"}
                    </Button>
                    <span>
                      {dirty && study
                        ? "请先保存笔记再继续"
                        : "阅读状态保存在服务器"}
                    </span>
                  </div>
                  <NoteEditor key={id} id={id} onDirty={setDirty} />
                </>
              )}
              <nav className="reading-pagination" aria-label="学习顺序">
                {meta.previousId ? (
                  <button
                    onClick={() => navigate("library/" + meta.previousId)}
                  >
                    <small>上一节</small>
                    {lessons.find((s) => s.id === meta.previousId)?.title}
                  </button>
                ) : (
                  <span />
                )}
                {meta.nextId && (
                  <button onClick={() => navigate("library/" + meta.nextId)}>
                    <small>下一节</small>
                    {lessons.find((s) => s.id === meta.nextId)?.title}
                  </button>
                )}
              </nav>
            </>
          )}
          {similar.length > 0 && (
            <section className="reading-related">
              <h2>同主题的其他章节</h2>
              <p>保留不同问题与文章的完整视角，不把多份讲解压成一段摘要。</p>
              <details>
                <summary>展开本主题的其他 {similar.length} 节资料</summary>
                {similar.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => navigate("library/" + s.id)}
                  >
                    <span>{s.title}</span>
                    <small>
                      {
                        catalog.sources.find(
                          (source) => source.id === s.sourceId,
                        ).title
                      }
                    </small>
                  </button>
                ))}
              </details>
            </section>
          )}
        </article>
        <aside className="reading-toc">
          <strong>{fullSource ? "整篇目录" : "本节目录"}</strong>
          {toc.map((h) => (
            <button
              className={h.level === 3 ? "is-child" : ""}
              key={h.id}
              onClick={() => scrollTo(h.id)}
            >
              {h.text}
            </button>
          ))}
          <div className="reading-origin-note">
            {foundation ? (
              <>
                Logos 基础教学
                <br />
                概念、示例与自检独立编写，文末提供核对来源。
                <br />
                原仓库正文另行完整保留。
              </>
            ) : (
              <>
                {source.rights}
                <br />
                {handbook
                  ? "保留选中章节的原文，跳过实战与项目。"
                  : interview
                    ? "题目、示例和推演独立编写。"
                    : source.manual
                      ? "成员投稿 · " + source.submittedBy
                      : source.commit
                        ? "原文提交：" + source.commit.slice(0, 8)
                        : "公开备份快照，原始链接与版本说明见文前旁注。"}
                <br />
                {!source.submittedBy &&
                  "核对日期 · " + (source.reviewedAt || catalog.reviewedAt)}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
