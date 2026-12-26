import { studyTimeZone } from "../../shared/study.mjs";
import { useState } from "react";
import { useWorkspace, navigate } from "../context.jsx";
import { Button, Icon, Badge, Stage, Empty, timeAgo } from "../ui.jsx";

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
                            timeZone: studyTimeZone,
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
