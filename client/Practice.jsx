import { useEffect, useRef, useState } from "react";
import { useWorkspace, navigate } from "./context.jsx";
import { stream } from "./api.js";
import { useServerDraft } from "./useServerDraft.js";
import DraftStatus from "./DraftStatus.jsx";
import {
  Button,
  Icon,
  Badge,
  Stage,
  Empty,
  ErrorNotice,
  Progress,
  Source,
  SectionTitle,
  timeAgo,
} from "./ui.jsx";
import { DIMENSIONS, DIFFICULTIES } from "../shared/learning.mjs";

export function Feedback({ attempt, compact = false }) {
  const result = attempt.result;
  return (
    <div className={"feedback " + (compact ? "compact" : "")}>
      <div className="feedback-heading">
        <span className="feedback-icon">
          <Icon name={result.source === "demo" ? "book" : "chart"} size={20} />
        </span>
        <div>
          <h2>{result.source === "demo" ? "回答记录与自检" : "回答评估"}</h2>
          <Source source={attempt.source} />
        </div>
        {Number.isFinite(attempt.score) && (
          <strong className="feedback-score">
            {attempt.score}
            <small> / 100</small>
          </strong>
        )}
      </div>
      <p className="feedback-summary">{result.summary}</p>
      {result.scores && (
        <div className="dimension-grid">
          {Object.entries(DIMENSIONS).map(([key, label]) => (
            <div className="dimension" key={key}>
              <span>
                {label}
                <strong>{result.scores[key]}</strong>
              </span>
              <Progress
                value={result.scores[key]}
                tone={result.scores[key] >= 80 ? "green" : "indigo"}
              />
            </div>
          ))}
        </div>
      )}
      {result.correct?.length > 0 && (
        <section className="feedback-section">
          <h3>
            <Icon name="check" size={16} />
            正确理解
          </h3>
          {result.correct.map((item, i) => (
            <div className="evidence" key={i}>
              <blockquote>“{item.quote}”</blockquote>
              <p>{item.note}</p>
            </div>
          ))}
        </section>
      )}
      {result.missing?.length > 0 && (
        <section className="feedback-section">
          <h3>
            <Icon name="info" size={16} />
            还缺少的概念
          </h3>
          <ul>
            {result.missing.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      {result.incorrect?.length > 0 && (
        <section className="feedback-section incorrect">
          <h3>
            <Icon name="alert" size={16} />
            需要修正
          </h3>
          {result.incorrect.map((item, i) => (
            <div className="evidence" key={i}>
              <blockquote>“{item.quote}”</blockquote>
              <p>{item.note}</p>
            </div>
          ))}
        </section>
      )}
      {result.checklist?.length > 0 && (
        <section className="feedback-section">
          <h3>
            <Icon name="target" size={16} />
            对照这些要点自检
          </h3>
          <ul>
            {result.checklist.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
          <p className="muted">
            当前自检模式会保存回答。连接 AI 服务后将按语义给出评分和原文依据。
          </p>
        </section>
      )}
      {result.improvements?.length > 0 && (
        <section className="feedback-section">
          <h3>
            <Icon name="edit" size={16} />
            下次可以这样改进
          </h3>
          <ul>
            {result.improvements.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      {!compact && result.followups?.length > 0 && (
        <section className="feedback-section">
          <h3>
            <Icon name="interview" size={16} />
            准备好迎接追问
          </h3>
          {result.followups.map((text, i) => (
            <p className="followup-text" key={i}>
              {text}
            </p>
          ))}
        </section>
      )}
      <details className="reference-answer">
        <summary>
          <Icon name="book" size={16} />
          展开参考答案
        </summary>
        <p>{attempt.reference}</p>
      </details>
      <details className="reference-answer">
        <summary>
          <Icon name="practice" size={16} />
          回看我的回答
        </summary>
        <p className="answer-text">{attempt.answer || "本次标记为不会。"}</p>
      </details>
    </div>
  );
}

function PracticeSession({ questionId, kind }) {
  const { state, stats, setWorkspace, action, config } = useWorkspace();
  const question = stats.index.questions.get(questionId);
  const point = question && stats.index.points.get(question.pointId);
  const context = point && stats.index.context(point.id);
  const draft = useServerDraft({
    kind: "practice",
    targetId: questionId,
    legacyKey: "logos-draft:" + questionId,
  });
  const { answer, setAnswer } = draft;
  const [mark, setMark] = useState("answered");
  const [hints, setHints] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [referenceSeen, setReferenceSeen] = useState(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const [code, setCode] = useState(false);
  const controller = useRef();
  const requestId = useRef(crypto.randomUUID());
  useEffect(() => () => controller.current?.abort(), []);
  if (!question || !point)
    return (
      <div className="page">
        <Empty
          title="未找到这道题"
          action={
            <Button onClick={() => navigate("practice")}>返回练习</Button>
          }
        />
      </div>
    );
  const isBookmarked = state.bookmarks.some(
    (item) => item.questionId === questionId,
  );
  async function submit(chosenMark = mark) {
    if (busy || draft.loading || (!answer.trim() && chosenMark !== "unknown"))
      return;
    setBusy(true);
    setError("");
    setPhase("正在准备评估");
    controller.current = new AbortController();
    try {
      await draft.flush();
      await stream(
        "practice",
        {
          requestId: requestId.current,
          questionId,
          answer,
          mark: chosenMark,
          kind,
        },
        (event, data) => {
          if (event === "phase") setPhase(data.text);
          if (event === "delta")
            setPhase(
              config.configured
                ? "正在分析技术细节与回答证据…"
                : "正在整理自检要点…",
            );
          if (event === "result") {
            setWorkspace(data.state);
            setResult(data.attempt);
            draft.accept(data.draft);
          }
        },
        controller.current.signal,
      );
    } catch (error) {
      if (error.name !== "AbortError") setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  const followup = question.followups?.[0];
  const next = (
    kind === "review" ? stats.due.map((item) => item.question) : state.questions
  ).find((item) => item.id !== questionId);
  function retry() {
    requestId.current = crypto.randomUUID();
    setResult(null);
    setAnswer("");
    setMark("answered");
    setRevealed(false);
  }
  return (
    <div className="page practice-page">
      <div className="practice-top">
        <button
          className="back-link"
          onClick={() => navigate(kind === "review" ? "review" : "practice")}
        >
          <Icon name="chevron" size={13} />
          {kind === "review" ? "今日复习" : "主动回忆"}
        </button>
        <div>
          <span
            className={
              "mode-indicator " + (config.configured ? "connected" : "")
            }
          >
            <i />
            {config.configured ? "AI 语义评估" : "自检模式"}
          </span>
          <button
            className={
              "icon-button outlined " + (isBookmarked ? "is-bookmarked" : "")
            }
            aria-label={isBookmarked ? "取消收藏" : "收藏问题"}
            aria-pressed={isBookmarked}
            onClick={() =>
              action({ type: "bookmark", id: questionId }).catch(() => {})
            }
          >
            <Icon name="bookmark" size={17} />
          </button>
        </div>
      </div>
      <div className="practice-layout">
        <div className="practice-main">
          <section className="question-prompt panel">
            <div>
              <Badge tone={context.domain.tone}>{context.domain.name}</Badge>
              <Badge>{DIFFICULTIES[question.difficulty]}</Badge>
            </div>
            <h1>{question.text}</h1>
            <p>
              <Icon name="info" size={15} />
              先独立作答，再对照反馈。你也可以写代码或标记不确定。
            </p>
          </section>
          {!result ? (
            <section className="answer-editor panel">
              <div className="answer-editor-heading">
                <h2>你的回答</h2>
                <button
                  className={"text-button " + (code ? "active" : "")}
                  onClick={() => setCode(!code)}
                >
                  <Icon name="braces" size={15} />
                  {code ? "普通文本" : "代码模式"}
                </button>
              </div>
              <textarea
                aria-label="你的回答"
                className={code ? "code-input" : ""}
                placeholder="试着从整体思路开始，再解释关键机制和边界条件…"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                maxLength={20000}
                rows={12}
                disabled={busy || draft.loading}
              />
              <div className="answer-meta">
                <DraftStatus draft={draft} />
                <span>{answer.length} / 20000</span>
              </div>
              {hints > 0 && (
                <div className="hint-block">
                  <h3>
                    <Icon name="help" size={15} />
                    思考提示
                  </h3>
                  {question.hints.slice(0, hints).map((hint, i) => (
                    <p key={i}>{hint}</p>
                  ))}
                </div>
              )}
              {revealed && (
                <div className="hint-block">
                  <h3>参考答案</h3>
                  <p>{question.reference}</p>
                </div>
              )}
              {referenceSeen && (
                <p className="reference-seen">
                  <Icon name="info" size={14} />
                  已查看参考答案。这次练习会标记为不确定，便于稍后独立复习。
                </p>
              )}
              <ErrorNotice message={error} />
              <footer>
                <div className="answer-tools">
                  <Button
                    icon="help"
                    disabled={busy || hints >= question.hints.length}
                    onClick={() => setHints(hints + 1)}
                  >
                    提示{hints ? " " + hints + "/" + question.hints.length : ""}
                  </Button>
                  <Button
                    icon="eye"
                    disabled={!answer.trim() || busy || revealed}
                    onClick={() => {
                      setRevealed(true);
                      setReferenceSeen(true);
                      setMark("uncertain");
                    }}
                  >
                    查看参考
                  </Button>
                </div>
                <Button
                  variant="primary"
                  busy={busy}
                  disabled={draft.loading || !answer.trim()}
                  onClick={() => submit(referenceSeen ? "uncertain" : mark)}
                >
                  {busy
                    ? phase
                    : config.configured
                      ? "提交并评估"
                      : "保存并自检"}
                </Button>
              </footer>
              <div className="answer-confidence">
                <label>
                  <input
                    type="checkbox"
                    checked={mark === "uncertain"}
                    disabled={busy || referenceSeen}
                    onChange={(event) =>
                      setMark(event.target.checked ? "uncertain" : "answered")
                    }
                  />
                  对这个回答不太确定
                </label>
                <button
                  disabled={busy || draft.loading}
                  onClick={() => {
                    submit("unknown");
                  }}
                >
                  这道题我还不会
                </button>
              </div>
            </section>
          ) : (
            <section className="panel feedback-panel">
              <Feedback attempt={result} />
              <div className="feedback-actions">
                <Button icon="review" onClick={retry}>
                  重新回答
                </Button>
                {next && (
                  <Button
                    variant="primary"
                    onClick={() =>
                      navigate(
                        "practice/" +
                          next.id +
                          (kind === "review" ? "?kind=review" : ""),
                      )
                    }
                  >
                    {kind === "review" ? "继续复习" : "练习下一题"}
                  </Button>
                )}
              </div>
            </section>
          )}
        </div>
        <aside className="practice-aside">
          <section className="panel rail-section">
            <h3>当前知识点</h3>
            <button
              className="point-link"
              onClick={() => navigate("library/" + point.id)}
            >
              {point.title}
              <Icon name="chevron" size={14} />
            </button>
            <Stage value={stats.points.get(point.id).stage} />
            <div className="aside-rule">
              <Icon name="shield" size={19} />
              <p>读过不等于掌握。用回答质量和后续复习，逐步验证理解。</p>
            </div>
          </section>
          <section className="panel rail-section">
            <h3>把回答讲清楚</h3>
            <ul className="answer-guidance">
              <li>先给定义与整体结构</li>
              <li>说明关键机制与条件</li>
              <li>用一个例子验证理解</li>
              <li>补充边界与工程取舍</li>
            </ul>
          </section>
          {result && followup && (
            <section className="panel rail-section">
              <h3>再往深处走一步</h3>
              <p className="muted">{followup.text}</p>
              <Button
                icon="interview"
                onClick={() =>
                  navigate("interview?domain=" + context.domain.id)
                }
              >
                进入专题面试
              </Button>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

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
          <p>先试着回答。让每一次练习，都暴露出真实的理解。</p>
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
          questions.map((question) => {
            const { domain, point } = stats.index.context(question.pointId);
            const last = stats.byQuestion.get(question.id)?.[0];
            return (
              <button
                key={question.id}
                className="practice-question-row panel"
                onClick={() => navigate("practice/" + question.id)}
              >
                <div>
                  <Badge tone={domain.tone}>{domain.name}</Badge>
                  <Badge>{DIFFICULTIES[question.difficulty]}</Badge>
                </div>
                <h3>{question.text}</h3>
                <footer>
                  <span>{point.title}</span>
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

export function Review() {
  const { state, stats } = useWorkspace();
  const [tab, setTab] = useState("due");
  const shown =
    tab === "due"
      ? stats.due.slice(0, state.preferences.reviewSize)
      : tab === "upcoming"
        ? stats.upcoming
        : stats.diagnostics;
  return (
    <div className="page review-page">
      <div className="page-heading">
        <div>
          <h1>今日复习</h1>
          <p>在遗忘发生前，再把关键知识想起来。</p>
        </div>
        <Button
          variant="primary"
          icon="play"
          disabled={!stats.due.length}
          onClick={() =>
            navigate("practice/" + stats.due[0].question.id + "?kind=review")
          }
        >
          开始复习
        </Button>
      </div>
      <div className="review-overview panel">
        <div className="review-icon">
          <Icon name="review" size={28} />
        </div>
        <div>
          <h2>
            {stats.due.length
              ? "今天有 " + stats.due.length + " 道题值得回顾"
              : "今天的到期复习已完成"}
          </h2>
          <p>结合上次回答、遗忘间隔与面试相关性排列优先级。</p>
        </div>
        <div className="review-complete">
          <strong>{stats.reviewedToday.length}</strong>
          <span>今日已复习</span>
        </div>
      </div>
      <div className="tabs">
        {[
          ["due", "今日到期", stats.due.length],
          ["upcoming", "即将复习", stats.upcoming.length],
          ["new", "首次诊断", stats.diagnostics.length],
        ].map(([id, title, count]) => (
          <button
            key={id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {title}
            <span>{count}</span>
          </button>
        ))}
      </div>
      {shown.length ? (
        <>
          <div className="review-explanation">
            {tab === "due"
              ? "本次优先展示 " + shown.length + " 道。每日题量可在设置中调整。"
              : tab === "new"
                ? "这些知识点尚未通过回答检验，完成一次诊断后将进入复习计划。"
                : "到期日期会随新的回答表现自动调整。"}
          </div>
          <div className="review-list panel">
            {shown.map((item) => (
              <div key={item.question.id} className="review-row">
                <span className={"review-priority " + item.priority}>
                  <Icon
                    name={
                      item.priority === "high"
                        ? "flag"
                        : item.priority === "diagnostic"
                          ? "target"
                          : "clock"
                    }
                    size={18}
                  />
                </span>
                <div>
                  <h3>{item.point.title}</h3>
                  <p>
                    {item.domain.name} · {item.reason}
                  </p>
                </div>
                <div className="review-row-meta">
                  <Badge tone={item.priority === "high" ? "amber" : "neutral"}>
                    {item.priority === "high"
                      ? "优先巩固"
                      : item.nextAt
                        ? new Date(item.nextAt).toLocaleDateString("zh-CN", {
                            month: "short",
                            day: "numeric",
                          })
                        : "待诊断"}
                  </Badge>
                  {item.last && (
                    <small>
                      {Number.isFinite(item.last.score)
                        ? "上次 " + item.last.score + " 分"
                        : "上次自检"}
                    </small>
                  )}
                </div>
                <Button
                  onClick={() =>
                    navigate("practice/" + item.question.id + "?kind=review")
                  }
                >
                  {tab === "new" ? "开始诊断" : "回忆作答"}
                </Button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <Empty
          icon="check"
          title={tab === "due" ? "到期复习已清空" : "这里暂时没有题目"}
          action={
            <Button onClick={() => navigate("practice")}>继续主动回忆</Button>
          }
        >
          每一次成功回忆，都会帮助安排下一次复习。
        </Empty>
      )}
    </div>
  );
}

export function Mistakes() {
  const { stats } = useWorkspace();
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>错题与薄弱点</h1>
          <p>把一次失误，转化成下一次能讲清楚的知识。</p>
        </div>
        <Button
          icon="interview"
          onClick={() => navigate("interview?mode=weak")}
        >
          薄弱点面试
        </Button>
      </div>
      {stats.weak.length ? (
        <div className="mistake-grid">
          {stats.weak.map(({ point, latest, stage }) => (
            <section className="panel mistake-card" key={point.id}>
              <header>
                <Badge tone="amber">
                  {latest.mark === "unknown"
                    ? "尚未理解"
                    : latest.mark === "uncertain"
                      ? "不太确定"
                      : "需要巩固"}
                </Badge>
                <span>{timeAgo(latest.at)}</span>
              </header>
              <h2>{point.title}</h2>
              <p>{latest.text}</p>
              <blockquote>{latest.answer || "这次没有作答。"}</blockquote>
              <div className="mistake-gap">
                <Icon name="info" size={16} />
                <span>
                  {latest.result.incorrect?.[0]?.note ||
                    latest.result.missing?.[0] ||
                    "重新梳理关键概念，用一个例子检验理解。"}
                </span>
              </div>
              <footer>
                <Stage value={stage} />
                <Button
                  variant="primary"
                  onClick={() => navigate("practice/" + latest.questionId)}
                >
                  重新回答
                </Button>
              </footer>
            </section>
          ))}
        </div>
      ) : (
        <Empty
          icon="check"
          title="还没有需要巩固的错题"
          action={
            <Button onClick={() => navigate("practice")}>开始练习</Button>
          }
        >
          回答中的概念缺漏和不确定项会集中在这里。
        </Empty>
      )}
    </div>
  );
}
