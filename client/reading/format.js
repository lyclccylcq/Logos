export const subjectPath = (id) => "library?subject=" + id;
export const characters = (count) =>
  count >= 10000
    ? (count / 10000).toFixed(1) + " 万字符"
    : count.toLocaleString() + " 字符";
