import { questionBridges } from "../content/reading-library/bridges/index.mjs";
import { practicalBridges } from "./practical-interviews.mjs";
import { reviewPractice } from "../content/reading-library/review-practice.mjs";
import { workedExamples } from "../content/reading-library/worked/index.mjs";
import { workedParts } from "../content/reading-library/worked/parts.mjs";
import { handbookGuide } from "../content/foundations/handbook-guides.mjs";
import { articlePractice } from "../content/foundations/article-practice/index.mjs";
import { isQuestion } from "../shared/reading-tracks.mjs";

// Compile per installed catalog. A public-only reader must not see links,
// prompts or counts for an absent private source. Keep all editorial data
// on single-section responses, outside pinned documents and catalog caches.
export function studyLinks(catalog, available, sectionText) {
  const tutorials = new Set(catalog.foundations.map(({ id }) => id));
  const lessons = new Set(tutorials);
  const questions = new Map();
  const handbooks = new Map();
  const byArticle = new Map();
  const articles = new Map();
  const javaUp = new Map();
  const reading = new Map();
  for (const row of catalog.sections) {
    if (!available.has(row.sourceId)) continue;
    if (row.kind === "javaup" && tutorials.has(row.preparation.id)) {
      const course = row.preparation.id;
      if (!javaUp.has(course)) javaUp.set(course, []);
      javaUp.get(course).push(row.id);
    }
    if (!isQuestion(row)) reading.set(row.id, row);
    if (row.pending) continue;
    if (isQuestion(row)) questions.set(row.id, row);
    else lessons.add(row.id);
    const course = handbookGuide(row)?.foundationId;
    if (tutorials.has(course)) {
      if (!handbooks.has(course)) handbooks.set(course, []);
      handbooks.get(course).push(row.id);
    }
  }
  // A placeholder can point to a real lesson but must not masquerade as
  // another exercise or enter the recommended follow-up list.
  for (const [id, file, heading, prompt, answer, pitfall] of articlePractice) {
    const row = reading.get(id);
    const course = "read-foundation-" + file;
    if (!row || !tutorials.has(course)) continue;
    byArticle.set(id, {
      preparation: { id: course, heading },
      transfer:
        !row.pending && prompt ? [prompt, answer, pitfall, heading] : undefined,
    });
    if (!articles.has(course)) articles.set(course, []);
    articles.get(course).push(id);
  }
  const forward = new Map();
  const reverse = new Map();
  const relatedPractice = new Map();
  const targetsFor = (targets) =>
    targets
      .map(([file, heading]) => ({ id: "read-foundation-" + file, heading }))
      .filter((link) => tutorials.has(link.id));
  const add = (lesson, question, priority) => {
    if (!reverse.has(lesson)) reverse.set(lesson, []);
    reverse.get(lesson).push({ question, priority });
  };
  for (const [id, targets, prompt, check, more = []] of [
    ...questionBridges,
    ...practicalBridges,
  ]) {
    const question = questions.get(id);
    if (!question) continue;
    const primary = targetsFor(targets);
    if (!primary.length) continue;
    const extra = more.filter((link) => lessons.has(link));
    // The first account restarts numbering for round two. Match by source
    // order and withhold the attribution if the installed text has drifted.
    const rows = reviewPractice[id];
    const questionsInOrder = rows
      ? [...(sectionText?.(id) || "").matchAll(/^\d+\. (.+)$/gm)].map((match) =>
          match[1].trim(),
        )
      : [];
    const parts = rows?.map(([label, targets, prompt, check], i) => {
      const primary = targetsFor(targets);
      const original =
        questionsInOrder.length === rows.length
          ? questionsInOrder[i]
          : undefined;
      for (const link of primary) {
        if (!relatedPractice.has(link.id)) relatedPractice.set(link.id, []);
        relatedPractice.get(link.id).push({ id, part: i + 1, label, original });
      }
      return {
        label,
        original,
        primary,
        prompt,
        check,
        worked: workedParts[id]?.[i],
      };
    });
    forward.set(id, {
      primary,
      prompt,
      check,
      extra,
      parts,
      worked: workedExamples.get(id),
    });
    primary.forEach((link, i) => add(link.id, question, i));
    extra.forEach((link) => add(link, question, 2));
  }
  const related = new Map();
  for (const [id, entries] of reverse) {
    entries.sort(
      (a, b) =>
        a.priority - b.priority || a.question.position - b.question.position,
    );
    related.set(
      id,
      entries.map(({ question }) => question.id),
    );
  }
  return {
    forward,
    related,
    relatedPractice,
    handbooks,
    byArticle,
    articles,
    javaUp,
  };
}
