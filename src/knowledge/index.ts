export * from "./schema";
export * from "./registry";
export { KNOWLEDGE_CORE_SEED } from "./seed";

import { KnowledgeRegistry } from "./registry";
import { KNOWLEDGE_CORE_SEED } from "./seed";

/** Create an isolated registry populated with the reviewed core seed records. */
export function createKnowledgeCore(): KnowledgeRegistry {
  return new KnowledgeRegistry(KNOWLEDGE_CORE_SEED);
}
