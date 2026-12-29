import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileQuestion,
  Flame,
  HelpCircle,
  Layers,
  Lightbulb,
  Loader2,
  RotateCcw,
  Scissors,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import { createId } from '../db/indexedDb';
import type { AssessmentDomain } from '../types/foundation';
import type {
  AdaptiveCourse,
  AdaptiveMasteryState,
  AdaptiveMicroLesson,
  AdaptiveQuestion,
  AdaptiveRemediationResponse,
  AdaptiveUnit,
  CoreLearningPathwayId,
  RemediationMethod,
  SourceReferenceQuote,
  StudyDocumentRecord,
  UnitMasteryRecord,
  XpAuditEntry,
} from '../types/adaptiveLearning';
import {
  ADAPTIVE_PATHWAY_META,
  AssessmentTierKind,
  calculateAssessmentXp,
  computeAdaptiveXpSummary,
  createEmptyUnitMastery,
  evaluateUnitMasteryState,
  gradeAdaptiveQuestion,
} from '../engine/adaptiveMasteryEngine';
import { BUILT_IN_ADAPTIVE_COURSES } from '../data/builtInAdaptiveCourses';
import { ConceptDiagramRenderer } from './ConceptDiagramRenderer';
import { UniversalStudyUploadManager } from './UniversalStudyUploadManager';
import { LanguageDashboardWorkspace } from './LanguageDashboardWorkspace';
import { LANG_PACK_TOEFL } from '../data/langPackToefl';

interface AdaptiveLearningStudioProps {
  initialPathwayId?: CoreLearningPathwayId;
  onPathwayChange?: (pathwayId: CoreLearningPathwayId) => void;
  linkedUniversityId?: string;
  linkedUniversityName?: string;
  fromModuleLabel?: string;
  onReturnToOrigin?: () => void;
}

interface SavedUnfinishedSession {
  pathwayId: CoreLearningPathwayId;
  courseId: string;
  courseTitle: string;
  unitId: string;
  unitTitle: string;
  kind: AssessmentTierKind;
  title: string;
  qIndex: number;
  totalQuestions: number;
  answeredCount: number;
  attemptResults: Record<string, { isCorrect: boolean; conceptTag: string }>;
  updatedAt: string;
}

const UNFINISHED_SESSION_STORAGE_KEY = 'cosmos_adaptive_unfinished_session_v1';

