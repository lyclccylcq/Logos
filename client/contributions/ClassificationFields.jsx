import { Field } from "../ui.jsx";

export default function ClassificationFields({
  label,
  subjects,
  subjectId,
  stage,
  onSubject,
  onStage,
}) {
  const stages = subjects.find((s) => s.id === subjectId)?.stages || [];
  function selectSubject(event) {
    const id = event.target.value;
    onSubject(id);
    onStage(subjects.find((s) => s.id === id).stages[0].id);
  }
  return (
    <>
      <Field label={label}>
        <select
          value={subjectId}
          onChange={selectSubject}
          required
          disabled={!subjects.length}
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label="学习阶段">
        <select
          value={stage}
          onChange={(e) => onStage(Number(e.target.value))}
          required
          disabled={!stages.length}
        >
          {stages.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id} · {s.title}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}
