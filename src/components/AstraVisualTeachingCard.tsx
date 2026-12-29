import React, { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Globe,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Loader2,
  Paperclip,
  RefreshCw,
  Sigma,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ConceptDiagramRenderer } from './ConceptDiagramRenderer';
import { AstraThreeStageLesson } from './AstraThreeStageLesson';
import type {
  AstraMentorReply,
  AstraPracticeQuestion,
  AstraSvgSceneKind,
  AstraTeachingMethod,
} from '../types/astraMentor';
import { ASTRA_DEPTH_LABELS, ASTRA_TEACHING_METHODS } from '../engine/astraMentorEngine';

interface AstraVisualTeachingCardProps {
  reply: AstraMentorReply;
  messageId?: string;
  promptTopic?: string;
  onExplainDifferently?: (currentMethod: AstraTeachingMethod) => void;
  onSaveBlackDraft?: (draft: NonNullable<AstraMentorReply['blackNotebookDraft']>) => void;
  onSaveBlueDraft?: (draft: NonNullable<AstraMentorReply['blueNotebookDraft']>) => void;
  onLogMissedCheckToBlack?: (question: AstraPracticeQuestion, chosenIndex: number) => void;
  onAdaptToMistake?: (question: AstraPracticeQuestion, chosenIndex: number) => void;
  onGenerateLessonKit?: (opts: { topic: string; contextText: string }) => Promise<void>;
  generatingLesson?: boolean;
  lessonError?: string | null;
  onAskAstra?: (prompt: string) => void;
  onLogLessonWeakness?: (params: {
    conceptTag: string;
    subject: string;
    exactMistake: string;
    whyItHappened: string;
    simpleCorrection: string;
    correctRule: string;
    newExample: string;
  }) => void;
  isBusy?: boolean;
}

