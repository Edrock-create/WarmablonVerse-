# Warmablon Knowledge Core — Implementation v1

**Status:** Initial deterministic registry implemented in source; automated self-check added. Persistence, external ingestion and UI remain unimplemented.

## Implemented files

- `src/knowledge/schema.ts` — typed record contract, controlled vocabularies and validation.
- `src/knowledge/registry.ts` — in-memory registry, deterministic search, relationship lookup, idempotent ingestion and version history.
- `src/knowledge/seed.ts` — five initial identity/system/project records with GitHub provenance.
- `src/knowledge/index.ts` — public module entry point.
- `scripts/knowledge-core-check.ts` — executable integrity and behaviour checks.

## Initial seed records

1. `WB-ID-PERSON-001` — Liswaniso Edgar Mulenga.
2. `WB-ID-IDENTITY-001` — Warmablon.
3. `WB-PROJECT-001` — WarmablonVerse.
4. `WB-AGENT-WAIE-001` — WAIE.
5. `WB-SYSTEM-WARMAVEX-001` — WARMAVEX.

The records intentionally distinguish established role/identity statements from runtime implementation. WAIE and WARMAVEX are not marked as fully operational software.

## Behaviour

- Duplicate seed IDs are rejected at registry construction.
- Every record requires provenance.
- Search excludes restricted records by default.
- Relationship targets can be checked for missing records.
- Re-ingesting the same fingerprint is idempotent.
- Changed fingerprints increment the version and preserve the prior fingerprint in version history.
- Invalid records are rejected with field-level issues.

## Current limitations

- Registry storage is in memory only; restart persistence is not provided.
- Seed provenance is limited to the inspected repository methodology document and commit.
- No GitHub crawler, Library connector, vector database, browser UI, WAIE agent integration or automatic synchronisation is included.
- Source refresh, permission revocation and audit logging need later implementation.
- This is an initial foundation, not a complete knowledge graph or production service.

## Verification

Run:

```bash
npm run knowledge:check
npm run lint
npm run build
```

Record exact results from the actual execution environment before calling the implementation verified.
