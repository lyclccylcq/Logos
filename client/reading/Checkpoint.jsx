import { useId, useRef, useState } from "react";
import { scrollTo } from "./ReaderNavigation.jsx";

// Local rehearsal only. A correct prediction unlocks the reason, without
// revealing the explanation in advance. Wrong answers can be retried.
export default function Checkpoint({ checkpoint, toc }) {
  const group = useId();
  const start = useRef(null);
  const feedback = useRef(null);
  const [answers, setAnswers] = useState([]);
  const [selection, select] = useState(null);
  const [miss, setMiss] = useState(null);
  const [assisted, setAssisted] = useState(false);
  const { title, scenario, result, reason, why, heading } = checkpoint;
  const [prediction, explanation] = answers;
  const options = prediction ? reason : result;
  const target = toc.find((entry) => entry.text === heading);

  function move(ref) {
    requestAnimationFrame(() => {
      const el = ref.current;
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "center", behavior: "instant" });
    });
  }

  function check() {
    const option = options[selection];
    if (!option || explanation) return;
    if (option[2]) {
      setAnswers([...answers, option]);
      select(null);
      setMiss(null);
      move(start);
    } else {
      setMiss(option[1]);
      setAssisted(true);
      move(feedback);
    }
  }

  function reset() {
    setAnswers([]);
    select(null);
    setMiss(null);
    setAssisted(false);
    move(start);
  }

  return (
    <details className="lesson-checkpoint">
      <summary>两步小测 · {title}</summary>
      <p>{scenario}</p>
      <div ref={start} tabIndex={-1} className="checkpoint-stage">
        {prediction && (
          <p>
            <strong>结果正确　</strong>
            {prediction[0]}
          </p>
        )}
        {!explanation ? (
          <fieldset key={answers.length}>
            <legend>
              {prediction ? "第二步　" + why : "第一步　选出结果"}
            </legend>
            {options.map(([label], index) => (
              <label key={index}>
                <input
                  type="radio"
                  name={group}
                  checked={selection === index}
                  onChange={() => {
                    select(index);
                    setMiss(null);
                  }}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        ) : (
          <>
            <p>{why}</p>
            <p>
              <strong>理由正确　</strong>
              {explanation[0]}
            </p>
            <p>{prediction[1]}</p>
            <p>{explanation[1]}</p>
            <strong>
              {assisted
                ? "看过提示后完成。下次遮住选项再说一次理由。"
                : "两步都一次答对。试试改动一个条件，再解释结果。"}
            </strong>
          </>
        )}
      </div>
      {miss && (
        <p
          role="status"
          className="lesson-prediction"
          ref={feedback}
          tabIndex={-1}
        >
          <strong>再想一步　</strong>
          {miss}
        </p>
      )}
      <div className="lesson-file-actions">
        {!explanation && (
          <button
            className="checkpoint-submit"
            type="button"
            disabled={selection === null || Boolean(miss)}
            onClick={check}
          >
            {prediction ? "核对理由" : "核对结果"}
          </button>
        )}
        {(miss || explanation) && target && (
          <button type="button" onClick={() => scrollTo(target.id)}>
            回看「{heading}」↑
          </button>
        )}
        {(prediction || miss) && (
          <button className="checkpoint-reset" type="button" onClick={reset}>
            重新做
          </button>
        )}
      </div>
      <small>本页练习，离开后清空。不会改变已读或掌握状态。</small>
    </details>
  );
}
