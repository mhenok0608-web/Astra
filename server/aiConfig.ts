/**
 * Centralized AI Engine Configuration for Astra Avatar & Tutor.
 * Change ASTRA_PRIMARY_MODEL (or set env ASTRA_MODEL) in ONE place to switch
 * the engine across FAST, MEDIUM, and DEEP without touching route handlers or UI.
 */

export type AstraModeKey = 'low' | 'medium' | 'high';

export const ASTRA_PRIMARY_MODEL =
  (typeof process !== 'undefined' && process.env?.ASTRA_MODEL?.trim()) || 'gemini-3.5-flash-lite';

export const ASTRA_RETRY_DELAY_429_MS = 2000;
export const ASTRA_MAX_RETRIES_429 = 1;
export const ASTRA_MAX_TIMEOUT_MS = 300_000; // 5 minutes maximum

export interface AstraModeProfile {
  key: AstraModeKey;
  label: string;
  title: string;
  /** Keep identical primary model across all modes; differentiate via persona, instructions & length */
  model: string;
  targetWordRange: string;
  maxHistoryMessages: number;
  maxHistoryCharsPerMessage: number;
  supportsThinkingLevel: boolean;
  thinkingLevel: 'low' | 'medium' | 'high';
}

export const ASTRA_MODE_CONFIG: Record<AstraModeKey, AstraModeProfile> = {
  low: {
    key: 'low',
    label: 'FAST',
    title: 'Rapid Tactical Coach',
    model: ASTRA_PRIMARY_MODEL,
    targetWordRange: '90–200 words',
    maxHistoryMessages: 4,
    maxHistoryCharsPerMessage: 220,
    supportsThinkingLevel: false,
    thinkingLevel: 'low',
  },
  medium: {
    key: 'medium',
    label: 'MEDIUM',
    title: 'Structured Learning Mentor',
    model: ASTRA_PRIMARY_MODEL,
    targetWordRange: '220–420 words',
    maxHistoryMessages: 6,
    maxHistoryCharsPerMessage: 280,
    supportsThinkingLevel: false,
    thinkingLevel: 'medium',
  },
  high: {
    key: 'high',
    label: 'DEEP',
    title: 'Strict Truth-Seeker',
    model: ASTRA_PRIMARY_MODEL,
    targetWordRange: '400–850 words (never truncate requested parts)',
    maxHistoryMessages: 6,
    maxHistoryCharsPerMessage: 320,
    supportsThinkingLevel: false,
    thinkingLevel: 'high',
  },
};

export function isRateLimitError(err: unknown): boolean {
  const anyErr = err as { status?: number; statusCode?: number; code?: string | number; message?: string } | null;
  const status = anyErr?.status ?? anyErr?.statusCode;
  if (status === 429) return true;
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('quota') ||
    /\b429\b/.test(lower)
  );
}
