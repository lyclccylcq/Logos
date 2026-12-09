import registry from "./source-registry.json" with { type: "json" };

const documents = new Map([
  ...registry.documents.map((source) => [source.id, source]),
  ...registry.verification.map((source) => [source.id, source]),
]);

export function sourceReference(reference) {
  const [id, anchor] = reference.split("#");
  const source = documents.get(id);
  if (!source || (source.decision && source.decision !== "included"))
    throw new Error("Unapproved knowledge source: " + id);
  return {
    id,
    title: source.title,
    url: source.url + (anchor ? "#" + anchor : ""),
    kind: source.kind || "repository",
    ...(source.repository ? { repository: source.repository, commit: source.commit, path: source.path } : {}),
    checkedAt: "2026-12-09",
  };
}

export function card({
  id, topic, title, summary, body, why, example, pitfalls, q, answer,
  follow, refs, level = "intermediate", related = [], code = "", language = "text",
}) {
  const sources = refs.map(sourceReference);
  const checkpoints = why.map((text) => {
    const label = text.split("：")[0];
    return { label, terms: [label] };
  });
  return {
    point: {
      id, topicId: topic, title, summary, explanation: body,
      principles: why, example, code, language, misconceptions: pitfalls,
      relatedIds: related, relevance: 2, sources,
    },
    question: {
      id: "ig-q-" + id, pointId: id, text: q,
      reference: answer || [body, ...why, "例如：" + example].join("\n"),
      difficulty: level,
      hints: ["先说明“" + checkpoints[0].label + "”。", "再结合“" + checkpoints.at(-1).label + "”解释边界。"],
      checkpoints,
      followups: (typeof follow[0] === "string" ? [follow] : follow).map(([text, reference]) => ({
        text, reference, checkpoints: [],
      })),
    },
  };
}
