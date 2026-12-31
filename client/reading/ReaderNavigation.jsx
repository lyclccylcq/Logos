import { useState, useEffect } from "react";

// Source figures arrive asynchronously. Keep the return point visible while
// the article settles, but yield as soon as the reader takes control.
export function focusReadingTarget(id, { watchLayout = true } = {}) {
  const target = document.getElementById(id);
  if (!target) return;
  const events = ["wheel", "touchstart", "pointerdown", "keydown"];
  const scroll = () =>
    target.scrollIntoView?.({ block: "start", behavior: "instant" });
  let observer;
  const frame = window.requestAnimationFrame(() => {
    scroll();
    target.setAttribute("tabindex", "-1");
    target.focus?.({ preventScroll: true });
    const section = target.closest(".reading-original-section");
    if (!watchLayout || !section || !window.ResizeObserver) return stop();
    const top = target.getBoundingClientRect().top;
    observer = new window.ResizeObserver(() => {
      if (document.activeElement !== target) return stop();
      if (Math.abs(target.getBoundingClientRect().top - top) > 1) scroll();
    });
    observer.observe(section);
  });
  const timer = window.setTimeout(stop, 8000);
  for (const name of events)
    window.addEventListener(name, stop, { capture: true, passive: true });
  target.addEventListener("blur", stop);
  function stop() {
    window.cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    observer?.disconnect();
    for (const name of events) window.removeEventListener(name, stop, true);
    target.removeEventListener("blur", stop);
  }
  return stop;
}

export const scrollTo = (id) =>
  document.getElementById(id)?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
    block: "start",
  });
export function Outline({ toc }) {
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!toc.length) return;
    const nodes = toc.map((h) => document.getElementById(h.id)).filter(Boolean);
    let frame;
    const update = () => {
      frame = 0;
      // Heading positions change when a figure loads or a reader adjusts the font.
      let lo = 0,
        hi = nodes.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (nodes[mid].getBoundingClientRect().top <= 135) lo = mid + 1;
        else hi = mid;
      }
      setActive(nodes[Math.max(0, lo - 1)]?.id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [toc]);
  return toc.map((h) => (
    <button
      key={h.id}
      className={h.level === 3 ? "is-child" : undefined}
      aria-current={active === h.id ? "location" : undefined}
      onClick={() => scrollTo(h.id)}
    >
      {h.text}
    </button>
  ));
}

export function ChapterNav({ lessons, current, go, mobile = false }) {
  if (lessons.length < 2) return null;
  const index = lessons.findIndex((item) => item.id === current.id);
  return (
    <details
      className={
        mobile ? "reading-chapter reading-mobile-toc" : "reading-chapter"
      }
      open={!mobile}
    >
      <summary>
        {current.chapter} · {index + 1} / {lessons.length}
      </summary>
      <nav aria-label="本章课程">
        {lessons.map((lesson, i) => (
          <button
            key={lesson.id}
            aria-current={lesson.id === current.id ? "page" : undefined}
            onClick={() => go(lesson)}
          >
            <span>{i + 1}</span>
            {lesson.title}
          </button>
        ))}
      </nav>
    </details>
  );
}
