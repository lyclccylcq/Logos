import { studyTimeZone } from "../../shared/study.mjs";
import { useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import {
  Icon,
  Button,
  Badge,
  Stage,
  Progress,
  SectionTitle,
  Source,
  timeAgo,
  Empty,
} from "../ui.jsx";

function Readiness({ value, count, total }) {
  const radius = 51;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="readiness panel">
      <div className="panel-heading">
        <h2>面试准备度</h2>
        <Icon name="target" size={17} />
      </div>
      <div className="readiness-main">
        <svg
          viewBox="0 0 128 128"
          className="readiness-ring"
          aria-label={"面试准备度 " + value + "%"}
        >
          <circle className="ring-track" cx="64" cy="64" r={radius} />
          <circle
            className="ring-value"
            cx="64"
            cy="64"
            r={radius}
            style={{
              strokeDasharray: circumference,
              strokeDashoffset: circumference * (1 - value / 100),
            }}
          />
        </svg>
        <div className="readiness-number">
          <strong>
            {value}
            <span>%</span>
          </strong>
          <small>
            {value >= 75
              ? "继续打磨细节"
              : value >= 50
                ? "逐步建立信心"
                : "开始积累理解"}
          </small>
        </div>
      </div>
      <p>根据回答质量、知识覆盖与记忆保持综合估计</p>
      <div className="readiness-footer">
        <span>已作答知识点</span>
        <strong>
          {count}
          <em> / {total}</em>
        </strong>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { state, stats, showAssessment } = useWorkspace();
  const [allDomains, setAllDomains] = useState(false);
  const latestView = state.views[0];
  const resumePoint =
    stats.index.points.get(latestView?.pointId) || state.points[0];
  const resume = resumePoint && stats.index.context(resumePoint.id);
  const today = new Date().toLocaleDateString("zh-CN", {
    timeZone: studyTimeZone,
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  const scored = stats.attempts.filter((item) => Number.isFinite(item.score));
  const recentViews = state.views.slice(0, 3);
  const reviewItems = stats.due.slice(0, state.preferences.reviewSize);
  const diagnostics = stats.diagnostics;
  const nextQuestion =
    reviewItems[0]?.question || diagnostics[0]?.question || state.questions[0];

  return (
    <div className="page overview-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">答题与复习</div>
          <h1>练习总览</h1>
          <p>从一次主动回忆开始，让知识成为自己的答案。</p>
        </div>
        <span className="date-label">
          <Icon name="clock" size={15} />
          {today}
        </span>
      </div>
      {state.examples && (
        <div className="sample-strip">
          <Icon name="info" size={15} />
          <span>
            当前总览包含示例学习记录。开始练习，建立你的个人学习轨迹。
          </span>
          <button onClick={() => navigate("settings")}>管理示例</button>
        </div>
      )}
      <div className="dashboard-columns">
        <div className="dashboard-main">
          {resumePoint && (
            <section className="continue-card">
              <div className="continue-top">
                <span className="eyebrow">
                  <span className="live-dot" />
                  继续上次的学习
                </span>
                <Stage value={stats.points.get(resumePoint.id).stage} />
              </div>
              <div className="breadcrumb-small">
                {resume.domain?.name}
                <Icon name="chevron" size={12} />
                {resume.topic?.name}
              </div>
              <h2>{resumePoint.title}</h2>
              <p>{resumePoint.summary}</p>
              <div className="continue-bottom">
                <Button
                  variant="primary"
                  icon="play"
                  onClick={() => navigate("library/" + resumePoint.id)}
                >
                  继续学习
                </Button>
                <span>
                  <Icon name="book" size={14} />
                  知识讲解与主动回忆
                </span>
              </div>
              <div className="learning-path" aria-label="学习流程">
                {["理解概念", "主动回忆", "追问检验", "间隔复习"].map(
                  (text, i) => (
                    <div key={text} className={i === 0 ? "active" : ""}>
                      <span>
                        {i === 0 ? <Icon name="book" size={13} /> : <i />}
                      </span>
                      {text}
                    </div>
                  ),
                )}
              </div>
            </section>
          )}
          <section className="today-section">
            <SectionTitle
              title="今天的练习建议"
              detail="优先解决值得投入的下一步"
            />
            <div className="task-grid">
              <button className="task-card" onClick={() => navigate("review")}>
                <span className="task-icon amber">
                  <Icon name="review" size={20} />
                </span>
                <strong>
                  {stats.due.length}
                  <small>项待复习</small>
                </strong>
                <p>唤醒快要遗忘的知识</p>
                <span className="task-link">
                  开始复习
                  <Icon name="chevron" size={13} />
                </span>
              </button>
              <button
                className="task-card"
                onClick={() =>
                  nextQuestion
                    ? navigate("practice/" + nextQuestion.id)
                    : navigate("library")
                }
              >
                <span className="task-icon indigo">
                  <Icon name="practice" size={20} />
                </span>
                <strong>主动回忆</strong>
                <p>
                  {diagnostics.length
                    ? diagnostics.length + " 个知识点等待首次检验"
                    : "用自己的语言讲清楚"}
                </p>
                <span className="task-link">
                  练习一题
                  <Icon name="chevron" size={13} />
                </span>
              </button>
              <button
                className="task-card"
                onClick={() => navigate("interview")}
              >
                <span className="task-icon green">
                  <Icon name="interview" size={20} />
                </span>
                <strong>模拟面试</strong>
                <p>在连续追问中验证理解</p>
                <span className="task-link">
                  进入面试
                  <Icon name="chevron" size={13} />
                </span>
              </button>
            </div>
          </section>
          <section className="domains-section">
            <SectionTitle
              title="知识领域"
              detail="从掌握程度找到学习的重点"
              action={
                <button
                  className="text-button"
                  onClick={() => setAllDomains(!allDomains)}
                >
                  {allDomains ? "收起领域" : "全部领域"}
                  <Icon name="chevron" size={14} />
                </button>
              }
            />
            <div className="domain-grid">
              {stats.domains
                .slice(0, allDomains ? undefined : 6)
                .map(({ domain, total, percent, assessed }) => (
                  <button
                    key={domain.id}
                    className="domain-card"
                    onClick={() => navigate("library?domain=" + domain.id)}
                  >
                    <div className="domain-card-top">
                      <span className={"domain-icon " + domain.tone}>
                        <Icon name={domain.icon} size={19} />
                      </span>
                      <span className="muted">
                        {assessed}/{total} 已作答
                      </span>
                    </div>
                    <h3>{domain.name}</h3>
                    <div className="domain-progress">
                      <Progress value={percent} tone={domain.tone} />
                      <strong>
                        {percent}
                        <span>%</span>
                      </strong>
                    </div>
                  </button>
                ))}
            </div>
          </section>
          <section>
            <SectionTitle
              title="最近学习"
              action={
                <button
                  className="text-button"
                  onClick={() => navigate("library")}
                >
                  打开知识库
                  <Icon name="chevron" size={14} />
                </button>
              }
            />
            <div className="recent-list panel">
              {recentViews.length ? (
                recentViews.map((view) => {
                  const context = stats.index.context(view.pointId);
                  if (!context.point) return null;
                  return (
                    <button
                      className="recent-row"
                      key={view.pointId}
                      onClick={() => navigate("library/" + view.pointId)}
                    >
                      <span className={"list-icon " + context.domain?.tone}>
                        <Icon name={context.domain?.icon} size={18} />
                      </span>
                      <div>
                        <strong>{context.point.title}</strong>
                        <small>
                          {context.domain?.name} · {context.topic?.name}
                        </small>
                      </div>
                      <Stage value={stats.points.get(view.pointId).stage} />
                      <span className="time">{timeAgo(view.at)}</span>
                      <Icon name="chevron" size={14} />
                    </button>
                  );
                })
              ) : (
                <Empty
                  title="从感兴趣的知识点开始"
                  action={
                    <Button onClick={() => navigate("library")}>
                      浏览知识库
                    </Button>
                  }
                />
              )}
            </div>
          </section>
        </div>
        <aside className="dashboard-rail">
          <Readiness
            value={stats.readiness}
            count={
              [...stats.points.values()].filter((item) => item.latest).length
            }
            total={state.points.length}
          />
          <section className="panel rail-section">
            <div className="panel-heading">
              <h2>值得再想一想</h2>
              <Icon name="activity" size={17} />
            </div>
            {stats.weak.length ? (
              stats.weak.slice(0, 3).map(({ point, latest }) => (
                <button
                  key={point.id}
                  className="weak-row"
                  onClick={() => navigate("practice/" + latest.questionId)}
                >
                  <span className="weak-marker" />
                  <div>
                    <strong>{point.title}</strong>
                    <p>
                      {latest.result.missing?.[0] ||
                        "再解释一次关键机制和边界条件。"}
                    </p>
                  </div>
                  <Icon name="chevron" size={13} />
                </button>
              ))
            ) : (
              <div className="rail-empty">
                <Icon name="check" />
                <p>暂无薄弱点记录</p>
              </div>
            )}
            <button
              className="rail-footer text-button"
              onClick={() => navigate("mistakes")}
            >
              查看错题与薄弱点
              <Icon name="chevron" size={14} />
            </button>
          </section>
          <section className="panel rail-section">
            <div className="panel-heading">
              <h2>最近评估</h2>
              <Icon name="chart" size={17} />
            </div>
            {scored.length ? (
              scored.slice(0, 2).map((attempt) => (
                <button
                  key={attempt.id}
                  className="assessment-row"
                  onClick={() => showAssessment(attempt)}
                >
                  <div
                    className={
                      "score-box " + (attempt.score >= 80 ? "green" : "amber")
                    }
                  >
                    {attempt.score}
                  </div>
                  <div>
                    <strong>
                      {stats.index.points.get(attempt.pointId)?.title}
                    </strong>
                    <p>
                      <Source source={attempt.source} />
                      <span> · {timeAgo(attempt.at)}</span>
                    </p>
                  </div>
                </button>
              ))
            ) : (
              <p className="rail-empty">完成练习后，评估结果会显示在这里。</p>
            )}
            <button
              className="rail-footer text-button"
              onClick={() => navigate("analytics")}
            >
              查看学习分析
              <Icon name="chevron" size={14} />
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
