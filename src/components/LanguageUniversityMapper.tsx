import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  Plus,
  Search,
  Target,
  X,
} from 'lucide-react';
import type {
  LangDashId,
  LangDashSimAttempt,
  LangDashTab,
} from '../types/languageDashboard';
import type { UniversityProfile } from '../types/foundation';
import { useFoundation } from '../context/FoundationContext';
import { REFERENCE_UNIVERSITIES } from '../data/universityCatalog';

interface LanguageUniversityMapperProps {
  langId: LangDashId;
  examLabel: string;
  targetIds: string[];
  onChangeTargets: (ids: string[]) => void;
  simAttempts: LangDashSimAttempt[];
  completedListeningCount: number;
  completedSpeakingCount: number;
  completedReadingCount: number;
  writingCount: number;
  onNavigateToTab: (tab: LangDashTab) => void;
}

function parseHskNumber(levelText?: string): number | null {
  if (!levelText) return null;
  const m = levelText.match(/HSK\s*([1-6])/i);
  return m ? Number(m[1]) : null;
}

function getRelevantRequirementBadge(
  uni: UniversityProfile,
  langId: LangDashId
): {
  status: 'verified' | 'conditional' | 'unavailable';
  headline: string;
  numericTarget?: number;
  scaleLabel?: string;
  recommendedNote?: string;
  secondaryNote?: string;
} {
  const reqText = uni.languageRequirements || '';
  const hasHskk = /hskk/i.test(reqText);

  if (langId === 'toefl') {
    if (typeof uni.toeflMinScore === 'number') {
      const detPart = typeof uni.detMinScore === 'number' ? ` · DET ${uni.detMinScore}+` : '';
      const ieltsPart = typeof uni.ieltsMinScore === 'number' ? ` · IELTS ${uni.ieltsMinScore}+` : '';
      return {
        status: 'verified',
        headline: `TOEFL iBT ${uni.toeflMinScore}+${detPart}${ieltsPart}`,
        numericTarget: uni.toeflMinScore,
        scaleLabel: '/ 120',
        recommendedNote: /preferred|competitive|recommended|strong/i.test(reqText)
          ? reqText.slice(0, 140)
          : undefined,
        secondaryNote: reqText ? reqText.slice(0, 180) : undefined,
      };
    }
    if (typeof uni.detMinScore === 'number') {
      return {
        status: 'verified',
        headline: `DET ${uni.detMinScore}+${typeof uni.ieltsMinScore === 'number' ? ` · IELTS ${uni.ieltsMinScore}+` : ''}`,
        numericTarget: uni.detMinScore,
        scaleLabel: '/ 160',
        secondaryNote: reqText ? reqText.slice(0, 180) : undefined,
      };
    }
    return {
      status: 'unavailable',
      headline: 'No TOEFL/DET numeric minimum listed',
      secondaryNote: reqText ? reqText.slice(0, 180) : 'Verify official admissions portal for current cycle.',
    };
  }

  if (langId === 'det') {
    if (typeof uni.detMinScore === 'number') {
      return {
        status: 'verified',
        headline: `DET ${uni.detMinScore}+${typeof uni.ieltsMinScore === 'number' ? ` · IELTS ${uni.ieltsMinScore}+` : ''}`,
        numericTarget: uni.detMinScore,
        scaleLabel: '/ 160',
        secondaryNote: reqText ? reqText.slice(0, 180) : undefined,
      };
    }
    if (typeof uni.ieltsMinScore === 'number') {
      return {
        status: 'conditional',
        headline: `IELTS ${uni.ieltsMinScore}+ (DET not listed)`,
        secondaryNote: reqText ? reqText.slice(0, 180) : undefined,
      };
    }
    return {
      status: 'unavailable',
      headline: 'No DET/IELTS numeric minimum listed',
      secondaryNote: reqText ? reqText.slice(0, 180) : 'Verify official admissions portal for current cycle.',
    };
  }

  if (langId === 'german') {
    if (uni.germanRequiredLevel) {
      const mentionsTestDaf = /testdaf/i.test(uni.germanRequiredLevel + ' ' + reqText);
      const mentionsDsh = /dsh/i.test(uni.germanRequiredLevel + ' ' + reqText);
      const tags = [mentionsTestDaf ? 'TestDaF 4×4' : null, mentionsDsh ? 'DSH-2' : null]
        .filter(Boolean)
        .join(' / ');
      return {
        status: 'verified',
        headline: `${uni.germanRequiredLevel}${tags ? ` · ${tags}` : ''}`,
        numericTarget: /c1|testdaf|dsh-2/i.test(uni.germanRequiredLevel + reqText) ? 80 : 65,
        scaleLabel: '% C1 benchmark',
        secondaryNote: reqText ? reqText.slice(0, 180) : undefined,
      };
    }
    if (/testdaf|dsh|german c1|telc c1/i.test(reqText)) {
      return {
        status: 'conditional',
        headline: 'Track-dependent German requirement',
        numericTarget: 80,
        scaleLabel: '% C1 benchmark',
        secondaryNote: reqText.slice(0, 180),
      };
    }
    return {
      status: 'unavailable',
      headline: 'No German certificate listed (may be English-taught)',
      secondaryNote: reqText ? reqText.slice(0, 180) : 'Check program language of instruction officially.',
    };
  }

  // HSK
  if (uni.hskRequiredLevel) {
    const hskNum = parseHskNumber(uni.hskRequiredLevel);
    const pctBench = hskNum ? Math.min(95, 45 + hskNum * 8) : 75;
    return {
      status: 'verified',
      headline: `${uni.hskRequiredLevel}${hasHskk ? ' + HSKK' : ' (HSKK not listed)'}`,
      numericTarget: pctBench,
      scaleLabel: `% HSK ${hskNum ?? '?'} pace`,
      recommendedNote: /preferred|strong|200\+|210/i.test(reqText) ? reqText.slice(0, 140) : undefined,
      secondaryNote: reqText ? reqText.slice(0, 180) : undefined,
    };
  }
  return {
    status: 'unavailable',
    headline: 'No HSK requirement listed (check English vs. Chinese track)',
    secondaryNote: reqText ? reqText.slice(0, 180) : 'Verify official admissions portal for HSK/HSKK rules.',
  };
}

