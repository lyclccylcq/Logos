import java from "./java.mjs";
import concurrency from "./concurrency.mjs";
import git from "./git.mjs";
import redis from "./redis.mjs";
import kafka from "./kafka.mjs";
import distributed from "./distributed.mjs";
import android from "./android.mjs";
import llm from "./llm.mjs";
import inference from "./inference.mjs";
import agents from "./agents.mjs";
import frontier from "./frontier.mjs";

export const articlePractice = [
  ...java,
  ...concurrency,
  ...git,
  ...redis,
  ...kafka,
  ...distributed,
  ...android,
  ...llm,
  ...inference,
  ...agents,
  ...frontier,
];
