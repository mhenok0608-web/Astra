import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import type {
  LangDashMistakeEntry,
  LangDashSimAttempt,
} from '../types/languageDashboard';
import { safeFetchJson } from '../utils/safeApiClient';

interface GeneratedDrillQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  hints: string[];
  explanation: string;
  errorCategory: string;
}

interface LanguageMistakesPanelProps {
  mistakes: LangDashMistakeEntry[];
  simAttempts: LangDashSimAttempt[];
  firstSimPct?: number;
  examLabel?: string;
  levelLabel?: string;
  onLogMistake?: (entry: {
    category: LangDashMistakeEntry['category'];
    source: string;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    explanation: string;
    options?: string[];
  }) => void;
  onToggleResolved: (id: string) => void;
  onRetestComplete: (mistakeId: string, correct: boolean) => void;
}

function normalizeErrorCategory(raw: string): LangDashMistakeEntry['category'] {
  const lower = raw.toLowerCase();
  if (lower.includes('listen')) return 'Listening';
  if (lower.includes('read')) return 'Reading';
  if (lower.includes('write') || lower.includes('essay')) return 'Writing';
  if (lower.includes('speak')) return 'Speaking';
  if (lower.includes('syntax') || lower.includes('order')) return 'Syntax';
  if (lower.includes('vocab') || lower.includes('word')) return 'Vocabulary';
  return 'Grammar';
}