function defaultTargetsFor(langId: LangDashId, pool: UniversityProfile[]): string[] {
  if (langId === 'german') {
    const ids = ['uni-tum', 'uni-rwth', 'uni-kit', 'uni-tuberlin'];
    return ids.filter((id) => pool.some((u) => u.id === id)).slice(0, 2);
  }
  if (langId === 'hsk') {
    const ids = ['uni-tsinghua', 'uni-pku', 'uni-sjtu', 'uni-fudan'];
    return ids.filter((id) => pool.some((u) => u.id === id)).slice(0, 2);
  }
  const withToefl = pool.filter((u) => typeof u.toeflMinScore === 'number' || typeof u.detMinScore === 'number');
  return withToefl.slice(0, 2).map((u) => u.id);
}

export const LanguageUniversityMapper: React.FC<LanguageUniversityMapperProps> = ({
  langId,
  examLabel,
  targetIds,
  onChangeTargets,
  simAttempts,
  completedListeningCount,
  completedSpeakingCount,
  completedReadingCount,
  writingCount,
  onNavigateToTab,
}) => {
  const { data } = useFoundation();
  const universities = data.universities;
  const directory = useMemo(
    () => (universities && universities.length > 0 ? universities : REFERENCE_UNIVERSITIES),
    [universities]
  );

  const [expanded, setExpanded] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');

  const effectiveTargetIds = useMemo(() => {
    const valid = targetIds.filter((id) => directory.some((u) => u.id === id));
    if (valid.length > 0) return valid;
    return defaultTargetsFor(langId, directory);
  }, [targetIds, directory, langId]);

  const selectedUniversities = useMemo(
    () =>
      effectiveTargetIds
        .map((id) => directory.find((u) => u.id === id))
        .filter((u): u is UniversityProfile => Boolean(u)),
    [effectiveTargetIds, directory]
  );

  const filteredMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const preferred = directory.filter((u) => {
      if (langId === 'german') return u.country === 'Germany' || Boolean(u.germanRequiredLevel);
      if (langId === 'hsk') return u.country === 'China' || Boolean(u.hskRequiredLevel);
      return true;
    });
    const source = q ? directory : preferred;
    return source
      .filter((u) => {
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          (u.specificCountry ?? u.country).toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q)
        );
      })
      .slice(0, 12);
  }, [directory, langId, query]);

  const latestSimPct = simAttempts[0]?.scorePct;

  // Real R/L/S/W practice percentages aggregated strictly from actual simAttempts
  const skillStats = useMemo(() => {
    const map: Record<'Reading' | 'Listening' | 'Speaking' | 'Writing', { correct: number; total: number }> = {
      Reading: { correct: 0, total: 0 },
      Listening: { correct: 0, total: 0 },
      Speaking: { correct: 0, total: 0 },
      Writing: { correct: 0, total: 0 },
    };
    for (const att of simAttempts) {
      for (const key of ['Reading', 'Listening', 'Speaking', 'Writing'] as const) {
        const entry = att.byCategory[key];
        if (entry) {
          map[key].correct += entry.correct;
          map[key].total += entry.total;
        }
      }
    }
    const counts = {
      Reading: completedReadingCount,
      Listening: completedListeningCount,
      Speaking: completedSpeakingCount,
      Writing: writingCount,
    };
    return (['Reading', 'Listening', 'Speaking', 'Writing'] as const).map((skill) => {
      const s = map[skill];
      const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : null;
      return { skill, pct, correct: s.correct, total: s.total, loggedCount: counts[skill] };
    });
  }, [simAttempts, completedReadingCount, completedListeningCount, completedSpeakingCount, writingCount]);

  const lowestSkill = useMemo(() => {
    const tested = skillStats.filter((s) => s.pct !== null) as Array<{
      skill: 'Reading' | 'Listening' | 'Speaking' | 'Writing';
      pct: number;
    }>;
    if (tested.length === 0) return null;
    return [...tested].sort((a, b) => a.pct - b.pct)[0];
  }, [skillStats]);

  const toggleTarget = (id: string) => {
    if (effectiveTargetIds.includes(id)) {
      if (effectiveTargetIds.length <= 1 && targetIds.length > 0) {
        onChangeTargets([]);
      } else {
        onChangeTargets(effectiveTargetIds.filter((x) => x !== id));
      }
      return;
    }
    onChangeTargets([...effectiveTargetIds, id].slice(0, 6));
  };

  const practiceEstimateFor = (lang: LangDashId, pct: number | undefined): string => {
    if (pct === undefined) return 'No sim yet';
    if (lang === 'toefl') return `~${Math.round((pct / 100) * 120)} / 120*`;
    if (lang === 'det') return `~${Math.round(10 + (pct / 100) * 150)} / 160*`;
    return `${pct}% sim accuracy`;
  };

  const computeGap = (uni: UniversityProfile): { label: string; isBelow: boolean } => {
    const req = getRelevantRequirementBadge(uni, langId);
    if (latestSimPct === undefined) {
      return { label: 'Take a timed sim to measure gap', isBelow: false };
    }
    if (req.status === 'unavailable' || req.numericTarget === undefined) {
      return { label: 'Verify target threshold officially', isBelow: false };
    }
    if (langId === 'toefl' && req.scaleLabel === '/ 120') {
      const est = Math.round((latestSimPct / 100) * 120);
      const diff = est - req.numericTarget;
      return diff >= 0
        ? { label: `+${diff} pts above est. min`, isBelow: false }
        : { label: `${Math.abs(diff)} pts below min (Est.)`, isBelow: true };
    }
    if (langId === 'det' && req.scaleLabel === '/ 160') {
      const est = Math.round(10 + (latestSimPct / 100) * 150);
      const diff = est - req.numericTarget;
      return diff >= 0
        ? { label: `+${diff} pts above est. min`, isBelow: false }
        : { label: `${Math.abs(diff)} pts below min (Est.)`, isBelow: true };
    }
    const diffPct = latestSimPct - req.numericTarget;
    return diffPct >= 0
      ? { label: `+${diffPct}% above practice bench`, isBelow: false }
      : { label: `${Math.abs(diffPct)}% below practice bench`, isBelow: true };
  };

  return (
    <section
      aria-label="University Target Score & Requirement Mapper"
      className="world-panel overflow-hidden"
    >
      {/* Compact Permanent Top Summary Bar */}
      <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--world-border)] shrink-0">
            <GraduationCap className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif-display text-sm font-semibold text-[var(--world-text)]">
                University Target Readiness
              </span>
              <span className="font-mono text-[11px] text-[var(--accent-secondary)]">
                {selectedUniversities.length} target{selectedUniversities.length === 1 ? '' : 's'} · {directory.length.toLocaleString()} directory
              </span>
            </div>
            <div className="text-[11px] text-[var(--world-text-muted)] truncate">
              {selectedUniversities.map((u) => u.name.split(' (')[0]).join(' · ')} — Latest {examLabel} practice:{' '}
              <strong className="text-[var(--world-text)]">{practiceEstimateFor(langId, latestSimPct)}</strong>
            </div>
          </div>
          {expanded ? (
            <ChevronDown className="w-4 h-4 text-[var(--world-text-soft)] shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[var(--world-text-soft)] shrink-0" />
          )}
        </button>

        {lowestSkill && lowestSkill.pct < 80 && (
          <button
            type="button"
            onClick={() => {
              if (lowestSkill.skill === 'Listening') onNavigateToTab('listening');
              else if (lowestSkill.skill === 'Speaking') onNavigateToTab('speaking');
              else if (lowestSkill.skill === 'Reading') onNavigateToTab('grammar');
              else onNavigateToTab('dashboard');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--accent-rose)]/45 bg-[var(--accent-rose-soft)] text-[11px] font-semibold text-[var(--accent-rose)] cursor-pointer shrink-0"
          >
            <Target className="w-3.5 h-3.5" />
            Prioritize {lowestSkill.skill} ({lowestSkill.pct}%)
          </button>
        )}
      </div>

      {expanded && (
        <div className="px-5 pb-5 pt-3 border-t border-[var(--world-border)] space-y-4">
          {/* Selected University Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {selectedUniversities.map((uni) => {
              const req = getRelevantRequirementBadge(uni, langId);
              const gap = computeGap(uni);
              return (
                <article
                  key={uni.id}
                  className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--world-text)] text-sm truncate">
                        {uni.name}
                      </div>
                      <div className="text-[11px] text-[var(--world-text-soft)]">
                        {uni.city} · {uni.specificCountry ?? uni.country}
                        {uni.applicationCycle ? ` · ${uni.applicationCycle}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleTarget(uni.id)}
                      aria-label={`Remove ${uni.name} from targets`}
                      className="p-1 rounded-md text-[var(--world-text-soft)] hover:text-[var(--accent-rose)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                        req.status === 'verified'
                          ? 'border-[var(--accent-sage)]/45 bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                          : req.status === 'conditional'
                          ? 'border-[var(--accent-brass)]/45 bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]'
                          : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-soft)]'
                      }`}
                    >
                      {req.status === 'verified'
                        ? 'Verified Minimum'
                        : req.status === 'conditional'
                        ? 'Route-Dependent'
                        : 'Not Listed / Verify'}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[var(--world-text)]">
                      {req.headline}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2">
                    <span className="text-[var(--world-text-muted)]">
                      Current practice: <strong className="text-[var(--world-text)] font-mono">{practiceEstimateFor(langId, latestSimPct)}</strong>
                    </span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        gap.isBelow ? 'text-[var(--accent-rose)]' : 'text-[var(--accent-sage)]'
                      }`}
                    >
                      {gap.label}
                    </span>
                  </div>

                  {req.recommendedNote && (
                    <div className="text-[11px] text-[var(--accent-secondary)] leading-relaxed">
                      <strong>Competitive / Recommended note:</strong> {req.recommendedNote}
                    </div>
                  )}

                  {req.secondaryNote && !req.recommendedNote && (
                    <p className="text-[11px] text-[var(--world-text-muted)] leading-relaxed">
                      {req.secondaryNote}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[var(--world-text-soft)] pt-1 border-t border-[var(--world-border)]">
                    <span>
                      Source verified: {uni.lastVerifiedDate ?? 'Check official site'}
                    </span>
                    {uni.officialAdmissionsUrl && (
                      <a
                        href={uni.officialAdmissionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                      >
                        Official Admissions <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* R / L / S / W Readiness Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {skillStats.map((s) => {
              const below = s.pct !== null && s.pct < 75;
              return (
                <div
                  key={s.skill}
                  className={`rounded-xl border p-3 space-y-1 ${
                    below
                      ? 'border-[var(--accent-rose)]/45 bg-[var(--accent-rose-soft)]'
                      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)]'
                  }`}
                >
                  <div className="text-[11px] font-medium text-[var(--world-text-soft)]">
                    {s.skill}
                  </div>
                  <div className="font-mono text-lg font-semibold tabular-nums text-[var(--world-text)]">
                    {s.pct !== null ? `${s.pct}%` : '—'}
                  </div>
                  <div className="text-[10px] text-[var(--world-text-muted)]">
                    {s.total > 0
                      ? `${s.correct}/${s.total} sim items`
                      : `${s.loggedCount} practice logged`}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Picker Toggle + Disclaimer */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-xs font-semibold text-[var(--accent-primary)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {pickerOpen ? 'Hide University Directory' : `Add / Edit Target Universities (${directory.length.toLocaleString()})`}
            </button>
            <span className="text-[10px] text-[var(--world-text-soft)]">
              *Practice estimates scale local simulation accuracy only and are never official exam scores.
            </span>
          </div>

          {pickerOpen && (
            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--world-text-soft)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search all ${directory.length.toLocaleString()} universities in your directory (name, country, city)…`}
                  className="world-input w-full pl-9 pr-3 py-2 text-xs rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto">
                {filteredMatches.map((uni) => {
                  const active = effectiveTargetIds.includes(uni.id);
                  const req = getRelevantRequirementBadge(uni, langId);
                  return (
                    <button
                      key={uni.id}
                      type="button"
                      onClick={() => toggleTarget(uni.id)}
                      className={`p-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--world-text)]'
                          : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)]'
                      }`}
                    >
                      <div className="font-semibold text-[var(--world-text)] truncate">{uni.name}</div>
                      <div className="text-[10px] text-[var(--world-text-soft)] truncate">
                        {uni.specificCountry ?? uni.country} · {req.headline}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
