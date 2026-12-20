import { useEffect, useRef, useState } from "react";
import { navigate } from "../context.jsx";
import { Icon } from "../ui.jsx";
import { studyCalendar } from "../../shared/study.mjs";

import { calendarDate } from "./calendarDate.js";
const describe = (d) =>
  d.day +
  " · " +
  (d.count
    ? "读完 " + d.ids.length + " 节，答题 " + d.answers + " 次"
    : "没有学习记录");
export default function StudyLog({ data, initialDay, onNavigate }) {
  const { days, active, streak } = studyCalendar(data.activity, data.today);
  const initialIndex = days.findIndex((d) => d.day === initialDay);
  const [selected, select] = useState(initialIndex < 0 ? null : initialIndex);
  const [hover, setHover] = useState(null);
  const [focus, setFocus] = useState(
    initialIndex < 0 ? days.length - 1 : initialIndex,
  );
  const scroller = useRef(null);
  const grid = useRef(null);
  const offset = new Date(days[0].day).getUTCDay();
  const columns = Math.ceil((days.length + offset) / 7);
  const column = (i) => 1 + Math.floor((offset + i) / 7);
  const chosen = days[selected ?? days.length - 1];
  const visible = days[hover] || chosen;
  const questionIds = new Set(data.questions?.map((item) => item.id));
  const index = new Map(
    [...data.lessons, ...(data.questions || [])].map((l) => [l.id, l]),
  );
  useEffect(() => {
    const container = scroller.current;
    const latest = () => {
      container.scrollLeft = container.scrollWidth;
    };
    latest();
    const observer = new ResizeObserver(latest);
    observer.observe(container);
    return () => observer.disconnect();
  }, [data.today]);
  function move(e, i) {
    const steps = {
      ArrowLeft: -7,
      ArrowRight: 7,
      ArrowUp: -1,
      ArrowDown: 1,
      Home: -i,
      End: days.length - i - 1,
    };
    if (!Object.hasOwn(steps, e.key)) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(days.length - 1, i + steps[e.key]));
    grid.current.querySelectorAll("button")[next].focus();
  }
  return (
    <section className="modal-body study-log">
      <div className="study-row">
        <div className="study-totals">
          <span>
            近一年学习 <b>{active}</b> 天
          </span>
          <span>
            连续 <b>{streak}</b> 天
          </span>
        </div>
      </div>
      <div className="study-graph">
        <div className="study-week" aria-hidden="true">
          <span>一</span>
          <span>三</span>
          <span>五</span>
        </div>
        <div className="study-scroll" ref={scroller}>
          <div
            className="study-grid"
            ref={grid}
            style={{ "--weeks": columns }}
            role="group"
            aria-label="最近 365 天，使用方向键选择日期，按回车查看详情"
            onMouseLeave={() => setHover(null)}
            onBlur={() => setHover(null)}
          >
            {days.map(
              ({ day }, i) =>
                day.endsWith("-01") &&
                column(i) < columns && (
                  <span
                    key={day}
                    className="study-month"
                    style={{ gridColumn: column(i) + "/span 2", gridRow: 1 }}
                  >
                    {Number(day.slice(5, 7))}月
                  </span>
                ),
            )}
            {days.map((d, i) => (
              <button
                key={d.day}
                type="button"
                tabIndex={i === focus ? 0 : -1}
                aria-label={describe(d)}
                title={describe(d)}
                aria-pressed={selected === i}
                aria-current={d.day === data.today ? "date" : undefined}
                style={{
                  gridColumn: column(i),
                  gridRow: ((i + offset) % 7) + 2,
                }}
                className="study-square"
                data-level={d.level}
                onMouseEnter={() => setHover(i)}
                onKeyDown={(e) => move(e, i)}
                onFocus={() => {
                  setFocus(i);
                  setHover(i);
                }}
                onClick={() => {
                  select(selected === i ? null : i);
                  setHover(null);
                }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="study-row study-log-caption">
        <span>
          {hover == null && selected == null && !chosen.count
            ? "读完章节或提交回答后，当天的格子会变绿。"
            : describe(visible)}
        </span>
        <span className="study-scale">
          少
          {["0", "1", "2–3", "4–6", "7 及以上"].map((label, i) => (
            <i
              key={label}
              className="study-square"
              data-level={i}
              title={label + " 次"}
            />
          ))}
          多
        </span>
      </div>
      {selected !== null && (
        <div className="study-history">
          <div className="study-row">
            <strong>
              {calendarDate(chosen.day, true)} · {chosen.count} 次学习
            </strong>
            <button aria-label="收起当天记录" onClick={() => select(null)}>
              <Icon name="close" size={16} />
            </button>
          </div>
          {!chosen.count && <p>当天没有已读章节或答题记录。</p>}
          {chosen.ids.map((id) => (
            <button
              key={id}
              disabled={!index.has(id)}
              onClick={() => {
                onNavigate();
                navigate((questionIds.has(id) ? "bank/" : "library/") + id);
              }}
            >
              <Icon name="check" size={15} />
              {index.get(id)?.title || "已归档章节"}
            </button>
          ))}
          {chosen.answers > 0 && (
            <button
              onClick={() => {
                onNavigate();
                navigate("overview");
              }}
            >
              <Icon name="practice" size={15} />
              提交了 {chosen.answers} 次回答 · 查看练习总览
            </button>
          )}
        </div>
      )}
    </section>
  );
}
