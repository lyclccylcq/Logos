import { coreCards } from "./llm-core.mjs";
import { trainingCards } from "./llm-training.mjs";
import { applicationCards } from "./llm-apps.mjs";
import { modelSystemsCards } from "./llm-systems.mjs";
import { codingCards } from "./llm-coding.mjs";

export const aiCards = [...coreCards, ...trainingCards, ...applicationCards, ...modelSystemsCards, ...codingCards];
