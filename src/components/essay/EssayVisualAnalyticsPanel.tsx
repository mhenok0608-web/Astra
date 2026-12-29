import React, { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, BookOpen, Info, TrendingUp } from 'lucide-react';
import {
  EssayEntry,
  EssayScoringMethodId,
  EssayWeaknessCategory,
} from '../../types/foundation';
import {
  ESSAY_DIMENSION_ORDER,
  ESSAY_WEAKNESS_META,
} from '../../engine/essayReviewEngine';

interface Props {
  essay: EssayEntry;
  allEssays: EssayEntry[];
  onOpenLearningPathway: (pathway: 'english_literature' | 'essay_writing', topicLabel: string) => void;
}

export function EssayVisualAnalyticsPanel({
  essay,
  allEssays,
  onOpenLearningPathway,
}: Props) {
  const assessments = essay.assessments ?? [];
  const availableMethods = useMemo(() => {
    const map = new Map<EssayScoringMethodId, string>();
    assessments.forEach((a) => map.set(a.scoringMethodId, a.scoringMethodLabel));
    return Array.from(map.entries());
  }, [assessments]);

  const [selectedMethod, setSelectedMethod] = useState<EssayScoringMethodId | null>(null);

  const activeMethod: EssayScoringMethodId | null = useMemo(() => {
    if (availableMethods.length === 0) return null;
    if (selectedMethod && availableMethods.some(([id]) => id === selectedMethod)) {
      return selectedMethod;
    }
    return availableMethods[0][0];
  }, [availableMethods, selectedMethod]);

  const comparableSeries = useMemo(() => {
    if (!activeMethod) return [];
    // Oldest -> newest chronological order strictly within the SAME scoring method
    return assessments
      .filter((a) => a.scoringMethodId === activeMethod)
      .slice()
      .reverse();
  }, [assessments, activeMethod]);

  const latestAssessment = comparableSeries[comparableSeries.length - 1] ?? assessments[0] ?? null;
  const previousComparable =
    comparableSeries.length >= 2 ? comparableSeries[comparableSeries.length - 2] : null;

  const weaknessCounts = useMemo(() => {
    const counts = new Map<EssayWeaknessCategory, number>();
    const targetAssessments = latestAssessment ? [latestAssessment] : [];
    for (const a of targetAssessments) {
      for (const f of a.findings) {
        counts.set(f.category, (counts.get(f.category) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [latestAssessment]);

  const portfolioWeaknessCounts = useMemo(() => {
    const counts = new Map<EssayWeaknessCategory, number>();
    for (const e of allEssays) {
      if (e.isTrashed) continue;
      const latest = e.assessments?.[0];
      if (!latest) continue;
      for (const f of latest.findings) {
        counts.set(f.category, (counts.get(f.category) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [allEssays]);

  if (assessments.length === 0) {
    return (
      <div className="world-inset p-8 text-center space-y-3 motion-tab-enter">
        <BarChart3 className="w-7 h-7 mx-auto world-text-soft" />
        <div className="font-serif-display text-lg font-semibold world-text">
          Visual Writing Analytics appear after your first recorded assessment
        </div>
        <p className="text-sm world-text-muted max-w-xl mx-auto leading-relaxed">
          Run Deep Analysis or Final Read on this document to chart all 8 assessed writing skills,
          track comparable revision gains over time, and surface recurring weakness patterns.
        </p>
      </div>
    );
  }

  // Build SVG coordinates for comparable trend line when >= 2 same-method runs exist
  const trendPoints = comparableSeries.map((rec, idx) => {
    const avg =
      rec.dimensions.length > 0
        ? rec.dimensions.reduce((s, d) => s + d.score, 0) / rec.dimensions.length
        : 0;
    return {
      id: rec.id,
      label: rec.versionLabel,
      date: rec.createdAt.slice(5, 10),
      avg: Math.round(avg * 10) / 10,
      words: rec.wordCount,
      x:
        comparableSeries.length === 1
          ? 240
          : 50 + (idx / (comparableSeries.length - 1)) * 380,
      y: 165 - (avg / 10) * 135,
    };
  });

  return (
    <div className="space-y-6 motion-tab-enter">
      {/* METHOD SELECTOR & COMPARABILITY GUARANTEE */}
      <div className="world-inset p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-[66ch]">
          <h3 className="font-serif-display text-lg font-semibold world-text">
            Writing Skill Profile &amp; Comparable Version Analytics
          </h3>
          <p className="text-xs world-text-muted leading-relaxed">
            Scores are plotted only from actual recorded assessments. Version comparisons strictly
            require the same scoring method so AI Deep Reviews and Local Structural Checks are never blended.
          </p>
        </div>

        {availableMethods.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {availableMethods.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedMethod(id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer ${
                  activeMethod === id ? 'world-btn-primary' : 'world-btn-soft'
                }`}
              >
                {id === 'essay_rubric_v1_ai' ? 'AI Rubric Series' : 'Local Check Series'} ({assessments.filter((a) => a.scoringMethodId === id).length})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 1. 8-SKILL WRITING PROFILE BAR CHART */}
      {latestAssessment && (
        <section className="rounded-2xl border border-[var(--world-border-strong)] bg-[var(--world-surface)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
            <div>
              <h4 className="font-serif-display text-base font-semibold world-text">
                1. Assessed Writing Skills ({latestAssessment.versionLabel})
              </h4>
              <p className="text-xs world-text-muted mt-0.5">
                Method: {latestAssessment.scoringMethodLabel} · Scale: 0 to 10 per skill
              </p>
            </div>
            {previousComparable && (
              <span className="text-xs font-mono tabular-nums world-text-soft">
                Delta shown vs. {previousComparable.versionLabel} (same method)
              </span>
            )}
          </div>

          <div className="space-y-4">
            {ESSAY_DIMENSION_ORDER.map((meta) => {
              const dim = latestAssessment.dimensions.find((d) => d.key === meta.key);
              if (!dim) return null;
              const prevDim = previousComparable?.dimensions.find((d) => d.key === meta.key);
              const delta = prevDim ? Math.round((dim.score - prevDim.score) * 10) / 10 : null;
              const pct = Math.min(100, Math.max(0, (dim.score / 10) * 100));
              const barColor =
                dim.score >= 7.5
                  ? 'var(--accent-sage)'
                  : dim.score >= 5.5
                  ? 'var(--accent-earth)'
                  : 'var(--accent-primary)';

              return (
                <div key={meta.key} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold world-text">{dim.label}</span>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="world-text-soft">{dim.band}</span>
                      <span aria-hidden="true" className="world-text-soft">·</span>
                      <span className="font-semibold world-text">{dim.score.toFixed(1)} / 10</span>
                      {delta !== null && delta !== 0 && (
                        <span
                          className={
                            delta > 0
                              ? 'text-[var(--accent-sage)] font-medium'
                              : 'text-[#A2526B] dark:text-[#E5A5B7] font-medium'
                          }
                        >
                          ({delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)})
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[var(--world-border)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <p className="text-xs world-text-muted leading-relaxed">{dim.rationale}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. COMPARABLE VERSION PROGRESSION LINE CHART (STRICTLY SAME SCORING METHOD) */}
      <section className="rounded-2xl border border-[var(--world-border-strong)] bg-[var(--world-surface)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
          <div>
            <h4 className="font-serif-display text-base font-semibold world-text flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[var(--accent-sage)] shrink-0" />
              2. Comparable Revision Progress ({comparableSeries.length} run{comparableSeries.length === 1 ? '' : 's'})
            </h4>
            <p className="text-xs world-text-muted mt-0.5">
              Measures average 8-skill rubric rating across revisions scored with the exact same method.
            </p>
          </div>
        </div>

        {comparableSeries.length < 2 ? (
          <div className="world-inset p-5 flex items-start gap-3 text-xs world-text-muted leading-relaxed">
            <Info className="w-4 h-4 text-[var(--accent-sky)] shrink-0 mt-0.5" />
            <div>
              Only 1 assessment exists under{' '}
              <strong className="world-text">{latestAssessment?.scoringMethodLabel}</strong>. Revise
              your draft and run a second review using the same method to chart verified version-to-version growth.
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 480 205"
                className="w-full max-w-[640px] h-auto"
                role="img"
                aria-label="Comparable essay revision score progression chart"
              >
                {[2, 4, 6, 8, 10].map((tick) => {
                  const y = 165 - (tick / 10) * 135;
                  return (
                    <g key={tick}>
                      <line
                        x1="40"
                        y1={y}
                        x2="450"
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity="0.12"
                        strokeDasharray="3 3"
                      />
                      <text
                        x="32"
                        y={y + 4}
                        textAnchor="end"
                        fontSize="10"
                        fill="currentColor"
                        opacity="0.65"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                <polyline
                  fill="none"
                  stroke="var(--accent-sage)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={trendPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                />

                {trendPoints.map((p) => (
                  <g key={p.id}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="5"
                      fill="var(--accent-sage)"
                      stroke="var(--world-surface)"
                      strokeWidth="2"
                    />
                    <text
                      x={p.x}
                      y={p.y - 10}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="600"
                      fill="currentColor"
                    >
                      {p.avg.toFixed(1)}
                    </text>
                    <text
                      x={p.x}
                      y="185"
                      textAnchor="middle"
                      fontSize="10"
                      fill="currentColor"
                      opacity="0.72"
                    >
                      {p.label.slice(0, 14)}
                    </text>
                    <text
                      x={p.x}
                      y="198"
                      textAnchor="middle"
                      fontSize="9"
                      fill="currentColor"
                      opacity="0.55"
                    >
                      {p.date} · {p.words}w
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>
        )}
      </section>

      {/* 3. WEAKNESS PATTERNS & SHARED LEARNING PATHWAY LINKS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="world-inset p-5 space-y-4">
          <div>
            <h4 className="font-serif-display text-base font-semibold world-text">
              3. Active Weakness Areas in This Document
            </h4>
            <p className="text-xs world-text-muted mt-0.5">
              Click any recurring area to practice in your existing English &amp; Literature or Essay Improvement pathway.
            </p>
          </div>

          {weaknessCounts.length === 0 ? (
            <p className="text-xs world-text-soft">
              No active flags recorded in the latest review.
            </p>
          ) : (
            <div className="space-y-3">
              {weaknessCounts.map(([cat, count]) => {
                const meta = ESSAY_WEAKNESS_META[cat];
                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-[var(--world-border)] text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold world-text truncate">{meta.label}</div>
                      <div className="world-text-soft font-mono tabular-nums">
                        {count} flag{count === 1 ? '' : 's'} · {meta.pathwayLabel}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenLearningPathway(meta.pathway, meta.label)}
                      className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3 h-3 text-[var(--accent-primary)] shrink-0" />
                      Practice
                      <ArrowRight className="w-3 h-3 shrink-0" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="world-inset p-5 space-y-4">
          <div>
            <h4 className="font-serif-display text-base font-semibold world-text">
              4. Recurring Patterns Across Your Essay Portfolio
            </h4>
            <p className="text-xs world-text-muted mt-0.5">
              Aggregated strictly from the latest recorded assessment of each active essay in your studio.
            </p>
          </div>

          {portfolioWeaknessCounts.length === 0 ? (
            <p className="text-xs world-text-soft">
              Assess more documents to detect recurring patterns across your writing portfolio.
            </p>
          ) : (
            <div className="space-y-3">
              {portfolioWeaknessCounts.map(([cat, count]) => {
                const meta = ESSAY_WEAKNESS_META[cat];
                const maxVal = portfolioWeaknessCounts[0][1] || 1;
                const widthPct = Math.round((count / maxVal) * 100);
                return (
                  <div key={cat} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium world-text">{meta.label}</span>
                      <span className="font-mono tabular-nums world-text-soft">
                        {count} flag{count === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[var(--world-border)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${widthPct}%`, backgroundColor: 'var(--accent-primary)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
