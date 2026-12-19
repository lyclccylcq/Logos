import { usePanelSize } from "./usePanelSize.js";
import { useEffect, useRef } from "react";
import { Icon } from "../ui.jsx";

export default function Panel({ children, onClose, docked }) {
  const panel = useRef(null);
  const size = usePanelSize(panel, docked);
  const resizeLabel = size?.largest
    ? "恢复默认宽度"
    : docked
      ? "阅读与老师各占一半"
      : "放大到一半宽度";
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = panel.current;
    const compact = window.matchMedia("(max-width: 700px)");
    function display() {
      if (el.open) el.close();
      if (compact.matches) el.showModal();
      else {
        el.show();
        el.querySelector("textarea")?.focus({ preventScroll: true });
      }
    }
    display();
    function escape(e) {
      if (
        e.key === "Escape" &&
        !e.isComposing &&
        !compact.matches &&
        (el.contains(e.target) || e.target === document.body) &&
        !document.querySelector('[role="dialog"]')
      )
        close.current();
    }
    document.addEventListener("keydown", escape);
    compact.addEventListener("change", display);
    return () => {
      document.removeEventListener("keydown", escape);
      compact.removeEventListener("change", display);
      el.close();
    };
  }, []);
  return (
    <dialog
      ref={panel}
      id="teacher-panel"
      aria-label="AI 老师"
      className={"teacher-panel" + (docked ? " docked" : "")}
      onCancel={onClose}
      onClick={(e) => {
        if (
          e.target === e.currentTarget &&
          e.clientY < e.currentTarget.getBoundingClientRect().top
        )
          onClose();
      }}
    >
      {size && <div className="teacher-handle" {...size.handle} />}
      <header>
        <span className="teacher-symbol">
          <Icon name="spark" size={19} />
        </span>
        <h2>AI 老师</h2>
        <a href="#/teacher">
          <Icon name="notebook" size={15} /> AI 笔记
        </a>
        {size && !size.vertical && (
          <button
            type="button"
            className="icon-button"
            title={resizeLabel}
            aria-label={resizeLabel}
            onClick={size.toggle}
          >
            <Icon name={size.largest ? "restore" : "split"} size={17} />
          </button>
        )}
        <button
          className="icon-button"
          aria-label="收起 AI 老师"
          title="收起 AI 老师"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
