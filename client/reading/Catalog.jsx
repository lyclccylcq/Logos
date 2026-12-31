import { subjectGroups } from "../../shared/study.mjs";
import { useMemo, useState } from "react";
import { navigate, useWorkspace } from "../context.jsx";
import { Icon, Button, Empty, ErrorNotice } from "../ui.jsx";
import { characters, subjectUrl, readingUrl } from "./format.js";
import {
  SourceCollection,
  SeriesCollection,
  SourceCoverage,
} from "./Collections.jsx";
import { useReadingSearch } from "./useReadingSearch.js";
import { JavaUpCatalog } from "./JavaUp.jsx";
import {
  isQuestion,
  readingArea,
  readingAreas,
} from "../../shared/reading-tracks.mjs";

// Collections keep their original order. The audit view always has access to
// the complete source, including documents that contain both tracks.
export function selectTrack(catalog, bank) {
  const sections = catalog.sections.filter((row) => isQuestion(row) === bank);
  const ids = new Set(sections.map((row) => row.id));
  const foundations = bank ? [] : catalog.foundations || [];
  const rows = [...foundations, ...sections];
  const subjects = catalog.subjects.filter(
    (s) =>
      rows.some((row) => row.subjectId === s.id) ||
      (bank && catalog.foundations?.some((row) => row.subjectId === s.id)),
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
            : "先看概念与用法，再按手册顺序阅读原文。",
        },
      ];
    return [{ ...s, sourceIds: filtered }];
  });
  return { subjects, sections, foundations, sources, series };
}

function CardShortcut({ subject, fallback = null, variant }) {
  const { state } = useWorkspace();
  const domain = subject.id === "git" ? "engineering" : subject.id;
  const topic = subject.id === "git" ? "ig-git" : null;
  const topics = new Set(
    (state.topics || [])
      .filter((t) => t.domainId === domain && (!topic || t.id === topic))
      .map((t) => t.id),
  );
  const count = (state.points || []).filter((p) =>
    topics.has(p.topicId),
  ).length;
  if (!count) return fallback;
  const query = new URLSearchParams({ view: "cards", domain });
  if (topic) query.set("topic", topic);
  return (
    <Button variant={variant} onClick={() => navigate("library?" + query)}>
      {subject.id === "git" ? "Git" : subject.title} 练习卡片 · {count}
    </Button>
  );
}

