import { subjectGroups } from "../../shared/study.mjs";
import { useMemo, useState } from "react";
import { navigate } from "../context.jsx";
import { Icon, Button, Empty, ErrorNotice } from "../ui.jsx";
import { characters, subjectUrl, readingUrl } from "./format.js";
import {
  SourceCollection,
  SeriesCollection,
  SourceCoverage,
} from "./Collections.jsx";
import { useReadingSearch } from "./useReadingSearch.js";
import { isQuestion } from "../../shared/reading-tracks.mjs";

// Collections keep their original order. The audit view always has access to
// the complete source, including documents that contain both tracks.
export function selectTrack(catalog, bank) {
  const sections = catalog.sections.filter((row) => isQuestion(row) === bank);
  const ids = new Set(sections.map((row) => row.id));
  const foundations = bank ? [] : catalog.foundations || [];
  const rows = [...foundations, ...sections];
  const subjects = catalog.subjects.filter((s) =>
    rows.some((row) => row.subjectId === s.id),
  );
  const sources = catalog.sources.flatMap((source) => {
    const sectionIds = source.sectionIds.filter((id) => ids.has(id));
    return sectionIds.length
      ? [
          {
            ...source,
            sectionIds,
            partial: sectionIds.length !== source.sectionIds.length,
          },
        ]
      : [];
  });
  const sourceIds = new Set(sources.map((s) => s.id));
  const series = (catalog.series || []).flatMap((s) => {
    const filtered = s.sourceIds.filter((id) => sourceIds.has(id));
    if (!filtered.length) return [];
    if (s.id === "interview-handbooks")
      return [
        {
          ...s,
          sourceIds: filtered,
          title: bank ? "AI 与后端面试题" : "AI 与后端基础知识",
          description: bank
            ? "按手册顺序查阅面试问答。"
            : "按手册顺序阅读基础知识和随课例题。",
        },
      ];
    return [{ ...s, sourceIds: filtered }];
  });
  return { subjects, sections, foundations, sources, series };
}

function Lesson({ row, source, read, bank }) {
  const course = row.kind === "foundation";
  const basics = course || row.kind === "handbook";
  const ready = course || source?.available;
  return (
    <button
      className={"reading-lesson" + (basics ? " is-course" : "")}
      disabled={!ready}
      onClick={() => navigate(readingUrl(row))}
    >
      <span className={"reading-order" + (read ? " is-read" : "")}>
        {read ? (
          <Icon name="check" size={16} />
        ) : basics ? (
          <Icon name="book" size={17} />
        ) : (
          String(row.position ?? row.sequence).padStart(2, "0")
        )}
      </span>
      <div>
        <strong>{row.title}</strong>
        <small>{course ? row.summary : source?.title || row.sourceTitle}</small>
      </div>
      <span className="reading-lesson-label">
        {!ready
          ? "正文待导入"
          : course
            ? "基础课 · " + row.readingMinutes + " 分钟"
            : bank
              ? characters(row.characters)
              : basics
                ? "基础知识"
                : "原文"}
      </span>
      <Icon name="chevron" size={14} />
    </button>
  );
}