export const LanguageMistakesPanel: React.FC<LanguageMistakesPanelProps> = ({
  mistakes,
  simAttempts,
  firstSimPct,
  examLabel,
  levelLabel,
  onLogMistake,
  onToggleResolved,
  onRetestComplete,
}) => {
  const [catFilter, setCatFilter] = useState<string>('All');
  const [retestOpen, setRetestOpen] = useState(false);
  const [retestIdx, setRetestIdx] = useState(0);
  const [retestChoice, setRetestChoice] = useState<number | null>(null);
  const [retestChecked, setRetestChecked] = useState(false);
  const [retestOutcome, setRetestOutcome] = useState<{
    correct: boolean;
    nextStreak: number;
    prompt: string;
    explanation: string;
  } | null>(null);
  const [generatingDrill, setGeneratingDrill] = useState(false);
  const [drillError, setDrillError] = useState<string | null>(null);
  const [generatedDrills, setGeneratedDrills] = useState<GeneratedDrillQuestion[]>([]);
  const [drillChoices, setDrillChoices] = useState<Record<string, number>>({});
  const [drillChecked, setDrillChecked] = useState<Record<string, boolean>>({});

  const openMistakes = useMemo(() => mistakes.filter((m) => !m.resolved), [mistakes]);
  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    mistakes.forEach((m) => set.add(m.category));
    return Array.from(set);
  }, [mistakes]);

  const filtered = useMemo(
    () => (catFilter === 'All' ? mistakes : mistakes.filter((m) => m.category === catFilter)),
    [mistakes, catFilter]
  );

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      Vocabulary: 0,
      Grammar: 0,
      Listening: 0,
      Writing: 0,
      Reading: 0,
      Syntax: 0,
      Speaking: 0,
    };
    mistakes.forEach((m) => {
      map[m.category] = (map[m.category] ?? 0) + Math.max(1, m.repeatCount);
    });
    return Object.entries(map).filter(([, c]) => c > 0);
  }, [mistakes]);

  const maxCatCount = Math.max(1, ...categoryCounts.map(([, c]) => c));
  const weakestCategoryLabel = useMemo(() => {
    if (catFilter !== 'All') return catFilter;
    if (categoryCounts.length === 0) return 'Core grammar & vocabulary';
    const sorted = [...categoryCounts].sort((a, b) => b[1] - a[1]);
    return sorted[0][0];
  }, [catFilter, categoryCounts]);

  const handleGenerateTargetedDrill = async () => {
    setGeneratingDrill(true);
    setDrillError(null);
    try {
      const res = await safeFetchJson<{ questions?: GeneratedDrillQuestion[] }>(
        '/api/language/generate-practice',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: examLabel ?? 'Academic Language Exam',
            levelLabel: levelLabel ?? 'Intermediate',
            focusTopic: weakestCategoryLabel,
            count: 3,
          }),
        },
        { timeoutMs: 32000, maxRetries: 0, serviceLabel: 'Targeted revision generator' }
      );
      if (res.ok && Array.isArray(res.data?.questions) && res.data.questions.length > 0) {
        setGeneratedDrills(res.data.questions);
        setDrillChoices({});
        setDrillChecked({});
      } else {
        setDrillError(res.error || 'Could not generate revision questions right now. Retry or use Retest Weak Points.');
      }
    } catch {
      setDrillError('Targeted revision service could not be reached. Local Black Notebook retesting remains available.');
    } finally {
      setGeneratingDrill(false);
    }
  };
  const currentSimPct = simAttempts[0]?.scorePct;
  const repeatedCount = mistakes.filter((m) => m.repeatCount >= 2).length;
  const resolvedCount = mistakes.length - openMistakes.length;

  const notebookMasteryStatus = useMemo(() => {
    if (mistakes.length === 0 && simAttempts.length === 0) {
      return { label: 'Not Started', color: 'var(--world-text-soft)', bg: 'var(--world-surface-soft)' };
    }
    const openRatio = mistakes.length > 0 ? openMistakes.length / mistakes.length : 0;
    const latestSim = simAttempts[0]?.scorePct;
    if (openMistakes.length === 0 && latestSim !== undefined && latestSim >= 90 && simAttempts.length >= 2) {
      return { label: 'Mastered', color: 'var(--accent-sage)', bg: 'var(--accent-sage-soft)' };
    }
    if (openRatio <= 0.2 && (latestSim === undefined || latestSim >= 75)) {
      return { label: 'Proficient', color: 'var(--accent-primary)', bg: 'var(--accent-primary-soft)' };
    }
    if (repeatedCount >= 2 || (latestSim !== undefined && latestSim < 50)) {
      return { label: 'Needs Revision', color: 'var(--accent-rose)', bg: 'var(--accent-rose-soft)' };
    }
    if (resolvedCount > 0 || simAttempts.length > 0) {
      return { label: 'Practicing', color: 'var(--accent-brass)', bg: 'var(--accent-brass-soft)' };
    }
    return { label: 'Learning', color: 'var(--accent-sky)', bg: 'var(--accent-sky-soft)' };
  }, [mistakes.length, openMistakes.length, repeatedCount, resolvedCount, simAttempts]);

  const retestPool = useMemo(
    () => openMistakes.filter((m) => m.options && m.options.length >= 2),
    [openMistakes]
  );
  const safeRetestIdx = retestPool.length > 0 ? retestIdx % retestPool.length : 0;
  const activeRetest = retestPool[safeRetestIdx];

  const trendPoints = useMemo(() => {
    const chrono = [...simAttempts].reverse();
    const width = 620;
    const height = 160;
    const padLeft = 40;
    const padRight = 24;
    const padTop = 18;
    const padBottom = 30;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;
    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      innerW,
      innerH,
      points: chrono.map((att, i) => {
        const x =
          chrono.length === 1
            ? padLeft + innerW / 2
            : padLeft + (i / (chrono.length - 1)) * innerW;
        const clamped = Math.max(0, Math.min(100, att.scorePct));
        const y = padTop + innerH - (clamped / 100) * innerH;
        return {
          x,
          y,
          scorePct: clamped,
          label: `#${i + 1}`,
          dateLabel: att.at ? att.at.slice(5, 10) : `#${i + 1}`,
        };
      }),
    };
  }, [simAttempts]);

  return (
    <div className="space-y-6">
      {/* Black Notebook Header + Honest Mastery Status */}
      <section className="world-panel p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] font-medium text-[var(--accent-primary)]">
            Repeated-Retrieval Error Log
          </div>
          <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--world-text)]">
            Black Notebook — Weak Points &amp; Repeated Retrieval
          </h2>
          <p className="text-xs text-[var(--world-text-muted)] max-w-2xl">
            Every missed item requires <strong>2 consecutive correct retrievals</strong> (0/2 → 1/2 → 2/2 Resolved) before it leaves your active weak-points queue. Missing it resets the streak to 0/2.
          </p>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-1 shrink-0">
          <span className="text-[10px] font-medium text-[var(--world-text-soft)]">
            Diagnostic Mastery Status
          </span>
          <span
            className="px-3 py-1 rounded-lg border border-[var(--world-border)] text-xs font-semibold"
            style={{ color: notebookMasteryStatus.color, backgroundColor: notebookMasteryStatus.bg }}
          >
            {notebookMasteryStatus.label}
          </span>
        </div>
      </section>

      {/* Honest Accuracy Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="world-panel p-4 space-y-1">
          <div className="text-[11px] font-medium text-[var(--world-text-soft)]">First Simulation</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--world-text)]">
            {firstSimPct !== undefined ? `${firstSimPct}%` : '—'}
          </div>
          <div className="text-[11px] text-[var(--world-text-muted)]">
            {firstSimPct !== undefined ? 'Recorded baseline' : 'No attempt yet'}
          </div>
        </div>
        <div className="world-panel p-4 space-y-1">
          <div className="text-[11px] font-medium text-[var(--world-text-soft)]">Current Simulation</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--accent-primary)]">
            {currentSimPct !== undefined ? `${currentSimPct}%` : '—'}
          </div>
          <div className="text-[11px] text-[var(--world-text-muted)]">
            {simAttempts.length} attempt(s) logged
          </div>
        </div>
        <div className="world-panel p-4 space-y-1">
          <div className="text-[11px] font-medium text-[var(--world-text-soft)]">Open Weak Points</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--accent-brass)]">
            {openMistakes.length}
          </div>
          <div className="text-[11px] text-[var(--world-text-muted)]">
            {mistakes.length - openMistakes.length} resolved
          </div>
        </div>
        <div className="world-panel p-4 space-y-1">
          <div className="text-[11px] font-medium text-[var(--world-text-soft)]">Repeated Mistakes</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--accent-rose)]">
            {repeatedCount}
          </div>
          <div className="text-[11px] text-[var(--world-text-muted)]">
            Missed more than once
          </div>
        </div>
      </div>

      {/* Simulation Accuracy Trend Chart (Pure CSS Theme SVG) */}
      <section className="world-panel p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-serif-display text-base font-semibold text-[var(--world-text)]">
              Simulation Accuracy Trend
            </h3>
            <p className="text-xs text-[var(--world-text-muted)]">
              Chronological score progression across completed timed simulations (oldest → newest).
            </p>
          </div>
          {firstSimPct !== undefined && currentSimPct !== undefined && simAttempts.length >= 2 && (
            <span
              className="font-mono text-xs font-semibold tabular-nums"
              style={{
                color:
                  currentSimPct >= firstSimPct
                    ? 'var(--accent-sage)'
                    : 'var(--accent-rose)',
              }}
            >
              {currentSimPct >= firstSimPct ? '+' : ''}
              {currentSimPct - firstSimPct}% vs baseline
            </span>
          )}
        </div>

        {simAttempts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--world-border)] bg-[var(--world-surface-soft)] px-4 py-8 text-center text-xs text-[var(--world-text-muted)]">
            No simulation attempts logged yet. Complete a Timed Simulation to plot your real accuracy trend here.
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 sm:p-4 overflow-x-auto">
            <svg
              viewBox={`0 0 ${trendPoints.width} ${trendPoints.height}`}
              className="w-full min-w-[320px] h-44"
              role="img"
              aria-label={`Simulation accuracy trend across ${simAttempts.length} attempt(s)`}
            >
              {[0, 25, 50, 75, 100].map((tick) => {
                const y =
                  trendPoints.padTop +
                  trendPoints.innerH -
                  (tick / 100) * trendPoints.innerH;
                return (
                  <g key={tick}>
                    <line
                      x1={trendPoints.padLeft}
                      y1={y}
                      x2={trendPoints.width - trendPoints.padRight}
                      y2={y}
                      stroke="var(--world-border)"
                      strokeWidth="1"
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={trendPoints.padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="var(--world-text-soft)"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {trendPoints.points.length >= 2 && (
                <polyline
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={trendPoints.points.map((p) => `${p.x},${p.y}`).join(' ')}
                />
              )}

              {trendPoints.points.map((p, idx) => {
                const isLatest = idx === trendPoints.points.length - 1;
                return (
                  <g key={`${p.label}-${idx}`}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isLatest ? 5.5 : 4}
                      fill={isLatest ? 'var(--accent-sage)' : 'var(--accent-primary)'}
                      stroke="var(--world-surface)"
                      strokeWidth="2"
                    />
                    <text
                      x={p.x}
                      y={Math.max(12, p.y - 10)}
                      textAnchor="middle"
                      fill="var(--world-text)"
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight={isLatest ? '700' : '500'}
                    >
                      {p.scorePct}%
                    </text>
                    <text
                      x={p.x}
                      y={trendPoints.height - 8}
                      textAnchor="middle"
                      fill="var(--world-text-soft)"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {p.dateLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      {/* Category Error Breakdown Chart */}
      <section className="world-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-display text-base font-semibold text-[var(--world-text)]">
              Mistake Breakdown by Skill
            </h3>
            <p className="text-xs text-[var(--world-text-muted)]">
              Updated live from actual vocabulary quizzes, grammar drills, listening checks, and simulations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {examLabel && (
              <button
                type="button"
                disabled={generatingDrill}
                onClick={handleGenerateTargetedDrill}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] text-xs font-semibold text-[var(--accent-secondary)] hover:bg-[var(--accent-secondary)] hover:text-[var(--accent-primary-text)] disabled:opacity-55 transition-colors cursor-pointer"
              >
                {generatingDrill ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" /> Generate {weakestCategoryLabel} Drill
                  </>
                )}
              </button>
            )}
            {retestPool.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRetestOpen((v) => !v);
                  setRetestIdx(0);
                  setRetestChoice(null);
                  setRetestChecked(false);
                  setRetestOutcome(null);
                }}
                className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <Target className="w-3.5 h-3.5" />
                {retestOpen ? 'Close Retest' : `Retest Weak Points (${retestPool.length})`}
              </button>
            )}
          </div>
        </div>

        {drillError && (
          <p className="text-xs text-[var(--accent-brass)] rounded-lg border border-[var(--accent-brass)]/40 bg-[var(--accent-brass-soft)] px-3 py-2">
            {drillError}
          </p>
        )}

        {generatedDrills.length > 0 && (
          <div className="rounded-xl border border-[var(--accent-secondary)]/45 bg-[var(--world-surface-soft)] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[var(--accent-secondary)]">
                AI Targeted Revision Drill · {weakestCategoryLabel} (Original Unofficial Practice)
              </div>
              <button
                type="button"
                onClick={() => setGeneratedDrills([])}
                className="text-[11px] text-[var(--world-text-soft)] hover:text-[var(--world-text)] cursor-pointer"
              >
                Dismiss
              </button>
            </div>
            {generatedDrills.map((dq, qIdx) => {
              const picked = drillChoices[dq.id];
              const isDone = Boolean(drillChecked[dq.id]);
              const isRight = isDone && picked === dq.correctIndex;
              return (
                <article
                  key={dq.id}
                  className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3.5 space-y-2.5 text-xs"
                >
                  <div className="font-medium text-[var(--world-text)]">
                    Q{qIdx + 1}. {dq.prompt}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {dq.options.map((opt, oIdx) => {
                      const sel = picked === oIdx;
                      const rightOpt = isDone && oIdx === dq.correctIndex;
                      const wrongOpt = isDone && sel && oIdx !== dq.correctIndex;
                      return (
                        <button
                          key={`${dq.id}-${oIdx}`}
                          type="button"
                          disabled={isDone}
                          onClick={() => setDrillChoices((prev) => ({ ...prev, [dq.id]: oIdx }))}
                          className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer disabled:cursor-default ${
                            rightOpt
                              ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--world-text)] font-medium'
                              : wrongOpt
                              ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--world-text)]'
                              : sel
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--world-text)] font-medium'
                              : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {!isDone ? (
                    <button
                      type="button"
                      disabled={picked === undefined}
                      onClick={() => {
                        setDrillChecked((prev) => ({ ...prev, [dq.id]: true }));
                        if (picked !== dq.correctIndex && onLogMistake) {
                          onLogMistake({
                            category: normalizeErrorCategory(dq.errorCategory),
                            source: `Targeted Revision · ${weakestCategoryLabel}`,
                            prompt: dq.prompt,
                            userAnswer: dq.options[picked] ?? '',
                            correctAnswer: dq.options[dq.correctIndex] ?? '',
                            explanation: dq.explanation,
                            options: [...dq.options],
                          });
                        }
                      }}
                      className="world-btn-primary px-3.5 py-1.5 rounded-lg text-[11px] font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      Check Answer
                    </button>
                  ) : (
                    <p className="text-[var(--world-text-muted)] leading-relaxed">
                      <strong className={isRight ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-rose)]'}>
                        {isRight ? 'Correct: ' : 'Added to Black Notebook: '}
                      </strong>
                      {dq.explanation}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {categoryCounts.length === 0 ? (
          <p className="text-xs text-[var(--world-text-muted)]">
            No mistakes recorded yet. Practice vocabulary quizzes, grammar exercises, or simulations and any missed items will automatically appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {categoryCounts.map(([cat, count]) => (
              <div key={cat} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--world-text)]">{cat}</span>
                  <span className="font-mono tabular-nums text-[var(--world-text-muted)]">
                    {count} error{count === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--world-surface-soft)] border border-[var(--world-border)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-500"
                    style={{ width: `${Math.round((count / maxCatCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dynamic Retest Weak Points Quiz */}
      {retestOpen && (retestOutcome || (activeRetest && activeRetest.options)) && (
        <section className="world-panel p-5 sm:p-6 space-y-4 border border-[var(--accent-primary)]">
          {retestChecked && retestOutcome ? (
            <div className="space-y-3">
              <div
                className={`rounded-xl border p-4 text-xs space-y-1.5 ${
                  retestOutcome.correct
                    ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--world-text)]'
                    : 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--world-text)]'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  {retestOutcome.correct ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)]" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[var(--accent-rose)]" />
                  )}
                  {retestOutcome.correct
                    ? retestOutcome.nextStreak >= 2
                      ? '2/2 confirmed — marked resolved!'
                      : '1/2 retrieved — answer correctly once more in a future check to resolve'
                    : 'Missed — streak reset to 0/2. Review the explanation below and retry later.'}
                </div>
                <p className="text-[var(--world-text-muted)] leading-relaxed">{retestOutcome.explanation}</p>
              </div>
              {retestPool.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setRetestIdx((prev) => (prev + 1) % Math.max(1, retestPool.length));
                    setRetestChoice(null);
                    setRetestChecked(false);
                    setRetestOutcome(null);
                  }}
                  className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Next Weak Point ({retestPool.length} remaining)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setRetestOpen(false);
                    setRetestChecked(false);
                    setRetestOutcome(null);
                  }}
                  className="world-btn-primary px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  All Open Weak Points Resolved
                </button>
              )}
            </div>
          ) : activeRetest && activeRetest.options ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[var(--accent-primary)]">
                  Weak Points Retest · Question {safeRetestIdx + 1} of {retestPool.length} · {activeRetest.category}
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="text-[var(--accent-secondary)] font-semibold">
                    Streak {Math.min(2, activeRetest.retestStreak ?? 0)}/2
                  </span>
                  <span className="text-[var(--world-text-soft)]">
                    Missed {activeRetest.repeatCount}×
                  </span>
                </div>
              </div>
              <p className="text-sm font-medium text-[var(--world-text)]">{activeRetest.prompt}</p>
              <div className="grid grid-cols-1 gap-2">
                {activeRetest.options.map((opt, idx) => {
                  const isPicked = retestChoice === idx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setRetestChoice(idx)}
                      className={`px-3.5 py-2.5 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                        isPicked
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--world-text)] font-medium'
                          : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              <div>
                <button
                  type="button"
                  disabled={retestChoice === null}
                  onClick={() => {
                    const chosenText = activeRetest.options![retestChoice!];
                    const isCorrect = chosenText === activeRetest.correctAnswer;
                    const nextStreak = isCorrect ? (activeRetest.retestStreak ?? 0) + 1 : 0;
                    setRetestOutcome({
                      correct: isCorrect,
                      nextStreak,
                      prompt: activeRetest.prompt,
                      explanation: activeRetest.explanation,
                    });
                    setRetestChecked(true);
                    onRetestComplete(activeRetest.id, isCorrect);
                  }}
                  className="world-btn-primary px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-45 cursor-pointer"
                >
                  Check Answer
                </button>
              </div>
            </>
          ) : null}
        </section>
      )}

      {/* Weak Points Deck Table / List */}
      <section className="world-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif-display text-base font-semibold text-[var(--world-text)]">
            Weak Points Deck ({filtered.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                  catFilter === cat
                    ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] text-[var(--world-text-muted)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="text-xs text-[var(--world-text-muted)]">No saved items in this filter.</p>
        ) : (
          <div className="space-y-3">
            {filtered.map((m) => (
              <article
                key={m.id}
                className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--world-text-soft)]">
                      <span>
                        {m.category} · {m.source} · Missed {m.repeatCount}×
                      </span>
                      <span className="font-mono font-semibold text-[var(--accent-secondary)]">
                        {m.resolved ? '2/2 Resolved' : `${Math.min(2, m.retestStreak ?? 0)}/2 retrieval`}
                      </span>
                      {m.repeatCount >= 2 && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--accent-rose-soft)] border border-[var(--accent-rose)]/40 text-[10px] font-semibold text-[var(--accent-rose)]">
                          Recurring Mistake
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[var(--world-text)]">{m.prompt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleResolved(m.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer shrink-0 ${
                      m.resolved
                        ? 'border-[var(--accent-sage)]/45 bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                        : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)] hover:border-[var(--accent-sage)]'
                    }`}
                  >
                    {m.resolved ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" /> Mark Resolved
                      </>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[var(--world-text-muted)]">
                  <span>
                    <strong className="text-[var(--accent-rose)]">Your answer:</strong> {m.userAnswer}
                  </span>
                  <span>
                    <strong className="text-[var(--accent-sage)]">Expected:</strong> {m.correctAnswer}
                  </span>
                </div>
                <p className="text-[var(--world-text-muted)] leading-relaxed">{m.explanation}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
