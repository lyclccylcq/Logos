import { useEffect, useRef, useState } from "react";
import { navigate, useWorkspace } from "../context.jsx";
import { readingArea, readingAreas } from "../../shared/reading-tracks.mjs";
import { linkedUrl, backUrl } from "./return-path.js";

function ReviewPicker({ id, fromId, closed, parts, part, study }) {
  const select = useRef(null);
  useEffect(() => {
    if (!part) return;
    select.current?.scrollIntoView?.({ block: "start", behavior: "instant" });
    select.current?.focus?.({ preventScroll: true });
  }, [part]);
  function choose(value) {
    navigate(
      linkedUrl(
        { id, track: "bank" },
        { origin: fromId, practice: closed, part: value, study },
      ),
    );
  }
  return (
    <div className="review-picker">
      <label>
        按原文顺序逐问练习 · 共 {parts.length} 问
        <select
          ref={select}
          value={part}
          onChange={(e) => choose(Number(e.target.value))}
        >
          <option value={0}>整组热身</option>
          {parts.map(({ label }, i) => (
            <option key={i} value={i + 1}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="bridge-head">
        <button type="button" disabled={!part} onClick={() => choose(part - 1)}>
          {part === 1 ? "回到热身" : "上一问"}
        </button>
        <button
          type="button"
          disabled={part === parts.length}
          onClick={() => choose(part + 1)}
        >
          {part ? "下一问" : "从第一问开始"}
        </button>
      </div>
      <small>每问可先答变式，再看该问例解。面试出处和频率未经独立核实。</small>
    </div>
  );
}

export function QuestionBridge({
  id,
  style,
  part,
  fromId,
  study,
  bridge,
  primary,
  extra,
  closed,
  setClosed,
}) {
  const exercise = part ? bridge.parts[part - 1] : bridge;
  const attemptId = part ? id + "/" + part : id;
  return (
    <section
      style={style}
      className="reading-foundation-context question-bridge"
      aria-label="本题练习与前置知识"
    >
      <div className="bridge-head">
        <h2>{closed ? "闭卷试答变式" : "先试一道变式"}</h2>
        <button type="button" onClick={() => setClosed(!closed)}>
          {closed
            ? exercise.worked
              ? "看例解与原文"
              : "看完整题解"
            : "收起题解练习"}
        </button>
      </div>
      {bridge.parts && (
        <ReviewPicker
          id={id}
          fromId={fromId}
          study={study}
          closed={closed}
          part={part}
          parts={bridge.parts}
        />
      )}
      <p aria-live="polite">{exercise.prompt}</p>
      <Attempt key={attemptId} id={attemptId} closed={closed} />
      <details className="question-check" key={attemptId + String(closed)}>
        <summary>核对变式要点</summary>
        <p>{exercise.check}</p>
        <small>对照自己的理由与边界条件。试答不改变已读或掌握状态。</small>
      </details>
      <h3>回到课文找依据</h3>
      <div className="reading-foundation-links">
        {primary.map((course) => (
          <button
            key={course.id}
            type="button"
            onClick={() =>
              navigate(
                linkedUrl(course, {
                  origin: id,
                  practice: closed,
                  heading: course.heading,
                  part,
                  study,
                  via: fromId,
                }),
              )
            }
          >
            <span>{course.title}</span>
            {course.heading} ↗
          </button>
        ))}
      </div>
      {!part && extra.length > 0 && (
        <details className="question-extra">
          <summary>补充阅读 · {extra.length}</summary>
          <div className="reading-foundation-links">
            {extra.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  navigate(
                    linkedUrl(s, {
                      origin: id,
                      practice: closed,
                      study,
                      via: fromId,
                    }),
                  )
                }
              >
                <span>{readingAreas[readingArea(s)]}</span>
                {s.title} ↗
              </button>
            ))}
          </div>
        </details>
      )}
      {closed && (
        <button
          className="bridge-reveal"
          type="button"
          onClick={() => setClosed(false)}
        >
          {exercise.worked ? "查看例解、旁注与完整原文 ↓" : "查看完整题解 ↓"}
        </button>
      )}
    </section>
  );
}

function Attempt({ id, closed }) {
  const { practiceDrafts } = useWorkspace();
  const [draft, setDraft] = useState(() => practiceDrafts?.get(id) || "");
  function edit(text) {
    setDraft(text);
    if (text) practiceDrafts?.set(id, text);
    else practiceDrafts?.delete(id);
  }
  return (
    <details className="question-attempt" open={closed || Boolean(draft)}>
      <summary>写下自己的解释</summary>
      <textarea
        rows="3"
        maxLength={5000}
        aria-label="本题试答"
        value={draft}
        placeholder="先下判断，再举例说明理由和条件。"
        onChange={(e) => edit(e.target.value)}
      />
      <div className="bridge-head">
        <small>回看课程后可接着写。仅本次打开有效，刷新或退出即清空。</small>
        {draft && (
          <button type="button" onClick={() => edit("")}>
            清空试答
          </button>
        )}
      </div>
    </details>
  );
}

export function ApplyLesson({ id, questions, exercises, current, study }) {
  const show = (item) => (
    <button
      key={item.id + "/" + (item.part || 0)}
      type="button"
      onClick={() =>
        navigate(
          linkedUrl(item, {
            origin: id,
            practice: true,
            part: item.part,
            study,
          }),
        )
      }
    >
      <span>
        {item.label
          ? item.title
          : item.id === current
            ? "回到原题"
            : item.chapter || "面试题"}
      </span>
      {item.label || item.title}
    </button>
  );
  return (
    <section className="lesson-apply" aria-label="从本课到面试题">
      <h3>合上课文试一题</h3>
      <p>先自己解释，再展开要点和原文。可从题目回看本课。</p>
      {questions.length > 0 && (
        <div className="reading-foundation-links">
          {questions.slice(0, 2).map(show)}
        </div>
      )}
      {questions.length > 2 && (
        <details>
          <summary>其余 {questions.length - 2} 道关联题</summary>
          <div className="reading-foundation-links">
            {questions.slice(2).map(show)}
          </div>
        </details>
      )}
      {exercises.length > 0 && (
        <details className="lesson-review-questions" open={!questions.length}>
          <summary>面经中的相关小问 · {exercises.length}</summary>
          <div className="reading-foundation-links">{exercises.map(show)}</div>
        </details>
      )}
    </section>
  );
}

export function FurtherReading({ id, items, study }) {
  return (
    <details className="lesson-readings">
      <summary>继续读相关资料 · {items.length} 节</summary>
      <div className="reading-foundation-links">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              navigate(
                linkedUrl(item, { origin: id, study, via: study ? id : null }),
              )
            }
          >
            <span>
              {readingAreas[readingArea(item)]} · {item.chapter}
            </span>
            {item.title} ↗
          </button>
        ))}
      </div>
    </details>
  );
}

export function ReturnLink({ item, question, practice, study, viaId }) {
  return (
    <button
      className="bridge-back"
      type="button"
      onClick={() =>
        navigate(
          backUrl(item, {
            origin: question ? viaId : null,
            practice: question && practice,
            part: question && item.part,
            study,
          }),
        )
      }
    >
      <strong>
        {question
          ? "← 回到原题"
          : item.kind === "handbook"
            ? "← 回到手册"
            : readingArea(item) === "article"
              ? "← 回到文章"
              : readingArea(item) === "extra"
                ? "← 回到延伸阅读"
                : "← 回到课文"}
      </strong>
      <span>{item.label || item.title}</span>
    </button>
  );
}
