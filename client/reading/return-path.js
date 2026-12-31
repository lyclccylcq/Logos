import { readingUrl } from "./format.js";

// Keep at most four nested reading destinations in the URL. Only catalog IDs,
// chapter/heading positions and flags can travel. Never include an attempt,
// note, external URL or an arbitrary route supplied by the query string.
const validId = (value) =>
  typeof value === "string" && /^read-[A-Za-z0-9_-]{1,140}$/.test(value);
const flags = ["try", "study", "exercise"];
function fields(params) {
  const clean = new URLSearchParams();
  for (const key of ["from", "via"])
    if (validId(params.get(key))) clean.set(key, params.get(key));
  for (const key of flags) if (params.get(key) === "1") clean.set(key, "1");
  for (const key of ["part", "at"])
    if (/^[1-9]\d{0,2}$/.test(params.get(key))) clean.set(key, params.get(key));
  if (/^[23]$/.test(params.get("step"))) clean.set("step", params.get("step"));
  return clean;
}

function trail(params) {
  try {
    const text = params.get("trail");
    if (!text || text.length > 3200) return [];
    const rows = JSON.parse(text);
    if (!Array.isArray(rows)) return [];
    return rows.slice(0, 4).map((entry) => {
      if (!Array.isArray(entry) || entry.length !== 2)
        throw new Error("Invalid entry");
      const [id, query] = entry;
      if (!validId(id) || typeof query !== "string")
        throw new Error("Invalid path");
      return [id, fields(new URLSearchParams(query)).toString()];
    });
  } catch {
    return [];
  }
}

function link(path, params, steps) {
  if (steps.length) params.set("trail", JSON.stringify(steps));
  return path + (params.size ? "?" + params : "");
}

export function linkedUrl(
  item,
  {
    origin,
    practice,
    heading,
    part,
    study,
    via,
    exercise,
    prerequisiteAt,
    step,
    destinationStep,
  } = {},
  hash = globalThis.location?.hash || "",
) {
  const query = new URLSearchParams();
  if (validId(origin)) query.set("from", origin);
  if (practice) query.set("try", "1");
  if (heading) query.set("focus", heading);
  if (/^[1-9]\d{0,2}$/.test(part)) query.set("part", part);
  if (study) query.set("study", "1");
  if (destinationStep === 2 || destinationStep === 3)
    query.set("step", String(destinationStep));
  if (validId(via)) query.set("via", via);

  const [path, raw] = hash.split("?");
  const current = new URLSearchParams(raw);
  const id = path.match(/^#\/(?:bank|library)\/(read-[\w-]+)$/)?.[1];
  const steps = trail(current);
  if (
    validId(id) &&
    id === origin &&
    id !== item.id &&
    (current.has("from") ||
      exercise ||
      prerequisiteAt !== undefined ||
      step === 2 ||
      step === 3)
  ) {
    const state = fields(current);
    // Opening or closing the original is local UI state. The query string
    // may still contain the initial mode when the reader goes to a lesson.
    if (path.startsWith("#/bank/")) {
      if (practice) state.set("try", "1");
      else state.delete("try");
      if (query.has("part")) state.set("part", query.get("part"));
      else state.delete("part");
    }
    if (step === 2 || step === 3) {
      state.set("step", String(step));
      state.delete("exercise");
      state.delete("at");
    }
    if (exercise) state.set("exercise", "1");
    // Save the lesson's own heading number, never text copied from the URL.
    // Subsequent prerequisites reuse this same origin and return frame.
    if (/^[1-9]\d{0,2}$/.test(prerequisiteAt)) state.set("at", prerequisiteAt);
    steps.unshift([id, state.toString()]);
  }
  return link(readingUrl(item), query, steps.slice(0, 4));
}

// The reader resolves the immediate destination from a real relationship
// first. A forged trail cannot change that destination.
export function backUrl(
  item,
  fallback,
  hash = globalThis.location?.hash || "",
) {
  const [last, ...rest] = trail(new URLSearchParams(hash.split("?")[1]));
  return last?.[0] === item.id
    ? link(readingUrl(item), new URLSearchParams(last[1]), rest)
    : linkedUrl(item, fallback, "");
}
