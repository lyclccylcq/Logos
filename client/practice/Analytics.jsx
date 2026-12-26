import { studyDay, shiftDay } from "../../shared/study.mjs";
import { useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import {
  Badge,
  Button,
  Icon,
  Progress,
  Stage,
  Source,
  SectionTitle,
  Empty,
  timeAgo,
} from "../ui.jsx";
import { STAGES } from "../../shared/learning.mjs";

export default function Analytics() {
  const { state, stats, showAssessment } = useWorkspace();
  const [range, setRange] = useState(14);
  const [source, setSource] = useState("all");
  const attempts = stats.attempts.filter(
    (item) =>
      source === "all" ||
      (source === "personal"
        ? item.source !== "example"
        : item.source === source),
  );
  const scored = attempts.filter((item) => Number.isFinite(item.score));
  const average = scored.length
    ? Math.round(
        scored.reduce((sum, attempt) => sum + attempt.score, 0) / scored.length,
      )
    : null;
  const counts = Object.fromEntries(
    Object.keys(STAGES).map((stage) => [
      stage,
      [...stats.points.values()].filter((item) => item.stage === stage).length,
    ]),
  );
  const today = studyDay();
  const totals = new Map();
  for (const attempt of attempts) {
    const date = studyDay(attempt.at);
    totals.set(date, (totals.get(date) || 0) + 1);
  }
  const days = Array.from({ length: range }, (_, i) => {
    const date = shiftDay(today, 1 - range + i);
    return { date, count: totals.get(date) || 0 };
  });
  const peak = Math.max(3, ...days.map((day) => day.count));
  return (
    <div className="page analytics-page">
      <div className="page-heading">
        <div>
          <h1>学习分析</h1>
          <p>从真实的回答中，观察理解如何积累。</p>
        </div>
        <select
          aria-label="学习记录来源"
          value={source}
          onChange={(event) => setSource(event.target.value)}
        >
          <option value="all">全部学习记录</option>
          <option value="personal">个人学习记录</option>
          <option value="example">示例学习记录</option>
          <option value="ai">AI 评估记录</option>
        </select>
      </div>
      {state.examples && (
        <div className="sample-strip">
          <Icon name="info" size={15} />
          <span>掌握分布与准备度包含示例评估，可在设置中移除示例记录。</span>
          <button onClick={() => navigate("settings")}>管理示例</button>
        </div>
      )}
      <div className="analytics-stats">
        {[
          ["已保存回答", attempts.length, "practice"],
          ["平均评估分", average ?? "—", "chart"],
          ["已掌握知识点", stats.mastered, "check"],
          ["需要巩固", stats.weak.length, "activity"],
        ].map(([title, value, icon]) => (
          <div className="panel analytics-stat" key={title}>
            <span>
              {title}
              <Icon name={icon} size={17} />
            </span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="analytics-grid">
        <section className="panel activity-chart">
          <SectionTitle
            title="练习节奏"
            action={
              <select
                value={range}
                onChange={(event) => setRange(Number(event.target.value))}
                aria-label="图表时间范围"
              >
                <option value={7}>近 7 天</option>
                <option value={14}>近 14 天</option>
              </select>
            }
          />
          <div
            className="bar-chart"
            data-days={range}
            aria-label={"近 " + range + " 天作答次数"}
          >
            {days.map(({ date, count }, index) => (
              <div
                className="bar-chart-column"
                key={date}
                title={date + "，" + count + " 次作答"}
              >
                <div>
                  <span className="chart-count">{count || ""}</span>
                  <i
                    style={{
                      height:
                        Math.max(count ? 4 : 1, (count / peak) * 130) + "px",
                    }}
                    className={index === days.length - 1 ? "today" : ""}
                  />
                </div>
                <small>
                  {index === days.length - 1
                    ? "今天"
                    : date.slice(5).replace("-", "/")}
                </small>
              </div>
            ))}
          </div>
        </section>
        <section className="panel mastery-distribution">
          <SectionTitle title="掌握状态分布" />
          <div className="stacked-bar" aria-label="知识点掌握状态分布">
            {Object.entries(STAGES).map(
              ([id, item]) =>
                counts[id] > 0 && (
                  <span
                    key={id}
                    className={item.tone}
                    style={{
                      width: (counts[id] / state.points.length) * 100 + "%",
                    }}
                    title={item.title + " " + counts[id] + " 个"}
                  />
                ),
            )}
          </div>
          <div className="mastery-legend">
            {Object.entries(STAGES).map(([id, item]) => (
              <div key={id}>
                <span>
                  <i className={item.tone} />
                  {item.title}
                </span>
                <strong>
                  {counts[id]}
                  <em> 个</em>
                </strong>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel domain-analysis">
        <SectionTitle
          title="各领域掌握情况"
          detail="掌握度反映历史评估和手动调整，准备度还会考虑时间衰减"
        />
        <div className="domain-analysis-grid">
          {stats.domains.map(({ domain, total, assessed, percent }) => (
            <button
              key={domain.id}
              onClick={() => navigate("library?domain=" + domain.id)}
            >
              <span className={"domain-icon " + domain.tone}>
                <Icon name={domain.icon} size={18} />
              </span>
              <div>
                <span>
                  {domain.name}
                  <small>
                    {assessed} / {total} 已作答
                  </small>
                </span>
                <Progress value={percent} tone={domain.tone} />
              </div>
              <strong>{percent}%</strong>
            </button>
          ))}
        </div>
      </section>
      <section>
        <SectionTitle
          title="回答与评估记录"
          detail="点击记录查看回答原文、评分依据和改进建议"
        />
        {attempts.length ? (
          <div className="panel assessment-history">
            {attempts.map((attempt) => (
              <button
                key={attempt.id}
                className="assessment-history-row"
                onClick={() => showAssessment(attempt)}
              >
                <span
                  className={
                    "score-box " + (attempt.score >= 80 ? "green" : "amber")
                  }
                >
                  {attempt.score ?? "—"}
                </span>
                <div>
                  <strong>
                    {stats.index.points.get(attempt.pointId)?.title || "知识点"}
                  </strong>
                  <p>{attempt.text}</p>
                </div>
                <Source source={attempt.source} />
                <span className="time">{timeAgo(attempt.at)}</span>
                <Icon name="chevron" size={15} />
              </button>
            ))}
          </div>
        ) : (
          <Empty
            icon="chart"
            title="还没有对应的学习记录"
            action={
              <Button variant="primary" onClick={() => navigate("practice")}>
                开始练习
              </Button>
            }
          >
            完成主动回忆后，在这里观察自己的进步。
          </Empty>
        )}
      </section>
    </div>
  );
}
