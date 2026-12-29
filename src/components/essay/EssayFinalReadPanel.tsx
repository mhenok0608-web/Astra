import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Eye,
  FileCheck2,
  NotebookPen,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  EssayEntry,
  FinalReadFlag,
  FinalReadSession,
} from '../../types/foundation';
import {
  ESSAY_WEAKNESS_META,
  countEssayWords,
  splitIntoParagraphs,
} from '../../engine/essayReviewEngine';

interface Props {
  essay: EssayEntry;
  currentContent: string;
  analyzingMode: null | 'ai' | 'local';
  analysisError: string | null;
  onStartOrRecheckFinalRead: (mode: 'ai' | 'local') => Promise<void>;
  onUpdateParagraphContent: (paragraphIndex: number, updatedParagraphText: string) => void;
  onToggleFlagResolved: (
    sectionIndex: number,
    flagId: string,
    resolved: boolean,
    resolutionNote?: string
  ) => Promise<void>;
  onSaveFlagToBlackNotebook: (sectionIndex: number, flag: FinalReadFlag) => Promise<void>;
  onArchiveFinalReadToJournal: (session: FinalReadSession) => Promise<void>;
  onOpenLearningPathway: (pathway: 'english_literature' | 'essay_writing', topicLabel: string) => void;
}

