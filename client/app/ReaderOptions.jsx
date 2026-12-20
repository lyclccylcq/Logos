import { useState } from "react";
import Menu from "./Menu.jsx";

const sizes = [14, 16, 18, 20, 22];
const faces = ["sans", "song"];
function load() {
  try {
    const { size, face } = JSON.parse(localStorage.getItem("logos:typography"));
    if (sizes.includes(size) && faces.includes(face)) return { size, face };
  } catch {}
  return { size: sizes[0], face: "sans" };
}

// Only device display choices are saved. Article IDs and account data stay out.
export function useTypography() {
  const [prefs, set] = useState(load);
  function update(value) {
    const next = { ...prefs, ...value };
    set(next);
    try {
      localStorage.setItem("logos:typography", JSON.stringify(next));
    } catch {}
  }
  const style = {
    "--reading-size": prefs.size + "px",
    "--reading-font": prefs.face === "song" ? "var(--serif)" : "var(--sans)",
  };
  const controls = (
    <Menu className="font-menu" label="阅读排版" side="right" trigger="Aa">
      <div className="font-row">
        <span>字号</span>
        <button
          aria-label="减小字号"
          disabled={prefs.size === sizes[0]}
          onClick={() => update({ size: prefs.size - 2 })}
        >
          −
        </button>
        <output>{prefs.size} px</output>
        <button
          aria-label="增大字号"
          disabled={prefs.size === sizes.at(-1)}
          onClick={() => update({ size: prefs.size + 2 })}
        >
          ＋
        </button>
      </div>
      <div className="font-row">
        <span>字体</span>
        {faces.map((face) => (
          <button
            key={face}
            aria-pressed={prefs.face === face}
            onClick={() => update({ face })}
          >
            {face === "sans" ? "黑体" : "宋体"}
          </button>
        ))}
      </div>
    </Menu>
  );
  return { style, controls };
}
