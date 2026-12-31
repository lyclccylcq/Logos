import { useEffect, useState } from "react";
import { navigate } from "../context.jsx";
import { api } from "../api.js";
import { Button, Field } from "../ui.jsx";
import { candidates, dailyGoal, shiftDay } from "../../shared/study.mjs";
import {
  coverage,
  pathOptions,
  planPreview,
} from "../../shared/plan-preview.mjs";
import { findPath } from "../../shared/learning-paths.mjs";
import { calendarDate } from "./calendarDate.js";

const custom = {
  id: "custom",
  title: "自选领域",
  outcome: "自己选择范围、顺序和需要补的课。",
};
const unreadIn = (lessons, subjects, only) =>
  subjects
    .map((s) => ({ ...s, count: candidates(lessons, [s.id], only).length }))
    .filter((s) => s.count);

export function PathChooser({ lessons, program, choose }) {
  const paths = pathOptions(lessons);
  const unread = new Set(
    lessons.filter((l) => !l.completedOn).map((l) => l.id),
  );
  return (
    <div className="path-choices" role="group" aria-label="选择学习方向">
      {[...paths, custom].map((p) => (
        <button
          type="button"
          key={p.id}
          aria-pressed={program ? p.id === program : undefined}
          onClick={() => choose(p.id)}
        >
          <strong>
            {p.title}
            {p.stages &&
              !p.stages.some((s) => s.ids.some((id) => unread.has(id))) &&
              " · 已读完"}
          </strong>
          <span>{p.outcome}</span>
        </button>
      ))}
    </div>
  );
}

