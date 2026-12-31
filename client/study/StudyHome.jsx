import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { navigate, useWorkspace } from "../context.jsx";
import { Button, ErrorNotice, Icon } from "../ui.jsx";
import { planStatus, studyDay } from "../../shared/study.mjs";
import StudyPlan, { learn, LessonList, CurrentGoal } from "./StudyPlan.jsx";
import { findPath, orientationId } from "../../shared/learning-paths.mjs";
import { PathChooser } from "./PathPlanner.jsx";
import Landscape from "./Landscape.jsx";
import StudyLog from "./StudyLog.jsx";
import { calendarDate } from "./calendarDate.js";

function Today({ data, status, remaining }) {
  const next = status?.unread[0] || remaining[0];
  const subject = data.subjects.find((s) => s.id === next?.subjectId);
  const finished = status && !status.unread.length;
  const rest = status && !finished && !status.queue.length;
  const todayRead = data.lessons.filter(
    (l) => !l.pending && l.completedOn === data.today,
  ).length;
  const label = finished
    ? "本期已读完"
    : rest
      ? status.todayDone
        ? "今日已完成"
        : "今日休息"
      : "今日学习";
  const progress = status ? status.todayDone : todayRead;
  return (
    <section className="panel study-today">
      <Landscape />
      <div className="study-row">
        <span className="today-label">
          <Icon name={rest || finished ? "check" : "calendar"} size={17} />
          {label}
        </span>
        {status && (
          <button className="study-link" onClick={() => navigate("plan")}>
            {finished
              ? "下一期计划"
              : status.overdue
                ? "调整期限"
                : "计划第 " + status.elapsed + " / " + data.plan.days + " 天"}
            <Icon name="chevron" size={14} />
          </button>
        )}
      </div>
      <div className="study-quota">
        {rest && !status.goal ? (
          <>
            <strong>{status.unread.length}</strong> 节待学，今天可自由安排
          </>
        ) : status && !finished ? (
          <>
            <strong>{Math.min(progress, status.goal)}</strong> / {status.goal}{" "}
            节
            {progress > status.goal && (
              <small>额外读完 {progress - status.goal} 节</small>
            )}
            {status.overdue && <small>已过期，剩余章节排入今天</small>}
          </>
        ) : (
          <>
            <strong>{finished ? status.done : todayRead}</strong>{" "}
            {finished ? "节已完成" : "节已读"}
          </>
        )}
      </div>
      <div className="study-next">
        {next ? (
          <>
            <small>
              {finished || rest
                ? "继续拓展"
                : progress
                  ? "下一节"
                  : "从这里开始"}{" "}
              ·{" "}
              {next.id === orientationId
                ? "新手入门 · 学习方法"
                : subject?.title +
                  " · " +
                  (next.foundation ? "基础课" : "原文章节")}
            </small>
            <h2>{next.title}</h2>
          </>
        ) : (
          <h2>已读完当前所有可读章节</h2>
        )}
      </div>
      <div className="study-actions">
        {next ? (
          <Button variant="primary" icon="play" onClick={() => learn(next.id)}>
            {finished
              ? "自由阅读"
              : rest
                ? "提前学习"
                : progress
                  ? "继续今日学习"
                  : "开始今日学习"}
          </Button>
        ) : (
          <Button
            variant="primary"
            icon="book"
            onClick={() => navigate("library")}
          >
            回顾资料
          </Button>
        )}
        <Button onClick={() => navigate("plan")}>
          {!status ? "制定学习计划" : finished ? "制定新计划" : "查看学习计划"}
        </Button>
      </div>
    </section>
  );
}

