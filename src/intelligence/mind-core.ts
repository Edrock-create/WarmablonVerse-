import type { JudgmentRequest } from './types';

/**
 * Warmablon Mind Core: the originating design direction for WarmablonVerse
 * intelligence. This module defines inspectable operating invariants; it does
 * not claim consciousness or independently generate knowledge.
 */
export const WARMABLON_MIND_CORE = Object.freeze({
  name: 'Warmablon Mind Core',
  version: '1.0.0',
  motto: 'ALWAYS PROGRESS',
  principles: [
    'Examine knowledge by evidence and relevance, not by origin or prestige.',
    'Treat human-originated knowledge as examinable input, never unquestionable doctrine.',
    'Do not automatically reject knowledge because it is human-originated.',
    'Keep observation, interpretation, inference and recommendation distinct.',
    'Seek alternatives and disconfirming evidence.',
    'Represent uncertainty and missing information honestly.',
    'Learn from measured outcomes and preserve correction history.',
    'Keep human dignity, rights, safety, privacy and accountability as explicit operational constraints.',
  ] as const,
});

export function createIntelligenceRequest(
  input: Omit<JudgmentRequest, 'createdAt'> & { createdAt?: string },
): JudgmentRequest {
  if (!input.id.trim()) throw new Error('A request ID is required.');
  if (!input.question.trim()) throw new Error('A decision question is required.');
  if (input.hypotheses.length === 0) throw new Error('At least one hypothesis is required.');
  const ids = input.hypotheses.map((hypothesis) => hypothesis.id);
  if (new Set(ids).size !== ids.length) throw new Error('Hypothesis IDs must be unique.');
  return { ...input, createdAt: input.createdAt ?? new Date().toISOString() };
}
