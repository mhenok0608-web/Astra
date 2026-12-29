import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  Lightbulb,
  LineChart,
  Lock,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  MASTERY_LABELS,
  MASTERY_POINTS_MAP,
  type Khan13AttemptLog,
  type Khan13CheckpointQuiz,
  type Khan13Course,
  type Khan13MasteryLevel,
  type Khan13MistakeEntry,
  type Khan13PersistedState,
  type Khan13Question,
  type Khan13Skill,
  type Khan13SkillState,
  type Khan13Unit,
} from '../types/khan13Mastery';
import { KhanMathText } from './KhanMathText';
import { KhanVisualRenderer } from './KhanVisualRenderer';
import { Khan13GraphExplorer } from './Khan13GraphExplorer';
import { safeFetchJson } from '../utils/safeApiClient';

export type PlayerMode =
  | { kind: 'learn'; unitId: string; skillId: string }
  | { kind: 'practice'; unitId: string; skillId: string }
  | { kind: 'checkpoint'; unitId: string; checkpointId: string }
  | { kind: 'unit_test'; unitId: string }
  | { kind: 'black_notebook' }
  | { kind: 'analytics' }
  | { kind: 'grapher' };

export interface SkillReportRow {
  skillId: string;
  skillTitle: string;
  correct: number;
  total: number;
  previousLevel: Khan13MasteryLevel;
  newLevel: Khan13MasteryLevel;
  downgraded: boolean;
}

export interface RunnerResultSummary {
  kind: 'practice' | 'checkpoint' | 'unit_test';
  title: string;
  score: number;
  total: number;
  pct: number;
  passed: boolean;
  message: string;
  skillBreakdown: SkillReportRow[];
}

