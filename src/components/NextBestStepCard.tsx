import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  Clock,
  Compass,
  ListChecks,
  Pin,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  CHECKLIST_PRIORITY_LABELS,
  CHECKLIST_STATUS_LABELS,
  CHECKLIST_STATUS_ORDER,
} from '../engine/applicationChecklistEngine';
import { ChecklistStatus } from '../types/foundation';

function getStatusColor(status: ChecklistStatus): string {
  switch (status) {
    case 'verified':
    case 'completed_with_evidence':
      return 'var(--accent-sage)';
    case 'overdue':
      return '#DC2626';
    case 'in_progress':
    case 'attempted':
      return 'var(--accent-earth)';
    case 'planned':
      return 'var(--accent-primary)';
    case 'not_assessed':
    default:
      return 'var(--world-text-soft)';
  }
}

function getStageAccent(stage: 'beginner' | 'building' | 'application_ready'): string {
  if (stage === 'application_ready') return 'var(--accent-sage)';
  if (stage === 'building') return 'var(--accent-primary)';
  return 'var(--accent-earth)';
}

export function NextBestStepCard() {
  const { intelligentPlan, navigateTo } = useFoundation();
  const [showStageDetails, setShowStageDetails] = useState(false);

  const { stageInfo, nextBestStep, statusCounts } = intelligentPlan;
  const stageColor = getStageAccent(stageInfo.stage);

  return (
    <section
      id="home-next-best-step"
      aria-label="Your Next Best Step and Application Stage"
      className="world-panel p-5 sm:p-6 space-y-5"
    >
      {/* Top Header: Stage Detection + Checklist Entry */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--world-border)]">
        <div className="space-y-1 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider world-text-soft">
              <Compass className="w-3.5 h-3.5" style={{ color: stageColor }} />
              Detected Stage:
            </span>
            <span className="font-semibold" style={{ color: stageColor }}>
              {stageInfo.label}
            </span>
            <span aria-hidden="true" className="world-text-soft">·</span>
            <span className="world-text-muted font-mono tabular-nums">
              {statusCounts.verified + statusCounts.completed_with_evidence} of {statusCounts.total} completed with evidence
            </span>
            {stageInfo.nextStageLabel && (
              <>
                <span aria-hidden="true" className="world-text-soft">·</span>
                <span className="world-text-soft">
                  {stageInfo.criteriaMissingForNext.length} check(s) remaining for {stageInfo.nextStageLabel}
                </span>
              </>
            )}
          </div>
          <p className="text-xs world-text-muted leading-relaxed">{stageInfo.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowStageDetails((v) => !v)}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showStageDetails ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
            Why {stageInfo.label}?
          </button>
          <button
            type="button"
            onClick={() => navigateTo('calendar', { calendarMode: 'checklist' })}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListChecks className="w-3.5 h-3.5" />
            Open Checklist &amp; Planner
          </button>
        </div>
      </div>

      {/* Expandable Transparent Stage Criteria */}
      {showStageDetails && (
        <div className="world-inset p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <div className="font-semibold uppercase tracking-wider text-[11px] world-text-soft">
              Criteria Met ({stageInfo.criteriaMet.length})
            </div>
            {stageInfo.criteriaMet.length === 0 ? (
              <p className="world-text-muted">
                No stage criteria have verified evidence yet. Start with the recommended step below.
              </p>
            ) : (
              <ul className="space-y-2">
                {stageInfo.criteriaMet.map((c) => (
                  <li key={c.id} className="flex items-start gap-2">
                    <CheckCircle2
                      className="w-3.5 h-3.5 mt-0.5 shrink-0"
                      style={{ color: 'var(--accent-sage)' }}
                    />
                    <div className="min-w-0">
                      <div className="font-medium world-text">{c.label}</div>
                      <div className="world-text-soft leading-relaxed">{c.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <div className="font-semibold uppercase tracking-wider text-[11px] world-text-soft">
              {stageInfo.nextStageLabel
                ? `Missing for ${stageInfo.nextStageLabel} (${stageInfo.criteriaMissingForNext.length})`
                : 'Application-Ready Checks'}
            </div>
            {stageInfo.criteriaMissingForNext.length === 0 ? (
              <p className="world-text-muted">
                All stage checks have recorded evidence. Continue tracking deadlines and finalizing applications.
              </p>
            ) : (
              <ul className="space-y-2">
                {stageInfo.criteriaMissingForNext.map((c) => (
                  <li key={c.id} className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <CircleDashed
                        className="w-3.5 h-3.5 mt-0.5 shrink-0"
                        style={{ color: 'var(--accent-earth)' }}
                      />
                      <div className="min-w-0">
                        <div className="font-medium world-text">{c.label}</div>
                        <div className="world-text-soft leading-relaxed">{c.detail}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo(c.targetSection, c.targetIntent)}
                      className="text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer hover:underline"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      Open
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Main "Your Next Best Step" Recommendation */}
      {nextBestStep ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 world-inset p-5 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                <span className="font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
                  Your Next Best Step
                </span>
                {nextBestStep.pinned && (
                  <>
                    <span aria-hidden="true" className="world-text-soft">·</span>
                    <span className="inline-flex items-center gap-1 font-medium world-text">
                      <Pin className="w-3 h-3" />
                      Pinned
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="world-text-soft">·</span>
                <span className="world-text-muted">{nextBestStep.categoryLabel}</span>
                <span aria-hidden="true" className="world-text-soft">·</span>
                <span
                  className="font-medium"
                  style={{ color: getStatusColor(nextBestStep.status) }}
                >
                  {CHECKLIST_STATUS_LABELS[nextBestStep.status]}
                </span>
                <span aria-hidden="true" className="world-text-soft">·</span>
                <span className="world-text-muted">
                  Priority: {CHECKLIST_PRIORITY_LABELS[nextBestStep.priority]}
                </span>
                {nextBestStep.deadline && (
                  <>
                    <span aria-hidden="true" className="world-text-soft">·</span>
                    <span className="font-mono tabular-nums world-text-muted">
                      Due {nextBestStep.deadline}
                    </span>
                  </>
                )}
              </div>

              <h2 className="font-serif-display text-xl sm:text-2xl font-semibold world-text leading-snug">
                {nextBestStep.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                  Why This Matters
                </div>
                <p className="world-text-muted leading-relaxed">{nextBestStep.whyItMatters}</p>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                  Missing Requirement / Problem
                </div>
                <p className="world-text-muted leading-relaxed">{nextBestStep.problemAddressed}</p>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                  Evidence Needed to Complete
                </div>
                <p className="world-text-muted leading-relaxed">{nextBestStep.evidenceRequired}</p>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                  Estimated Time
                </div>
                <p className="font-mono tabular-nums world-text inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 world-text-soft" />
                  {nextBestStep.estimatedMinutes !== null
                    ? `~${nextBestStep.estimatedMinutes} min (estimate)`
                    : 'Not estimated'}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo(nextBestStep.targetSection, nextBestStep.targetIntent)}
                className="world-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                {nextBestStep.actionLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] world-text-soft">
                Updates automatically once you save real evidence — opening the page alone never marks it done.
              </span>
            </div>
          </div>

          {/* Right Column: Secondary Next Actions */}
          <div className="lg:col-span-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft px-1">
              Up Next After This
            </div>
            {nextBestStep.runnersUp.length === 0 ? (
              <div className="world-inset p-4 text-xs world-text-muted">
                All other tracked items currently have recorded evidence.
              </div>
            ) : (
              nextBestStep.runnersUp.map((step) => (
                <button
                  key={step.itemId}
                  type="button"
                  onClick={() => navigateTo(step.targetSection, step.targetIntent)}
                  className="w-full text-left world-inset p-3.5 space-y-1 hover:border-[var(--accent-primary)] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] world-text-soft">
                    <span className="truncate">{step.categoryLabel}</span>
                    <span
                      className="font-medium shrink-0"
                      style={{ color: getStatusColor(step.status) }}
                    >
                      {CHECKLIST_STATUS_LABELS[step.status]}
                    </span>
                  </div>
                  <div className="text-xs font-medium world-text leading-snug group-hover:text-[var(--accent-primary)] transition-colors">
                    {step.title}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] world-text-soft pt-0.5">
                    <span className="font-mono tabular-nums">
                      {step.estimatedMinutes !== null ? `~${step.estimatedMinutes} min` : 'Unestimated'}
                    </span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0" style={{ color: 'var(--accent-primary)' }}>
                      {step.actionLabel}
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="world-inset p-5 flex items-center gap-3 text-sm world-text">
          <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-sage)' }} />
          <div>
            Every item on your current intelligent checklist has recorded evidence. Add custom tasks or new target universities in the Planner to track upcoming milestones.
          </div>
        </div>
      )}

      {/* Transparent 7-Status Factual Count Strip (Zero Invented Percentages) */}
      <div className="pt-3 border-t border-[var(--world-border)] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
        <span className="font-medium world-text-soft">Checklist status counts:</span>
        {CHECKLIST_STATUS_ORDER.map((statusKey) => (
          <span key={statusKey} className="inline-flex items-center gap-1.5 world-text-muted">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: getStatusColor(statusKey) }}
              aria-hidden="true"
            />
            <span>{CHECKLIST_STATUS_LABELS[statusKey]}:</span>
            <span className="font-mono tabular-nums font-medium world-text">
              {statusCounts[statusKey]}
            </span>
          </span>
        ))}
      </div>
    </section>
  );
}
