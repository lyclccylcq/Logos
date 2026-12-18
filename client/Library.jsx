import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api.js";
import { navigate, useWorkspace } from "./context.jsx";
import { Icon, Button, Empty, ErrorNotice } from "./ui.jsx";
import PracticeLibrary from "./PracticeLibrary.jsx";
import ReadingMarkdown from "./ReadingMarkdown.jsx";
import {
  markdownHeadings,
  sectionMarkdown,
} from "../shared/reading-markdown.mjs";
import "./reading.css";
import { studyCatalog, planStatus } from "../shared/study.mjs";
import {
  readingShelf,
  readingTrack,
  trackLabels,
} from "../shared/reading-tracks.mjs";
import { relatedReading } from "../shared/reading-entry.mjs";

function originalLink(source, section) {
  if (!section) return source.url;
  if (source.kind === "handbook")
    return section.anchor ? source.url + "#" + section.anchor : source.url;
  return source.url + `#L${section.startLine}-L${section.endLine}`;
}
const subjectPath = (id, track) =>
  "library?subject=" + id + (track ? "&view=" + track : "");
const seriesPath = (id) => "library?view=series&series=" + id;
const characters = (count) =>
  count >= 10000
    ? (count / 10000).toFixed(1) + " 万字符"
    : count.toLocaleString() + " 字符";
