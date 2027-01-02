import {
  type KnowledgeRecord,
  type KnowledgeVersion,
  type ValidationIssue,
  validateKnowledgeRecord,
} from "./schema";

export type IngestResult =
  | { action: "inserted"; record: KnowledgeRecord }
  | { action: "updated"; record: KnowledgeRecord }
  | { action: "unchanged"; record: KnowledgeRecord }
  | { action: "rejected"; recordId: string; issues: ValidationIssue[] };

export interface SearchOptions {
  query?: string;
  recordType?: KnowledgeRecord["recordType"];
  domain?: KnowledgeRecord["primaryDomain"];
  knowledgeStatus?: KnowledgeRecord["knowledgeStatus"];
  implementationState?: KnowledgeRecord["implementationState"];
  sensitivity?: KnowledgeRecord["sensitivity"];
}

/**
 * Deterministic in-memory registry. Persistence adapters can be added separately.
 * Re-ingesting the same fingerprint is idempotent; changed fingerprints create a
 * new version while retaining a compact version-history entry.
 */
export class KnowledgeRegistry {
  private readonly records = new Map<string, KnowledgeRecord>();

  constructor(initialRecords: KnowledgeRecord[] = []) {
    for (const record of initialRecords) {
      const issues = validateKnowledgeRecord(record);
      if (issues.length > 0) {
        throw new Error(`Invalid seed record ${record.recordId}: ${issues.map((i) => i.path).join(", ")}`);
      }
      if (this.records.has(record.recordId)) {
        throw new Error(`Duplicate seed record ID: ${record.recordId}`);
      }
      this.records.set(record.recordId, structuredClone(record));
    }
  }

  get size(): number {
    return this.records.size;
  }

  get(recordId: string): KnowledgeRecord | undefined {
    const record = this.records.get(recordId);
    return record ? structuredClone(record) : undefined;
  }

  all(options: { includeRestricted?: boolean } = {}): KnowledgeRecord[] {
    return [...this.records.values()]
      .filter((record) => options.includeRestricted || record.sensitivity !== "restricted")
      .map((record) => structuredClone(record));
  }

  search(options: SearchOptions = {}): KnowledgeRecord[] {
    const query = options.query?.trim().toLocaleLowerCase();
    return this.all({ includeRestricted: false }).filter((record) => {
      if (options.recordType && record.recordType !== options.recordType) return false;
      if (options.domain && record.primaryDomain !== options.domain && !record.secondaryDomains.includes(options.domain)) return false;
      if (options.knowledgeStatus && record.knowledgeStatus !== options.knowledgeStatus) return false;
      if (options.implementationState && record.implementationState !== options.implementationState) return false;
      if (options.sensitivity && record.sensitivity !== options.sensitivity) return false;
      if (!query) return true;
      const searchable = [
        record.canonicalName, record.summary, ...record.aliases, ...record.limitations,
      ].join(" ").toLocaleLowerCase();
      return searchable.includes(query);
    });
  }

  related(recordId: string): Array<{ relationship: KnowledgeRecord["relationships"][number]; record: KnowledgeRecord }> {
    const source = this.records.get(recordId);
    if (!source) return [];
    return source.relationships.flatMap((relationship) => {
      const target = this.records.get(relationship.targetRecordId);
      if (!target || target.sensitivity === "restricted") return [];
      return [{ relationship: structuredClone(relationship), record: structuredClone(target) }];
    });
  }

  ingest(candidate: KnowledgeRecord, changeNote = "Source record refreshed"): IngestResult {
    const issues = validateKnowledgeRecord(candidate);
    if (issues.length > 0) return { action: "rejected", recordId: candidate.recordId, issues };

    const existing = this.records.get(candidate.recordId);
    if (!existing) {
      const inserted = structuredClone(candidate);
      this.records.set(inserted.recordId, inserted);
      return { action: "inserted", record: structuredClone(inserted) };
    }

    if (existing.fingerprint === candidate.fingerprint) {
      return { action: "unchanged", record: structuredClone(existing) };
    }

    const now = candidate.updatedAt;
    const historyEntry: KnowledgeVersion = {
      version: existing.version,
      fingerprint: existing.fingerprint,
      recordedAt: now,
      changeNote,
    };
    const updated: KnowledgeRecord = {
      ...structuredClone(candidate),
      createdAt: existing.createdAt,
      version: existing.version + 1,
      versionHistory: [...existing.versionHistory, historyEntry],
    };
    this.records.set(updated.recordId, updated);
    return { action: "updated", record: structuredClone(updated) };
  }

  validateRelationships(): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    for (const record of this.records.values()) {
      record.relationships.forEach((relationship, index) => {
        if (!this.records.has(relationship.targetRecordId)) {
          issues.push({
            path: `${record.recordId}.relationships[${index}]`,
            message: `Missing target record: ${relationship.targetRecordId}`,
          });
        }
      });
    }
    return issues;
  }
}
