import { useState } from "react";
import { navigate } from "../context.jsx";
import { Empty, Icon, ErrorNotice } from "../ui.jsx";
import { useReadingSearch } from "./useReadingSearch.js";
import { readingUrl } from "./format.js";
import { focusReadingTarget } from "./ReaderNavigation.jsx";

export function javaUpUrl(bank, area, chapter) {
  const params = new URLSearchParams({ view: "javaup" });
  if (area) params.set("area", area);
  if (chapter) params.set("chapter", chapter);
  return (bank ? "bank?" : "library?") + params;
}

export function JavaUpCatalog({ rows, read, area, chapter, bank }) {
  const [query, search] = useState("");
  const [unread, filter] = useState(false);
  const { results, searching, error } = useReadingSearch(
    query,
    null,
    250,
    "javaup",
  );
  const modules = new Map(rows.map((r) => [r.module, r.moduleTitle]));
  const selected = modules.has(area) ? area : rows[0].module;
  const local = rows.filter((r) => r.module === selected);
  const chapters = [...new Set(local.map((r) => r.chapter))];
  const active = chapters.includes(chapter) ? chapter : chapters[0];
  const chapterRows = local.filter((r) => r.chapter === active);
  const hits = results && new Set(results.map((r) => r.id));
  const shown = (
    hits ? rows.filter((r) => hits.has(r.id)) : chapterRows
  ).filter((r) => !unread || !read.has(r.id));
  const total = rows.reduce((sum, row) => sum + (row.questionCount || 0), 0);
  function select(module, chapter) {
    search("");
    navigate(javaUpUrl(bank, module, chapter));
  }
  return (
    <div className="reading-library-layout javaup-layout">
      <aside className="reading-subjects" aria-label="JavaUp 分类">
        <label>
          选择分类
          <select value={selected} onChange={(e) => select(e.target.value)}>
            {[...modules].map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          选择章节
          <select
            value={active}
            onChange={(e) => select(selected, e.target.value)}
          >
            {chapters.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </label>
        <nav>
          {[...modules].map(([id, name]) => (
            <button
              key={id}
              className={id === selected ? "active" : ""}
              aria-current={id === selected ? "page" : undefined}
              onClick={() => select(id)}
            >
              <span>{name}</span>
              <small>{rows.filter((r) => r.module === id).length}</small>
            </button>
          ))}
        </nav>
      </aside>
      <section className="reading-curriculum">
        <header className="reading-subject-heading">
          <div className="subject-headline">
            <h2>{modules.get(selected)}</h2>
            <span>
              已读 {local.filter((r) => read.has(r.id)).length} / {local.length}{" "}
              篇
            </span>
          </div>
          <p className="subject-intro">
            <span>
              {bank
                ? "按作者原文保留题组，可在文中按问题跳转。"
                : "按作者目录学习。每篇先看概念，再读八股原文，最后对照面经真题。"}
            </span>{" "}
            <button
              className="text-button"
              onClick={() => navigate(javaUpUrl(!bank, "56"))}
            >
              {bank ? "返回 AI 完整目录" : "AI 面试速查 · " + total + " 问"} ↗
            </button>
          </p>
          <nav className="javaup-chapters" aria-label="JavaUp 章节">
            {chapters.map((title) => (
              <button
                key={title}
                aria-pressed={!query.trim() && title === active}
                onClick={() => select(selected, title)}
              >
                {title}
              </button>
            ))}
          </nav>
          <div className="catalog-tools">
            <div className="reading-search">
              <Icon name="search" size={18} />
              <input
                type="search"
                value={query}
                onChange={(e) => search(e.target.value)}
                aria-label="搜索 JavaUp 原文"
                placeholder={
                  bank ? "搜索原文问题和解答…" : "搜索全部 JavaUp 正文和代码…"
                }
              />
            </div>
            <button aria-pressed={unread} onClick={() => filter(!unread)}>
              只看未读
            </button>
          </div>
        </header>
        {error ? (
          <ErrorNotice message={error} />
        ) : searching ? (
          <p role="status">正在查找原文…</p>
        ) : (
          <section className="reading-stage">
            <header>
              <h3>{hits ? "原文搜索结果" : active}</h3>
              <small>{shown.length} 篇</small>
            </header>
            {!shown.length && (
              <Empty
                title={unread ? "没有符合条件的未读原文" : "未找到匹配的原文"}
              />
            )}
            <ol>
              {shown.map((row, i) => (
                <li key={row.id}>
                  {!hits && row.group && row.group !== shown[i - 1]?.group && (
                    <div className="reading-topic-heading">
                      <h4>{row.group}</h4>
                    </div>
                  )}
                  <button
                    className="reading-lesson"
                    onClick={() => navigate(readingUrl(row))}
                  >
                    <span
                      className={
                        "reading-order" + (read.has(row.id) ? " is-read" : "")
                      }
                    >
                      {read.has(row.id) ? (
                        <Icon name="check" size={16} />
                      ) : (
                        String(
                          (hits ? i : chapterRows.indexOf(row)) + 1,
                        ).padStart(2, "0")
                      )}
                    </span>
                    <div>
                      <strong>
                        {row.title}
                        {row.sample && (
                          <span className="javaup-sample">作者试读</span>
                        )}
                      </strong>
                      {hits && (
                        <small>
                          {row.moduleTitle} · {row.chapter}
                        </small>
                      )}
                    </div>
                    <span className="reading-lesson-label">
                      {row.questionCount
                        ? row.questionCount + " 问"
                        : row.diagramCount
                          ? row.diagramCount + " 张图解"
                          : row.sample
                            ? ""
                            : "全文"}
                    </span>
                    <Icon name="chevron" size={14} />
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}
      </section>
    </div>
  );
}

export function JavaUpQuestions({ toc }) {
  const [value, change] = useState("");
  const entries = toc.filter(
    (t) => t.level === 3 && /^(Q\d+|\d+\.)/.test(t.text),
  );
  if (!entries.length) return null;
  return (
    <label className="javaup-jump">
      按问题定位 · 共 {entries.length} 问
      <select
        value={value}
        onChange={(e) => {
          change(e.target.value);
          if (e.target.value) focusReadingTarget(e.target.value);
        }}
      >
        <option value="">选择一道题，跳到原文回答</option>
        {entries.map((t) => (
          <option key={t.id} value={t.id}>
            {t.text}
          </option>
        ))}
      </select>
    </label>
  );
}
