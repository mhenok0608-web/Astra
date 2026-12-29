import type {
  HandwritingLanguage,
  HandwritingSubmissionRecord,
  OpenHandwritingStudioDetail,
  WritingSkillSummary,
} from '../types/handwriting';

// Strictly isolated storage keys so Chinese and German writing histories never mix.
export const CHINESE_WRITING_STORAGE_KEY = 'writing_skill_history_chinese_v1';
export const GERMAN_WRITING_STORAGE_KEY = 'writing_skill_history_german_v1';

const MAX_RECORDS_PER_LANGUAGE = 200;

export function getWritingStorageKey(language: HandwritingLanguage): string {
  return language === 'chinese' ? CHINESE_WRITING_STORAGE_KEY : GERMAN_WRITING_STORAGE_KEY;
}

export function loadWritingHistory(language: HandwritingLanguage): HandwritingSubmissionRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getWritingStorageKey(language));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HandwritingSubmissionRecord =>
        Boolean(item && typeof item === 'object' && item.language === language && item.evaluation)
    );
  } catch {
    return [];
  }
}

export function saveWritingSubmission(
  record: HandwritingSubmissionRecord
): HandwritingSubmissionRecord[] {
  const current = loadWritingHistory(record.language);
  const next = [record, ...current].slice(0, MAX_RECORDS_PER_LANGUAGE);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getWritingStorageKey(record.language), JSON.stringify(next));
    } catch {
      // Ignore quota errors gracefully
    }
    window.dispatchEvent(
      new CustomEvent('handwriting-history:updated', {
        detail: { language: record.language, recordId: record.id },
      })
    );
  }
  return next;
}

export function markSubmissionLogged(
  language: HandwritingLanguage,
  recordId: string,
  patch: { loggedToBlackNotebook?: boolean; loggedToWeakPoints?: boolean }
): void {
  const current = loadWritingHistory(language);
  const next = current.map((item) =>
    item.id === recordId ? { ...item, ...patch } : item
  );
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getWritingStorageKey(language), JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
}

function avgOrNull(values: Array<number | null | undefined>): number | null {
  const nums = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (nums.length === 0) return null;
  return Math.round(nums.reduce((sum, n) => sum + n, 0) / nums.length);
}

/**
 * Computes strictly real, un-fabricated metrics from actual saved submissions.
 * Any metric that has not yet been genuinely assessed returns null (rendered as "Not Assessed").
 */