function readUnfinishedSession(): SavedUnfinishedSession | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(UNFINISHED_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedUnfinishedSession;
    if (!parsed || !parsed.courseId || !parsed.unitId || !parsed.kind) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeUnfinishedSession(session: SavedUnfinishedSession | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (!session) {
      window.localStorage.removeItem(UNFINISHED_SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(UNFINISHED_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore private-mode storage errors
  }
}

type StudioWorkspaceMode =
  | 'skill_tree'
  | 'lesson_article'
  | 'flashcards'
  | 'split_screen_runner';

const PATHWAY_TO_FOUNDATION_DOMAIN: Record<CoreLearningPathwayId, AssessmentDomain> = {
  mathematics: 'Mathematics',
  english_literature: 'English',
  sat_prep: 'SAT',
  ielts_det: 'IELTS',
  essay_writing: 'Writing',
  act_prep: 'ACT',
  toefl_prep: 'TOEFL',
  german_testdaf: 'German',
  chinese_hsk: 'HSK',
  entrance_exams: 'Entrance Exam',
  business_academy: 'Business',
  computer_science: 'Computer Science',
  custom: 'Custom',
};

const PATHWAY_TO_MATRIX_ID: Record<CoreLearningPathwayId, string> = {
  mathematics: 'm02',
  english_literature: 'm03',
  sat_prep: 'm04',
  ielts_det: 'm05',
  essay_writing: 'm06',
  act_prep: 'm04',
  toefl_prep: 'm05',
  german_testdaf: 'm05',
  chinese_hsk: 'm05',
  entrance_exams: 'm02',
  business_academy: 'm08',
  computer_science: 'm07',
  custom: 'm01',
};

function masteryTextColor(state: AdaptiveMasteryState): string {
  switch (state) {
    case 'Mastered':
      return 'text-emerald-600 dark:text-emerald-300';
    case 'Proficient':
      return 'text-indigo-600 dark:text-indigo-300';
    case 'Developing':
      return 'text-sky-600 dark:text-sky-300';
    case 'Familiar':
      return 'text-teal-600 dark:text-teal-300';
    case 'Needs Revision':
      return 'text-amber-600 dark:text-amber-300';
    case 'Learning':
      return 'text-violet-600 dark:text-violet-300';
    default:
      return 'world-text-soft';
  }
}

export const AdaptiveLearningStudio: React.FC<AdaptiveLearningStudioProps> = ({
  initialPathwayId = 'sat_prep',
  onPathwayChange,
  linkedUniversityId,
  linkedUniversityName,
  fromModuleLabel,
  onReturnToOrigin,
}) => {
  const { data, saveActivity, navigateTo, notify } = useFoundation();

  const [activePathwayId, setActivePathwayId] = useState<CoreLearningPathwayId>(initialPathwayId);
  const [uploadedCourses, setUploadedCourses] = useState<AdaptiveCourse[]>([]);
  const [vaultDocs, setVaultDocs] = useState<StudyDocumentRecord[]>([]);
  const [masteryRecords, setMasteryRecords] = useState<UnitMasteryRecord[]>([]);
  const [xpLedger, setXpLedger] = useState<XpAuditEntry[]>([]);
  const [unfinishedSession, setUnfinishedSession] = useState<SavedUnfinishedSession | null>(() =>
    readUnfinishedSession()
  );

  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [showAuditDrawer, setShowAuditDrawer] = useState<boolean>(false);
  const [showAchievements, setShowAchievements] = useState<boolean>(false);
  const [showLegacyToeflTools, setShowLegacyToeflTools] = useState<boolean>(false);

  // XP audit correction state
  const [auditTargetId, setAuditTargetId] = useState<string | null>(null);
  const [auditReason, setAuditReason] = useState<string>('');
  const [auditCorrectedXp, setAuditCorrectedXp] = useState<string>('');
  const [auditBusy, setAuditBusy] = useState<boolean>(false);

  // Workspace Mode State
  const [mode, setMode] = useState<StudioWorkspaceMode>('skill_tree');
  const [activeUnitId, setActiveUnitId] = useState<string>('');
  const [activeLessonIndex, setActiveLessonIndex] = useState<number>(0);

  // Inline RAG Ask-Your-Source state (Lesson Article mode)
  const [ragQuestion, setRagQuestion] = useState<string>('');
  const [ragLoading, setRagLoading] = useState<boolean>(false);
  const [ragAnswer, setRagAnswer] = useState<{
    notFoundInDocument: boolean;
    directAnswer: string;
    aiClarification: string;
    citedPassages: SourceReferenceQuote[];
  } | null>(null);
  const [ragError, setRagError] = useState<string | null>(null);

  // Flashcards State
  const [flashcardIndex, setFlashcardIndex] = useState<number>(0);
  const [flashcardFlipped, setFlashcardFlipped] = useState<boolean>(false);
  const [knownFlashcards, setKnownFlashcards] = useState<Record<string, boolean>>({});

  // Split-Screen Runner State
  const [runnerKind, setRunnerKind] = useState<AssessmentTierKind>('practice');
  const [runnerTitle, setRunnerTitle] = useState<string>('');
  const [runnerQuestions, setRunnerQuestions] = useState<AdaptiveQuestion[]>([]);
  const [qIndex, setQIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | undefined>(undefined);
  const [textAnswer, setTextAnswer] = useState<string>('');
  const [matchingSelections, setMatchingSelections] = useState<Record<string, string>>({});
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [hintsRevealedCount, setHintsRevealedCount] = useState<number>(0);

  const [checkedResult, setCheckedResult] = useState<{
    isCorrect: boolean;
    displayUserAnswer: string;
    displayCorrectAnswer: string;
  } | null>(null);

  const [attemptResults, setAttemptResults] = useState<
    Record<string, { isCorrect: boolean; conceptTag: string }>
  >({});
  const [sessionSummary, setSessionSummary] = useState<{
    correct: number;
    total: number;
    scorePct: number;
    xpAwarded: number;
    duplicatePrevented: boolean;
    nextState: AdaptiveMasteryState;
    formulaNote: string;
  } | null>(null);

  // Mode C Non-Repeating AI Remediation State
  const [remediationLoading, setRemediationLoading] = useState<boolean>(false);
  const [remediationError, setRemediationError] = useState<string | null>(null);
  const [remediationHistory, setRemediationHistory] = useState<AdaptiveRemediationResponse[]>([]);
  const [triedMethods, setTriedMethods] = useState<RemediationMethod[]>([]);
  const [checkPick, setCheckPick] = useState<number | null>(null);

  useEffect(() => {
    setActivePathwayId(initialPathwayId);
  }, [initialPathwayId]);

  const loadServerState = useCallback(async () => {
    try {
      const [coursesResp, masteryResp, docsResp] = await Promise.all([
        fetch('/api/study/courses'),
        fetch('/api/study/mastery'),
        fetch('/api/study/documents'),
      ]);
      if (coursesResp.ok) {
        const cJson = await coursesResp.json();
        setUploadedCourses((cJson.courses ?? []) as AdaptiveCourse[]);
      }
      if (masteryResp.ok) {
        const mJson = await masteryResp.json();
        setMasteryRecords((mJson.masteryRecords ?? []) as UnitMasteryRecord[]);
        setXpLedger((mJson.xpLedger ?? []) as XpAuditEntry[]);
      }
      if (docsResp.ok) {
        const dJson = await docsResp.json();
        setVaultDocs((dJson.documents ?? []) as StudyDocumentRecord[]);
      }
    } catch {
      // Non-fatal: built-in courses still run seamlessly offline
    }
  }, []);

  useEffect(() => {
    loadServerState();
  }, [loadServerState]);

  const allCourses = useMemo(
    () => [...uploadedCourses, ...BUILT_IN_ADAPTIVE_COURSES],
    [uploadedCourses]
  );

  const pathwayCourses = useMemo(
    () => allCourses.filter((c) => c.pathwayId === activePathwayId),
    [allCourses, activePathwayId]
  );

  // Pick active course cleanly when switching pathways
  const activeCourse: AdaptiveCourse | undefined = useMemo(() => {
    const exact = pathwayCourses.find((c) => c.id === selectedCourseId);
    return exact ?? pathwayCourses[0];
  }, [pathwayCourses, selectedCourseId]);

  useEffect(() => {
    if (activeCourse && activeCourse.id !== selectedCourseId) {
      setSelectedCourseId(activeCourse.id);
    }
    setMode('skill_tree');
  }, [activePathwayId, activeCourse?.id]);

  const activeUnit: AdaptiveUnit | undefined = useMemo(() => {
    if (!activeCourse) return undefined;
    return activeCourse.units.find((u) => u.id === activeUnitId) ?? activeCourse.units[0];
  }, [activeCourse, activeUnitId]);

  const xpSummary = useMemo(
    () =>
      computeAdaptiveXpSummary({
        xpLedger,
        activities: data.activities,
        documents: vaultDocs,
        courses: uploadedCourses,
        masteryRecords,
      }),
    [xpLedger, data.activities, vaultDocs, uploadedCourses, masteryRecords]
  );

  const getMasteryForUnit = useCallback(
    (courseId: string, unitId: string, pathway: CoreLearningPathwayId): UnitMasteryRecord => {
      const found = masteryRecords.find((m) => m.courseId === courseId && m.unitId === unitId);
      return found ?? createEmptyUnitMastery(courseId, unitId, pathway);
    },
    [masteryRecords]
  );

  const handleSelectPathway = (pid: CoreLearningPathwayId) => {
    setActivePathwayId(pid);
    setMode('skill_tree');
    onPathwayChange?.(pid);
  };

  // Mark micro-lesson viewed (only transitions Not Started -> Learning; NEVER awards XP or Proficient/Mastered)
  const recordLessonViewed = async (course: AdaptiveCourse, unit: AdaptiveUnit, lesson: AdaptiveMicroLesson) => {
    const current = getMasteryForUnit(course.id, unit.id, course.pathwayId);
    if (current.lessonsViewedIds.includes(lesson.id)) return;
    const nextViewed = [...current.lessonsViewedIds, lesson.id];
    const draft: UnitMasteryRecord = {
      ...current,
      lessonsViewedIds: nextViewed,
    };
    const evaluated = evaluateUnitMasteryState(draft);
    const updated: UnitMasteryRecord = {
      ...draft,
      state: evaluated.state,
      masteryPct: evaluated.masteryPct,
      nextReviewDate: evaluated.nextReviewDate,
      updatedAt: new Date().toISOString(),
    };

    try {
      const resp = await fetch('/api/study/mastery/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masteryRecord: updated }),
      });
      if (resp.ok) {
        const json = await resp.json();
        if (Array.isArray(json.masteryRecords)) setMasteryRecords(json.masteryRecords);
      }
    } catch {
      // Ignore network hiccup on passive view tracking
    }
  };

  const openLessonArticle = (unit: AdaptiveUnit, lessonIdx = 0) => {
    if (!activeCourse) return;
    setActiveUnitId(unit.id);
    setActiveLessonIndex(lessonIdx);
    setRagAnswer(null);
    setRagError(null);
    setRagQuestion('');
    setMode('lesson_article');
    const lesson = unit.microLessons[lessonIdx];
    if (lesson) {
      void recordLessonViewed(activeCourse, unit, lesson);
    }
  };

  const openFlashcards = (unit: AdaptiveUnit) => {
    setActiveUnitId(unit.id);
    setFlashcardIndex(0);
    setFlashcardFlipped(false);
    setMode('flashcards');
  };

  const resetQuestionUi = () => {
    setSelectedOption(undefined);
    setTextAnswer('');
    setMatchingSelections({});
    setEliminatedIndices([]);
    setHintsRevealedCount(0);
    setCheckedResult(null);
    setRemediationError(null);
    setRemediationHistory([]);
    setTriedMethods([]);
    setCheckPick(null);
  };

  const openSplitScreenRunner = (
    unit: AdaptiveUnit,
    kind: AssessmentTierKind,
    title: string,
    questions: AdaptiveQuestion[],
    resumeState?: {
      qIndex: number;
      attemptResults: Record<string, { isCorrect: boolean; conceptTag: string }>;
    }
  ) => {
    if (!questions || questions.length === 0) {
      notify({
        kind: 'info',
        title: 'No Questions Available',
        detail: 'This section has no exercises yet. Upload study material to generate new drills.',
      });
      return;
    }
    setActiveUnitId(unit.id);
    setRunnerKind(kind);
    setRunnerTitle(title);
    setRunnerQuestions(questions);
    const startIndex = resumeState
      ? Math.min(Math.max(0, resumeState.qIndex), questions.length - 1)
      : 0;
    const startAttempts = resumeState ? resumeState.attemptResults : {};
    setQIndex(startIndex);
    setAttemptResults(startAttempts);
    setSessionSummary(null);
    resetQuestionUi();
    setMode('split_screen_runner');

    if (activeCourse) {
      const snapshot: SavedUnfinishedSession = {
        pathwayId: activeCourse.pathwayId,
        courseId: activeCourse.id,
        courseTitle: activeCourse.title,
        unitId: unit.id,
        unitTitle: unit.title,
        kind,
        title,
        qIndex: startIndex,
        totalQuestions: questions.length,
        answeredCount: Object.keys(startAttempts).length,
        attemptResults: startAttempts,
        updatedAt: new Date().toISOString(),
      };
      writeUnfinishedSession(snapshot);
      setUnfinishedSession(snapshot);

      // Record an honest 'started' (0 XP) in-progress task so Calendar & Analytics reflect unfinished work
      const todayIso = new Date().toISOString().slice(0, 10);
      const foundationDomain = PATHWAY_TO_FOUNDATION_DOMAIN[activeCourse.pathwayId];
      void saveActivity(
        {
          dedupeKey: `adaptive_inprog_${activeCourse.id}_${unit.id}_${kind}_${todayIso}`,
          categoryId: PATHWAY_TO_MATRIX_ID[activeCourse.pathwayId],
          module: ['sat_prep', 'ielts_det', 'act_prep', 'toefl_prep', 'german_testdaf', 'chinese_hsk', 'entrance_exams'].includes(
            activeCourse.pathwayId
          )
            ? 'test_prep'
            : 'academy',
          recordType: 'assessment',
          calendarEventKind: kind === 'unitTest' || kind === 'finalAssessment' ? 'exam' : 'study_session',
          title: `${activeCourse.title} — ${title}`,
          description: `In-progress ${kind} (${Object.keys(startAttempts).length}/${questions.length} answered). Remains unfinished (0 XP) until submitted.`,
          status: 'started',
          activityDate: todayIso,
          durationMinutes: null,
          subject: foundationDomain,
          relatedEntityId: linkedUniversityId,
          relatedEntityType: linkedUniversityId ? 'university' : 'prep_course',
          evidence: [],
          sourceInfo: { originModule: 'academy', sourceType: 'user_recorded' },
        },
        `Started unfinished adaptive session: ${title} (0 XP until completed).`
      );
    }
  };

  const handleResumeUnfinishedSession = () => {
    if (!unfinishedSession) return;
    const course = allCourses.find((c) => c.id === unfinishedSession.courseId);
    if (!course) {
      writeUnfinishedSession(null);
      setUnfinishedSession(null);
      return;
    }
    const unit = course.units.find((u) => u.id === unfinishedSession.unitId) ?? course.units[0];
    if (!unit) return;

    const questions =
      unfinishedSession.kind === 'practice'
        ? unit.practiceExercises
        : unfinishedSession.kind === 'quiz1'
        ? unit.quiz1 ?? []
        : unfinishedSession.kind === 'quiz2'
        ? unit.quiz2 ?? []
        : unfinishedSession.kind === 'unitTest'
        ? unit.unitTest
        : course.finalAssessment;

    setActivePathwayId(course.pathwayId);
    setSelectedCourseId(course.id);
    openSplitScreenRunner(unit, unfinishedSession.kind, unfinishedSession.title, questions, {
      qIndex: unfinishedSession.qIndex,
      attemptResults: unfinishedSession.attemptResults,
    });
  };

  const handleDiscardUnfinishedSession = () => {
    writeUnfinishedSession(null);
    setUnfinishedSession(null);
  };

  const currentQuestion = runnerQuestions[qIndex];

  const handleEliminateOneWrongChoice = () => {
    if (!currentQuestion || !currentQuestion.options) return;
    const candidates =
      currentQuestion.eliminatableIndices && currentQuestion.eliminatableIndices.length > 0
        ? currentQuestion.eliminatableIndices
        : currentQuestion.options
            .map((_, idx) => idx)
            .filter((idx) => idx !== currentQuestion.correctIndex);
    const nextToEliminate = candidates.find(
      (idx) => !eliminatedIndices.includes(idx) && idx !== currentQuestion.correctIndex
    );
    if (nextToEliminate !== undefined) {
      setEliminatedIndices((prev) => [...prev, nextToEliminate]);
      if (selectedOption === nextToEliminate) setSelectedOption(undefined);
    }
  };

  const handleCheckCurrentAnswer = () => {
    if (!currentQuestion) return;
    const graded = gradeAdaptiveQuestion(currentQuestion, {
      selectedIndex: selectedOption,
      textAnswer,
      matchingSelections,
    });
    setCheckedResult(graded);
    const nextAttempts = {
      ...attemptResults,
      [currentQuestion.id]: {
        isCorrect: graded.isCorrect,
        conceptTag: currentQuestion.conceptTag,
      },
    };
    setAttemptResults(nextAttempts);

    // Keep unfinished progress persisted across refreshes until Finish is submitted
    if (activeCourse && activeUnit) {
      const updatedSnapshot: SavedUnfinishedSession = {
        pathwayId: activeCourse.pathwayId,
        courseId: activeCourse.id,
        courseTitle: activeCourse.title,
        unitId: activeUnit.id,
        unitTitle: activeUnit.title,
        kind: runnerKind,
        title: runnerTitle,
        qIndex,
        totalQuestions: runnerQuestions.length,
        answeredCount: Object.keys(nextAttempts).length,
        attemptResults: nextAttempts,
        updatedAt: new Date().toISOString(),
      };
      writeUnfinishedSession(updatedSnapshot);
      setUnfinishedSession(updatedSnapshot);
    }
  };

  const handleRequestRemediation = async () => {
    if (!currentQuestion || !checkedResult) return;
    setRemediationLoading(true);
    setRemediationError(null);
    setCheckPick(null);

    try {
      const resp = await fetch('/api/study/remediate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionPrompt: currentQuestion.prompt,
          wrongAnswer: checkedResult.displayUserAnswer,
          correctAnswer: checkedResult.displayCorrectAnswer,
          conceptTag: currentQuestion.conceptTag,
          standardExplanation: currentQuestion.explanationIncorrect,
          triedMethods,
          documentIds: activeCourse?.sourceDocumentIds ?? [],
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Unable to generate adaptive remediation.');
      const rem = json.remediation as AdaptiveRemediationResponse;
      setRemediationHistory((prev) => [rem, ...prev]);
      setTriedMethods((prev) => (prev.includes(rem.method) ? prev : [...prev, rem.method]));
    } catch (err) {
      setRemediationError(
        err instanceof Error ? err.message : 'Adaptive remediation request failed.'
      );
    } finally {
      setRemediationLoading(false);
    }
  };

  const handleFinishSession = async () => {
    if (!activeCourse || !activeUnit) return;
    const total = runnerQuestions.length;
    const resultsList = runnerQuestions.map((q) => attemptResults[q.id]);
    const correct = resultsList.filter((r) => r?.isCorrect).length;
    const incorrect = resultsList.filter((r) => r && !r.isCorrect).length;
    const skipped = Math.max(0, total - correct - incorrect);
    const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;

    const masteredConcepts = Array.from(
      new Set(
        runnerQuestions
          .filter((q) => attemptResults[q.id]?.isCorrect)
          .map((q) => q.conceptTag)
      )
    );
    const weakConcepts = Array.from(
      new Set(
        runnerQuestions
          .filter((q) => !attemptResults[q.id]?.isCorrect)
          .map((q) => q.conceptTag)
      )
    );

    const existing = getMasteryForUnit(activeCourse.id, activeUnit.id, activeCourse.pathwayId);
    const nextMissed = { ...existing.missedConceptCounts };
    weakConcepts.forEach((tag) => {
      nextMissed[tag] = (nextMissed[tag] ?? 0) + 1;
    });

    const draft: UnitMasteryRecord = {
      ...existing,
      attemptsCount: existing.attemptsCount + 1,
      missedConceptCounts: nextMissed,
      lastAssessedAt: new Date().toISOString(),
      practiceBestPct:
        runnerKind === 'practice'
          ? Math.max(existing.practiceBestPct ?? 0, scorePct)
          : existing.practiceBestPct,
      quiz1BestPct:
        runnerKind === 'quiz1'
          ? Math.max(existing.quiz1BestPct ?? 0, scorePct)
          : existing.quiz1BestPct,
      quiz2BestPct:
        runnerKind === 'quiz2'
          ? Math.max(existing.quiz2BestPct ?? 0, scorePct)
          : existing.quiz2BestPct,
      unitTestBestPct:
        runnerKind === 'unitTest'
          ? Math.max(existing.unitTestBestPct ?? 0, scorePct)
          : existing.unitTestBestPct,
      finalTestBestPct:
        runnerKind === 'finalAssessment'
          ? Math.max(existing.finalTestBestPct ?? 0, scorePct)
          : existing.finalTestBestPct,
    };

    const evaluated = evaluateUnitMasteryState(draft, { latestAssessmentPct: scorePct });
    const updatedMastery: UnitMasteryRecord = {
      ...draft,
      state: evaluated.state,
      masteryPct: evaluated.masteryPct,
      nextReviewDate: evaluated.nextReviewDate,
      updatedAt: new Date().toISOString(),
    };

    const xpCalc = calculateAssessmentXp({
      courseId: activeCourse.id,
      unitId: runnerKind === 'finalAssessment' ? 'course_final' : activeUnit.id,
      kind: runnerKind,
      scorePct,
      correctCount: correct,
      totalCount: total,
    });

    const todayIso = new Date().toISOString().slice(0, 10);
    let xpAwardedAmount = 0;
    let duplicatePrevented = false;

    try {
      const resp = await fetch('/api/study/mastery/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          masteryRecord: updatedMastery,
          xpEntry:
            xpCalc.xpDelta > 0
              ? {
                  dedupeKey: xpCalc.dedupeKey,
                  activityDate: todayIso,
                  sourceLabel: `${activeCourse.title} · ${runnerTitle}`,
                  pathwayId: activeCourse.pathwayId,
                  xpDelta: xpCalc.xpDelta,
                  formulaNote: xpCalc.formulaNote,
                }
              : undefined,
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        if (Array.isArray(json.masteryRecords)) setMasteryRecords(json.masteryRecords);
        if (Array.isArray(json.xpLedger)) setXpLedger(json.xpLedger);
        xpAwardedAmount = json.xpAwarded ? xpCalc.xpDelta : 0;
        duplicatePrevented = Boolean(json.duplicatePrevented);
      }
    } catch {
      // Fallback local state update
      setMasteryRecords((prev) => {
        const idx = prev.findIndex(
          (r) => r.courseId === updatedMastery.courseId && r.unitId === updatedMastery.unitId
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = updatedMastery;
          return copy;
        }
        return [...prev, updatedMastery];
      });
    }

    // Sync real scored assessment into Cosmos FoundationContext (Home Hub, 12 Learning Hours, Personal Journal, XP Audit, University Level 3 Readiness)
    const foundationDomain = PATHWAY_TO_FOUNDATION_DOMAIN[activeCourse.pathwayId];
    const nowIso = new Date().toISOString();
    // Transition the same-day in-progress record (if present) or create the verified assessed record cleanly
    const inProgDedupeKey = `adaptive_inprog_${activeCourse.id}_${activeUnit.id}_${runnerKind}_${todayIso}`;
    const existingInProg = data.activities.find((a) => a.dedupeKey === inProgDedupeKey);
    await saveActivity(
      {
        id: existingInProg?.id,
        dedupeKey: xpCalc.dedupeKey,
        categoryId: PATHWAY_TO_MATRIX_ID[activeCourse.pathwayId],
        module: ['sat_prep', 'ielts_det', 'act_prep', 'toefl_prep', 'german_testdaf', 'chinese_hsk', 'entrance_exams'].includes(
          activeCourse.pathwayId
        )
          ? 'test_prep'
          : 'academy',
        recordType: 'assessment',
        calendarEventKind: runnerKind === 'unitTest' || runnerKind === 'finalAssessment' ? 'exam' : 'study_session',
        title: `${activeCourse.title} — ${runnerTitle}`,
        description: `Adaptive split-screen ${runnerKind}: ${correct}/${total} correct (${scorePct}%). Mastery state: ${evaluated.state}.`,
        status: evaluated.state === 'Mastered' ? 'mastered' : 'assessed',
        activityDate: todayIso,
        durationMinutes: Math.max(5, total * 3),
        subject: foundationDomain,
        learningOutcome:
          masteredConcepts.length > 0
            ? `Demonstrated mastery in: ${masteredConcepts.join(', ')}.`
            : `Flagged for adaptive revision: ${weakConcepts.join(', ') || 'Core concepts'}.`,
        relatedEntityId: linkedUniversityId,
        relatedEntityLabel: linkedUniversityName || activeUnit.title,
        relatedEntityType: linkedUniversityId ? 'university' : 'prep_course',
        evidence: [
          {
            id: createId('ev'),
            type: 'assessment_result',
            summary: `${runnerTitle} (${activeCourse.subjectDomain}): ${correct}/${total} (${scorePct}%), mastery ${evaluated.state}.`,
            createdAt: nowIso,
          },
        ],
        assessment: {
          domain: foundationDomain,
          topic: `${activeUnit.title} · ${runnerTitle}`,
          comparableGroupKey: `Adaptive-${activeCourse.pathwayId}-${runnerKind}`,
          totalQuestions: total,
          correctCount: correct,
          incorrectCount: incorrect,
          skippedCount: skipped,
          conceptsMastered: masteredConcepts,
          conceptsNeedingRevision: weakConcepts,
          rubricNotes: `Adaptive Micro-Learning Studio (${activeCourse.isUploadedGenerated ? 'Uploaded Document RAG Course' : 'Core Pathway'}). Practice score kept separate from official test reports.`,
        },
        sourceInfo: { originModule: 'academy', sourceType: 'assessment_scored' },
      },
      `Scored ${correct}/${total} (${scorePct}%) on ${runnerTitle} (${evaluated.state}).`
    );

    // Clear persisted unfinished session now that it is genuinely completed
    writeUnfinishedSession(null);
    setUnfinishedSession(null);

    setSessionSummary({
      correct,
      total,
      scorePct,
      xpAwarded: xpAwardedAmount,
      duplicatePrevented,
      nextState: evaluated.state,
      formulaNote: xpCalc.formulaNote,
    });
  };

  const handleAskSourceRag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ragQuestion.trim()) return;
    setRagLoading(true);
    setRagError(null);
    try {
      const resp = await fetch('/api/study/rag/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentIds: activeCourse?.sourceDocumentIds ?? [],
          question: ragQuestion.trim(),
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Unable to query uploaded source.');
      setRagAnswer({
        notFoundInDocument: Boolean(json.notFoundInDocument),
        directAnswer: String(json.directAnswer || ''),
        aiClarification: String(json.aiClarification || ''),
        citedPassages: Array.isArray(json.citedPassages) ? json.citedPassages : [],
      });
    } catch (err) {
      setRagError(err instanceof Error ? err.message : 'RAG query failed.');
    } finally {
      setRagLoading(false);
    }
  };

  const handleDeleteGeneratedCourse = async (course: AdaptiveCourse) => {
    if (!course.isUploadedGenerated) return;
    try {
      const resp = await fetch(`/api/study/courses/${encodeURIComponent(course.id)}`, {
        method: 'DELETE',
      });
      if (!resp.ok) throw new Error('Delete failed.');
      setUploadedCourses((prev) => prev.filter((c) => c.id !== course.id));
      notify({ kind: 'info', title: 'Course Removed', detail: `Deleted "${course.title}".` });
    } catch {
      notify({ kind: 'error', title: 'Delete Failed', detail: 'Unable to remove course right now.' });
    }
  };

  const handleAuditAction = async (entryId: string, action: 'revoke' | 'correct') => {
    if (!auditReason.trim()) return;
    setAuditBusy(true);
    try {
      const resp = await fetch('/api/study/xp/correct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryId,
          action,
          reason: auditReason.trim(),
          correctedXp: action === 'correct' ? Number(auditCorrectedXp) : undefined,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'XP audit update failed.');
      if (Array.isArray(json.xpLedger)) setXpLedger(json.xpLedger);
      setAuditTargetId(null);
      setAuditReason('');
      setAuditCorrectedXp('');
      notify({
        kind: 'success',
        title: action === 'revoke' ? 'XP Entry Revoked' : 'XP Entry Corrected',
        detail: 'XP Audit Ledger updated transparently.',
      });
    } catch (err) {
      notify({
        kind: 'error',
        title: 'Audit Update Failed',
        detail: err instanceof Error ? err.message : 'Could not update XP ledger.',
      });
    } finally {
      setAuditBusy(false);
    }
  };

  const activeLesson: AdaptiveMicroLesson | undefined =
    activeUnit?.microLessons[activeLessonIndex] ?? activeUnit?.microLessons[0];

  const activeFlashcards = activeUnit?.flashcards ?? [];
  const currentFlashcard = activeFlashcards[flashcardIndex];

  return (
    <section className="world-panel p-6 space-y-6">
      {/* Originating Context Retention Banner */}
      {(fromModuleLabel || linkedUniversityName) && (
        <div className="world-inset px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="world-text-muted">
            Opened from{' '}
            <span className="font-semibold world-text">
              {fromModuleLabel || linkedUniversityName}
            </span>
            {linkedUniversityName && fromModuleLabel && fromModuleLabel !== linkedUniversityName
              ? ` · Target University: ${linkedUniversityName}`
              : ''}
            {' · '}Shared Learning Course (progress syncs directly to Personal Journal, XP Audit &amp; Readiness).
          </div>
          {onReturnToOrigin && (
            <button
              type="button"
              onClick={onReturnToOrigin}
              className="world-btn-soft px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
            >
              Return to {fromModuleLabel || linkedUniversityName}
            </button>
          )}
        </div>
      )}

      {/* Unfinished Session Persistence Banner (persists across browser refresh; 0 XP until completed) */}
      {unfinishedSession && mode !== 'split_screen_runner' && (
        <div className="world-inset p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
              Unfinished Lesson In Progress · 0 XP Until Completed
            </div>
            <div className="text-sm font-semibold world-text">
              {unfinishedSession.courseTitle} · {unfinishedSession.title}
            </div>
            <div className="text-xs world-text-muted">
              {unfinishedSession.answeredCount} of {unfinishedSession.totalQuestions} questions answered · Saved {unfinishedSession.updatedAt.slice(0, 16).replace('T', ' ')}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResumeUnfinishedSession}
              className="world-btn-primary px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Resume Unfinished Session
            </button>
            <button
              type="button"
              onClick={handleDiscardUnfinishedSession}
              className="world-btn-soft px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
            >
              Clear Draft
            </button>
          </div>
        </div>
      )}

      {/* Studio Header + Upload Study Material Primary CTA */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            Adaptive AI Micro-Learning &amp; Mastery Studio · Duolingo + Digital SAT Split-Screen
          </div>
          <h2 className="font-serif-display text-xl font-semibold world-text">
            {ADAPTIVE_PATHWAY_META[activePathwayId].label}
          </h2>
          <p className="text-xs world-text-muted max-w-2xl">
            {ADAPTIVE_PATHWAY_META[activePathwayId].description}
            {linkedUniversityName ? ` · Linked to ${linkedUniversityName} readiness.` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="world-btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Upload Study Material
          </button>
          <button
            type="button"
            onClick={() => setShowAchievements((v) => !v)}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 text-amber-500" />
            Achievements ({xpSummary.achievements.filter((a) => a.earned).length}/
            {xpSummary.achievements.length})
          </button>
          <button
            type="button"
            onClick={() => navigateTo('xp_audit')}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Full XP &amp; Levels Audit
          </button>
          <button
            type="button"
            onClick={() => setShowAuditDrawer((v) => !v)}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
          >
            Studio Ledger ({xpLedger.length})
          </button>
        </div>
      </div>

      {/* Auditable XP / Level / Streak / Mastery Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="world-inset p-3.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] world-text-soft">Verified Level &amp; XP</span>
            <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-300 tabular-nums">
              Lv. {xpSummary.currentLevel}
            </span>
          </div>
          <div className="text-lg font-mono font-bold world-text tabular-nums">
            {xpSummary.totalXp.toLocaleString()} XP
          </div>
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all"
              style={{
                width: `${Math.round((xpSummary.xpIntoLevel / xpSummary.xpRequiredForLevel) * 100)}%`,
              }}
            />
          </div>
          <div className="text-[11px] world-text-muted leading-snug">
            {xpSummary.levelTitle} · {xpSummary.xpToNextLevel} XP to Level {xpSummary.currentLevel + 1}
          </div>
        </div>

        <div className="world-inset p-3.5 space-y-1">
          <div className="text-[11px] world-text-soft">Daily Verified Streak</div>
          <div className="flex items-center gap-1.5 text-lg font-mono font-bold world-text tabular-nums">
            <Flame className="w-4 h-4 text-amber-500" />
            {xpSummary.dailyStreakDays} day(s)
          </div>
          <div className="text-[11px] world-text-muted tabular-nums">
            Best streak: {xpSummary.longestStreakDays} day(s) · Deduplicated XP only
          </div>
        </div>

        <div className="world-inset p-3.5 space-y-1">
          <div className="text-[11px] world-text-soft">Earned Unit Mastery</div>
          <div className="text-lg font-mono font-bold world-text tabular-nums">
            {xpSummary.masteredUnitsCount} Mastered
          </div>
          <div className="text-[11px] world-text-muted tabular-nums">
            {xpSummary.proficientOrBetterCount} Proficient+ · Earned strictly via scored checks
          </div>
        </div>

        <div className="world-inset p-3.5 space-y-1">
          <div className="text-[11px] world-text-soft">Study Vault &amp; AI Courses</div>
          <div className="text-lg font-mono font-bold world-text tabular-nums">
            {xpSummary.documentsUploadedCount} file(s) · {xpSummary.generatedCoursesCount} AI
          </div>
          <div className="text-[11px] world-text-muted">
            {xpSummary.nextLevelRequirement}
          </div>
        </div>
      </div>

      {/* Optional Achievements Panel */}
      {showAchievements && (
        <div className="world-inset p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider world-text">
              Verified Scholar Achievements
            </h3>
            <button
              type="button"
              onClick={() => setShowAchievements(false)}
              className="text-xs world-text-soft hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {xpSummary.achievements.map((ach) => (
              <div
                key={ach.id}
                className={`rounded-xl border p-3 ${
                  ach.earned
                    ? 'border-emerald-500/40 bg-emerald-500/8'
                    : 'border-[var(--world-border)] bg-[var(--world-surface)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold world-text">{ach.title}</span>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      ach.earned ? 'text-emerald-600 dark:text-emerald-300' : 'world-text-soft'
                    }`}
                  >
                    {ach.earned ? 'Earned' : ach.progressLabel}
                  </span>
                </div>
                <p className="text-[11px] world-text-muted mt-1">{ach.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional Transparent XP Audit & Correction Drawer */}
      {showAuditDrawer && (
        <div className="world-inset p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold world-text">Transparent XP History &amp; Audit Correction</h3>
              <p className="text-[11px] world-text-muted">
                Every adaptive XP award carries a deduplication key and formula. You can correct or revoke any entry with an audit reason.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAuditDrawer(false)}
              className="text-xs world-text-soft hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>
          {xpLedger.length === 0 ? (
            <p className="text-[11px] world-text-muted">
              No adaptive XP awards logged yet. Pass a scored practice, quiz, or unit test (&ge;50%) to record verifiable XP.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {xpLedger.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold world-text">{entry.sourceLabel}</span>
                      <span className="text-[11px] world-text-soft ml-2 tabular-nums">
                        {entry.activityDate} · {entry.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-300 tabular-nums">
                        {entry.status === 'revoked' ? '0 XP (revoked)' : `+${entry.xpDelta} XP`}
                      </span>
                      {entry.status !== 'revoked' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuditTargetId(auditTargetId === entry.id ? null : entry.id);
                            setAuditCorrectedXp(String(entry.xpDelta));
                            setAuditReason('');
                          }}
                          className="text-[11px] text-amber-600 dark:text-amber-300 hover:underline cursor-pointer"
                        >
                          Correct / Revoke
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-[11px] world-text-muted">{entry.formulaNote}</div>
                  {entry.correctionReason && (
                    <div className="text-[11px] text-amber-600 dark:text-amber-300">
                      Audit note: {entry.correctionReason}
                    </div>
                  )}

                  {auditTargetId === entry.id && (
                    <div className="pt-2 border-t border-[var(--world-border)] flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={auditReason}
                        onChange={(e) => setAuditReason(e.target.value)}
                        placeholder="Audit reason (required)..."
                        className="world-input flex-1 min-w-[160px] px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        max={250}
                        value={auditCorrectedXp}
                        onChange={(e) => setAuditCorrectedXp(e.target.value)}
                        className="world-input w-20 px-2 py-1.5 text-xs tabular-nums"
                        aria-label="Corrected XP amount"
                      />
                      <button
                        type="button"
                        disabled={auditBusy || !auditReason.trim()}
                        onClick={() => handleAuditAction(entry.id, 'correct')}
                        className="world-btn-soft px-2.5 py-1.5 rounded-lg text-[11px] font-medium disabled:opacity-50 cursor-pointer"
                      >
                        Apply Correction
                      </button>
                      <button
                        type="button"
                        disabled={auditBusy || !auditReason.trim()}
                        onClick={() => handleAuditAction(entry.id, 'revoke')}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-rose-500/15 text-rose-600 dark:text-rose-300 disabled:opacity-50 cursor-pointer"
                      >
                        Revoke XP
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Language & Exam Preparation Navigation */}
      <nav
        aria-label="Adaptive Studio language and exam preparation navigation"
        className="grid grid-cols-1 lg:grid-cols-12 gap-3"
      >
        <div className="lg:col-span-4 rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--world-text-soft)]">
            Core Language Pathway
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
            <button
              type="button"
              onClick={() => navigateTo('det_prep')}
              aria-label="IELTS Academic & Duolingo English Test (DET)"
              title="Open IELTS Academic & Duolingo English Test (DET) Mastery"
              className={`min-h-[40px] w-full px-4 py-2 rounded-xl text-xs font-semibold border transition-colors text-left cursor-pointer ${
                activePathwayId === 'ielts_det'
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                  : 'bg-[var(--world-surface)] border-[var(--world-border)] text-[var(--world-text)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
              }`}
            >
              IELTS Academic &amp; DET
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--world-text-soft)]">
            Country / Exam Preparation
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleSelectPathway('toefl_prep')}
              aria-pressed={activePathwayId === 'toefl_prep'}
              title="Open TOEFL iBT Academic Prep"
              className={`min-h-[40px] w-full px-4 py-2 rounded-xl text-xs font-semibold border transition-colors text-left cursor-pointer ${
                activePathwayId === 'toefl_prep'
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                  : 'bg-[var(--world-surface)] border-[var(--world-border)] text-[var(--world-text)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
              }`}
            >
              TOEFL iBT
            </button>
            <button
              type="button"
              onClick={() => navigateTo('german_prep')}
              title="Open German Language & TestDaF / DSH"
              className={`min-h-[40px] w-full px-4 py-2 rounded-xl text-xs font-semibold border transition-colors text-left cursor-pointer ${
                activePathwayId === 'german_testdaf'
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                  : 'bg-[var(--world-surface)] border-[var(--world-border)] text-[var(--world-text)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
              }`}
            >
              German Language &amp; TestDaF / DSH
            </button>
            <button
              type="button"
              onClick={() => navigateTo('hsk_prep')}
              title="Open Chinese Language & HSK"
              className={`min-h-[40px] w-full px-4 py-2 rounded-xl text-xs font-semibold border transition-colors text-left cursor-pointer ${
                activePathwayId === 'chinese_hsk'
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                  : 'bg-[var(--world-surface)] border-[var(--world-border)] text-[var(--world-text)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
              }`}
            >
              Chinese Language &amp; HSK
            </button>
          </div>
        </div>
      </nav>

      {/* Redesigned Full TOEFL iBT Mastery Dashboard */}
      {activePathwayId === 'toefl_prep' && (
        <div className="space-y-4">
          <LanguageDashboardWorkspace pack={LANG_PACK_TOEFL} />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowLegacyToeflTools((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[11px] font-medium text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)] cursor-pointer transition-colors"
            >
              {showLegacyToeflTools
                ? 'Hide uploaded files & TOEFL skill tree'
                : 'Show uploaded files & TOEFL skill tree'}
            </button>
          </div>
        </div>
      )}

      {/* Course Selector within Active Pathway (Built-in + User Uploaded AI Courses) */}
      {(activePathwayId !== 'toefl_prep' || showLegacyToeflTools) && (
      <>
      {pathwayCourses.some((c) => c.isUploadedGenerated) || mode !== 'skill_tree' ? (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--world-border)]">
          <div className="flex flex-wrap items-center gap-2">
            {pathwayCourses
              .filter((c) => c.isUploadedGenerated)
              .map((course) => {
                const selected = activeCourse?.id === course.id;
                return (
                  <div key={course.id} className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCourseId(course.id);
                        setMode('skill_tree');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted hover:world-text'
                      }`}
                    >
                      AI Uploaded · {course.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGeneratedCourse(course)}
                      className="p-1.5 rounded-lg world-text-soft hover:text-[var(--accent-rose)] cursor-pointer"
                      aria-label={`Delete uploaded course ${course.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
          </div>
          {mode !== 'skill_tree' && (
            <button
              type="button"
              onClick={() => setMode('skill_tree')}
              className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              Back to Skill Tree
            </button>
          )}
        </div>
      ) : null}

      {/* ====================================================================
          VIEW 1 — SKILL TREE (UNITS, 7-STATE MASTERY & SPACED REVIEW)
         ==================================================================== */}
      {mode === 'skill_tree' && activeCourse && (
        <div className="space-y-4">
          <div className="world-inset p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] world-text-soft">
                {activeCourse.countryOrExamTag ?? activeCourse.subjectDomain} · Source:{' '}
                {activeCourse.sourceDocumentNames.join(', ')}
              </div>
              <h3 className="font-serif-display text-base font-semibold world-text mt-0.5">
                {activeCourse.title}
              </h3>
              <p className="text-xs world-text-muted mt-0.5">{activeCourse.overview}</p>
            </div>
            {activeCourse.finalAssessment.length > 0 && activeCourse.units[0] && (
              <button
                type="button"
                onClick={() =>
                  openSplitScreenRunner(
                    activeCourse.units[0],
                    'finalAssessment',
                    'Course Final Assessment',
                    activeCourse.finalAssessment
                  )
                }
                className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
              >
                <Award className="w-4 h-4" />
                Course Final Assessment ({activeCourse.finalAssessment.length} Qs)
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4">
            {activeCourse.units.map((unit) => {
              const mastery = getMasteryForUnit(activeCourse.id, unit.id, activeCourse.pathwayId);
              const weakEntries = Object.entries(mastery.missedConceptCounts).sort((a, b) => b[1] - a[1]);

              return (
                <div
                  key={unit.id}
                  className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono world-text-soft">
                        Unit {unit.unitNumber} · {unit.sourceCoverage}
                      </div>
                      <h4 className="font-serif-display text-base font-semibold world-text">
                        {unit.title}
                      </h4>
                      <p className="text-xs world-text-muted">{unit.summary}</p>
                    </div>

                    <div className="min-w-[200px] space-y-1.5 text-right">
                      <div className="flex items-center justify-between md:justify-end gap-2 text-xs">
                        <span className={`font-semibold ${masteryTextColor(mastery.state)}`}>
                          {mastery.state}
                        </span>
                        <span className="font-mono font-bold world-text tabular-nums">
                          {mastery.masteryPct}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            mastery.state === 'Mastered'
                              ? 'bg-emerald-500'
                              : mastery.state === 'Needs Revision'
                              ? 'bg-amber-500'
                              : 'bg-indigo-500'
                          }`}
                          style={{ width: `${Math.max(3, mastery.masteryPct)}%` }}
                        />
                      </div>
                      <div className="text-[11px] world-text-soft tabular-nums">
                        {mastery.nextReviewDate
                          ? `Spaced review: ${mastery.nextReviewDate}`
                          : 'Take a scored check to unlock mastery level'}
                      </div>
                    </div>
                  </div>

                  {/* Score Breakdown Metadata */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] world-text-muted tabular-nums">
                    <span>
                      Lessons viewed: {mastery.lessonsViewedIds.length}/{unit.microLessons.length}
                    </span>
                    <span>·</span>
                    <span>
                      Practice: {mastery.practiceBestPct !== null ? `${mastery.practiceBestPct}%` : '—'}
                    </span>
                    <span>·</span>
                    <span>Quiz 1: {mastery.quiz1BestPct !== null ? `${mastery.quiz1BestPct}%` : '—'}</span>
                    <span>·</span>
                    <span>Quiz 2: {mastery.quiz2BestPct !== null ? `${mastery.quiz2BestPct}%` : '—'}</span>
                    <span>·</span>
                    <span>
                      Unit Test: {mastery.unitTestBestPct !== null ? `${mastery.unitTestBestPct}%` : '—'}
                    </span>
                  </div>

                  {weakEntries.length > 0 && (
                    <div className="text-[11px] text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Concepts needing revision:{' '}
                        {weakEntries
                          .slice(0, 3)
                          .map(([c, n]) => `${c} (${n}x missed)`)
                          .join(' · ')}
                      </span>
                    </div>
                  )}

                  {/* Interactive Skill Nodes */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => openLessonArticle(unit, 0)}
                      className="world-inset p-3 text-left hover:border-indigo-500 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-indigo-500 mb-1" />
                      <div className="font-semibold world-text">Lesson Articles</div>
                      <div className="text-[11px] world-text-soft tabular-nums">
                        {unit.microLessons.length} concept(s)
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => openFlashcards(unit)}
                      className="world-inset p-3 text-left hover:border-indigo-500 transition-colors cursor-pointer"
                    >
                      <Layers className="w-4 h-4 text-sky-500 mb-1" />
                      <div className="font-semibold world-text">Flashcards</div>
                      <div className="text-[11px] world-text-soft tabular-nums">
                        {unit.flashcards.length} card(s)
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openSplitScreenRunner(
                          unit,
                          'practice',
                          `Unit ${unit.unitNumber} Split-Screen Practice`,
                          unit.practiceExercises
                        )
                      }
                      className="world-inset p-3 text-left hover:border-indigo-500 transition-colors cursor-pointer"
                    >
                      <FileQuestion className="w-4 h-4 text-violet-500 mb-1" />
                      <div className="font-semibold world-text">Practice</div>
                      <div className="text-[11px] world-text-soft tabular-nums">
                        {unit.practiceExercises.length} drill(s)
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openSplitScreenRunner(
                          unit,
                          'quiz1',
                          `Unit ${unit.unitNumber} · Quiz 1`,
                          unit.quiz1
                        )
                      }
                      className="world-inset p-3 text-left hover:border-indigo-500 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-teal-500 mb-1" />
                      <div className="font-semibold world-text">Quiz 1</div>
                      <div className="text-[11px] world-text-soft tabular-nums">
                        {unit.quiz1.length} question(s)
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openSplitScreenRunner(
                          unit,
                          'quiz2',
                          `Unit ${unit.unitNumber} · Quiz 2`,
                          unit.quiz2
                        )
                      }
                      className="world-inset p-3 text-left hover:border-indigo-500 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-indigo-500 mb-1" />
                      <div className="font-semibold world-text">Quiz 2</div>
                      <div className="text-[11px] world-text-soft tabular-nums">
                        {unit.quiz2.length} question(s)
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openSplitScreenRunner(
                          unit,
                          'unitTest',
                          `Unit ${unit.unitNumber} · Unit Test`,
                          unit.unitTest
                        )
                      }
                      className="world-inset p-3 text-left hover:border-emerald-500 transition-colors cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-emerald-500 mb-1" />
                      <div className="font-semibold world-text">Unit Test</div>
                      <div className="text-[11px] world-text-soft tabular-nums">
                        {unit.unitTest.length} question(s)
                      </div>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODE A — LESSON ARTICLES (EXPLANATION, DIAGRAM, EXAMPLES, SOURCE VS AI)
         ==================================================================== */}
      {mode === 'lesson_article' && activeCourse && activeUnit && activeLesson && (
        <div className="space-y-5">
          {/* Lesson Tabs inside Unit */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {activeUnit.microLessons.map((ml, idx) => (
                <button
                  key={ml.id}
                  type="button"
                  onClick={() => openLessonArticle(activeUnit, idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    idx === activeLessonIndex
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text'
                  }`}
                >
                  {idx + 1}. {ml.title}
                </button>
              ))}
            </div>
            <div className="text-[11px] world-text-soft flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {activeLesson.estimatedMinutes} min · Passive reading does not grant mastery XP
            </div>
          </div>

          <article className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-6 space-y-5">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                Mode A · Lesson Article · {activeLesson.conceptTag}
              </div>
              <h3 className="font-serif-display text-xl font-semibold world-text mt-1">
                {activeLesson.title}
              </h3>
              <p className="text-sm world-text-muted mt-2 leading-relaxed">
                {activeLesson.simpleExplanation}
              </p>
            </div>

            {/* Visual Concept Diagram */}
            <ConceptDiagramRenderer diagram={activeLesson.diagram} />

            {/* Key Definitions */}
            {activeLesson.definitions.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider world-text">
                  Key Definitions
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  {activeLesson.definitions.map((def, idx) => (
                    <div key={idx} className="world-inset p-3">
                      <div className="font-semibold world-text">{def.term}</div>
                      <p className="world-text-muted mt-1 leading-relaxed">{def.meaning}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step-by-Step Worked Example */}
            <div className="world-inset p-4 space-y-2 text-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                Step-by-Step Worked Example
              </div>
              <p className="font-semibold world-text">{activeLesson.workedExample.problem}</p>
              <ol className="space-y-1.5 pl-4 list-decimal world-text-muted leading-relaxed">
                {activeLesson.workedExample.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div className="pt-1 font-semibold text-emerald-700 dark:text-emerald-300">
                Final Answer: {activeLesson.workedExample.answer}
              </div>
            </div>

            {/* Real-Life Analogy + Exam Clues */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="world-inset p-4 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                  Real-Life Analogy
                </div>
                <p className="world-text-muted leading-relaxed">{activeLesson.realLifeAnalogy}</p>
              </div>
              <div className="world-inset p-4 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  Exam Clues &amp; High-Yield Rules
                </div>
                <ul className="space-y-1 pl-4 list-disc world-text-muted">
                  {activeLesson.examCluesAndRules.map((clue, idx) => (
                    <li key={idx}>{clue}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Explicit Source Material vs. AI Explanation Boundary */}
            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2.5 text-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider world-text">
                Source Material vs. AI Explanation Transparency
              </div>
              {activeLesson.sourceReferences.map((sr, idx) => (
                <div key={idx} className="world-text-muted">
                  <span className="font-semibold world-text">
                    [{sr.documentName} · {sr.pageOrSection}]:
                  </span>{' '}
                  “{sr.quote}”
                </div>
              ))}
              <p className="text-[11px] world-text-soft pt-1 border-t border-[var(--world-border)]">
                AI Teaching Boundary: {activeLesson.aiExplanationBoundaryNote}
              </p>
            </div>

            {/* Inline RAG Ask Your Uploaded Source Box */}
            {vaultDocs.length > 0 && (
              <div className="world-inset p-4 space-y-3 text-xs">
                <div className="font-semibold world-text">
                  Ask a Question Grounded in Your Uploaded Study Material (RAG)
                </div>
                <form onSubmit={handleAskSourceRag} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={ragQuestion}
                    onChange={(e) => setRagQuestion(e.target.value)}
                    placeholder="Ask about a definition, formula, or detail from your uploaded files..."
                    className="world-input flex-1 px-3 py-2"
                  />
                  <button
                    type="submit"
                    disabled={ragLoading}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-medium disabled:opacity-50 cursor-pointer"
                  >
                    {ragLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Ask Source
                  </button>
                </form>
                {ragError && <p className="text-rose-600 dark:text-rose-300">{ragError}</p>}
                {ragAnswer && (
                  <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3.5 space-y-2">
                    {ragAnswer.notFoundInDocument && (
                      <p className="text-amber-600 dark:text-amber-300 font-medium">
                        Note: This specific detail was not explicitly found in the uploaded passages.
                      </p>
                    )}
                    <div>
                      <span className="font-semibold world-text">From Your Source: </span>
                      <span className="world-text-muted">{ragAnswer.directAnswer}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                        AI Clarification:{' '}
                      </span>
                      <span className="world-text-muted">{ragAnswer.aiClarification}</span>
                    </div>
                    {ragAnswer.citedPassages.length > 0 && (
                      <div className="pt-1.5 border-t border-[var(--world-border)] space-y-1 text-[11px] world-text-soft">
                        {ragAnswer.citedPassages.map((cp, idx) => (
                          <div key={idx}>
                            Source: {cp.documentName} ({cp.pageOrSection}) — “{cp.quote}”
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMode('skill_tree')}
                className="world-btn-soft px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
              >
                Back to Skill Tree
              </button>
              <button
                type="button"
                onClick={() =>
                  openSplitScreenRunner(
                    activeUnit,
                    'practice',
                    `Unit ${activeUnit.unitNumber} Split-Screen Practice`,
                    activeUnit.practiceExercises
                  )
                }
                className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Continue to Split-Screen Practice
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        </div>
      )}

      {/* ====================================================================
          FLASHCARDS ACTIVE RECALL MODE
         ==================================================================== */}
      {mode === 'flashcards' && activeUnit && currentFlashcard && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs world-text-muted tabular-nums">
            <span>
              Unit {activeUnit.unitNumber} Flashcards · Card {flashcardIndex + 1} of{' '}
              {activeFlashcards.length}
            </span>
            <span>
              Marked Confident: {Object.values(knownFlashcards).filter(Boolean).length}/
              {activeFlashcards.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setFlashcardFlipped((f) => !f)}
            className="w-full min-h-[210px] rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-8 text-center flex flex-col items-center justify-center gap-3 hover:border-indigo-500 transition-colors cursor-pointer"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              {flashcardFlipped ? 'Answer · Concept Explanation' : 'Prompt · Tap to Flip'} ·{' '}
              {currentFlashcard.conceptTag}
            </span>
            <p className="font-serif-display text-lg font-semibold world-text max-w-2xl leading-relaxed">
              {flashcardFlipped ? currentFlashcard.back : currentFlashcard.front}
            </p>
            {currentFlashcard.sourceCitation && (
              <span className="text-[11px] world-text-soft">
                Source: {currentFlashcard.sourceCitation}
              </span>
            )}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              disabled={flashcardIndex === 0}
              onClick={() => {
                setFlashcardIndex((i) => Math.max(0, i - 1));
                setFlashcardFlipped(false);
              }}
              className="world-btn-soft px-3.5 py-2 rounded-xl disabled:opacity-40 cursor-pointer"
            >
              Previous Card
            </button>
            <button
              type="button"
              onClick={() =>
                setKnownFlashcards((prev) => ({
                  ...prev,
                  [currentFlashcard.id]: !prev[currentFlashcard.id],
                }))
              }
              className={`px-3.5 py-2 rounded-xl font-medium border cursor-pointer ${
                knownFlashcards[currentFlashcard.id]
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                  : 'border-[var(--world-border)] world-text'
              }`}
            >
              {knownFlashcards[currentFlashcard.id] ? 'Marked Confident ✓' : 'Mark Confident'}
            </button>
            <button
              type="button"
              disabled={flashcardIndex >= activeFlashcards.length - 1}
              onClick={() => {
                setFlashcardIndex((i) => Math.min(activeFlashcards.length - 1, i + 1));
                setFlashcardFlipped(false);
              }}
              className="world-btn-primary px-3.5 py-2 rounded-xl disabled:opacity-40 cursor-pointer"
            >
              Next Card
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODE B & C — TWO-PANE SPLIT-SCREEN PRACTICE & ADAPTIVE REMEDIATION
         ==================================================================== */}
      {mode === 'split_screen_runner' && activeUnit && (
        <div className="space-y-4">
          {sessionSummary ? (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/8 p-6 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Scored Assessment Complete · Synced to Cosmos Ledger
                  </div>
                  <h3 className="font-serif-display text-xl font-semibold world-text mt-0.5">
                    {runnerTitle}: {sessionSummary.correct}/{sessionSummary.total} (
                    {sessionSummary.scorePct}%)
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold world-text">
                    Mastery State:{' '}
                    <span className={masteryTextColor(sessionSummary.nextState)}>
                      {sessionSummary.nextState}
                    </span>
                  </div>
                  <div className="font-mono text-indigo-600 dark:text-indigo-300 tabular-nums mt-0.5">
                    {sessionSummary.xpAwarded > 0
                      ? `+${sessionSummary.xpAwarded} Verified XP`
                      : sessionSummary.duplicatePrevented
                      ? '0 XP (Band already credited — anti-farming protection)'
                      : '0 XP (Score <50% — review & retry)'}
                  </div>
                </div>
              </div>
              <p className="world-text-muted">{sessionSummary.formulaNote}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMode('skill_tree')}
                  className="world-btn-primary px-4 py-2 rounded-xl font-semibold cursor-pointer"
                >
                  Return to Skill Tree
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openSplitScreenRunner(activeUnit, runnerKind, runnerTitle, runnerQuestions)
                  }
                  className="world-btn-soft inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry Assessment
                </button>
              </div>
            </div>
          ) : (
            currentQuestion && (
              <>
                {/* Runner Progress Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-semibold world-text">
                    {runnerTitle} · Question {qIndex + 1} of {runnerQuestions.length}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] world-text-soft">
                    <span>Concept: {currentQuestion.conceptTag}</span>
                    <span>·</span>
                    <span className="capitalize">
                      Format: {currentQuestion.format.replace(/_/g, ' ')}
                    </span>
                    <span>·</span>
                    <span className="capitalize">
                      Difficulty: {currentQuestion.difficulty.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 transition-all"
                    style={{
                      width: `${Math.round(((qIndex + 1) / runnerQuestions.length) * 100)}%`,
                    }}
                  />
                </div>

                {/* TWO-PANE SPLIT-SCREEN WORKSPACE (Khan Academy Digital SAT Layout) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* LEFT PANE: Reading Passage / Math Problem / Table / Diagram / Source Excerpt */}
                  <div className="lg:col-span-6 rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--world-border)] pb-2">
                      <span className="text-xs font-semibold world-text">
                        {currentQuestion.leftPaneContext.title}
                      </span>
                      {currentQuestion.leftPaneContext.sourceCitation && (
                        <span className="text-[11px] world-text-soft">
                          {currentQuestion.leftPaneContext.sourceCitation}
                        </span>
                      )}
                    </div>

                    <div className="text-sm world-text leading-relaxed whitespace-pre-line">
                      {currentQuestion.leftPaneContext.body}
                    </div>

                    {currentQuestion.leftPaneContext.table && (
                      <div className="overflow-x-auto rounded-xl border border-[var(--world-border)]">
                        <div className="px-3 py-1.5 text-[11px] font-semibold bg-[var(--world-surface-soft)] world-text">
                          {currentQuestion.leftPaneContext.table.title}
                        </div>
                        <table className="w-full text-xs text-left">
                          <thead>
                            <tr className="border-b border-[var(--world-border)] bg-[var(--world-surface-soft)]">
                              {currentQuestion.leftPaneContext.table.headers.map((h, i) => (
                                <th key={i} className="px-3 py-2 font-semibold world-text">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {currentQuestion.leftPaneContext.table.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className="border-b last:border-b-0 border-[var(--world-border)]"
                              >
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="px-3 py-2 world-text-muted font-mono tabular-nums"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {currentQuestion.leftPaneContext.diagram && (
                      <ConceptDiagramRenderer
                        diagram={currentQuestion.leftPaneContext.diagram}
                        compact
                      />
                    )}

                    {currentQuestion.leftPaneContext.workedExamplePreview && (
                      <div className="world-inset p-3 text-xs world-text-muted">
                        <span className="font-semibold world-text">Worked Example Cue: </span>
                        {currentQuestion.leftPaneContext.workedExamplePreview}
                      </div>
                    )}
                  </div>

                  {/* RIGHT PANE: Interactive Question, Choice Eliminator, Progressive Hints & Remediation */}
                  <div className="lg:col-span-6 rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5 space-y-4">
                    <div className="text-sm font-semibold world-text leading-relaxed">
                      {currentQuestion.prompt}
                    </div>

                    {/* FORMAT 1 & 2: Multiple Choice / True-False */}
                    {(currentQuestion.format === 'multiple_choice' ||
                      currentQuestion.format === 'true_false') && (
                      <div className="space-y-2">
                        {(
                          currentQuestion.options ??
                          (currentQuestion.format === 'true_false' ? ['True', 'False'] : [])
                        ).map((opt, idx) => {
                          const isEliminated = eliminatedIndices.includes(idx);
                          const isSelected = selectedOption === idx;
                          const isCorrectOption = checkedResult && idx === currentQuestion.correctIndex;
                          const isWrongSelected =
                            checkedResult && isSelected && idx !== currentQuestion.correctIndex;

                          return (
                            <div key={idx} className="flex items-stretch gap-2">
                              <button
                                type="button"
                                disabled={Boolean(checkedResult) || isEliminated}
                                onClick={() => setSelectedOption(idx)}
                                className={`flex-1 text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                                  isCorrectOption
                                    ? 'border-emerald-500 bg-emerald-500/15 world-text font-semibold'
                                    : isWrongSelected
                                    ? 'border-rose-500 bg-rose-500/15 world-text'
                                    : isEliminated
                                    ? 'border-[var(--world-border)] opacity-45 line-through cursor-not-allowed'
                                    : isSelected
                                    ? 'border-indigo-500 bg-indigo-500/12 world-text font-medium'
                                    : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text hover:border-indigo-400'
                                }`}
                              >
                                <span className="font-mono font-bold mr-2">
                                  {String.fromCharCode(65 + idx)}.
                                </span>
                                {opt}
                              </button>
                              {currentQuestion.format === 'multiple_choice' && !checkedResult && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEliminatedIndices((prev) =>
                                      prev.includes(idx)
                                        ? prev.filter((i) => i !== idx)
                                        : [...prev, idx]
                                    )
                                  }
                                  title={isEliminated ? 'Restore choice' : 'Strike out choice'}
                                  className="px-2.5 rounded-xl border border-[var(--world-border)] world-text-soft hover:world-text text-[11px] cursor-pointer"
                                >
                                  {isEliminated ? 'Undo' : 'Cross'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* FORMAT 3: Fill in the Blank */}
                    {currentQuestion.format === 'fill_in_blank' && (
                      <div className="space-y-1.5">
                        <label className="text-[11px] world-text-soft">
                          Type your exact answer below:
                        </label>
                        <input
                          type="text"
                          disabled={Boolean(checkedResult)}
                          value={textAnswer}
                          onChange={(e) => setTextAnswer(e.target.value)}
                          placeholder="Enter exact value or term..."
                          className="world-input w-full px-3.5 py-2.5 text-sm font-mono"
                        />
                      </div>
                    )}

                    {/* FORMAT 4: Matching Pairs */}
                    {currentQuestion.format === 'matching' && currentQuestion.matchingPairs && (
                      <div className="space-y-2.5 text-xs">
                        {currentQuestion.matchingPairs.map((pair, idx) => {
                          const rightOptions = currentQuestion.matchingPairs!.map((p) => p.right);
                          return (
                            <div
                              key={idx}
                              className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center world-inset p-2.5"
                            >
                              <div className="font-semibold world-text">{pair.left}</div>
                              <select
                                disabled={Boolean(checkedResult)}
                                value={matchingSelections[pair.left] ?? ''}
                                onChange={(e) =>
                                  setMatchingSelections((prev) => ({
                                    ...prev,
                                    [pair.left]: e.target.value,
                                  }))
                                }
                                className="world-input px-2.5 py-2"
                              >
                                <option value="">Select matching concept...</option>
                                {rightOptions.map((ro, rIdx) => (
                                  <option key={rIdx} value={ro}>
                                    {ro}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* FORMAT 5: Short Answer */}
                    {currentQuestion.format === 'short_answer' && (
                      <div className="space-y-1.5">
                        <label className="text-[11px] world-text-soft">
                          Write a concise 1–2 sentence evidence-backed response:
                        </label>
                        <textarea
                          rows={3}
                          disabled={Boolean(checkedResult)}
                          value={textAnswer}
                          onChange={(e) => setTextAnswer(e.target.value)}
                          placeholder="Explain your reasoning clearly..."
                          className="world-input w-full p-3 text-xs"
                        />
                      </div>
                    )}

                    {/* Step-by-Step Hint & Wrong-Choice Elimination Toolbar (Mode C) */}
                    {!checkedResult && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={hintsRevealedCount >= currentQuestion.hints.length}
                          onClick={() =>
                            setHintsRevealedCount((c) =>
                              Math.min(currentQuestion.hints.length, c + 1)
                            )
                          }
                          className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-45 cursor-pointer"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                          Get a Hint ({hintsRevealedCount}/{currentQuestion.hints.length})
                        </button>

                        {currentQuestion.format === 'multiple_choice' && (
                          <button
                            type="button"
                            onClick={handleEliminateOneWrongChoice}
                            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                          >
                            <Scissors className="w-3.5 h-3.5 text-indigo-500" />
                            Eliminate 1 Wrong Choice
                          </button>
                        )}
                      </div>
                    )}

                    {/* Revealed Progressive Hints */}
                    {hintsRevealedCount > 0 && (
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-3 space-y-1.5 text-xs">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                          Progressive Step Hints (No Answer Spoiler)
                        </div>
                        {currentQuestion.hints.slice(0, hintsRevealedCount).map((h, i) => (
                          <p key={i} className="world-text-muted leading-relaxed">
                            <span className="font-semibold world-text">Hint {i + 1}: </span>
                            {h}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Instant Feedback, Worked Solution & Non-Repeating AI Remediation */}
                    {checkedResult && (
                      <div
                        className={`rounded-xl border p-4 space-y-2.5 text-xs ${
                          checkedResult.isCorrect
                            ? 'border-emerald-500/40 bg-emerald-500/10'
                            : 'border-rose-500/40 bg-rose-500/10'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold world-text">
                          {checkedResult.isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-500" />
                          )}
                          <span>
                            {checkedResult.isCorrect
                              ? 'Correct!'
                              : `Not quite — Correct answer: ${checkedResult.displayCorrectAnswer}`}
                          </span>
                        </div>
                        <p className="world-text-muted leading-relaxed">
                          {checkedResult.isCorrect
                            ? currentQuestion.explanationCorrect
                            : currentQuestion.explanationIncorrect}
                        </p>
                        <div className="pt-2 border-t border-[var(--world-border)] space-y-1">
                          <div>
                            <span className="font-semibold world-text">Worked Solution: </span>
                            <span className="world-text-muted">{currentQuestion.workedSolution}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-amber-700 dark:text-amber-300">
                              Common Misconception:{' '}
                            </span>
                            <span className="world-text-muted">
                              {currentQuestion.commonMisconception}
                            </span>
                          </div>
                        </div>

                        {!checkedResult.isCorrect && (
                          <div className="pt-2">
                            <button
                              type="button"
                              disabled={remediationLoading}
                              onClick={handleRequestRemediation}
                              className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold disabled:opacity-50 cursor-pointer"
                            >
                              {remediationLoading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5" />
                              )}
                              {remediationHistory.length === 0
                                ? 'Explain Differently (AI Misconception Remediation)'
                                : `Still Stuck? Try Method #${remediationHistory.length + 1} (Never Repeats)`}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {remediationError && (
                      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-200">
                        {remediationError}
                      </div>
                    )}

                    {/* Non-Repeating AI Remediation Card(s) */}
                    {remediationHistory.length > 0 && (
                      <div className="space-y-3">
                        {remediationHistory.map((rem, rIdx) => (
                          <div
                            key={`${rem.method}_${rIdx}`}
                            className="rounded-xl border border-indigo-500/40 bg-indigo-500/8 p-4 space-y-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-indigo-700 dark:text-indigo-200">
                                New Teaching Method: {rem.methodLabel}
                              </span>
                              <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
                            </div>
                            <div>
                              <span className="font-semibold world-text">Diagnosed Misconception: </span>
                              <span className="world-text-muted">{rem.diagnosedMisconception}</span>
                            </div>
                            <p className="world-text leading-relaxed whitespace-pre-line">
                              {rem.explanation}
                            </p>
                            {rem.diagram && <ConceptDiagramRenderer diagram={rem.diagram} compact />}

                            {rIdx === 0 && rem.checkQuestion && (
                              <div className="pt-2 border-t border-indigo-500/20 space-y-2">
                                <div className="font-semibold world-text">
                                  Quick Verification Check: {rem.checkQuestion.prompt}
                                </div>
                                <div className="grid grid-cols-1 gap-1.5">
                                  {rem.checkQuestion.options.map((co, cIdx) => (
                                    <button
                                      key={cIdx}
                                      type="button"
                                      onClick={() => setCheckPick(cIdx)}
                                      className={`text-left px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                                        checkPick === cIdx
                                          ? cIdx === rem.checkQuestion.correctIndex
                                            ? 'border-emerald-500 bg-emerald-500/15 world-text font-semibold'
                                            : 'border-rose-500 bg-rose-500/15 world-text'
                                          : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text'
                                      }`}
                                    >
                                      {co}
                                    </button>
                                  ))}
                                </div>
                                {checkPick !== null && (
                                  <p className="text-[11px] world-text-muted">
                                    {rem.checkQuestion.feedback}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Primary Check / Next Action Button */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--world-border)]">
                      <button
                        type="button"
                        onClick={() => setMode('skill_tree')}
                        className="world-btn-soft px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
                      >
                        Exit to Skill Tree
                      </button>

                      {!checkedResult ? (
                        <button
                          type="button"
                          onClick={handleCheckCurrentAnswer}
                          className="world-btn-primary px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Check Answer
                        </button>
                      ) : qIndex < runnerQuestions.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setQIndex((i) => i + 1);
                            resetQuestionUi();
                          }}
                          className="world-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Next Question
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleFinishSession}
                          className="world-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Finish &amp; Record Mastery
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )
          )}
        </div>
      )}
      </>
      )}

      {/* Universal Study Material Upload Modal */}
      {showUploadModal && (
        <UniversalStudyUploadManager
          asModal
          defaultPathwayId={activePathwayId}
          onClose={() => setShowUploadModal(false)}
          onDocumentsChanged={(docs) => setVaultDocs(docs)}
          onCourseGenerated={(course) => {
            setUploadedCourses((prev) => [course, ...prev.filter((c) => c.id !== course.id)]);
            setActivePathwayId(course.pathwayId);
            setSelectedCourseId(course.id);
            setMode('skill_tree');
            setShowUploadModal(false);
            notify({
              kind: 'success',
              title: 'Adaptive Course Ready',
              detail: `"${course.title}" is now open in your Skill Tree.`,
            });
          }}
        />
      )}
    </section>
  );
};
