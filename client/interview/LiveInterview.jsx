import { useEffect, useRef, useState } from "react";
import { useWorkspace } from "../context.jsx";
import { api } from "../api.js";
import { useServerDraft } from "../answers/useServerDraft.js";
import DraftStatus from "../answers/DraftStatus.jsx";
import { Button, Icon, Badge, ErrorNotice, Modal } from "../ui.jsx";
import { INTERVIEW_MODES, ROLES } from "../../shared/learning.mjs";
import { useAnswerSubmission } from "../answers/useAnswerSubmission.js";

export default function LiveInterview({ session }) {
  const { state, stats, config, setWorkspace, notify } = useWorkspace();
  const current = session.turns.at(-1);
  const draft = useServerDraft({
    kind: "interview",
    targetId: session.id,
    turnId: current.id,
    legacyKey: "logos-interview:" + session.id,
  });
  const { answer, setAnswer } = draft;
  const submission = useAnswerSubmission("interview/respond", draft);
  const [ending, setEnding] = useState(false);
  const [endError, setEndError] = useState("");
  const [nextText, setNextText] = useState("");
  const busy = ending || submission.busy;
  const phase = ending ? "正在结束面试" : submission.phase;
  const error = endError || submission.error;
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const bottom = useRef();
  const answered = session.turns.filter((turn) => turn.role === "user").length;
  const base = stats.index.questions.get(current.questionId);
  const { domain, point } = stats.index.context(base?.pointId);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [session.turns.length, nextText]);
  const seconds = Math.floor((clock - session.startedAt) / 1000);
  const elapsed =
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0");
  function submit(event) {
    event.preventDefault();
    if (!answer.trim() || busy || draft.loading) return;
    setEndError("");
    setNextText("");
    return submission.send(
      { sessionId: session.id, turnId: current.id, answer },
      {
        initial: "正在分析回答",
        onDelta: (text) => setNextText((previous) => previous + text),
        onResult: () => setNextText(""),
      },
    );
  }
  async function end() {
    setEnding(true);
    setEndError("");
    try {
      await draft.flush();
      setWorkspace(await api("interview/end", { id: session.id }));
      notify("面试记录已保存");
    } catch (error) {
      setEndError(error.message);
    } finally {
      setEnding(false);
      setConfirmEnd(false);
    }
  }
  return (
    <div className="interview-room">
      <header className="interview-toolbar">
        <div>
          <span className="live-dot" />
          <strong>{INTERVIEW_MODES[session.mode]?.label}</strong>
          <Badge>{session.source === "demo" ? "示例面试" : config.model}</Badge>
        </div>
        <div>
          <span className="interview-timer">
            <Icon name="clock" size={16} />
            {elapsed}
          </span>
          <Button
            icon="stop"
            disabled={busy}
            onClick={() => setConfirmEnd(true)}
          >
            结束并回顾
          </Button>
        </div>
      </header>
      <div className="interview-room-grid">
        <div className="interview-conversation">
          <div className="interview-intro">
            <span className="interviewer-avatar">
              <Icon name="interview" size={24} />
            </span>
            <h2>我们从一个技术问题开始。</h2>
            <p>每次回答一个问题。后续会围绕你的解释进一步深入。</p>
          </div>
          {session.turns.map((turn, i) => (
            <div className={"interview-turn " + turn.role} key={turn.id}>
              <div className={"turn-avatar " + turn.role}>
                {turn.role === "assistant" ? (
                  <Icon name="interview" size={17} />
                ) : (
                  "你"
                )}
              </div>
              <div>
                <header>
                  <strong>
                    {turn.role === "assistant" ? "Logos 面试官" : "你的回答"}
                  </strong>
                  <span>
                    {turn.role === "assistant" && turn.followup
                      ? "深入追问 · 第 " + turn.depth + " 层"
                      : turn.role === "assistant"
                        ? "主题问题"
                        : "已保存"}
                  </span>
                </header>
                <p className="answer-text">
                  {turn.text && turn.role === "assistant"
                    ? turn.text
                    : turn.answer}
                </p>
              </div>
            </div>
          ))}
          {busy && (
            <div className="interview-turn assistant pending">
              <div className="turn-avatar assistant">
                <Icon name="interview" size={17} />
              </div>
              <div>
                <header>
                  <strong>Logos 面试官</strong>
                  <span className="typing-dots">{phase}</span>
                </header>
                {nextText && (
                  <p className="answer-text">
                    {nextText}
                    <span className="stream-cursor" />
                  </p>
                )}
              </div>
            </div>
          )}
          <div ref={bottom} />
        </div>
        <aside className="interview-context">
          <div className="context-label">本场面试</div>
          <h3>{domain?.name || "综合技术"}</h3>
          <p>
            {session.mode === "role"
              ? ROLES[session.targetRole]?.label
              : "关注原理、实现与工程判断"}
          </p>
          <div className="interview-progress">
            <span>
              已完成回答
              <strong>
                {answered} / {session.limit}
              </strong>
            </span>
            <div className="progress indigo">
              <i style={{ width: (answered / session.limit) * 100 + "%" }} />
            </div>
          </div>
          <div className="context-divider" />
          <h4>当前考查</h4>
          <p>{point?.title || "技术理解"}</p>
          <h4>回答建议</h4>
          <ul>
            <li>先讲思路，再讲实现</li>
            <li>明确前提与适用条件</li>
            <li>不确定时直接说明</li>
          </ul>
          <div className="interview-save">
            <Icon name="shield" size={16} />
            每次作答都会保存
            <br />
            结束后查看完整评估
          </div>
          {session.source === "demo" && (
            <div className="demo-note">
              示例模式使用预设追问。连接 AI 后，面试官会按回答生成追问。
            </div>
          )}
        </aside>
      </div>
      <div className="interview-compose">
        <ErrorNotice message={error} />
        <form onSubmit={submit}>
          <textarea
            aria-label="面试回答"
            placeholder="写下你的思路、推导或代码…"
            maxLength={20000}
            rows={4}
            value={answer}
            disabled={busy || draft.loading}
            onChange={(event) => setAnswer(event.target.value)}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter")
                submit(event);
            }}
          />
          <footer>
            <div>
              <DraftStatus draft={draft} />
              <span className="draft-shortcut">
                {answer.length} 字 · ⌘ Enter 提交
              </span>
            </div>
            <Button
              type="submit"
              variant="primary"
              busy={busy}
              disabled={draft.loading || !answer.trim()}
            >
              提交回答
            </Button>
          </footer>
        </form>
      </div>
      {confirmEnd && (
        <Modal title="结束本场面试" onClose={() => setConfirmEnd(false)}>
          <div className="modal-body">
            <p>已经提交的 {answered} 次回答会保留，并生成逐题回顾。</p>
            {answer.trim() && (
              <p className="muted">
                当前草稿会保存在服务器，并附在本场回顾中。
              </p>
            )}
            <div className="modal-actions">
              <Button onClick={() => setConfirmEnd(false)}>继续面试</Button>
              <Button variant="primary" busy={busy} onClick={end}>
                结束并保存
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
