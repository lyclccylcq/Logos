import java from "./java.mjs";
import jvm from "./jvm.mjs";
import concurrency from "./concurrency.mjs";
import python from "./python.mjs";
import networks from "./networks.mjs";
import database from "./database.mjs";
import spring from "./spring.mjs";
import redis from "./redis.mjs";
import kafka from "./kafka.mjs";
import distributed from "./distributed.mjs";
import engineering from "./engineering.mjs";
import android from "./android.mjs";
import llm from "./llm.mjs";
import inference from "./inference.mjs";
import rag from "./rag.mjs";
import agents from "./agents.mjs";
import safety from "./safety.mjs";
import frontier from "./frontier.mjs";
import coding from "./coding.mjs";
import systems from "./systems.mjs";
import review from "./review.mjs";

export const workedExamples = new Map([
  ...java,
  ...jvm,
  ...concurrency,
  ...python,
  ...networks,
  ...database,
  ...spring,
  ...redis,
  ...kafka,
  ...distributed,
  ...engineering,
  ...android,
  ...llm,
  ...inference,
  ...rag,
  ...agents,
  ...safety,
  ...frontier,
  ...coding,
  ...systems,
  ...review,
]);
