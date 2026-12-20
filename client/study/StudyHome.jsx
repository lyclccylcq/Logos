import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { navigate, useWorkspace } from "../context.jsx";
import { Button, ErrorNotice, Icon, Modal } from "../ui.jsx";
import { planStatus, studyDay, studyCalendar } from "../../shared/study.mjs";
import StudyPlan, { learn, LessonList } from "./StudyPlan.jsx";
import Folio from "../Folio.jsx";
import StudyLog from "./StudyLog.jsx";
import { calendarDate } from "./calendarDate.js";

function Today({ data, status, remaining }) {
  const next = status?.unread[0] || remaining[0];
  const subject = data.subjects.find((s) => s.id === next?.subjectId);
  const finished = status && !status.unread.length;
  const rest = status && !finished && !status.queue.length;
  const todayRead = data.lessons.filter(
    (l) => l.completedOn === data.today,
  ).length;
  const label = finished
    ? "本期已读完"
    : rest
      ? status.todayDone
        ? "今日已完成"
        : "今日休息"
      : "今日学习";
  const day = calendarDate(data.today, true).replace("星期", "  星期");
  const progress = status ? status.todayDone : todayRead;
  const quota = finished
    ? status.done + " 节已完成"
    : status && status.goal
      ? "今日已读 " + progress + " / " + status.goal + " 节"
      : progress
        ? "今天已读 " + progress + " 节"
        : "";
  return (
    <section className="study-today">
      <div className="study-lead">
        <div className="today-label">
          <Icon name={finished || rest ? "check" : "bookmark"} size={17} />
          {label}
          <span>{day}</span>
        </div>
        <h1>{next?.title || "已读完当前所有课程"}</h1>
        {next?.summary && <p>{next.summary}</p>}
        {next && (
          <div className="today-meta">
            <a href={"#/library?subject=" + encodeURIComponent(next.subjectId)}>
              {subject?.title}
            </a>
            <span>{next.foundation ? "基础课" : "原文章节"}</span>
            {!!next.minutes && (
              <span>
                <Icon name="clock" size={14} />约 {next.minutes} 分钟
              </span>
            )}
          </div>
        )}
        <div className="study-actions">
          <Button
            variant="primary"
            onClick={() => (next ? learn(next.id) : navigate("library"))}
          >
            {!next
              ? "回顾资料"
              : finished
                ? "自由阅读"
                : rest
                  ? "提前学习"
                  : progress || remaining.length < data.lessons.length
                    ? "继续阅读"
                    : "开始阅读"}
            <Icon name="arrow" size={18} />
          </Button>
          <button className="study-link" onClick={() => navigate("plan")}>
            <Icon name="calendar" size={17} />
            {!status
              ? "制定学习计划"
              : finished
                ? "制定新计划"
                : status.overdue
                  ? "调整已过期计划"
                  : "计划第 " + status.elapsed + " / " + data.plan.days + " 天"}
          </button>
        </div>
        {quota && (
          <small className="today-quota">
            {quota}
            {status?.overdue ? "，剩余章节已排入今天" : ""}
          </small>
        )}
      </div>
      <Folio />
    </section>
  );
}

function Week({ data }) {
  const { days, streak } = studyCalendar(data.activity, data.today);
  const [log, openLog] = useState(null);
  return (
    <>
      <div className="study-row">
        <h2>近七天</h2>
        <button className="study-link" onClick={() => openLog({})}>
          学习日志 <Icon name="chevron" size={14} />
        </button>
      </div>
      <div className="study-week-strip">
        {days.slice(-7).map(({ day, count }) => (
          <button
            key={day}
            aria-label={calendarDate(day, true) + "，" + count + " 次学习"}
            aria-current={day === data.today ? "date" : undefined}
            onClick={() => openLog({ day })}
          >
            <small>{"日一二三四五六"[new Date(day).getUTCDay()]}</small>
            <span>{Number(day.slice(-2))}</span>
            <i className={count ? "has-activity" : ""} />
          </button>
        ))}
      </div>
      {streak > 0 && <p className="study-streak">已连续学习 {streak} 天</p>}
      {log && (
        <Modal wide title="学习日志" onClose={() => openLog(null)}>
          <StudyLog
            data={data}
            initialDay={log.day}
            onNavigate={() => openLog(null)}
          />
        </Modal>
      )}
    </>
  );
}

