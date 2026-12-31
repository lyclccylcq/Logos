import { useState } from "react";
import { navigate } from "../context.jsx";
import { Button, Icon, Empty, ErrorNotice } from "../ui.jsx";
import { readingUrl } from "./format.js";
import { JavaUpCatalog } from "./JavaUp.jsx";
import { useReadingSearch } from "./useReadingSearch.js";
import { SourceCoverage } from "./Collections.jsx";

const labels = {
  interview: "面经真题",
  supplement: "补充阅读",
  archive: "旧资料归档",
};
const descriptions = {
  interview:
    "面经转述可回到对应的 JavaUp 原文。面经原题按来源整组保留，公司与场次以分享者记述为准。",
  supplement:
    "只收录主线未展开的内容，按需查阅。补充资料不计入每日计划和默认搜索。",
  archive:
    "重合的旧版课程、手册和题库集中保存在这里。原链接、笔记和来源仍可查看。",
};

function Shelf({ route, catalog, view, rows, query, read }) {
  const [text, setText] = useState("");
  const selected = query.get("subject") || "";
  const { results, searching, error } = useReadingSearch(
    text,
    selected,
    250,
    view,
  );
  const names = new Map(catalog.subjects.map((s) => [s.id, s.title]));
  const subjects = [...new Set(rows.map((r) => r.subjectId))];
  const hits = new Set(results?.map((r) => r.id));
  const visible = rows.filter(
    (r) =>
      (!selected || r.subjectId === selected) && (!results || hits.has(r.id)),
  );
  const groups = new Map();
  for (const r of visible) {
    const label = r.reason || names.get(r.subjectId) || r.chapter;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(r);
  }
  const accounts =
    view === "interview"
      ? (catalog.interviews || []).filter((row) =>
          [row.question, row.chapter, row.topic].some((x) =>
            x.toLowerCase().includes(text.trim().toLowerCase()),
          ),
        )
      : [];
  const byChapter = new Map();
  for (const item of accounts) {
    if (!byChapter.has(item.chapter)) byChapter.set(item.chapter, []);
    byChapter.get(item.chapter).push(item);
  }
  function choose(id) {
    navigate(
      route +
        "?view=" +
        view +
        (id ? "&subject=" + encodeURIComponent(id) : ""),
    );
  }
  return (
    <section className="reading-curriculum primary-shelf">
      <header className="reading-subject-heading">
        <div className="subject-headline">
          <h2>{labels[view]}</h2>
          <span>
            {visible.length} 篇
            {accounts.length > 0 && " · " + accounts.length + " 道转述题"}
          </span>
        </div>
        <p className="subject-intro">{descriptions[view]}</p>
        <div className="catalog-tools">
          <div className="reading-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              aria-label={"搜索" + labels[view]}
              value={text}
              placeholder={"仅搜索" + labels[view] + "…"}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          {subjects.length > 1 && (
            <select
              aria-label="筛选资料领域"
              value={selected}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">全部领域</option>
              {subjects.map((id) => (
                <option key={id} value={id}>
                  {names.get(id)}
                </option>
              ))}
            </select>
          )}
          {view === "archive" && (
            <>
              <button onClick={() => navigate("library?view=cards")}>
                旧练习卡片
              </button>
              <button onClick={() => navigate("library?view=coverage")}>
                来源核对
              </button>
            </>
          )}
        </div>
      </header>
      {error ? (
        <ErrorNotice message={error} />
      ) : searching ? (
        <p role="status">正在查找…</p>
      ) : (
        <>
          {!visible.length && !accounts.length && (
            <Empty title="没有找到相关内容" />
          )}
          {accounts.length > 0 && (
            <section className="reading-stage">
              <header>
                <h3>面经转述 · 按 JavaUp 章节</h3>
              </header>
              {[...byChapter].map(([chapter, items]) => (
                <details key={chapter}>
                  <summary>
                    {chapter} · {items.length} 问
                  </summary>
                  <ol>
                    {items.map((r) => (
                      <li key={r.id}>
                        <button
                          className="reading-lesson"
                          onClick={() => navigate(readingUrl(r) + "?step=3")}
                        >
                          <Icon name="questions" size={16} />
                          <div>
                            <strong>{r.question}</strong>
                            <small>
                              {r.topic} · {r.title}
                            </small>
                          </div>
                          <Icon name="chevron" size={14} />
                        </button>
                      </li>
                    ))}
                  </ol>
                </details>
              ))}
            </section>
          )}
          {[...groups].map(([title, items]) => (
            <section className="reading-stage" key={title}>
              <header>
                <h3>{view === "interview" ? "按来源阅读整组面经" : title}</h3>
                <small>{items.length} 篇</small>
              </header>
              <ol>
                {items.map((r, i) => (
                  <li key={r.id}>
                    <button
                      className="reading-lesson"
                      onClick={() => navigate(readingUrl(r))}
                    >
                      <span
                        className={
                          "reading-order" + (read.has(r.id) ? " is-read" : "")
                        }
                      >
                        {read.has(r.id) ? (
                          <Icon name="check" size={16} />
                        ) : (
                          String(i + 1).padStart(2, "0")
                        )}
                      </span>
                      <div>
                        <strong>{r.title}</strong>
                        <small>
                          {names.get(r.subjectId)}
                          {r.chapter && " · " + r.chapter}
                        </small>
                      </div>
                      <span className="reading-lesson-label">
                        {r.pending
                          ? "待补原文"
                          : r.kind === "foundation"
                            ? "概念"
                            : r.track === "bank"
                              ? "问答"
                              : "原文"}
                      </span>
                      <Icon name="chevron" size={14} />
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </>
      )}
    </section>
  );
}

export default function PrimaryCatalog({ catalog, bank, query }) {
  const wanted = query.get("view");
  const view =
    Object.hasOwn(labels, wanted) || wanted === "coverage" ? wanted : "javaup";
  const route = bank ? "bank" : "library";
  const read = new Set(
    catalog.progress.filter((r) => r.completed).map((r) => r.id),
  );
  const available = new Set(
    catalog.sources.filter((s) => s.available).map((s) => s.id),
  );
  const rows = catalog.sections.filter(
    (r) =>
      r.shelf === "main" &&
      available.has(r.sourceId) &&
      (!bank || r.track === "bank"),
  );
  const side = [...catalog.foundations, ...catalog.sections].filter(
    (r) =>
      r.shelf === view &&
      (r.kind === "foundation" || available.has(r.sourceId)),
  );
  const tabs = [
    ["javaup", bank ? "JavaUp 面试速查" : "JavaUp 原文"],
    ...Object.entries(labels),
  ];
  const samples = rows.filter((r) => r.sample).length;
  return (
    <div
      className={
        "page reading-page catalog-page javaup-catalog" +
        (bank ? " bank-page" : "")
      }
    >
      <header className="page-heading">
        <div>
          <h1>{bank ? "面试题库" : "八股资料库"}</h1>
          <p>
            {bank
              ? "JavaUp AI 面试速查与 Agent Top 100，按原题组阅读。"
              : "超级八股文与 AI 大模型面试详解 · " +
                (rows.length - samples) +
                " 篇全文 · " +
                samples +
                " 篇试读"}
          </p>
        </div>
        <div className="reading-destinations">
          {view === "javaup" && !bank && (
            <Button
              onClick={() =>
                navigate(
                  "plan?path=javaup-" +
                    (
                      rows.find((r) => r.module === query.get("area")) ||
                      rows[0]
                    ).module,
                )
              }
            >
              安排学习计划
            </Button>
          )}
          <Button
            icon={bank ? "book" : "questions"}
            onClick={() => navigate(bank ? "library" : "bank")}
          >
            {bank ? "回到课程" : "面试题库"}
          </Button>
        </div>
      </header>
      <div className="reading-view-tabs">
        {tabs.map(([key, name]) => (
          <button
            key={key}
            className={view === key ? "active" : ""}
            aria-pressed={view === key}
            onClick={() => navigate(route + "?view=" + key)}
          >
            {name}
          </button>
        ))}
      </div>
      {view === "javaup" ? (
        <JavaUpCatalog
          key={route}
          bank={bank}
          rows={rows}
          area={query.get("area")}
          chapter={query.get("chapter")}
          read={read}
        />
      ) : view === "coverage" ? (
        <SourceCoverage catalog={catalog} />
      ) : (
        <Shelf
          key={view}
          route={route}
          view={view}
          catalog={catalog}
          rows={side}
          query={query}
          read={read}
        />
      )}
    </div>
  );
}