function Summary({ data, done, status }) {
  const { stats, state } = useWorkspace();
  const answers =
    stats.answers ??
    state.attempts.filter((a) => a.source !== "example").length;
  const total = data.lessons.filter((l) => !l.pending).length;
  return (
    <section className="panel study-summary">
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
      {total < data.lessons.length && (
        <small>
          另有 {data.lessons.length - total} 节待补原文，未计入课程进度。
        </small>
      )}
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
          <b>{stats.dueCount ?? stats.due.length}</b>待复习
          <Icon name="chevron" size={12} />
        </button>
        <button onClick={() => navigate("mistakes")}>
          <b>{stats.weakCount ?? stats.weak?.length ?? 0}</b>薄弱点
          <Icon name="chevron" size={12} />
        </button>
      </div>
    </section>
  );
}
function Subjects({ data }) {
  const [expanded, setExpanded] = useState(false);
  const items = data.subjects
    .map((s) => {
      const lessons = data.lessons.filter(
        (l) => l.subjectId === s.id && !l.pending,
      );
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
      {items.slice(0, expanded ? items.length : 6).map((s) => (
        <button
          key={s.id}
          className="study-category"
          onClick={() =>
            navigate(
              data.javaUpPrimary
                ? "library?view=javaup&area=" + s.id.slice(7)
                : "library?subject=" + s.id,
            )
          }
        >
          <span>{s.title}</span>
          <progress aria-label={s.title} max={s.total} value={s.done} />
          <small>
            {s.done} / {s.total}
          </small>
          <Icon name="chevron" size={14} />
        </button>
      ))}
      {items.length > 6 && (
        <button className="text-button" onClick={() => setExpanded(!expanded)}>
          {expanded ? "收起" : "查看全部 " + items.length + " 个分类"}
        </button>
      )}
    </section>
  );
}
export default function StudyHome({ planning, initialPath, initialSubject }) {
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
  const remaining = data?.lessons.filter((l) => !l.completedOn && !l.pending);
  if (!status?.unread.length) {
    const intro = remaining?.findIndex((l) => l.id === orientationId);
    if (intro > 0) remaining.unshift(...remaining.splice(intro, 1));
  }
  const route = findPath(data?.plan?.program, data?.lessons);
  const list = status?.queue.length
    ? status.queue
    : status?.unread.length
      ? status.unread.slice(0, 4)
      : remaining?.slice(0, 4);
  return (
    <div className="page study-home">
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
            key={[data.version, initialPath, initialSubject].join("/")}
            initialPath={initialPath}
            initialSubject={initialSubject}
            data={data}
            status={status}
            onChange={(state) => {
              if (initialPath || initialSubject) navigate("plan");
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
            <div className="study-row study-heading">
              <h1>学习首页</h1>
              <span>{calendarDate(data.today, true)}</span>
            </div>
            {status?.total === 0 && (
              <a className="study-link-bank" href="#/plan">
                {data.javaUpPrimary && status.missing
                  ? "原计划的旧资料已移出主线，历史记录仍可查看。"
                  : status.moved
                    ? "原计划里的面试问答已移至题库。"
                    : "本期暂无可读课程。"}
                重新安排课程 ↗
              </a>
            )}
            <div className="study-columns">
              <Today data={data} status={active} remaining={remaining} />
              <Summary
                data={data}
                done={
                  data.lessons.filter((l) => !l.pending && l.completedOn).length
                }
                status={active}
              />
            </div>
            {data.planningVersion === 2 &&
              !status?.unread.length &&
              remaining.length > 0 && (
                <section className="panel study-block direction-picker">
                  <div className="study-row">
                    <h2>按目标选方向</h2>
                    <button
                      className="study-link"
                      onClick={() =>
                        navigate(
                          data.javaUpPrimary
                            ? "library"
                            : "library/" + orientationId,
                        )
                      }
                    >
                      {data.javaUpPrimary ? "查看 JavaUp 目录" : "先看学习方法"}{" "}
                      ↗
                    </button>
                  </div>
                  <PathChooser
                    lessons={data.lessons}
                    choose={(id) => navigate("plan?path=" + id)}
                  />
                </section>
              )}
            {route && status?.unread.length > 0 && (
              <CurrentGoal route={route} next={status.unread[0]} />
            )}
            <StudyLog data={data} key={data.today} />
            <div className={list.length ? "study-columns" : ""}>
              <LessonList
                title={
                  status?.queue.length
                    ? "今日待学"
                    : status?.unread.length
                      ? "接下来学"
                      : "推荐阅读"
                }
                items={list}
                subjects={data.subjects}
              />
              <Subjects data={data} />
            </div>
          </>
        ))}
    </div>
  );
}
