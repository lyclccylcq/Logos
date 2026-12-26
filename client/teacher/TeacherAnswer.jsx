import { ReadingMarkdown } from "../reading/DeferredReading.jsx";

export function TeacherAnswer({ entry, prefix }) {
  return <ReadingMarkdown markdown={entry.answer} prefix={prefix + entry.id} />;
}
