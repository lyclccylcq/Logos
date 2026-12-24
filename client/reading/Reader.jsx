import {
  isQuestion,
  isSupplement,
  readingArea,
  readingAreas,
} from "../../shared/reading-tracks.mjs";
import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { navigate } from "../context.jsx";
import { Icon, Button, ErrorNotice } from "../ui.jsx";
import ReadingMarkdown from "./ReadingMarkdown.jsx";
import {
  markdownHeadings,
  sectionMarkdown,
} from "../../shared/reading-markdown.mjs";
import { studyCatalog, planStatus } from "../../shared/study.mjs";
import { characters, subjectUrl, readingUrl } from "./format.js";
import { useTypography } from "../app/ReaderOptions.jsx";
import NoteEditor from "./NoteEditor.jsx";

function originalLink(source, section) {
  if (!section) return source.url;
  if (source.kind === "handbook")
    return section.anchor ? source.url + "#" + section.anchor : source.url;
  return source.url + `#L${section.startLine}-L${section.endLine}`;
}
const scrollTo = (id) =>
  document.getElementById(id)?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
    block: "start",
  });
function Outline({ toc }) {
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!toc.length) return;
    const nodes = toc.map((h) => document.getElementById(h.id)).filter(Boolean);
    let frame;
    const update = () => {
      frame = 0;
      // Heading positions change when a figure loads or a reader adjusts the font.
      let lo = 0,
        hi = nodes.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (nodes[mid].getBoundingClientRect().top <= 135) lo = mid + 1;
        else hi = mid;
      }
      setActive(nodes[Math.max(0, lo - 1)]?.id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [toc]);
  return toc.map((h) => (
    <button
      key={h.id}
      className={h.level === 3 ? "is-child" : undefined}
      aria-current={active === h.id ? "location" : undefined}
      onClick={() => scrollTo(h.id)}
    >
      {h.text}
    </button>
  ));
}