function Stages({ stages, count, setCount }) {
  return (
    <ol className="path-stages" aria-label="路线与阶段目标">
      {stages.map((s, i) => {
        const done = !s.unread.length;
        const included = Math.min(
          s.unread.length,
          Math.max(0, count - (s.end - s.unread.length)),
        );
        return (
          <li key={s.title} data-active={included > 0}>
            <div>
              <b>
                {String(i + 1).padStart(2, "0")}　{s.title}
              </b>
              <p>{s.goal}</p>
              <details>
                <summary>
                  {done
                    ? "已读完"
                    : "本期排入 " +
                      included +
                      " / " +
                      s.unread.length +
                      " 节未读"}
                </summary>
                <ul>
                  {s.items.map((l, order) => (
                    <li key={l.id}>
                      {l.completedOn ? "已读 · " : ""}
                      {l.title}
                      {order === s.items.length - 1 && " · 课末有两步小测"}
                    </li>
                  ))}
                </ul>
              </details>
            </div>
            {!done && (
              <button
                type="button"
                className="text-button"
                aria-pressed={count === s.end}
                onClick={() => setCount(s.end)}
              >
                学到这里 · {s.end} 节
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function PlacementCheck({ lesson }) {
  const [exercise, setExercise] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api("library/section/" + lesson.id, undefined, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted)
          setExercise(data.transfer || data.example);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [lesson.id]);
  if (error) return <p role="alert">{error}</p>;
  if (!exercise) return <p role="status">正在读取自测…</p>;
  return (
    <div className="plan-quiz">
      <b>先独立说出结果和理由</b>
      <p>{exercise[0]}</p>
      <details>
        <summary>对照答案</summary>
        <p>{exercise[1]}</p>
        {exercise[2] && <p>{exercise[2]}</p>}
      </details>
    </div>
  );
}

function Prerequisites({ draft, change, names }) {
  const [testing, test] = useState(false);
  const [active, setActive] = useState(null);
  const { external, skipped } = draft;
  if (!external.length) return null;
  const known = skipped.map((l) => l.id);
  const summary = [
    ...new Set(external.map((l) => names.get(l.subjectId))),
  ].join("、");
  return (
    <section className="plan-gaps" aria-label="范围外的前置课">
      <h3>还涉及 {external.length} 节未读前置课</h3>
      <p>
        {summary}。目前补入候选 {external.length - skipped.length} 节，跳过{" "}
        {skipped.length}{" "}
        节。逐节追溯前置，即使中间一节已读，也会提示更早的缺口。跳过只影响本次安排，不改已读记录。
      </p>
      <div className="study-actions">
        <Button
          type="button"
          aria-pressed={!known.length}
          onClick={() => change([])}
        >
          全部补进计划
        </Button>
        <Button
          type="button"
          aria-expanded={testing}
          onClick={() => test(!testing)}
        >
          {testing ? "收起前置自测" : "先做自测"}
        </Button>
        <Button
          type="button"
          aria-pressed={known.length === external.length}
          onClick={() => change(external.map((l) => l.id))}
        >
          我已学过，全部跳过
        </Button>
      </div>
      {testing ? (
        <div className="prereq-list">
          <p>答得出再勾选跳过。随时能在课文上方找回前置课。</p>
          {external.map((l) => (
            <div key={l.id}>
              <div className="prereq-row">
                <button
                  type="button"
                  aria-expanded={active === l.id}
                  onClick={() => setActive(active === l.id ? null : l.id)}
                >
                  {l.title} · {active === l.id ? "收起" : "自测"}
                </button>
                <label>
                  <input
                    type="checkbox"
                    checked={known.includes(l.id)}
                    onChange={(e) =>
                      change(
                        e.target.checked
                          ? [...known, l.id]
                          : known.filter((id) => id !== l.id),
                      )
                    }
                  />
                  已学过
                </label>
              </div>
              {active === l.id && <PlacementCheck key={l.id} lesson={l} />}
            </div>
          ))}
        </div>
      ) : (
        <details>
          <summary>查看前置课名和跳过情况</summary>
          <ol>
            {external.map((l) => (
              <li key={l.id}>
                {l.title}
                {known.includes(l.id) ? " · 已跳过" : ""}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

function Range({
  available,
  hasTutorials,
  ids,
  tutorialsOnly,
  change,
  order,
  setOrder,
}) {
  const all = available.map((s) => s.id);
  return (
    <>
      <div className="study-row">
        <h3>选择未读内容</h3>
        <button
          type="button"
          className="text-button"
          onClick={() => change(all.length === ids.length ? [] : all)}
        >
          {ids.length === all.length ? "清空选择" : "选择全部"}
        </button>
      </div>
      {hasTutorials && (
        <label className="study-tutorials-only">
          <input
            type="checkbox"
            checked={tutorialsOnly}
            onChange={(e) =>
              change(ids, e.target.checked, ids.length === all.length)
            }
          />
          只学基础教程
        </label>
      )}
      <p>
        {tutorialsOnly
          ? "取消勾选也可安排手册和技术文章。"
          : "每个领域先排基础课，再排手册和文章。"}
        题库进度单独记录，待补原文不占新计划名额。
      </p>
      <div className="study-subjects" role="group" aria-label="计划分类">
        {available.map((s) => (
          <label key={s.id}>
            <input
              type="checkbox"
              checked={ids.includes(s.id)}
              onChange={(e) =>
                change(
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
      {ids.length > 1 && (
        <>
          <div className="study-fields">
            <Field label="优先领域">
              <select
                value={ids[0]}
                onChange={(e) =>
                  change([
                    e.target.value,
                    ...ids.filter((id) => id !== e.target.value),
                  ])
                }
              >
                {available
                  .filter((s) => ids.includes(s.id))
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="安排顺序">
              <select value={order} onChange={(e) => setOrder(e.target.value)}>
                <option value="rotate">各领域轮换</option>
                <option value="focus">沿主线连续学</option>
              </select>
            </Field>
          </div>
          <p>
            {order === "rotate"
              ? "每轮从优先领域开始，每个领域至多取一节。缺前置时先补当前所需的课。"
              : "按优先领域和勾选次序连续学，先排当前章节需要的基础课。"}
            同一领域内按目录顺序学习。
          </p>
        </>
      )}
    </>
  );
}

function Preview({ names, draft, n, duration, today, setCount }) {
  const { items, counts, absent, allBy, added, position } = coverage(draft, n);
  const label = (id) => names.get(id);
  const goal = dailyGoal(n, 0, duration, 1);
  const minutes = items.reduce((total, l) => total + (l.minutes || 0), 0);
  const when = (id) =>
    position.has(id) ? "（第 " + position.get(id) + " 节起）" : "";
  return (
    <section className="plan-preview" aria-label="实际安排预览">
      <div className="study-row">
        <strong>
          {duration} 天读 {n} 节 · 今天读 {goal} 节
        </strong>
        <span>
          {calendarDate(today)} 至 {calendarDate(shiftDay(today, duration - 1))}
        </span>
      </div>
      <p>
        {n < duration ? "有些日子会安排休息。" : "按每日进度重新分配剩余任务。"}
        {minutes > 0 && "阅读约 " + minutes + " 分钟，不含安装、练习和排错。"}
      </p>
      <div aria-live="polite">
        <strong>
          本轮覆盖 {draft.ids.length - absent.length} / {draft.ids.length}{" "}
          个目标领域
        </strong>
        <p>
          实际安排　
          {[...counts]
            .map(([id, size]) => label(id) + " " + size + " 节")
            .join(" · ")}
        </p>
        {added.length > 0 && (
          <p>其中 {added.length} 节是范围外的前置课，已计入总数。</p>
        )}
        {absent.length > 0 && (
          <div className="plan-absent">
            <b>本轮未排入</b>
            <p>{absent.map((id) => label(id) + when(id)).join("、")}</p>
            {allBy > n && (
              <button
                className="text-button"
                type="button"
                onClick={() => setCount(allBy)}
              >
                扩至 {allBy} 节，覆盖每个目标领域
              </button>
            )}
          </div>
        )}
      </div>
      <p>第一节 · {items[0].title}</p>
      {n > 1 && <p>最后一节 · {items[n - 1].title}</p>}
      <details>
        <summary>查看 {n} 节的实际顺序</summary>
        <ol>
          {items.map((l, i) => (
            <li key={l.id}>
              {i < goal && <b>今日 · </b>}
              {l.title}
              <small>　{label(l.subjectId)}</small>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
export default function PathPlanner({
  data,
  status,
  save,
  close,
  busy,
  initialPath,
  initialSubject,
}) {
  const { subjects, lessons, today, plan } = data;
  const editing = Boolean(status?.unread.length);
  const names = new Map(subjects.map((s) => [s.id, s.title]));
  const hasTutorials = lessons.some(
    (l) => l.foundation && !l.completedOn && !l.pending,
  );
  const [tutorialsOnly, setTutorialsOnly] = useState(() =>
    initialSubject
      ? candidates(lessons, [initialSubject], true).length > 0
      : hasTutorials && (!editing || Boolean(plan.tutorialsOnly)),
  );
  const available = unreadIn(lessons, subjects, tutorialsOnly);
  const options = pathOptions(lessons);
  const [program, setProgram] = useState(() => {
    if (initialSubject) return "custom";
    if (options.some((p) => p.id === initialPath) || initialPath === "custom")
      return initialPath;
    if (
      editing &&
      (!plan.program ||
        plan.program === "custom" ||
        options.some((p) => p.id === plan.program))
    )
      return plan.program || "custom";
    if (
      plan?.program &&
      planPreview(lessons, { program: plan.program })?.pool.length
    )
      return plan.program;
    return (
      options.find((p) => planPreview(lessons, { program: p.id })?.pool.length)
        ?.id || "custom"
    );
  });
  const route = findPath(program);
  const [selected, setSelected] = useState(() =>
    initialSubject ? [initialSubject] : plan?.subjectIds || [],
  );
  const ids = selected.filter((id) => available.some((s) => s.id === id));
  const [order, setOrder] = useState(() => plan?.order || "rotate");
  const [known, setKnown] = useState(() =>
    editing && !initialSubject && !initialPath ? plan?.knownIds || [] : [],
  );
  const input = {
    program,
    subjectIds: ids,
    order: ids.length < 2 ? "focus" : order,
    tutorialsOnly,
  };
  const possible = planPreview(lessons, input);
  const knownIds =
    possible?.external.filter((l) => known.includes(l.id)).map((l) => l.id) ||
    [];
  const draft = knownIds.length
    ? planPreview(lessons, { ...input, knownIds })
    : possible;
  const pool = draft?.pool || [];
  const [amount, setCount] = useState(() =>
    editing && !initialSubject && !initialPath ? status.unread.length : null,
  );
  const [days, setDays] = useState(() =>
    editing ? Math.max(1, plan.days - status.elapsed + 1) : 7,
  );
  const n = Number(
    amount ??
      (route
        ? draft?.stages.find((s) => s.unread.length)?.end || 0
        : ids.length === 1
          ? pool.length
          : Math.min(30, pool.length)),
  );
  const duration = Number(days);
  const valid =
    draft &&
    !draft.incomplete &&
    Number.isSafeInteger(n) &&
    n >= 1 &&
    n <= pool.length &&
    Number.isSafeInteger(duration) &&
    duration >= 1 &&
    duration <= 365;
  function choose(id) {
    setProgram(id);
    setCount(null);
  }
  function change(next, only = tutorialsOnly, all = false) {
    if (only !== tutorialsOnly) setTutorialsOnly(only);
    setSelected(
      all ? unreadIn(lessons, subjects, only).map((s) => s.id) : next,
    );
    setCount(null);
  }
  if (
    !available.length &&
    !hasTutorials &&
    !lessons.some((l) => !l.pending && !l.completedOn)
  )
    return (
      <section className="panel study-block">
        <h2>当前可读章节已全部完成</h2>
        <p>有新资料入库后可以创建新的阅读计划。</p>
        <Button onClick={() => navigate("library")}>回顾资料</Button>
      </section>
    );
  if (data.planningVersion !== 2)
    return (
      <section className="panel study-block" role="status">
        <h2>学习计划正在更新</h2>
        <p>服务端更新后即可预览并保存新计划。原有计划与已读记录保留。</p>
        <Button onClick={() => window.location.reload()}>重新载入</Button>
        <Button onClick={close}>返回</Button>
      </section>
    );
  return (
    <form
      className="panel study-block study-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy)
          save({
            ...(route ? { program } : { ...input, knownIds }),
            count: n,
            days: duration,
            previewIds: pool.slice(0, n).map((l) => l.id),
          });
      }}
    >
      <h2>{editing ? "调整剩余计划" : "选择学习方向"}</h2>
      <p>
        可先完成一个阶段。每个阶段都给出能动手核对的目标，已读课程自动略过。
      </p>
      <PathChooser lessons={lessons} program={program} choose={choose} />
      {route && draft ? (
        <>
          <div className="study-row">
            <h3>
              {route.title} · 全程{" "}
              {route.stages.reduce((sum, s) => sum + s.ids.length, 0)} 节
            </h3>
            {pool.length > 0 && (
              <button
                type="button"
                className="text-button"
                onClick={() => setCount(pool.length)}
              >
                排入全部 {pool.length} 节未读
              </button>
            )}
          </div>
          <Stages stages={draft.stages} count={n} setCount={setCount} />
          {!pool.length && (
            <p role="status">
              这条路线已读完。可以选其他方向，或自选领域继续读手册与原文。
            </p>
          )}
        </>
      ) : (
        !route && (
          <>
            <Range
              available={available}
              hasTutorials={hasTutorials}
              ids={ids}
              tutorialsOnly={tutorialsOnly}
              change={change}
              order={order}
              setOrder={setOrder}
            />
            {draft && (
              <Prerequisites
                key={ids.join(",")}
                draft={draft}
                names={names}
                change={(list) => {
                  setKnown(list);
                  const size = possible.pool.length - list.length;
                  if (n === pool.length || n > size) setCount(size);
                }}
              />
            )}
          </>
        )
      )}
      {draft?.incomplete || !draft ? (
        <p role="alert">
          有前置课未能匹配当前目录，暂时无法生成这份安排。请重新载入或改选其他方向。
        </p>
      ) : pool.length ? (
        <>
          <div className="study-fields">
            <Field
              label="计划阅读（节）"
              hint={"本次可安排 " + pool.length + " 节未读"}
            >
              <input
                required
                name="count"
                type="number"
                value={amount ?? n}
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
            <Preview
              names={names}
              draft={draft}
              n={n}
              duration={duration}
              today={today}
              setCount={setCount}
            />
          ) : (
            <p role="status">
              请填写 1 至 {pool.length} 节和 1 至 365 天的整数。
            </p>
          )}
        </>
      ) : (
        !route && (
          <p role="status">选择一个或多个有未读内容的领域，就能查看安排。</p>
        )
      )}
      {editing && (
        <p>保存后从今天起重新安排未读章节。已读记录、笔记和日志都会保留。</p>
      )}
      <div className="study-actions">
        <Button
          variant="primary"
          type="submit"
          disabled={!valid || busy}
          busy={busy}
        >
          {editing ? "保存新安排" : "创建计划"}
        </Button>
        <Button type="button" onClick={close} disabled={busy}>
          取消
        </Button>
      </div>
    </form>
  );
}
