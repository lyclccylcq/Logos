import { useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import { useServerDraft } from "../answers/useServerDraft.js";
import DraftStatus from "../answers/DraftStatus.jsx";
import { Button, Icon, Badge, Stage, Empty, ErrorNotice } from "../ui.jsx";
import { DIFFICULTIES } from "../../shared/learning.mjs";
import { useAnswerSubmission } from "../answers/useAnswerSubmission.js";
import { Feedback } from "../answers/Feedback.jsx";

export default function PracticeSession({ questionId, kind }) {
  const { state, stats, action, config } = useWorkspace();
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
  const { busy, phase, error, send } = useAnswerSubmission("practice", draft);
  const [code, setCode] = useState(false);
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
  function submit(chosenMark = mark) {
    if (!answer.trim() && chosenMark !== "unknown") return;
    return send(
      { questionId, answer, mark: chosenMark, kind },
      {
        initial: "正在准备评估",
        receiving: config.configured
          ? "正在分析技术细节与回答证据…"
          : "正在整理自检要点…",
        onResult(data) {
          setResult(data.attempt);
          draft.accept(data.draft);
        },
      },
    );
  }
  const followup = question.followups?.[0];
  const next = (
    kind === "review" ? stats.due.map((item) => item.question) : state.questions
  ).find((item) => item.id !== questionId);
  function retry() {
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
