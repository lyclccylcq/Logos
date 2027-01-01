import { useState } from "react";
import { navigate, useWorkspace } from "../context.jsx";
import { Button, ErrorNotice, Icon, Modal } from "../ui.jsx";
import { forecast } from "../../shared/study.mjs";
import { findPath, orientationId } from "../../shared/learning-paths.mjs";
import PathPlanner from "./PathPlanner.jsx";
import { calendarDate } from "./calendarDate.js";

export function learn(id) {
  navigate("library/" + id + "?study=1");
}

export function LessonList({ title, items, subjects }) {
  const [limit, show] = useState(6);
  if (!items.length) return null;
  const names = new Map(subjects.map((s) => [s.id, s.title]));
  return (
    <section className="panel study-block study-list">
      <div className="study-row">
        <h2>{title}</h2>
        <span>{items.length} 节</span>
      </div>
      {items.slice(0, limit).map((item, i) => (
        <button
          className="study-lesson"
          key={item.id}
          onClick={() => learn(item.id)}
        >
          <span className="study-index">{String(i + 1).padStart(2, "0")}</span>
          <span>
            <small>
              {item.id === orientationId
                ? "新手入门 · 学习方法"
                : names.get(item.subjectId) +
                  " · " +
                  (item.chapter || (item.foundation ? "基础课" : "原文章节"))}
            </small>
            <strong>{item.title}</strong>
          </span>
          <Icon name="chevron" size={15} />
        </button>
      ))}
      {limit < items.length && (
        <button className="text-button" onClick={() => show(limit + 20)}>
          继续展开
        </button>
      )}
    </section>
  );
}

