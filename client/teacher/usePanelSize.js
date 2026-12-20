import { useLayoutEffect, useRef, useState } from "react";

export function panelRange(space, vertical) {
  const max = vertical ? Math.floor(space * 0.94) : Math.floor(space / 2);
  const min = Math.min(
    max,
    vertical ? Math.max(320, Math.round(space * 0.4)) : 300,
  );
  const initial = Math.min(
    max,
    Math.max(
      min,
      vertical
        ? Math.round(space * 0.8)
        : Math.min(420, Math.round(space * 0.33)),
    ),
  );
  return { space, min, max, initial, vertical };
}

const clamp = (n, range) =>
  Math.max(range.min, Math.min(range.max, Math.round(n)));
const prefKey = (vertical) =>
  vertical ? "logos:teacher-height" : "logos:teacher-width";

function savedSize(range) {
  try {
    const value = Number(localStorage.getItem(prefKey(range.vertical)));
    if (Number.isFinite(value) && value > 0 && value <= 1)
      return clamp(range.space * value, range);
  } catch {}
  return range.initial;
}

export function usePanelSize(panel, docked) {
  const [size, setSize] = useState(null);
  const drag = useRef(null);
  useLayoutEffect(() => {
    const root = panel.current.parentElement;
    const nav = document.getElementById("main-nav");
    let lastRange;
    function measure() {
      const vertical = window.matchMedia("(max-width: 700px)").matches;
      const left = nav?.getBoundingClientRect().right || 0;
      const space = vertical
        ? window.innerHeight
        : document.documentElement.clientWidth - left;
      if (!(space > 0)) return;
      if (lastRange?.space === space && lastRange.vertical === vertical) return;
      lastRange = { space, vertical };
      const range = panelRange(space, vertical);
      drag.current = null;
      setSize({ ...range, value: savedSize(range) });
    }
    measure();
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    if (nav) observer?.observe(nav);
    observer?.observe(document.documentElement);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      root.style.removeProperty("--teacher-width");
      root.style.removeProperty("--teacher-height");
    };
  }, [docked]);
  useLayoutEffect(() => {
    if (!size) return;
    const style = panel.current.parentElement.style;
    style.setProperty(
      size.vertical ? "--teacher-height" : "--teacher-width",
      size.value + "px",
    );
  }, [size]);
  if (!size) return null;
  function change(value, save = true) {
    const next = clamp(value, size);
    setSize({ ...size, value: next });
    if (save) {
      try {
        const key = prefKey(size.vertical);
        if (next === size.initial) localStorage.removeItem(key);
        else
          localStorage.setItem(
            key,
            String(
              next === size.max && !size.vertical ? 0.5 : next / size.space,
            ),
          );
      } catch {}
    }
  }
  const position = (e) => (size.vertical ? e.clientY : e.clientX);
  const move = (event, save) => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    change(start.value + start.pos - position(event), save);
    if (save) drag.current = null;
  };
  return {
    vertical: size.vertical,
    largest: size.value === size.max,
    toggle: () => change(size.value === size.max ? size.initial : size.max),
    handle: {
      role: "separator",
      tabIndex: 0,
      "aria-controls": "teacher-panel",
      "aria-label": size.vertical ? "调整 AI 老师高度" : "调整 AI 老师宽度",
      "aria-orientation": size.vertical ? "horizontal" : "vertical",
      "aria-valuemin": size.min,
      "aria-valuemax": size.max,
      "aria-valuenow": size.value,
      "aria-valuetext": size.value + " 像素",
      title: "拖动调整大小，双击恢复默认",
      onPointerDown(e) {
        if (e.button !== 0 || !e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, pos: position(e), value: size.value };
      },
      onPointerMove: (e) => move(e, false),
      onPointerUp: (e) => move(e, true),
      onLostPointerCapture: () => {
        if (drag.current) change(drag.current.value, false);
        drag.current = null;
      },
      onDoubleClick: () => change(size.initial),
      onKeyDown(e) {
        const step = e.shiftKey ? 50 : 10;
        const keys = {
          Home: size.min,
          End: size.max,
          Enter: size.initial,
          [size.vertical ? "ArrowUp" : "ArrowLeft"]: size.value + step,
          [size.vertical ? "ArrowDown" : "ArrowRight"]: size.value - step,
        };
        if (!Object.hasOwn(keys, e.key)) return;
        e.preventDefault();
        change(keys[e.key]);
      },
    },
  };
}