function ChapterNav({ lessons, current, go, mobile = false }) {
  if (lessons.length < 2) return null;
  const index = lessons.findIndex((item) => item.id === current.id);
  return (
    <details
      className={
        mobile ? "reading-chapter reading-mobile-toc" : "reading-chapter"
      }
      open={!mobile}
    >
      <summary>
        {current.chapter} · {index + 1} / {lessons.length}
      </summary>
      <nav aria-label="本章课程">
        {lessons.map((lesson, i) => (
          <button
            key={lesson.id}
            aria-current={lesson.id === current.id ? "page" : undefined}
            onClick={() => go(lesson)}
          >
            <span>{i + 1}</span>
            {lesson.title}
          </button>
        ))}
      </nav>
    </details>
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
  study: fromPlan = false,
  bank = false,
  archive = false,
  plan,
  notify,
  onReading,
}) {
  const { style, controls } = useTypography();
  const study =
    fromPlan && !isQuestion(catalog.sections.find((item) => item.id === id));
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
  const stage =
    meta && isSupplement(meta)
      ? { title: "延伸阅读" }
      : subject?.stages.find((s) => s.id === meta.stage);
  const area = meta && readingArea(meta);
  const chapter = meta?.chapter || stage?.title;
  const siblings =
    foundation && meta.chapter
      ? (catalog.foundations || []).filter(
          (item) =>
            item.subjectId === meta.subjectId && item.chapter === meta.chapter,
        )
      : [];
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
  const raw = data ? (fullSource ? data.sections : [data]) : [];
  const interview = fullSource
    ? raw.every(isQuestion) || (bank && raw.some(isQuestion))
    : isQuestion(meta);
  const parts =
    fullSource && !archive && !preview
      ? raw.filter((part) => isQuestion(part) === interview)
      : raw;
  const path = !preview && interview ? "bank" : "library";
  const go = (item) =>
    navigate(preview ? "library/" + item.id : readingUrl(item));
  const neighbor = (id) =>
    lessons.find((s) => s.id === id && isQuestion(s) === interview);
  const previous = neighbor(meta?.previousId),
    next = neighbor(meta?.nextId);
  useEffect(() => {
    if (!onReading || !data || preview) return;
    onReading({
      id,
      sections: parts.map(({ id, title }) => ({ id, title })),
    });
    return () => onReading(null);
  }, [id, data, onReading, preview, archive, bank]);
  const source = data && (fullSource ? data : data.source);

  const handbook = source?.kind === "handbook";

  const plannedNext =
    daily?.queue[0]?.id === id ? daily.queue[1] : daily?.queue[0];
  const neighborLabel = (item, forward) => {
    const areaChange = readingArea(item) !== area;
    const direction = interview
      ? forward
        ? "下一题"
        : "上一题"
      : forward
        ? "下一节"
        : "上一节";
    if (areaChange)
      return (forward ? "进入" : "返回") + readingAreas[readingArea(item)];
    if (item.chapter && item.chapter !== chapter)
      return direction + " · " + item.chapter;
    return direction;
  };
  const introductions =
    !meta || foundation || interview || isSupplement(meta)
      ? []
      : (catalog.foundations || []).filter(
          (course) =>
            meta.subjectId === course.subjectId &&
            (meta.guide
              ? course.id === meta.guide.foundationId
              : course.stages.includes(meta.stage)),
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
    [data, archive, bank, preview],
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
  const similar =
    !fullSource && meta.topicId
      ? catalog.sections.filter(
          (s) =>
            s.id !== meta.id &&
            s.topicId === meta.topicId &&
            isQuestion(s) === interview,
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
      {controls}
      <div className="reading-breadcrumb">
        <button
          onClick={() =>
            navigate(
              subject && !preview ? subjectUrl(subject.id, interview) : path,
            )
          }
        >
          {preview ? "资料管理" : interview ? "面试题库" : "八股资料库"}
        </button>
        <span>/</span>
        {subject ? (
          <button
            onClick={() =>
              navigate(subjectUrl(subject.id, interview && !preview, area))
            }
          >
            {subject.title}
          </button>
        ) : (
          <button onClick={() => navigate(path + "?view=sources")}>
            来源文章
          </button>
        )}
        {chapter && (
          <>
            <span>/</span>
            {preview ? (
              <span>{chapter}</span>
            ) : (
              <button
                onClick={() =>
                  navigate(subjectUrl(subject.id, interview, area, chapter))
                }
              >
                {chapter}
              </button>
            )}
          </>
        )}
      </div>
      <header className="reading-title">
        <div className="reading-eyebrow">
          {interview
            ? fullSource
              ? "面试题库"
              : `面试题库 · 第 ${meta.position || meta.sequence} 节`
            : fullSource
              ? handbook
                ? "手册选读"
                : "按原文章阅读"
              : foundation
                ? `基础课程 · 约 ${meta.readingMinutes} 分钟`
                : `${readingAreas[area]} · 第 ${meta.position || meta.sequence} 节`}
        </div>
        <h1>{fullSource ? source.title : meta.title}</h1>
        <p>
          {interview
            ? "先试着自己回答，再对照原文核对。"
            : handbook
              ? fullSource
                ? `共 ${parts.length} 节，按手册原有顺序阅读。`
                : "选自私有学习资料，核对原文可能需要分享密码。"
              : fullSource
                ? `${parts.length} 个原文章节 · 技术正文完整保留`
                : foundation
                  ? meta.summary
                  : ""}
        </p>
        <div className="reading-source-meta">
          {!fullSource && data.example && !interview && (
            <button onClick={() => scrollTo("lesson-example")}>
              随课例题 ↓
            </button>
          )}
          {fullSource && parts.length !== raw.length && (
            <button onClick={() => navigate("library/" + id + "?archive=1")}>
              查看完整原文（含问答）
            </button>
          )}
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
          {!foundation && source.kind !== "interview" && !source.manual && (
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
            <button onClick={() => navigate(path + "/source-" + source.id)}>
              {interview
                ? "阅读同源题组"
                : handbook
                  ? "阅读本册选文"
                  : "按来源阅读"}
            </button>
          )}
        </div>
      </header>
      {!fullSource &&
        !interview &&
        ((foundation && meta.prerequisites?.length > 0) ||
          subject.prerequisites.length > 0) && (
          <div className="reading-learning-context">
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
                  <button key={id} onClick={() => navigate(subjectUrl(id))}>
                    {catalog.subjects.find((s) => s.id === id).title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      {introductions.length > 0 && (
        <details
          className="reading-foundation-context"
          aria-label="本节前置概念"
        >
          <summary>复习前置知识 · {introductions.length} 节基础课</summary>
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
        </details>
      )}
      <div className="reading-reader-layout">
        <article className="reading-body" style={style}>
          <ChapterNav mobile lessons={siblings} current={meta} go={go} />
          <details className="reading-mobile-toc" key={id}>
            <summary>本页目录 · {toc.length}</summary>
            {toc.map((h) => (
              <button
                key={h.id}
                className={h.level === 3 ? "is-child" : undefined}
                onClick={() => scrollTo(h.id)}
              >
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
                  <span>{isQuestion(part) ? "面试问答" : "原文章节"}</span>
                  <button onClick={() => go(part)}>单独打开本节 ↗</button>
                </div>
              )}
              <Annotations notes={part.notes || []} />
              <ReadingMarkdown
                markdown={sectionMarkdown(part, fullSource)}
                source={source}
                prefix={part.id}
                catalog={catalog}
              />
              {!fullSource && part.example && !interview && (
                <aside
                  id="lesson-example"
                  className="lesson-example"
                  aria-label="随课例题"
                >
                  <h3>
                    <Icon name="practice" size={16} />
                    随课例题 <small>Logos 原创</small>
                  </h3>
                  <p>{part.example[0]}</p>
                  <details>
                    <summary>
                      <span>查看答案</span>
                      <span>收起答案</span>
                      <Icon name="down" size={14} />
                    </summary>
                    <p>{part.example[1]}</p>
                  </details>
                </aside>
              )}
            </section>
          ))}
          {!fullSource && (
            <>
              {!preview && (
                <>
                  <ErrorNotice message={error} />
                  {study && plannedNext && plannedNext.id !== next?.id && (
                    <p className="reading-planned-next">
                      计划下一节 · {plannedNext.title}
                    </p>
                  )}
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
                          : plannedNext
                            ? "完成并继续计划"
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
                {previous ? (
                  <button onClick={() => go(previous)}>
                    <small>{neighborLabel(previous, false)}</small>
                    {previous.title}
                  </button>
                ) : (
                  <span />
                )}
                {next && (
                  <button onClick={() => go(next)}>
                    <small>{neighborLabel(next, true)}</small>
                    {next.title}
                  </button>
                )}
              </nav>
            </>
          )}
          {similar.length > 0 && (
            <section className="reading-related">
              <h2>同主题的其他章节</h2>

              <details>
                <summary>展开本主题的其他 {similar.length} 节资料</summary>
                {similar.map((s) => (
                  <button key={s.id} onClick={() => go(s)}>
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
          <ChapterNav lessons={siblings} current={meta} go={go} />
          <strong>{fullSource ? "整篇目录" : "本节目录"}</strong>
          <Outline toc={toc} />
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
                  : source.kind === "interview"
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
