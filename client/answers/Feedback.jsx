import { Icon, Progress, Source } from "../ui.jsx";
import { DIMENSIONS } from "../../shared/learning.mjs";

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
