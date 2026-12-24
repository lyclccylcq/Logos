import { useState } from "react";
import { navigate, useWorkspace } from "../context.jsx";
import { Button, Field, ErrorNotice, Icon, Modal } from "../ui.jsx";
import {
  candidates,
  dailyGoal,
  shiftDay,
  forecast,
} from "../../shared/study.mjs";
import { calendarDate } from "./calendarDate.js";

export function learn(id) {
  navigate("library/" + id + "?study=1");
}

function Planner({ data, status, save, close, busy }) {
  const { subjects, lessons, plan, today } = data;
  const hasTutorials = lessons.some(
    (lesson) => lesson.foundation && !lesson.completedOn,
  );
  const [tutorialsOnly, setTutorialsOnly] = useState(
    () =>
      hasTutorials &&
      (status?.unread.length ? Boolean(plan.tutorialsOnly) : true),
  );
  const subjectsFor = (only) =>
    subjects
      .map((s) => ({ ...s, count: candidates(lessons, [s.id], only).length }))
      .filter((s) => s.count);
  const available = subjectsFor(tutorialsOnly);
  const all = available.map((s) => s.id);
  const [ids, setIds] = useState(() =>
    status?.unread.length
      ? plan.subjectIds.filter((id) => all.includes(id))
      : all,
  );
  const pool = candidates(lessons, ids, tutorialsOnly);
  const [count, setCount] = useState(() =>
    Math.min(status?.unread.length || 30, pool.length),
  );
  const [days, setDays] = useState(() =>
    status?.unread.length ? Math.max(1, plan.days - status.elapsed + 1) : 14,
  );
  function choose(next, only = tutorialsOnly) {
    setIds(next);
    const max = candidates(lessons, next, only).length;
    if (!count || count > max || count === pool.length) setCount(max || "");
  }
  const n = Number(count),
    duration = Number(days);
  const valid =
    Number.isInteger(n) &&
    n >= 1 &&
    n <= pool.length &&
    Number.isInteger(duration) &&
    duration >= 1 &&
    duration <= 365;
  if (!all.length)
    return (
      <section className="panel study-block">
        <h2>当前可读章节已全部完成</h2>
        <p>有新资料入库后可以创建新的阅读计划。</p>
        <Button onClick={() => navigate("library")}>回顾资料</Button>
      </section>
    );
  return (
    <form
      className="panel study-block study-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy)
          save({ subjectIds: ids, count: n, days: duration, tutorialsOnly });
      }}
    >
      <div className="study-row">
        <h2>{status?.unread.length ? "调整剩余计划" : "制定阅读计划"}</h2>
        <button
          type="button"
          className="text-button"
          onClick={() => choose(ids.length === all.length ? [] : all)}
        >
          {ids.length === all.length ? "清空选择" : "选择全部"}
        </button>
      </div>
      {hasTutorials && (
        <label className="study-tutorials-only">
          <input
            type="checkbox"
            checked={tutorialsOnly}
            onChange={(event) => {
              const only = event.target.checked;
              const choices = subjectsFor(only).map((s) => s.id);
              setTutorialsOnly(only);
              choose(
                ids.length === all.length
                  ? choices
                  : ids.filter((id) => choices.includes(id)),
                only,
              );
            }}
          />
          只学基础教程
        </label>
      )}
      <p>
        {tutorialsOnly
          ? "按知识点顺序选择未读基础课。取消勾选后也可安排手册和技术文章。"
          : "每个领域先学基础教程，再读手册和文章。面试题单独放在题库中。"}
      </p>
      <div className="study-subjects" role="group" aria-label="计划分类">
        {available.map((s) => (
          <label key={s.id}>
            <input
              type="checkbox"
              checked={ids.includes(s.id)}
              onChange={(e) =>
                choose(
                  e.target.checked
                    ? [...ids, s.id]
                    : ids.filter((id) => id !== s.id),
                )
              }
            />
            <span>{s.title}</span>
            <small>{s.count} 节</small>
          </label>
        ))}
      </div>
      <div className="study-fields">
        <Field
          label="计划阅读（节）"
          hint={"所选分类共 " + pool.length + " 节未读"}
        >
          <input
            required
            name="count"
            type="number"
            value={count}
            min={1}
            max={pool.length}
            onChange={(e) => setCount(e.target.value)}
          />
        </Field>
        <Field label="完成期限（天）" hint="从今天算起，最多 365 天">
          <input
            required
            name="days"
            type="number"
            min={1}
            max={365}
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </Field>
      </div>
      {valid ? (
        <div className="plan-preview" aria-live="polite">
          <strong>
            {duration} 天读完 {n} 节 · 今天读 {dailyGoal(n, 0, duration, 1)} 节
          </strong>
          <p>
            {calendarDate(today)} 至{" "}
            {calendarDate(shiftDay(today, duration - 1))}，
            {n < duration
              ? "有些日子会安排休息"
              : n % duration
                ? "每天约 " +
                  Math.floor(n / duration) +
                  "–" +
                  Math.ceil(n / duration) +
                  " 节"
                : "每天 " + n / duration + " 节"}
            。每天按实际进度重新分配剩余任务。
          </p>
          <details>
            <summary>查看篇目分配</summary>
            {available.map((s) => {
              const size = pool
                .slice(0, n)
                .filter((l) => l.subjectId === s.id).length;
              return (
                size > 0 && (
                  <p key={s.id}>
                    {s.title} · {size} 节
                  </p>
                )
              );
            })}
            <p>第一节 · {pool[0].title}</p>
            <p>最后一节 · {pool[n - 1].title}</p>
          </details>
        </div>
      ) : (
        <p role="status">请选择分类，并填写有效的节数和天数。</p>
      )}
      {status?.unread.length > 0 && (
        <p>保存后从今天起重新安排未读章节。已读记录、笔记和日志都会保留。</p>
      )}
      <div className="study-actions">
        <Button
          variant="primary"
          type="submit"
          disabled={!valid || busy}
          busy={busy}
        >
          {status?.unread.length ? "保存新安排" : "创建计划"}
        </Button>
        <Button type="button" onClick={close} disabled={busy}>
          取消
        </Button>
      </div>
    </form>
  );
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
              {names.get(item.subjectId)} ·{" "}
              {item.chapter || (item.foundation ? "基础课" : "原文章节")}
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
              <a key={item.id} href={"#/library/" + item.id}>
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
export default function StudyPlan({ data, status, onChange }) {
  const { action, notify } = useWorkspace();
  const [editing, edit] = useState(false),
    [confirming, confirm] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const finished = status && !status.unread.length;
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
          <p>按北京时间每天零点更新，进度仅自己可见。</p>
        </div>
        <Button icon="home" onClick={() => navigate("home")}>
          学习首页
        </Button>
      </div>
      <ErrorNotice message={error} retry={() => window.location.reload()} />
      {editing || !status ? (
        <Planner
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
                {data.plan.tutorialsOnly && "基础教程 · "}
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
              {data.subjects
                .filter((s) => data.plan.subjectIds.includes(s.id))
                .map((s) => s.title)
                .join(" · ")}
            </p>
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
                其中 {status.missing} 节暂时无法阅读，已从当前统计和安排中跳过。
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
