import { isQuestion } from "../../shared/reading-tracks.mjs";
export const subjectUrl = (id, bank = false, area, chapter) => {
  const query = new URLSearchParams({ subject: id });
  if (area && !bank) query.set("area", area);
  if (chapter) query.set("chapter", chapter);
  return (bank ? "bank" : "library") + "?" + query;
};
export const characters = (count) =>
  count >= 10000
    ? (count / 10000).toFixed(1) + " 万字符"
    : count.toLocaleString() + " 字符";

export const readingUrl = (item) =>
  (isQuestion(item) ? "bank/" : "library/") + item.id;
