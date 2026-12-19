import { isQuestion } from "../../shared/reading-tracks.mjs";
export const subjectUrl = (id, bank = false) =>
  (bank ? "bank" : "library") + "?subject=" + encodeURIComponent(id);
export const characters = (count) =>
  count >= 10000
    ? (count / 10000).toFixed(1) + " 万字符"
    : count.toLocaleString() + " 字符";

export const readingUrl = (item) =>
  (isQuestion(item) ? "bank/" : "library/") + item.id;
