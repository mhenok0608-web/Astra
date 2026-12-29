import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  HelpCircle,
  Layers,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ConceptDiagramRenderer } from './ConceptDiagramRenderer';
import type {
  AstraLessonExamFormat,
  AstraLessonExamQuestion,
  AstraTeachingStage,
  AstraThreeStageLessonKit,
} from '../types/astraMentor';

interface AstraThreeStageLessonProps {
  lessonKit: AstraThreeStageLessonKit;
  storageKey: string;
  onLogWeakConcept?: (params: {
    conceptTag: string;
    subject: string;
    exactMistake: string;
    whyItHappened: string;
    simpleCorrection: string;
    correctRule: string;
    newExample: string;
  }) => void;
  onAskAstra?: (prompt: string) => void;
}

interface LessonProgressState {
  activeStage: AstraTeachingStage;
  masteredCardIds: string[];
  revisitCardIds: string[];
  cardIndex: number;
  answersByQId: Record<string, string | number>;
  selfCheckByQId: Record<string, 'correct' | 'missed'>;
  checkedQIds: string[];
  examIndex: number;
  loggedWeakQIds: string[];
}

const DEFAULT_PROGRESS: LessonProgressState = {
  activeStage: 'story',
  masteredCardIds: [],
  revisitCardIds: [],
  cardIndex: 0,
  answersByQId: {},
  selfCheckByQId: {},
  checkedQIds: [],
  examIndex: 0,
  loggedWeakQIds: [],
};

const FORMAT_LABELS: Record<AstraLessonExamFormat, string> = {
  multiple_choice: 'Multiple Choice',
  true_false: 'True / False',
  fill_in_blank: 'Fill in the Blank',
  problem_solving: 'Problem Solving',
  scenario: 'Scenario',
};

function isObjectiveChoiceFormat(q: AstraLessonExamQuestion): boolean {
  return (
    (q.format === 'multiple_choice' || q.format === 'true_false' || q.format === 'scenario') &&
    Array.isArray(q.options) &&
    q.options.length >= 2
  );
}

function evaluateFillBlank(rawAnswer: string, accepted?: string[]): boolean {
  const clean = rawAnswer.trim().toLowerCase().replace(/[.,;:!?]+$/g, '');
  if (!clean) return false;
  if (!accepted || accepted.length === 0) return false;
  return accepted.some((acc) => {
    const target = acc.trim().toLowerCase().replace(/[.,;:!?]+$/g, '');
    if (!target) return false;
    return clean === target || clean.includes(target) || (clean.length >= 3 && target.includes(clean));
  });
}

