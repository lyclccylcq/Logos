import { readingArea, readingAreas } from "../../shared/reading-tracks.mjs";
import { readingUrl } from "../reading/format.js";
import { Fragment, useState } from "react";
import { navigate } from "../context.jsx";
import { indexWorkspace, searchWorkspace } from "../../shared/learning.mjs";
import { Icon, Empty, ErrorNotice, Modal, Stage } from "../ui.jsx";
import { useReadingSearch } from "../reading/useReadingSearch.js";

export default function Search({ state, stats, admin, primary, onClose }) {
  const index = stats?.index || indexWorkspace(state);
  const [query, setQuery] = useState("");
  const { results, searching, error } = useReadingSearch(query, undefined, 200);
  const reading = results || [];
  const found = primary
    ? { points: [], questions: [] }
    : searchWorkspace(state, query);
  function open(path) {
    onClose();
    navigate(path);
  }
  return (
    <Modal title="搜索知识与问题" onClose={onClose} wide>
      <div className="global-search-input">
        <Icon name="search" size={20} />
        <input
          aria-label="全局搜索"
          placeholder="搜索知识点、面试问题或技术名词…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="global-search-results">
        <ErrorNotice message={error} />
        {searching && (
          <div className="search-group-label" role="status">
            正在查找正文…
          </div>
        )}
        {Object.entries(readingAreas).map(([area, label]) => {
          const hits = reading
            .filter((s) => readingArea(s) === area)
            .slice(0, 5);
          if (!hits.length) return null;
          return (
            <Fragment key={area}>
              <div className="search-group-label">{label}</div>
              {hits.map((section) => (
                <button
                  key={section.id}
                  onClick={() =>
                    open(admin ? "library/" + section.id : readingUrl(section))
                  }
                >
                  <Icon
                    name={area === "bank" ? "questions" : "book"}
                    size={18}
                  />
                  <div>
                    <strong>{section.title}</strong>
                    <small>{section.chapter || section.sourceTitle}</small>
                  </div>
                  <Icon name="chevron" size={13} />
                </button>
              ))}
            </Fragment>
          );
        })}
        {primary ? (
          <div className="search-group-label">
            搜索 JavaUp 原文与面经真题。旧资料请到归档内查找。
          </div>
        ) : (
          <div className="search-group-label">
            {query ? "知识点" : "浏览知识点"}
          </div>
        )}
        {found.points.slice(0, 6).map((point) => (
          <button
            key={point.id}
            onClick={() => open((admin ? "cards/" : "library/") + point.id)}
          >
            <Icon name="book" size={18} />
            <div>
              <strong>{point.title}</strong>
              <small>{index.context(point.id).domain?.name}</small>
            </div>
            {!admin && <Stage value={stats.points.get(point.id).stage} />}
            <Icon name="chevron" size={13} />
          </button>
        ))}
        {query && found.questions.length > 0 && (
          <>
            <div className="search-group-label">面试问题</div>
            {found.questions.slice(0, 5).map((question) => (
              <button
                key={question.id}
                onClick={() =>
                  open(
                    admin
                      ? "cards/" + question.pointId
                      : "practice/" + question.id,
                  )
                }
              >
                <Icon name="practice" size={18} />
                <div>
                  <strong>{question.text}</strong>
                </div>
                <Icon name="chevron" size={13} />
              </button>
            ))}
          </>
        )}
        {(!primary || query.trim()) &&
          !searching &&
          !error &&
          !found.points.length &&
          !found.questions.length &&
          !reading.length && (
            <Empty icon="search" title="没有找到相关内容">
              试试中文概念或英文技术名称。
            </Empty>
          )}
      </div>
      <div className="search-modal-footer">
        按 Esc 关闭<span>⌘ K 随时搜索</span>
      </div>
    </Modal>
  );
}
