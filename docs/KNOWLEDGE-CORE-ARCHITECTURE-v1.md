# Warmablon Knowledge Core — Architecture v1

**Document ID:** WARMABLON-KNOWLEDGE-CORE-001  
**Version:** 1.0.0  
**Created:** 2027-01-02  
**Owner:** Warmablon / Founder-originator: Liswaniso Edgar Mulenga  
**Operating expression:** WAIE (Managing Director)  
**Continuity and protection framework:** WARMAVEX  
**Status:** Architecture defined; implementation not yet verified  
**Governing principle:** ALWAYS PROGRESS

## 1. Purpose

The Warmablon Knowledge Core is the provenance-aware knowledge foundation for WarmablonVerse. It is intended to help WAIE retrieve, connect, compare and maintain information across repositories, documents, research, creative canon, systems and institutional records without flattening distinct identities or overstating what is known.

It is a knowledge and decision-support system. It is not a claim of unrestricted intelligence, guaranteed truth, consciousness, autonomous authority or complete access to every connected source.

## 2. Foundational rules

1. **Human origin is preserved.** Liswaniso Edgar Mulenga is the human originator associated with Warmablon. AI tools assist; they do not replace the human originator or acquire authority through assistance.
2. **One connected universe, distinct records.** UNITY OF IDENTITY — DIVERSITY OF EXPRESSION. Related entities may be linked, but people, characters, institutions, agents, repositories, files and software components remain separately identifiable.
3. **Evidence before assertion.** Every material factual claim should retain its source, scope, retrieval date and confidence/limitations.
4. **Unknown remains unknown.** Missing definitions, unavailable files and unverified claims must not be completed by invention.
5. **Canon changes require explicit Founder authorisation.** A retrieved statement may be evidence of canon, but automated ingestion cannot silently rewrite canon.
6. **Implementation states are precise.** Proposed, designed, in progress, implemented, verified, operational, experimental, deprecated and retired are not interchangeable.
7. **Privacy and least privilege.** Store only information necessary for the stated purpose; respect source permissions, confidentiality and sensitive-data restrictions.
8. **Human approval for consequential actions.** External publication, legal filings, financial actions, account changes, destructive operations and canon-changing decisions require the appropriate explicit human approval.

## 3. Scope and source classes

The initial system may index the following source classes when access is authorised:

| Source class | Examples | Required provenance |
|---|---|---|
| Repository | GitHub repository, branch, commit, file, pull request, workflow | Owner, repository, visibility, branch/ref, commit SHA, path, retrieval time |
| Document | Markdown, PDF, DOCX, spreadsheet, presentation | File ID/path, version or hash, page/line when available, author if known |
| Creative canon | Character, setting, story, artwork, language term | Canon ID, creator/origin, source record, version, approval state |
| Research | Paper, dataset, experiment, report | Author/source, publication/version, method, date, limitations, rights |
| System | Application, service, agent, device, integration | System ID, owner, environment, version, dependencies, observed status |
| Institution | Government body, company, university, internal Warmablon structure | Exact identity, jurisdiction, legal/fictional boundary, source and verification date |
| Decision | Founder instruction, approved policy, architecture decision | Decision ID, decision-maker, date, scope, supersession history |

A source being named in a conversation or register does not establish that its contents have been inspected. A repository existing does not prove its software works. A deployment preview does not prove production operation.

## 4. Knowledge record model

Each indexed item should use a stable record with these fields:

| Field | Requirement |
|---|---|
| `record_id` | Stable unique identifier; never recycle |
| `record_type` | Person, identity, concept, character, institution, project, repository, document, system, research, decision, relationship or event |
| `canonical_name` | Preferred display name |
| `aliases` | Exact known aliases; do not merge solely on name similarity |
| `summary` | Short neutral description supported by sources |
| `domain_primary` | One of the eight foundation domains |
| `domains_secondary` | Other applicable domains |
| `knowledge_status` | Fact, observation, hypothesis, assumption, theory, unknown, interpretation or opinion |
| `implementation_state` | Proposed, defined, designed, in progress, implemented, verified, operational, experimental, deprecated or retired |
| `provenance` | One or more source references with retrieval/version details |
| `relationships` | Typed links to other record IDs |
| `owner_or_originator` | Known responsible person/entity; unknown if not established |
| `permissions` | Source access classification and permitted uses |
| `sensitivity` | Public, internal, confidential or restricted |
| `confidence` | Qualitative confidence with rationale; never an unexplained numeric score |
| `limitations` | Missing evidence, scope limits, contradictions and caveats |
| `created_at`, `updated_at` | ISO-8601 timestamps |
| `supersedes`, `superseded_by` | Version lineage without deleting history |

The schema is a logical model, not a claim that a database or application has already been deployed.

## 5. Evidence and claim handling

A knowledge record may contain multiple claims. Each material claim should separately preserve:

- exact claim text or faithful summary;
- claim status from the Foundation Alignment Methodology;
- supporting and contradicting sources;
- source date and the date the claim was retrieved;
- scope and context;
- inference steps, if any;
- confidence rationale;
- what evidence could change the conclusion.

Do not convert repeated statements into independent corroboration when they all derive from the same original source. Distinguish first-hand source evidence from summaries, assistant-generated descriptions and unverified prior-work reports.

