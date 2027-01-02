/**
 * Warmablon Knowledge Core — machine-readable record contract.
 * This module defines types and lightweight validation only; it performs no I/O.
 */

export const RECORD_TYPES = [
  "person", "identity", "concept", "character", "institution", "project",
  "repository", "document", "system", "research", "decision", "relationship", "event",
] as const;
export type RecordType = (typeof RECORD_TYPES)[number];

export const KNOWLEDGE_STATUSES = [
  "fact", "observation", "hypothesis", "assumption", "theory",
  "unknown", "interpretation", "opinion",
] as const;
export type KnowledgeStatus = (typeof KNOWLEDGE_STATUSES)[number];

export const IMPLEMENTATION_STATES = [
  "proposed", "defined", "designed", "in-progress", "implemented", "verified",
  "operational", "experimental", "deprecated", "retired",
] as const;
export type ImplementationState = (typeof IMPLEMENTATION_STATES)[number];

export const FOUNDATION_DOMAINS = [
  "identity", "knowledge", "science", "intelligence",
  "technology", "governance", "economics", "creativity",
] as const;
export type FoundationDomain = (typeof FOUNDATION_DOMAINS)[number];

export const SENSITIVITY_LEVELS = ["public", "internal", "confidential", "restricted"] as const;
export type SensitivityLevel = (typeof SENSITIVITY_LEVELS)[number];

export const RELATIONSHIP_TYPES = [
  "originated_by", "authored_by", "maintained_by", "governed_by", "part_of",
  "depends_on", "implements", "documents", "derived_from", "supersedes",
  "related_to", "operates_in", "integrates_with", "contradicts", "verified_by",
] as const;
export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export interface SourceReference {
  sourceId: string;
  sourceType: "repository" | "document" | "conversation" | "research" | "system" | "other";
  uri?: string;
  repository?: string;
  ref?: string;
  commitSha?: string;
  path?: string;
  retrievedAt: string;
  fingerprint?: string;
  note?: string;
}

export interface KnowledgeRelationship {
  type: RelationshipType;
  targetRecordId: string;
  sourceIds: string[];
  note?: string;
}

export interface KnowledgeVersion {
  version: number;
  fingerprint: string;
  recordedAt: string;
  changeNote: string;
}

export interface KnowledgeRecord {
  recordId: string;
  recordType: RecordType;
  canonicalName: string;
  aliases: string[];
  summary: string;
  primaryDomain: FoundationDomain;
  secondaryDomains: FoundationDomain[];
  knowledgeStatus: KnowledgeStatus;
  implementationState: ImplementationState;
  provenance: SourceReference[];
  relationships: KnowledgeRelationship[];
  ownerOrOriginator: string | null;
  permissions: string[];
  sensitivity: SensitivityLevel;
  confidence: string;
  limitations: string[];
  createdAt: string;
  updatedAt: string;
  version: number;
  fingerprint: string;
  versionHistory: KnowledgeVersion[];
  supersedes?: string[];
  supersededBy?: string[];
}

export interface ValidationIssue {
  path: string;
  message: string;
}

const isDate = (value: string): boolean => !Number.isNaN(Date.parse(value));
const nonEmpty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export function validateKnowledgeRecord(record: KnowledgeRecord): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const inSet = (value: string, allowed: readonly string[]) => allowed.includes(value);
  if (!inSet(record.recordType, RECORD_TYPES)) issues.push({ path: "recordType", message: "Unsupported record type." });
  if (!inSet(record.knowledgeStatus, KNOWLEDGE_STATUSES)) issues.push({ path: "knowledgeStatus", message: "Unsupported knowledge status." });
  if (!inSet(record.implementationState, IMPLEMENTATION_STATES)) issues.push({ path: "implementationState", message: "Unsupported implementation state." });
  if (!inSet(record.primaryDomain, FOUNDATION_DOMAINS)) issues.push({ path: "primaryDomain", message: "Unsupported primary domain." });
  if (!inSet(record.sensitivity, SENSITIVITY_LEVELS)) issues.push({ path: "sensitivity", message: "Unsupported sensitivity level." });
  record.secondaryDomains.forEach((domain, index) => {
    if (!inSet(domain, FOUNDATION_DOMAINS)) issues.push({ path: `secondaryDomains[${index}]`, message: "Unsupported domain." });
  });
  record.relationships.forEach((relationship, index) => {
    if (!inSet(relationship.type, RELATIONSHIP_TYPES)) issues.push({ path: `relationships[${index}].type`, message: "Unsupported relationship type." });
  });
  const required: Array<[string, unknown]> = [
    ["recordId", record.recordId],
    ["canonicalName", record.canonicalName],
    ["summary", record.summary],
    ["confidence", record.confidence],
    ["fingerprint", record.fingerprint],
  ];

  for (const [path, value] of required) {
    if (!nonEmpty(value)) issues.push({ path, message: "Must be a non-empty string." });
  }

  if (!isDate(record.createdAt)) issues.push({ path: "createdAt", message: "Must be a valid ISO date." });
  if (!isDate(record.updatedAt)) issues.push({ path: "updatedAt", message: "Must be a valid ISO date." });
  if (!Number.isInteger(record.version) || record.version < 1) {
    issues.push({ path: "version", message: "Must be a positive integer." });
  }
  if (record.provenance.length === 0) {
    issues.push({ path: "provenance", message: "At least one source reference is required." });
  }

  record.provenance.forEach((source, index) => {
    if (!nonEmpty(source.sourceId)) issues.push({ path: `provenance[${index}].sourceId`, message: "Source ID is required." });
    if (!isDate(source.retrievedAt)) issues.push({ path: `provenance[${index}].retrievedAt`, message: "Must be a valid ISO date." });
  });

  record.relationships.forEach((relationship, index) => {
    if (!nonEmpty(relationship.targetRecordId)) {
      issues.push({ path: `relationships[${index}].targetRecordId`, message: "Target record ID is required." });
    }
    if (relationship.sourceIds.length === 0) {
      issues.push({ path: `relationships[${index}].sourceIds`, message: "Relationship provenance is required." });
    }
  });

  return issues;
}
