import { cacheCards } from "./cache.mjs";
import { backendSystemsCards } from "./backend-systems.mjs";

export const systemsCards = [...cacheCards, ...backendSystemsCards];