function Schedule({ plan, status }) {
  const [limit, show] = useState(7);
  const upcoming = forecast(plan, status);
  if (!upcoming.length) return null;
  return (
    <section className="panel study-block study-schedule">
      <h2>每日安排</h2>
      <p>按今天的任务完成后预计的进度排列，次日根据实际完成情况更新。</p>
      {upcoming.slice(0, limit).map(({ date, items }) =>
        items.length ? (
          <details key={date}>
            <summary>
              <strong>{calendarDate(date, true)}</strong>
              <span>{items.length} 节</span>
            </summary>
            {items.map((item) => (
              <a key={item.id} href={"#/library/" + item.id + "?study=1"}>
                <Icon name="book" size={15} />
                {item.title}
              </a>
            ))}
          </details>
        ) : (
          <div key={date}>{calendarDate(date, true)} · 休息</div>
        ),
      )}
      {limit < upcoming.length && (
        <button className="text-button" onClick={() => show(limit + 14)}>
          查看更多日期
        </button>
      )}
    </section>
  );
}
export function CurrentGoal({ route, next }) {
  const index = route?.stages.findIndex((stage) =>
    stage.ids.includes(next?.id),
  );
  if (!route || index < 0) return null;
  const stage = route.stages[index];
  return (
    <section className="panel study-block route-now">
      <div className="study-row">
        <h2>
          {route.title} · {stage.title}
        </h2>
        <span>
          阶段 {index + 1} / {route.stages.length}
        </span>
      </div>
      <p>{stage.goal}</p>
      {next?.id === stage.ids.at(-1) && (
        <p>这是本阶段最后一节。读完概念和问答，还可以用两步小测核对理由。</p>
      )}
      <details>
        <summary>查看整条路线</summary>
        <ol>
          {route.stages.map((s, i) => (
            <li key={s.title}>
              <strong>
                {i === index ? "当前 · " : ""}
                {s.title}
              </strong>
              　{s.goal}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
export default function StudyPlan({
  data,
  status,
  onChange,
  initialPath,
  initialSubject,
}) {
  const { action, notify } = useWorkspace();
  const [editing, edit] = useState(Boolean(initialPath || initialSubject)),
    [confirming, confirm] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const finished = status && !status.unread.length;
  const route = findPath(data.plan?.program, data.lessons);
  const planned = new Set(data.plan?.ids);
  const assigned = data.lessons.filter((l) => planned.has(l.id));
  async function save(value) {
    setBusy(true);
    setError("");
    try {
      const state = await action({
        type: "study-plan",
        version: data.version,
        value,
      });
      onChange(state);
      edit(false);
      confirm(false);
      notify(value ? "学习计划已保存" : "已结束计划，阅读记录已保留");
    } catch (e) {
      setError(e.message);
      confirm(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>学习计划</h1>
          <p>按北京时间每天零点更新，进度保存在当前账号。</p>
        </div>
        <Button icon="home" onClick={() => navigate("home")}>
          学习首页
        </Button>
      </div>
      <ErrorNotice message={error} retry={() => window.location.reload()} />
      {editing || !status ? (
        <PathPlanner
          initialPath={initialPath}
          initialSubject={initialSubject}
          data={data}
          status={status}
          save={save}
          close={() => (status ? edit(false) : navigate("home"))}
          busy={busy}
        />
      ) : (
        <>
          <section className="panel study-block">
            <div className="study-row">
              <h2>
                {!status.total
                  ? "本期暂无可读课程"
                  : finished
                    ? "本期阅读已结束"
                    : status.overdue
                      ? "已超过计划期限"
                      : "第 " +
                        status.elapsed +
                        " 天，共 " +
                        data.plan.days +
                        " 天"}
              </h2>
              <span>
                {!data.javaUpPrimary &&
                  data.plan.tutorialsOnly &&
                  "基础教程 · "}
                {data.plan.start} 至 {status.end}
              </span>
            </div>
            {status.total > 0 && (
              <>
                <div className="plan-count">
                  <b>{status.done}</b> / {status.total} 节已读
                </div>
                <progress
                  aria-label="阅读计划完成进度"
                  max={status.total || 1}
                  value={status.done}
                />
              </>
            )}
            <p>
              {route && <strong>{route.title}　</strong>}
              {data.subjects
                .filter((s) => assigned.some((l) => l.subjectId === s.id))
                .map(
                  (s) =>
                    s.title +
                    " " +
                    assigned.filter((l) => l.subjectId === s.id).length +
                    " 节",
                )
                .join(" · ")}
            </p>
            {data.plan.knownIds?.length > 0 && (
              <p>
                本期选择跳过 {data.plan.knownIds.length}{" "}
                节前置课，可在正文上方随时补读。
              </p>
            )}
            {status.moved > 0 && (
              <p>
                原计划中的 {status.moved} 节面试问答已移至{" "}
                <a className="study-link-bank" href="#/bank">
                  面试题库
                </a>
                ，已读状态和笔记都保留。
              </p>
            )}
            {status.missing > 0 && (
              <p>
                {data.javaUpPrimary ? (
                  <>
                    原计划有 {status.missing} 节已移出主线。可在
                    <a href="#/library?view=supplement">补充阅读</a>和
                    <a href="#/library?view=archive">旧资料归档</a>查阅。
                  </>
                ) : (
                  <>
                    其中 {status.missing}{" "}
                    节暂时无法阅读，已从当前统计和安排中跳过。
                  </>
                )}
              </p>
            )}
            {!finished && (
              <p>
                {status.overdue
                  ? "剩余篇目已排入今天，也可以延长期限。"
                  : status.queue.length
                    ? "今日已完成 " +
                      status.todayDone +
                      " 节，还需读 " +
                      status.queue.length +
                      " 节。"
                    : status.goal
                      ? "今天的任务已完成，可以提前阅读后面的章节。"
                      : "今天没有必读任务，可以休息或提前阅读。"}
              </p>
            )}
            <div className="study-actions">
              {!finished && (
                <Button
                  variant="primary"
                  icon="play"
                  onClick={() => learn(status.unread[0].id)}
                >
                  {status.queue.length ? "开始今日学习" : "提前学习"}
                </Button>
              )}
              <Button
                variant={finished ? "primary" : ""}
                onClick={() => edit(true)}
              >
                {finished ? "制定下一期计划" : "调整计划"}
              </Button>
              <button className="text-button" onClick={() => confirm(true)}>
                结束计划
              </button>
            </div>
          </section>
          {!finished && <CurrentGoal route={route} next={status.unread[0]} />}
          <LessonList
            title="今日待学"
            items={status.queue}
            subjects={data.subjects}
          />
          <Schedule plan={data.plan} status={status} />
        </>
      )}
      {confirming && (
        <Modal title="结束当前计划？" onClose={() => confirm(false)}>
          <div className="modal-body form-stack">
            <p>将停止每日安排，保留你的已读进度、学习日志和笔记。</p>
            <div className="study-actions">
              <Button busy={busy} onClick={() => save(null)}>
                确认结束
              </Button>
              <Button onClick={() => confirm(false)}>取消</Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