function readStoredProgress(key: string): LessonProgressState {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LessonProgressState>;
    return {
      activeStage:
        parsed.activeStage === 'flashcards' || parsed.activeStage === 'exam'
          ? parsed.activeStage
          : 'story',
      masteredCardIds: Array.isArray(parsed.masteredCardIds) ? parsed.masteredCardIds : [],
      revisitCardIds: Array.isArray(parsed.revisitCardIds) ? parsed.revisitCardIds : [],
      cardIndex: typeof parsed.cardIndex === 'number' && parsed.cardIndex >= 0 ? parsed.cardIndex : 0,
      answersByQId: parsed.answersByQId && typeof parsed.answersByQId === 'object' ? parsed.answersByQId : {},
      selfCheckByQId:
        parsed.selfCheckByQId && typeof parsed.selfCheckByQId === 'object' ? parsed.selfCheckByQId : {},
      checkedQIds: Array.isArray(parsed.checkedQIds) ? parsed.checkedQIds : [],
      examIndex: typeof parsed.examIndex === 'number' && parsed.examIndex >= 0 ? parsed.examIndex : 0,
      loggedWeakQIds: Array.isArray(parsed.loggedWeakQIds) ? parsed.loggedWeakQIds : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export const AstraThreeStageLesson: React.FC<AstraThreeStageLessonProps> = ({
  lessonKit,
  storageKey,
  onLogWeakConcept,
  onAskAstra,
}) => {
  const fullStorageKey = `astra_lesson_prog_${storageKey}`;
  const [progress, setProgress] = useState<LessonProgressState>(() =>
    readStoredProgress(fullStorageKey)
  );
  const [showCardHint, setShowCardHint] = useState(false);
  const [showCardAnswer, setShowCardAnswer] = useState(false);
  const [showSampleSolution, setShowSampleSolution] = useState<Record<string, boolean>>({});
  const [reviewOnlyRevisit, setReviewOnlyRevisit] = useState(false);

  useEffect(() => {
    setProgress(readStoredProgress(fullStorageKey));
    setShowCardHint(false);
    setShowCardAnswer(false);
    setReviewOnlyRevisit(false);
  }, [fullStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(fullStorageKey, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
  }, [fullStorageKey, progress]);

  const cards = lessonKit.stage2Flashcards || [];
  const questions = lessonKit.stage3Questions || [];

  // Active deck for Stage 2: prioritizes cards marked "Review again" once first pass finishes
  const activeDeck = useMemo(() => {
    if (reviewOnlyRevisit && progress.revisitCardIds.length > 0) {
      return cards.filter((c) => progress.revisitCardIds.includes(c.id));
    }
    const unmastered = cards.filter((c) => !progress.masteredCardIds.includes(c.id));
    if (unmastered.length === 0) return cards;
    return unmastered;
  }, [cards, progress.masteredCardIds, progress.revisitCardIds, reviewOnlyRevisit]);

  const safeCardIdx = activeDeck.length > 0 ? progress.cardIndex % activeDeck.length : 0;
  const currentCard = activeDeck[safeCardIdx] ?? null;

  const masteredCount = useMemo(
    () => cards.filter((c) => progress.masteredCardIds.includes(c.id)).length,
    [cards, progress.masteredCardIds]
  );
  const allCardsMastered = cards.length > 0 && masteredCount >= cards.length;

  const checkedSet = useMemo(() => new Set(progress.checkedQIds), [progress.checkedQIds]);
  const currentQuestion = questions[Math.min(progress.examIndex, Math.max(0, questions.length - 1))] ?? null;

  const evaluateQuestion = (q: AstraLessonExamQuestion): boolean | null => {
    if (!checkedSet.has(q.id)) return null;
    if (isObjectiveChoiceFormat(q)) {
      const picked = progress.answersByQId[q.id];
      return typeof picked === 'number' && picked === q.correctIndex;
    }
    if (q.format === 'fill_in_blank') {
      const raw = String(progress.answersByQId[q.id] ?? '');
      return evaluateFillBlank(raw, q.acceptedAnswers);
    }
    // problem_solving uses honest self-assessment against the sample solution
    const selfCheck = progress.selfCheckByQId[q.id];
    if (selfCheck === 'correct') return true;
    if (selfCheck === 'missed') return false;
    return null;
  };

  const examSummary = useMemo(() => {
    let gradedCount = 0;
    let correctCount = 0;
    const missedQuestions: AstraLessonExamQuestion[] = [];
    for (const q of questions) {
      const res = evaluateQuestion(q);
      if (res !== null) {
        gradedCount += 1;
        if (res) correctCount += 1;
        else missedQuestions.push(q);
      }
    }
    const weakTags = Array.from(new Set(missedQuestions.map((m) => m.conceptTag)));
    return {
      gradedCount,
      correctCount,
      missedQuestions,
      weakTags,
      complete: questions.length > 0 && gradedCount >= questions.length,
    };
  }, [questions, progress.answersByQId, progress.selfCheckByQId, checkedSet]);

  const setStage = (stage: AstraTeachingStage) => {
    setProgress((prev) => ({ ...prev, activeStage: stage }));
    setShowCardHint(false);
    setShowCardAnswer(false);
  };

  const handleCardGotIt = () => {
    if (!currentCard) return;
    setProgress((prev) => {
      const nextMastered = prev.masteredCardIds.includes(currentCard.id)
        ? prev.masteredCardIds
        : [...prev.masteredCardIds, currentCard.id];
      const nextRevisit = prev.revisitCardIds.filter((id) => id !== currentCard.id);
      return {
        ...prev,
        masteredCardIds: nextMastered,
        revisitCardIds: nextRevisit,
        cardIndex: 0,
      };
    });
    setShowCardHint(false);
    setShowCardAnswer(false);
  };

  const handleCardReviewAgain = () => {
    if (!currentCard) return;
    setProgress((prev) => {
      const nextRevisit = prev.revisitCardIds.includes(currentCard.id)
        ? prev.revisitCardIds
        : [...prev.revisitCardIds, currentCard.id];
      const nextMastered = prev.masteredCardIds.filter((id) => id !== currentCard.id);
      return {
        ...prev,
        masteredCardIds: nextMastered,
        revisitCardIds: nextRevisit,
        cardIndex: (prev.cardIndex + 1) % Math.max(1, activeDeck.length),
      };
    });
    setShowCardHint(false);
    setShowCardAnswer(false);
  };

  const handleRestartFlashcards = () => {
    setProgress((prev) => ({
      ...prev,
      masteredCardIds: [],
      revisitCardIds: [],
      cardIndex: 0,
    }));
    setReviewOnlyRevisit(false);
    setShowCardHint(false);
    setShowCardAnswer(false);
  };

  const handleSelectOption = (qId: string, optionIdx: number) => {
    if (checkedSet.has(qId)) return;
    setProgress((prev) => ({
      ...prev,
      answersByQId: { ...prev.answersByQId, [qId]: optionIdx },
    }));
  };

  const handleTextAnswer = (qId: string, value: string) => {
    if (checkedSet.has(qId)) return;
    setProgress((prev) => ({
      ...prev,
      answersByQId: { ...prev.answersByQId, [qId]: value },
    }));
  };

  const handleCheckQuestion = (q: AstraLessonExamQuestion) => {
    setProgress((prev) => ({
      ...prev,
      checkedQIds: prev.checkedQIds.includes(q.id) ? prev.checkedQIds : [...prev.checkedQIds, q.id],
    }));
    if (q.format === 'problem_solving') {
      setShowSampleSolution((prev) => ({ ...prev, [q.id]: true }));
    }
  };

  const handleProblemSelfCheck = (qId: string, outcome: 'correct' | 'missed') => {
    setProgress((prev) => ({
      ...prev,
      selfCheckByQId: { ...prev.selfCheckByQId, [qId]: outcome },
      checkedQIds: prev.checkedQIds.includes(qId) ? prev.checkedQIds : [...prev.checkedQIds, qId],
    }));
  };

  const handleLogMissedToNotebook = (q: AstraLessonExamQuestion) => {
    if (!onLogWeakConcept || progress.loggedWeakQIds.includes(q.id)) return;
    const rawAns = progress.answersByQId[q.id];
    const studentAttempt = isObjectiveChoiceFormat(q) && typeof rawAns === 'number'
      ? q.options?.[rawAns] ?? `Option ${rawAns + 1}`
      : String(rawAns ?? 'No answer entered').slice(0, 180);
    const correctRef = isObjectiveChoiceFormat(q) && typeof q.correctIndex === 'number'
      ? q.options?.[q.correctIndex] ?? 'Correct choice'
      : q.acceptedAnswers?.[0] || q.sampleSolution || 'Review worked solution';

    onLogWeakConcept({
      conceptTag: `${q.conceptTag}`.slice(0, 100),
      subject: lessonKit.subject || lessonKit.topic,
      exactMistake: `Answered "${studentAttempt}" on (${FORMAT_LABELS[q.format]}): ${q.prompt}`,
      whyItHappened: q.misconception,
      simpleCorrection: q.explanationIncorrect || q.explanationCorrect,
      correctRule: `${correctRef} — ${q.explanationCorrect}`,
      newExample: lessonKit.stage1.plainIdea.slice(0, 260),
    });

    setProgress((prev) => ({
      ...prev,
      loggedWeakQIds: [...prev.loggedWeakQIds, q.id],
    }));
  };

  const handleJumpToWeakFlashcards = () => {
    const weakSet = new Set(examSummary.weakTags.map((t) => t.toLowerCase()));
    const matchingIds = cards
      .filter((c) => weakSet.has(c.conceptTag.toLowerCase()))
      .map((c) => c.id);
    if (matchingIds.length > 0) {
      setProgress((prev) => ({
        ...prev,
        activeStage: 'flashcards',
        revisitCardIds: Array.from(new Set([...prev.revisitCardIds, ...matchingIds])),
        masteredCardIds: prev.masteredCardIds.filter((id) => !matchingIds.includes(id)),
        cardIndex: 0,
      }));
      setReviewOnlyRevisit(true);
    } else {
      setStage('flashcards');
    }
  };

  const handleResetExam = () => {
    setProgress((prev) => ({
      ...prev,
      answersByQId: {},
      selfCheckByQId: {},
      checkedQIds: [],
      examIndex: 0,
    }));
    setShowSampleSolution({});
  };

  return (
    <div className="rounded-2xl border border-[var(--world-border-strong)] bg-[var(--world-surface)] overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--world-border)] bg-[var(--world-surface-soft)] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            3-Stage Interactive Lesson · {lessonKit.subject}
          </p>
          <h4 className="text-sm font-semibold world-text truncate">{lessonKit.topic}</h4>
        </div>
        {lessonKit.sourceLabel && (
          <span className="text-[11px] world-text-muted truncate max-w-[200px]">
            Source: {lessonKit.sourceLabel}
          </span>
        )}
      </div>

      {/* Stage Switcher Tabs (Single-line, clean, progress preserved) */}
      <div
        role="tablist"
        aria-label="Lesson stages"
        className="grid grid-cols-3 border-b border-[var(--world-border)] bg-[var(--world-surface)]"
      >
        {[
          {
            id: 'story' as AstraTeachingStage,
            label: '1. Story',
            sub: 'Understand',
            icon: BookOpen,
          },
          {
            id: 'flashcards' as AstraTeachingStage,
            label: `2. Cards (${masteredCount}/${cards.length})`,
            sub: 'Memorize',
            icon: Layers,
          },
          {
            id: 'exam' as AstraTeachingStage,
            label: `3. Exam (${examSummary.gradedCount}/${questions.length})`,
            sub: 'Apply',
            icon: ClipboardCheck,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = progress.activeStage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStage(tab.id)}
              className={`px-2 py-2.5 text-center border-b-2 transition-colors cursor-pointer whitespace-nowrap truncate ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                  : 'border-transparent world-text-muted hover:bg-[var(--world-surface-soft)]'
              }`}
            >
              <span className="inline-flex items-center justify-center gap-1.5 text-[11px] sm:text-xs">
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </span>
              <span className="block text-[10px] opacity-80 font-normal">{tab.sub}</span>
            </button>
          );
        })}
      </div>

      {/* STAGE 1 — STORY / UNDERSTAND */}
      {progress.activeStage === 'story' && (
        <div className="p-4 space-y-3.5">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              The Core Idea in Plain Language
            </p>
            <p className="text-xs sm:text-[13px] leading-relaxed world-text">
              {lessonKit.stage1.plainIdea}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)] flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              Story &amp; Real-World Analogy
            </p>
            <p className="text-xs leading-relaxed world-text">{lessonKit.stage1.storyAnalogy}</p>
          </div>

          {lessonKit.stage1.visualSpec?.diagram?.nodes?.length ? (
            <ConceptDiagramRenderer diagram={lessonKit.stage1.visualSpec.diagram} compact />
          ) : null}

          {lessonKit.stage1.definitions && lessonKit.stage1.definitions.length > 0 && (
            <div className="rounded-xl border border-[var(--world-border)] p-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider world-text-muted">
                Technical Definitions (Now That You See the Idea)
              </p>
              <dl className="space-y-1.5">
                {lessonKit.stage1.definitions.map((d, idx) => (
                  <div key={`${d.term}_${idx}`} className="text-xs leading-relaxed">
                    <dt className="inline font-semibold world-text">{d.term}: </dt>
                    <dd className="inline world-text-muted">{d.meaning}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {lessonKit.stage1.workedWalkthrough &&
            lessonKit.stage1.workedWalkthrough.steps?.length > 0 && (
              <div className="rounded-xl border border-[var(--world-border)] p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider world-text-muted">
                  Worked Walkthrough · {lessonKit.stage1.workedWalkthrough.title}
                </p>
                <ol className="list-decimal pl-4 space-y-1 text-xs world-text-muted">
                  {lessonKit.stage1.workedWalkthrough.steps.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
                <p className="text-xs font-semibold text-[var(--accent-primary)]">
                  Result: {lessonKit.stage1.workedWalkthrough.result}
                </p>
              </div>
            )}

          <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2 text-xs leading-relaxed world-text">
            <strong className="world-text">Why it matters: </strong>
            {lessonKit.stage1.whyItMatters}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {onAskAstra && (
              <button
                type="button"
                onClick={() =>
                  onAskAstra(
                    `Can you give me one more everyday example of "${lessonKit.topic}"?`
                  )
                }
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Ask for another example</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setStage('flashcards')}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl ml-auto cursor-pointer"
            >
              <span>Continue to Flashcards</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2 — FLASHCARDS / MEMORIZE */}
      {progress.activeStage === 'flashcards' && (
        <div className="p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] world-text-muted">
            <span>
              Recall progress: <strong className="world-text">{masteredCount}/{cards.length}</strong> marked known
              {progress.revisitCardIds.length > 0 && (
                <>
                  {' '}· <strong className="text-amber-600 dark:text-amber-400">{progress.revisitCardIds.length}</strong> queued to revisit
                </>
              )}
            </span>
            <div className="flex items-center gap-2">
              {progress.revisitCardIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setReviewOnlyRevisit((v) => !v);
                    setProgress((prev) => ({ ...prev, cardIndex: 0 }));
                    setShowCardAnswer(false);
                    setShowCardHint(false);
                  }}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  {reviewOnlyRevisit ? 'Show full deck' : 'Drill revisit queue'}
                </button>
              )}
              <button
                type="button"
                onClick={handleRestartFlashcards}
                className="inline-flex items-center gap-1 world-text-muted hover:world-text cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </div>

          {allCardsMastered && !reviewOnlyRevisit ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-3 text-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold world-text">
                  All {cards.length} cards reviewed and marked known
                </p>
                <p className="text-xs world-text-muted">
                  Ready to verify real understanding under exam conditions? Move to Stage 3 to test recall without hints.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRestartFlashcards}
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Practice deck again</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStage('exam')}
                  className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl cursor-pointer"
                >
                  <span>Start Stage 3: Exam</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : currentCard ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] p-5 min-h-[168px] flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider world-text-muted">
                  <span>{currentCard.conceptTag}</span>
                  <span>
                    Card {safeCardIdx + 1} of {activeDeck.length}
                  </span>
                </div>

                <div className="space-y-3">
                  <p className="text-sm sm:text-[15px] font-semibold leading-snug world-text">
                    {currentCard.front}
                  </p>

                  {showCardHint && !showCardAnswer && currentCard.hint && (
                    <p className="text-xs italic text-[var(--accent-primary)]">
                      Hint: {currentCard.hint}
                    </p>
                  )}

                  {showCardAnswer && (
                    <div className="pt-3 border-t border-[var(--world-border)] space-y-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Answer
                      </p>
                      <p className="text-xs sm:text-[13px] leading-relaxed world-text">
                        {currentCard.back}
                      </p>
                    </div>
                  )}
                </div>

                {!showCardAnswer ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCardAnswer(true)}
                      className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Reveal Answer</span>
                    </button>
                    {currentCard.hint && (
                      <button
                        type="button"
                        onClick={() => setShowCardHint((v) => !v)}
                        className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>{showCardHint ? 'Hide Hint' : 'Show Hint'}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCardGotIt}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Got it</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCardReviewAgain}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Review again</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setStage('story')}
                  className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Story</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStage('exam')}
                  className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] rounded-lg cursor-pointer"
                >
                  <span>Go to Stage 3: Exam</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs world-text-muted">No flashcards were generated for this lesson.</p>
          )}
        </div>
      )}

      {/* STAGE 3 — EXAM / APPLY */}
      {progress.activeStage === 'exam' && (
        <div className="p-4 space-y-3.5">
          {questions.length === 0 ? (
            <p className="text-xs world-text-muted">No exam questions were generated for this lesson.</p>
          ) : (
            <>
              {/* Question index strip */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {questions.map((q, idx) => {
                    const outcome = evaluateQuestion(q);
                    const isCurrent = idx === progress.examIndex;
                    let cls =
                      'w-7 h-7 rounded-lg border text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ';
                    if (isCurrent) {
                      cls += 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-text)]';
                    } else if (outcome === true) {
                      cls += 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
                    } else if (outcome === false) {
                      cls += 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300';
                    } else {
                      cls += 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted';
                    }
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() =>
                          setProgress((prev) => ({ ...prev, examIndex: idx }))
                        }
                        className={cls}
                        aria-label={`Question ${idx + 1}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] world-text-muted tabular-nums">
                  Score: <strong className="world-text">{examSummary.correctCount}/{examSummary.gradedCount}</strong> checked
                </span>
              </div>

              {currentQuestion && (() => {
                const outcome = evaluateQuestion(currentQuestion);
                const isChecked = checkedSet.has(currentQuestion.id);
                const objective = isObjectiveChoiceFormat(currentQuestion);
                const currentAnswer = progress.answersByQId[currentQuestion.id];
                const canCheck =
                  objective
                    ? typeof currentAnswer === 'number'
                    : String(currentAnswer ?? '').trim().length > 0;
                const loggedToBlack = progress.loggedWeakQIds.includes(currentQuestion.id);

                return (
                  <div className="rounded-2xl border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-wider world-text-muted">
                      <span>{FORMAT_LABELS[currentQuestion.format]}</span>
                      <span>{currentQuestion.conceptTag}</span>
                    </div>

                    <p className="text-xs sm:text-[13px] font-medium leading-relaxed world-text">
                      {currentQuestion.prompt}
                    </p>

                    {/* Multiple Choice / True-False / Scenario */}
                    {objective && currentQuestion.options && (
                      <div className="space-y-1.5">
                        {currentQuestion.options.map((opt, idx) => {
                          const picked = currentAnswer === idx;
                          const right = idx === currentQuestion.correctIndex;
                          let btnCls =
                            'w-full text-left text-xs px-3 py-2 rounded-lg border transition-colors cursor-pointer ';
                          if (!isChecked) {
                            btnCls += picked
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] world-text font-medium'
                              : 'border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--accent-primary)] world-text';
                          } else if (right) {
                            btnCls +=
                              'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium';
                          } else if (picked && !right) {
                            btnCls +=
                              'border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300';
                          } else {
                            btnCls += 'border-[var(--world-border)] opacity-60 world-text-muted';
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={isChecked}
                              onClick={() => handleSelectOption(currentQuestion.id, idx)}
                              className={btnCls}
                            >
                              {currentQuestion.format !== 'true_false' && (
                                <span className="font-mono mr-1.5">
                                  {String.fromCharCode(65 + idx)}.
                                </span>
                              )}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Fill in the Blank */}
                    {currentQuestion.format === 'fill_in_blank' && (
                      <input
                        type="text"
                        disabled={isChecked}
                        value={String(currentAnswer ?? '')}
                        onChange={(e) => handleTextAnswer(currentQuestion.id, e.target.value)}
                        placeholder="Type your concise answer..."
                        className="world-input w-full text-xs px-3 py-2 rounded-lg"
                      />
                    )}

                    {/* Problem Solving */}
                    {currentQuestion.format === 'problem_solving' && (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          disabled={outcome !== null}
                          value={String(currentAnswer ?? '')}
                          onChange={(e) => handleTextAnswer(currentQuestion.id, e.target.value)}
                          placeholder="Write your step-by-step reasoning or solution..."
                          className="world-input w-full text-xs px-3 py-2 rounded-lg resize-y"
                        />
                        {showSampleSolution[currentQuestion.id] &&
                          (currentQuestion.sampleSolution || currentQuestion.acceptedAnswers?.[0]) && (
                            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1.5">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                                Reference Solution
                              </p>
                              <p className="text-xs leading-relaxed world-text whitespace-pre-line">
                                {currentQuestion.sampleSolution ||
                                  currentQuestion.acceptedAnswers?.join(' / ')}
                              </p>
                              {outcome === null && (
                                <div className="flex flex-wrap gap-2 pt-2">
                                  <button
                                    type="button"
                                    onClick={() => handleProblemSelfCheck(currentQuestion.id, 'correct')}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    I solved it correctly
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleProblemSelfCheck(currentQuestion.id, 'missed')}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300 cursor-pointer"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    I missed this
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                      </div>
                    )}

                    {/* Action Button Before Checking */}
                    {!isChecked && (
                      <button
                        type="button"
                        disabled={!canCheck}
                        onClick={() => handleCheckQuestion(currentQuestion)}
                        className="world-btn-primary px-3.5 py-1.5 text-xs font-medium rounded-lg disabled:opacity-45 cursor-pointer"
                      >
                        {currentQuestion.format === 'problem_solving'
                          ? 'Compare with Reference Solution'
                          : 'Check Answer'}
                      </button>
                    )}

                    {/* Feedback & Misconception Diagnosis */}
                    {outcome !== null && (
                      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-2 text-xs">
                        <div className="flex items-start gap-2">
                          {outcome ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                          )}
                          <p className="leading-relaxed world-text">
                            <strong>{outcome ? 'Correct.' : 'Not quite right.'}</strong>{' '}
                            {outcome
                              ? currentQuestion.explanationCorrect
                              : currentQuestion.explanationIncorrect ||
                                currentQuestion.explanationCorrect}
                          </p>
                        </div>

                        {currentQuestion.format === 'fill_in_blank' &&
                          !outcome &&
                          currentQuestion.acceptedAnswers?.length ? (
                            <p className="text-[11px] world-text-muted">
                              Expected answer:{' '}
                              <strong className="world-text">
                                {currentQuestion.acceptedAnswers.join(' / ')}
                              </strong>
                            </p>
                          ) : null}

                        {!outcome && (
                          <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-200">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              <strong>Common misconception:</strong> {currentQuestion.misconception}
                            </span>
                          </div>
                        )}

                        {!outcome && onLogWeakConcept && (
                          <div className="pt-0.5">
                            {loggedToBlack ? (
                              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                Saved to Black Notebook for spaced reassessment.
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleLogMissedToNotebook(currentQuestion)}
                                className="world-btn-soft inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg cursor-pointer"
                              >
                                <BookMarked className="w-3.5 h-3.5 text-rose-500" />
                                Log missed concept to Black Notebook
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Prev / Next navigation */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={progress.examIndex === 0}
                        onClick={() =>
                          setProgress((prev) => ({
                            ...prev,
                            examIndex: Math.max(0, prev.examIndex - 1),
                          }))
                        }
                        className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={progress.examIndex >= questions.length - 1}
                        onClick={() =>
                          setProgress((prev) => ({
                            ...prev,
                            examIndex: Math.min(questions.length - 1, prev.examIndex + 1),
                          }))
                        }
                        className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg disabled:opacity-40 cursor-pointer"
                      >
                        <span>Next</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Exam Results Summary */}
              {examSummary.complete && (
                <div className="rounded-xl border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold world-text">
                      Exam Complete · {examSummary.correctCount} of {questions.length} correct (
                      {Math.round((examSummary.correctCount / questions.length) * 100)}%)
                    </p>
                    <button
                      type="button"
                      onClick={handleResetExam}
                      className="text-[11px] world-text-muted hover:world-text inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Retake
                    </button>
                  </div>

                  {examSummary.weakTags.length > 0 && (
                    <p className="text-[11px] world-text-muted">
                      Focus areas to strengthen:{' '}
                      <strong className="world-text">{examSummary.weakTags.join(', ')}</strong>
                    </p>
                  )}

                  <p className="text-xs leading-relaxed world-text">
                    <strong className="text-[var(--accent-primary)]">Recommended next step:</strong>{' '}
                    {lessonKit.studyNextRecommendation}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {examSummary.weakTags.length > 0 && (
                      <button
                        type="button"
                        onClick={handleJumpToWeakFlashcards}
                        className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Review Weak Flashcards</span>
                      </button>
                    )}
                    {onAskAstra && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskAstra(
                            examSummary.weakTags.length > 0
                              ? `I scored ${examSummary.correctCount}/${questions.length} on the "${lessonKit.topic}" exam and missed: ${examSummary.weakTags.join(', ')}. Re-teach those weak concepts simply and give me one targeted drill.`
                              : `I scored ${examSummary.correctCount}/${questions.length} on the "${lessonKit.topic}" exam. Challenge me with one harder application problem.`
                          )
                        }
                        className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>Practice Weak Areas with Astra</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
