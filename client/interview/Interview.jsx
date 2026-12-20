import { useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import { api } from "../api.js";
import {
  Button,
  Icon,
  Badge,
  Empty,
  Field,
  ErrorNotice,
  timeAgo,
} from "../ui.jsx";
import { INTERVIEW_MODES, ROLES } from "../../shared/learning.mjs";
import LiveInterview from "./LiveInterview.jsx";
import InterviewReport from "./InterviewReport.jsx";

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
