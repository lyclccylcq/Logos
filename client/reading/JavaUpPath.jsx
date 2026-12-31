import { navigate } from "../context.jsx";
import { focusReadingTarget } from "./ReaderNavigation.jsx";
import { PathNav } from "./LessonPath.jsx";
import { linkedUrl } from "./return-path.js";

export function JavaUpIntro({ lesson }) {
  const {
    id,
    pathGuide: { concept, glossary, interview, accounts },
  } = lesson;
  return (
    <>
      <PathNav id={id} sourced={Boolean(interview || accounts.length)} />
      <div className="lesson-apply javaup-guide">
        <section
          className="lesson-step"
          id={id + "-step-1"}
          aria-label="概念导读"
        >
          <h3>
            <span>01</span>概念导读 <small>Logos · {lesson.chapter}</small>
          </h3>
          <p>{concept}</p>
          {glossary.length > 0 && (
            <dl className="reading-concepts">
              {glossary.map((g) => (
                <div key={g.term}>
                  <dt>{g.term}</dt>
                  <dd>{g.definition}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
        <section
          className="lesson-step"
          id={id + "-step-2"}
          aria-label="八股原文"
        >
          <h3>
            <span>02</span>八股原文{" "}
            <small>JavaUp{lesson.sample ? " · 作者试读" : ""}</small>
          </h3>
        </section>
      </div>
    </>
  );
}
export function JavaUpInterview({ lesson, study, byId, toc }) {
  const {
    id,
    pathGuide: { interview, accounts, topic },
  } = lesson;
  const wording = [interview?.question, ...accounts.map((q) => q.original)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  // Link exact terms back into the unmodified heading list. A chapter-level
  // connection is allowed even when the article doesn't contain the answer.
  const terms = [
    ...new Set([
      ...(wording.match(/[a-z][a-z0-9_]{2,}/g) || []),
      ...lesson.pathGuide.glossary
        .map((g) => g.term.toLowerCase())
        .filter((term) => wording.includes(term)),
    ]),
  ];
  const anchors = toc
    .map((h) => ({
      ...h,
      hits: terms.filter((term) => h.text.toLowerCase().includes(term)).length,
    }))
    .filter((h) => h.hits && h.level >= 2)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 2);
  const show = (q) => (
    <button
      key={q.id + "/" + q.part}
      onClick={() =>
        navigate(
          linkedUrl(byId(q.id), { origin: id, part: q.part, step: 3, study }),
        )
      }
    >
      <span>
        {byId(q.id).title} · {q.label}
      </span>
      {q.original} ↗
    </button>
  );
  return (
    <div className="lesson-apply javaup-guide">
      <section
        id={id + "-step-3"}
        className="lesson-step"
        aria-label="面试真题"
      >
        <h3>
          <span>03</span>面试真题
        </h3>
        <small>关联考点 · {topic}</small>
        {interview && (
          <>
            <div className="interview-source">
              <span>面经转述 · {interview.topic}</span>
              <a href={interview.url} target="_blank" rel="noopener noreferrer">
                {interview.title} ↗
              </a>
            </div>
            <p className="oral-prompt">{interview.question}</p>
            <details className="oral-answer">
              <summary>查看答题思路</summary>
              <p>{interview.answer}</p>
            </details>
          </>
        )}
        {accounts.length > 0 && (
          <>
            <h4>面经原题 · 进入原文查看上下文与出处</h4>
            <div className="reading-foundation-links">
              {accounts.slice(0, 2).map(show)}
            </div>
            {accounts.length > 2 && (
              <details>
                <summary>另外 {accounts.length - 2} 道相关追问</summary>
                <div className="reading-foundation-links">
                  {accounts.slice(2).map(show)}
                </div>
              </details>
            )}
          </>
        )}
        {anchors.length > 0 && (
          <div className="javaup-chapters">
            {anchors.map((h) => (
              <button key={h.id} onClick={() => focusReadingTarget(h.id)}>
                回看原文 · {h.text}
              </button>
            ))}
          </div>
        )}
        <small>
          题目选自相关主题的公开面经，场次与公司未经独立核实。导读和参考回答由
          Logos 编写。
        </small>
      </section>
    </div>
  );
}