function RelatedPractice({ subject, catalog, blocked = false }) {
  const first = catalog.foundations?.find((f) => f.subjectId === subject.id);
  return (
    <section className="empty-bank">
      <h3>
        {subject.title}
        {blocked ? "的题目暂不可读" : "暂无独立面试题"}
      </h3>
      <p>
        可先用基础课里的换条件练习，独立写下结果和理由后再核对。练习卡片的进度单独记录。
      </p>
      <div className="reading-destinations">
        {first && (
          <Button icon="book" onClick={() => navigate(readingUrl(first))}>
            从「{first.title}」开始
          </Button>
        )}
        <CardShortcut subject={subject} variant="primary" />
      </div>
    </section>
  );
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
        <small>
          {course
            ? row.summary
            : row.kind === "javaup"
              ? (row.sample ? "JavaUp 试读 · " : "JavaUp · ") +
                (row.group || row.chapter)
              : source?.title || row.sourceTitle}
        </small>
      </div>
      <span className="reading-lesson-label">
        {!ready
          ? "正文待导入"
          : row.pending
            ? "原文待补"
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
  area,
  chapter,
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
  const emptyBank = bank && !local.some(available);
  const groups = subject
    ? subjectGroups(subject, current.foundations, current.sections, bank)
    : [];
  const areas = [...new Set(groups.map((g) => g.area))];
  const activeArea = areas.includes(area)
    ? area
    : areas.includes("javaup")
      ? "javaup"
      : areas[0];
  const chapters = groups.filter((group) => group.area === activeArea);
  const activeChapter = chapters.find((group) => group.title === chapter);
  const shown = activeChapter ? [activeChapter] : chapters;
  const readable = chapters
    .flatMap((group) => group.items)
    .filter((item) => available(item) && !item.pending);
  const completed = readable.filter((row) => read.has(row.id)).length;
  const visible = (row) =>
    isQuestion(row) === bank && (!unread || !read.has(row.id));
  const filtered = (results || shown.flatMap((group) => group.items)).filter(
    visible,
  );
  const path = bank ? "bank" : "library";
  const openSubject = (id) => navigate(subjectUrl(id, bank));
  const select = (area, chapter) =>
    navigate(subjectUrl(subject.id, bank, area, chapter));
  const lesson = (row) => (
    <Lesson
      key={row.id}
      row={row}
      source={sources.get(row.sourceId)}
      read={read.has(row.id)}
      bank={bank}
    />
  );
  const upSources = new Set(
    catalog.sources
      .filter((s) => s.kind === "javaup" && s.available)
      .map((s) => s.id),
  );
  const authorRows = catalog.sections.filter(
    (row) => upSources.has(row.sourceId) && (!bank || row.questionCount),
  );
  const authorView = view === "javaup" && authorRows.length > 0;
  const tabs = [
    ...(authorRows.length
      ? [["javaup", bank ? "JavaUp 面试速查" : "JavaUp 原文"]]
      : []),
    ["path", authorRows.length && !bank ? "基础课与全部资料" : "按知识点"],
    ["sources", "来源文章"],
    ["series", "专题系列"],
    ...(bank ? [] : [["coverage", "来源核对"]]),
  ];
  const count = rows.filter((row) => available(row) && !row.pending).length;
  const allCards = (
    <Button onClick={() => navigate("library?view=cards")}>练习卡片</Button>
  );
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
      className={
        "page reading-page catalog-page" +
        (bank ? " bank-page" : "") +
        (authorView ? " javaup-catalog" : "")
      }
    >
      <header className="page-heading">
        <div>
          <h1>{bank ? "面试题库" : "八股资料库"}</h1>
          <p>
            {authorView
              ? bank
                ? "AI 面试速查与 Agent Top 100 · " + authorRows.length + " 篇"
                : "超级八股文与 AI 面试详解 · " +
                  authorRows.filter((r) => !r.sample).length +
                  " 篇全文 · " +
                  authorRows.filter((r) => r.sample).length +
                  " 篇试读"
              : bank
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
                subject && (otherHasSubject || !bank)
                  ? subjectUrl(subject.id, !bank)
                  : otherPath,
              )
            }
          >
            {bank ? "回到课程" : "面试题库"}
          </Button>
          {bank &&
          !emptyBank &&
          view === "path" &&
          ["git", "os", "algorithms"].includes(subject?.id) ? (
            <CardShortcut subject={subject} fallback={allCards} />
          ) : (
            allCards
          )}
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
                  ? subjectUrl(
                      subject?.id || "java",
                      bank,
                      authorView ? "tutorial" : undefined,
                    )
                  : path + "?view=" + id,
              )
            }
          >
            {title}
          </button>
        ))}
      </div>
      {error && <ErrorNotice message={error} />}
      {authorView ? (
        <JavaUpCatalog
          rows={authorRows}
          read={read}
          area={area}
          chapter={chapter}
          bank={bank}
        />
      ) : view === "coverage" && !bank ? (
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
                  {emptyBank
                    ? "当前可读 0 题"
                    : readingAreas[activeArea] +
                      " · 已读 " +
                      completed +
                      " / " +
                      readable.length}
                </span>
              </div>
              {!bank && subject.description && (
                <p className="subject-intro">{subject.description}</p>
              )}
              {!bank &&
                local.some(
                  (row) => available(row) && !row.pending && !read.has(row.id),
                ) && (
                  <button
                    type="button"
                    className="text-button plan-from-domain"
                    onClick={() =>
                      navigate("plan?subject=" + encodeURIComponent(subject.id))
                    }
                  >
                    为这个领域排课，检查缺少的前置知识 ↗
                  </button>
                )}
              {!bank && prerequisites.length > 0 && (
                <div className="reading-prerequisites">
                  <span>本领域部分课程还会用到</span>
                  {prerequisites.map((id) => (
                    <button key={id} onClick={() => openSubject(id)}>
                      {catalog.subjects.find((s) => s.id === id)?.title} ↗
                    </button>
                  ))}
                </div>
              )}
              {!results && !searching && (
                <>
                  {areas.length > 1 && (
                    <nav className="reading-areas" aria-label="资料类型">
                      {areas.map((key) => (
                        <button
                          key={key}
                          aria-pressed={key === activeArea}
                          onClick={() => select(key)}
                        >
                          {readingAreas[key]}{" "}
                          <small>
                            {
                              local.filter((row) => readingArea(row) === key)
                                .length
                            }
                          </small>
                        </button>
                      ))}
                    </nav>
                  )}
                  {chapters.length > 1 && (
                    <>
                      <select
                        className="reading-chapter-select"
                        aria-label="选择知识点分类"
                        value={activeChapter?.title || ""}
                        onChange={(event) =>
                          select(activeArea, event.target.value)
                        }
                      >
                        <option value="">
                          全部章节 · {chapters.length} 类
                        </option>
                        {chapters.map((group, index) => (
                          <option key={group.id} value={group.title}>
                            {index + 1} · {group.title}（{group.items.length}{" "}
                            节）
                          </option>
                        ))}
                      </select>
                      <nav className="reading-chapters" aria-label="知识点分类">
                        <button
                          aria-pressed={!activeChapter}
                          onClick={() => select(activeArea)}
                        >
                          全部章节
                        </button>
                        {chapters.map((group) => (
                          <button
                            key={group.id}
                            aria-pressed={group === activeChapter}
                            onClick={() => select(activeArea, group.title)}
                          >
                            {group.title}
                          </button>
                        ))}
                      </nav>
                    </>
                  )}
                </>
              )}
              {!emptyBank && (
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
              )}
            </header>
            {emptyBank && (
              <RelatedPractice
                subject={subject}
                catalog={catalog}
                blocked={local.length > 0}
              />
            )}
            {emptyBank && !local.length ? null : searching ? (
              <p role="status">正在搜索…</p>
            ) : !filtered.length ? (
              <Empty title={search ? "没有匹配的内容" : "所选章节已读完"} />
            ) : results ? (
              <section className="reading-search-results">
                <h3>
                  {filtered.length} 个匹配
                  {results.length === 100 ? "（仅显示前 100 个结果）" : ""}
                </h3>
                {areas.map((key) => {
                  const hits = filtered.filter(
                    (item) => readingArea(item) === key,
                  );
                  return (
                    hits.length > 0 && (
                      <div key={key} className="reading-hits">
                        <h4>
                          {readingAreas[key]} · {hits.length}
                        </h4>
                        {hits.map(lesson)}
                      </div>
                    )
                  );
                })}
              </section>
            ) : (
              shown.map((stage) => {
                const items = stage.items.filter(visible);
                if (!items.length) return null;
                return (
                  <section key={stage.id} className="reading-stage">
                    <header>
                      <span className="reading-stage-number">
                        {String(chapters.indexOf(stage) + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h3>{stage.title}</h3>
                        {!bank && stage.description && (
                          <p>{stage.description}</p>
                        )}
                      </div>
                      <small>{items.length} 节</small>
                    </header>
                    <ol>
                      {items.map((row, i) => (
                        <li key={row.id}>
                          {row.topicId &&
                            row.topicTitle !== stage.title &&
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
