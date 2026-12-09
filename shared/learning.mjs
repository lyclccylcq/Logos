export const DAY = 86_400_000;

export const STAGES = {
  new: { title: "未开始", value: 0, tone: "neutral" },
  learning: { title: "学习中", value: 20, tone: "amber" },
  familiar: { title: "已熟悉", value: 45, tone: "blue" },
  understood: { title: "已理解", value: 72, tone: "indigo" },
  mastered: { title: "已掌握", value: 100, tone: "green" },
};

export const DIMENSIONS = {
  correctness: "技术正确性",
  completeness: "回答完整性",
  depth: "理解深度",
  terminology: "术语准确性",
  clarity: "逻辑清晰度",
  communication: "面试表达",
};

export const DIFFICULTIES = {
  basic: "基础",
  intermediate: "进阶",
  advanced: "深入",
};

export const INTERVIEW_MODES = {
  topic: {
    label: "专题面试",
    icon: "target",
    description: "聚焦一个主题，沿着原理与实现连续追问。",
  },
  comprehensive: {
    label: "综合面试",
    icon: "layers",
    description: "跨领域考查基础知识、工程判断和表达。",
  },
  weak: {
    label: "薄弱点面试",
    icon: "activity",
    description: "围绕近期失分和不确定的知识点展开。",
  },
  random: {
    label: "随机抽查",
    icon: "shuffle",
    description: "从题库随机取题，练习无准备作答。",
  },
  role: {
    label: "岗位面试",
    icon: "briefcase",
    description: "按目标岗位选择题目和追问方向。",
  },
};

export const ROLES = {
  backend: {
    label: "Java 后端开发",
    domains: [
      "java",
      "jvm",
      "concurrency",
      "database",
      "networks",
      "engineering",
      "algorithms",
      "os",
      "redis",
      "messaging",
      "distributed",
    ],
  },
  android: {
    label: "Android 开发",
    domains: ["android", "java", "concurrency", "networks"],
  },
  ai: {
    label: "AI 应用开发",
    domains: ["ai", "rag", "networks", "database", "engineering", "algorithms"],
  },
};

export function indexWorkspace(state) {
  const byId = (records) =>
    new Map(records.map((record) => [record.id, record]));
  const domains = byId(state.domains);
  const topics = byId(state.topics);
  const points = byId(state.points);
  const questions = byId(state.questions);
  return {
    domains,
    topics,
    points,
    questions,
    context(pointId) {
      const point = points.get(pointId);
      const topic = topics.get(point?.topicId);
      const domain = domains.get(topic?.domainId);
      return { point, topic, domain };
    },
  };
}

export function masteryFrom(attempts, now = Date.now()) {
  if (!attempts.length) return "new";
  const recent = attempts.slice(0, 5);
  const weights = [5, 3, 2, 1, 1];
  const effective = (attempt) => {
    if (attempt.mark === "unknown") return 0;
    const correctness = attempt.result?.scores?.correctness ?? attempt.score;
    return (
      Math.min(attempt.score, correctness + 12) -
      (attempt.mark === "uncertain" ? 12 : 0)
    );
  };
  const quality =
    recent.reduce(
      (sum, attempt, i) => sum + effective(attempt) * weights[i],
      0,
    ) / recent.reduce((sum, _, i) => sum + weights[i], 0);
  const strong = recent.filter(
    (attempt) => attempt.mark === "answered" && effective(attempt) >= 83,
  );
  const strongDays = new Set(
    strong.map((attempt) => Math.floor(attempt.at / DAY)),
  );
  const retentionDays = (now - recent[0].at) / DAY;

  if (
    quality >= 86 &&
    strongDays.size >= 2 &&
    (strong.length >= 3 || strong.some((attempt) => attempt.depth > 1)) &&
    retentionDays < 45
  ) {
    return "mastered";
  }
  if (quality >= 74 && retentionDays < 75) return "understood";
  if (quality >= 52 && retentionDays < 120) return "familiar";
  return "learning";
}

export function nextReview(attempts) {
  const last = attempts[0];
  if (!last) return null;
  if (
    last.mark === "unknown" ||
    (Number.isFinite(last.score) && last.score < 50)
  )
    return last.at + DAY / 3;
  if (
    !Number.isFinite(last.score) ||
    last.mark === "uncertain" ||
    last.score < 72
  )
    return last.at + DAY;
  const streak = attempts.findIndex(
    (attempt) => attempt.score < 78 || attempt.mark !== "answered",
  );
  const successes = streak === -1 ? attempts.length : streak;
  const intervals = [1, 3, 7, 14, 30];
  return last.at + intervals[Math.min(successes, intervals.length - 1)] * DAY;
}

