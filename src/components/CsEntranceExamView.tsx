import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  HelpCircle,
  Lightbulb,
  Loader2,
  Lock,
  Menu,
  MessageCircle,
  RefreshCw,
  Sigma,
  Sparkles,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  CS_EXAM_ACADEMIES,
  CS_EXAM_BY_ID,
  buildMockQuestionPool,
} from '../data/csEntranceCatalog';
import { CS_OFFICIAL_AND_OPEN_RESOURCES } from '../data/csEntranceUniversityMatcher';
import { KhanMathText } from './KhanMathText';
import { CsEntranceSvgDiagram } from './CsEntranceSvgDiagram';
import { CsEntranceBlackBook } from './CsEntranceBlackBookDrawer';
import { CsEntranceWildcardView } from './CsEntranceWildcardView';
import { CsEntranceUniversityMatcher } from './CsEntranceUniversityMatcher';
import { safeFetchJson } from '../utils/safeApiClient';
import type {
  BlackBookMistake,
  CsEntranceNavTab,
  CsEntrancePersistedState,
  CsExamId,
  CsLessonProgressState,
  CsLessonStageId,
  CsPracticeQuestion,
  CsTeachingMode,
  WildcardChallenge,
} from '../types/csEntranceExam';

const STORAGE_KEY = 'cs_entrance_exam_state_v1';

const DEFAULT_STATE: CsEntrancePersistedState = {
  lessons: {},
  unitTests: {},
  mockAttempts: [],
  blackBook: [],
  wildcardSolvedIds: [],
  wildcardAttemptedIds: [],
  timeSpentByExam: { tmua: 0, mat: 0, eju: 0, csca: 0 },
  teachingMode: 'balanced',
  highPriorityUniIds: ['uni-vanderbilt', 'uni-duke', 'uni-sjtu', 'uni-cambridge', 'uni-oxford'],
};

function createEmptyLessonState(): CsLessonProgressState {
  return {
    learnZeroDone: false,
    visualsDone: false,
    revealedExampleIds: [],
    guidedSolvedIds: [],
    guidedAttemptCounts: {},
    hintsUsed: {},
    quizAttempts: [],
    bestQuizScore: 0,
    mastered: false,
    timeSpentSeconds: 0,
  };
}

