# WMIC, WMC and WEJE Implementation and Validation Plan

**Status:** Engineering plan v1.1 — proposed  
**Parent specification:** [META-INTELLIGENCE-CORE.md](META-INTELLIGENCE-CORE.md)  
**Observer component:** [OBSERVER-INTELLIGENCE-ENGINE.md](OBSERVER-INTELLIGENCE-ENGINE.md)

## 1. Delivery rule

Architecture documents are not working intelligence. No capability may be described as operational until source code, tests and execution evidence demonstrate it. Implement incrementally within the existing application and preserve current features.

WMC is the originating architecture; WMIC coordinates specialist reasoning; WEJE develops decision-quality capability; OIE reviews observations. Do not implement an inherited or hardcoded human Wisdom Core.

## 2. Recommended software boundaries

Inspect the source tree and existing conventions before creating files. Potential dependency-light boundaries include:
- `src/intelligence/types/` — versioned request, claim, evidence, observation and decision types.
- `src/intelligence/mind-core/` — WMC configuration, capability contracts and design invariants.
- `src/intelligence/epistemic/` — claim classification and provenance validation.
- `src/intelligence/observer/` — OIE observation review and measurement-quality checks.
- `src/intelligence/judgment/` — WEJE hypotheses, evaluation, decision records and outcome comparison.
- `src/intelligence/systems/` — dependency and impact mapping.
- `src/intelligence/prediction/` — conditional scenarios and assumption tracking.
- `src/intelligence/adaptive/` — versioned correction proposals and audit events.
- `src/intelligence/integration/` — specialist findings and synthesis.
- `src/intelligence/policy/` — approval gates, privacy and safe-failure rules.

These are proposed boundaries, not confirmed existing paths.

## 3. Implementation sequence

1. Inspect the existing React/TypeScript source, entry points, state management, tests and build scripts.
2. Define versioned TypeScript interfaces and runtime validation for core records.
3. Define WMC capability contracts and explicit non-inheritance rule for human wisdom doctrines.
4. Implement deterministic claim classification and evidence/provenance validation.
5. Implement OIE observation checks and bounded review labels.
6. Implement WEJE hypothesis comparison, disconfirming evidence and consequence records.
7. Add contradiction and alternative-explanation records without automatically resolving disputes.
8. Add decision records and human approval gates.
9. Add outcome and correction history.
10. Integrate specialist modules through versioned interfaces.
11. Add UI only after domain logic and tests are stable.
12. Evaluate against a documented dataset and publish limitations.

## 4. Required test coverage

- Unit tests for each classifier, validator and policy gate.
- Tests confirming human-originated knowledge is treated as examinable input, not automatically accepted or automatically rejected.
- Tests confirming no inherited/hardcoded Wisdom Core is a required dependency.
- Adversarial tests for fabricated citations, stale sources, contradictory evidence and unsupported certainty.
- Tests for alternative hypotheses and disconfirming evidence.
- Property tests for schema invariants and version compatibility where practical.
- Integration tests for module handoffs and audit-trail integrity.
- Privacy tests for minimisation, access control and redaction.
- Regression tests for existing application features.
- Human review tests for high-impact and irreversible actions.

## 5. Evaluation measures

Track measurable indicators without optimising for a single score:
- claim classification accuracy on a labelled evaluation set;
- provenance completeness;
- unsupported-claim and citation-error rate;
- contradiction detection precision and recall;
- hypothesis diversity and quality of disconfirming-evidence search;
- calibration of confidence where a calibrated model is used;
- reproducibility of evaluation runs;
- policy-gate bypass rate (target: zero);
- privacy and security test outcomes;
- human reviewer agreement and documented disagreement;
- correction latency after confirmed errors;
- task success and real-world outcome measures.

Publish dataset composition, test conditions, limitations and known failure modes. Do not claim universal or superhuman intelligence from benchmark performance.

## 6. Release gates

A module may advance only when:
- requirements and threat model are documented;
- tests pass in CI;
- independent review is recorded;
- privacy and security checks pass;
- failures and limitations are documented;
- human approval is obtained for controlled deployment.

Do not merge directly to the default branch without established review and independent verification. Do not deploy externally or incur paid costs as part of this documentation update.

## 7. Current status

This plan and its linked architecture specifications remain proposed. An initial source-level foundation has now been added under `src/intelligence/`: WMC operating invariants and request construction; shared evidence, observation and judgment types; WEJE evidence organisation and human-review records; OIE observation review; and WMIC orchestration across these components. These are deterministic review and coordination capabilities, not autonomous intelligence or external source verification. Persistence, UI and broader specialist connections remain future work. Per the current implementation direction, no additional test cycle is being initiated in this change.