export function computeWritingSkillSummary(language: HandwritingLanguage): WritingSkillSummary {
  const records = loadWritingHistory(language);
  const totalCharactersWritten = records.reduce((s, r) => s + (r.characterCount || 0), 0);
  const totalWordsWritten = records.reduce((s, r) => s + (r.wordCount || 0), 0);
  const lastPracticedAt = records[0]?.createdAt ?? null;

  const averageLegibilityPct = avgOrNull(records.map((r) => r.evaluation.legibilityScore));
  const averageOverallPct = avgOrNull(records.map((r) => r.evaluation.overallScore));

  const recentMistakes = records
    .filter((r) => !r.evaluation.matchesTarget || (r.evaluation.issues && r.evaluation.issues.length > 0))
    .slice(0, 8)
    .map((r) => ({
      target: r.target,
      conceptTag: r.evaluation.mistakeSummary?.conceptTag ?? `${language}-${r.mode}-${r.target}`,
      issue: r.evaluation.issues[0] ?? 'Did not match target cleanly.',
      correction:
        r.evaluation.specificCorrections[0] ??
        r.evaluation.mistakeSummary?.simpleCorrection ??
        'Review guide carefully and rewrite.',
      date: r.createdAt.slice(0, 10),
    }));

  if (language === 'chinese') {
    const charStats = new Map<
      string,
      { target: string; pinyin?: string; attempts: number; misses: number; scores: number[] }
    >();
    let strokeCountChecked = 0;
    let strokeCountMatched = 0;
    let strokeOrderAssessedCount = 0;
    let strokeOrderCorrectCount = 0;

    for (const rec of records) {
      const cm = rec.evaluation.chineseMetrics;
      if (cm && cm.strokeCountMatch !== null) {
        strokeCountChecked += 1;
        if (cm.strokeCountMatch) strokeCountMatched += 1;
      }
      if (cm && (cm.strokeOrderStatus === 'correct' || cm.strokeOrderStatus === 'needs_correction')) {
        strokeOrderAssessedCount += 1;
        if (cm.strokeOrderStatus === 'correct') strokeOrderCorrectCount += 1;
      }

      const prev = charStats.get(rec.target) ?? {
        target: rec.target,
        pinyin: rec.pinyin,
        attempts: 0,
        misses: 0,
        scores: [],
      };
      prev.attempts += 1;
      if (!rec.evaluation.matchesTarget || cm?.strokeCountMatch === false || cm?.strokeOrderStatus === 'needs_correction') {
        prev.misses += 1;
      }
      if (typeof rec.evaluation.overallScore === 'number') {
        prev.scores.push(rec.evaluation.overallScore);
      }
      charStats.set(rec.target, prev);
    }

    const weakestCharacters = Array.from(charStats.values())
      .map((entry) => ({
        target: entry.target,
        pinyin: entry.pinyin,
        attempts: entry.attempts,
        misses: entry.misses,
        avgScore: avgOrNull(entry.scores),
      }))
      .sort((a, b) => {
        if (b.misses !== a.misses) return b.misses - a.misses;
        return (a.avgScore ?? 999) - (b.avgScore ?? 999);
      })
      .slice(0, 6);

    const charactersNeedingPractice = weakestCharacters
      .filter((c) => c.misses > 0 || (c.avgScore !== null && c.avgScore < 80))
      .map((c) => c.target);

    return {
      language: 'chinese',
      submissionCount: records.length,
      totalCharactersWritten,
      totalWordsWritten,
      lastPracticedAt,
      averageLegibilityPct,
      averageOverallPct,
      chinese: {
        characterAccuracyPct: avgOrNull(records.map((r) => r.evaluation.chineseMetrics?.characterAccuracy)),
        strokeCountAccuracyPct:
          strokeCountChecked > 0 ? Math.round((strokeCountMatched / strokeCountChecked) * 100) : null,
        strokeOrderAssessedCount,
        strokeOrderAccuracyPct:
          strokeOrderAssessedCount > 0
            ? Math.round((strokeOrderCorrectCount / strokeOrderAssessedCount) * 100)
            : null,
        weakestCharacters,
        charactersNeedingPractice,
      },
      recentMistakes,
    };
  }

  // German summary
  const wordStats = new Map<
    string,
    { target: string; attempts: number; misses: number; scores: number[] }
  >();
  const patternCounts = new Map<string, number>();

  for (const rec of records) {
    const gm = rec.evaluation.germanMetrics;
    if (gm?.weakPatterns) {
      for (const pat of gm.weakPatterns) {
        if (pat && pat.trim()) {
          patternCounts.set(pat.trim(), (patternCounts.get(pat.trim()) ?? 0) + 1);
        }
      }
    }
    const prev = wordStats.get(rec.target) ?? {
      target: rec.target,
      attempts: 0,
      misses: 0,
      scores: [],
    };
    prev.attempts += 1;
    if (!rec.evaluation.matchesTarget) prev.misses += 1;
    if (typeof rec.evaluation.overallScore === 'number') {
      prev.scores.push(rec.evaluation.overallScore);
    }
    wordStats.set(rec.target, prev);
  }

  const weakestWords = Array.from(wordStats.values())
    .map((entry) => ({
      target: entry.target,
      attempts: entry.attempts,
      misses: entry.misses,
      avgScore: avgOrNull(entry.scores),
    }))
    .sort((a, b) => {
      if (b.misses !== a.misses) return b.misses - a.misses;
      return (a.avgScore ?? 999) - (b.avgScore ?? 999);
    })
    .slice(0, 6);

  const weakPatterns = Array.from(patternCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([pat]) => pat);

  return {
    language: 'german',
    submissionCount: records.length,
    totalCharactersWritten,
    totalWordsWritten,
    lastPracticedAt,
    averageLegibilityPct,
    averageOverallPct,
    german: {
      umlautAccuracyPct: avgOrNull(records.map((r) => r.evaluation.germanMetrics?.umlautAccuracy)),
      eszettAccuracyPct: avgOrNull(records.map((r) => r.evaluation.germanMetrics?.eszettAccuracy)),
      capitalizationAccuracyPct: avgOrNull(
        records.map((r) => r.evaluation.germanMetrics?.capitalizationAccuracy)
      ),
      spellingAccuracyPct: avgOrNull(records.map((r) => r.evaluation.germanMetrics?.spellingAccuracy)),
      grammarScorePct: avgOrNull(records.map((r) => r.evaluation.germanMetrics?.grammarScore)),
      weakestWords,
      weakPatterns,
    },
    recentMistakes,
  };
}

export function buildWritingHistorySnapshotForAstra(): {
  chinese: WritingSkillSummary;
  german: WritingSkillSummary;
} {
  return {
    chinese: computeWritingSkillSummary('chinese'),
    german: computeWritingSkillSummary('german'),
  };
}

export function formatMetricPct(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? `${value}%` : 'Not Assessed';
}

export function openHandwritingStudio(detail: OpenHandwritingStudioDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('handwriting-studio:open', { detail }));
}