function loadState(): CsEntrancePersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<CsEntrancePersistedState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      timeSpentByExam: { ...DEFAULT_STATE.timeSpentByExam, ...(parsed.timeSpentByExam ?? {}) },
      lessons: parsed.lessons ?? {},
      unitTests: parsed.unitTests ?? {},
      mockAttempts: Array.isArray(parsed.mockAttempts) ? parsed.mockAttempts : [],
      blackBook: Array.isArray(parsed.blackBook) ? parsed.blackBook : [],
      wildcardSolvedIds: Array.isArray(parsed.wildcardSolvedIds) ? parsed.wildcardSolvedIds : [],
      wildcardAttemptedIds: Array.isArray(parsed.wildcardAttemptedIds) ? parsed.wildcardAttemptedIds : [],
      highPriorityUniIds: Array.isArray(parsed.highPriorityUniIds)
        ? parsed.highPriorityUniIds
        : DEFAULT_STATE.highPriorityUniIds,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${String(r).padStart(2, '0')}s`;
  return `${r}s`;
}

function checkShortAnswer(input: string, accepted?: string[]): boolean {
  const norm = input.trim().toLowerCase().replace(/\s+/g, '');
  if (!norm || !accepted?.length) return false;
  return accepted.some((a) => a.toLowerCase().replace(/\s+/g, '') === norm);
}

const STAGE_TABS: Array<{ id: CsLessonStageId; label: string; short: string }> = [
  { id: 'learn_zero', label: 'Stage 1: Learn From Zero', short: '1. Zero' },
  { id: 'visual', label: 'Stage 2: Visual Understanding', short: '2. Visual' },
  { id: 'worked_examples', label: 'Stage 3: Worked Examples', short: '3. Examples' },
  { id: 'guided_practice', label: 'Stage 4: Guided Practice', short: '4. Guided' },
  { id: 'mastery_quiz', label: 'Stage 5: Mastery Quiz', short: '5. Quiz' },
];

export function CsEntranceExamView() {
  const { setActiveMentorContext, setAvatarBubbleOpen, navigationIntent, clearNavigationIntent } =
    useFoundation();

  const [state, setState] = useState<CsEntrancePersistedState>(loadState);
  const [activeTab, setActiveTab] = useState<CsEntranceNavTab>('matcher');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [blackBookDrawerOpen, setBlackBookDrawerOpen] = useState(false);

  // Active Academy Lesson Navigation
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<CsLessonStageId>('learn_zero');
  const [revealedStepsByEx, setRevealedStepsByEx] = useState<Record<string, number>>({});
  const [unitTestModeUnitId, setUnitTestModeUnitId] = useState<string | null>(null);

  // Guided Practice State
  const [guidedChoice, setGuidedChoice] = useState<Record<string, number>>({});
  const [guidedText, setGuidedText] = useState<Record<string, string>>({});
  const [guidedFeedback, setGuidedFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const [proofDrafts, setProofDrafts] = useState<Record<string, string>>({});

  // Mastery Quiz & Unit Test State
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<{
    scorePct: number;
    correct: number;
    total: number;
    weakConcepts: string[];
    passed: boolean;
  } | null>(null);
  const [targetedPracticeQs, setTargetedPracticeQs] = useState<CsPracticeQuestion[]>([]);
  const [targetedLoading, setTargetedLoading] = useState(false);
  const [targetedAnswers, setTargetedAnswers] = useState<Record<string, number>>({});

  // Inline AI Entrance-Exam Coach
  const [coachQuestion, setCoachQuestion] = useState('');
  const [coachReply, setCoachReply] = useState<string | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  // Configurable Timed Mock State
  const [mockExamId, setMockExamId] = useState<CsExamId>('csca');
  const [mockQuestionCount, setMockQuestionCount] = useState(48);
  const [mockMinutes, setMockMinutes] = useState(60);
  const [mockActive, setMockActive] = useState(false);
  const [mockPool, setMockPool] = useState<ReturnType<typeof buildMockQuestionPool>>([]);
  const [mockIdx, setMockIdx] = useState(0);
  const [mockAnswers, setMockAnswers] = useState<Record<string, number>>({});
  const [mockTextAnswers, setMockTextAnswers] = useState<Record<string, string>>({});
  const [mockSecondsLeft, setMockSecondsLeft] = useState(0);
  const [mockSummary, setMockSummary] = useState<{
    scorePct: number;
    correct: number;
    total: number;
    mistakesLogged: number;
    weakConcepts: string[];
    durationSeconds: number;
  } | null>(null);

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  // Honor navigation intent if passed
  useEffect(() => {
    if (navigationIntent?.entranceExamTab) {
      setActiveTab(navigationIntent.entranceExamTab);
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  // Track real study time while tab is focused inside an academy
  useEffect(() => {
    if (activeTab !== 'tmua' && activeTab !== 'mat' && activeTab !== 'eju' && activeTab !== 'csca') {
      return;
    }
    const id = setInterval(() => {
      if (document.hidden) return;
      setState((prev) => ({
        ...prev,
        timeSpentByExam: {
          ...prev.timeSpentByExam,
          [activeTab]: (prev.timeSpentByExam[activeTab] ?? 0) + 5,
        },
        lessons: selectedLessonId
          ? {
              ...prev.lessons,
              [selectedLessonId]: {
                ...(prev.lessons[selectedLessonId] ?? createEmptyLessonState()),
                timeSpentSeconds:
                  (prev.lessons[selectedLessonId]?.timeSpentSeconds ?? 0) + 5,
              },
            }
          : prev.lessons,
      }));
    }, 5000);
    return () => clearInterval(id);
  }, [activeTab, selectedLessonId]);

  // Mock exam countdown timer
  useEffect(() => {
    if (!mockActive) return;
    if (mockSecondsLeft <= 0) {
      finishMock();
      return;
    }
    const id = setInterval(() => {
      setMockSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockActive, mockSecondsLeft]);

  const currentAcademy =
    activeTab === 'tmua' || activeTab === 'mat' || activeTab === 'eju' || activeTab === 'csca'
      ? CS_EXAM_BY_ID[activeTab]
      : null;

  const activeLessonMeta = useMemo(() => {
    if (!currentAcademy) return null;
    for (let uIdx = 0; uIdx < currentAcademy.units.length; uIdx++) {
      const unit = currentAcademy.units[uIdx];
      for (let lIdx = 0; lIdx < unit.lessons.length; lIdx++) {
        if (unit.lessons[lIdx].id === selectedLessonId) {
          return { unit, uIdx, lesson: unit.lessons[lIdx], lIdx };
        }
      }
    }
    const firstUnit = currentAcademy.units[0];
    return firstUnit && firstUnit.lessons[0]
      ? { unit: firstUnit, uIdx: 0, lesson: firstUnit.lessons[0], lIdx: 0 }
      : null;
  }, [currentAcademy, selectedLessonId]);

  // Keep global Astra avatar aware of current exam & weak concepts
  useEffect(() => {
    const weakSet = Array.from(
      new Set(state.blackBook.filter((m) => !m.cleared).map((m) => m.conceptTag))
    ).slice(0, 6);
    setActiveMentorContext({
      learningDomain: 'Entrance Exam',
      lessonTitle: activeLessonMeta
        ? `${currentAcademy?.shortName ?? 'CS Exam'} — ${activeLessonMeta.lesson.title}`
        : `CS Entrance Exam & Proof Drills (${activeTab})`,
      missedConceptTag: weakSet.length ? weakSet.join(', ') : undefined,
    });
  }, [activeTab, activeLessonMeta, currentAcademy, state.blackBook, setActiveMentorContext]);

  const examMasteryById = useMemo(() => {
    const out: Record<CsExamId, number> = { tmua: 0, mat: 0, eju: 0, csca: 0 };
    for (const ac of CS_EXAM_ACADEMIES) {
      const allLessons = ac.units.flatMap((u) => u.lessons);
      if (allLessons.length === 0) continue;
      const masteredCount = allLessons.filter((l) => state.lessons[l.id]?.mastered).length;
      out[ac.id] = Math.round((masteredCount / allLessons.length) * 100);
    }
    return out;
  }, [state.lessons]);

  const openBlackBookCount = state.blackBook.filter((m) => !m.cleared).length;
  const recurringWeakConcepts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of state.blackBook) {
      if (!m.cleared) {
        counts[m.conceptTag] = (counts[m.conceptTag] ?? 0) + 1;
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [state.blackBook]);

  const recordMistake = (entry: Omit<BlackBookMistake, 'id' | 'retestHistory' | 'cleared' | 'recordedAt' | 'personalReflection'>) => {
    setState((prev) => {
      // Avoid duplicating identical unresolved question entries
      const existsIdx = prev.blackBook.findIndex(
        (m) => !m.cleared && m.questionId === entry.questionId
      );
      if (existsIdx >= 0) {
        const next = [...prev.blackBook];
        next[existsIdx] = {
          ...next[existsIdx],
          submittedAnswer: entry.submittedAnswer,
          whyIncorrect: entry.whyIncorrect,
          recordedAt: new Date().toISOString(),
        };
        return { ...prev, blackBook: next };
      }
      const created: BlackBookMistake = {
        ...entry,
        id: `bb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        personalReflection: '',
        retestHistory: [],
        cleared: false,
        recordedAt: new Date().toISOString(),
      };
      return { ...prev, blackBook: [created, ...prev.blackBook] };
    });
  };

  const updateLessonState = (lessonId: string, updater: (cur: CsLessonProgressState) => CsLessonProgressState) => {
    setState((prev) => ({
      ...prev,
      lessons: {
        ...prev.lessons,
        [lessonId]: updater(prev.lessons[lessonId] ?? createEmptyLessonState()),
      },
    }));
  };

  const isUnitUnlocked = (academyId: CsExamId, uIdx: number) => {
    if (uIdx === 0) return true;
    const prevUnit = CS_EXAM_BY_ID[academyId].units[uIdx - 1];
    return Boolean(state.unitTests[prevUnit.id]?.passed);
  };

  const isLessonUnlocked = (academyId: CsExamId, uIdx: number, lIdx: number) => {
    if (!isUnitUnlocked(academyId, uIdx)) return false;
    if (lIdx === 0) return true;
    const prevLesson = CS_EXAM_BY_ID[academyId].units[uIdx].lessons[lIdx - 1];
    return Boolean(state.lessons[prevLesson.id]?.mastered);
  };

  const callInlineTutor = async (
    action: 'ask' | 'i_dont_understand' | 'explain_mistake' | 'coach_proof' | 'recommend_next',
    extra?: { question?: string; studentAnswer?: string; correctAnswer?: string; userMessage?: string }
  ) => {
    setCoachLoading(true);
    setCoachError(null);
    const res = await safeFetchJson<{ reply?: string; error?: string }>(
      '/api/cs-entrance/tutor',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          mode: state.teachingMode,
          examLabel: currentAcademy?.title ?? 'CS Entrance Exam',
          lessonTitle: activeLessonMeta?.lesson.title ?? '',
          conceptTag: activeLessonMeta?.lesson.conceptTag ?? '',
          weakConcepts: recurringWeakConcepts.map(([c]) => c),
          priorExplanation: action === 'i_dont_understand' ? coachReply ?? '' : '',
          ...extra,
        }),
      },
      { serviceLabel: 'CS Entrance AI Coach', timeoutMs: 40_000 }
    );
    setCoachLoading(false);
    if (!res.ok || !res.data?.reply) {
      setCoachError(res.error || 'Could not reach the AI coach right now.');
      return;
    }
    setCoachReply(res.data.reply);
  };

  const handleCheckGuided = (q: CsPracticeQuestion) => {
    if (!activeLessonMeta || !currentAcademy) return;
    let ok = false;
    let submitted = '';
    let diag = '';

    if (q.format === 'mcq') {
      const idx = guidedChoice[q.id];
      if (typeof idx !== 'number') return;
      ok = idx === q.correctIndex;
      submitted = q.options?.[idx] ?? '';
      diag = q.optionDiagnostics?.[idx] ?? (ok ? 'Exact match! Check the full step-by-step logic below.' : 'Review the exact reasoning step below.');
    } else if (q.format === 'short_answer') {
      submitted = guidedText[q.id] ?? '';
      if (!submitted.trim()) return;
      ok = checkShortAnswer(submitted, q.acceptedAnswers);
      diag = ok ? 'Correct exact value!' : `Expected ${q.correctAnswerDisplay}. Check algebraic signs and domain constraints.`;
    } else {
      return;
    }

    setGuidedFeedback((p) => ({ ...p, [q.id]: { ok, msg: diag } }));
    updateLessonState(activeLessonMeta.lesson.id, (cur) => ({
      ...cur,
      guidedAttemptCounts: {
        ...cur.guidedAttemptCounts,
        [q.id]: (cur.guidedAttemptCounts[q.id] ?? 0) + 1,
      },
      guidedSolvedIds: ok && !cur.guidedSolvedIds.includes(q.id)
        ? [...cur.guidedSolvedIds, q.id]
        : cur.guidedSolvedIds,
    }));

    if (!ok) {
      recordMistake({
        examId: currentAcademy.id,
        examLabel: currentAcademy.shortName,
        unitId: activeLessonMeta.unit.id,
        unitTitle: activeLessonMeta.unit.title,
        lessonId: activeLessonMeta.lesson.id,
        lessonTitle: activeLessonMeta.lesson.title,
        questionId: q.id,
        originalQuestion: q.prompt,
        submittedAnswer: submitted,
        correctAnswer: q.correctAnswerDisplay,
        stepByStepSolution: q.solutionSteps,
        whyIncorrect: diag,
        category: q.defaultMistakeCategory,
        conceptTag: q.conceptTag,
        options: q.options,
        correctIndex: q.correctIndex,
        acceptedAnswers: q.acceptedAnswers,
      });
    }
  };

  const handleSubmitAssessment = (
    questions: CsPracticeQuestion[],
    kind: 'lesson_quiz' | 'unit_test'
  ) => {
    if (!currentAcademy || !activeLessonMeta) return;
    let correct = 0;
    const weakSet = new Set<string>();

    for (const q of questions) {
      const idx = quizAnswers[q.id];
      const ok = typeof idx === 'number' && idx === q.correctIndex;
      if (ok) {
        correct += 1;
      } else {
        weakSet.add(q.conceptTag);
        recordMistake({
          examId: currentAcademy.id,
          examLabel: currentAcademy.shortName,
          unitId: activeLessonMeta.unit.id,
          unitTitle: activeLessonMeta.unit.title,
          lessonId: kind === 'unit_test' ? `${activeLessonMeta.unit.id}-test` : activeLessonMeta.lesson.id,
          lessonTitle: kind === 'unit_test' ? 'Unit Test' : activeLessonMeta.lesson.title,
          questionId: q.id,
          originalQuestion: q.prompt,
          submittedAnswer: typeof idx === 'number' ? q.options?.[idx] ?? '' : '(skipped)',
          correctAnswer: q.correctAnswerDisplay,
          stepByStepSolution: q.solutionSteps,
          whyIncorrect: `Missed during ${kind === 'unit_test' ? 'Unit Test' : 'Independent Mastery Quiz'} on ${q.conceptTag}.`,
          category: q.defaultMistakeCategory,
          conceptTag: q.conceptTag,
          options: q.options,
          correctIndex: q.correctIndex,
          acceptedAnswers: q.acceptedAnswers,
        });
      }
    }

    const total = questions.length || 1;
    const scorePct = Math.round((correct / total) * 100);
    const passed = scorePct >= 75;
    const weakConcepts = Array.from(weakSet);

    setQuizResult({ scorePct, correct, total, weakConcepts, passed });

    const attempt = {
      at: new Date().toISOString(),
      scorePct,
      correctCount: correct,
      totalCount: total,
      weakConcepts,
    };

    if (kind === 'lesson_quiz') {
      updateLessonState(activeLessonMeta.lesson.id, (cur) => ({
        ...cur,
        quizAttempts: [attempt, ...cur.quizAttempts].slice(0, 20),
        bestQuizScore: Math.max(cur.bestQuizScore, scorePct),
        mastered: cur.mastered || passed,
      }));
    } else if (unitTestModeUnitId) {
      setState((prev) => {
        const cur = prev.unitTests[unitTestModeUnitId] ?? { attempts: [], bestScore: 0, passed: false };
        return {
          ...prev,
          unitTests: {
            ...prev.unitTests,
            [unitTestModeUnitId]: {
              attempts: [attempt, ...cur.attempts].slice(0, 20),
              bestScore: Math.max(cur.bestScore, scorePct),
              passed: cur.passed || passed,
            },
          },
        };
      });
    }
  };

  const handleGenerateTargeted = async (conceptTag: string) => {
    setTargetedLoading(true);
    setCoachError(null);
    const res = await safeFetchJson<{ questions?: CsPracticeQuestion[]; error?: string }>(
      '/api/cs-entrance/generate-similar',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examLabel: currentAcademy?.shortName ?? 'TMUA',
          conceptTag,
          count: 2,
        }),
      },
      { serviceLabel: 'Targeted Practice Generator', timeoutMs: 40_000 }
    );
    setTargetedLoading(false);
    if (!res.ok || !res.data?.questions?.length) {
      setCoachError(res.error || 'Could not generate targeted practice right now.');
      return;
    }
    setTargetedPracticeQs(res.data.questions);
  };

  const startMock = () => {
    const pool = buildMockQuestionPool(mockExamId, mockQuestionCount);
    setMockPool(pool);
    setMockIdx(0);
    setMockAnswers({});
    setMockTextAnswers({});
    setMockSummary(null);
    setMockSecondsLeft(mockMinutes * 60);
    setMockActive(true);
  };

  const finishMock = () => {
    if (!mockActive && mockSummary) return;
    setMockActive(false);
    const durationSeconds = Math.max(0, mockMinutes * 60 - mockSecondsLeft);
    let correct = 0;
    let mistakesLogged = 0;
    const weakSet = new Set<string>();

    for (const item of mockPool) {
      const q = item.question;
      let ok = false;
      let submitted = '(skipped)';
      if (q.format === 'mcq') {
        const picked = mockAnswers[q.id];
        if (typeof picked === 'number') {
          submitted = q.options?.[picked] ?? '';
          ok = picked === q.correctIndex;
        }
      } else {
        const txt = mockTextAnswers[q.id] ?? '';
        if (txt.trim()) {
          submitted = txt.trim();
          ok = checkShortAnswer(txt, q.acceptedAnswers);
        }
      }
      if (ok) {
        correct += 1;
      } else {
        mistakesLogged += 1;
        weakSet.add(q.conceptTag);
        recordMistake({
          examId: mockExamId,
          examLabel: CS_EXAM_BY_ID[mockExamId].shortName,
          unitId: item.unitId,
          unitTitle: item.unitTitle,
          lessonId: item.lessonId,
          lessonTitle: `${CS_EXAM_BY_ID[mockExamId].shortName} Timed Mock`,
          questionId: q.id,
          originalQuestion: q.prompt,
          submittedAnswer: submitted,
          correctAnswer: q.correctAnswerDisplay,
          stepByStepSolution: q.solutionSteps,
          whyIncorrect: `Missed during timed mock (${mockPool.length}Q / ${mockMinutes}m).`,
          category: submitted === '(skipped)' ? 'time_management' : q.defaultMistakeCategory,
          conceptTag: q.conceptTag,
          options: q.options,
          correctIndex: q.correctIndex,
          acceptedAnswers: q.acceptedAnswers,
        });
      }
    }

    const total = mockPool.length || 1;
    const scorePct = Math.round((correct / total) * 100);
    const weakConcepts = Array.from(weakSet);

    setMockSummary({ scorePct, correct, total, mistakesLogged, weakConcepts, durationSeconds });
    setState((prev) => ({
      ...prev,
      mockAttempts: [
        {
          id: `mock_${Date.now()}`,
          examId: mockExamId,
          title: `${CS_EXAM_BY_ID[mockExamId].shortName} Mock (${total}Q / ${mockMinutes}m)`,
          at: new Date().toISOString(),
          durationSeconds,
          configuredMinutes: mockMinutes,
          totalQuestions: total,
          correctCount: correct,
          scorePct,
          weakConcepts,
          mistakeCount: mistakesLogged,
        },
        ...prev.mockAttempts,
      ].slice(0, 30),
    }));
  };

  const handleWildcardAttempt = (challenge: WildcardChallenge, correct: boolean, submittedAnswer: string) => {
    setState((prev) => ({
      ...prev,
      wildcardAttemptedIds: prev.wildcardAttemptedIds.includes(challenge.id)
        ? prev.wildcardAttemptedIds
        : [...prev.wildcardAttemptedIds, challenge.id],
      wildcardSolvedIds:
        correct && !prev.wildcardSolvedIds.includes(challenge.id)
          ? [...prev.wildcardSolvedIds, challenge.id]
          : prev.wildcardSolvedIds,
    }));
    if (!correct) {
      recordMistake({
        examId: 'wildcard',
        examLabel: 'Wildcard Reflex',
        unitId: challenge.category,
        unitTitle: challenge.subtopic,
        lessonId: challenge.id,
        lessonTitle: challenge.title,
        questionId: challenge.id,
        originalQuestion: challenge.prompt,
        submittedAnswer,
        correctAnswer: challenge.correctAnswerDisplay,
        stepByStepSolution: challenge.solutionSteps,
        whyIncorrect: `Missed Wildcard challenge (${challenge.subtopic}).`,
        category: 'logical_reasoning',
        conceptTag: challenge.subtopic,
        options: challenge.options,
        correctIndex: challenge.correctIndex,
        acceptedAnswers: challenge.acceptedAnswers,
      });
    }
  };

  const selectTab = (tab: CsEntranceNavTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
    setUnitTestModeUnitId(null);
    setQuizResult(null);
    setQuizAnswers({});
    setCoachReply(null);
    setCoachError(null);
    if (tab === 'tmua' || tab === 'mat' || tab === 'eju' || tab === 'csca') {
      const firstLesson = CS_EXAM_BY_ID[tab].units[0]?.lessons[0]?.id ?? null;
      setSelectedLessonId(firstLesson);
      setActiveStage('learn_zero');
      setMockExamId(tab);
      setMockQuestionCount(CS_EXAM_BY_ID[tab].defaultMockQuestions);
      setMockMinutes(CS_EXAM_BY_ID[tab].defaultMockMinutes);
    }
  };

  const navItems: Array<{ id: CsEntranceNavTab; label: string; sub?: string; icon: React.ComponentType<{ className?: string }>; badge?: string }> = [
    { id: 'matcher', label: 'University Matcher', sub: 'Deadlines & exam priorities', icon: Compass },
    { id: 'tmua', label: 'TMUA Academy', sub: 'Paper 1 & 2 · Ox/Cam/Imperial', icon: Sigma, badge: `${examMasteryById.tmua}%` },
    { id: 'mat', label: 'Oxford MAT Academy', sub: 'Written proofs (replaced by TMUA)', icon: BookOpen, badge: `${examMasteryById.mat}%` },
    { id: 'eju', label: 'Japan EJU Academy', sub: 'Math Course 2 & Science', icon: Award, badge: `${examMasteryById.eju}%` },
    { id: 'csca', label: 'China CSCA Academy', sub: '48Q/60m · Math/Phys/Chem', icon: Timer, badge: `${examMasteryById.csca}%` },
    { id: 'mocks', label: 'Timed Mock Exams', sub: 'Configurable exam mode', icon: Clock },
    { id: 'black_book', label: 'Black Book Mistakes', sub: 'Retest until 2× correct', icon: BookMarked, badge: openBlackBookCount > 0 ? String(openBlackBookCount) : undefined },
    { id: 'wildcard', label: 'Wildcard & Reflex', sub: 'Unfamiliar & lateral thinking', icon: Zap },
    { id: 'resources', label: 'Official Resources', sub: 'Verified portals & open math', icon: ExternalLink },
    { id: 'dashboard', label: 'Progress Dashboard', sub: 'Evidence-based mastery', icon: BarChart3 },
  ];

  const lessonState = activeLessonMeta
    ? state.lessons[activeLessonMeta.lesson.id] ?? createEmptyLessonState()
    : null;

  const sidebarContent = (
    <div className="space-y-3">
      <div className="px-2">
        <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
          CS Entrance Lab
        </div>
        <div className="font-serif-display text-sm font-semibold world-text">
          TMUA · MAT · EJU · CSCA
        </div>
      </div>

      {/* Teaching Mode Switch */}
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2 space-y-1.5">
        <div className="text-[10px] uppercase tracking-wider font-semibold world-text-muted px-1">
          AI Teaching Mode
        </div>
        <div className="grid grid-cols-3 gap-1 text-[10px]">
          {(
            [
              { id: 'fast', label: 'Fast' },
              { id: 'balanced', label: 'Balanced' },
              { id: 'deep', label: 'Deep' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setState((p) => ({ ...p, teachingMode: m.id }))}
              className={`py-1 rounded-md font-semibold transition ${
                state.teachingMode === m.id
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'world-text-muted hover:world-text'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <nav className="space-y-1" aria-label="CS Entrance Exam Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`w-full text-left px-3 py-2 rounded-xl border transition flex items-center justify-between gap-2 ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 world-text'
                  : 'border-transparent hover:bg-[var(--world-surface-soft)] world-text-muted'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[var(--accent-primary)]' : ''}`} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{item.label}</div>
                  {item.sub && <div className="text-[10px] world-text-muted truncate">{item.sub}</div>}
                </div>
              </div>
              {item.badge && (
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[var(--world-surface)] border border-[var(--world-border)] shrink-0">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="world-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-[var(--world-border)] world-text"
              aria-label="Open exam menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
              CS Entrance Exam &amp; Proof Drills
            </span>
          </div>
          <h1 className="font-serif-display text-2xl font-semibold world-text">
            Mathematical Reasoning, Proofs &amp; Entrance Exam Academy
          </h1>
          <p className="text-xs world-text-muted max-w-2xl">
            From-zero teaching, interactive SVG proofs, verified university requirement matching, automated Black Book mistake tracking, and unfamiliar Wildcard reflex training for TMUA, Oxford MAT archive, Japan EJU Course 2, and China CSCA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBlackBookDrawerOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-medium world-text hover:border-[var(--accent-primary)] inline-flex items-center gap-1.5"
          >
            <BookMarked className="w-4 h-4 text-[var(--accent-primary)]" />
            Black Book ({openBlackBookCount})
          </button>
          <button
            type="button"
            onClick={() => setAvatarBubbleOpen(true)}
            className="world-btn-primary px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            Ask Astra
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block sticky top-20 rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3.5">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex bg-black/45">
            <div className="w-72 h-full overflow-y-auto bg-[var(--world-surface)] border-r border-[var(--world-border)] p-4">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 rounded-lg border border-[var(--world-border)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Active Panel */}
        <main className="min-w-0 space-y-4">
          {activeTab === 'matcher' && (
            <CsEntranceUniversityMatcher
              highPriorityUniIds={state.highPriorityUniIds}
              onToggleHighPriority={(id) =>
                setState((prev) => ({
                  ...prev,
                  highPriorityUniIds: prev.highPriorityUniIds.includes(id)
                    ? prev.highPriorityUniIds.filter((x) => x !== id)
                    : [...prev.highPriorityUniIds, id],
                }))
              }
              onJumpToAcademy={(exId) => selectTab(exId)}
              examMasteryById={examMasteryById}
            />
          )}

          {activeTab === 'black_book' && (
            <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5">
              <CsEntranceBlackBook
                mistakes={state.blackBook}
                teachingMode={state.teachingMode}
                onUpdateMistake={(id, patch) =>
                  setState((p) => ({
                    ...p,
                    blackBook: p.blackBook.map((m) => (m.id === id ? { ...m, ...patch } : m)),
                  }))
                }
                onDeleteMistake={(id) =>
                  setState((p) => ({ ...p, blackBook: p.blackBook.filter((m) => m.id !== id) }))
                }
                onRecordRetest={(id, submittedAnswer, correct) =>
                  setState((p) => ({
                    ...p,
                    blackBook: p.blackBook.map((m) => {
                      if (m.id !== id) return m;
                      const history = [
                        ...m.retestHistory,
                        { attemptedAt: new Date().toISOString(), submittedAnswer, correct },
                      ];
                      const correctTotal = history.filter((r) => r.correct).length;
                      return {
                        ...m,
                        retestHistory: history,
                        cleared: correctTotal >= 2,
                        lastRetestedAt: new Date().toISOString(),
                      };
                    }),
                  }))
                }
              />
            </div>
          )}

          {activeTab === 'wildcard' && (
            <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5">
              <CsEntranceWildcardView
                solvedIds={state.wildcardSolvedIds}
                teachingMode={state.teachingMode}
                onMarkAttempt={handleWildcardAttempt}
              />
            </div>
          )}

          {activeTab === 'resources' && (
            <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5 space-y-4">
              <div>
                <h2 className="font-serif-display text-xl font-semibold world-text">
                  Official Exam Portals &amp; Free Open-Source Math Resources
                </h2>
                <p className="text-xs world-text-muted mt-0.5">
                  Prioritizes official syllabi, specimen tests, copyright-respecting practice notices, and lesser-known high-rigor problem-solving gems.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CS_OFFICIAL_AND_OPEN_RESOURCES.map((res) => (
                  <a
                    key={res.id}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-1.5 hover:border-[var(--accent-primary)] transition block"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold world-text">{res.title}</div>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" />
                    </div>
                    <div className="text-[11px] text-[var(--accent-primary)] font-medium">
                      {res.provider} · {res.costLabel}
                    </div>
                    <p className="text-[11px] world-text-muted leading-relaxed">{res.whyUseful}</p>
                  </a>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5 space-y-4">
                <div>
                  <h2 className="font-serif-display text-xl font-semibold world-text">
                    Evidence-Based Progress Dashboards
                  </h2>
                  <p className="text-xs world-text-muted">
                    Saved in browser localStorage. Every percentage comes strictly from completed quizzes (≥75%) and actual recorded attempts — never estimated or invented.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CS_EXAM_ACADEMIES.map((ac) => {
                    const allLessons = ac.units.flatMap((u) => u.lessons);
                    const masteredCount = allLessons.filter((l) => state.lessons[l.id]?.mastered).length;
                    const pct = allLessons.length ? Math.round((masteredCount / allLessons.length) * 100) : 0;
                    const mocks = state.mockAttempts.filter((m) => m.examId === ac.id);
                    const mistakesCount = state.blackBook.filter((m) => m.examId === ac.id && !m.cleared).length;
                    const bestMock = mocks.length ? Math.max(...mocks.map((m) => m.scorePct)) : null;

                    return (
                      <div
                        key={ac.id}
                        className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm font-semibold world-text">{ac.shortName}</div>
                          <span className="text-xs font-mono font-semibold text-[var(--accent-primary)]">
                            {pct}% Mastered
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--world-border)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--accent-primary)] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px] world-text-muted">
                          <div>Lessons mastered: <strong className="world-text">{masteredCount}/{allLessons.length}</strong></div>
                          <div>Time logged: <strong className="world-text">{formatTime(state.timeSpentByExam[ac.id] ?? 0)}</strong></div>
                          <div>Best mock: <strong className="world-text">{bestMock !== null ? `${bestMock}%` : 'None yet'}</strong></div>
                          <div>Open Black Book: <strong className="world-text">{mistakesCount}</strong></div>
                        </div>
                        <button
                          type="button"
                          onClick={() => selectTab(ac.id)}
                          className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1"
                        >
                          Continue {ac.shortName} <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recurring Weaknesses + Mock Log */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2.5">
                  <h3 className="text-sm font-semibold world-text">Recurring Weaknesses (From Black Book)</h3>
                  {recurringWeakConcepts.length === 0 ? (
                    <p className="text-xs world-text-muted">No unresolved mistake patterns yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {recurringWeakConcepts.map(([concept, count]) => (
                        <div key={concept} className="flex items-center justify-between text-xs border-b border-[var(--world-border)] pb-1.5">
                          <span className="world-text">{concept}</span>
                          <span className="font-mono text-rose-500 font-semibold">{count} open</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2.5">
                  <h3 className="text-sm font-semibold world-text">Mock Examination History</h3>
                  {state.mockAttempts.length === 0 ? (
                    <p className="text-xs world-text-muted">No timed mocks completed yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {state.mockAttempts.map((m) => (
                        <div key={m.id} className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5 text-xs flex items-center justify-between">
                          <div>
                            <div className="font-semibold world-text">{m.title}</div>
                            <div className="text-[10px] world-text-muted">
                              {new Date(m.at).toLocaleDateString()} · {formatTime(m.durationSeconds)} · {m.mistakeCount} logged to Black Book
                            </div>
                          </div>
                          <span className="font-mono font-semibold text-[var(--accent-primary)]">{m.scorePct}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'mocks' && (
            <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5 space-y-4">
              {!mockActive ? (
                <>
                  <div>
                    <h2 className="font-serif-display text-xl font-semibold world-text">
                      Configurable Timed Mock Examinations
                    </h2>
                    <p className="text-xs world-text-muted mt-0.5">
                      Includes the official <strong>CSCA 48-question / 60-minute</strong> format preset. Questions come from our original curriculum pool (cross-academy items top up larger mock counts and are clearly labeled — never disguised leaked exams).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold world-text">Exam System</span>
                      <select
                        value={mockExamId}
                        onChange={(e) => {
                          const id = e.target.value as CsExamId;
                          setMockExamId(id);
                          setMockQuestionCount(CS_EXAM_BY_ID[id].defaultMockQuestions);
                          setMockMinutes(CS_EXAM_BY_ID[id].defaultMockMinutes);
                        }}
                        className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2 world-text"
                      >
                        <option value="csca">China CSCA (Preset: 48Q / 60m)</option>
                        <option value="tmua">TMUA (Preset: 20Q / 75m)</option>
                        <option value="eju">Japan EJU Course 2 (Preset: 12Q / 60m)</option>
                        <option value="mat">Oxford MAT Archive (Preset: 10Q / 60m)</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold world-text">Questions (max available pool)</span>
                      <input
                        type="number"
                        min={5}
                        max={48}
                        value={mockQuestionCount}
                        onChange={(e) => setMockQuestionCount(Math.max(5, Math.min(48, Number(e.target.value) || 10)))}
                        className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2 world-text"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold world-text">Duration (minutes)</span>
                      <input
                        type="number"
                        min={10}
                        max={150}
                        value={mockMinutes}
                        onChange={(e) => setMockMinutes(Math.max(10, Math.min(150, Number(e.target.value) || 60)))}
                        className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2 world-text"
                      />
                    </label>
                  </div>

                  <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs world-text">
                    <strong>No-Calculator Rule:</strong> {CS_EXAM_BY_ID[mockExamId].calculatorPolicy} Every wrong or skipped question will be automatically recorded in your Black Book when you finish.
                  </div>

                  <button
                    type="button"
                    onClick={startMock}
                    className="world-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <Timer className="w-4 h-4" />
                    Start Timed Mock ({mockQuestionCount}Q target · {mockMinutes}m)
                  </button>

                  {mockSummary && (
                    <div className="rounded-xl border border-[var(--accent-sage)]/40 bg-emerald-500/8 p-4 space-y-2 text-xs">
                      <div className="text-sm font-semibold world-text">
                        Mock Completed: {mockSummary.correct}/{mockSummary.total} ({mockSummary.scorePct}%)
                      </div>
                      <div className="world-text-muted">
                        Duration: {formatTime(mockSummary.durationSeconds)} · Automatically logged{' '}
                        <strong className="world-text">{mockSummary.mistakesLogged}</strong> missed/skipped items to your Black Book.
                      </div>
                      {mockSummary.weakConcepts.length > 0 && (
                        <div className="world-text-muted">
                          Weak concepts flagged: <strong className="world-text">{mockSummary.weakConcepts.join(', ')}</strong>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setBlackBookDrawerOpen(true)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--accent-primary)]/45 text-[var(--accent-primary)] font-semibold text-[11px]"
                      >
                        Review Missed Questions in Black Book
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                    <div className="text-xs font-semibold world-text">
                      {CS_EXAM_BY_ID[mockExamId].shortName} Mock · Question {mockIdx + 1} of {mockPool.length}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`font-mono text-sm font-semibold ${mockSecondsLeft < 300 ? 'text-rose-500' : 'text-[var(--accent-primary)]'}`}>
                        {Math.floor(mockSecondsLeft / 60)}:{String(mockSecondsLeft % 60).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={finishMock}
                        className="world-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold"
                      >
                        Submit Exam
                      </button>
                    </div>
                  </div>

                  {mockPool[mockIdx] && (
                    <div className="space-y-3">
                      <div className="text-[11px] world-text-muted">
                        {mockPool[mockIdx].unitTitle} · {mockPool[mockIdx].question.conceptTag} (Original Practice)
                      </div>
                      <div className="text-sm font-medium world-text">
                        <KhanMathText text={mockPool[mockIdx].question.prompt} />
                      </div>
                      {mockPool[mockIdx].question.format === 'mcq' ? (
                        <div className="grid grid-cols-1 gap-2">
                          {(mockPool[mockIdx].question.options ?? []).map((opt, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setMockAnswers((p) => ({ ...p, [mockPool[mockIdx].question.id]: idx }))
                              }
                              className={`text-left px-3.5 py-2.5 rounded-xl border text-xs ${
                                mockAnswers[mockPool[mockIdx].question.id] === idx
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 world-text font-semibold'
                                  : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted'
                              }`}
                            >
                              <KhanMathText text={opt} />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={mockTextAnswers[mockPool[mockIdx].question.id] ?? ''}
                          onChange={(e) =>
                            setMockTextAnswers((p) => ({ ...p, [mockPool[mockIdx].question.id]: e.target.value }))
                          }
                          placeholder="Enter exact answer..."
                          className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2 text-xs world-text"
                        />
                      )}
                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          disabled={mockIdx === 0}
                          onClick={() => setMockIdx((i) => Math.max(0, i - 1))}
                          className="px-3 py-1.5 rounded-lg border border-[var(--world-border)] text-xs world-text disabled:opacity-40"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={mockIdx >= mockPool.length - 1}
                          onClick={() => setMockIdx((i) => Math.min(mockPool.length - 1, i + 1))}
                          className="px-3 py-1.5 rounded-lg border border-[var(--world-border)] text-xs world-text disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-2 border-t border-[var(--world-border)]">
                        {mockPool.map((it, idx) => {
                          const answered =
                            mockAnswers[it.question.id] !== undefined ||
                            Boolean(mockTextAnswers[it.question.id]?.trim());
                          return (
                            <button
                              key={it.question.id}
                              type="button"
                              onClick={() => setMockIdx(idx)}
                              className={`w-7 h-7 rounded text-[10px] font-mono border ${
                                idx === mockIdx
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                                  : answered
                                  ? 'border-emerald-500/40 bg-emerald-500/15 world-text'
                                  : 'border-[var(--world-border)] world-text-muted'
                              }`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ACADEMY VIEW (TMUA / MAT / EJU / CSCA) */}
          {currentAcademy && (
            <div className="space-y-4">
              {/* Academy Overview Card */}
              <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-serif-display text-xl font-semibold world-text">
                      {currentAcademy.title}
                    </h2>
                    <p className="text-xs world-text-muted mt-0.5">{currentAcademy.tagline}</p>
                  </div>
                  <a
                    href={currentAcademy.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    Official Portal <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs world-text leading-relaxed">
                  {currentAcademy.officialStatusNotice}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
                  {currentAcademy.officialFormatSummary.map((item) => (
                    <div key={item.label} className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5">
                      <div className="text-[10px] uppercase tracking-wider world-text-muted font-semibold">{item.label}</div>
                      <div className="world-text font-medium mt-0.5">{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Course Tree + Active 5-Stage Lesson */}
              <div className="grid grid-cols-1 xl:grid-cols-[270px_1fr] gap-4 items-start">
                {/* Course Tree */}
                <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3.5 space-y-3">
                  <div className="text-[11px] uppercase tracking-wider font-semibold world-text-muted px-1">
                    Course → Unit → Lesson Tree
                  </div>
                  {currentAcademy.units.map((unit, uIdx) => {
                    const uUnlocked = isUnitUnlocked(currentAcademy.id, uIdx);
                    const uPassed = Boolean(state.unitTests[unit.id]?.passed);
                    return (
                      <div key={unit.id} className="space-y-1.5 border-t border-[var(--world-border)] pt-2 first:border-t-0 first:pt-0">
                        <div className="px-1">
                          <div className="flex items-center gap-1.5 text-xs font-semibold world-text">
                            {!uUnlocked && <Lock className="w-3 h-3 text-[var(--world-text-soft)]" />}
                            {uPassed && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)]" />}
                            <span>{unit.title}</span>
                          </div>
                          <div className="text-[10px] world-text-muted">{unit.paperOrSection}</div>
                        </div>

                        {unit.lessons.map((les, lIdx) => {
                          const unlocked = isLessonUnlocked(currentAcademy.id, uIdx, lIdx);
                          const lp = state.lessons[les.id];
                          const active = activeLessonMeta?.lesson.id === les.id && !unitTestModeUnitId;
                          return (
                            <button
                              key={les.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => {
                                setUnitTestModeUnitId(null);
                                setSelectedLessonId(les.id);
                                setActiveStage('learn_zero');
                                setQuizResult(null);
                                setQuizAnswers({});
                                setTargetedPracticeQs([]);
                              }}
                              className={`w-full text-left px-2.5 py-2 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                                active
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 world-text font-semibold'
                                  : unlocked
                                  ? 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted hover:world-text'
                                  : 'border-[var(--world-border)] opacity-50 cursor-not-allowed world-text-muted'
                              }`}
                            >
                              <span className="truncate">{les.title}</span>
                              {!unlocked ? (
                                <Lock className="w-3 h-3 shrink-0" />
                              ) : lp?.mastered ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0" />
                              ) : (
                                <ChevronRight className="w-3 h-3 shrink-0" />
                              )}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          disabled={!uUnlocked}
                          onClick={() => {
                            setUnitTestModeUnitId(unit.id);
                            setQuizResult(null);
                            setQuizAnswers({});
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-lg border text-[11px] flex items-center justify-between ${
                            unitTestModeUnitId === unit.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 world-text font-semibold'
                              : 'border-dashed border-[var(--world-border)] world-text-muted hover:world-text disabled:opacity-45'
                          }`}
                        >
                          <span>Unit Test ({unit.unitTest.length}Q · ≥75% unlocks next)</span>
                          {uPassed && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)]" />}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Lesson / Unit Test Workspace */}
                <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5 space-y-5">
                  {unitTestModeUnitId ? (
                    (() => {
                      const unit = currentAcademy.units.find((u) => u.id === unitTestModeUnitId);
                      if (!unit) return null;
                      return (
                        <div className="space-y-4">
                          <div>
                            <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
                              Unit Test · Mastery Gate (≥75%)
                            </div>
                            <h3 className="font-serif-display text-lg font-semibold world-text">{unit.title}</h3>
                          </div>
                          {unit.unitTest.map((q, qIdx) => (
                            <div key={q.id} className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2.5">
                              <div className="text-xs font-semibold world-text">
                                Q{qIdx + 1}. <KhanMathText text={q.prompt} />
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {(q.options ?? []).map((opt, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: idx }))}
                                    className={`text-left px-3 py-2 rounded-lg border text-xs ${
                                      quizAnswers[q.id] === idx
                                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 world-text font-semibold'
                                        : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted'
                                    }`}
                                  >
                                    <KhanMathText text={opt} />
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => handleSubmitAssessment(unit.unitTest, 'unit_test')}
                            className="world-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold"
                          >
                            Submit Unit Test
                          </button>
                          {quizResult && (
                            <div className={`rounded-xl border p-4 text-xs space-y-1.5 ${quizResult.passed ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-rose-500/40 bg-rose-500/10'}`}>
                              <div className="font-semibold world-text">
                                Score: {quizResult.correct}/{quizResult.total} ({quizResult.scorePct}%) —{' '}
                                {quizResult.passed ? 'PASSED! Next unit unlocked.' : 'Not yet ≥75%. Missed items were logged to your Black Book.'}
                              </div>
                              {quizResult.weakConcepts.length > 0 && (
                                <div className="world-text-muted">Weak concepts: {quizResult.weakConcepts.join(', ')}</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()
                  ) : activeLessonMeta && lessonState ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
                            {activeLessonMeta.lesson.paperOrTrack} · {activeLessonMeta.lesson.estimatedMinutes} min
                          </div>
                          <h3 className="font-serif-display text-xl font-semibold world-text">
                            {activeLessonMeta.lesson.title}
                          </h3>
                        </div>
                        {lessonState.mastered ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-sage)]">
                            <CheckCircle2 className="w-4 h-4" /> Mastered ({lessonState.bestQuizScore}%)
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono world-text-muted">
                            Best Quiz: {lessonState.bestQuizScore}% (need ≥75%)
                          </span>
                        )}
                      </div>

                      {/* 5 Mandatory Stage Tabs */}
                      <div className="flex flex-wrap gap-1.5 border-b border-[var(--world-border)] pb-2.5">
                        {STAGE_TABS.map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setActiveStage(tab.id);
                              setQuizResult(null);
                              if (tab.id === 'visual') {
                                updateLessonState(activeLessonMeta.lesson.id, (c) => ({ ...c, visualsDone: true }));
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
                              activeStage === tab.id
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                                : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted hover:world-text'
                            }`}
                          >
                            <span className="hidden sm:inline">{tab.label}</span>
                            <span className="sm:hidden">{tab.short}</span>
                          </button>
                        ))}
                      </div>

                      {/* STAGE 1: LEARN FROM ZERO */}
                      {activeStage === 'learn_zero' && (
                        <div className="space-y-4 text-xs leading-relaxed">
                          <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/8 p-3.5 text-sm font-medium world-text">
                            <KhanMathText text={activeLessonMeta.lesson.stage1LearnFromZero.hook} />
                          </div>
                          {activeLessonMeta.lesson.stage1LearnFromZero.paragraphs.map((p, idx) => (
                            <p key={idx} className="world-text text-[13px] leading-relaxed">
                              <KhanMathText text={p} />
                            </p>
                          ))}
                          <div className="space-y-2">
                            <div className="text-[11px] uppercase tracking-wider font-semibold world-text-muted">
                              Symbol &amp; Term Glossary (From Zero)
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {activeLessonMeta.lesson.stage1LearnFromZero.symbols.map((sym, i) => (
                                <div key={i} className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-1">
                                  <div className="font-semibold text-[var(--accent-primary)] text-sm">
                                    <KhanMathText text={`$${sym.symbol}$`} />
                                  </div>
                                  <div className="world-text font-medium">{sym.meaning}</div>
                                  <div className="world-text-muted text-[11px]">
                                    <KhanMathText text={sym.plainExample} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3">
                              <div className="font-semibold world-text mb-1">Why This Concept Exists</div>
                              <p className="world-text-muted">{activeLessonMeta.lesson.stage1LearnFromZero.whyItExists}</p>
                            </div>
                            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3">
                              <div className="font-semibold world-text mb-1 flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Common Exam Pitfall
                              </div>
                              <p className="world-text-muted">
                                <KhanMathText text={activeLessonMeta.lesson.stage1LearnFromZero.commonPitfall} />
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              updateLessonState(activeLessonMeta.lesson.id, (c) => ({ ...c, learnZeroDone: true }));
                              setActiveStage('visual');
                            }}
                            className="world-btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            Continue to Visual Understanding <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* STAGE 2: VISUAL UNDERSTANDING */}
                      {activeStage === 'visual' && (
                        <div className="space-y-4">
                          {activeLessonMeta.lesson.stage2Visuals.map((v, idx) => (
                            <CsEntranceSvgDiagram key={idx} item={v} />
                          ))}
                          <button
                            type="button"
                            onClick={() => setActiveStage('worked_examples')}
                            className="world-btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            Continue to Worked Examples <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* STAGE 3: WORKED EXAMPLES (BASIC / INTERMEDIATE / ADVANCED) */}
                      {activeStage === 'worked_examples' && (
                        <div className="space-y-4">
                          {activeLessonMeta.lesson.stage3WorkedExamples.map((ex) => {
                            const shown = revealedStepsByEx[ex.id] ?? ex.steps.length;
                            return (
                              <div key={ex.id} className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
                                      {ex.tier} Example
                                    </span>
                                    <h4 className="text-sm font-semibold world-text">{ex.title}</h4>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealedStepsByEx((p) => ({
                                        ...p,
                                        [ex.id]: shown >= ex.steps.length ? 1 : shown + 1,
                                      }))
                                    }
                                    className="px-2.5 py-1 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-[11px] world-text"
                                  >
                                    {shown >= ex.steps.length ? 'Restart Step-by-Step' : `Reveal Step ${shown + 1}`}
                                  </button>
                                </div>
                                <div className="text-xs font-medium world-text">
                                  <KhanMathText text={ex.problem} />
                                </div>
                                <div className="space-y-2">
                                  {ex.steps.slice(0, shown).map((st, idx) => (
                                    <div key={idx} className="rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] p-2.5 text-xs space-y-1">
                                      <div className="font-semibold text-[var(--accent-primary)]">{st.stepLabel}</div>
                                      <div className="text-[13px] world-text">
                                        <KhanMathText text={`$${st.expression}$`} />
                                      </div>
                                      <div className="text-[11px] world-text-muted">Why: {st.why}</div>
                                    </div>
                                  ))}
                                </div>
                                {shown >= ex.steps.length && (
                                  <div className="text-xs space-y-1 pt-1 border-t border-[var(--world-border)]">
                                    <div className="font-semibold world-text">
                                      Answer: <KhanMathText text={ex.finalAnswer} />
                                    </div>
                                    <div className="text-[11px] world-text-muted">
                                      <strong>Exam Takeaway:</strong> <KhanMathText text={ex.examTakeaway} />
                                    </div>
                                    {ex.alternativeApproach && (
                                      <div className="text-[11px] text-[var(--accent-sage)]">
                                        <strong>Alternative View:</strong> <KhanMathText text={ex.alternativeApproach} />
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => setActiveStage('guided_practice')}
                            className="world-btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            Continue to Guided Practice <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* STAGE 4: GUIDED PRACTICE */}
                      {activeStage === 'guided_practice' && (
                        <div className="space-y-4">
                          {activeLessonMeta.lesson.stage4GuidedPractice.map((q, qIdx) => {
                            const usedHints = lessonState.hintsUsed[q.id] ?? 0;
                            const fb = guidedFeedback[q.id];
                            return (
                              <div key={q.id} className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
                                    Guided {qIdx + 1} · {q.conceptTag} · Original Practice
                                  </span>
                                  {lessonState.guidedSolvedIds.includes(q.id) && (
                                    <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)]" />
                                  )}
                                </div>
                                <div className="text-[13px] font-medium world-text">
                                  <KhanMathText text={q.prompt} />
                                </div>

                                {q.format === 'mcq' && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {(q.options ?? []).map((opt, idx) => (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setGuidedChoice((p) => ({ ...p, [q.id]: idx }))}
                                        className={`text-left px-3 py-2 rounded-lg border ${
                                          guidedChoice[q.id] === idx
                                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 world-text font-semibold'
                                            : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted'
                                        }`}
                                      >
                                        <KhanMathText text={opt} />
                                      </button>
                                    ))}
                                  </div>
                                )}

                                {q.format === 'short_answer' && (
                                  <input
                                    type="text"
                                    value={guidedText[q.id] ?? ''}
                                    onChange={(e) => setGuidedText((p) => ({ ...p, [q.id]: e.target.value }))}
                                    placeholder="Type exact numerical answer..."
                                    className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 world-text"
                                  />
                                )}

                                {q.format === 'proof_check' && (
                                  <div className="space-y-2">
                                    <textarea
                                      rows={4}
                                      value={proofDrafts[q.id] ?? ''}
                                      onChange={(e) => setProofDrafts((p) => ({ ...p, [q.id]: e.target.value }))}
                                      placeholder="Write your full step-by-step proof here before revealing the rubric..."
                                      className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 world-text"
                                    />
                                    <button
                                      type="button"
                                      disabled={(proofDrafts[q.id] ?? '').trim().length < 15 || coachLoading}
                                      onClick={() =>
                                        callInlineTutor('coach_proof', {
                                          question: q.prompt,
                                          studentAnswer: proofDrafts[q.id],
                                          correctAnswer: q.modelProof || q.correctAnswerDisplay,
                                        })
                                      }
                                      className="world-btn-primary px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                                    >
                                      <Sparkles className="w-3 h-3" /> Critique My Written Proof
                                    </button>
                                    {q.proofRubricPoints && (
                                      <details className="pt-1">
                                        <summary className="cursor-pointer font-semibold text-[var(--accent-primary)]">
                                          Show Official-Style Proof Rubric &amp; Model Proof
                                        </summary>
                                        <ul className="list-disc pl-5 mt-1.5 space-y-1 world-text-muted">
                                          {q.proofRubricPoints.map((pt, i) => (
                                            <li key={i}><KhanMathText text={pt} /></li>
                                          ))}
                                        </ul>
                                        {q.modelProof && (
                                          <div className="mt-2 p-2.5 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] world-text">
                                            <KhanMathText text={q.modelProof} />
                                          </div>
                                        )}
                                      </details>
                                    )}
                                  </div>
                                )}

                                <div className="flex flex-wrap gap-2">
                                  {q.format !== 'proof_check' && (
                                    <button
                                      type="button"
                                      onClick={() => handleCheckGuided(q)}
                                      className="world-btn-primary px-3.5 py-1.5 rounded-lg font-semibold"
                                    >
                                      Check Answer
                                    </button>
                                  )}
                                  {usedHints < q.hints.length && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateLessonState(activeLessonMeta.lesson.id, (c) => ({
                                          ...c,
                                          hintsUsed: { ...c.hintsUsed, [q.id]: usedHints + 1 },
                                        }))
                                      }
                                      className="px-3 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] world-text inline-flex items-center gap-1"
                                    >
                                      <Lightbulb className="w-3 h-3 text-amber-500" />
                                      Hint {usedHints + 1}/{q.hints.length}
                                    </button>
                                  )}
                                </div>

                                {usedHints > 0 && (
                                  <div className="space-y-1 pt-1">
                                    {q.hints.slice(0, usedHints).map((h, hIdx) => (
                                      <div key={hIdx} className="rounded bg-amber-500/10 border border-amber-500/25 px-2.5 py-1.5 world-text">
                                        <strong>Hint {hIdx + 1}:</strong> <KhanMathText text={h} />
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {fb && (
                                  <div className={`rounded-lg border p-2.5 space-y-1 ${fb.ok ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-rose-500/40 bg-rose-500/10'}`}>
                                    <div className="font-semibold world-text">
                                      <KhanMathText text={fb.msg} />
                                    </div>
                                    {!fb.ok && (
                                      <div className="text-[11px] world-text-muted">
                                        Auto-saved to your Black Book for retesting.
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveStage('mastery_quiz');
                              setQuizResult(null);
                              setQuizAnswers({});
                            }}
                            className="world-btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            Continue to Mastery Quiz (≥75% unlocks next) <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* STAGE 5: INDEPENDENT MASTERY QUIZ */}
                      {activeStage === 'mastery_quiz' && (
                        <div className="space-y-4">
                          <div className="text-xs world-text-muted">
                            Independent quiz — hints are disabled here. Score <strong>≥75%</strong> to earn Mastery and unlock the next lesson. Missed questions are automatically logged into your Black Book.
                          </div>
                          {activeLessonMeta.lesson.stage5MasteryQuiz.map((q, qIdx) => (
                            <div key={q.id} className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2.5 text-xs">
                              <div className="font-semibold world-text">
                                Q{qIdx + 1}. <KhanMathText text={q.prompt} />
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {(q.options ?? []).map((opt, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: idx }))}
                                    className={`text-left px-3 py-2 rounded-lg border ${
                                      quizAnswers[q.id] === idx
                                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 world-text font-semibold'
                                        : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted'
                                    }`}
                                  >
                                    <KhanMathText text={opt} />
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              handleSubmitAssessment(
                                activeLessonMeta.lesson.stage5MasteryQuiz,
                                'lesson_quiz'
                              )
                            }
                            className="world-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold"
                          >
                            Submit Independent Quiz
                          </button>

                          {quizResult && (
                            <div className={`rounded-xl border p-4 text-xs space-y-2 ${quizResult.passed ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-rose-500/40 bg-rose-500/10'}`}>
                              <div className="font-semibold world-text">
                                Result: {quizResult.correct}/{quizResult.total} ({quizResult.scorePct}%) —{' '}
                                {quizResult.passed
                                  ? 'Lesson Mastered! Next lesson is now unlocked.'
                                  : 'Below 75% mastery gate. Review your weak concepts and generate targeted practice below.'}
                              </div>
                              {!quizResult.passed && quizResult.weakConcepts.length > 0 && (
                                <button
                                  type="button"
                                  disabled={targetedLoading}
                                  onClick={() => handleGenerateTargeted(quizResult.weakConcepts[0])}
                                  className="px-3 py-1.5 rounded-lg border border-[var(--accent-primary)]/50 bg-[var(--world-surface)] text-[var(--accent-primary)] font-semibold inline-flex items-center gap-1"
                                >
                                  {targetedLoading ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  )}
                                  Generate Targeted Exercises for "{quizResult.weakConcepts[0]}"
                                </button>
                              )}
                            </div>
                          )}

                          {targetedPracticeQs.length > 0 && (
                            <div className="space-y-2 pt-2 border-t border-[var(--world-border)]">
                              <div className="text-xs font-semibold world-text">
                                Targeted Original Exercises (AI Generated)
                              </div>
                              {targetedPracticeQs.map((tq) => {
                                const picked = targetedAnswers[tq.id];
                                return (
                                  <div key={tq.id} className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-2 text-xs">
                                    <div className="font-medium world-text">
                                      <KhanMathText text={tq.prompt} />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                      {(tq.options ?? []).map((opt, idx) => (
                                        <button
                                          key={idx}
                                          type="button"
                                          onClick={() => setTargetedAnswers((p) => ({ ...p, [tq.id]: idx }))}
                                          className={`text-left px-2.5 py-1.5 rounded border ${
                                            picked === idx
                                              ? idx === tq.correctIndex
                                                ? 'border-emerald-500 bg-emerald-500/15 world-text'
                                                : 'border-rose-500 bg-rose-500/15 world-text'
                                              : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted'
                                          }`}
                                        >
                                          <KhanMathText text={opt} />
                                        </button>
                                      ))}
                                    </div>
                                    {typeof picked === 'number' && (
                                      <div className="text-[11px] world-text-muted pt-1">
                                        {picked === tq.correctIndex
                                          ? 'Correct!'
                                          : `Correct: ${tq.correctAnswerDisplay}`}{' '}
                                        — {tq.solutionSteps[0]}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Inline Intelligent AI Tutor Strip */}
                      <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--world-surface-soft)] p-4 space-y-3 mt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-semibold world-text flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
                            AI Entrance-Exam Coach ({state.teachingMode.toUpperCase()} mode)
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              disabled={coachLoading}
                              onClick={() => callInlineTutor('i_dont_understand')}
                              className="px-2.5 py-1 rounded-lg border border-amber-500/45 bg-amber-500/10 text-[11px] font-semibold world-text hover:border-amber-500 inline-flex items-center gap-1"
                            >
                              <HelpCircle className="w-3 h-3 text-amber-500" />
                              I don&apos;t understand
                            </button>
                            <button
                              type="button"
                              disabled={coachLoading}
                              onClick={() => callInlineTutor('recommend_next')}
                              className="px-2.5 py-1 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-[11px] font-medium world-text hover:border-[var(--accent-primary)]"
                            >
                              Recommend Next Step
                            </button>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={coachQuestion}
                            onChange={(e) => setCoachQuestion(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && coachQuestion.trim()) {
                                callInlineTutor('ask', { userMessage: coachQuestion.trim() });
                              }
                            }}
                            placeholder="Ask why a step works, request an alternative proof, or check a doubt..."
                            className="flex-1 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-1.5 text-xs world-text"
                          />
                          <button
                            type="button"
                            disabled={coachLoading || !coachQuestion.trim()}
                            onClick={() => callInlineTutor('ask', { userMessage: coachQuestion.trim() })}
                            className="world-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
                          >
                            {coachLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Ask'}
                          </button>
                        </div>

                        {coachError && (
                          <div className="text-xs text-amber-600 dark:text-amber-400">{coachError}</div>
                        )}
                        {coachReply && (
                          <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 text-xs world-text leading-relaxed whitespace-pre-line">
                            <KhanMathText text={coachReply} />
                          </div>
                        )}
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Permanent Slide-Over Black Book Drawer */}
      {blackBookDrawerOpen && (
        <CsEntranceBlackBook
          isDrawer
          onClose={() => setBlackBookDrawerOpen(false)}
          mistakes={state.blackBook}
          teachingMode={state.teachingMode}
          onUpdateMistake={(id, patch) =>
            setState((p) => ({
              ...p,
              blackBook: p.blackBook.map((m) => (m.id === id ? { ...m, ...patch } : m)),
            }))
          }
          onDeleteMistake={(id) =>
            setState((p) => ({ ...p, blackBook: p.blackBook.filter((m) => m.id !== id) }))
          }
          onRecordRetest={(id, submittedAnswer, correct) =>
            setState((p) => ({
              ...p,
              blackBook: p.blackBook.map((m) => {
                if (m.id !== id) return m;
                const history = [
                  ...m.retestHistory,
                  { attemptedAt: new Date().toISOString(), submittedAnswer, correct },
                ];
                const correctTotal = history.filter((r) => r.correct).length;
                return {
                  ...m,
                  retestHistory: history,
                  cleared: correctTotal >= 2,
                  lastRetestedAt: new Date().toISOString(),
                };
              }),
            }))
          }
        />
      )}
    </div>
  );
}
