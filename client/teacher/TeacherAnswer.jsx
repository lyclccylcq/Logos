import ReadingMarkdown from "../reading/ReadingMarkdown.jsx";

export function TeacherAnswer({ entry, prefix }) {
  return <ReadingMarkdown markdown={entry.answer} prefix={prefix + entry.id} />;
}
