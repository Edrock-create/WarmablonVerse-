import type {
  EvidenceItem,
  Hypothesis,
  HypothesisAssessment,
  JudgmentRecord,
  JudgmentRequest,
} from './types';

const verified = (item: EvidenceItem) => item.status === 'verified';

function assessHypothesis(hypothesis: Hypothesis): HypothesisAssessment {
  const supporting = hypothesis.evidence.filter((item) => item.polarity === 'supports' && verified(item));
  const contradicting = hypothesis.evidence.filter((item) => item.polarity === 'contradicts' && verified(item));
  const contextual = hypothesis.evidence.filter((item) => item.polarity === 'contextual' && verified(item));
  const unverified = hypothesis.evidence.filter((item) => !verified(item));
  const missingInformation: string[] = [];

  if (hypothesis.evidence.length === 0) missingInformation.push('No evidence has been supplied.');
  if (!hypothesis.assumptions.length) missingInformation.push('Assumptions have not been documented.');
  if (!hypothesis.evidence.some((item) => item.polarity === 'contradicts')) {
    missingInformation.push('No disconfirming evidence has been recorded; absence of a challenge is not confirmation.');
  }
  if (unverified.length) missingInformation.push('Some evidence is unverified, disputed or outdated.');

  const hasSupport = supporting.length > 0;
  const hasConflict = contradicting.length > 0;
  const status = hasSupport && hasConflict
    ? 'conflicted'
    : hasSupport && missingInformation.length === 0
      ? 'supported'
      : hasSupport
        ? 'supported_with_limits'
        : hypothesis.evidence.length
          ? 'unverified'
          : 'insufficient_evidence';

  const rationale = [
    `Verified supporting items: ${supporting.length}.`,
    `Verified contradicting items: ${contradicting.length}.`,
    `Verified contextual items: ${contextual.length}.`,
    `Unverified, disputed or outdated items: ${unverified.length}.`,
    'Evidence counts are descriptive and are not a probability or proof of truth.',
  ];

  return {
    hypothesisId: hypothesis.id,
    supporting,
    contradicting,
    contextual,
    unverified,
    missingInformation,
    status,
    rationale,
  };
}

/**
 * WEJE v1 provides a transparent evidence-organisation and review gate.
 * It does not autonomously decide what is true or execute consequential actions.
 */
export function evaluateJudgment(request: JudgmentRequest): JudgmentRecord {
  const assessments = request.hypotheses.map(assessHypothesis);
  const supported = assessments.filter((item) => item.status === 'supported');
  const conflicted = assessments.filter((item) => item.status === 'conflicted');
  const unresolvedDisagreements = [
    ...conflicted.map((item) => `Hypothesis ${item.hypothesisId} has verified supporting and contradicting evidence.`),
    ...(supported.length > 1
      ? ['Multiple hypotheses currently meet the limited support criteria; comparative human review is required.']
      : []),
  ];

  return {
    requestId: request.id,
    engine: 'WEJE',
    architecture: 'WMC/WMIC',
    createdAt: new Date().toISOString(),
    assessments,
    unresolvedDisagreements,
    decision: 'human_review_required',
    limitations: [
      'This engine organises supplied evidence; it does not independently verify external sources.',
      'Evidence quality, relevance and independence require domain review.',
      'No hypothesis is declared universally true and no probability is inferred from evidence counts.',
      'This record is advisory and cannot authorise external, financial, legal, employment or safety-critical actions.',
    ],
  };
}

export function compareHypotheses(hypotheses: Hypothesis[]): HypothesisAssessment[] {
  return hypotheses.map(assessHypothesis);
}