const scrollTo = (id) =>
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
function NoteEditor({ id, onDirty }) {
  const { notify } = useWorkspace();
  const [saved, setSaved] = useState(null),
    [text, setText] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setSaved(null);
    setText("");
    setError("");
    api("library/note?id=" + encodeURIComponent(id))
      .then((note) => {
        if (active) {
          setSaved(note);
          setText(note.content);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  useEffect(() => {
    onDirty(Boolean(saved && saved.content !== text));
  }, [saved, text, onDirty]);
  async function save() {
    setBusy(true);
    setError("");
    try {
      const note = await api("library/note", {
        id,
        content: text,
        version: saved.version,
      });
      setSaved(note);
      notify("笔记已保存到服务器");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="reading-personal-notes">
      <h2>我的笔记</h2>
      <p>原文与个人理解分别保留。</p>
      {error && <ErrorNotice message={error} />}
      <textarea
        aria-label="本节个人笔记"
        placeholder="记录自己的理解、疑问和补充例子…"
        value={text}
        disabled={!saved}
        onChange={(e) => setText(e.target.value)}
      />
      <div>
        <small>
          {saved && saved.content !== text
            ? "有未保存的修改"
            : saved?.updatedAt
              ? "已保存 · " + new Date(saved.updatedAt).toLocaleString()
              : "保存后可在其他设备继续阅读"}
        </small>
        <Button
          variant="primary"
          disabled={!saved || busy || saved.content === text}
          onClick={save}
        >
          {busy ? "保存中…" : "保存笔记"}
        </Button>
      </div>
    </section>
  );
}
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
  const meta = fullSource ? null : lessons.find((s) => s.id === id);
  const foundation = meta?.kind === "foundation";
  const subject = meta
    ? catalog.subjects.find((s) => s.id === meta.subjectId)
    : null;
  const stage = subject?.stages.find((s) => s.id === meta.stage);
  const completed = catalog.progress.some((p) => p.id === id && p.completed);
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    api("library/" + (fullSource ? "source/" + id.slice(7) : "section/" + id))
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    window.scrollTo(0, 0);
    return () => {
      active = false;
    };
  }, [id]);
  const parts = data ? (fullSource ? data.sections : [data]) : [];
  const source = data && (fullSource ? data : data.source);
  const questions =
    parts.length > 0 &&
    parts.every((part) => readingTrack(part) === "questions");
  const guide = catalog.series?.find(
    (s) =>
      s.kind === "guide" &&
      (s.id === subject?.id || s.sourceIds.includes(source?.id)),
  );
  const interview = source?.kind === "interview";
  const handbook = source?.kind === "handbook";
  const android = source?.subjectId === "android";
  const FoundationContext = android ? "details" : "aside";
  const introductions =
    foundation || questions || guide
      ? []
      : (catalog.foundations || []).filter((course) =>
          (fullSource ? parts : meta ? [meta] : []).some(
            (part) =>
              readingTrack(part) === "knowledge" &&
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
  const similar = !fullSource
    ? catalog.sections.filter(
        (s) =>
          s.id !== meta.id &&
          s.topicId === meta.topicId &&
          readingTrack(s) === readingTrack(meta),
      )
    : [];
  const planIndex = daily?.items.findIndex((item) => item.id === id) ?? -1;
  const inPlan = planIndex >= 0;
  const previousId = inPlan ? daily.items[planIndex - 1]?.id : meta?.previousId;
  const nextId = inPlan ? daily.items[planIndex + 1]?.id : meta?.nextId;
  const follow = (target) =>
    navigate("library/" + target + (inPlan ? "?study=1" : ""));
  const description = fullSource
    ? `共 ${parts.length} 节，按原文顺序阅读。`
    : foundation
      ? meta.summary
      : source.title;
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
        {guide && !preview ? (
          <button onClick={() => navigate(seriesPath(guide.id))}>
            {guide.title}
          </button>
        ) : subject ? (
          <button
            onClick={() =>
              navigate(subjectPath(subject.id, readingTrack(meta)))
            }
          >
            {!preview && trackLabels[readingTrack(meta)] + " · "}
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
          {questions
            ? fullSource
              ? interview
                ? "Logos 原创面试问答"
                : "面试题"
              : `第 ${meta.sequence} 节 · 面试题`
            : fullSource
              ? handbook
                ? "手册选读"
                : "按原文章阅读"
              : foundation
                ? `基础课程 · 约 ${meta.readingMinutes} 分钟`
                : `第 ${meta.sequence} 节 · ${stage.title}`}
        </div>
        <h1>{fullSource ? source.title : meta.title}</h1>
        <p>{description}</p>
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
      {!fullSource && !guide && !questions && (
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
                  <span>{trackLabels[readingTrack(part)]}</span>
                  <button onClick={() => navigate("library/" + part.id)}>
                    单独阅读本节 ↗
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
              <nav
                className="reading-pagination"
                aria-label={inPlan ? "计划顺序" : "学习顺序"}
              >
                {previousId ? (
                  <button disabled={dirty} onClick={() => follow(previousId)}>
                    <small>{inPlan ? "计划上一节" : "上一节"}</small>
                    {lessons.find((s) => s.id === previousId)?.title}
                  </button>
                ) : (
                  <span />
                )}
                {nextId && (
                  <button disabled={dirty} onClick={() => follow(nextId)}>
                    <small>{inPlan ? "计划下一节" : "下一节"}</small>
                    {lessons.find((s) => s.id === nextId)?.title}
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
function SourceCollection({ catalog }) {
  const repositories = [
    ...new Set(catalog.sources.map((source) => source.repository)),
  ];
  return (
    <div className="reading-source-collection">
      {repositories.map((repository) => (
        <section key={repository}>
          <h2>{repository.split("/").at(-1)}</h2>
          <p>
            {repository} ·{" "}
            {
              catalog.sources.find((source) => source.repository === repository)
                .rights
            }
          </p>
          {catalog.sources
            .filter((s) => s.repository === repository)
            .map((source) => (
              <button
                key={source.id}
                onClick={() => navigate("library/source-" + source.id)}
                disabled={!source.available}
              >
                <div>
                  <strong>{source.title}</strong>
                  <small>
                    {source.sectionIds.length} 节 ·{" "}
                    {characters(source.retainedCharacters)}
                  </small>
                </div>
                <span>
                  {source.available
                    ? source.kind === "handbook"
                      ? "阅读选文 ↗"
                      : "阅读整篇 ↗"
                    : "正文待导入"}
                </span>
              </button>
            ))}
        </section>
      ))}
    </div>
  );
}
function ReadingRedirect({ id }) {
  useEffect(() => navigate("library/" + id), [id]);
  return (
    <div className="page reading-page" role="status">
      正在打开完整学习资料…
    </div>
  );
}
function SeriesCollection({ catalog, selected }) {
  if (!catalog.series?.length) return <Empty title="专题目录尚未同步" />;
  return (
    <div className="reading-series-collection">
      {(catalog.series || [])
        .filter(
          (series) =>
            !selected || series.id === selected || series.groupId === selected,
        )
        .map((series) => (
          <section key={series.id}>
            <h2>{series.title}</h2>
            <p>{series.description}</p>
            {series.kind === "guide" && (
              <Button onClick={() => navigate(subjectPath(series.id))}>
                按章节查阅与搜索
              </Button>
            )}
            <ol>
              {series.sourceIds.map((id, index) => {
                const source = catalog.sources.find((s) => s.id === id);
                if (!source) return null;
                return (
                  <li key={id}>
                    <span className="reading-order">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <strong>{source.title}</strong>
                      <p>
                        {source.sectionIds.length} 节 ·{" "}
                        {characters(source.retainedCharacters)}
                        {source.resolution === "historical"
                          ? " · 已从历史提交恢复"
                          : ""}
                      </p>
                      {source.note && <small>{source.note}</small>}
                    </div>
                    <Button
                      disabled={!source.available}
                      onClick={() => navigate("library/source-" + id)}
                    >
                      {source.available
                        ? source.kind === "handbook"
                          ? "阅读选文"
                          : "阅读全文"
                        : source.sectionIds.length
                          ? "正文待导入"
                          : "全文待恢复"}
                    </Button>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
    </div>
  );
}
function SourceCoverage({ catalog }) {
  const entries = catalog.coverage || [];
  const [filter, setFilter] = useState("all");
  const sources = new Map(catalog.sources.map((s) => [s.id, s]));
  const readable = (row) => sources.get(row.sourceId)?.available;
  const status = (row) => {
    if (!row.sourceId)
      return row.status === "reference" ? "参考入口" : "非技术内容排除";
    if (readable(row))
      return row.status === "handbook" ? "选文可读" : "全文可读";
    return sources.get(row.sourceId)?.sectionIds.length
      ? "正文待导入"
      : "原文待恢复";
  };
  return (
    <section className="reading-coverage">
      <h2>逐条核对来源覆盖</h2>
      <p>
        核对各来源的收录范围。手册选文只包含基础知识和面试题，未导入或待恢复的正文单独标记。
      </p>
      <div className="reading-coverage-counts">
        <Button onClick={() => setFilter("all")}>全部 {entries.length}</Button>
        {[
          "全文可读",
          ...(entries.some((row) => row.status === "handbook")
            ? ["选文可读"]
            : []),
          "正文待导入",
          "原文待恢复",
          "参考入口",
          "非技术内容排除",
        ].map((value) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            aria-pressed={filter === value}
          >
            {value}{" "}
            <strong>
              {entries.filter((row) => status(row) === value).length}
            </strong>
          </button>
        ))}
      </div>
      <div>
        {entries
          .filter((row) => filter === "all" || status(row) === filter)
          .map((row, index) => (
            <article key={index}>
              <div>
                <strong>{row.title}</strong>
                <small>
                  {row.repository}
                  {row.line ? ` · README 第 ${row.line} 行` : ""}
                </small>
                <p>{row.reason}</p>
                {row.manual ? (
                  <a href={"#/library/source-" + row.sourceId}>
                    阅读补充资料 ↗
                  </a>
                ) : (
                  <a href={row.url} target="_blank" rel="noopener noreferrer">
                    {row.status === "handbook"
                      ? "核对手册 ↗"
                      : "核对仓库入口 ↗"}
                  </a>
                )}
              </div>
              <span
                className={
                  row.sourceId && !readable(row)
                    ? "reading-coverage-missing"
                    : ""
                }
              >
                {status(row)}
              </span>
              {readable(row) && (
                <Button
                  onClick={() => navigate("library/source-" + row.sourceId)}
                >
                  {row.status === "handbook" ? "阅读选文" : "阅读全文"}
                </Button>
              )}
            </article>
          ))}
      </div>
    </section>
  );
}
export default function Library({ pointId, query }) {
  const [legacyBackend, setLegacyBackend] = useState(false);
  const [catalog, setCatalog] = useState(null),
    [error, setError] = useState(""),
    [search, setSearch] = useState(""),
    [results, setResults] = useState(null),
    [searching, setSearching] = useState(false);
  const { state, notify } = useWorkspace();
  const load = useCallback(() => {
    setError("");
    return api("library")
      .then((value) => {
        setCatalog(value);
        setLegacyBackend(false);
      })
      .catch((e) => {
        if ([404, 405].includes(e.status)) setLegacyBackend(true);
        else setError(e.message);
      });
  }, []);
  useEffect(() => {
    load();
  }, []);
  const requested = query.get("view");
  const requestedSubject = query.get("subject") || "java";
  const shelf = useMemo(
    () => catalog && readingShelf(catalog, requestedSubject, requested),
    [catalog, requestedSubject, requested],
  );
  const track = shelf?.track || "knowledge";
  const view = !requested || requested === "path" ? track : requested;
  const subjectId = shelf?.subject?.id;
  useEffect(() => {
    setSearch("");
    setResults(null);
  }, [subjectId, view]);
  useEffect(() => {
    if (!search.trim() || !subjectId) {
      setResults(null);
      setSearching(false);
      return;
    }
    let active = true;
    setSearching(true);
    const timer = setTimeout(
      () =>
        api(
          "library/search?q=" +
            encodeURIComponent(search.trim()) +
            "&subject=" +
            encodeURIComponent(subjectId) +
            "&track=" +
            track,
        )
          .then((value) => {
            if (active) {
              setResults(value.filter((item) => readingTrack(item) === track));
              setSearching(false);
            }
          })
          .catch((e) => {
            if (active) {
              setError(e.message);
              setSearching(false);
            }
          }),
      250,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, subjectId, track]);
  if (legacyBackend)
    return (
      <>
        <div className="reading-legacy-notice reading-rollout-notice">
          <span>
            完整资料正在同步，可先查看已有练习；同步完成后可重新读取。
          </span>
          <Button onClick={load}>重新读取</Button>
        </div>
        <PracticeLibrary
          pointId={
            pointId &&
            !pointId.startsWith("read-") &&
            !pointId.startsWith("source-")
              ? pointId
              : undefined
          }
          query={query}
        />
      </>
    );
  if (
    (pointId &&
      !pointId.startsWith("read-") &&
      !pointId.startsWith("source-")) ||
    view === "cards"
  ) {
    const point = pointId && state.points.find((p) => p.id === pointId);
    const source = point?.sources?.find((s) => s.kind === "repository");
    if (point && !point.sharedBy && catalog && view !== "cards") {
      const reading = relatedReading(
        point,
        catalog,
        state.topics.find((t) => t.id === point.topicId)?.domainId,
      );
      const target =
        reading.primary.find((item) =>
          catalog.sources.some(
            (source) => source.id === item.sourceId && source.available,
          ),
        ) || reading.foundations[0];
      if (target) return <ReadingRedirect id={target.id} />;
    }
    return (
      <>
        <div className="reading-legacy-notice">
          <span>
            这里是练习卡片。完整课程、系列原文和覆盖清单在学习资料库。
          </span>
          <Button
            onClick={() =>
              navigate(
                point
                  ? subjectPath(
                      { ai: "llm", messaging: "kafka" }[
                        state.topics.find((t) => t.id === point.topicId)
                          ?.domainId
                      ] ||
                        state.topics.find((t) => t.id === point.topicId)
                          ?.domainId ||
                        "java",
                    )
                  : source && catalog?.sources.some((s) => s.id === source.id)
                    ? "library/source-" + source.id
                    : "library",
              )
            }
          >
            学习基础与完整资料
          </Button>
        </div>
        <PracticeLibrary pointId={pointId} query={query} />
      </>
    );
  }
  if (error && !catalog)
    return (
      <div className="page reading-page">
        <ErrorNotice message={error} />
        <Button onClick={load}>重新读取资料库</Button>
      </div>
    );
  if (!catalog)
    return (
      <div className="page reading-page reading-loading" role="status">
        正在读取八股资料库…
      </div>
    );
  if (pointId)
    return (
      <Reader
        key={pointId}
        id={pointId}
        study={query.get("study") === "1"}
        plan={state.studyPlan}
        notify={notify}
        catalog={catalog}
        onProgress={(id, completed) =>
          setCatalog((value) => ({
            ...value,
            progress: [
              ...value.progress.filter((row) => row.id !== id),
              { id, completed, updatedAt: Date.now() },
            ],
          }))
        }
      />
    );
  const { subjects, subject, foundations, sections: rows, counts } = shelf;
  const questions = track === "questions";
  const guide = track === "guide";
  const available = new Set(
    catalog.sources.filter((s) => s.available).map((s) => s.id),
  );
  const read = new Set(
    catalog.progress.filter((p) => p.completed).map((p) => p.id),
  );
  const open = (section) => navigate("library/" + section.id);
  return (
    <div className="page reading-page">
      <header className="page-heading">
        <div>
          <div className="reading-eyebrow">
            YOUR INTERVIEW KNOWLEDGE LIBRARY
          </div>
          <h1>八股资料库</h1>
          <p>按领域查阅基础知识和面试题，也可以在学习计划中按阶段搭配。</p>
        </div>
        <Button onClick={() => navigate("library?view=cards")}>
          练习卡片 <Icon name="chevron" size={13} />
        </Button>
      </header>
      <div className="reading-stat-strip">
        <span>
          <strong>
            {catalog.sources.filter((source) => source.available).length} /{" "}
            {catalog.sources.length}
          </strong>{" "}
          篇资料就绪
        </span>
        <span>
          <strong>{catalog.topics.length}</strong> 个学习主题
        </span>
        {Object.entries(shelf.totals).map(
          ([key, total]) =>
            total > 0 && (
              <span key={key}>
                <strong>{total}</strong> 节{trackLabels[key]}
              </span>
            ),
        )}
        <span>
          <strong>
            {characters(
              catalog.sources.reduce((n, s) => n + s.retainedCharacters, 0),
            )}
          </strong>{" "}
          技术正文
        </span>
        <span>{read.size} 节已读</span>
      </div>
      <div className="reading-view-tabs">
        <button
          className={view === "knowledge" ? "active" : ""}
          onClick={() =>
            navigate(subjectPath(subjectId || "java", "knowledge"))
          }
        >
          基础知识
        </button>
        <button
          className={view === "questions" ? "active" : ""}
          onClick={() =>
            navigate(subjectPath(subjectId || "java", "questions"))
          }
        >
          面试题
        </button>
        {catalog.subjects.some((s) => s.kind === "guide") && (
          <button
            className={view === "guide" ? "active" : ""}
            onClick={() => navigate("library?view=guide")}
          >
            学习导读
          </button>
        )}
        <button
          className={view === "sources" ? "active" : ""}
          onClick={() => navigate("library?view=sources")}
        >
          按来源文章
        </button>
        <button
          className={view === "series" ? "active" : ""}
          onClick={() => navigate("library?view=series")}
        >
          专题系列
        </button>
        <button
          className={view === "coverage" ? "active" : ""}
          onClick={() => navigate("library?view=coverage")}
        >
          来源覆盖清单
        </button>
      </div>
      {(view === "knowledge" || view === "questions") && (
        <div className="reading-series-shortcuts" aria-label="专题直达">
          {!questions && subjects.some((s) => s.id === "android") && (
            <Button onClick={() => navigate(subjectPath("android"))}>
              Android · 从基础开始
            </Button>
          )}
          {shelf.series.map((series) => (
            <Button
              key={series.id}
              onClick={() => navigate(seriesPath(series.id))}
            >
              {series.title} · {series.sourceIds.length} 篇
            </Button>
          ))}
        </div>
      )}
      {error && <ErrorNotice message={error} />}
      {view === "coverage" ? (
        <SourceCoverage catalog={catalog} />
      ) : view === "series" ? (
        <SeriesCollection catalog={catalog} selected={query.get("series")} />
      ) : view === "sources" ? (
        <SourceCollection catalog={catalog} />
      ) : !subject ? (
        <Empty title="本栏暂无资料" />
      ) : (
        <div className={guide ? "reading-guide" : "reading-library-layout"}>
          {!guide && (
            <aside className="reading-subjects" aria-label="知识领域">
              <label>
                选择领域
                <select
                  aria-label="选择知识领域"
                  value={subject.id}
                  onChange={(e) => navigate(subjectPath(e.target.value, track))}
                >
                  {subjects.map((s) => (
                    <option value={s.id} key={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </label>
              <nav>
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    className={s.id === subject.id ? "active" : ""}
                    onClick={() => navigate(subjectPath(s.id, track))}
                  >
                    <span>{s.title}</span>
                    <small>{counts.get(s.id)}</small>
                  </button>
                ))}
              </nav>
            </aside>
          )}
          <section className="reading-curriculum">
            <header className="reading-subject-heading">
              <h2>
                {subject.title}
                {questions && " · 面试题"}
              </h2>
              {!questions && <p>{subject.description}</p>}
              {!questions && subject.prerequisites.length > 0 && (
                <div className="reading-prerequisites">
                  <span>建议先读</span>
                  {subject.prerequisites.map((id) => (
                    <button key={id} onClick={() => navigate(subjectPath(id))}>
                      {catalog.subjects.find((s) => s.id === id).title} ↗
                    </button>
                  ))}
                </div>
              )}
              <div className="reading-search">
                <Icon name="search" size={18} />
                <input
                  aria-label="搜索当前领域完整正文"
                  placeholder={
                    questions
                      ? "搜索本领域的题目与解答…"
                      : guide
                        ? "搜索学习路线和资源…"
                        : "搜索本领域的概念、正文和代码…"
                  }
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    onClick={() => setSearch("")}
                    aria-label="清除正文搜索"
                  >
                    ×
                  </button>
                )}
              </div>
            </header>
            {results !== null || searching ? (
              <section className="reading-search-results">
                <h3>
                  {searching
                    ? "正在检索完整正文…"
                    : `${results.length} 个匹配章节${results.length === 100 ? "（显示前 100 个）" : ""}`}
                </h3>
                {!searching && results.length === 0 && (
                  <Empty title="未找到匹配的正文" />
                )}
                {results?.map((row) => (
                  <button
                    className="reading-lesson"
                    key={row.id}
                    disabled={
                      row.kind !== "foundation" && !available.has(row.sourceId)
                    }
                    onClick={() => open(row)}
                  >
                    <span className="reading-order">
                      {row.kind === "foundation"
                        ? "课"
                        : String(row.sequence).padStart(2, "0")}
                    </span>
                    <div>
                      <strong>{row.title}</strong>
                      <small>{row.sourceTitle}</small>
                    </div>
                    <Icon name="chevron" size={14} />
                  </button>
                ))}
              </section>
            ) : (
              subject.stages.map((stage) => {
                const items = rows.filter((s) => s.stage === stage.id);
                const courses = foundations.filter(
                  (course) => course.stage === stage.id,
                );
                const units = [...courses, ...items];
                return (
                  units.length > 0 && (
                    <section className="reading-stage" key={stage.id}>
                      <header>
                        <span className="reading-stage-number">
                          {String(stage.id).padStart(2, "0")}
                        </span>
                        <div>
                          <h3>{stage.title}</h3>
                          {!questions && <p>{stage.description}</p>}
                        </div>
                        <small>
                          已读 {units.filter((s) => read.has(s.id)).length} /{" "}
                          {units.length}
                        </small>
                      </header>
                      <div
                        className="reading-stage-foundations"
                        aria-label={stage.title + "的基础课程"}
                      >
                        {courses.map((course) => (
                          <button
                            key={course.id}
                            onClick={() => open(course)}
                            className={read.has(course.id) ? "is-read" : ""}
                          >
                            <span className="reading-foundation-label">
                              {read.has(course.id)
                                ? "基础课 · 已读"
                                : "先学概念"}
                            </span>
                            <strong>{course.title}</strong>
                            <p>{course.summary}</p>
                            <small>
                              概念讲解 · 示例推演 · 自检 · 约{" "}
                              {course.readingMinutes} 分钟{" "}
                              <Icon name="chevron" size={12} />
                            </small>
                          </button>
                        ))}
                      </div>
                      {foundations.some(
                        (course) =>
                          course.subjectId === subject.id &&
                          course.stage < stage.id &&
                          course.stages.includes(stage.id),
                      ) && (
                        <details className="reading-prior-courses">
                          <summary>复习前置课程</summary>
                          {foundations
                            .filter(
                              (course) =>
                                course.subjectId === subject.id &&
                                course.stage < stage.id &&
                                course.stages.includes(stage.id),
                            )
                            .map((course) => (
                              <button
                                key={course.id}
                                onClick={() => open(course)}
                              >
                                {course.title}
                                <small>已在第 {course.stage} 阶段引入</small>
                              </button>
                            ))}
                        </details>
                      )}
                      <ol>
                        {items.map((row, index) => (
                          <li key={row.id}>
                            {items.filter(
                              (item) => item.topicId === row.topicId,
                            ).length > 1 &&
                            (index === 0 ||
                              items[index - 1].topicId !== row.topicId) ? (
                              <div className="reading-topic-heading">
                                <h4>{row.topicTitle}</h4>
                                <small>
                                  {
                                    items.filter(
                                      (item) => item.topicId === row.topicId,
                                    ).length
                                  }{" "}
                                  个章节
                                </small>
                              </div>
                            ) : null}
                            <button
                              className="reading-lesson"
                              disabled={!available.has(row.sourceId)}
                              onClick={() => open(row)}
                            >
                              <span
                                className={
                                  "reading-order " +
                                  (read.has(row.id) ? "is-read" : "")
                                }
                              >
                                {read.has(row.id) ? (
                                  <Icon name="check" size={16} />
                                ) : (
                                  String(row.sequence).padStart(2, "0")
                                )}
                              </span>
                              <div>
                                <strong>{row.title}</strong>
                                <small>
                                  {
                                    catalog.sources.find(
                                      (source) => source.id === row.sourceId,
                                    ).title
                                  }{" "}
                                  · {characters(row.characters)}
                                  {row.codeBlocks > 0
                                    ? ` · ${row.codeBlocks} 段代码`
                                    : ""}
                                </small>
                              </div>
                              <span className="reading-lesson-label">
                                {available.has(row.sourceId)
                                  ? questions
                                    ? "面试题"
                                    : guide
                                      ? "导读"
                                      : "原文"
                                  : "正文待导入"}
                              </span>
                              <Icon name="chevron" size={14} />
                            </button>
                          </li>
                        ))}
                      </ol>
                    </section>
                  )
                );
              })
            )}
          </section>
        </div>
      )}
    </div>
  );
}
