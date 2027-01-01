# WMIC Implementation and Validation Plan

**Status:** Engineering plan v1.0 — proposed  
**Parent specification:** [META-INTELLIGENCE-CORE.md](META-INTELLIGENCE-CORE.md)  
**Observer component:** [OBSERVER-INTELLIGENCE-ENGINE.md](OBSERVER-INTELLIGENCE-ENGINE.md)

## 1. Delivery rule

Architecture documents are not working intelligence. No capability may be described as operational until source code, tests and execution evidence demonstrate it. Implement incrementally within the existing application and preserve current features.

## 2. Recommended software boundaries

Create a dependency-light domain layer before connecting UI, external models or storage:

- `src/intelligence/types/` — versioned request, claim, evidence, observation and decision types.
- `src/intelligence/epistemic/` — claim classification and provenance validation.
- `src/intelligence/observer/` — observation review and measurement-quality checks.
- `src/intelligence/systems/` — dependency and impact mapping.
- `src/intelligence/prediction/` — conditional scenario records, assumptions and later outcome comparison.
- `src/intelligence/adaptive/` — versioned correction proposals and audit events.
- `src/intelligence/integration/` — specialist findings and synthesis.
- `src/intelligence/policy/` — approval gates, privacy and safe-failure rules.

These are proposed module boundaries, not confirmed existing paths. Inspect the source tree and existing conventions before creating or moving implementation files.

## 3. Implementation sequence

1. Inspect the existing React/TypeScript source, application entry points, current state management, tests and build scripts.
2. Define TypeScript interfaces and runtime validation for the core records.
3. Implement deterministic claim classification and evidence/provenance validation.
4. Implement OIE observation checks and bounded review labels.
5. Add contradiction and alternative-explanation records without automatically resolving disputes.
6. Add decision records and human approval gates.
7. Add outcome and correction history.
8. Integrate specialist modules through versioned interfaces.
9. Add UI only after domain logic and tests are stable.
10. Evaluate against a documented dataset and publish limitations.

## 4. Required test coverage

- Unit tests for each classifier, validator and policy gate.
- Adversarial tests for fabricated citations, stale sources, contradictory evidence and unsupported certainty.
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
- calibration of confidence where a calibrated model is used;
- reproducibility of evaluation runs;
- policy-gate bypass rate (target: zero);
- privacy and security test outcomes;
- human reviewer agreement and documented disagreement;
- correction latency after confirmed errors;
- task success and real-world outcome measures.

Publish the dataset composition, test conditions, limitations and known failure modes. Do not claim universal or superhuman intelligence from benchmark performance.

## 6. Release gates

A module may advance only when:
- requirements and threat model are documented;
- tests pass in CI;
- independent review is recorded;
- privacy and security checks pass;
- failures and limitations are documented;
- human approval is obtained for controlled deployment.

Do not merge directly to the default branch without the established review and independent verification process. Do not deploy externally or incur paid costs as part of this documentation change.

## 7. Current status

This plan and its linked architecture specifications are documentation only. Runtime modules, interfaces, UI, tests and integrations remain to be built and verified.
