import { useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import { Button, Icon, Empty, timeAgo } from "../ui.jsx";
import { DIFFICULTIES } from "../../shared/learning.mjs";
import PracticeSession from "./PracticeSession.jsx";

export default function Practice({ questionId, query }) {
  const { state, stats } = useWorkspace();
  const [filter, setFilter] = useState("all");
  const [domain, setDomain] = useState("all");
  const [search, setSearch] = useState("");
  if (questionId)
    return (
      <PracticeSession
        key={questionId + query.get("kind")}
        questionId={questionId}
        kind={query.get("kind") || "practice"}
      />
    );
  const questions = state.questions.filter(
    (question) =>
      (domain === "all" ||
        stats.index.context(question.pointId).domain?.id === domain) &&
      (filter !== "bookmarks" ||
        state.bookmarks.some((item) => item.questionId === question.id)) &&
      (filter !== "unanswered" || !stats.byQuestion.has(question.id)) &&
      question.text.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>主动回忆</h1>
          <p>{questions.length} 道题，选一道试试，答完再看解析。</p>
        </div>
        <Button
          variant="primary"
          icon="shuffle"
          disabled={!questions.length}
          onClick={() =>
            navigate(
              "practice/" +
                questions[Math.floor(Math.random() * questions.length)].id,
            )
          }
        >
          随机练习
        </Button>
      </div>
      <div className="practice-list-toolbar">
        <div className="segmented">
          {[
            ["all", "全部问题"],
            ["bookmarks", "我的收藏"],
            ["unanswered", "还未作答"],
          ].map(([key, title]) => (
            <button
              aria-pressed={filter === key}
              className={filter === key ? "active" : ""}
              key={key}
              onClick={() => setFilter(key)}
            >
              {title}
            </button>
          ))}
        </div>
        <select
          value={domain}
          onChange={(event) => setDomain(event.target.value)}
          aria-label="筛选知识领域"
        >
          <option value="all">全部领域</option>
          {state.domains.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
      <div className="search-field full-search">
        <Icon name="search" size={17} />
        <input
          aria-label="搜索面试题"
          placeholder="搜索面试问题…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="practice-question-list">
        {questions.length ? (
          questions.map((question, index) => {
            const { domain, point } = stats.index.context(question.pointId);
            const last = stats.byQuestion.get(question.id)?.[0];
            return (
              <button
                key={question.id}
                className="practice-question-row"
                onClick={() => navigate("practice/" + question.id)}
              >
                <span className="practice-index">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{question.text}</h3>
                  <p>
                    {domain.name} · {point.title} ·{" "}
                    {DIFFICULTIES[question.difficulty]}
                  </p>
                </div>
                <footer>
                  {last ? (
                    <span>
                      {timeAgo(last.at)} ·{" "}
                      {Number.isFinite(last.score)
                        ? last.score + " 分"
                        : "已自检"}
                    </span>
                  ) : (
                    <span>尚未作答</span>
                  )}
                  <Icon name="chevron" size={15} />
                </footer>
              </button>
            );
          })
        ) : (
          <Empty icon="search" title="没有符合条件的问题">
            调整筛选条件，或从知识库添加面试题。
          </Empty>
        )}
      </div>
    </div>
  );
}