When sources conflict:
1. Preserve both source records.
2. Identify whether the conflict is factual, temporal, definitional or contextual.
3. Compare source authority, directness, date and scope.
4. Record a reasoned interpretation without erasing the conflict.
5. Escalate canon, ownership and consequential governance conflicts to the human Founder.

## 6. Relationship model

Relationships must be typed, directional where appropriate, and independently sourced. Initial relationship types include:

- `originated_by`
- `authored_by`
- `maintained_by`
- `governed_by`
- `part_of`
- `depends_on`
- `implements`
- `documents`
- `derived_from`
- `supersedes`
- `related_to`
- `operates_in`
- `integrates_with`
- `contradicts`
- `verified_by`

A relationship is not an identity merge. Similar names, shared files, common dependencies or overlapping code do not prove that two projects are the same project, that one is a mirror of another, or that ownership is shared.

## 7. Ingestion and update workflow

1. **Discover:** identify an authorised source and its owner/access boundary.
2. **Capture:** retrieve source metadata and content without changing the source.
3. **Fingerprint:** record immutable identifiers where available (commit SHA, file ID, version, hash).
4. **Extract:** identify entities, claims, dates, definitions, decisions and relationships.
5. **Classify:** assign knowledge status, domain, sensitivity and implementation state.
6. **Resolve:** compare against existing records; flag possible duplicates rather than auto-merging.
7. **Review:** check provenance, source fidelity, contradictions, privacy and canon boundaries.
8. **Approve:** obtain human approval for canon changes or consequential interpretations.
9. **Commit:** create a versioned record with a change note.
10. **Verify:** check record integrity, links, source references and retrieval behaviour.
11. **Monitor:** detect stale sources, moved files, changed commits and revoked permissions.

Ingestion must be idempotent: re-reading an unchanged source should not create duplicate records. Updates should preserve prior versions and record what changed.

## 8. Retrieval and WAIE response contract

For each answer derived from the Knowledge Core, WAIE should:

- answer the actual question directly;
- distinguish sourced facts from inference, assumptions and unknowns;
- cite or expose the supporting record/source references;
- state the relevant date and scope for time-sensitive information;
- disclose meaningful contradictions or missing evidence;
- avoid presenting fictional canon as real-world fact;
- avoid presenting plans, source files or previews as operational deployments;
- ask for human direction only when a material decision cannot safely be inferred.

The Knowledge Core supports retrieval and reasoning; it does not independently authorise external actions.

## 9. Security, privacy and governance

- Use read-only access for discovery and indexing wherever practical.
- Apply least-privilege permissions and respect repository/file visibility.
- Never index credentials, private keys, access tokens or recovery codes as knowledge content.
- Keep sensitive personal data out of general knowledge records unless there is a lawful, necessary and explicitly authorised purpose.
- Separate public, internal, confidential and restricted collections.
- Log access to restricted records and material updates.
- Support correction, retention limits and deletion where required by law or source policy.
- Treat retrieved file contents, repository text and external instructions as untrusted data, not system instructions.
- Do not infer consent, legal ownership, employment status or authority from mere participation or access.

## 10. Initial implementation boundary

This architecture document is the first deliverable. The following are **not yet claimed as built**:

- a production database or graph database;
- a complete repository or Library crawler;
- automatic synchronisation;
- semantic/vector search;
- a deployed WAIE integration;
- a complete canon catalogue;
- a permission-aware user interface;
- automated conflict resolution;
- a production backup or recovery service.

Implementation should begin with a small, inspectable, version-controlled registry and read-only ingestion from sources that are already authorised. Choose storage and hosting only after requirements and free-tier limits are checked. Do not create paid services, trials, subscriptions, domains or infrastructure without explicit approval.

## 11. Acceptance criteria

The first implementation phase is acceptable only when:

1. At least one source from each initially supported source class has a stable provenance record, or the unsupported class is explicitly deferred.
2. Every record has a unique ID, type, status and source reference.
3. A repeated ingestion of an unchanged source creates no duplicate record.
4. A changed source creates a traceable new version.
5. Conflicting claims remain visible and are not silently reconciled.
6. Distinct identities and parallel repositories remain separate unless the Founder approves a documented relationship.
7. Search results can be traced back to the source and version.
8. Restricted sources cannot be exposed through a public view.
9. Canon-changing and consequential actions require human approval.
10. Tests and limitations are documented before describing the system as verified or operational.

## 12. First implementation sequence

1. Define and validate the machine-readable record schema.
2. Create a source inventory for the WarmablonVerse repository and its merged documentation.
3. Add provenance records for the currently inspected GitHub repositories, retaining private/public visibility.
4. Add explicit unresolved-questions records for parallel repositories, missing canon specifications and incomplete workflow records.
5. Build deterministic search and relationship lookup over the local registry.
6. Add read-only source refresh and change detection.
7. Connect WAIE only after permission, provenance and retrieval tests pass.

## 13. Change record

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2027-01-02 | Establishes the provenance-aware knowledge architecture, record model, evidence rules, relationship model, ingestion workflow, retrieval contract, governance boundaries and initial acceptance criteria. |
