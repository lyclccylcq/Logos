import { isQuestion, readingAreas } from "../../shared/reading-tracks.mjs";
import { useEffect, useMemo, useState } from "react";
import {
  ApplyLesson,
  QuestionBridge,
  ReturnLink,
  FurtherReading,
} from "./QuestionBridge.jsx";
import { linkedUrl } from "./return-path.js";
import Prerequisites from "./Prerequisites.jsx";
import { targetLesson } from "./prerequisites.js";
import {
  scrollTo,
  Outline,
  ChapterNav,
  focusReadingTarget,
} from "./ReaderNavigation.jsx";
import { Annotations } from "./Annotations.jsx";
import { FirstPass, LessonSegments, TransferTask } from "./LessonPractice.jsx";
import PracticeProject from "./PracticeProject.jsx";
import Checkpoint from "./Checkpoint.jsx";
import { readerSelection } from "./selection.js";
import { useReading } from "./useReading.js";
import { navigate } from "../context.jsx";
import { Icon, Button, ErrorNotice } from "../ui.jsx";
import ReadingMarkdown from "./ReadingMarkdown.jsx";
import {
  markdownHeadings,
  sectionMarkdown,
} from "../../shared/reading-markdown.mjs";
import { studyCatalog, planStatus } from "../../shared/study.mjs";
import { orientationId } from "../../shared/learning-paths.mjs";
import { characters, subjectUrl, readingUrl } from "./format.js";
import { useTypography } from "../app/ReaderOptions.jsx";
import ReadingProgress from "./ReadingProgress.jsx";