function Summary({ data, done, status }) {
  const { stats, state } = useWorkspace();
  const answers = state.attempts.filter((a) => a.source !== "example").length;
  const total = data.lessons.length;
  return (
    <aside className="study-summary">
      <Week key={data.today} data={data} />
      <section className="study-progress">
        <div className="study-row">
          <h2>学习概况</h2>
          <button className="study-link" onClick={() => navigate("analytics")}>
            学习分析
            <Icon name="chevron" size={14} />
          </button>
        </div>
        <div className="study-row">
          <span>课程阅读</span>
          <span>
            <b>{done}</b> / {total} 节
          </span>
        </div>
        <progress aria-label="课程已读" value={done} max={total || 1} />
        {status && (
          <>
            <div className="study-row">
              <span>本期计划</span>
              <span>
                <b>{status.done}</b> / {status.total} 节
              </span>
            </div>
            <progress
              className="study-plan-progress"
              aria-label="计划已读"
              value={status.done}
              max={status.total || 1}
            />
          </>
        )}
        <div className="study-kpis">
          <button onClick={() => navigate("overview")}>
            <b>{answers}</b>累计答题
            <Icon name="chevron" size={12} />
          </button>
          <button onClick={() => navigate("review")}>
            <b>{stats.due.length}</b>待复习
            <Icon name="chevron" size={12} />
          </button>
          <button onClick={() => navigate("mistakes")}>
            <b>{stats.weak?.length ?? 0}</b>薄弱点
            <Icon name="chevron" size={12} />
          </button>
        </div>
      </section>
    </aside>
  );
}
function Subjects({ data }) {
  const [expanded, setExpanded] = useState(false);
  const items = data.subjects
    .map((s) => {
      const lessons = data.lessons.filter((l) => l.subjectId === s.id);
      return {
        ...s,
        total: lessons.length,
        done: lessons.filter((l) => l.completedOn).length,
      };
    })
    .filter((s) => s.total)
    .sort((a, b) => Number(!!b.done) - Number(!!a.done));
  return (
    <section className="panel study-block study-categories">
      <div className="study-row">
        <h2>分类进度</h2>
        <button className="study-link" onClick={() => navigate("library")}>
          全部资料
          <Icon name="chevron" size={14} />
        </button>
      </div>
      <div className="category-columns">
        {items.slice(0, expanded ? items.length : 6).map((s) => (
          <button
            key={s.id}
            className="study-category"
            onClick={() => navigate("library?subject=" + s.id)}
          >
            <span>{s.title}</span>
            <progress aria-label={s.title} max={s.total} value={s.done} />
            <small>
              {s.done} / {s.total}
            </small>
            <Icon name="chevron" size={14} />
          </button>
        ))}
      </div>
      {items.length > 6 && (
        <button className="text-button" onClick={() => setExpanded(!expanded)}>
          {expanded ? "收起" : "查看全部 " + items.length + " 个分类"}
        </button>
      )}
    </section>
  );
}
export default function StudyHome({ planning }) {
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  const [reload, retry] = useState(0);
  const sequence = useRef(0);
  useEffect(() => {
    let previousDay = studyDay();
    async function refresh() {
      const request = ++sequence.current;
      try {
        const value = await api("study");
        if (request !== sequence.current) return;
        setData(value);
        setError("");
      } catch (e) {
        if (request === sequence.current)
          setError(
            [404, 405].includes(e.status)
              ? "服务器正在更新学习首页，你可以先在资料库继续学习。"
              : e.message,
          );
      }
    }
    refresh();
    const tick = setInterval(() => {
      if (previousDay !== studyDay()) {
        previousDay = studyDay();
        refresh();
      }
    }, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      sequence.current++;
      clearInterval(tick);
      window.removeEventListener("focus", refresh);
    };
  }, [reload, planning]);
  const status =
    data && planStatus(data.lessons, data.plan, data.today, data.questions);
  const active = status?.total ? status : null;
  const remaining = data?.lessons.filter((l) => !l.completedOn);
  const list = status?.unread.length ? status.unread : remaining;
  const upcoming = list?.slice(1, Math.max(5, status?.queue.length || 0));
  const previous = data?.lessons.reduce(
    (last, l) =>
      l.completedOn && (!last || l.completedOn >= last.completedOn) ? l : last,
    null,
  );
  return (
    <div className={"page study-home" + (planning ? " planning" : "")}>
      {error && (
        <>
          <ErrorNotice message={error} retry={() => retry(reload + 1)} />
          <Button onClick={() => navigate("library")}>打开资料库</Button>
        </>
      )}
      {!data && !error && <p role="status">正在同步学习进度…</p>}
      {data &&
        (planning ? (
          <StudyPlan
            key={data.version}
            data={data}
            status={status}
            onChange={(state) => {
              sequence.current++;
              setData({
                ...data,
                plan: state.studyPlan || null,
                version: state.planVersion,
              });
              retry((n) => n + 1);
            }}
          />
        ) : (
          <>
            {status?.total === 0 && (
              <a className="study-link-bank" href="#/plan">
                {status.moved
                  ? "原计划里的面试问答已移至题库。"
                  : "本期暂无可读课程。"}
                重新安排课程 ↗
              </a>
            )}
            <Today data={data} status={active} remaining={remaining} />
            <div className="study-columns">
              <div>
                {!!upcoming.length && (
                  <LessonList
                    title="接下来读"
                    items={upcoming}
                    subjects={data.subjects}
                    destination={status?.unread.length ? "plan" : "library"}
                  />
                )}
                {previous && (
                  <button
                    className="last-lesson"
                    onClick={() => navigate("library/" + previous.id)}
                  >
                    <Icon name="history" size={16} />
                    <span>最近读完</span>
                    <strong>{previous.title}</strong>
                    <Icon name="chevron" size={14} />
                  </button>
                )}
                {!upcoming.length && (
                  <a className="study-link" href="#/bank">
                    打开面试题库 <Icon name="arrow" />
                  </a>
                )}
              </div>
              <Summary
                data={data}
                done={data.lessons.length - remaining.length}
                status={active}
              />
            </div>
            <Subjects data={data} />
          </>
        ))}
    </div>
  );
}
