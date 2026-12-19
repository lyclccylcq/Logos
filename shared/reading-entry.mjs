const words = (text) => {
  const latin = text.toLowerCase().match(/[a-z][a-z0-9]+/g) || [];
  const han = text.match(/[\p{Script=Han}]{2,}/gu) || [];
  return [
    ...new Set([
      ...latin,
      ...han.flatMap((value) =>
        Array.from({ length: value.length - 1 }, (_, i) =>
          value.slice(i, i + 2),
        ),
      ),
    ]),
  ];
};
export function readingSubject(domainId) {
  return (
    { ai: "llm", messaging: "kafka", engineering: "git" }[domainId] || domainId
  );
}

export function relatedReading(point, catalog, domainId) {
  const query = words(point.title);
  const score = (text) =>
    query.reduce(
      (sum, word) =>
        sum + (text.toLowerCase().includes(word) ? word.length : 0),
      0,
    );
  const citations = (point.sources || []).filter(
    (item) => item.kind === "repository",
  );
  const sourceIds = new Set(citations.map((item) => item.id));
  const matching = catalog.sections
    .filter((row) => sourceIds.has(row.sourceId))
    .map((row) => {
      const overlaps = citations.some((cite) => {
        const match = cite.url?.match(/#L(\d+)(?:-L(\d+))?/);
        return (
          cite.id === row.sourceId &&
          match &&
          row.startLine <= Number(match[2] || match[1]) &&
          row.endLine >= Number(match[1])
        );
      });
      return { row, score: score(row.title) + (overlaps ? 30 : 0) };
    })
    .sort((a, b) => b.score - a.score || a.row.sequence - b.row.sequence);
  const primary = matching
    .filter((entry) => entry.score > 0)
    .slice(0, 1)
    .map((entry) => entry.row);
  // Original practice cards predate the full articles. Link by stable ID
  // without rewriting the learner's copy or inventing an upstream citation.
  if (!primary.length && domainId && point.id) {
    const lesson = catalog.sections.find(
      (row) => row.subjectId === domainId && row.practice?.id === point.id,
    );
    if (lesson) {
      const resolve = (keys, rows) =>
        keys.map((id) => rows.find((row) => row.id === id)).filter(Boolean);
      return {
        foundations: resolve(
          lesson.practice.foundations,
          catalog.foundations || [],
        ),
        primary: [lesson],
        implementation: resolve(
          lesson.practice.implementation,
          catalog.sections,
        ),
      };
    }
  }
  const mapped = readingSubject(domainId);
  const subjects = new Set(primary.map((row) => row.subjectId));
  if (mapped) subjects.add(mapped);
  const foundations = (catalog.foundations || [])
    .filter((row) => subjects.has(row.subjectId))
    .map((row) => ({
      row,
      score: score(row.title + " " + row.concepts.map((c) => c.term).join(" ")),
    }))
    .sort((a, b) => b.score - a.score || a.row.stage - b.row.stage)
    .slice(0, 2)
    .map((entry) => entry.row);
  const topics = new Set(primary.map((row) => row.topicId));
  const implementation = catalog.sections
    .filter(
      (row) =>
        !primary.some((item) => item.id === row.id) &&
        (topics.has(row.topicId) ||
          (sourceIds.has(row.sourceId) && score(row.title) > 1)) &&
        (row.codeBlocks > 0 ||
          row.notes?.some((note) => note.code) ||
          /边界|误区|实战|原理|实现|注意|问题/.test(row.title)),
    )
    .sort(
      (a, b) => b.codeBlocks - a.codeBlocks || score(b.title) - score(a.title),
    )
    .slice(0, 3);
  return { foundations, primary, implementation };
}