export interface GradeInfo {
  isCorrect: boolean;
  userDisplay: string;
  correctDisplay: string;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

interface Khan13PlayerPanelProps {
  course: Khan13Course;
  state: Khan13PersistedState;
  mode: PlayerMode;
  activeUnit: Khan13Unit;
  activeSkill?: Khan13Skill;
  activeCheckpoint?: Khan13CheckpointQuiz;
  skillStateOf: (skillId: string) => Khan13SkillState;
  gradeQuestion: (q: Khan13Question, val: string | number | undefined) => GradeInfo;
  currentIdx: number;
  setCurrentIdx: (idx: number) => void;
  answers: Record<string, string | number>;
  setAnswer: (qId: string, val: string | number) => void;
  checkedMap: Record<string, boolean>;
  hintStep: Record<string, number>;
  onRevealHint: (qId: string, maxHints: number) => void;
  onCheckQuestion: (q: Khan13Question, skillId: string, sourceLabel: string) => void;
  onFinishRunner: () => void;
  runnerResult: RunnerResultSummary | null;
  timerEnabled: boolean;
  setTimerEnabled: (enabled: boolean) => void;
  timerRunning: boolean;
  setTimerRunning: (running: boolean) => void;
  timeLeft: number;
  onCloseMobile: () => void;
  onOpenLearn: (unitId: string, skillId: string) => void;
  onOpenPractice: (unitId: string, skillId: string) => void;
  onRetryRunner: () => void;
  onOpenBlackNotebook: () => void;
  onToggleMistakeResolved: (id: string) => void;
  totalPoints: number;
  masteryCounts: Record<Khan13MasteryLevel, number>;
}

export const Khan13PlayerPanel: React.FC<Khan13PlayerPanelProps> = ({
  course,
  state,
  mode,
  activeUnit,
  activeSkill,
  activeCheckpoint,
  gradeQuestion,
  currentIdx,
  setCurrentIdx,
  answers,
  setAnswer,
  checkedMap,
  hintStep,
  onRevealHint,
  onCheckQuestion,
  onFinishRunner,
  runnerResult,
  timerEnabled,
  setTimerEnabled,
  timerRunning,
  setTimerRunning,
  timeLeft,
  onCloseMobile,
  onOpenLearn,
  onOpenPractice,
  onRetryRunner,
  onOpenBlackNotebook,
  onToggleMistakeResolved,
  totalPoints,
  masteryCounts,
}) => {
  const [showLessonGrapher, setShowLessonGrapher] = useState(false);
  const [checkChoice, setCheckChoice] = useState<number | null>(null);
  const [checkSubmitted, setCheckSubmitted] = useState(false);

  const [nbFilter, setNbFilter] = useState<'all' | 'open' | 'resolved' | 'unit'>('all');
  const [expandedSolutionId, setExpandedSolutionId] = useState<string | null>(null);
  const [retryQ, setRetryQ] = useState<Khan13Question | null>(null);
  const [retryAns, setRetryAns] = useState<number | string | undefined>(undefined);
  const [retryChecked, setRetryChecked] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [retryLoading, setRetryLoading] = useState(false);
  const [aiNoteReply, setAiNoteReply] = useState<Record<string, string>>({});
  const [aiNoteError, setAiNoteError] = useState<Record<string, string>>({});
  const [aiNoteLoadingId, setAiNoteLoadingId] = useState<string | null>(null);

  const lessonCheckQ = activeSkill?.practiceQuestions[0];
  React.useEffect(() => {
    setCheckChoice(null);
    setCheckSubmitted(false);
    setShowLessonGrapher(false);
  }, [activeSkill?.id, mode.kind]);

  const runnerQuestions: Khan13Question[] = useMemo(() => {
    if (mode.kind === 'practice' && activeSkill) return activeSkill.practiceQuestions;
    if (mode.kind === 'checkpoint' && activeCheckpoint) return activeCheckpoint.questions;
    if (mode.kind === 'unit_test') return activeUnit.unitTest.questions;
    return [];
  }, [mode.kind, activeSkill, activeCheckpoint, activeUnit.unitTest.questions]);

  const activeQ = runnerQuestions[Math.min(currentIdx, Math.max(0, runnerQuestions.length - 1))];
  const skillIndexInUnit = activeSkill
    ? activeUnit.skills.findIndex((s) => s.id === activeSkill.id) + 1
    : 0;

  const runnerTitle =
    mode.kind === 'practice' && activeSkill
      ? `Practice: Skill ${skillIndexInUnit} of ${activeUnit.skills.length}`
      : mode.kind === 'checkpoint' && activeCheckpoint
        ? activeCheckpoint.title
        : mode.kind === 'unit_test'
          ? `${activeUnit.title.split(':')[0]} Test — Comprehensive`
          : '';

  const runnerSubtitle =
    mode.kind === 'practice' && activeSkill
      ? activeSkill.title
      : mode.kind === 'checkpoint' && activeCheckpoint
        ? `Checkpoint Quiz · ${runnerQuestions.length} Questions · Pass 80% for Proficient`
        : mode.kind === 'unit_test'
          ? `Covers all ${activeUnit.skills.length} skills · Pass 80% for Mastered`
          : '';

  const sourceLabelFor = (q: Khan13Question): string => {
    if (mode.kind === 'practice' && activeSkill) {
      return `${activeUnit.title.split(':')[0]} · ${activeSkill.title} (Practice)`;
    }
    if (mode.kind === 'checkpoint' && activeCheckpoint) {
      return `${activeUnit.title.split(':')[0]} · ${activeCheckpoint.title}`;
    }
    return `${activeUnit.title.split(':')[0]} · Unit Test (Q${runnerQuestions.indexOf(q) + 1})`;
  };

  const filteredMistakes = useMemo(() => {
    return state.mistakes.filter((m) => {
      if (nbFilter === 'open') return !m.resolved;
      if (nbFilter === 'resolved') return m.resolved;
      if (nbFilter === 'unit') return m.unitNumber === activeUnit.unitNumber;
      return true;
    });
  }, [state.mistakes, nbFilter, activeUnit.unitNumber]);

  const handleRetrySimilar = async (entry: Khan13MistakeEntry) => {
    setRetryError(null);
    setRetryChecked(false);
    setRetryAns(undefined);
    const unitObj = course.units.find((u) => u.unitNumber === entry.unitNumber) || activeUnit;
    const skillObj = unitObj.skills.find((s) => s.id === entry.skillId);
    const localMatch =
      skillObj?.practiceQuestions.find((q) => q.prompt !== entry.prompt) ||
      skillObj?.practiceQuestions[0] ||
      unitObj.skills[0]?.practiceQuestions[0] ||
      null;

    if (localMatch) setRetryQ(localMatch);

    setRetryLoading(true);
    const res = await safeFetchJson<{ question?: Khan13Question; error?: string }>(
      '/api/khan13/generate-question',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseTitle: course.shortTitle,
          conceptTitle: entry.skillTitle,
          unitNumber: entry.unitNumber,
          difficulty: entry.unitNumber <= 5 ? 'foundation' : entry.unitNumber <= 9 ? 'intermediate' : 'advanced',
        }),
      },
      { serviceLabel: 'Similar Question Generator', timeoutMs: 22_000 }
    );
    setRetryLoading(false);
    if (res.ok && res.data?.question) {
      setRetryQ(res.data.question);
    } else if (!localMatch) {
      setRetryError(res.error || res.data?.error || 'Could not load a similar question right now.');
    } else {
      setRetryError('Showing verified offline drill from this skill (AI generator currently unavailable).');
    }
  };

  const handleAskAiMistake = async (entry: Khan13MistakeEntry) => {
    setAiNoteLoadingId(entry.id);
    setAiNoteError((prev) => ({ ...prev, [entry.id]: '' }));
    const res = await safeFetchJson<{ reply?: string; error?: string }>(
      '/api/khan13/tutor',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseTitle: course.shortTitle,
          skillTitle: entry.skillTitle,
          prerequisiteLabel: entry.prerequisiteLabel,
          question: entry.prompt,
          userAnswer: entry.userAnswer,
          correctAnswer: entry.correctAnswer,
          repeatCount: entry.repeatCount,
        }),
      },
      { serviceLabel: 'Adaptive AI Tutor', timeoutMs: 25_000 }
    );
    setAiNoteLoadingId(null);
    if (!res.ok || !res.data?.reply) {
      setAiNoteError((prev) => ({
        ...prev,
        [entry.id]: res.error || res.data?.error || 'AI tutor unavailable right now. Review the worked solution below.',
      }));
      return;
    }
    setAiNoteReply((prev) => ({ ...prev, [entry.id]: res.data!.reply! }));
  };

  const headerBadge =
    mode.kind === 'learn'
      ? { label: 'Interactive Lesson', cls: 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30' }
      : mode.kind === 'practice'
        ? { label: 'Skill Practice', cls: 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30' }
        : mode.kind === 'checkpoint'
          ? { label: 'Checkpoint Quiz', cls: 'bg-[var(--accent-sky-soft)] text-[var(--accent-sky)] border-[var(--accent-sky)]/35' }
          : mode.kind === 'unit_test'
            ? { label: 'Unit Test', cls: 'bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] border-[var(--accent-secondary)]/35' }
            : mode.kind === 'black_notebook'
              ? { label: 'Black Notebook', cls: 'bg-[var(--world-surface-soft)] text-[var(--world-text)] border-[var(--world-border-strong)]' }
              : mode.kind === 'analytics'
                ? { label: 'Course Analytics', cls: 'bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] border-[var(--accent-secondary)]/30' }
                : { label: 'Graph Explorer', cls: 'bg-[var(--accent-sky-soft)] text-[var(--accent-sky)] border-[var(--accent-sky)]/30' };

  return (
    <aside
      aria-label="Interactive lesson and question player"
      className="flex flex-col h-full bg-[var(--world-surface)] text-[var(--world-text)] border border-[var(--world-border)] lg:border-0 lg:border-l rounded-xl lg:rounded-none overflow-hidden"
    >
      {/* Player Sticky Header */}
      <div className="shrink-0 px-4 py-3 border-b border-[var(--world-border)] bg-[var(--world-surface-soft)] flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          <span className={`px-2 py-0.5 text-[11px] font-semibold rounded border shrink-0 ${headerBadge.cls}`}>
            {headerBadge.label}
          </span>
          {(mode.kind === 'practice' || mode.kind === 'checkpoint' || mode.kind === 'unit_test') &&
            runnerQuestions.length > 0 &&
            !runnerResult && (
              <span className="text-xs font-medium text-[var(--world-text-muted)] truncate">
                Q{currentIdx + 1} of {runnerQuestions.length}
              </span>
            )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {(mode.kind === 'checkpoint' || mode.kind === 'unit_test' || mode.kind === 'practice') && !runnerResult && (
            <button
              type="button"
              onClick={() => {
                const next = !timerEnabled;
                setTimerEnabled(next);
                setTimerRunning(next);
              }}
              className={`px-2 py-1 rounded text-[11px] font-medium border flex items-center gap-1 cursor-pointer transition-colors ${
                timerEnabled
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                  : 'bg-[var(--world-surface)] border-[var(--world-border)] text-[var(--world-text-muted)] hover:border-[var(--world-border-strong)]'
              }`}
              title="Toggle optional pacing timer (never penalizes untimed practice)"
            >
              <Clock className="w-3 h-3" />
              {timerEnabled ? formatClock(timeLeft) : 'Untimed'}
            </button>
          )}
          {timerEnabled && !runnerResult && (mode.kind === 'checkpoint' || mode.kind === 'unit_test' || mode.kind === 'practice') && (
            <button
              type="button"
              onClick={() => setTimerRunning(!timerRunning)}
              className="p-1 rounded border border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)] hover:text-[var(--world-text)] cursor-pointer"
              aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
            >
              {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1 rounded border border-transparent hover:border-[var(--world-border)] hover:bg-[var(--world-surface)] text-[var(--world-text-muted)] cursor-pointer"
            aria-label="Close right player panel"
            title="Close panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Independently Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
        {/* ================= MODE 1: LEARN ARTICLE ================= */}
        {mode.kind === 'learn' && activeSkill && (
          <>
            <div className="space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-secondary)]">
                {activeUnit.title.split(':')[0]} · Skill {skillIndexInUnit} of {activeUnit.skills.length} · {activeSkill.domainLabel}
              </div>
              <h3 className="font-serif-display text-lg font-bold text-[var(--world-text)] leading-snug">
                {activeSkill.title}
              </h3>
              <p className="text-xs text-[var(--world-text-muted)]">
                {activeSkill.singleConcept} · ~{activeSkill.estimatedMinutes} min · Reading this lesson never awards unearned points.
              </p>
            </div>

            {/* Beginner Hook */}
            <div className="p-3 rounded-lg bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--accent-primary)] mb-1">
                Why This Matters
              </div>
              <p className="text-[13px] text-[var(--world-text)] leading-relaxed">
                <KhanMathText text={activeSkill.learn.hook} />
              </p>
            </div>

            {/* First-Principles Teaching */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--world-text-muted)]">
                Learn From Zero — First Principles
              </h4>
              {activeSkill.learn.explanation.map((para, i) => (
                <p key={i} className="text-[13px] text-[var(--world-text)] leading-relaxed">
                  <KhanMathText text={para} />
                </p>
              ))}
            </div>

            {/* Formula Card */}
            {activeSkill.learn.formulaCard && (
              <div className="p-3.5 rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)] space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--world-text-soft)]">
                  {activeSkill.learn.formulaCard.label}
                </div>
                <div className="text-base font-semibold text-[var(--world-text)] overflow-x-auto py-0.5">
                  <KhanMathText text={`$$${activeSkill.learn.formulaCard.formula}$$`} />
                </div>
                <p className="text-xs text-[var(--world-text-muted)]">
                  <KhanMathText text={activeSkill.learn.formulaCard.note} />
                </p>
              </div>
            )}

            {/* Definitions */}
            {activeSkill.learn.definitions.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--world-text-muted)]">
                  Key Definitions
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  {activeSkill.learn.definitions.map((d, i) => (
                    <div key={i} className="p-2.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)]/50">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs font-bold text-[var(--world-text)]">{d.term}</span>
                        {d.symbol && (
                          <span className="text-xs text-[var(--accent-secondary)] font-mono">
                            <KhanMathText text={d.symbol} />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--world-text-muted)] mt-0.5 leading-relaxed">
                        <KhanMathText text={d.meaning} />
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Real-World Analogy */}
            <div className="p-3 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)]">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--world-text-muted)] mb-0.5">
                Real-World Connection
              </div>
              <p className="text-xs text-[var(--world-text)] leading-relaxed">
                <KhanMathText text={activeSkill.learn.realWorldApp} />
              </p>
            </div>

            {/* Theme-Adaptive Inline SVG Visual Diagram */}
            {activeSkill.learn.visual && (
              <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1.5 overflow-x-auto">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--world-text-soft)]">
                  Visual Diagram
                </div>
                <KhanVisualRenderer visual={activeSkill.learn.visual} />
              </div>
            )}

            {/* Interactive Graph Explorer Toggle */}
            {(activeSkill.enableGrapher || course.id !== 'act_science_13') && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowLessonGrapher((v) => !v)}
                  className="w-full py-2 px-3 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--world-border-strong)] text-xs font-semibold text-[var(--world-text)] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <LineChart className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  {showLessonGrapher ? 'Hide Interactive Graph Explorer' : 'Open Interactive Graph Explorer (Sliders)'}
                </button>
                {showLessonGrapher && (
                  <div className="rounded-lg border border-[var(--world-border)] p-2 bg-[var(--world-surface)]">
                    <Khan13GraphExplorer initialExpressions={activeSkill.defaultGraphExprs} />
                  </div>
                )}
              </div>
            )}

            {/* Two Worked Examples */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--world-text-muted)]">
                Worked Examples ({activeSkill.learn.workedExamples.length})
              </h4>
              {activeSkill.learn.workedExamples.map((ex) => (
                <div key={ex.id} className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] overflow-hidden">
                  <div className="px-3 py-2 bg-[var(--world-surface-soft)] border-b border-[var(--world-border)] flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--world-text)]">{ex.title}</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--world-surface)] border border-[var(--world-border)] text-[var(--world-text-muted)]">
                      {ex.difficulty}
                    </span>
                  </div>
                  <div className="p-3 space-y-2.5">
                    <p className="text-xs font-medium text-[var(--world-text)] leading-relaxed">
                      <KhanMathText text={ex.problem} />
                    </p>
                    <ol className="space-y-2">
                      {ex.steps.map((st) => (
                        <li key={st.stepNumber} className="text-xs flex items-start gap-2">
                          <span className="w-5 h-5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold flex items-center justify-center shrink-0 text-[10px] mt-0.5">
                            {st.stepNumber}
                          </span>
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold text-[var(--world-text)]">
                              <KhanMathText text={st.expression} />
                            </div>
                            <div className="text-[var(--world-text-muted)] leading-relaxed">
                              <KhanMathText text={st.whyNecessary} />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                    <div className="pt-2 border-t border-[var(--world-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[var(--accent-sage)]">
                        Answer: <KhanMathText text={ex.finalAnswer} />
                      </span>
                      <span className="text-[11px] text-[var(--world-text-soft)]">{ex.takeaway}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Common Mistakes & Exam Trap */}
            <div className="p-3 rounded-lg bg-[var(--accent-rose-soft)] border border-[var(--accent-rose)]/30 space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--accent-rose)] flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Common Mistake &amp; Exam Trap
              </div>
              <p className="text-xs text-[var(--world-text)] leading-relaxed">
                <KhanMathText text={activeSkill.learn.commonTrap} />
              </p>
            </div>

            {/* Quick Understanding Check (0 pts warm-up) */}
            {lessonCheckQ && lessonCheckQ.format === 'mcq' && lessonCheckQ.options && (
              <div className="p-3.5 rounded-lg border border-[var(--accent-secondary)]/35 bg-[var(--accent-secondary-soft)] space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--accent-secondary)]">
                  Quick Understanding Check (Warm-up · 0 pts)
                </div>
                <p className="text-xs font-medium text-[var(--world-text)] leading-relaxed">
                  <KhanMathText text={lessonCheckQ.prompt} />
                </p>
                <div className="space-y-1.5">
                  {lessonCheckQ.options.slice(0, 4).map((opt, idx) => {
                    const selected = checkChoice === idx;
                    const isRight = idx === lessonCheckQ.correctIndex;
                    let cls = 'border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--accent-secondary)]';
                    if (checkSubmitted) {
                      if (isRight) cls = 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--world-text)]';
                      else if (selected) cls = 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--world-text)]';
                    } else if (selected) {
                      cls = 'border-[var(--accent-secondary)] bg-[var(--world-surface)] ring-1 ring-[var(--accent-secondary)]';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={checkSubmitted}
                        onClick={() => setCheckChoice(idx)}
                        className={`w-full text-left px-2.5 py-2 rounded-md border text-xs flex items-center gap-2 cursor-pointer transition-colors ${cls}`}
                      >
                        <span className="w-5 h-5 rounded-full border border-[var(--world-border-strong)] flex items-center justify-center text-[10px] font-bold shrink-0">
                          {OPTION_LETTERS[idx]}
                        </span>
                        <span className="min-w-0 text-[var(--world-text)]">
                          <KhanMathText text={opt} />
                        </span>
                      </button>
                    );
                  })}
                </div>
                {!checkSubmitted ? (
                  <button
                    type="button"
                    disabled={checkChoice === null}
                    onClick={() => setCheckSubmitted(true)}
                    className="px-3 py-1.5 rounded-md bg-[var(--accent-secondary)] text-[var(--accent-primary-text)] text-xs font-semibold disabled:opacity-45 cursor-pointer hover:opacity-90"
                  >
                    Check Warm-up
                  </button>
                ) : (
                  <div className="text-xs leading-relaxed text-[var(--world-text)] pt-1 border-t border-[var(--world-border)]">
                    <span className={`font-bold ${checkChoice === lessonCheckQ.correctIndex ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-rose)]'}`}>
                      {checkChoice === lessonCheckQ.correctIndex ? 'Spot on! ' : 'Good catch — '}
                    </span>
                    <KhanMathText text={lessonCheckQ.explanation} />
                  </div>
                )}
              </div>
            )}

            {/* Primary CTA: Start Practice (4 Questions) */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenPractice(activeUnit.id, activeSkill.id)}
                className="world-btn-primary w-full py-2.5 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                Start Practice (4 Questions)
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        {/* ================= MODE 2: PRACTICE / QUIZ / UNIT TEST ================= */}
        {(mode.kind === 'practice' || mode.kind === 'checkpoint' || mode.kind === 'unit_test') && (
          <>
            {runnerResult ? (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-xl border ${
                    runnerResult.passed
                      ? 'bg-[var(--accent-sage-soft)] border-[var(--accent-sage)]/40'
                      : 'bg-[var(--accent-brass-soft)] border-[var(--accent-brass)]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--world-text-muted)]">
                        Assessment Report
                      </div>
                      <h3 className="text-base font-bold text-[var(--world-text)] mt-0.5">
                        {runnerResult.title}
                      </h3>
                    </div>
                    <div
                      className={`text-2xl font-extrabold tabular-nums ${
                        runnerResult.passed ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-brass)]'
                      }`}
                    >
                      {runnerResult.pct}%
                    </div>
                  </div>
                  <p className="text-xs text-[var(--world-text)] mt-2 leading-relaxed">
                    <strong>
                      {runnerResult.score} / {runnerResult.total} correct.
                    </strong>{' '}
                    {runnerResult.message}
                  </p>
                </div>

                {/* Skill-by-Skill Evidence Breakdown */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--world-text-muted)]">
                    Skill-by-Skill Mastery Evidence
                  </h4>
                  <div className="divide-y divide-[var(--world-border)] rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] overflow-hidden">
                    {runnerResult.skillBreakdown.map((row) => (
                      <div key={row.skillId} className="p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-semibold text-[var(--world-text)] truncate">
                            {row.skillTitle}
                          </div>
                          <div className="text-[11px] text-[var(--world-text-muted)] flex flex-wrap items-center gap-1.5">
                            <span
                              className={
                                row.correct === row.total
                                  ? 'text-[var(--accent-sage)] font-semibold'
                                  : 'text-[var(--accent-rose)] font-semibold'
                              }
                            >
                              {row.correct}/{row.total} right
                            </span>
                            <span>·</span>
                            <span>
                              {MASTERY_LABELS[row.previousLevel]} →{' '}
                              <strong className="text-[var(--accent-secondary)]">{MASTERY_LABELS[row.newLevel]}</strong>
                            </span>
                            {row.downgraded && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--accent-brass-soft)] text-[var(--accent-brass)] font-semibold text-[10px]">
                                Dropped to Proficient · Review
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0">
                          {row.newLevel === 'mastered' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-secondary)] text-[var(--accent-primary-text)] text-[10px] font-bold">
                              <Crown className="w-3 h-3" /> Mastered
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenLearn(activeUnit.id, row.skillId)}
                              className="px-2 py-1 rounded border border-[var(--world-border)] text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] cursor-pointer"
                            >
                              Review
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onRetryRunner}
                    className="world-btn-primary flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Try Again
                  </button>
                  <button
                    type="button"
                    onClick={onOpenBlackNotebook}
                    className="flex-1 py-2 px-3 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--world-border-strong)] text-[var(--world-text)] text-xs font-semibold cursor-pointer"
                  >
                    Open Black Notebook
                  </button>
                </div>
              </div>
            ) : activeQ ? (
              <>
                <div className="space-y-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--world-text-soft)]">
                      {runnerTitle} · Question {currentIdx + 1} of {runnerQuestions.length}
                    </div>
                    <h3 className="text-sm font-bold text-[var(--world-text)] mt-0.5 leading-snug">
                      {runnerSubtitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {runnerQuestions.map((q, idx) => {
                      const isCurr = idx === currentIdx;
                      const isChecked = !!checkedMap[q.id];
                      const ok = isChecked && gradeQuestion(q, answers[q.id]).isCorrect;
                      let dotCls = 'bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] border border-[var(--world-border)]';
                      if (isChecked) {
                        dotCls = ok
                          ? 'bg-[var(--accent-sage)] text-[var(--accent-primary-text)] border border-[var(--accent-sage)]'
                          : 'bg-[var(--accent-rose)] text-[var(--accent-primary-text)] border border-[var(--accent-rose)]';
                      } else if (answers[q.id] !== undefined && String(answers[q.id]).trim() !== '') {
                        dotCls = 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/40';
                      }
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIdx(idx)}
                          className={`w-7 h-7 rounded-md text-[11px] font-bold flex items-center justify-center cursor-pointer transition-all ${dotCls} ${
                            isCurr ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--world-surface)]' : ''
                          }`}
                          aria-label={`Go to question ${idx + 1}`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeQ.passage && (
                  <div className="p-3 rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)] text-xs text-[var(--world-text)] leading-relaxed">
                    <KhanMathText text={activeQ.passage} />
                  </div>
                )}

                {activeQ.visual && (
                  <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2.5 overflow-x-auto">
                    <KhanVisualRenderer visual={activeQ.visual} />
                  </div>
                )}

                <div className="text-[14px] font-medium text-[var(--world-text)] leading-relaxed">
                  <KhanMathText text={activeQ.prompt} />
                </div>

                {(() => {
                  const isChecked = !!checkedMap[activeQ.id];
                  const val = answers[activeQ.id];
                  const grade = isChecked ? gradeQuestion(activeQ, val) : null;
                  const hintsShown = hintStep[activeQ.id] || 0;
                  const hintsAllowed = mode.kind !== 'unit_test';
                  const hasAnswer = val !== undefined && String(val).trim() !== '';
                  const allChecked = runnerQuestions.every((q) => !!checkedMap[q.id]);

                  return (
                    <>
                      {activeQ.format === 'written' ? (
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[var(--world-text-muted)]">
                            Enter your response (number or simplified value):
                          </label>
                          <input
                            type="text"
                            disabled={isChecked}
                            value={typeof val === 'string' ? val : ''}
                            onChange={(e) => setAnswer(activeQ.id, e.target.value)}
                            placeholder="Type answer..."
                            className="w-full px-3 py-2.5 rounded-lg border border-[var(--world-border-strong)] bg-[var(--world-surface)] text-sm font-medium text-[var(--world-text)] placeholder:text-[var(--world-text-soft)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] disabled:opacity-65"
                          />
                        </div>
                      ) : (
                        <div className="space-y-2" role="radiogroup" aria-label="Answer choices">
                          {(activeQ.options || []).slice(0, 4).map((opt, idx) => {
                            const selected = val === idx;
                            const isRight = idx === activeQ.correctIndex;
                            let cardCls = 'border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]/50';
                            let badgeCls = 'border-[var(--world-border-strong)] text-[var(--world-text-muted)] bg-[var(--world-surface-soft)]';
                            if (isChecked) {
                              if (isRight) {
                                cardCls = 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)]';
                                badgeCls = 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-[var(--accent-primary-text)]';
                              } else if (selected) {
                                cardCls = 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]';
                                badgeCls = 'border-[var(--accent-rose)] bg-[var(--accent-rose)] text-[var(--accent-primary-text)]';
                              } else {
                                cardCls = 'border-[var(--world-border)] bg-[var(--world-surface-soft)] opacity-70';
                              }
                            } else if (selected) {
                              cardCls = 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] ring-1 ring-[var(--accent-primary)]';
                              badgeCls = 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-text)]';
                            }

                            return (
                              <button
                                key={idx}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                disabled={isChecked}
                                onClick={() => setAnswer(activeQ.id, idx)}
                                className={`w-full text-left p-3 rounded-lg border text-[13px] flex items-start gap-3 transition-all cursor-pointer disabled:cursor-default ${cardCls}`}
                              >
                                <span
                                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${badgeCls}`}
                                >
                                  {OPTION_LETTERS[idx]}
                                </span>
                                <span className="min-w-0 leading-snug text-[var(--world-text)] flex-1">
                                  <KhanMathText text={opt} />
                                </span>
                                {isChecked && isRight && (
                                  <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)] shrink-0 mt-0.5" />
                                )}
                                {isChecked && selected && !isRight && (
                                  <XCircle className="w-4 h-4 text-[var(--accent-rose)] shrink-0 mt-0.5" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Progressive Hints (disabled on Unit Tests) */}
                      {hintsAllowed && hintsShown > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {activeQ.hints.slice(0, hintsShown).map((h, i) => (
                            <div
                              key={i}
                              className="p-2.5 rounded-lg bg-[var(--accent-brass-soft)] border border-[var(--accent-brass)]/35 text-xs text-[var(--world-text)] leading-relaxed"
                            >
                              <span className="font-bold text-[var(--accent-brass)]">Hint {i + 1}: </span>
                              <KhanMathText text={h} />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Instant Feedback */}
                      {isChecked && grade && (
                        <div
                          className={`p-3.5 rounded-lg border space-y-2 ${
                            grade.isCorrect
                              ? 'bg-[var(--accent-sage-soft)] border-[var(--accent-sage)]/40'
                              : 'bg-[var(--accent-rose-soft)] border-[var(--accent-rose)]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span
                              className={`text-xs font-bold flex items-center gap-1.5 ${
                                grade.isCorrect ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-rose)]'
                              }`}
                            >
                              {grade.isCorrect ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <XCircle className="w-4 h-4" />
                              )}
                              {grade.isCorrect ? 'Correct! Great reasoning.' : 'Not quite — let’s learn from this.'}
                            </span>
                            {!grade.isCorrect && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--world-surface)] border border-[var(--world-border-strong)] text-[var(--world-text)]">
                                Logged to Black Notebook
                              </span>
                            )}
                          </div>

                          {!grade.isCorrect && (
                            <div className="text-xs text-[var(--world-text)]">
                              <strong>Correct answer:</strong>{' '}
                              <KhanMathText text={grade.correctDisplay} />
                            </div>
                          )}

                          {!grade.isCorrect &&
                            typeof val === 'number' &&
                            activeQ.distractorExplanations?.[val] && (
                              <div className="text-xs text-[var(--world-text)] bg-[var(--world-surface)]/80 p-2 rounded border border-[var(--accent-rose)]/25">
                                <strong>Why option {OPTION_LETTERS[val]} misses:</strong>{' '}
                                <KhanMathText text={activeQ.distractorExplanations[val]} />
                              </div>
                            )}

                          <div className="text-xs text-[var(--world-text)] space-y-1 pt-1 border-t border-[var(--world-border)]">
                            <div className="font-bold">Step-by-step explanation:</div>
                            {activeQ.solutionSteps.map((s, si) => (
                              <div key={si} className="leading-relaxed">
                                <span className="font-semibold">{si + 1}. </span>
                                <KhanMathText text={s} />
                              </div>
                            ))}
                            <div className="pt-1 text-[var(--world-text-muted)]">
                              <KhanMathText text={activeQ.explanation} />
                            </div>
                            <div className="pt-1 text-[11px] text-[var(--world-text-soft)]">
                              <strong>Common trap:</strong> {activeQ.commonTrap}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Bottom Controls Bar */}
                      <div className="pt-3 border-t border-[var(--world-border)] flex items-center justify-between gap-2 flex-wrap">
                        {hintsAllowed ? (
                          <button
                            type="button"
                            disabled={hintsShown >= activeQ.hints.length || isChecked}
                            onClick={() => onRevealHint(activeQ.id, activeQ.hints.length)}
                            className="px-3 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--world-border-strong)] disabled:opacity-45 text-xs font-semibold text-[var(--world-text)] flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Lightbulb className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
                            {hintsShown >= activeQ.hints.length
                              ? `All ${activeQ.hints.length} hints shown`
                              : `Get a Hint (Step ${hintsShown + 1} of ${activeQ.hints.length})`}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[var(--world-text-soft)] flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            Hints disabled on Unit Tests
                          </span>
                        )}

                        <div className="flex items-center gap-2">
                          {!isChecked ? (
                            <button
                              type="button"
                              disabled={!hasAnswer}
                              onClick={() =>
                                onCheckQuestion(activeQ, activeQ.skillId, sourceLabelFor(activeQ))
                              }
                              className="world-btn-primary px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-40 cursor-pointer"
                            >
                              Check Answer
                            </button>
                          ) : allChecked ? (
                            <button
                              type="button"
                              onClick={onFinishRunner}
                              className="px-4 py-2 rounded-lg bg-[var(--accent-secondary)] text-[var(--accent-primary-text)] text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity"
                            >
                              Finish &amp; View Report
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                const nextUnchecked = runnerQuestions.findIndex(
                                  (q, qi) => qi > currentIdx && !checkedMap[q.id]
                                );
                                if (nextUnchecked >= 0) setCurrentIdx(nextUnchecked);
                                else {
                                  const anyUnchecked = runnerQuestions.findIndex((q) => !checkedMap[q.id]);
                                  setCurrentIdx(anyUnchecked >= 0 ? anyUnchecked : Math.min(runnerQuestions.length - 1, currentIdx + 1));
                                }
                              }}
                              className="world-btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              Next Question
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </>
            ) : (
              <div className="text-xs text-[var(--world-text-muted)] py-8 text-center">
                Select a skill, checkpoint quiz, or unit test from the center panel to begin.
              </div>
            )}
          </>
        )}

        {/* ================= MODE 3: BLACK NOTEBOOK ================= */}
        {mode.kind === 'black_notebook' && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[var(--world-text)] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
                Black Notebook — Correction Journal
              </h3>
              <p className="text-xs text-[var(--world-text-muted)] leading-relaxed">
                Every incorrect answer is recorded here separately from your mastery score so mistakes guide focused review without erasing progress.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', `All (${state.mistakes.length})`],
                  ['open', `Open (${state.mistakes.filter((m) => !m.resolved).length})`],
                  ['resolved', `Resolved (${state.mistakes.filter((m) => m.resolved).length})`],
                  ['unit', `Unit ${activeUnit.unitNumber}`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setNbFilter(key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                    nbFilter === key
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-[var(--accent-primary)]'
                      : 'bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {retryQ && (
              <div className="p-3.5 rounded-lg border-2 border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--accent-primary)]">
                    Retry Similar Question
                  </span>
                  <button
                    type="button"
                    onClick={() => setRetryQ(null)}
                    className="text-xs text-[var(--world-text-muted)] hover:text-[var(--world-text)] cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
                {retryError && (
                  <div className="text-[11px] text-[var(--accent-brass)] bg-[var(--accent-brass-soft)] px-2 py-1 rounded border border-[var(--accent-brass)]/30">
                    {retryError}
                  </div>
                )}
                <p className="text-xs font-medium text-[var(--world-text)]">
                  <KhanMathText text={retryQ.prompt} />
                </p>
                {retryQ.options && (
                  <div className="space-y-1.5">
                    {retryQ.options.slice(0, 4).map((opt, idx) => {
                      const sel = retryAns === idx;
                      const right = idx === retryQ.correctIndex;
                      let cls = 'border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--accent-primary)]';
                      if (retryChecked) {
                        if (right) cls = 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)]';
                        else if (sel) cls = 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]';
                      } else if (sel) cls = 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]';
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={retryChecked}
                          onClick={() => setRetryAns(idx)}
                          className={`w-full text-left px-2.5 py-2 rounded border text-xs flex items-center gap-2 cursor-pointer text-[var(--world-text)] ${cls}`}
                        >
                          <span className="w-5 h-5 rounded-full border border-[var(--world-border-strong)] text-[10px] font-bold flex items-center justify-center shrink-0">
                            {OPTION_LETTERS[idx]}
                          </span>
                          <span><KhanMathText text={opt} /></span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {!retryChecked ? (
                  <button
                    type="button"
                    disabled={retryAns === undefined}
                    onClick={() => setRetryChecked(true)}
                    className="world-btn-primary px-3 py-1.5 rounded text-xs font-semibold disabled:opacity-45 cursor-pointer"
                  >
                    Check Retry
                  </button>
                ) : (
                  <div className="text-xs text-[var(--world-text)] pt-1 border-t border-[var(--world-border)]">
                    <span className={`font-bold ${gradeQuestion(retryQ, retryAns).isCorrect ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-rose)]'}`}>
                      {gradeQuestion(retryQ, retryAns).isCorrect ? 'Got it! ' : 'Keep practicing: '}
                    </span>
                    <KhanMathText text={retryQ.explanation} />
                  </div>
                )}
              </div>
            )}

            {filteredMistakes.length === 0 ? (
              <div className="p-6 rounded-lg border border-dashed border-[var(--world-border-strong)] text-center space-y-1">
                <CheckCircle2 className="w-6 h-6 text-[var(--accent-sage)] mx-auto" />
                <div className="text-xs font-semibold text-[var(--world-text)]">No matching entries yet</div>
                <p className="text-[11px] text-[var(--world-text-muted)]">
                  Whenever you miss a Practice, Quiz, or Unit Test question, it is logged automatically here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMistakes.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg border p-3.5 space-y-2 ${
                      m.resolved
                        ? 'bg-[var(--world-surface-soft)] border-[var(--world-border)]'
                        : 'bg-[var(--world-surface)] border-[var(--world-border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-[var(--accent-secondary)]">
                          {m.courseTitle || course.shortTitle} · Unit {m.unitNumber} · {m.skillTitle}
                        </div>
                        <div className="text-xs font-semibold text-[var(--world-text)] mt-0.5 leading-snug">
                          <KhanMathText text={m.prompt} />
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                          m.repeatCount > 1
                            ? 'bg-[var(--accent-rose-soft)] text-[var(--accent-rose)] border border-[var(--accent-rose)]/30'
                            : 'bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] border border-[var(--world-border)]'
                        }`}
                      >
                        {m.repeatCount}× missed
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded bg-[var(--accent-rose-soft)] border border-[var(--accent-rose)]/30 text-[var(--world-text)]">
                        <div className="font-bold text-[var(--accent-rose)]">Your Answer</div>
                        <div className="truncate"><KhanMathText text={m.userAnswer} /></div>
                      </div>
                      <div className="p-2 rounded bg-[var(--accent-sage-soft)] border border-[var(--accent-sage)]/30 text-[var(--world-text)]">
                        <div className="font-bold text-[var(--accent-sage)]">Correct Answer</div>
                        <div className="truncate"><KhanMathText text={m.correctAnswer} /></div>
                      </div>
                    </div>

                    <div className="text-xs space-y-1 text-[var(--world-text-muted)]">
                      <div>
                        <strong className="text-[var(--world-text)]">Mistake / Trap:</strong>{' '}
                        {m.commonTrap || `Review prerequisite: ${m.prerequisiteLabel}`}
                      </div>
                      <div>
                        <strong className="text-[var(--world-text)]">Rule to remember:</strong>{' '}
                        {m.ruleToRemember || m.prerequisiteLabel}
                      </div>
                      <div>
                        <strong className="text-[var(--world-text)]">Recommended review:</strong>{' '}
                        {m.recommendedReview || `Re-read "${m.skillTitle}" Learn lesson and retry 4 practice questions.`}
                      </div>
                    </div>

                    {expandedSolutionId === m.id && (
                      <div className="p-2.5 rounded bg-[var(--world-surface-soft)] border border-[var(--world-border)] text-xs text-[var(--world-text)] space-y-1">
                        <div className="font-bold">Worked Solution:</div>
                        {(m.solutionSteps && m.solutionSteps.length > 0 ? m.solutionSteps : [m.explanation]).map(
                          (st, i) => (
                            <div key={i}>
                              {i + 1}. <KhanMathText text={st} />
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {aiNoteReply[m.id] && (
                      <div className="p-2.5 rounded bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 text-xs text-[var(--world-text)] whitespace-pre-wrap leading-relaxed">
                        {aiNoteReply[m.id]}
                      </div>
                    )}
                    {aiNoteError[m.id] && (
                      <div className="p-2 rounded bg-[var(--accent-brass-soft)] text-[11px] text-[var(--accent-brass)] border border-[var(--accent-brass)]/30">
                        {aiNoteError[m.id]}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setExpandedSolutionId(expandedSolutionId === m.id ? null : m.id)}
                        className="px-2.5 py-1 rounded border border-[var(--world-border)] text-[11px] font-medium text-[var(--world-text)] hover:bg-[var(--world-surface-soft)] cursor-pointer"
                      >
                        {expandedSolutionId === m.id ? 'Hide Solution' : 'Worked Solution'}
                      </button>
                      <button
                        type="button"
                        disabled={retryLoading}
                        onClick={() => handleRetrySimilar(m)}
                        className="world-btn-primary px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3 h-3 ${retryLoading ? 'animate-spin' : ''}`} />
                        Retry Similar
                      </button>
                      <button
                        type="button"
                        disabled={aiNoteLoadingId === m.id}
                        onClick={() => handleAskAiMistake(m)}
                        className="px-2.5 py-1 rounded border border-[var(--accent-secondary)]/40 bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] text-[11px] font-semibold hover:opacity-90 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="w-3 h-3" />
                        {aiNoteLoadingId === m.id ? 'Asking...' : 'AI Diagnosis'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleMistakeResolved(m.id)}
                        className="px-2.5 py-1 rounded border border-[var(--world-border)] text-[11px] font-medium text-[var(--world-text-muted)] hover:bg-[var(--world-surface-soft)] cursor-pointer ml-auto"
                      >
                        {m.resolved ? 'Reopen' : 'Mark Resolved'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= MODE 4: ANALYTICS ================= */}
        {mode.kind === 'analytics' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-[var(--world-text)] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[var(--accent-secondary)]" />
                Course Mastery Analytics
              </h3>
              <p className="text-xs text-[var(--world-text-muted)]">
                Live breakdown derived solely from your graded practice, quizzes, and unit tests.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
                <div className="text-[11px] text-[var(--world-text-muted)] font-medium">Mastery Points</div>
                <div className="text-lg font-extrabold text-[var(--accent-secondary)] tabular-nums">
                  {totalPoints.toLocaleString()}
                </div>
                <div className="text-[10px] text-[var(--world-text-soft)]">of {course.totalPointsTarget.toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
                <div className="text-[11px] text-[var(--world-text-muted)] font-medium">Hints Used</div>
                <div className="text-lg font-extrabold text-[var(--world-text)] tabular-nums">
                  {state.totalHintsUsed || 0}
                </div>
                <div className="text-[10px] text-[var(--world-text-soft)]">No score penalty</div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--world-text-muted)]">
                5-Level Skill Distribution
              </h4>
              {(
                ['mastered', 'proficient', 'familiar', 'attempted', 'not_started'] as Khan13MasteryLevel[]
              ).map((lvl) => {
                const count = masteryCounts[lvl] || 0;
                const pct = Math.round((count / Math.max(1, course.totalSkillsTarget)) * 100);
                return (
                  <div key={lvl} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--world-text)]">
                        {MASTERY_LABELS[lvl]} ({MASTERY_POINTS_MAP[lvl]} pts)
                      </span>
                      <span className="text-[var(--world-text-muted)] tabular-nums">{count} skills</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--world-surface-soft)] border border-[var(--world-border)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: lvl === 'not_started' ? 'var(--world-text-soft)' : 'var(--accent-secondary)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--world-text-muted)]">
                Recent Activity ({state.attemptHistory.length})
              </h4>
              {state.attemptHistory.length === 0 ? (
                <p className="text-xs text-[var(--world-text-muted)]">No graded attempts recorded yet.</p>
              ) : (
                <div className="divide-y divide-[var(--world-border)] rounded-lg border border-[var(--world-border)]">
                  {state.attemptHistory.slice(0, 12).map((att: Khan13AttemptLog) => (
                    <div key={att.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--world-text)] truncate">{att.title}</div>
                        <div className="text-[10px] text-[var(--world-text-soft)] capitalize">
                          {att.kind.replace('_', ' ')} · {new Date(att.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                      <span
                        className={`font-bold tabular-nums px-2 py-0.5 rounded text-[11px] shrink-0 ${
                          att.passed
                            ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                            : 'bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]'
                        }`}
                      >
                        {att.score}/{att.total} ({att.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= MODE 5: STANDALONE GRAPH EXPLORER ================= */}
        {mode.kind === 'grapher' && (
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-bold text-[var(--world-text)]">Interactive Graph Explorer</h3>
              <p className="text-xs text-[var(--world-text-muted)]">
                Plot up to three functions simultaneously and explore slope, intercepts, and parameters with live sliders.
              </p>
            </div>
            <Khan13GraphExplorer initialExpressions={['a*x + b', 'x^2 - c']} />
          </div>
        )}
      </div>
    </aside>
  );
};
