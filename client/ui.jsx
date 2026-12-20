import { useEffect, useRef } from "react";
import { STAGES } from "../shared/learning.mjs";

const paths = {
  arrow: ["M4 12h16m-7-7 7 7-7 7"],
  history: ["M4 12a8 8 0 1 0 2-5.3L3 10m0-5v5h5M12 8v4l3 2"],
  list: ["M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"],
  questions: [
    "M3 7h15v14H3zM7 3h15v14M8 12a2.4 2.4 0 1 1 3.3 2.2q-.8.3-.8 1.3M10.5 18h.01",
  ],
  split: ["M3 4h18v16H3zM12 4v16"],
  restore: ["M3 4h18v16H3zM15.5 4v16"],

  sidebar: [
    "M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM9 4v16",
  ],
  notebook: [
    "M5 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5zM3 8h4M3 12h4M3 16h4M10 8h6M10 12h4",
  ],
  spark: [
    "M10 3c.7 6 2 7.4 8 8-6 .8-7.3 2.3-8 9-.8-6.7-2-8.2-8-9 6-.6 7.2-2 8-8ZM19 2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5",
  ],
  members: [
    "M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3.5a4 4 0 0 1 0 7M17 13a5 5 0 0 1 4 5v2",
  ],
  home: ["M3 10 12 3 21 10V21H15V14H9V21H3Z"],
  calendar: [
    "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18M7 14h2M12 14h2M7 17h2",
  ],
  grid: ["M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
  book: ["M12 6v15M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2z"],
  practice: ["m14 3 7 7-9 9-8 1 1-8zM13 4l7 7M5 13l6 6"],
  interview: [
    "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H3V6a2 2 0 0 1 2-2zM8 9h8M8 13h5",
  ],
  review: ["M3 10a9 9 0 1 1 2 8M3 4v6h6M12 7v5l3 2"],
  mistakes: [
    "M14 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10zM14 3v7h7M9 13l6 6M15 13l-6 6",
  ],
  chart: ["M4 3v17h17M8 15v-4M13 15V7M18 15v-7"],
  settings: [
    "M9 3h6l.5 3 2.5 1.5 3-.5 2 5-2.5 2 .5 3-4 3-2.5-1.5L12 20l-3-1.5L6.5 20l-4-3 .5-3-2-2 2-5 3 .5L9 6z",
    "M15 11.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  ],
  cpu: [
    "M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4",
  ],
  search: ["M21 21l-5-5", "M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0"],
  chevron: ["m9 5 7 7-7 7"],
  down: ["m6 9 6 6 6-6"],
  switch: ["M3 7h17m-4-4 4 4-4 4M21 17H4m4 4-4-4 4-4"],
  logout: ["M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5"],
  close: ["m6 6 12 12M18 6 6 18"],
  plus: ["M12 5v14M5 12h14"],
  play: ["m9 5 11 7-11 7z"],
  check: ["m5 12 4 4L19 6"],
  clock: ["M12 7v5l3 2", "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0"],
  bookmark: ["M6 3h12v18l-6-4-6 4z"],
  bell: ["M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"],
  sun: [
    "M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1",
    "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  ],
  moon: ["M21 13a9 9 0 0 1-10-10A9 9 0 1 0 21 13z"],
  braces: ["M8 3H6v6l-3 3 3 3v6h2M16 3h2v6l3 3-3 3v6h-2"],
  layers: ["m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"],
  git: [
    "M7 6v12M7 12h5a5 5 0 0 0 5-5V6",
    "M9 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0M19 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0M9 20a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  ],
  smartphone: ["M6 2h12v20H6zM10 18h4M10 5h4"],
  network: ["M4 16h5v5H4zM16 16h5v5h-5zM9 3h6v5H9zM12 8v4M6 16v-4h12v4"],
  terminal: ["M3 4h18v16H3zM7 8l4 4-4 4M14 16h3"],
  globe: [
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18",
  ],
  database: [
    "M3 6c0-4 18-4 18 0s-18 4-18 0M3 6v12c0 4 18 4 18 0V6M3 12c0 4 18 4 18 0",
  ],
  box: ["m12 3 9 5v10l-9 4-9-4V8zM3 8l9 5 9-5M12 13v9M7 5l10 5"],
  folder: ["M3 5h7l2 3h9v12H3z"],
  target: ["M15 9l6-6M16 3h5v5", "M20 12a8 8 0 1 1-8-8M15 12a3 3 0 1 1-3-3"],
  activity: ["M2 12h5l3-8 4 16 3-8h5"],
  shuffle: [
    "M3 5h3c4 0 8 14 12 14h3M3 19h3c2 0 4-4 6-7M15 6c1-1 2-1 3-1h3M18 2l3 3-3 3M18 16l3 3-3 3",
  ],
  briefcase: ["M3 7h18v14H3zM8 7V3h8v4M3 12c6 3 12 3 18 0M10 12v4h4v-4"],
  edit: ["m15 3 6 6-12 12H3v-6zM12 6l6 6"],
  help: [
    "M9 8a3 3 0 0 1 6 0c0 2-3 2-3 4M12 16h.01",
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  ],
  eye: [
    "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12",
    "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  ],
  send: ["m21 3-7 18-3-8-8-3zM11 13l10-10"],
  external: ["M14 3h7v7M10 14 21 3M10 3H3v18h18v-7"],
  info: ["M12 10v6M12 7h.01", "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0"],
  alert: ["M12 3 1 21h22zM12 9v5M12 17h.01"],
  more: ["M5 12h.01M12 12h.01M19 12h.01"],
  menu: ["M4 6h16M4 12h16M4 18h16"],
  download: ["M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"],
  flag: ["M5 21V3c5-4 9 4 14 0v10c-5 4-9-4-14 0"],
  shield: ["m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6zM8 12l3 3 5-6"],
  stop: ["M6 6h12v12H6z"],
};
export function Icon({ name, size = 18, className = "", ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {(paths[name] || paths.book).map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
export function Button({
  children,
  icon,
  variant = "",
  className = "",
  busy,
  ...props
}) {
  return (
    <button
      className={"button " + variant + " " + className}
      {...props}
      disabled={busy || props.disabled}
    >
      {busy ? (
        <span className="spinner small" />
      ) : icon ? (
        <Icon name={icon} size={16} />
      ) : null}
      {children}
    </button>
  );
}
export function Badge({ children, tone = "neutral" }) {
  return <span className={"badge " + tone}>{children}</span>;
}
export function Stage({ value }) {
  const stage = STAGES[value] || STAGES.new;
  return (
    <Badge tone={stage.tone}>
      <span className="status-dot" />
      {stage.title}
    </Badge>
  );
}
export function Progress({ value, tone = "indigo" }) {
  return (
    <div
      className={"progress " + tone}
      role="meter"
      aria-label="掌握程度"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <i style={{ width: value + "%" }} />
    </div>
  );
}
export function Empty({ icon = "book", title, children, action }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={25} />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
export function ErrorNotice({ message, retry }) {
  if (!message) return null;
  return (
    <div className="error-notice" role="alert">
      <Icon name="alert" />
      <span>{message}</span>
      {retry && <button onClick={retry}>重试</button>}
    </div>
  );
}
export function Modal({ title, children, onClose, wide = false }) {
  const ref = useRef();
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const old = document.activeElement;
    const root = ref.current;
    (
      root?.querySelector("input,textarea,select") ||
      root?.querySelector("button")
    )?.focus();
    const handler = (event) => {
      if (event.key === "Escape") close.current();
      if (event.key === "Tab") {
        const focusable = [
          ...root.querySelectorAll(
            "button:not(:disabled),input,textarea,select,[href]",
          ),
        ];
        if (event.shiftKey && document.activeElement === focusable[0]) {
          event.preventDefault();
          focusable.at(-1)?.focus();
        }
        if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
          event.preventDefault();
          focusable[0]?.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
      old?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={"modal " + (wide ? "wide" : "")}
      >
        <header>
          <h2>{title}</h2>
          <button className="icon-button" aria-label="关闭" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function SectionTitle({ title, detail, action }) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        {detail && <p>{detail}</p>}
      </div>
      {action}
    </div>
  );
}

export function timeAgo(at) {
  const minutes = Math.max(0, Math.floor((Date.now() - at) / 60000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return minutes + " 分钟前";
  if (minutes < 1440) return Math.floor(minutes / 60) + " 小时前";
  if (minutes < 1440 * 7) return Math.floor(minutes / 1440) + " 天前";
  return new Date(at).toLocaleDateString("zh-CN", {
    month: "short",
    day: "numeric",
  });
}
export function Source({ source }) {
  return source === "example" ? (
    <span className="source-label">示例记录</span>
  ) : source === "demo" ? (
    <span className="source-label">自检模式</span>
  ) : (
    <span className="source-label">AI 评估</span>
  );
}
