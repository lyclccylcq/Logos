import { navigate } from "../context.jsx";
import { linkedUrl } from "./return-path.js";
import { focusReadingTarget } from "./ReaderNavigation.jsx";
import { TransferTask } from "./LessonPractice.jsx";

const interviewLabel = (hasSource) => (hasSource ? "面试真题" : "模拟追问");

export function PathNav({ id, sourced }) {
  return (
    <nav className="lesson-path-nav" aria-label="本节学习路径">
      {["概念", "八股", interviewLabel(sourced)].map((title, index) => {
        const target = id + "-step-" + (index + 1);
        return (
          <button
            type="button"
            key={target}
            aria-controls={target}
            onClick={() => focusReadingTarget(target, { watchLayout: false })}
          >
            <span>0{index + 1}</span>
            {title}
          </button>
        );
      })}
    </nav>
  );
}

function Questions({ items, id, current, study, step }) {
  const show = (item) => (
    <button
      key={item.id + "/" + (item.part || 0)}
      type="button"
      onClick={() =>
        navigate(
          linkedUrl(item, {
            origin: id,
            practice: true,
            part: item.part,
            study,
            step,
          }),
        )
      }
    >
      <span>
        {item.label
          ? item.title + " · " + item.label
          : item.id === current
            ? "回到原题"
            : item.chapter || "题库"}
      </span>
      {item.original || item.label || item.title} ↗
    </button>
  );
  if (!items.length) return null;
  return (
    <>
      <div className="reading-foundation-links">
        {items.slice(0, 2).map(show)}
      </div>
      {items.length > 2 && (
        <details>
          <summary>
            另外 {items.length - 2} 道{step === 3 ? "面经原题" : "相关八股"}
          </summary>
          <div className="reading-foundation-links">
            {items.slice(2).map(show)}
          </div>
        </details>
      )}
    </>
  );
}

function OralAnswer({ question, answer, label }) {
  return (
    <>
      <p className="oral-prompt">{question}</p>
      <details className="oral-answer">
        <summary>{label}</summary>
        <p>{answer}</p>
      </details>
    </>
  );
}

export function LessonPath({
  lesson,
  toc,
  questions,
  accounts,
  interviewLesson,
  resumeTransfer,
  study,
  current,
  preview,
  revisit,
  relatedCourse,
  originals = [],
}) {
  const { id, oral, interview, transfer, example } = lesson;
  const sourced = Boolean(interview || accounts.length || interviewLesson);
  const options = { id, study, current };
  const followup = (
    <TransferTask
      id={id}
      task={transfer}
      toc={toc}
      preview={preview}
      revisit={revisit}
    />
  );
  return (
    <div className="lesson-apply">
      <section
        id={id + "-step-2"}
        className="lesson-step"
        aria-label="八股问答"
      >
        <h3>
          <span>02</span>八股问答
        </h3>
        {relatedCourse && <small>关联概念 · {relatedCourse.title}</small>}
        {originals.length > 0 && (
          <div className="reading-foundation-links">
            {originals.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  navigate(
                    linkedUrl(item, {
                      origin: id,
                      study,
                      via: study ? id : null,
                      step: 2,
                    }),
                  )
                }
              >
                <span>JavaUp 原文 · {item.chapter}</span>
                {item.title} ↗
              </button>
            ))}
          </div>
        )}
        <OralAnswer question={oral[0]} answer={oral[1]} label="展开参考回答" />
        {questions.length > 0 && <h4>题库里还会怎么问</h4>}
        <Questions items={questions} step={2} {...options} />
      </section>
      <section
        id={id + "-step-3"}
        className="lesson-step"
        aria-label={interviewLabel(sourced)}
      >
        <h3>
          <span>03</span>
          {interviewLabel(sourced)}
        </h3>
        {interviewLesson && (
          <div className="reading-foundation-links">
            <button
              type="button"
              onClick={() =>
                navigate(
                  linkedUrl(interviewLesson, {
                    origin: id,
                    study,
                    via: study ? id : null,
                    step: 3,
                    destinationStep: 3,
                  }),
                )
              }
            >
              <span>查看关联基础课的面试题与出处</span>
              {interviewLesson.title} ↗
            </button>
          </div>
        )}
        {interview && (
          <>
            <div className="interview-source">
              <span>面经转述 · {interview.topic}</span>
              <a href={interview.url} target="_blank" rel="noopener noreferrer">
                牛客 · {interview.title} ↗
              </a>
            </div>
            <OralAnswer
              question={interview.question}
              answer={interview.answer}
              label="查看答题思路"
            />
          </>
        )}
        {accounts.length > 0 && (
          <>
            <h4>面经原题 · 选一问看例解和出处</h4>
            <Questions items={accounts} step={3} {...options} />
          </>
        )}
        {sourced ? (
          <small>
            题目来自公开面经，场次与公司未经独立核实。参考回答由 Logos 编写。
          </small>
        ) : (
          followup
        )}
      </section>
      {example && (
        <details className="oral-answer">
          <summary>再想一步 · {example[0]}</summary>
          <p>{example[1]}</p>
        </details>
      )}
      {sourced && (
        <details className="extra-followup" open={resumeTransfer}>
          <summary>模拟追问 · 换个条件再答</summary>
          {followup}
        </details>
      )}
    </div>
  );
}
