import { aiCards } from "./llm.mjs";
import { javaCards } from "./java.mjs";
import { systemsCards } from "./systems.mjs";
import registry from "./source-registry.json" with { type: "json" };

const cards = [...aiCards, ...javaCards, ...systemsCards];
export const repositoryKnowledgePack = {
  id: "repository-interview-core",
  version: "2026-12-09.1",
  title: "LLM / Agent 与 Java 面试知识",
  reviewedAt: registry.reviewedAt,
  repositories: registry.repositories,
  domains: [
    { id: "redis", name: "Redis 与缓存", description: "数据结构、持久化、缓存一致性与高可用。", icon: "database", tone: "green" },
    { id: "messaging", name: "Kafka 与消息系统", description: "日志存储、复制、消费进度与投递语义。", icon: "layers", tone: "amber" },
    { id: "distributed", name: "分布式系统", description: "注册发现、链路追踪、选举与一致性边界。", icon: "network", tone: "blue" },
  ],
  topics: [
    ["ig-ai-foundation", "ai", "Transformer 与模型基础"],
    ["ig-ai-inference", "ai", "推理、解码与量化"],
    ["ig-ai-training", "ai", "训练与微调"],
    ["ig-ai-alignment", "ai", "对齐与强化学习"],
    ["ig-ai-safety", "ai", "安全与模型评估"],
    ["ig-ai-frontier", "ai", "模型架构与长上下文"],
    ["ig-ai-coding", "ai", "算法实现与复杂度"],
    ["ig-ai-systems", "ai", "训练与服务系统设计"],
    ["ig-algo-problems", "algorithms", "面试算法与不变量"],
    ["ig-rag-pipeline", "rag", "文档、索引与检索"],
    ["ig-rag-evaluation", "rag", "RAG 评估与系统设计"],
    ["ig-java-basics", "java", "语言基础与对象语义"],
    ["ig-java-functional", "java", "Lambda、Stream 与 Optional"],
    ["ig-java-reflection", "java", "反射与注解"],
    ["ig-java-io", "java", "I/O 与序列化"],
    ["ig-jvm-memory", "jvm", "运行时内存与对象生命周期"],
    ["ig-concurrency", "concurrency", "原子操作、线程协作与生命周期"],
    ["ig-redis-data", "redis", "数据结构与访问模型"],
    ["ig-redis-state", "redis", "事务、持久化与内存"],
    ["ig-redis-cache", "redis", "缓存一致性与异常处理"],
    ["ig-redis-ha", "redis", "复制、集群与分布式锁"],
    ["ig-kafka-storage", "messaging", "分区、日志与吞吐"],
    ["ig-kafka-delivery", "messaging", "复制与消费可靠性"],
    ["ig-discovery", "distributed", "注册、发现与追踪"],
    ["ig-consensus", "distributed", "选举与多数派"],
    ["ig-git", "engineering", "Git 模型与协作"],
  ].map(([id, domainId, name]) => ({ id, domainId, name })),
  points: cards.map((entry) => entry.point),
  questions: cards.map((entry) => entry.question),
};
