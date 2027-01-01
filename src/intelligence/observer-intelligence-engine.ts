import type { ObservationRecord, ObservationReview } from './types';

/** OIE reviews the supplied observation record; it does not validate reality or raw data. */
export function reviewObservation(observation: ObservationRecord): ObservationReview {
  const findings: string[] = [];
  const requiredFollowUp: string[] = [];

  if (!observation.method.trim()) requiredFollowUp.push('Document the observation method.');
  if (!observation.provenance?.trim()) requiredFollowUp.push('Record evidence provenance.');
  if (observation.observerType === 'instrument' && !observation.calibrationReference) {
    requiredFollowUp.push('Provide instrument calibration or state why calibration is not applicable.');
  }
  if (!observation.units) findings.push('Units are not specified; confirm whether the observation is unitless.');
  if (!observation.interpretation) findings.push('No interpretation is recorded; avoid inferring one from raw observation alone.');
  if (observation.hasIndependentReplication === false) findings.push('Independent replication has not been established.');
  if (observation.hasConflictingEvidence) findings.push('Conflicting evidence is reported and must remain visible.');
  if (observation.privacyReviewed === false) requiredFollowUp.push('Complete privacy and permission review before further processing.');

  const status = observation.hasConflictingEvidence
    ? 'conflicted'
    : requiredFollowUp.length
      ? 'unverified'
      : observation.hasIndependentReplication === false
        ? 'supported_with_limits'
        : 'supported';

  return {
    observationId: observation.id,
    status,
    findings,
    requiredFollowUp,
    reviewedAt: new Date().toISOString(),
  };
}
