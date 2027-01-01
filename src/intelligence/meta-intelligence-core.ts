import { evaluateJudgment } from './emergent-judgment-engine';
import { reviewObservation } from './observer-intelligence-engine';
import type { JudgmentRequest, MetaIntelligenceReport, ObservationRecord } from './types';

/**
 * WMIC coordinates bounded deterministic review components and preserves the
 * human decision gate. It does not claim autonomous general intelligence.
 */
export function coordinateIntelligence(
  request: JudgmentRequest,
  observations: ObservationRecord[] = [],
): MetaIntelligenceReport {
  return {
    requestId: request.id,
    coordinator: 'WMIC',
    judgment: evaluateJudgment(request),
    observerReviews: observations.map(reviewObservation),
    humanApprovalRequired: true,
  };
}
