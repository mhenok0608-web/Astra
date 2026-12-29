import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ClipboardCopy,
  FileSearch,
  NotebookPen,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  EssayAssessmentRecord,
  EssayEntry,
  EssayWeaknessCategory,
  EssayWeaknessFinding,
} from '../../types/foundation';
import {
  ESSAY_WEAKNESS_META,
  buildParagraphHighlightSegments,
  splitIntoParagraphs,
} from '../../engine/essayReviewEngine';

interface Props {
  essay: EssayEntry;
  currentContent: string;
  analyzingMode: null | 'ai' | 'local';
  analysisError: string | null;
  onRunAiAnalysis: () => Promise<void>;
  onRunLocalAnalysis: () => Promise<void>;
  onSaveFindingToBlackNotebook: (
    assessmentId: string,
    finding: EssayWeaknessFinding
  ) => Promise<void>;
  onArchiveAssessmentToJournal: (assessment: EssayAssessmentRecord) => Promise<void>;
  onOpenLearningPathway: (pathway: 'english_literature' | 'essay_writing', topicLabel: string) => void;
  onJumpToEditor: (paragraphIndex?: number) => void;
  onStartFinalRead: () => void;
}

export function EssayDeepAnalysisPanel({
  essay,
  currentContent,
  analyzingMode,
  analysisError,
  onRunAiAnalysis,
  onRunLocalAnalysis,
  onSaveFindingToBlackNotebook,
  onArchiveAssessmentToJournal,
  onOpenLearningPathway,
  onJumpToEditor,
  onStartFinalRead,
}: Props) {
  const assessments = essay.assessments ?? [];
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<'all' | 'important' | 'minor'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | EssayWeaknessCategory>('all');
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [savingFindingId, setSavingFindingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeAssessment = useMemo(() => {
    if (assessments.length === 0) return null;
    if (selectedAssessmentId) {
      const match = assessments.find((a) => a.id === selectedAssessmentId);
      if (match) return match;
    }
    return assessments[0];
  }, [assessments, selectedAssessmentId]);

  const paragraphs = useMemo(
    () => splitIntoParagraphs(activeAssessment?.contentSnapshot ?? currentContent),
    [activeAssessment, currentContent]
  );

  const filteredFindings = useMemo(() => {
    if (!activeAssessment) return [];
    return activeAssessment.findings.filter((f) => {
      if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      return true;
    });
  }, [activeAssessment, severityFilter, categoryFilter]);

  const presentCategories = useMemo(() => {
    if (!activeAssessment) return [];
    const set = new Set<EssayWeaknessCategory>();
    activeAssessment.findings.forEach((f) => set.add(f.category));
    return Array.from(set);
  }, [activeAssessment]);

  const draftChangedSinceAssessment =
    Boolean(activeAssessment) &&
    currentContent.trim() !== activeAssessment?.contentSnapshot.trim();

  const importantCount = activeAssessment
    ? activeAssessment.findings.filter((f) => f.severity === 'important').length
    : 0;
  const minorCount = activeAssessment
    ? activeAssessment.findings.filter((f) => f.severity === 'minor').length
    : 0;

  const avgScore = activeAssessment && activeAssessment.dimensions.length > 0
    ? (
        activeAssessment.dimensions.reduce((sum, d) => sum + d.score, 0) /
        activeAssessment.dimensions.length
      ).toFixed(1)
    : null;

  const handleCopyExample = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard may be unavailable in restricted frames
    }
  };

  return (
    <div className="space-y-6 motion-tab-enter">
      {/* ACTION BAR: RUN AI DEEP REVIEW OR LOCAL DIAGNOSTICS */}
      <div className="world-inset p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-[66ch]">
            <h3 className="font-serif-display text-lg font-semibold world-text">
              Deep Essay Analysis &amp; Sentence-Level Coaching
            </h3>
            <p className="text-sm world-text-muted leading-relaxed">
              Inspects your actual writing across grammar, clarity, vocabulary, repetition, structure,
              examples, voice, and prompt alignment. Your personal voice is never silently overwritten.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={analyzingMode !== null}
              onClick={onRunAiAnalysis}
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-50"
            >
              {analyzingMode === 'ai' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
              )}
              {analyzingMode === 'ai' ? 'Analyzing Manuscript...' : 'Run AI Deep Review'}
            </button>

            <button
              type="button"
              disabled={analyzingMode !== null}
              onClick={onRunLocalAnalysis}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-50"
            >
              <FileSearch className="w-3.5 h-3.5 shrink-0" />
              {analyzingMode === 'local' ? 'Scanning Draft...' : 'Run Local Structural Check'}
            </button>
          </div>
        </div>

        {analysisError && (
          <div className="p-4 rounded-xl border border-[#B4637A]/40 bg-[#B4637A]/8 flex items-start gap-2.5 text-xs world-text">
            <AlertCircle className="w-4 h-4 text-[#A2526B] dark:text-[#E5A5B7] shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <div className="font-semibold">Analysis notice</div>
              <p className="world-text-muted">{analysisError}</p>
            </div>
          </div>
        )}

        {assessments.length > 0 && (
          <div className="pt-3 border-t border-[var(--world-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="world-text-muted font-medium">Review Snapshot:</label>
              <select
                value={activeAssessment?.id ?? ''}
                onChange={(e) => {
                  setSelectedAssessmentId(e.target.value);
                  setActiveFindingId(null);
                }}
                className="world-input px-3 py-1.5 text-xs max-w-[300px]"
              >
                {assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.versionLabel} · {a.createdAt.slice(0, 16).replace('T', ' ')} ({a.scoringMethodId === 'essay_rubric_v1_ai' ? 'AI Rubric' : 'Local Check'})
                  </option>
                ))}
              </select>
            </div>

            {activeAssessment && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onArchiveAssessmentToJournal(activeAssessment)}
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
                >
                  <BookMarked className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0" />
                  {activeAssessment.archivedToJournal ? 'Re-save to Journal' : 'Save Review to Journal'}
                </button>
                <button
                  type="button"
                  onClick={onStartFinalRead}
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
                >
                  Open Final Read
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {!activeAssessment ? (
        <div className="world-inset p-8 text-center space-y-3">
          <div className="font-serif-display text-lg font-semibold world-text">
            No writing analysis recorded for this document yet
          </div>
          <p className="text-sm world-text-muted max-w-xl mx-auto leading-relaxed">
            Run <strong>AI Deep Review</strong> for comprehensive semantic, rhetorical, voice, and prompt
            coaching, or run <strong>Local Structural Check</strong> for immediate mechanical, concision,
            and structure diagnostics.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {draftChangedSinceAssessment && (
            <div className="p-4 rounded-xl border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5 leading-relaxed">
                <div className="font-semibold world-text">
                  Your current draft has changed since this review was saved
                </div>
                <div className="world-text-muted">
                  Run a fresh analysis to evaluate your revised text and compare progress in Visual Analytics.
                </div>
              </div>
              <button
                type="button"
                disabled={analyzingMode !== null}
                onClick={
                  activeAssessment.scoringMethodId === 'essay_rubric_v1_ai'
                    ? onRunAiAnalysis
                    : onRunLocalAnalysis
                }
                className="world-btn-primary px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0"
              >
                Re-analyze Revised Draft
              </button>
            </div>
          )}

          {/* 1. CONCISE EXECUTIVE SUMMARY + STRENGTHS + TOP PRIORITIES (NEVER A GIANT PARAGRAPH) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 world-inset p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                <div>
                  <div className="text-xs world-text-soft">
                    {activeAssessment.scoringMethodLabel} · {activeAssessment.versionLabel}
                  </div>
                  <h4 className="font-serif-display text-base font-semibold world-text mt-0.5">
                    Editorial Summary
                  </h4>
                </div>
                <div className="text-xs font-mono tabular-nums world-text-muted">
                  Avg {avgScore}/10 · {activeAssessment.wordCount} words · {activeAssessment.paragraphCount} sections
                </div>
              </div>

              <p className="text-[15px] world-text leading-[1.7] max-w-[66ch]">
                {activeAssessment.overallSummary}
              </p>

              <div className="pt-2 space-y-2">
                <div className="text-xs font-semibold world-text">What is working well</div>
                <ul className="space-y-2 text-sm world-text-muted leading-relaxed">
                  {activeAssessment.strengths.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)] shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-5 world-inset p-5 sm:p-6 space-y-4">
              <div className="pb-3 border-b border-[var(--world-border)]">
                <div className="text-xs world-text-soft">
                  {importantCount} important · {minorCount} minor flags
                </div>
                <h4 className="font-serif-display text-base font-semibold world-text mt-0.5">
                  Top Revision Priorities
                </h4>
              </div>

              <ol className="space-y-3 text-sm world-text-muted leading-relaxed pl-5 list-decimal">
                {activeAssessment.revisionPriorities.map((step, idx) => (
                  <li key={idx} className="pl-1">
                    {step}
                  </li>
                ))}
              </ol>

              <div className="pt-3 border-t border-[var(--world-border)] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onJumpToEditor()}
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                >
                  Edit Draft Myself
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLearningPathway('essay_writing', essay.category)}
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  Essay Improvement Pathway
                </button>
              </div>
            </div>
          </div>

          {/* 2. ANNOTATED MANUSCRIPT VIEW (HIGHLIGHTED SENTENCES LINKED TO COACHING CARDS) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h4 className="font-serif-display text-base font-semibold world-text">
                  Annotated Manuscript — Click Any Highlighted Passage
                </h4>
                <p className="text-xs world-text-muted mt-0.5">
                  Important issues appear with rose underlines; minor polish items appear with amber underlines.
                </p>
              </div>
              <div className="text-xs world-text-soft font-mono tabular-nums">
                {paragraphs.length} paragraph{paragraphs.length === 1 ? '' : 's'}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--world-border-strong)] bg-[#FFFDFA] dark:bg-[#101427] p-5 sm:p-7 space-y-5">
              {paragraphs.map((para, idx) => {
                const paraNum = idx + 1;
                const paraFindings = activeAssessment.findings.filter(
                  (f) => f.paragraphIndex === paraNum
                );
                const segments = buildParagraphHighlightSegments(para, paraFindings);
                return (
                  <div
                    key={paraNum}
                    className="space-y-1.5 pb-4 border-b last:border-b-0 last:pb-0 border-[var(--world-border)]"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] world-text-soft font-mono tabular-nums">
                      <span>Paragraph {paraNum}</span>
                      <span>
                        {paraFindings.length === 0
                          ? 'No flags'
                          : `${paraFindings.length} flag${paraFindings.length === 1 ? '' : 's'}`}
                      </span>
                    </div>
                    <p className="text-[15px] leading-[1.85] text-[#1E1B2E] dark:text-[#F4EFE6] max-w-[70ch]">
                      {segments.map((seg, sIdx) => {
                        if (!seg.findingId) {
                          return <React.Fragment key={sIdx}>{seg.text}</React.Fragment>;
                        }
                        const isSelected = activeFindingId === seg.findingId;
                        const isImportant = seg.severity === 'important';
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => {
                              setActiveFindingId(seg.findingId ?? null);
                              const el = document.getElementById(`finding-card-${seg.findingId}`);
                              el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }}
                            className={`inline text-left rounded px-1 py-0.5 transition-colors cursor-pointer underline decoration-2 underline-offset-4 ${
                              isImportant
                                ? isSelected
                                  ? 'bg-[#B4637A]/28 decoration-[#A2526B] text-[#1E1B2E] dark:text-white'
                                  : 'bg-[#B4637A]/14 hover:bg-[#B4637A]/24 decoration-[#B4637A]'
                                : isSelected
                                ? 'bg-[#C4964C]/28 decoration-[#9F732C] text-[#1E1B2E] dark:text-white'
                                : 'bg-[#C4964C]/14 hover:bg-[#C4964C]/24 decoration-[#C4964C]'
                            }`}
                          >
                            {seg.text}
                          </button>
                        );
                      })}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. SPACIOUS SEPARATE FEEDBACK CARDS FOR EVERY DETECTED WEAKNESS */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[var(--world-border)]">
              <div>
                <h4 className="font-serif-display text-base font-semibold world-text">
                  Detailed Coaching Cards ({filteredFindings.length} of {activeAssessment.findings.length})
                </h4>
                <p className="text-xs world-text-muted mt-0.5">
                  Each card isolates one exact passage, explains the issue clearly, shows an optional example, and gives a writing rule to remember.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
                  {(['all', 'important', 'minor'] as const).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        severityFilter === sev
                          ? 'world-btn-primary'
                          : 'world-text-muted hover:world-text'
                      }`}
                    >
                      {sev === 'all'
                        ? `All (${activeAssessment.findings.length})`
                        : sev === 'important'
                        ? `Important (${importantCount})`
                        : `Minor (${minorCount})`}
                    </button>
                  ))}
                </div>

                {presentCategories.length > 1 && (
                  <select
                    value={categoryFilter}
                    onChange={(e) =>
                      setCategoryFilter(e.target.value as 'all' | EssayWeaknessCategory)
                    }
                    className="world-input px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">All Skill Categories</option>
                    {presentCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {ESSAY_WEAKNESS_META[cat].label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {filteredFindings.length === 0 ? (
              <div className="world-inset p-6 text-sm world-text-muted text-center">
                No issues match this filter.
              </div>
            ) : (
              <div className="space-y-5">
                {filteredFindings.map((finding, idx) => {
                  const meta = ESSAY_WEAKNESS_META[finding.category];
                  const isFocused = activeFindingId === finding.id;
                  const isImportant = finding.severity === 'important';

                  return (
                    <article
                      id={`finding-card-${finding.id}`}
                      key={finding.id}
                      className={`rounded-2xl border p-5 sm:p-6 space-y-5 transition-colors ${
                        isFocused
                          ? 'border-[var(--accent-primary)] bg-[var(--world-surface)]'
                          : 'border-[var(--world-border-strong)] bg-[var(--world-surface)]'
                      }`}
                    >
                      {/* Card Header: Clean unboxed metadata */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className="font-mono tabular-nums font-semibold world-text-soft">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span className="font-semibold text-sm world-text">{meta.label}</span>
                          <span aria-hidden="true" className="world-text-soft">·</span>
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              isImportant
                                ? 'text-[#A2526B] dark:text-[#E5A5B7]'
                                : 'text-[#9F732C] dark:text-[#E2B463]'
                            }`}
                          >
                            {isImportant ? (
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            )}
                            {isImportant ? 'Important issue' : 'Minor polish'}
                          </span>
                          <span aria-hidden="true" className="world-text-soft">·</span>
                          <span className="font-mono tabular-nums world-text-soft">
                            Paragraph {finding.paragraphIndex}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onJumpToEditor(finding.paragraphIndex)}
                          className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap"
                        >
                          Edit Paragraph {finding.paragraphIndex}
                        </button>
                      </div>

                      {/* Quoted Exact Passage */}
                      <div className="rounded-xl border border-[var(--world-border)] bg-[#FFFDFA] dark:bg-[#101427] p-4 space-y-1.5">
                        <div className="text-[11px] font-medium world-text-soft">
                          Quoted passage from your draft
                        </div>
                        <p className="text-[15px] leading-relaxed text-[#1E1B2E] dark:text-[#F4EFE6] italic max-w-[68ch]">
                          “{finding.excerpt}”
                        </p>
                      </div>

                      {/* Short Structured Coaching Blocks (2-col on md+, generous breathing room) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm leading-relaxed">
                        <div className="world-inset p-4 space-y-1.5">
                          <div className="text-xs font-semibold world-text">What needs attention</div>
                          <p className="world-text-muted">{finding.whatIsWrong}</p>
                        </div>

                        <div className="world-inset p-4 space-y-1.5">
                          <div className="text-xs font-semibold world-text">Why it matters</div>
                          <p className="world-text-muted">{finding.whyItMatters}</p>
                        </div>

                        <div className="world-inset p-4 space-y-1.5">
                          <div className="text-xs font-semibold world-text">How you can improve it</div>
                          <p className="world-text-muted">{finding.howToImprove}</p>
                        </div>

                        <div className="world-inset p-4 space-y-1.5">
                          <div className="text-xs font-semibold world-text">Writing rule to remember</div>
                          <p className="world-text font-medium">{finding.writingRule}</p>
                        </div>
                      </div>

                      {/* Optional Example Revision (Clearly framed — never auto-overwrites!) */}
                      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-semibold world-text">
                            Example of a possible revision (adapt in your own voice)
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyExample(finding.id, finding.exampleRevision)}
                            className="inline-flex items-center gap-1 text-xs world-text-muted hover:world-text cursor-pointer whitespace-nowrap"
                          >
                            <ClipboardCopy className="w-3.5 h-3.5 shrink-0" />
                            {copiedId === finding.id ? 'Copied example' : 'Copy example'}
                          </button>
                        </div>
                        <p className="text-sm world-text leading-relaxed max-w-[68ch]">
                          {finding.exampleRevision}
                        </p>
                      </div>

                      {/* Shared Learning System Footer: Black Notebook + English/Essay Pathways */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={savingFindingId === finding.id}
                            onClick={async () => {
                              setSavingFindingId(finding.id);
                              try {
                                await onSaveFindingToBlackNotebook(activeAssessment.id, finding);
                              } finally {
                                setSavingFindingId(null);
                              }
                            }}
                            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-50"
                          >
                            <NotebookPen className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                            {finding.blackNotebookSaved
                              ? 'Saved in Black Notebook'
                              : savingFindingId === finding.id
                              ? 'Saving...'
                              : 'Save Mistake to Black Notebook'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onOpenLearningPathway(finding.learningPathway, meta.label)
                            }
                            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0" />
                            Practice in {meta.pathwayLabel}
                            <ArrowRight className="w-3 h-3 shrink-0" />
                          </button>
                        </div>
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
  );
}
