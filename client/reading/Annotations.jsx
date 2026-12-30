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
            {note.matrix && (
              <div className="reading-table-scroll">
                <table>
                  <thead>
                    <tr>
                      {note.matrix[0].map((cell) => (
                        <th key={cell} scope="col">
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {note.matrix.slice(1).map(([label, ...cells]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        {cells.map((cell, i) => (
                          <td key={i}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {note.check && (
              <p>
                <strong>自己核对　</strong>
                {note.check}
              </p>
            )}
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
                <summary>展开补充示例</summary>
                <pre>
                  <code>{note.code}</code>
                </pre>
              </details>
            )}
          </details>
        ))}
        {notes.some((note) => note.check) && (
          <p className="reading-source-divider">
            以下保留来源原文，遇到冲突请以上述校正为准。
          </p>
        )}
      </aside>
    )
  );
}