export function EssayFinalReadPanel({
  essay,
  currentContent,
  analyzingMode,
  analysisError,
  onStartOrRecheckFinalRead,
  onUpdateParagraphContent,
  onToggleFlagResolved,
  onSaveFlagToBlackNotebook,
  onArchiveFinalReadToJournal,
  onOpenLearningPathway,
}: Props) {
  const session = essay.finalReadSession ?? null;
  const [activeSectionIndex, setActiveSectionIndex] = useState<number>(1);
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});
  const [showCompareOriginal, setShowCompareOriginal] = useState(false);
  const [savingFlagId, setSavingFlagId] = useState<string | null>(null);

  const liveParagraphs = useMemo(() => splitIntoParagraphs(currentContent), [currentContent]);

  const stats = useMemo(() => {
    if (!session) {
      return { total: 0, resolved: 0, openImportant: 0, openMinor: 0 };
    }
    const allFlags = session.sections.flatMap((s) => s.flags);
    return {
      total: allFlags.length,
      resolved: allFlags.filter((f) => f.resolved).length,
      openImportant: allFlags.filter((f) => !f.resolved && f.severity === 'important').length,
      openMinor: allFlags.filter((f) => !f.resolved && f.severity === 'minor').length,
    };
  }, [session]);

  const activeSection = useMemo(() => {
    if (!session || session.sections.length === 0) return null;
    return (
      session.sections.find((s) => s.sectionIndex === activeSectionIndex) ?? session.sections[0]
    );
  }, [session, activeSectionIndex]);

  const completionPct =
    stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : session ? 100 : 0;

  return (
    <div className="space-y-6 motion-tab-enter">
      {/* HEADER & LAUNCH / RECHECK BAR */}
      <div className="world-inset p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-[66ch]">
            <h3 className="font-serif-display text-lg font-semibold world-text">
              Final Read — Section-by-Section Pre-Submission Review
            </h3>
            <p className="text-sm world-text-muted leading-relaxed">
              Walk through every section one by one, edit flagged passages directly in your own voice,
              resolve important and minor flags, and recheck your revised draft while preserving your original version.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={analyzingMode !== null}
              onClick={() => onStartOrRecheckFinalRead('ai')}
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-50"
            >
              {analyzingMode === 'ai' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
              )}
              {session
                ? analyzingMode === 'ai'
                  ? 'Rechecking (AI)...'
                  : 'Recheck Revised Version (AI)'
                : analyzingMode === 'ai'
                ? 'Running Final Read...'
                : 'Start AI Final Read'}
            </button>

            <button
              type="button"
              disabled={analyzingMode !== null}
              onClick={() => onStartOrRecheckFinalRead('local')}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-50"
            >
              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
              {session ? 'Recheck (Local Check)' : 'Start Local Final Read'}
            </button>
          </div>
        </div>

        {analysisError && (
          <div className="p-4 rounded-xl border border-[#B4637A]/40 bg-[#B4637A]/8 flex items-start gap-2.5 text-xs world-text">
            <AlertCircle className="w-4 h-4 text-[#A2526B] dark:text-[#E5A5B7] shrink-0 mt-0.5" />
            <p className="world-text-muted leading-relaxed">{analysisError}</p>
          </div>
        )}

        {session && (
          <div className="pt-4 border-t border-[var(--world-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 world-text-muted">
                <span className="font-medium world-text">{session.scoringMethodLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {stats.resolved}/{stats.total} flags resolved ({completionPct}%)
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#A2526B] dark:text-[#E5A5B7]">
                  {stats.openImportant} important open
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#9F732C] dark:text-[#E2B463]">
                  {stats.openMinor} minor open
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Pass #{session.recheckCount + 1}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCompareOriginal((v) => !v)}
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  {showCompareOriginal ? 'Hide Original vs. Revised' : 'Compare Original vs. Revised'}
                </button>
                <button
                  type="button"
                  onClick={() => onArchiveFinalReadToJournal(session)}
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
                >
                  <BookMarked className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0" />
                  {session.archivedToJournal ? 'Re-save to Journal' : 'Archive Final Read to Journal'}
                </button>
              </div>
            </div>

            <div className="w-full h-2 rounded-full bg-[var(--world-border)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${completionPct}%`,
                  backgroundColor:
                    stats.openImportant === 0 ? 'var(--accent-sage)' : 'var(--accent-primary)',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ORIGINAL VS REVISED COMPARISON PANEL (PRESERVING BOTH VERSIONS) */}
      {session && showCompareOriginal && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 motion-tab-enter">
          <div className="world-inset p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--world-border)]">
              <span className="text-xs font-semibold world-text">
                Original Baseline (Before Final Read)
              </span>
              <span className="text-xs font-mono tabular-nums world-text-soft">
                {countEssayWords(session.baselineSnapshot)} words
              </span>
            </div>
            <div className="text-sm world-text-muted leading-[1.75] whitespace-pre-wrap max-h-[340px] overflow-y-auto pr-2">
              {session.baselineSnapshot}
            </div>
          </div>

          <div className="world-inset p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--world-border)]">
              <span className="text-xs font-semibold world-text">
                Current Revised Draft (Live)
              </span>
              <span className="text-xs font-mono tabular-nums world-text-soft">
                {countEssayWords(currentContent)} words
              </span>
            </div>
            <div className="text-sm world-text leading-[1.75] whitespace-pre-wrap max-h-[340px] overflow-y-auto pr-2">
              {currentContent}
            </div>
          </div>
        </div>
      )}

      {!session ? (
        <div className="world-inset p-8 text-center space-y-3">
          <div className="font-serif-display text-lg font-semibold world-text">
            Ready when your draft is ready for section-by-section inspection
          </div>
          <p className="text-sm world-text-muted max-w-xl mx-auto leading-relaxed">
            Final Read saves your current manuscript as a protected baseline snapshot, inspects each
            paragraph individually for important and minor flags, and lets you revise and recheck
            until every critical issue is resolved.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT RAIL: SECTION-BY-SECTION STEPPER */}
          <div className="lg:col-span-4 space-y-2.5">
            <div className="text-xs font-semibold world-text-muted px-1">
              Document Sections ({session.sections.length})
            </div>
            <div className="space-y-2">
              {session.sections.map((sec) => {
                const isSelected = activeSection?.sectionIndex === sec.sectionIndex;
                const secOpenImportant = sec.flags.filter(
                  (f) => !f.resolved && f.severity === 'important'
                ).length;
                const secOpenMinor = sec.flags.filter(
                  (f) => !f.resolved && f.severity === 'minor'
                ).length;
                const allDone = sec.flags.length === 0 || (secOpenImportant === 0 && secOpenMinor === 0);

                return (
                  <button
                    key={sec.sectionIndex}
                    type="button"
                    onClick={() => setActiveSectionIndex(sec.sectionIndex)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--world-surface)]'
                        : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--world-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold world-text">{sec.roleLabel}</span>
                      {allDone ? (
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)] shrink-0" />
                      ) : secOpenImportant > 0 ? (
                        <AlertCircle className="w-4 h-4 text-[#A2526B] dark:text-[#E5A5B7] shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-[#9F732C] dark:text-[#E2B463] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs world-text-muted line-clamp-2 leading-relaxed">
                      {sec.excerptPreview}
                    </p>
                    <div className="text-[11px] font-mono tabular-nums world-text-soft">
                      {sec.flags.length === 0
                        ? 'Clean section'
                        : `${sec.flags.filter((f) => f.resolved).length}/${sec.flags.length} resolved${
                            secOpenImportant > 0 ? ` · ${secOpenImportant} important` : ''
                          }`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT WORKSPACE: ACTIVE SECTION INLINE EDITOR + FLAG RESOLUTION CARDS */}
          {activeSection && (
            <div className="lg:col-span-8 space-y-6">
              {/* Inline Section Editor */}
              <div className="rounded-2xl border border-[var(--world-border-strong)] bg-[var(--world-surface)] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                  <div>
                    <div className="text-xs world-text-soft">
                      Section {activeSection.sectionIndex} of {session.sections.length}
                    </div>
                    <h4 className="font-serif-display text-base font-semibold world-text">
                      {activeSection.roleLabel}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={activeSection.sectionIndex <= 1}
                      onClick={() => setActiveSectionIndex((i) => Math.max(1, i - 1))}
                      className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-40 whitespace-nowrap"
                    >
                      Previous Section
                    </button>
                    <button
                      type="button"
                      disabled={activeSection.sectionIndex >= session.sections.length}
                      onClick={() =>
                        setActiveSectionIndex((i) => Math.min(session.sections.length, i + 1))
                      }
                      className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-40 whitespace-nowrap"
                    >
                      Next Section
                    </button>
                  </div>
                </div>

                <p className="text-sm world-text-muted leading-relaxed max-w-[66ch]">
                  {activeSection.summary}
                </p>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium world-text-muted">
                    Edit Section {activeSection.sectionIndex} directly (auto-saves to your manuscript)
                  </label>
                  <textarea
                    rows={6}
                    value={liveParagraphs[activeSection.sectionIndex - 1] ?? ''}
                    onChange={(e) =>
                      onUpdateParagraphContent(activeSection.sectionIndex - 1, e.target.value)
                    }
                    className="w-full p-4 text-[15px] leading-[1.75] rounded-xl border border-[#B07E35]/24 dark:border-[#E5A5B7]/20 bg-[#FFFDFA] dark:bg-[#101427] text-[#1E1B2E] dark:text-[#F4EFE6] focus:outline-none focus:border-[#B4637A] resize-y"
                  />
                </div>
              </div>

              {/* Section Flags */}
              <div className="space-y-4">
                <h5 className="font-serif-display text-base font-semibold world-text">
                  Flags in {activeSection.roleLabel} ({activeSection.flags.length})
                </h5>

                {activeSection.flags.length === 0 ? (
                  <div className="world-inset p-6 flex items-start gap-3 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-[var(--accent-sage)] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-semibold world-text">No flags in this section</div>
                      <p className="world-text-muted leading-relaxed">
                        Read this paragraph aloud once to verify tone and transition into the next section, then move forward.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activeSection.flags.map((flag, fIdx) => {
                      const meta = ESSAY_WEAKNESS_META[flag.category];
                      const isImportant = flag.severity === 'important';
                      const noteVal = resolutionNotes[flag.id] ?? flag.resolutionNote ?? '';

                      return (
                        <article
                          key={flag.id}
                          className={`rounded-2xl border p-5 space-y-4 transition-opacity ${
                            flag.resolved
                              ? 'border-[var(--accent-sage)]/45 bg-[var(--world-surface-soft)] opacity-85'
                              : 'border-[var(--world-border-strong)] bg-[var(--world-surface)]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                              <span className="font-mono tabular-nums world-text-soft">
                                Flag {fIdx + 1}
                              </span>
                              <span aria-hidden="true" className="world-text-soft">·</span>
                              <span className="font-semibold world-text">{meta.label}</span>
                              <span aria-hidden="true" className="world-text-soft">·</span>
                              <span
                                className={`inline-flex items-center gap-1 font-medium ${
                                  flag.resolved
                                    ? 'text-[var(--accent-sage)]'
                                    : isImportant
                                    ? 'text-[#A2526B] dark:text-[#E5A5B7]'
                                    : 'text-[#9F732C] dark:text-[#E2B463]'
                                }`}
                              >
                                {flag.resolved
                                  ? 'Resolved'
                                  : isImportant
                                  ? 'Important issue'
                                  : 'Minor issue'}
                              </span>
                            </div>

                            {flag.resolved ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleFlagResolved(activeSection.sectionIndex, flag.id, false)
                                }
                                className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap"
                              >
                                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                Reopen Flag
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleFlagResolved(
                                    activeSection.sectionIndex,
                                    flag.id,
                                    true,
                                    noteVal.trim() || undefined
                                  )
                                }
                                className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                Mark Resolved
                              </button>
                            )}
                          </div>

                          <div className="rounded-xl border border-[var(--world-border)] bg-[#FFFDFA] dark:bg-[#101427] p-3.5">
                            <p className="text-sm italic text-[#1E1B2E] dark:text-[#F4EFE6] leading-relaxed">
                              “{flag.excerpt}”
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm leading-relaxed">
                            <div className="world-inset p-3.5 space-y-1">
                              <div className="text-xs font-semibold world-text">Issue &amp; why it matters</div>
                              <p className="world-text-muted">{flag.whatIsWrong}</p>
                              <p className="text-xs world-text-soft pt-1">{flag.whyItMatters}</p>
                            </div>

                            <div className="world-inset p-3.5 space-y-1">
                              <div className="text-xs font-semibold world-text">How to fix &amp; writing rule</div>
                              <p className="world-text-muted">{flag.howToImprove}</p>
                              <p className="text-xs font-medium world-text pt-1">
                                Rule: {flag.writingRule}
                              </p>
                            </div>
                          </div>

                          <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-1">
                            <div className="text-xs font-semibold world-text">
                              Example possible revision (reference only)
                            </div>
                            <p className="text-sm world-text leading-relaxed">
                              {flag.exampleRevision}
                            </p>
                          </div>

                          {!flag.resolved && (
                            <input
                              type="text"
                              value={noteVal}
                              onChange={(e) =>
                                setResolutionNotes((prev) => ({
                                  ...prev,
                                  [flag.id]: e.target.value,
                                }))
                              }
                              placeholder="Optional note on how you revised this passage before marking resolved..."
                              className="world-input w-full px-3 py-2 text-xs"
                            />
                          )}

                          {flag.resolved && flag.resolutionNote && (
                            <div className="text-xs text-[var(--accent-sage)]">
                              Revision note: {flag.resolutionNote}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={savingFlagId === flag.id}
                              onClick={async () => {
                                setSavingFlagId(flag.id);
                                try {
                                  await onSaveFlagToBlackNotebook(activeSection.sectionIndex, flag);
                                } finally {
                                  setSavingFlagId(null);
                                }
                              }}
                              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-50"
                            >
                              <NotebookPen className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                              {flag.blackNotebookSaved
                                ? 'Saved in Black Notebook'
                                : savingFlagId === flag.id
                                ? 'Saving...'
                                : 'Save Mistake to Black Notebook'}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onOpenLearningPathway(flag.learningPathway, meta.label)
                              }
                              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0" />
                              Practice in {meta.pathwayLabel}
                              <ArrowRight className="w-3 h-3 shrink-0" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
