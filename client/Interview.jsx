import { useEffect, useRef, useState } from "react";
import { useWorkspace, navigate } from "./context.jsx";
import { api, stream } from "./api.js";
import { useServerDraft } from "./useServerDraft.js";
import DraftStatus from "./DraftStatus.jsx";
import {
  Button,
  Icon,
  Badge,
  Empty,
  Field,
  ErrorNotice,
  Modal,
  Source,
  timeAgo,
} from "./ui.jsx";
import { Feedback } from "./Practice.jsx";
import { INTERVIEW_MODES, ROLES, DIMENSIONS } from "../shared/learning.mjs";

function InterviewReport({ session }) {
  const { stats } = useWorkspace();
  const answers = session.turns.filter((turn) => turn.role === "user");
  const scored = answers.filter((turn) => Number.isFinite(turn.score));
  const average = scored.length
    ? Math.round(
        scored.reduce((sum, turn) => sum + turn.score, 0) / scored.length,
      )
    : null;
  const [expanded, setExpanded] = useState(answers[0]?.id);
  const mins = Math.max(
    1,
    Math.round(((session.endedAt || Date.now()) - session.startedAt) / 60000),
  );
  return (
    <div className="page report-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">面试回顾</div>
          <h1>让这次回答，成为下一次的起点。</h1>
          <p>
            {INTERVIEW_MODES[session.mode]?.label} ·{" "}
            {new Date(session.startedAt).toLocaleDateString("zh-CN")} · {mins}{" "}
            分钟
          </p>
        </div>
        <Button
          variant="primary"
          icon="interview"
          onClick={() => navigate("interview")}
        >
          新建面试
        </Button>
      </div>
      <div className="report-summary panel">
        <div className="report-mark">
          <Icon name="check" size={28} />
        </div>
        <div>
          <h2>本场面试已保存</h2>
          <p>
            {answers.length} 次作答 ·{" "}
            {session.turns.filter((turn) => turn.followup).length} 次深入追问
          </p>
        </div>
        <div className="report-score">
          <strong>{average ?? "—"}</strong>
          <span>{average === null ? "自检模式" : "综合得分"}</span>
        </div>
      </div>
      {!scored.length && (
        <div className="sample-strip">
          <Icon name="info" size={16} />
          <span>
            本场为示例面试。已保存对话和回答，可逐题查看参考答案并自检。
          </span>
          <button onClick={() => navigate("ai")}>配置 AI</button>
        </div>
      )}
      {scored.length > 0 && (
        <div className="panel report-dimensions">
          {Object.entries(DIMENSIONS).map(([key, title]) => {
            const value = Math.round(
              scored.reduce((sum, turn) => sum + turn.result.scores[key], 0) /
                scored.length,
            );
            return (
              <div key={key}>
                <span>{title}</span>
                <strong>
                  {value}
                  <small> / 100</small>
                </strong>
                <div className="progress indigo">
                  <i style={{ width: value + "%" }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      {session.endedDraft && (
        <section className="panel ended-draft">
          <h2>结束时保留的草稿</h2>
          <p className="answer-text">{session.endedDraft}</p>
        </section>
      )}
      <div className="section-title">
        <h2>逐题回顾</h2>
        <span className="muted">{answers.length} 次作答</span>
      </div>
      {answers.length ? (
        <div className="report-answers">
          {answers.map((answer, i) => {
            const question =
              session.turns[
                session.turns.findIndex((turn) => turn.id === answer.id) - 1
              ];
            return (
              <section className="panel report-answer" key={answer.id}>
                <button
                  className="report-answer-heading"
                  onClick={() =>
                    setExpanded(expanded === answer.id ? null : answer.id)
                  }
                >
                  <span className="report-answer-number">{i + 1}</span>
                  <div>
                    <Badge>
                      {question?.followup ? "深入追问" : "主题问题"}
                    </Badge>
                    <h3>{answer.text}</h3>
                  </div>
                  <strong>{answer.score ?? "自检"}</strong>
                  <Icon
                    name="down"
                    size={16}
                    className={expanded === answer.id ? "rotated" : ""}
                  />
                </button>
                {expanded === answer.id && (
                  <div className="report-answer-body">
                    <h4>你的回答</h4>
                    <p className="answer-text">{answer.answer}</p>
                    <Feedback attempt={answer} compact />
                    <Button
                      onClick={() => navigate("library/" + answer.pointId)}
                      icon="book"
                    >
                      回到知识讲解
                    </Button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <Empty title="本场尚未作答">
          可以开启一场新面试，从第一个问题开始。
        </Empty>
      )}
    </div>
  );
}

function LiveInterview({ session }) {
  const { state, stats, config, setWorkspace, notify } = useWorkspace();
  const current = session.turns.at(-1);
  const draft = useServerDraft({
    kind: "interview",
    targetId: session.id,
    turnId: current.id,
    legacyKey: "logos-interview:" + session.id,
  });
  const { answer, setAnswer } = draft;
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [nextText, setNextText] = useState("");
  const [error, setError] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const controller = useRef();
  const requestId = useRef(crypto.randomUUID());
  const bottom = useRef();
  const answered = session.turns.filter((turn) => turn.role === "user").length;
  const base = stats.index.questions.get(current.questionId);
  const { domain, point } = stats.index.context(base?.pointId);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => {
      clearInterval(timer);
      controller.current?.abort();
    };
  }, []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [session.turns.length, nextText]);
  const seconds = Math.floor((clock - session.startedAt) / 1000);
  const elapsed =
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0");
  async function submit(event) {
    event.preventDefault();
    if (!answer.trim() || busy || draft.loading) return;
    setBusy(true);
    setError("");
    setNextText("");
    setPhase("正在分析回答");
    controller.current = new AbortController();
    try {
      await draft.flush();
      await stream(
        "interview/respond",
        {
          requestId: requestId.current,
          sessionId: session.id,
          turnId: current.id,
          answer,
        },
        (event, data) => {
          if (event === "phase") setPhase(data.text);
          if (event === "delta")
            setNextText((previous) => previous + data.text);
          if (event === "result") {
            setWorkspace(data.state);
            setNextText("");
            requestId.current = crypto.randomUUID();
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
  async function end() {
    setBusy(true);
    setError("");
    try {
      await draft.flush();
      setWorkspace(await api("interview/end", { id: session.id }));
      notify("面试记录已保存");
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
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

export default function Interview({ sessionId, query }) {
  const { state, stats, config, setWorkspace } = useWorkspace();
  const [mode, setMode] = useState(query.get("mode") || "topic");
  const [domainId, setDomainId] = useState(query.get("domain") || "java");
  const [targetRole, setTargetRole] = useState("backend");
  const [limit, setLimit] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (sessionId) {
    const session = state.sessions.find((item) => item.id === sessionId);
    if (!session)
      return (
        <div className="page">
          <Empty
            title="未找到这场面试"
            action={
              <Button onClick={() => navigate("interview")}>
                返回模拟面试
              </Button>
            }
          />
        </div>
      );
    return session.status === "completed" ? (
      <InterviewReport key={session.id} session={session} />
    ) : (
      <LiveInterview key={session.id} session={session} />
    );
  }
  async function start() {
    setBusy(true);
    setError("");
    try {
      const saved = await api("interview/start", {
        mode,
        domainId,
        targetRole,
        limit,
      });
      setWorkspace(saved);
      navigate("interview/" + saved.sessions[0].id);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page interview-setup">
      <div className="page-heading">
        <div>
          <h1>模拟面试</h1>
          <p>在连续的技术对话中，检验你是否真正理解。</p>
        </div>
      </div>
      <div className="interview-setup-grid">
        <div>
          <section className="panel interview-config">
            <header>
              <span className="interview-config-icon">
                <Icon name="interview" size={24} />
              </span>
              <div>
                <h2>准备好，讲讲你的思路。</h2>
                <p>选择范围，开始一场专注的技术面试。</p>
              </div>
            </header>
            <h3>选择面试模式</h3>
            <div className="interview-modes">
              {Object.entries(INTERVIEW_MODES).map(([id, item]) => (
                <button
                  key={id}
                  className={
                    "interview-mode " + (mode === id ? "selected" : "")
                  }
                  onClick={() => setMode(id)}
                  aria-pressed={mode === id}
                >
                  <Icon name={item.icon} size={21} />
                  <div>
                    <strong>{item.label}</strong>
                    <p>{item.description}</p>
                  </div>
                  <span className="radio-mark">{mode === id && <i />}</span>
                </button>
              ))}
            </div>
            <div className="interview-form-row">
              {mode === "topic" && (
                <Field label="知识领域">
                  <select
                    value={domainId}
                    onChange={(event) => setDomainId(event.target.value)}
                  >
                    {state.domains.map((domain) => (
                      <option value={domain.id} key={domain.id}>
                        {domain.name}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {mode === "role" && (
                <Field label="目标岗位">
                  <select
                    value={targetRole}
                    onChange={(event) => setTargetRole(event.target.value)}
                  >
                    {Object.entries(ROLES).map(([id, role]) => (
                      <option value={id} key={id}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <Field label="作答次数（含追问）">
                <select
                  value={limit}
                  onChange={(event) => setLimit(Number(event.target.value))}
                >
                  <option value={3}>3 次 · 简短练习</option>
                  <option value={5}>5 次 · 标准练习</option>
                  <option value={8}>8 次 · 深入练习</option>
                </select>
              </Field>
            </div>
            <ErrorNotice message={error} />
            <footer>
              <span>
                <Icon name="shield" size={15} />
                面试对话和评估将自动保存
              </span>
              <Button variant="primary" icon="play" busy={busy} onClick={start}>
                开始面试
              </Button>
            </footer>
          </section>
        </div>
        <aside>
          <section className="panel rail-section interview-expect">
            <h3>一次完整的面试练习</h3>
            <div>
              <span>
                <Icon name="interview" size={18} />
              </span>
              <p>
                <strong>一次一个问题</strong>集中注意力，组织完整的技术解释。
              </p>
            </div>
            <div>
              <span>
                <Icon name="layers" size={18} />
              </span>
              <p>
                <strong>沿着原理深入</strong>从概念走向实现，再讨论边界条件。
              </p>
            </div>
            <div>
              <span>
                <Icon name="chart" size={18} />
              </span>
              <p>
                <strong>结束后回顾</strong>结合原文分析遗漏、错误和改进方向。
              </p>
            </div>
          </section>
          <div className="ai-status-card">
            <span
              className={
                "mode-indicator " + (config.configured ? "connected" : "")
              }
            >
              <i />
              {config.configured ? "AI 服务已配置" : "当前为示例模式"}
            </span>
            <p>
              {config.configured
                ? "模型 " + config.model + " 将根据你的回答生成追问。"
                : "使用预设技术追问体验流程。配置 AI 后可获得动态追问和语义评估。"}
            </p>
            <Button onClick={() => navigate("ai")} icon="settings">
              AI 配置
            </Button>
          </div>
        </aside>
      </div>
      <section className="session-history">
        <div className="section-title">
          <h2>面试记录</h2>
          <span className="muted">{state.sessions.length} 场</span>
        </div>
        {state.sessions.length ? (
          <div className="panel">
            {state.sessions.map((session) => (
              <button
                key={session.id}
                className="session-history-row"
                onClick={() => navigate("interview/" + session.id)}
              >
                <span className="list-icon indigo">
                  <Icon name="interview" size={19} />
                </span>
                <div>
                  <strong>
                    {INTERVIEW_MODES[session.mode]?.label}
                    {session.mode === "topic"
                      ? " · " + stats.index.domains.get(session.domainId)?.name
                      : ""}
                  </strong>
                  <small>
                    {timeAgo(session.startedAt)} ·{" "}
                    {
                      session.turns.filter((turn) => turn.role === "user")
                        .length
                    }{" "}
                    次回答
                  </small>
                </div>
                <Badge
                  tone={session.status === "active" ? "indigo" : "neutral"}
                >
                  {session.status === "active" ? "可继续" : "已结束"}
                </Badge>
                <Icon name="chevron" size={15} />
              </button>
            ))}
          </div>
        ) : (
          <Empty icon="interview" title="第一场面试，从这里开始">
            面试结束后，可以回看完整对话和逐题评估。
          </Empty>
        )}
      </section>
    </div>
  );
}
