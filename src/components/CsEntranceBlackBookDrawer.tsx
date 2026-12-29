import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { KhanMathText } from './KhanMathText';
import { safeFetchJson } from '../utils/safeApiClient';
import {
  CS_MISTAKE_CATEGORY_LABELS,
  type BlackBookMistake,
  type CsExamId,
  type CsMistakeCategory,
  type CsPracticeQuestion,
  type CsTeachingMode,
} from '../types/csEntranceExam';

interface CsEntranceBlackBookProps {
  mistakes: BlackBookMistake[];
  teachingMode: CsTeachingMode;
  onUpdateMistake: (id: string, patch: Partial<BlackBookMistake>) => void;
  onDeleteMistake: (id: string) => void;
  onRecordRetest: (id: string, submittedAnswer: string, correct: boolean) => void;
  isDrawer?: boolean;
  onClose?: () => void;
}

export const CsEntranceBlackBook: React.FC<CsEntranceBlackBookProps> = ({
  mistakes,
  teachingMode,
  onUpdateMistake,
  onDeleteMistake,
  onRecordRetest,
  isDrawer = false,
  onClose,
}) => {
  const [examFilter, setExamFilter] = useState<'all' | CsExamId | 'wildcard'>('all');
  const [catFilter, setCatFilter] = useState<'all' | CsMistakeCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'open' | 'cleared' | 'all'>('open');
  const [retestActiveId, setRetestActiveId] = useState<string | null>(null);
  const [retestInput, setRetestInput] = useState('');
  const [retestSelectedIdx, setRetestSelectedIdx] = useState<number | null>(null);
  const [retestFeedback, setRetestFeedback] = useState<string | null>(null);

  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [similarByMistake, setSimilarByMistake] = useState<Record<string, CsPracticeQuestion[]>>({});
  const [similarLoadingId, setSimilarLoadingId] = useState<string | null>(null);
  const [similarAnswers, setSimilarAnswers] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    return mistakes.filter((m) => {
      if (examFilter !== 'all' && m.examId !== examFilter) return false;
      if (catFilter !== 'all' && m.category !== catFilter) return false;
      if (statusFilter === 'open' && m.cleared) return false;
      if (statusFilter === 'cleared' && !m.cleared) return false;
      return true;
    });
  }, [mistakes, examFilter, catFilter, statusFilter]);

  const openCount = mistakes.filter((m) => !m.cleared).length;
  const clearedCount = mistakes.filter((m) => m.cleared).length;

  const handleExplainAgain = async (m: BlackBookMistake) => {
    setAiLoadingId(m.id);
    setAiError(null);
    const res = await safeFetchJson<{ reply?: string; error?: string }>(
      '/api/cs-entrance/tutor',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'explain_mistake',
          mode: teachingMode,
          examLabel: m.examLabel,
          lessonTitle: m.lessonTitle,
          conceptTag: m.conceptTag,
          question: m.originalQuestion,
          studentAnswer: m.submittedAnswer,
          correctAnswer: m.correctAnswer,
        }),
      },
      { serviceLabel: 'Black Book Coach', timeoutMs: 36_000 }
    );
    setAiLoadingId(null);
    if (!res.ok || !res.data?.reply) {
      setAiError(res.error || 'Could not generate a fresh explanation right now.');
      return;
    }
    setAiExplanations((prev) => ({ ...prev, [m.id]: res.data!.reply! }));
  };

  const handleGenerateSimilar = async (m: BlackBookMistake) => {
    setSimilarLoadingId(m.id);
    setAiError(null);
    const res = await safeFetchJson<{ questions?: CsPracticeQuestion[]; error?: string }>(
      '/api/cs-entrance/generate-similar',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examLabel: m.examLabel,
          conceptTag: m.conceptTag,
          sourceQuestion: m.originalQuestion,
          count: 2,
        }),
      },
      { serviceLabel: 'Similar Question Generator', timeoutMs: 40_000 }
    );
    setSimilarLoadingId(null);
    if (!res.ok || !res.data?.questions?.length) {
      setAiError(res.error || 'Could not generate similar questions right now.');
      return;
    }
    setSimilarByMistake((prev) => ({ ...prev, [m.id]: res.data!.questions! }));
  };

  const handleStartNextRetest = () => {
    const next = mistakes.find((m) => !m.cleared);
    if (!next) return;
    setStatusFilter('open');
    setExamFilter('all');
    setCatFilter('all');
    setRetestActiveId(next.id);
    setRetestInput('');
    setRetestSelectedIdx(null);
    setRetestFeedback(null);
  };

  const submitRetest = (m: BlackBookMistake) => {
    let correct = false;
    let submitted = '';
    if (m.options && typeof m.correctIndex === 'number') {
      if (retestSelectedIdx === null) return;
      submitted = m.options[retestSelectedIdx] ?? '';
      correct = retestSelectedIdx === m.correctIndex;
    } else {
      submitted = retestInput.trim();
      if (!submitted) return;
      const norm = submitted.toLowerCase().replace(/\s+/g, '');
      const validSet = new Set(
        [m.correctAnswer, ...(m.acceptedAnswers ?? [])].map((s) =>
          s.toLowerCase().replace(/\s+/g, '')
        )
      );
      correct = validSet.has(norm);
    }
    onRecordRetest(m.id, submitted, correct);
    const prevCorrect = m.retestHistory.filter((r) => r.correct).length;
    if (correct) {
      const totalCorrect = prevCorrect + 1;
      setRetestFeedback(
        totalCorrect >= 2
          ? 'Solved correctly twice on separate attempts — this mistake is now CLEARED!'
          : 'Correct! Solve it cleanly 1 more time on a separate attempt to clear it from your Black Book.'
      );
    } else {
      setRetestFeedback('Not yet — review the step-by-step solution carefully and try again later.');
    }
  };

  const content = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Automated Black Book — Mistake Intelligence
            </h2>
          </div>
          <p className="text-xs world-text-muted">
            Every missed answer across TMUA, MAT, EJU, CSCA, mocks, and Wildcards is logged automatically. Each mistake clears only after <strong>2 correct retests</strong> on separate attempts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={openCount === 0}
            onClick={handleStartNextRetest}
            className="world-btn-primary px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retest My Black Book ({openCount})
          </button>
          {isDrawer && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg border border-[var(--world-border)] world-text-muted hover:world-text"
              aria-label="Close Black Book"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Honest counts */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5">
          <div className="text-lg font-semibold tabular-nums world-text">{mistakes.length}</div>
          <div className="text-[11px] world-text-muted">Total Logged</div>
        </div>
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5">
          <div className="text-lg font-semibold tabular-nums text-[var(--accent-primary)]">{openCount}</div>
          <div className="text-[11px] world-text-muted">Needs Retest</div>
        </div>
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5">
          <div className="text-lg font-semibold tabular-nums text-[var(--accent-sage)]">{clearedCount}</div>
          <div className="text-[11px] world-text-muted">Cleared (2× Correct)</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 text-xs">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'open' | 'cleared' | 'all')}
          className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-2.5 py-1.5 world-text"
        >
          <option value="open">Open / Needs Retest ({openCount})</option>
          <option value="cleared">Cleared ({clearedCount})</option>
          <option value="all">All Mistakes ({mistakes.length})</option>
        </select>
        <select
          value={examFilter}
          onChange={(e) => setExamFilter(e.target.value as 'all' | CsExamId | 'wildcard')}
          className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-2.5 py-1.5 world-text"
        >
          <option value="all">All Exams</option>
          <option value="tmua">TMUA</option>
          <option value="mat">Oxford MAT</option>
          <option value="eju">Japan EJU</option>
          <option value="csca">China CSCA</option>
          <option value="wildcard">Wildcard Challenges</option>
        </select>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'all' | CsMistakeCategory)}
          className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-2.5 py-1.5 world-text"
        >
          <option value="all">All Categories</option>
          {Object.entries(CS_MISTAKE_CATEGORY_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {aiError && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs world-text flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
          <span>{aiError}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--world-border)] p-8 text-center space-y-1">
          <div className="text-sm font-medium world-text">No mistakes match this filter.</div>
          <p className="text-xs world-text-muted">
            {mistakes.length === 0
              ? 'Any incorrect answer from lessons, quizzes, mocks, or Wildcard challenges will appear here automatically.'
              : 'Switch the status or exam filter above to review other logged mistakes.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => {
            const correctRetests = m.retestHistory.filter((r) => r.correct).length;
            const isRetesting = retestActiveId === m.id;
            const simQs = similarByMistake[m.id] ?? [];

            return (
              <div
                key={m.id}
                className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] world-text-muted">
                      <span className="font-semibold world-text">{m.examLabel}</span>
                      <span>· {m.unitTitle}</span>
                      <span>· {m.lessonTitle}</span>
                    </div>
                    <div className="text-xs font-medium world-text">
                      <KhanMathText text={m.originalQuestion} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {m.cleared ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-sage)]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Cleared ({correctRetests}/2)
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono font-semibold text-[var(--accent-primary)]">
                        Retest: {correctRetests}/2
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteMistake(m.id)}
                      className="p-1 world-text-muted hover:text-rose-500"
                      title="Delete record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-rose-500/8 border border-rose-500/20 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-rose-500 font-semibold">
                      Your Submitted Answer
                    </div>
                    <div className="world-text mt-0.5">
                      <KhanMathText text={m.submittedAnswer || '(no answer)'} />
                    </div>
                  </div>
                  <div className="rounded-lg bg-emerald-500/8 border border-emerald-500/20 p-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
                      Correct Answer
                    </div>
                    <div className="world-text mt-0.5">
                      <KhanMathText text={m.correctAnswer} />
                    </div>
                  </div>
                </div>

                <div className="text-xs world-text-muted space-y-1">
                  <div>
                    <span className="font-semibold world-text">Why it went wrong: </span>
                    <KhanMathText text={m.whyIncorrect} />
                  </div>
                  {m.stepByStepSolution.length > 0 && (
                    <details className="pt-1">
                      <summary className="cursor-pointer font-semibold world-text text-[11px]">
                        Review step-by-step solution ({m.stepByStepSolution.length} steps)
                      </summary>
                      <ol className="list-decimal pl-5 mt-1.5 space-y-1 text-[11px]">
                        {m.stepByStepSolution.map((s, idx) => (
                          <li key={idx}>
                            <KhanMathText text={s} />
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </div>

                {/* Category & Reflection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                  <label className="space-y-1">
                    <span className="text-[10px] uppercase tracking-wider world-text-muted font-semibold">
                      Mistake Category
                    </span>
                    <select
                      value={m.category}
                      onChange={(e) =>
                        onUpdateMistake(m.id, { category: e.target.value as CsMistakeCategory })
                      }
                      className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-2 py-1.5 text-xs world-text"
                    >
                      {Object.entries(CS_MISTAKE_CATEGORY_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] uppercase tracking-wider world-text-muted font-semibold">
                      Personal Reflection
                    </span>
                    <input
                      type="text"
                      value={m.personalReflection}
                      onChange={(e) =>
                        onUpdateMistake(m.id, { personalReflection: e.target.value })
                      }
                      placeholder="What rule or habit will catch this next time?"
                      className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-2.5 py-1.5 text-xs world-text"
                    />
                  </label>
                </div>

                {/* Retest History Summary */}
                {m.retestHistory.length > 0 && (
                  <div className="text-[11px] world-text-muted flex flex-wrap gap-2">
                    <span className="font-semibold world-text">Retest log:</span>
                    {m.retestHistory.map((r, i) => (
                      <span
                        key={i}
                        className={r.correct ? 'text-[var(--accent-sage)]' : 'text-rose-500'}
                      >
                        #{i + 1} {r.correct ? 'Pass' : 'Miss'} ({new Date(r.attemptedAt).toLocaleDateString()})
                      </span>
                    ))}
                  </div>
                )}

                {/* Action row */}
                <div className="flex flex-wrap gap-2 pt-1 border-t border-[var(--world-border)]">
                  <button
                    type="button"
                    onClick={() => {
                      setRetestActiveId(isRetesting ? null : m.id);
                      setRetestInput('');
                      setRetestSelectedIdx(null);
                      setRetestFeedback(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--world-border)] text-[11px] font-medium world-text hover:border-[var(--accent-primary)] inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    {isRetesting ? 'Close Retest' : 'Retest Now'}
                  </button>
                  <button
                    type="button"
                    disabled={aiLoadingId === m.id}
                    onClick={() => handleExplainAgain(m)}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--world-border)] text-[11px] font-medium world-text hover:border-[var(--accent-primary)] inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    {aiLoadingId === m.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-[var(--accent-primary)]" />
                    )}
                    Explain This Mistake Again
                  </button>
                  <button
                    type="button"
                    disabled={similarLoadingId === m.id}
                    onClick={() => handleGenerateSimilar(m)}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--world-border)] text-[11px] font-medium world-text hover:border-[var(--accent-primary)] inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    {similarLoadingId === m.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-[var(--accent-sage)]" />
                    )}
                    Generate Similar Questions
                  </button>
                </div>

                {/* Inline Retest UI */}
                {isRetesting && (
                  <div className="rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--world-surface-soft)] p-3 space-y-2">
                    <div className="text-[11px] font-semibold world-text">
                      Retest Attempt (need 2 correct attempts total to clear)
                    </div>
                    {m.options && m.options.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {m.options.map((opt, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setRetestSelectedIdx(idx)}
                            className={`text-left px-2.5 py-1.5 rounded-lg border text-xs ${
                              retestSelectedIdx === idx
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 world-text font-medium'
                                : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted'
                            }`}
                          >
                            <KhanMathText text={opt} />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={retestInput}
                        onChange={(e) => setRetestInput(e.target.value)}
                        placeholder="Type your answer..."
                        className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-2.5 py-1.5 text-xs world-text"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => submitRetest(m)}
                      className="world-btn-primary px-3 py-1 rounded-lg text-xs font-medium"
                    >
                      Submit Retest
                    </button>
                    {retestFeedback && (
                      <div className="text-xs font-medium world-text pt-1">{retestFeedback}</div>
                    )}
                  </div>
                )}

                {/* AI Fresh Explanation */}
                {aiExplanations[m.id] && (
                  <div className="rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--world-surface-soft)] p-3 text-xs world-text leading-relaxed whitespace-pre-line">
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--accent-primary)] mb-1">
                      AI Coach Explanation ({teachingMode.toUpperCase()} mode)
                    </div>
                    <KhanMathText text={aiExplanations[m.id]} />
                  </div>
                )}

                {/* AI Similar Practice Questions */}
                {simQs.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-semibold world-text">
                      AI-Generated Original Practice ({simQs.length})
                    </div>
                    {simQs.map((sq) => {
                      const picked = similarAnswers[sq.id];
                      const answered = typeof picked === 'number';
                      return (
                        <div
                          key={sq.id}
                          className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-2 text-xs"
                        >
                          <div className="font-medium world-text">
                            <KhanMathText text={sq.prompt} />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {(sq.options ?? []).map((opt, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setSimilarAnswers((p) => ({ ...p, [sq.id]: idx }))}
                                className={`text-left px-2.5 py-1.5 rounded border text-xs ${
                                  picked === idx
                                    ? idx === sq.correctIndex
                                      ? 'border-emerald-500 bg-emerald-500/15 world-text'
                                      : 'border-rose-500 bg-rose-500/15 world-text'
                                    : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted'
                                }`}
                              >
                                <KhanMathText text={opt} />
                              </button>
                            ))}
                          </div>
                          {answered && (
                            <div className="text-[11px] world-text-muted space-y-1 pt-1">
                              <div className="font-semibold world-text">
                                {picked === sq.correctIndex
                                  ? 'Correct!'
                                  : `Not quite — correct answer: ${sq.correctAnswerDisplay}`}
                              </div>
                              {sq.solutionSteps.map((st, sIdx) => (
                                <div key={sIdx}>
                                  {sIdx + 1}. <KhanMathText text={st} />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  if (!isDrawer) return content;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
      <div className="w-full max-w-2xl h-full overflow-y-auto bg-[var(--world-surface)] border-l border-[var(--world-border)] p-5 shadow-2xl">
        {content}
      </div>
    </div>
  );
};
