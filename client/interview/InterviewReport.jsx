import { studyTimeZone } from "../../shared/study.mjs";
import { useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import { Button, Icon, Badge, Empty } from "../ui.jsx";
import { Feedback } from "../answers/Feedback.jsx";
import { INTERVIEW_MODES, DIMENSIONS } from "../../shared/learning.mjs";

export default function InterviewReport({ session }) {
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
            {new Date(session.startedAt).toLocaleDateString("zh-CN", {
              timeZone: studyTimeZone,
            })}{" "}
            · {mins} 分钟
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
