// One-based positions in the original pinned source.sectionIds, never the
// teaching order or a title match. Unreviewed legacy material stays archived.
const complements = {
  运行机制与工程案例: {
    "j-discovery": [4],
    "j-tracing": [5],
    "j-softbus-history": [2, 3, 4],
    "j-redis-incident": true,
    "j-redis-lock": true,
    "x-containers": [6, 8],
    "x-git-workflows": true,
    "j-git": [46, 47, 48, 49, 50],
    "hb-java": [72, 73, 141, 142, 143],
  },
  "分词、训练与推理优化": {
    "a-transformer": [5, 6],
    "a-optimization": true,
    "a-alignment": [6],
    "hb-transformer": [2, 3, 12],
    "a-inference": [2, 3, 4, 5],
    "a-system": [3],
    "a-coding": [1, 2, 3, 4, 5, 6, 7, 9, 10],
    "hb-interview": [91],
    "hb-llm": [57, 60, 61, 62],
  },
  "LangChain、LangGraph 与 A2A": {
    "hb-chain": [2, 3],
    "hb-graph": [2, 3, 4, 5, 6, 7, 8],
    "hb-llm": [3, 5, 7, 8, 44, 59],
    "hb-interview": [47],
  },
};
const fundamentals = new Set(
  `
 java-operators java-branches java-control java-arrays java-methods java-nesting java-list-storage java-cleanup
 llm-numbers llm-math llm-probability llm-neurons llm-gradient llm-schedule llm-normalization llm-rewards
 kafka-pulsar distributed-devices inference-paging inference-acceleration
 coding-shapes coding-heads coding-positions coding-cache coding-beam coding-lora coding-flops coding-tokenizer
 systems-parallel systems-compute
`
    .trim()
    .split(/\s+/),
);
export function supplementReason(row, source) {
  if (row.pending) return;
  if (source?.kind === "community") return "社区投稿";
  if (row.subjectId === "android" || row.sourceId?.startsWith("android-"))
    return "Android 专题";
  if (row.subjectId === "python") return "Python 专题";
  if (row.kind === "foundation" && fundamentals.has(row.file))
    return "入门基础与进阶原理";
  if (!source) return;
  for (const [reason, rules] of Object.entries(complements)) {
    const selected = rules[source.id];
    if (
      selected === true ||
      selected?.includes(source.sectionIds.indexOf(row.id) + 1)
    )
      return reason;
  }
}
