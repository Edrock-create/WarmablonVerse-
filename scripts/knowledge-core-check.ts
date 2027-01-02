import * as assert from "node:assert/strict";
import { createKnowledgeCore, KNOWLEDGE_CORE_SEED, KnowledgeRegistry } from "../src/knowledge";

const registry = createKnowledgeCore();

assert.equal(registry.size, 5, "seed registry should contain five distinct core records");
assert.equal(registry.get("WB-ID-PERSON-001")?.canonicalName, "Liswaniso Edgar Mulenga");
assert.equal(registry.search({ query: "Warmablon" }).length, 5);
assert.equal(registry.validateRelationships().length, 0, "all seeded relationship targets should exist");

const unchanged = registry.ingest(KNOWLEDGE_CORE_SEED[0]);
assert.equal(unchanged.action, "unchanged", "re-ingesting an unchanged record must be idempotent");

const original = registry.get("WB-ID-PERSON-001");
assert.ok(original);
const updated = registry.ingest({
  ...original,
  summary: "Human originator and thinker associated with the Warmablon identity and intellectual framework.",
  fingerprint: "test-change-v2",
  updatedAt: "2027-01-02T16:00:00.000Z",
}, "Self-test update");
assert.equal(updated.action, "updated");
if (updated.action === "updated") {
  assert.equal(updated.record.version, 2);
  assert.equal(updated.record.versionHistory.length, 1);
}

const rejected = registry.ingest({
  ...KNOWLEDGE_CORE_SEED[0],
  recordId: "",
});
assert.equal(rejected.action, "rejected", "invalid records must be rejected");

const restrictedRegistry = new KnowledgeRegistry([
  {
    ...KNOWLEDGE_CORE_SEED[0],
    recordId: "TEST-RESTRICTED-001",
    canonicalName: "Restricted test record",
    sensitivity: "restricted",
    relationships: [],
    fingerprint: "restricted-test",
  },
]);
assert.equal(restrictedRegistry.search({ query: "Restricted" }).length, 0, "restricted records must not appear in normal search");

console.log("Warmablon Knowledge Core checks passed.");
console.log("- Seed integrity and unique IDs");
console.log("- Relationship target integrity");
console.log("- Idempotent ingestion");
console.log("- Version history on changed source");
console.log("- Invalid record rejection");
console.log("- Restricted-record search exclusion");
