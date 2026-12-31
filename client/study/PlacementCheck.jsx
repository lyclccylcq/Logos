import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function PlacementCheck({ lesson, visit }) {
  const [exercise, setExercise] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api("library/section/" + lesson.id, undefined, {
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        const pair = data.transfer || data.example;
        if (pair) setExercise(pair);
        else setError("这节暂时没有自测，可以先打开课文。");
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
        {visit && exercise[3] && (
          <button type="button" onClick={() => visit(lesson, exercise[3])}>
            回看「{exercise[3]}」↗
          </button>
        )}
      </details>
    </div>
  );
}
