import { useMemo, useState } from "react";
import PlacementCheck from "../study/PlacementCheck.jsx";
import { prerequisiteList } from "./prerequisites.js";

function ReviewStep({ entry, visit, active, select, context }) {
  const { lesson, read } = entry;
  const show = active === lesson.id;
  return (
    <li>
      <div className="prep-name">
        <button type="button" onClick={() => visit(lesson)}>
          {lesson.title}
        </button>
        <button
          type="button"
          className="prep-try"
          aria-expanded={show}
          aria-label={lesson.title + (show ? " · 收起自测" : " · 自测")}
          onClick={() => select(show ? null : lesson.id)}
        >
          {show ? "收起" : "自测"}
        </button>
      </div>
      <small>
        {read && "已读 · "}
        {lesson.readingMinutes} 分钟{context && " · " + context}
      </small>
      {show && <PlacementCheck key={lesson.id} lesson={lesson} visit={visit} />}
    </li>
  );
}

export default function Prerequisites({ catalog, course, visit, target }) {
  const [active, setActive] = useState(null);
  const { steps, unread, incomplete } = useMemo(
    () => prerequisiteList(course.id, catalog.foundations, catalog.progress),
    [course.id, catalog.foundations, catalog.progress],
  );
  const direct = new Set(course.prerequisites);
  const nearest = steps.filter(({ lesson }) => direct.has(lesson.id));
  const minutes = unread.reduce((n, s) => n + s.lesson.readingMinutes, 0);
  const home = target || course;
  return (
    <section className="course-prep" aria-label="本课前置">
      <b>本课前置</b>
      <p>先自测。能说清结果和理由，就继续读。自测不改进度或计划。</p>
      <ul className="prep-nearest">
        {nearest.map((entry) => (
          <ReviewStep
            key={entry.lesson.id}
            entry={entry}
            visit={visit}
            active={active}
            select={setActive}
          />
        ))}
      </ul>
      {incomplete && <p>部分前置课暂时不可用。这里只列出能打开的课。</p>}
      {steps.length > nearest.length && (
        <details
          className="prep-all"
          onToggle={(event) => {
            if (!event.currentTarget.open && !direct.has(active))
              setActive(null);
          }}
        >
          <summary>从头补基础 · 含上面共 {steps.length} 节</summary>
          <p>
            {unread.length
              ? `未读 ${unread.length} 节，全部读完约 ${minutes} 分钟，答题时间另计。`
              : "已全部读过，仍可挑一节自测。"}
            按下面的顺序，只补不会的部分。打开前置课后，用顶部按钮回到《
            {home.title}》。
          </p>
          <ol>
            {steps.map((entry) => {
              const { lesson, next } = entry;
              if (direct.has(lesson.id))
                return (
                  <li key={lesson.id}>
                    <button type="button" onClick={() => visit(lesson)}>
                      {lesson.title}
                    </button>
                    <small>
                      {entry.read && "已读 · "}
                      {lesson.readingMinutes} 分钟 · 可在上方自测
                    </small>
                  </li>
                );
              return (
                <ReviewStep
                  key={lesson.id}
                  entry={entry}
                  context={
                    "用于《" +
                    next[0].title +
                    "》" +
                    (next.length > 1 ? "等 " + next.length + " 节" : "")
                  }
                  visit={visit}
                  active={active}
                  select={setActive}
                />
              );
            })}
          </ol>
        </details>
      )}
    </section>
  );
}