function originalLink(source, section) {
  if (!section) return source.url;
  if (source.kind === "handbook")
    return section.anchor ? source.url + "#" + section.anchor : source.url;
  return source.url + `#L${section.startLine}-L${section.endLine}`;
}
export function Reader({
  id,
  catalog,
  onProgress,
  preview = false,
  study: fromPlan = false,
  bank = false,
  archive = false,
  practice = false,
  practicePart,
  fromId,
  viaId,
  focusHeading,
  returnHeading,
  resumeTransfer,
  plan,
  onReading,
}) {
  const { style, controls } = useTypography();
  const [closed, setClosed] = useState(practice);
  useEffect(() => setClosed(practice), [practice, practicePart]);
  const study =
    fromPlan &&
    (!viaId || viaId === id) &&
    !isQuestion(catalog.sections.find((item) => item.id === id));
  const daily = useMemo(
    () =>
      study && plan?.ids.includes(id)
        ? planStatus(studyCatalog(catalog).lessons, plan)
        : null,
    [study, catalog, plan, id],
  );
  const { data, error, busy, fullSource, completed, saveProgress } = useReading(
    {
      id,
      catalog,
      preview,
      onProgress,
    },
  );
  const {
    lessons,
    meta,
    foundation,
    subject,
    stage,
    area,
    chapter,
    siblings,
    interview,
    parts,
    path,
    previous,
    next,
    neighborLabel,
    introductions,
    activePart,
    similar,
  } = useMemo(
    () =>
      readerSelection({
        catalog,
        id,
        data,
        bank,
        fullSource,
        archive,
        preview,
        practicePart,
        planIds: daily && plan?.program ? plan.ids : null,
      }),
    [
      catalog,
      id,
      data,
      bank,
      fullSource,
      archive,
      preview,
      practicePart,
      daily,
      plan,
    ],
  );
  const go = (item) => {
    if (preview) return navigate("library/" + item.id);
    const keepStudy = study && (!daily || plan.ids.includes(item.id));
    navigate(readingUrl(item) + (keepStudy ? "?study=1" : ""));
  };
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
  const bridge = !preview && !fullSource && interview && meta?.bridge;
  const currentExercise = activePart ? bridge?.parts?.[activePart - 1] : bridge;
  const byId = (key) => lessons.find((item) => item.id === key);
  const preparation =
    !preview && !fullSource && meta?.preparation && introductions[0];
  const guidePath =
    !preview && !fullSource && meta?.guide?.heading && introductions[0]
      ? linkedUrl(introductions[0], {
          origin: id,
          heading: meta.guide.heading,
          study,
          via: study ? id : null,
        })
      : undefined;
  function prepare(exercise = false) {
    navigate(
      linkedUrl(preparation, {
        origin: id,
        heading: preparation.heading,
        study,
        via: study ? id : null,
        exercise,
      }),
    );
  }
  const guidedOrigin =
    !preview &&
    !fullSource &&
    fromId &&
    (meta?.relatedHandbooks?.includes(fromId) ||
      meta?.relatedArticles?.includes(fromId) ||
      meta?.preparation?.id === fromId ||
      meta?.guide?.foundationId === fromId) &&
    byId(fromId);
  const readings =
    !preview && !fullSource && foundation
      ? [...(meta?.relatedHandbooks || []), ...(meta?.relatedArticles || [])]
          .map(byId)
          .filter((item) => item && !item.pending)
      : [];
  const related =
    !preview && !fullSource && !interview
      ? (meta?.relatedQuestions || []).map(byId).filter(Boolean)
      : [];
  const exercises =
    !preview && !fullSource && foundation
      ? (meta?.relatedPractice || []).flatMap((entry) => {
          const question = byId(entry.id);
          return question
            ? [{ ...entry, title: question.title, track: question.track }]
            : [];
        })
      : [];
  const backToPart = exercises.find(
    (entry) => entry.id === fromId && entry.part === practicePart,
  );
  const target = useMemo(
    () =>
      foundation && !preview && !fullSource
        ? targetLesson(catalog.foundations, id, fromId)
        : null,
    [catalog.foundations, foundation, preview, fullSource, id, fromId],
  );
  const headingIndex = focusHeading
    ? toc.findIndex((item) => item.text === focusHeading)
    : foundation && Number.isInteger(returnHeading) && returnHeading > 0
      ? returnHeading - 1
      : -1;
  function visitPrerequisite(item, heading) {
    navigate(
      linkedUrl(item, {
        origin: target?.id || id,
        heading,
        prerequisiteAt: toc[headingIndex] ? headingIndex + 1 : 0,
      }),
    );
  }
  const origin = !fromId
    ? null
    : interview
      ? bridge &&
        (bridge.primary.some((link) => link.id === fromId) ||
          bridge.parts?.some((part) =>
            part.primary.some((link) => link.id === fromId),
          ) ||
          bridge.extra.includes(fromId)) &&
        byId(fromId)
      : target ||
        backToPart ||
        guidedOrigin ||
        related.find((item) => item.id === fromId);
  useEffect(() => {
    if ((headingIndex < 0 && !resumeTransfer) || !data || preview || fullSource)
      return;
    const destination =
      resumeTransfer && meta?.transfer
        ? { id: id + "-exercise" }
        : toc[headingIndex];
    if (!destination) return;
    return focusReadingTarget(destination.id);
  }, [
    data,
    headingIndex,
    resumeTransfer,
    id,
    meta?.transfer,
    preview,
    fullSource,
    toc,
  ]);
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
  return (
    <div className={"page reading-page" + (origin ? " reading-returning" : "")}>
      {preview && (
        <div className="admin-preview">
          <Icon name="eye" size={17} /> 只读预览 · 不记录学习进度
        </div>
      )}
      {!preview && study && !fullSource && (
        <div className="study-reader">
          <button onClick={() => navigate("home")}>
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
          <button onClick={() => navigate("plan")}>
            学习计划 <Icon name="chevron" size={14} />
          </button>
        </div>
      )}
      {controls}
      {origin && (
        <ReturnLink
          item={origin}
          question={isQuestion(origin)}
          practice={practice}
          study={fromPlan}
          viaId={byId(viaId)?.id}
        />
      )}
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
                ? `正文约 ${meta.readingMinutes} 分钟 · 不含实操`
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
          {fullSource && parts.length !== data.sections.length && (
            <button onClick={() => navigate("library/" + id + "?archive=1")}>
              查看完整原文（含问答）
            </button>
          )}
          <span>
            {source.kind === "interview" ? source.rights : source.repository}
          </span>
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
          (!foundation && subject.prerequisites.length > 0)) && (
          <div className="reading-learning-context">
            {foundation && !preview && meta.prerequisites?.length > 0 && (
              <Prerequisites
                catalog={catalog}
                course={meta}
                visit={visitPrerequisite}
                target={target}
              />
            )}
            {foundation && preview && meta.prerequisites?.length > 0 && (
              <div>
                本课前置　
                {meta.prerequisites.map((id) => (
                  <button key={id} onClick={() => go(byId(id))}>
                    {lessons.find((item) => item.id === id)?.title}
                  </button>
                ))}
              </div>
            )}
            {!foundation && subject.prerequisites.length > 0 && (
              <div>
                本领域还会用到　
                {subject.prerequisites.map((id) => (
                  <button key={id} onClick={() => navigate(subjectUrl(id))}>
                    {catalog.subjects.find((s) => s.id === id).title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      {foundation && meta.concepts?.length > 0 && (
        <details key={id} className="lesson-terms">
          <summary>本课术语 · {meta.concepts.length}</summary>
          <dl className="reading-concepts">
            {meta.concepts.map(({ term, definition }) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{definition}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {bridge && (
        <QuestionBridge
          id={id}
          style={style}
          part={activePart}
          fromId={origin?.id}
          study={fromPlan}
          bridge={bridge}
          primary={introductions}
          extra={bridge.extra.map(byId).filter(Boolean)}
          closed={closed}
          setClosed={setClosed}
        />
      )}
      {preparation && (
        <button
          className="article-preparation"
          type="button"
          onClick={() => prepare()}
        >
          <span>
            {meta.pending ? "先学替代课" : "先补这一步"} · {preparation.title}
          </span>
          <strong>{preparation.heading} ↗</strong>
        </button>
      )}
      {!bridge && !preparation && introductions.length > 0 && (
        <details
          key={id}
          className="reading-foundation-context"
          aria-label="本节前置概念"
        >
          <summary>复习前置知识 · {introductions.length} 节基础课</summary>
          <div className="reading-foundation-links">
            {introductions.map((course) => (
              <button
                key={course.id}
                onClick={() => navigate(guidePath || "library/" + course.id)}
              >
                <span>基础课</span>
                {course.title}
                <small>约 {course.readingMinutes} 分钟 ↗</small>
              </button>
            ))}
          </div>
          {!interview && (
            <dl className="reading-concepts">
              {introductions.map((course) =>
                course.concepts.map(({ term, definition }) => (
                  <div key={course.id + term}>
                    <dt>{term}</dt>
                    <dd>{definition}</dd>
                  </div>
                )),
              )}
            </dl>
          )}
        </details>
      )}
      {!(bridge && closed) && (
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
                {currentExercise?.worked && (
                  <details className="reading-worked" key={activePart} open>
                    <summary>
                      Logos 例解 ·{" "}
                      {currentExercise.label ||
                        (bridge.parts ? "整组热身" : "原题怎么答")}
                    </summary>
                    {currentExercise.worked.map((text, i) => (
                      <p key={i}>{text}</p>
                    ))}
                    <small>下方保留来源原文</small>
                  </details>
                )}
                {!fullSource && foundation && part.firstPass && (
                  <FirstPass exercise={part.firstPass} toc={toc} />
                )}
                {!fullSource && foundation && part.stops && (
                  <LessonSegments stops={part.stops} toc={toc} />
                )}
                {!fullSource &&
                  foundation &&
                  part.project &&
                  !part.project.paperFirst && (
                    <PracticeProject
                      project={part.project}
                      folded={Boolean(part.firstPass)}
                    />
                  )}
                <ReadingMarkdown
                  markdown={sectionMarkdown(part, fullSource, study, guidePath)}
                  source={source}
                  prefix={part.id}
                  programs={part.programs}
                  stops={!fullSource && foundation ? part.stops : undefined}
                  catalog={catalog}
                />
                {!fullSource && foundation && part.project?.paperFirst && (
                  <PracticeProject project={part.project} />
                )}
                {!fullSource && part.example && !interview && (
                  <details className="lesson-example">
                    <summary>
                      随课自检 <Icon name="down" size={14} />
                    </summary>
                    <p>{part.example[0]}</p>
                    <details>
                      <summary>
                        <span>查看答案</span>
                        <span>收起答案</span>
                        <Icon name="down" size={14} />
                      </summary>
                      <p>{part.example[1]}</p>
                    </details>
                  </details>
                )}
                {!fullSource && !interview && part.transfer && (
                  <TransferTask
                    id={id}
                    task={part.transfer}
                    toc={toc}
                    preview={preview}
                    revisit={preparation ? () => prepare(true) : null}
                  />
                )}
                {!fullSource && foundation && part.checkpoint && (
                  <Checkpoint checkpoint={part.checkpoint} toc={toc} />
                )}
                {(related.length > 0 || exercises.length > 0) && (
                  <ApplyLesson
                    id={id}
                    questions={related}
                    exercises={exercises}
                    current={fromId}
                    study={study}
                  />
                )}
                {readings.length > 0 && (
                  <FurtherReading id={id} items={readings} study={study} />
                )}
              </section>
            ))}
            {!fullSource && (
              <>
                {!preview && (
                  <>
                    <ErrorNotice message={error} />
                    <ReadingProgress
                      key={id}
                      id={id}
                      daily={daily}
                      interview={interview}
                      next={next}
                      go={go}
                      completed={completed}
                      busy={busy}
                      saveProgress={saveProgress}
                      chooseDirection={
                        id === orientationId && !daily && !plan?.ids?.length
                      }
                    />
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
                  原理、用法与自检独立编写，文末提供核对来源。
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
      )}
    </div>
  );
}