export function learningStats(state, now = Date.now()) {
  const index = indexWorkspace(state);
  const attempts = [...state.attempts].sort((a, b) => b.at - a.at);
  const byPoint = new Map();
  const byQuestion = new Map();
  for (const attempt of attempts) {
    if (!byPoint.has(attempt.pointId)) byPoint.set(attempt.pointId, []);
    if (!byQuestion.has(attempt.questionId))
      byQuestion.set(attempt.questionId, []);
    byPoint.get(attempt.pointId).push(attempt);
    byQuestion.get(attempt.questionId).push(attempt);
  }

  const points = new Map();
  const domainStats = new Map(
    state.domains.map((domain) => [
      domain.id,
      { domain, total: 0, value: 0, assessed: 0 },
    ]),
  );
  let readiness = 0;
  let relevanceTotal = 0;
  let mastered = 0;
  for (const point of state.points) {
    const history = byPoint.get(point.id) || [];
    const latest = history[0];
    const assessed = history.filter((attempt) =>
      Number.isFinite(attempt.score),
    );
    let auto = history.length ? "learning" : "new";
    if (assessed.length && latest.mark !== "unknown") {
      auto = masteryFrom(assessed, now);
    }
    const manual = Boolean(STAGES[state.mastery[point.id]]);
    const stage = manual ? state.mastery[point.id] : auto;
    const value = STAGES[stage].value;
    const domain = index.context(point.id).domain;
    const aggregate = domainStats.get(domain?.id);
    if (aggregate) {
      aggregate.total += 1;
      aggregate.value += value;
      aggregate.assessed += latest ? 1 : 0;
    }
    const relevance = point.relevance || 2;
    const lastAssessment = assessed[0];
    const days = lastAssessment ? (now - lastAssessment.at) / DAY : 0;
    const retention = lastAssessment
      ? Math.max(0.55, 1 - Math.max(0, days - 7) / 125)
      : 1;
    readiness += value * relevance * retention;
    relevanceTotal += relevance;
    mastered += stage === "mastered" ? 1 : 0;
    points.set(point.id, {
      point,
      stage,
      auto,
      manual,
      latest,
      history,
      value,
    });
  }
  const domains = [...domainStats.values()].map((row) => ({
    ...row,
    percent: row.total ? Math.round(row.value / row.total) : 0,
  }));

  const weak = [...points.values()]
    .filter(
      ({ latest }) =>
        latest &&
        ((Number.isFinite(latest.score) && latest.score < 72) ||
          latest.mark !== "answered" ||
          latest.result?.incorrect?.length > 0),
    )
    .sort(
      (a, b) =>
        (a.latest.score ?? 50) - (b.latest.score ?? 50) ||
        b.latest.at - a.latest.at,
    );

  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  const due = [];
  const upcoming = [];
  const diagnostics = [];
  for (const question of state.questions) {
    const history = byQuestion.get(question.id) || [];
    const { point, topic, domain } = index.context(question.pointId);
    if (!point) continue;
    const last = history[0];
    const row = {
      question,
      point,
      topic,
      domain,
      last,
      nextAt: nextReview(history),
    };
    if (!last) {
      diagnostics.push({ ...row, reason: "首次诊断", priority: "diagnostic" });
      continue;
    }
    const needsWork =
      last.mark !== "answered" ||
      (Number.isFinite(last.score) && last.score < 64) ||
      last.result?.incorrect?.length > 0;
    const reason =
      last.mark === "unknown"
        ? "上次未答出"
        : last.mark === "uncertain"
          ? "上次标记不确定"
          : Number.isFinite(last.score) && last.score < 72
            ? "上次回答有缺漏"
            : needsWork
              ? "纠正上次的错误"
              : "按间隔巩固记忆";
    const answeredToday =
      new Date(last.at).toDateString() === new Date(now).toDateString();
    const dueNow =
      row.nextAt <= now || (row.nextAt <= endOfDay.getTime() && !answeredToday);
    const target = dueNow ? due : upcoming;
    const overdue = Math.max(0, (now - row.nextAt) / DAY);
    target.push({
      ...row,
      reason,
      priority: needsWork ? "high" : "normal",
      rank:
        (100 - (last.score ?? 60)) / 5 +
        (needsWork ? 25 : 0) +
        Math.min(12, overdue) +
        (point.relevance || 2) * 4,
    });
  }
  due.sort((a, b) => b.rank - a.rank || a.nextAt - b.nextAt);
  upcoming.sort((a, b) => a.nextAt - b.nextAt);
  diagnostics.sort(
    (a, b) =>
      b.point.relevance - a.point.relevance ||
      a.question.text.localeCompare(b.question.text, "zh-CN"),
  );

  const reviewedToday = attempts.filter(
    (attempt) =>
      attempt.kind === "review" &&
      new Date(attempt.at).toDateString() === new Date(now).toDateString(),
  );
  return {
    index,
    points,
    domains,
    weak,
    attempts,
    byQuestion,
    due,
    upcoming,
    diagnostics,
    reviewedToday,
    mastered,
    readiness: relevanceTotal ? Math.round(readiness / relevanceTotal) : 0,
  };
}

export function searchWorkspace(state, query) {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = (value) =>
    terms.every((term) => value.toLocaleLowerCase().includes(term));
  const index = indexWorkspace(state);
  const points = state.points.filter((point) => {
    const { domain, topic } = index.context(point.id);
    return matches(
      [point.title, point.summary, domain?.name, topic?.name].join(" "),
    );
  });
  const questions = state.questions.filter((question) => {
    const { point, domain, topic } = index.context(question.pointId);
    return matches(
      [question.text, point?.title, domain?.name, topic?.name].join(" "),
    );
  });
  return { points, questions };
}

export function assessmentScore(scores) {
  return Math.round(
    scores.correctness * 0.3 +
      scores.completeness * 0.25 +
      scores.depth * 0.18 +
      scores.terminology * 0.1 +
      scores.clarity * 0.1 +
      scores.communication * 0.07,
  );
}
