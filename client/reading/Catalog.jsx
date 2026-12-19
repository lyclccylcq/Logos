import { navigate } from "../context.jsx";
import { Icon, Button, Empty, ErrorNotice } from "../ui.jsx";
import { characters, subjectPath } from "./format.js";
import {
  SourceCollection,
  SeriesCollection,
  SourceCoverage,
} from "./Collections.jsx";
import { useReadingSearch } from "./useReadingSearch.js";

export default function Catalog({
  catalog,
  subjectId,
  view,
  series,
  search,
  setSearch,
}) {
  const subject =
    catalog.subjects.find((s) => s.id === subjectId) || catalog.subjects[0];
  const { results, searching, error } = useReadingSearch(search, subject.id);
  const rows = catalog.sections
    .filter((s) => s.subjectId === subject.id)
    .sort((a, b) => a.sequence - b.sequence);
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
          <p>先理解基础概念，跟着示例推演，再按学习顺序阅读完整原文。</p>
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
        <span>
          <strong>{catalog.sections.length}</strong> 节正文与问答
        </span>
        <span>
          <strong>{catalog.foundations?.length || 0}</strong> 节基础课程
        </span>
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
          className={view === "path" ? "active" : ""}
          onClick={() => navigate(subjectPath(subject.id))}
        >
          按学习路径
        </button>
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
      {view === "path" && (
        <div className="reading-series-shortcuts" aria-label="专题直达">
          {catalog.subjects.some((s) => s.id === "android") && (
            <Button onClick={() => navigate(subjectPath("android"))}>
              Android · 从基础开始
            </Button>
          )}
          {(catalog.series || []).map((series) => (
            <Button
              key={series.id}
              onClick={() =>
                navigate("library?view=series&series=" + series.id)
              }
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
        <SeriesCollection catalog={catalog} selected={series} />
      ) : view === "sources" ? (
        <SourceCollection catalog={catalog} />
      ) : (
        <div className="reading-library-layout">
          <aside className="reading-subjects" aria-label="知识领域">
            <label>
              选择领域
              <select
                aria-label="选择知识领域"
                value={subject.id}
                onChange={(e) => navigate(subjectPath(e.target.value))}
              >
                {catalog.subjects.map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            <nav>
              {catalog.subjects.map((s) => (
                <button
                  key={s.id}
                  className={s.id === subject.id ? "active" : ""}
                  onClick={() => navigate(subjectPath(s.id))}
                >
                  <span>{s.title}</span>
                  <small>
                    {
                      catalog.sections.filter((row) => row.subjectId === s.id)
                        .length
                    }
                  </small>
                </button>
              ))}
            </nav>
          </aside>
          <section className="reading-curriculum">
            <header className="reading-subject-heading">
              <h2>{subject.title}</h2>
              <p>{subject.description}</p>
              {subject.prerequisites.length > 0 && (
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
                  placeholder="搜索本领域的问答、正文和代码…"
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
                    onClick={() => open(row)}
                  >
                    <span className="reading-order">
                      {String(row.sequence).padStart(2, "0")}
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
                return (
                  items.length > 0 && (
                    <section className="reading-stage" key={stage.id}>
                      <header>
                        <span className="reading-stage-number">
                          {String(stage.id).padStart(2, "0")}
                        </span>
                        <div>
                          <h3>{stage.title}</h3>
                          <p>{stage.description}</p>
                        </div>
                        <small>
                          章节进度 {items.filter((s) => read.has(s.id)).length}{" "}
                          / {items.length}
                        </small>
                      </header>
                      <div
                        className="reading-stage-foundations"
                        aria-label={stage.title + "的基础课程"}
                      >
                        {(catalog.foundations || [])
                          .filter(
                            (course) =>
                              course.subjectId === subject.id &&
                              course.stage === stage.id,
                          )
                          .map((course) => (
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
                      {(catalog.foundations || []).some(
                        (course) =>
                          course.subjectId === subject.id &&
                          course.stage < stage.id &&
                          course.stages.includes(stage.id),
                      ) && (
                        <details className="reading-prior-courses">
                          <summary>复习前置课程</summary>
                          {(catalog.foundations || [])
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
                                  ? row.kind === "interview" ||
                                    row.kind === "handbook-question"
                                    ? "面试问答"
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