const SchematicIllustration: React.FC<{ kind: AstraSvgSceneKind; title: string }> = ({
  kind,
  title,
}) => {
  return (
    <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider world-text-muted">
          Visual Schematic · {title}
        </span>
        <span className="text-[10px] world-text-muted capitalize">
          {kind.replace('_', ' ')}
        </span>
      </div>
      <svg
        viewBox="0 0 420 120"
        className="w-full h-auto"
        role="img"
        aria-label={`Educational illustration for ${title}`}
      >
        {kind === 'coordinate_graph' && (
          <g>
            <line x1="40" y1="100" x2="390" y2="100" stroke="currentColor" strokeWidth="1.5" className="text-[var(--world-border-strong)]" />
            <line x1="40" y1="14" x2="40" y2="100" stroke="currentColor" strokeWidth="1.5" className="text-[var(--world-border-strong)]" />
            <path d="M 50 92 Q 165 82 230 52 T 375 20" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[var(--accent-primary)]" />
            <circle cx="150" cy="76" r="4.5" fill="currentColor" className="text-[var(--accent-secondary)]" />
            <circle cx="280" cy="40" r="4.5" fill="currentColor" className="text-[var(--accent-primary)]" />
            <line x1="150" y1="76" x2="280" y2="76" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 3" className="text-[var(--world-text-muted)]" />
            <line x1="280" y1="76" x2="280" y2="40" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 3" className="text-[var(--world-text-muted)]" />
            <text x="215" y="92" textAnchor="middle" className="fill-current text-[10px] world-text-muted">Δx (Input Change)</text>
            <text x="312" y="61" textAnchor="start" className="fill-current text-[10px] world-text-muted">Δy (Output)</text>
          </g>
        )}

        {kind === 'essay_arc' && (
          <g>
            <path d="M 30 92 C 110 88, 155 24, 215 26 C 275 28, 320 62, 390 42" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[var(--accent-primary)]" />
            {[
              { x: 45, y: 90, label: 'Hook & Claim' },
              { x: 145, y: 44, label: 'Evidence' },
              { x: 235, y: 28, label: 'Turning Point' },
              { x: 355, y: 48, label: 'Reflection' },
            ].map((pt) => (
              <g key={pt.label}>
                <circle cx={pt.x} cy={pt.y} r="5" fill="currentColor" className="text-[var(--accent-secondary)]" />
                <text x={pt.x} y={pt.y + 18} textAnchor="middle" className="fill-current text-[10px] world-text-muted">
                  {pt.label}
                </text>
              </g>
            ))}
          </g>
        )}

        {kind === 'timeline' && (
          <g>
            <line x1="36" y1="58" x2="384" y2="58" stroke="currentColor" strokeWidth="2" className="text-[var(--accent-primary)]" />
            {[
              { x: 65, label: 'Baseline' },
              { x: 165, label: 'Build Skill' },
              { x: 265, label: 'Test & Fix' },
              { x: 355, label: 'Retain' },
            ].map((node, i) => (
              <g key={node.label}>
                <circle cx={node.x} cy="58" r="10" fill="currentColor" className="text-[var(--world-surface-soft)] stroke-[var(--accent-primary)]" strokeWidth="2" />
                <text x={node.x} y="62" textAnchor="middle" className="fill-current text-[10px] font-semibold world-text">{i + 1}</text>
                <text x={node.x} y="88" textAnchor="middle" className="fill-current text-[10px] world-text-muted">{node.label}</text>
              </g>
            ))}
          </g>
        )}

        {kind === 'comparison_matrix' && (
          <g>
            <rect x="26" y="18" width="170" height="84" rx="10" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-[var(--accent-primary)]" />
            <rect x="224" y="18" width="170" height="84" rx="10" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-[var(--accent-secondary)]" />
            <text x="111" y="42" textAnchor="middle" className="fill-current text-[11px] font-semibold world-text">Core Rule / Model A</text>
            <text x="111" y="64" textAnchor="middle" className="fill-current text-[10px] world-text-muted">When conditions hold</text>
            <text x="309" y="42" textAnchor="middle" className="fill-current text-[11px] font-semibold world-text">Contrast / Model B</text>
            <text x="309" y="64" textAnchor="middle" className="fill-current text-[10px] world-text-muted">Edge cases &amp; traps</text>
            <text x="210" y="64" textAnchor="middle" className="fill-current text-[11px] font-bold world-text-muted">vs</text>
          </g>
        )}

        {kind === 'process_flow' && (
          <g>
            {['Identify', 'Apply Rule', 'Verify'].map((stage, idx) => {
              const x = 28 + idx * 134;
              return (
                <g key={stage}>
                  <rect x={x} y="34" width="104" height="50" rx="10" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-[var(--accent-primary)]" />
                  <text x={x + 52} y="63" textAnchor="middle" className="fill-current text-[11px] font-semibold world-text">
                    {stage}
                  </text>
                  {idx < 2 && (
                    <line x1={x + 106} y1="59" x2={x + 130} y2="59" stroke="currentColor" strokeWidth="1.8" className="text-[var(--accent-secondary)]" />
                  )}
                </g>
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
};

export const AstraVisualTeachingCard: React.FC<AstraVisualTeachingCardProps> = ({
  reply,
  messageId,
  promptTopic,
  onExplainDifferently,
  onSaveBlackDraft,
  onSaveBlueDraft,
  onLogMissedCheckToBlack,
  onAdaptToMistake,
  onGenerateLessonKit,
  generatingLesson = false,
  lessonError = null,
  onAskAstra,
  onLogLessonWeakness,
  isBusy = false,
}) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [savedBlack, setSavedBlack] = useState(false);
  const [savedBlue, setSavedBlue] = useState(false);
  const [loggedMissed, setLoggedMissed] = useState(false);
  const [lessonExpanded, setLessonExpanded] = useState(true);

  const methodLabel =
    ASTRA_TEACHING_METHODS.find((m) => m.id === reply.teachingMethodUsed)?.label ??
    reply.teachingMethodUsed;

  const strengthLabel =
    reply.responseStrengthLabel ?? ASTRA_DEPTH_LABELS[reply.depthMode]?.label ?? reply.depthMode;

  const checkQ = reply.checkQuestion;
  const checkAnswered = selectedOption !== null;
  const checkIsCorrect = checkQ ? selectedOption === checkQ.correctIndex : false;

  return (
    <div className="space-y-3 pt-1">
      {/* Method & Source Metadata Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] world-text-muted border-t border-[var(--world-border)] pt-2">
        <span title={reply.autoModeReason || undefined}>
          Method: <strong className="world-text">{methodLabel}</strong> · Mode:{' '}
          <strong className="world-text">
            {strengthLabel}
            {reply.autoModeSelected ? ' (Auto)' : ''}
          </strong>
          {reply.webSearchUsed ? ' · Web Search' : ''}
          {reply.sourceDocumentUsed ? ` · Source: ${reply.sourceDocumentUsed}` : ''}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {onExplainDifferently && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onExplainDifferently(reply.teachingMethodUsed)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Explain differently
            </button>
          )}
          {reply.lessonKit ? (
            <button
              type="button"
              onClick={() => setLessonExpanded((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{lessonExpanded ? 'Hide 3-Stage Lesson' : 'Open 3-Stage Lesson'}</span>
              {lessonExpanded ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          ) : (
            onGenerateLessonKit && (
              <button
                type="button"
                disabled={generatingLesson}
                onClick={() =>
                  void onGenerateLessonKit({
                    topic: (promptTopic || reply.replyText.slice(0, 90)).trim(),
                    contextText: reply.replyText,
                  })
                }
                className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer disabled:opacity-50 ${
                  reply.suggestThreeStageLesson
                    ? 'px-2.5 py-1 rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40 hover:border-[var(--accent-primary)]'
                    : 'text-[var(--accent-primary)] hover:underline'
                }`}
              >
                {generatingLesson ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <GraduationCap className="w-3.5 h-3.5" />
                )}
                <span>{generatingLesson ? 'Building Lesson…' : '3-Stage Lesson'}</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Inline Lesson Generation Error */}
      {lessonError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-700 dark:text-rose-300">
          {lessonError}
        </div>
      )}

      {/* Interactive 3-Stage Lesson Kit */}
      {reply.lessonKit && lessonExpanded && (
        <AstraThreeStageLesson
          lessonKit={reply.lessonKit}
          storageKey={messageId || reply.lessonKit.id}
          onLogWeakConcept={onLogLessonWeakness}
          onAskAstra={onAskAstra}
        />
      )}

      {/* Unfamiliar Terminology Glossary */}
      {reply.keyTerms && reply.keyTerms.length > 0 && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider world-text-muted">
            Key Terms in Plain Language
          </p>
          <div className="space-y-1">
            {reply.keyTerms.map((item, idx) => (
              <div key={`${item.term}_${idx}`} className="text-xs leading-relaxed">
                <strong className="world-text">{item.term}:</strong>{' '}
                <span className="world-text-muted">{item.plainMeaning}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Everyday Analogy */}
      {reply.analogy && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)] flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5" />
            Everyday Analogy
          </p>
          <p className="text-xs leading-relaxed world-text">{reply.analogy}</p>
        </div>
      )}

      {/* Visual Diagram / Step-by-Step Illustration */}
      {reply.visualSpec && (
        <div className="space-y-2.5">
          {reply.visualSpec.diagram && reply.visualSpec.diagram.nodes?.length > 0 ? (
            <ConceptDiagramRenderer diagram={reply.visualSpec.diagram} compact />
          ) : reply.visualSpec.svgSceneKind ? (
            <SchematicIllustration
              kind={reply.visualSpec.svgSceneKind}
              title={reply.visualSpec.title}
            />
          ) : null}

          {reply.visualSpec.steps && reply.visualSpec.steps.length > 0 && (
            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider world-text-muted">
                Step-by-Step Visual Breakdown · {reply.visualSpec.title}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {reply.visualSpec.steps.slice(0, 4).map((step) => (
                  <div
                    key={step.stepNumber}
                    className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-2.5 py-2 flex items-start gap-2.5"
                  >
                    <span className="w-5 h-5 shrink-0 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-text)] text-[11px] font-bold flex items-center justify-center tabular-nums">
                      {step.stepNumber}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-semibold world-text">{step.title}</p>
                      <p className="text-[11px] font-mono text-[var(--accent-primary)] break-words">
                        {step.visualCue}
                      </p>
                      <p className="text-[11px] world-text-muted">{step.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
              {reply.visualSpec.takeawayCaption && (
                <p className="text-[11px] italic world-text-muted">
                  {reply.visualSpec.takeawayCaption}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Structured Mathematics Tutoring Breakdown (10-Step Protocol) */}
      {reply.mathTutorBreakdown && (
        <div className="rounded-xl border border-[var(--world-border-strong)] bg-[var(--world-surface)] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--world-border)] pb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sigma className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)] truncate">
                  {reply.mathTutorBreakdown.topic}
                </p>
                <p className="text-[11px] world-text-muted truncate">
                  Rule: <strong className="world-text">{reply.mathTutorBreakdown.ruleName}</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Plain-language concept before notation */}
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider world-text-muted">
              Simple Idea First
            </p>
            <p className="text-xs leading-relaxed world-text">
              {reply.mathTutorBreakdown.simpleConcept}
            </p>
          </div>

          {/* Key Formula */}
          <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider world-text-muted mb-0.5">
              Formula
            </p>
            <p className="text-xs sm:text-[13px] font-mono font-semibold text-[var(--accent-primary)] break-words">
              {reply.mathTutorBreakdown.formula}
            </p>
          </div>

          {/* Numbered Steps Explaining WHY Each Step Is Necessary */}
          {reply.mathTutorBreakdown.steps && reply.mathTutorBreakdown.steps.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider world-text-muted">
                Step-by-Step Solution &amp; Reasoning
              </p>
              <div className="space-y-1.5">
                {reply.mathTutorBreakdown.steps.map((step) => (
                  <div
                    key={step.stepNumber}
                    className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-2.5 py-2 flex items-start gap-2.5"
                  >
                    <span className="w-5 h-5 shrink-0 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-text)] text-[11px] font-bold flex items-center justify-center tabular-nums mt-0.5">
                      {step.stepNumber}
                    </span>
                    <div className="min-w-0 space-y-0.5 flex-1">
                      <p className="text-xs font-mono font-medium world-text break-words">
                        {step.expression}
                      </p>
                      <p className="text-[11px] leading-relaxed world-text-muted">
                        <strong className="world-text">Why:</strong> {step.whyNecessary}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Final Result */}
          <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            Final Result: <span className="font-mono">{reply.mathTutorBreakdown.finalResult}</span>
          </div>

          {/* Multiple-Choice Option Analysis (Why Right & Why Distractors Fail) */}
          {reply.mathTutorBreakdown.optionAnalysis &&
            reply.mathTutorBreakdown.optionAnalysis.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider world-text-muted">
                  Why Each Choice Works or Fails
                </p>
                <div className="space-y-1">
                  {reply.mathTutorBreakdown.optionAnalysis.map((opt, i) => (
                    <div
                      key={`${opt.label}_${i}`}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-relaxed flex items-start gap-2 ${
                        opt.verdict === 'correct'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                          : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted'
                      }`}
                    >
                      {opt.verdict === 'correct' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-500" />
                      )}
                      <span>
                        <strong className="world-text">{opt.label}:</strong> {opt.reason}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Common Mistake Trap */}
          <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              <strong>Common mistake to watch:</strong> {reply.mathTutorBreakdown.commonMistakeToWatch}
            </span>
          </div>
        </div>
      )}

      {/* Worked Example */}
      {reply.workedExample && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider world-text-muted">
            Worked Example
          </p>
          <p className="text-xs font-medium world-text">{reply.workedExample.problem}</p>
          <ol className="list-decimal pl-4 space-y-1 text-xs world-text-muted">
            {reply.workedExample.steps.map((s, idx) => (
              <li key={idx}>{s}</li>
            ))}
          </ol>
          <p className="text-xs font-semibold text-[var(--accent-primary)]">
            Result: {reply.workedExample.finalAnswer}
          </p>
        </div>
      )}

      {/* Interactive Understanding Check */}
      {checkQ && checkQ.options && checkQ.options.length >= 2 && (
        <div className="rounded-xl border border-[var(--world-border-strong)] bg-[var(--world-surface)] p-3 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)] flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" />
            Quick Understanding Check
          </p>
          <p className="text-xs font-medium world-text">{checkQ.prompt}</p>
          <div className="space-y-1.5">
            {checkQ.options.map((opt, idx) => {
              const isPicked = selectedOption === idx;
              const isRight = idx === checkQ.correctIndex;
              let btnClass =
                'w-full text-left text-xs px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ';
              if (!checkAnswered) {
                btnClass +=
                  'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--accent-primary)] world-text';
              } else if (isRight) {
                btnClass +=
                  'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium';
              } else if (isPicked && !isRight) {
                btnClass +=
                  'border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300';
              } else {
                btnClass += 'border-[var(--world-border)] opacity-60 world-text-muted';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={checkAnswered}
                  onClick={() => setSelectedOption(idx)}
                  className={btnClass}
                >
                  <span className="font-mono mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                  {opt}
                </button>
              );
            })}
          </div>

          {checkAnswered && (
            <div className="pt-1.5 space-y-1.5 text-xs">
              <div className="flex items-start gap-1.5">
                {checkIsCorrect ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                )}
                <p className="world-text leading-relaxed">
                  <strong>{checkIsCorrect ? 'Solid check.' : 'Missed this step.'}</strong>{' '}
                  {checkQ.explanation}
                </p>
              </div>
              {!checkIsCorrect && (onAdaptToMistake || (onLogMissedCheckToBlack && !loggedMissed)) && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {onAdaptToMistake && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        if (selectedOption !== null) {
                          onAdaptToMistake(checkQ, selectedOption);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40 hover:border-[var(--accent-primary)] disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Adapt Explanation to My Mistake
                    </button>
                  )}
                  {onLogMissedCheckToBlack && !loggedMissed && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedOption !== null) {
                          onLogMissedCheckToBlack(checkQ, selectedOption);
                          setLoggedMissed(true);
                        }
                      }}
                      className="world-btn-soft inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg cursor-pointer"
                    >
                      <BookMarked className="w-3.5 h-3.5 text-rose-500" />
                      Save This Mistake to Black Notebook
                    </button>
                  )}
                </div>
              )}
              {loggedMissed && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  Saved to your Black Notebook for spaced reassessment.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Practical Small Achievable Challenge */}
      {reply.recommendedChallenge && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2 flex items-start gap-2">
          <Compass className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
          <p className="text-xs world-text">
            <strong className="world-text">Small Next Challenge:</strong> {reply.recommendedChallenge}
          </p>
        </div>
      )}

      {/* One-Click Save Drafts to Black or Blue Notebook */}
      {(reply.blackNotebookDraft || reply.blueNotebookDraft) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {reply.blackNotebookDraft && onSaveBlackDraft && (
            <button
              type="button"
              disabled={savedBlack}
              onClick={() => {
                onSaveBlackDraft(reply.blackNotebookDraft!);
                setSavedBlack(true);
              }}
              className="world-btn-soft inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg disabled:opacity-60"
            >
              <BookMarked className="w-3.5 h-3.5 text-rose-500" />
              {savedBlack
                ? 'Saved to Black Notebook'
                : `Log Weakness: ${reply.blackNotebookDraft.conceptTag}`}
            </button>
          )}
          {reply.blueNotebookDraft && onSaveBlueDraft && (
            <button
              type="button"
              disabled={savedBlue}
              onClick={() => {
                onSaveBlueDraft(reply.blueNotebookDraft!);
                setSavedBlue(true);
              }}
              className="world-btn-soft inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-500" />
              {savedBlue
                ? 'Saved to Blue Notebook'
                : `Save Discovery: ${reply.blueNotebookDraft.title}`}
            </button>
          )}
        </div>
      )}
      {/* Processed Attachments Summary */}
      {reply.attachmentsProcessed && reply.attachmentsProcessed.length > 0 && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider world-text-muted flex items-center gap-1">
            <Paperclip className="w-3 h-3" />
            Attachments Reviewed
          </p>
          <div className="space-y-0.5 text-[11px] world-text-muted">
            {reply.attachmentsProcessed.map((att, idx) => (
              <div key={`${att.name}_${idx}`}>
                <strong className="world-text">{att.name}</strong> · {att.notes}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grounded Web Search Citations */}
      {reply.groundingSources && reply.groundingSources.length > 0 && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider world-text-muted flex items-center gap-1.5">
            <Globe className="w-3 h-3 text-[var(--accent-primary)]" />
            Verified Web Sources
          </p>
          <div className="flex flex-col gap-1">
            {reply.groundingSources
              .filter((s) => /^https?:\/\//i.test(s.url))
              .slice(0, 6)
              .map((src, idx) => (
                <a
                  key={`${src.url}_${idx}`}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] text-[var(--accent-primary)] hover:underline truncate"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span className="truncate">{src.title || src.url}</span>
                </a>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
