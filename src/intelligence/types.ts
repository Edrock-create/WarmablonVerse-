export type EvidencePolarity = 'supports' | 'contradicts' | 'contextual';
export type EvidenceStatus = 'verified' | 'unverified' | 'disputed' | 'outdated';
export type JudgmentStatus = 'supported' | 'supported_with_limits' | 'conflicted' | 'unverified' | 'insufficient_evidence';

export interface EvidenceItem {
  id: string;
  description: string;
  source: string;
  polarity: EvidencePolarity;
  status: EvidenceStatus;
  observedAt?: string;
  limitations?: string[];
}

export interface Hypothesis {
  id: string;
  statement: string;
  evidence: EvidenceItem[];
  assumptions: string[];
}

export interface JudgmentRequest {
  id: string;
  question: string;
  hypotheses: Hypothesis[];
  constraints?: string[];
  createdAt: string;
}

export interface HypothesisAssessment {
  hypothesisId: string;
  supporting: EvidenceItem[];
  contradicting: EvidenceItem[];
  contextual: EvidenceItem[];
  unverified: EvidenceItem[];
  missingInformation: string[];
  status: JudgmentStatus;
  rationale: string[];
}

export interface JudgmentRecord {
  requestId: string;
  engine: 'WEJE';
  architecture: 'WMC/WMIC';
  createdAt: string;
  assessments: HypothesisAssessment[];
  unresolvedDisagreements: string[];
  decision: 'no_recommendation' | 'human_review_required';
  limitations: string[];
}

export type ObservationReviewStatus = 'supported' | 'supported_with_limits' | 'unverified' | 'outdated' | 'conflicted' | 'out_of_scope';

export interface ObservationRecord {
  id: string;
  observerType: 'human' | 'instrument' | 'software' | 'experimental_apparatus' | 'other';
  target: string;
  method: string;
  recordedAt: string;
  units?: string;
  calibrationReference?: string;
  provenance?: string;
  interpretation?: string;
  statedConclusion?: string;
  limitations?: string[];
  hasIndependentReplication?: boolean;
  hasConflictingEvidence?: boolean;
  privacyReviewed?: boolean;
}

export interface ObservationReview {
  observationId: string;
  status: ObservationReviewStatus;
  findings: string[];
  requiredFollowUp: string[];
  reviewedAt: string;
}

export interface MetaIntelligenceReport {
  requestId: string;
  coordinator: 'WMIC';
  judgment: import('./types').JudgmentRecord;
  observerReviews: ObservationReview[];
  humanApprovalRequired: true;
}
