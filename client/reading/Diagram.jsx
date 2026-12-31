import { useEffect, useRef, useState } from "react";

let renderer;
let serial = 0;
function engine() {
  // Only the pinned JavaUp source can request a diagram. No external renderer.
  return (renderer ??= import("mermaid").then(({ default: mermaid }) => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      suppressErrorRendering: true,
      fontFamily: "sans-serif",
      htmlLabels: false,
      flowchart: { htmlLabels: false },
    });
    return mermaid;
  }));
}

export function displayDiagram(code) {
  // On this Gantt chart, starts are in seconds, durations keep the unit.
  return /^gantt\s+title 锁持有时间对比/m.test(code)
    ? code.replace(/, (\d+)s, (\d+s)/g, ", $1, $2")
    : code;
}

export default function Diagram({ code }) {
  const ref = useRef(null);
  const [url, show] = useState(null);
  const [failed, fail] = useState(false);
  const [large, zoom] = useState(false);
  useEffect(() => {
    let cancelled = false,
      object;
    async function draw() {
      try {
        const mermaid = await engine();
        if (cancelled) return;
        const { svg } = await mermaid.render(
          "logosChart" + ++serial,
          displayDiagram(code),
        );
        if (cancelled) return;
        // An image cannot run the SVG's scripts or inject DOM into the reader.
        object = URL.createObjectURL(
          new Blob([svg], { type: "image/svg+xml" }),
        );
        show(object);
      } catch {
        if (!cancelled) fail(true);
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          draw();
        }
      },
      { rootMargin: "750px" },
    );
    observer.observe(ref.current);
    return () => {
      cancelled = true;
      observer.disconnect();
      if (object) URL.revokeObjectURL(object);
    };
  }, [code]);
  return (
    <figure ref={ref} className="javaup-diagram">
      {failed ? (
        <small>图解暂时无法显示，可查看原图代码。</small>
      ) : url ? (
        <div>
          <button
            type="button"
            onClick={() => zoom(!large)}
            aria-label={large ? "缩小图解" : "放大图解"}
            aria-pressed={large}
          >
            <img src={url} alt="JavaUp 原文图解" onError={() => fail(true)} />
          </button>
        </div>
      ) : (
        <span>正在准备图解…</span>
      )}
      <details open={failed}>
        <summary>查看原图代码</summary>
        <pre>{code}</pre>
      </details>
    </figure>
  );
}
