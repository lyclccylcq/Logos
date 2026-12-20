import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../ui.jsx";

export default function Menu({
  label,
  trigger,
  children,
  active = false,
  side = "left",
  className = "",
}) {
  const id = useId();
  const [open, toggle] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = () => toggle(false);
    const outside = (e) => {
      if (!root.current?.contains(e.target)) close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    window.addEventListener("hashchange", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      window.removeEventListener("hashchange", close);
    };
  }, [open]);
  return (
    <div
      ref={root}
      className={"menu " + className}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.stopPropagation();
          toggle(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        className={active ? "menu-trigger active" : "menu-trigger"}
        aria-expanded={open}
        aria-label={label}
        title={label}
        aria-controls={open ? id : undefined}
        onClick={() => toggle(!open)}
      >
        {trigger || (
          <>
            {label}
            <Icon name="down" size={13} />
          </>
        )}
      </button>
      {open && (
        <div
          id={id}
          role="group"
          aria-label={label}
          className={"menu-sheet menu-" + side}
          onClick={(event) => {
            if (event.target.closest("a")) toggle(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