export default function Catalog({
  catalog,
  subjectId,
  view,
  series,
  search,
  setSearch,
  bank = false,
}) {
  const current = useMemo(() => selectTrack(catalog, bank), [catalog, bank]);
  const [unread, onlyUnread] = useState(false);
  const subject =
    current.subjects.find((s) => s.id === subjectId) || current.subjects[0];
  const { results, searching, error } = useReadingSearch(
    search,
    subject?.id,
    250,
    bank ? "bank" : "lesson",
  );
  const sources = new Map(current.sources.map((s) => [s.id, s]));
  const available = (row) =>
    row.kind === "foundation" || sources.get(row.sourceId)?.available;
  const read = new Set(
    catalog.progress.filter((p) => p.completed).map((p) => p.id),
  );
  const rows = [...current.foundations, ...current.sections];
  const forSubject = (id) => rows.filter((row) => row.subjectId === id);
  const local = forSubject(subject?.id);
  const readable = local.filter(available);
  const completed = readable.filter((row) => read.has(row.id)).length;
  const visible = (row) =>
    isQuestion(row) === bank && (!unread || !read.has(row.id));
  const filtered = (results || local).filter(visible);
  const groups =
    subject && !results
      ? subjectGroups(subject, current.foundations, current.sections, bank)
      : [];
  const path = bank ? "bank" : "library";
  const openSubject = (id) => navigate(subjectUrl(id, bank));
  const lesson = (row) => (
    <Lesson
      key={row.id}
      row={row}
      source={sources.get(row.sourceId)}
      read={read.has(row.id)}
      bank={bank}
    />
  );
  const tabs = [
    ["path", bank ? "按知识点" : "学习路径"],
    ["sources", "来源文章"],
    ["series", "专题系列"],
    ...(bank ? [] : [["coverage", "来源核对"]]),
  ];
  const count = rows.filter(available).length;
  const otherHasSubject =
    catalog.sections.some(
      (s) => isQuestion(s) !== bank && s.subjectId === subject?.id,
    ) ||
    (bank && catalog.foundations?.some((s) => s.subjectId === subject?.id));
  const otherPath = bank ? "library" : "bank";
  const movedSeries =
    series &&
    !current.series.some((s) => s.id === series) &&
    catalog.series?.find((s) => s.id === series);
  const prerequisites =
    subject?.prerequisites.filter((id) =>
      current.subjects.some((s) => s.id === id),
    ) || [];
  return (
    <div
      className={"page reading-page catalog-page" + (bank ? " bank-page" : "")}
    >
      <header className="page-heading">
        <div>
          <h1>{bank ? "面试题库" : "八股资料库"}</h1>
          <p>
            {bank
              ? count + " 节面试问答与题组，单独记录进度，不计入每日课程。"
              : current.foundations.length +
                " 节基础课 · " +
                (count - current.foundations.length) +
                " 节可读原文"}
          </p>
        </div>
        <div className="reading-destinations">
          <Button
            icon={bank ? "book" : "questions"}
            onClick={() =>
              navigate(
                otherHasSubject ? subjectUrl(subject.id, !bank) : otherPath,
              )
            }
          >
            {bank ? "回到课程" : "面试题库"}
          </Button>
          <Button onClick={() => navigate("library?view=cards")}>
            练习卡片
          </Button>
        </div>
      </header>
      <div className="reading-view-tabs">
        {tabs.map(([id, title]) => (
          <button
            className={id === view ? "active" : ""}
            key={id}
            aria-pressed={id === view}
            onClick={() =>
              navigate(
                id === "path"
                  ? subjectUrl(subject?.id || "java", bank)
                  : path + "?view=" + id,
              )
            }
          >
            {title}
          </button>
        ))}
      </div>
      {error && <ErrorNotice message={error} />}
      {view === "coverage" && !bank ? (
        <SourceCoverage catalog={catalog} />
      ) : view === "series" && movedSeries ? (
        <Button
          onClick={() =>
            navigate(
              otherPath + "?view=series&series=" + encodeURIComponent(series),
            )
          }
        >
          前往{bank ? "课程" : "面试题库"}查看《{movedSeries.title}》 ↗
        </Button>
      ) : view === "series" ? (
        <SeriesCollection catalog={current} selected={series} bank={bank} />
      ) : view === "sources" ? (
        <SourceCollection catalog={current} bank={bank} />
      ) : !subject ? (
        <Empty title={bank ? "还没有面试题" : "还没有课程"} />
      ) : (
        <div className="reading-library-layout">
          <aside className="reading-subjects" aria-label="知识领域">
            <label>
              选择领域
              <select
                aria-label="选择知识领域"
                value={subject.id}
                onChange={(e) => openSubject(e.target.value)}
              >
                {current.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            <nav>
              {current.subjects.map((s) => (
                <button
                  key={s.id}
                  className={subject.id === s.id ? "active" : ""}
                  aria-current={subject.id === s.id ? "true" : undefined}
                  onClick={() => openSubject(s.id)}
                >
                  <span>{s.title}</span>
                  <small>{forSubject(s.id).length}</small>
                </button>
              ))}
            </nav>
          </aside>
          <section className="reading-curriculum">
            <header className="reading-subject-heading">
              <div className="subject-headline">
                <h2>{subject.title}</h2>
                <span>
                  已读 {completed} / {readable.length}
                </span>
              </div>
              {!bank && prerequisites.length > 0 && (
                <div className="reading-prerequisites">
                  <span>建议先读</span>
                  {prerequisites.map((id) => (
                    <button key={id} onClick={() => openSubject(id)}>
                      {catalog.subjects.find((s) => s.id === id)?.title} ↗
                    </button>
                  ))}
                </div>
              )}
              <div className="catalog-tools">
                <div className="reading-search">
                  <Icon name="search" size={18} />
                  <input
                    aria-label={
                      bank ? "搜索当前领域面试题" : "搜索当前领域完整正文"
                    }
                    placeholder={
                      bank
                        ? "搜本领域的题目和解答…"
                        : "搜本领域的课程、正文和代码…"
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
                <button
                  aria-pressed={unread}
                  onClick={() => onlyUnread(!unread)}
                >
                  只看未读
                </button>
              </div>
            </header>
            {searching ? (
              <p role="status">正在搜索…</p>
            ) : !filtered.length ? (
              <Empty title={search ? "没有匹配的内容" : "这个领域已读完"} />
            ) : results ? (
              <section className="reading-search-results">
                <h3>
                  {filtered.length} 个匹配
                  {results.length === 100 ? "（仅显示前 100 个结果）" : ""}
                </h3>
                {filtered.map(lesson)}
              </section>
            ) : (
              groups.map((stage) => {
                const items = stage.items.filter(visible);
                if (!items.length) return null;
                const prior = current.foundations.filter(
                  (f) =>
                    f.subjectId === subject.id &&
                    f.stage < stage.id &&
                    f.stages.includes(stage.id),
                );
                return (
                  <section key={stage.id} className="reading-stage">
                    <header>
                      <span className="reading-stage-number">
                        {stage.id === "extra"
                          ? "＋"
                          : String(stage.id).padStart(2, "0")}
                      </span>
                      <div>
                        <h3>{stage.title}</h3>
                        {!bank && stage.description && (
                          <p>{stage.description}</p>
                        )}
                      </div>
                      <small>{items.length} 节</small>
                    </header>
                    {prior.length > 0 && (
                      <details className="reading-prior-courses">
                        <summary>复习前置课程</summary>
                        {prior.map((course) => (
                          <button
                            key={course.id}
                            onClick={() => navigate(readingUrl(course))}
                          >
                            {course.title}
                            <small>第 {course.stage} 阶段</small>
                          </button>
                        ))}
                      </details>
                    )}
                    <ol>
                      {items.map((row, i) => (
                        <li key={row.id}>
                          {row.topicId &&
                            items[i - 1]?.topicId !== row.topicId &&
                            items[i + 1]?.topicId === row.topicId && (
                              <div className="reading-topic-heading">
                                <h4>{row.topicTitle}</h4>
                              </div>
                            )}
                          {lesson(row)}
                        </li>
                      ))}
                    </ol>
                  </section>
                );
              })
            )}
          </section>
        </div>
      )}
    </div>
  );
}
