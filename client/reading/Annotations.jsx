import { Icon } from "../ui.jsx";
export function Annotations({ notes }) {
  return (
    notes.length > 0 && (
      <aside className="reading-annotations" aria-label="校正与版本说明">
        <h3>
          <Icon name="info" size={17} />
          校正与版本说明
        </h3>
        {notes.map((note, index) => (
          <details key={index} open>
            <summary>{note.kind}</summary>
            <p>{note.text}</p>
            {note.sources?.length > 0 && (
              <div className="reading-verification-links">
                {note.sources.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.title}
                  </a>
                ))}
              </div>
            )}
            {note.code && (
              <details className="reading-corrected-code">
                <summary>查看补充的修正示例（保留原代码）</summary>
                <pre>
                  <code>{note.code}</code>
                </pre>
              </details>
            )}
          </details>
        ))}
      </aside>
    )
  );
}
