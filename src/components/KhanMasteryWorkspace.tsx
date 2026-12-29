import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Clock,
  Code2,
  FlaskConical,
  HelpCircle,
  Languages,
  Lightbulb,
  Loader2,
  Lock,
  Menu,
  MessageCircle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ScrollText,
  Sigma,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { KHAN_CORE_TRACK_IDS, KHAN_SEED_COURSES } from '../data/khanSeedCourses';
import { KhanMathText } from './KhanMathText';
import { KhanVisualRenderer } from './KhanVisualRenderer';
import { KhanIeltsInteractiveLab } from './KhanIeltsInteractiveLab';
import { KhanCourseCreatorModal } from './KhanCourseCreatorModal';
import { safeFetchJson } from '../utils/safeApiClient';
import { useFoundation } from '../context/FoundationContext';
import type { AssessmentDomain } from '../types/foundation';
import type {
  KhanAssessmentQuestion,
  KhanCourse,
  KhanCourseProgressMap,
  KhanGuidedQuestion,
  KhanLesson,
  KhanLessonProgress,
  KhanMasteryStatus,
  KhanStageId,
  KhanSubjectType,
  KhanUnit,
  KhanUnitExamProgress,
} from '../types/khanMastery';

const STORAGE_CUSTOM_COURSES_KEY = 'khan_custom_courses_v1';
const STORAGE_PROGRESS_KEY = 'khan_mastery_progress_v1';

const SUBJECT_LABELS: Record<KhanSubjectType, string> = {
  math: 'Mathematics',
  sat: 'SAT Prep',
  act: 'ACT Prep',
  ielts: 'IELTS Academic',
  physics: 'Physics',
  cs: 'Computer Science',
  languages: 'Languages',
  science: 'Science',
  humanities: 'History & Humanities',
};

const SUBJECT_TO_ASSESSMENT_DOMAIN: Record<KhanSubjectType, AssessmentDomain> = {
  math: 'Mathematics',
  sat: 'SAT',
  act: 'ACT',
  ielts: 'IELTS',
  physics: 'Science',
  cs: 'Computer Science',
  languages: 'English',
  science: 'Science',
  humanities: 'Writing',
};

const STAGE_TABS: Array<{ id: KhanStageId; shortLabel: string; label: string }> = [
  { id: 'intro', shortLabel: '1. Learn', label: '1. Learn from Zero' },
  { id: 'visuals', shortLabel: '2. Visuals', label: '2. Visuals & Intuition' },
  { id: 'examples', shortLabel: '3. Examples', label: '3. Worked Examples' },
  { id: 'practice', shortLabel: '4. Practice & Quiz', label: '4. Practice & Quiz' },
];

const STATUS_META: Record<KhanMasteryStatus, { label: string; colorVar?: string }> = {
  not_started: { label: 'Not started' },
  in_progress: { label: 'In progress' },
  practicing: { label: 'Practicing', colorVar: 'var(--accent-primary)' },
  proficient: { label: 'Proficient', colorVar: 'var(--accent-sage)' },
  mastered: { label: 'Mastered', colorVar: 'var(--accent-sage)' },
};

interface KhanMasteryWorkspaceProps {
  requestedCourseId?: string;
  onActiveCourseChange?: (courseId: string) => void;
}

function createEmptyLessonProgress(): KhanLessonProgress {
  return {
    introRead: false,
    visualsExplored: false,
    revealedExampleIds: [],
    practiceSolvedIds: [],
    practiceAttemptsCount: {},
    hintsUsedByQId: {},
    repeatedMistakes: {},
    timeSpentSeconds: 0,
    masteryAttempts: [],
    proficient: false,
    bestMasteryScore: 0,
  };
}

function createEmptyUnitExamProgress(): KhanUnitExamProgress {
  return {
    attempts: [],
    passed: false,
    bestScore: 0,
    weakLessonIds: [],
  };
}

function loadCustomCourses(): KhanCourse[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_COURSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as KhanCourse[]) : [];
  } catch {
    return [];
  }
}

function loadProgressMap(): KhanCourseProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as KhanCourseProgressMap) : {};
  } catch {
    return {};
  }
}

function normalizeAnswerText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[’']/g, "'")
    .replace(/[.,;!?]+$/g, '');
}

function evaluateQuestionResponse(
  question: KhanGuidedQuestion | KhanAssessmentQuestion,
  choiceIdx: number | undefined,
  textVal: string | undefined
): boolean {
  if (question.format === 'multiple_choice' || question.format === 'true_false') {
    return typeof choiceIdx === 'number' && choiceIdx === question.correctIndex;
  }
  const submitted = normalizeAnswerText(textVal ?? '');
  if (!submitted) return false;
  const accepted = question.acceptedAnswers ?? [];
  if (accepted.length === 0) return false;
  return accepted.some((ans) => {
    const norm = normalizeAnswerText(ans);
    if (!norm) return false;
    return submitted === norm || (question.format === 'problem_solving' && submitted.includes(norm));
  });
}

function getFormatLabel(format: KhanGuidedQuestion['format']): string {
  switch (format) {
    case 'true_false':
      return 'True / False';
    case 'fill_in_blank':
      return 'Written Answer';
    case 'problem_solving':
      return 'Problem Solving';
    default:
      return 'Multiple Choice';
  }
}

function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m === 0) return `${rem}s`;
  return `${m}m ${String(rem).padStart(2, '0')}s`;
}

function computeLessonStatus(
  lp: KhanLessonProgress,
  unitExamPassed: boolean
): KhanMasteryStatus {
  if (lp.proficient && unitExamPassed) return 'mastered';
  if (lp.proficient) return 'proficient';
  if (
    lp.masteryAttempts.length > 0 ||
    lp.practiceSolvedIds.length > 0 ||
    Object.keys(lp.practiceAttemptsCount).length > 0
  ) {
    return 'practicing';
  }
  if (lp.introRead || lp.visualsExplored || lp.revealedExampleIds.length > 0) {
    return 'in_progress';
  }
  return 'not_started';
}

function renderSubjectAdaptationIcon(kind: string) {
  switch (kind) {
    case 'experiment':
      return <FlaskConical className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />;
    case 'code_block':
      return <Code2 className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />;
    case 'language_drill':
      return <Languages className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />;
    case 'primary_source':
      return <ScrollText className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />;
    default:
      return <Sigma className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />;
  }
}

export const KhanMasteryWorkspace: React.FC<KhanMasteryWorkspaceProps> = ({
  requestedCourseId,
  onActiveCourseChange,
}) => {
  const { setActiveMentorContext, setAvatarBubbleOpen } = useFoundation();

  const [customCourses, setCustomCourses] = useState<KhanCourse[]>(() => loadCustomCourses());
  const [progressMap, setProgressMap] = useState<KhanCourseProgressMap>(() => loadProgressMap());
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [expandedUnitIds, setExpandedUnitIds] = useState<Record<string, boolean>>({});
  const [activeBranchFilter, setActiveBranchFilter] = useState<string>('all');
  const [prereqsExpanded, setPrereqsExpanded] = useState(false);
  const [definitionsOpen, setDefinitionsOpen] = useState(true);

  const allCourses = useMemo(
    () => [...KHAN_SEED_COURSES, ...customCourses],
    [customCourses]
  );

  const coreTrackCourses = useMemo(
    () =>
      KHAN_CORE_TRACK_IDS.map((id) => allCourses.find((c) => c.id === id)).filter(
        Boolean
      ) as KhanCourse[],
    [allCourses]
  );

  const extraCourses = useMemo(
    () => allCourses.filter((c) => !KHAN_CORE_TRACK_IDS.includes(c.id as typeof KHAN_CORE_TRACK_IDS[number])),
    [allCourses]
  );

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    () => requestedCourseId || KHAN_CORE_TRACK_IDS[0]
  );

  useEffect(() => {
    if (requestedCourseId && allCourses.some((c) => c.id === requestedCourseId)) {
      setSelectedCourseId(requestedCourseId);
      setActiveBranchFilter('all');
      setViewMode('lesson');
      setActiveStage('intro');
    }
  }, [requestedCourseId, allCourses]);

  const activeCourse = useMemo(
    () => allCourses.find((c) => c.id === selectedCourseId) ?? allCourses[0],
    [allCourses, selectedCourseId]
  );

  const [viewMode, setViewMode] = useState<'lesson' | 'exam'>('lesson');
  const [selectedUnitId, setSelectedUnitId] = useState<string>(() => activeCourse?.units[0]?.id ?? '');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(() => activeCourse?.units[0]?.lessons[0]?.id ?? '');
  const [activeStage, setActiveStage] = useState<KhanStageId>('intro');

  // Stage 3 worked example reveal tracking
  const [revealedStepCounts, setRevealedStepCounts] = useState<Record<string, number>>({});

  // Stage 4 guided practice local attempt state
  const [practiceChoices, setPracticeChoices] = useState<Record<string, number>>({});
  const [practiceTexts, setPracticeTexts] = useState<Record<string, string>>({});
  const [practiceChecked, setPracticeChecked] = useState<Record<string, { isCorrect: boolean }>>({});
  const [remediationLoading, setRemediationLoading] = useState(false);
  const [remediationError, setRemediationError] = useState<string | null>(null);
  const remediationInFlightRef = useRef(false);

  // Stage 4 separate 4-question hintless mastery quiz state
  const [masteryChoices, setMasteryChoices] = useState<Record<string, number>>({});
  const [masteryTexts, setMasteryTexts] = useState<Record<string, string>>({});
  const [masteryResult, setMasteryResult] = useState<{
    score: number;
    total: number;
    passed: boolean;
    missedIds: string[];
    weakConcepts: string[];
  } | null>(null);

  // Unit Exam state (NO hints)
  const [examChoices, setExamChoices] = useState<Record<string, number>>({});
  const [examTexts, setExamTexts] = useState<Record<string, string>>({});
  const [examResult, setExamResult] = useState<{
    score: number;
    total: number;
    passed: boolean;
    missedIds: string[];
    weakByLesson: Array<{ lessonId: string; lessonTitle: string; count: number; concepts: string[] }>;
  } | null>(null);

  // Optional Pacing Timer (ALWAYS OFF by default so it never disrupts untimed learning!)
  const [pacingEnabled, setPacingEnabled] = useState(false);
  const [pacingRunning, setPacingRunning] = useState(false);
  const [pacingSecondsLeft, setPacingSecondsLeft] = useState(0);

  // Persist custom courses & progress
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_COURSES_KEY, JSON.stringify(customCourses));
    } catch {
      // ignore quota warnings
    }
  }, [customCourses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progressMap));
    } catch {
      // ignore quota warnings
    }
  }, [progressMap]);

  // Sync unit/lesson when activeCourse changes
  useEffect(() => {
    if (!activeCourse) return;
    setExpandedUnitIds((prev) => {
      const next = { ...prev };
      activeCourse.units.forEach((u, idx) => {
        if (next[u.id] === undefined) next[u.id] = idx === 0;
      });
      return next;
    });
    const unitExists = activeCourse.units.some((u) => u.id === selectedUnitId);
    if (!unitExists && activeCourse.units[0]) {
      setSelectedUnitId(activeCourse.units[0].id);
      setSelectedLessonId(activeCourse.units[0].lessons[0]?.id ?? '');
      setViewMode('lesson');
      setActiveStage('intro');
      setActiveBranchFilter('all');
    }
  }, [activeCourse, selectedUnitId]);

  const activeUnit: KhanUnit | undefined = useMemo(
    () => activeCourse?.units.find((u) => u.id === selectedUnitId) ?? activeCourse?.units[0],
    [activeCourse, selectedUnitId]
  );

  const activeLesson: KhanLesson | undefined = useMemo(
    () => activeUnit?.lessons.find((l) => l.id === selectedLessonId) ?? activeUnit?.lessons[0],
    [activeUnit, selectedLessonId]
  );

  const courseProgress = activeCourse ? progressMap[activeCourse.id] : undefined;

  const getLessonProg = (lessonId: string): KhanLessonProgress =>
    courseProgress?.lessons?.[lessonId] ?? createEmptyLessonProgress();

  const getUnitExamProg = (unitId: string): KhanUnitExamProgress =>
    courseProgress?.unitExams?.[unitId] ?? createEmptyUnitExamProgress();

  const updateLessonProgress = (
    courseId: string,
    lessonId: string,
    updater: (prev: KhanLessonProgress) => KhanLessonProgress
  ) => {
    setProgressMap((prev) => {
      const existingCourse = prev[courseId] ?? { lessons: {}, unitExams: {} };
      const existingLesson = existingCourse.lessons[lessonId] ?? createEmptyLessonProgress();
      return {
        ...prev,
        [courseId]: {
          ...existingCourse,
          lastUnitId: activeUnit?.id,
          lastLessonId: lessonId,
          lastStage: activeStage,
          lessons: {
            ...existingCourse.lessons,
            [lessonId]: updater(existingLesson),
          },
        },
      };
    });
  };

  const updateUnitExamProgress = (
    courseId: string,
    unitId: string,
    updater: (prev: KhanUnitExamProgress) => KhanUnitExamProgress
  ) => {
    setProgressMap((prev) => {
      const existingCourse = prev[courseId] ?? { lessons: {}, unitExams: {} };
      const existingExam = existingCourse.unitExams[unitId] ?? createEmptyUnitExamProgress();
      return {
        ...prev,
        [courseId]: {
          ...existingCourse,
          unitExams: {
            ...existingCourse.unitExams,
            [unitId]: updater(existingExam),
          },
        },
      };
    });
  };

  // Real active study time tracking (ticks only while tab is visible, every 5s to minimize writes)
  useEffect(() => {
    if (!activeCourse || !activeLesson || viewMode !== 'lesson') return;
    const courseId = activeCourse.id;
    const lessonId = activeLesson.id;
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      updateLessonProgress(courseId, lessonId, (prev) => ({
        ...prev,
        timeSpentSeconds: (prev.timeSpentSeconds ?? 0) + 5,
        lastActivityAt: new Date().toISOString(),
      }));
    }, 5000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCourse?.id, activeLesson?.id, viewMode]);

  // Optional pacing countdown timer
  useEffect(() => {
    if (!pacingEnabled || !pacingRunning || pacingSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setPacingSecondsLeft((s) => {
        if (s <= 1) {
          setPacingRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pacingEnabled, pacingRunning, pacingSecondsLeft]);

  // Keep Astra continuously aware of the active lesson, weak concepts & progress
  useEffect(() => {
    if (!activeCourse || !activeLesson) return;
    const lp = getLessonProg(activeLesson.id);
    const topMistake = Object.entries(lp.repeatedMistakes ?? {}).sort((a, b) => b[1] - a[1])[0];
    setActiveMentorContext({
      learningDomain: SUBJECT_TO_ASSESSMENT_DOMAIN[activeCourse.subject],
      lessonTitle: `${activeCourse.shortTitle ?? activeCourse.title} · ${activeLesson.title} (Stage: ${activeStage})`,
      missedConceptTag: topMistake ? `${topMistake[0]} (missed ${topMistake[1]}x)` : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCourse?.id, activeLesson?.id, activeStage]);

  const isUnitUnlocked = (unitIndex: number): boolean => {
    if (unitIndex === 0 || !activeCourse) return true;
    const prevUnit = activeCourse.units[unitIndex - 1];
    return Boolean(prevUnit && getUnitExamProg(prevUnit.id).passed);
  };

  const isLessonUnlocked = (unit: KhanUnit, unitIndex: number, lessonIndex: number): boolean => {
    if (!isUnitUnlocked(unitIndex)) return false;
    if (lessonIndex === 0) return true;
    const prevLesson = unit.lessons[lessonIndex - 1];
    return Boolean(prevLesson && getLessonProg(prevLesson.id).proficient);
  };

  const isUnitExamUnlocked = (unit: KhanUnit, unitIndex: number): boolean => {
    if (!isUnitUnlocked(unitIndex)) return false;
    return unit.lessons.length > 0 && unit.lessons.every((l) => getLessonProg(l.id).proficient);
  };

  const resetTransient = () => {
    setMasteryChoices({});
    setMasteryTexts({});
    setMasteryResult(null);
    setRemediationError(null);
    setPacingRunning(false);
  };

  const switchCourse = (courseId: string) => {
    const nextCourse = allCourses.find((c) => c.id === courseId);
    if (!nextCourse) return;
    setSelectedCourseId(nextCourse.id);
    onActiveCourseChange?.(nextCourse.id);
    setActiveBranchFilter('all');
    if (nextCourse.units[0]) {
      setSelectedUnitId(nextCourse.units[0].id);
      setSelectedLessonId(nextCourse.units[0].lessons[0]?.id ?? '');
      setExpandedUnitIds({ [nextCourse.units[0].id]: true });
    }
    setViewMode('lesson');
    setActiveStage('intro');
    resetTransient();
  };

  const selectLesson = (unitId: string, lessonId: string, stage: KhanStageId = 'intro') => {
    setSelectedUnitId(unitId);
    setSelectedLessonId(lessonId);
    setViewMode('lesson');
    setActiveStage(stage);
    setExpandedUnitIds((prev) => ({ ...prev, [unitId]: true }));
    resetTransient();
    setSidebarOpenMobile(false);
  };

  const selectUnitExam = (unitId: string) => {
    setSelectedUnitId(unitId);
    setViewMode('exam');
    setExamChoices({});
    setExamTexts({});
    setExamResult(null);
    setPacingRunning(false);
    const unitObj = activeCourse?.units.find((u) => u.id === unitId);
    if (pacingEnabled && unitObj?.unitExam.recommendedTimerSeconds) {
      setPacingSecondsLeft(unitObj.unitExam.recommendedTimerSeconds);
    }
    setExpandedUnitIds((prev) => ({ ...prev, [unitId]: true }));
    setSidebarOpenMobile(false);
  };

  const askAstraForAlternativeExplanation = (customPrompt?: string, conceptTag?: string, standardExplanation?: string) => {
    if (!activeCourse || !activeLesson) return;
    const lp = getLessonProg(activeLesson.id);
    const weakTags = Object.entries(lp.repeatedMistakes ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([tag, count]) => `${tag} (${count}x)`)
      .join(', ');

    setActiveMentorContext({
      learningDomain: SUBJECT_TO_ASSESSMENT_DOMAIN[activeCourse.subject],
      lessonTitle: `${activeCourse.shortTitle ?? activeCourse.title} · ${activeLesson.title}`,
      missedQuestionPrompt:
        customPrompt ??
        `I do not understand "${activeLesson.singleConceptFocus}" yet (currently on ${activeStage}). Please DO NOT repeat the same explanation: teach it again using a simpler everyday analogy, a step-by-step visual breakdown, and one brand-new easy worked example.${
          weakTags ? ` My repeated mistakes so far: ${weakTags}.` : ''
        }`,
      missedConceptTag: conceptTag ?? activeLesson.singleConceptFocus,
      missedStandardExplanation: standardExplanation ?? activeLesson.stage1Intro.plainExplanation,
    });
    setAvatarBubbleOpen(true);
  };

  const handleCourseCreated = (newCourse: KhanCourse) => {
    setCustomCourses((prev) => [...prev, newCourse]);
    setSelectedCourseId(newCourse.id);
    if (newCourse.units[0]) {
      setSelectedUnitId(newCourse.units[0].id);
      setSelectedLessonId(newCourse.units[0].lessons[0]?.id ?? '');
      setExpandedUnitIds((prev) => ({ ...prev, [newCourse.units[0].id]: true }));
    }
    setViewMode('lesson');
    setActiveStage('intro');
    resetTransient();
  };

  const handleDeleteCustomCourse = (courseId: string) => {
    setCustomCourses((prev) => prev.filter((c) => c.id !== courseId));
    if (selectedCourseId === courseId) {
      switchCourse(KHAN_CORE_TRACK_IDS[0]);
    }
  };

  if (!activeCourse || !activeUnit || !activeLesson) return null;

  const totalCourseLessons = activeCourse.units.reduce((sum, u) => sum + u.lessons.length, 0);
  const proficientCourseLessons = activeCourse.units.reduce(
    (sum, u) => sum + u.lessons.filter((l) => getLessonProg(l.id).proficient).length,
    0
  );
  const masteredCourseLessons = activeCourse.units.reduce(
    (sum, u) =>
      sum +
      u.lessons.filter((l) => getLessonProg(l.id).proficient && getUnitExamProg(u.id).passed).length,
    0
  );
  const totalCourseTimeSeconds = activeCourse.units.reduce(
    (sum, u) => sum + u.lessons.reduce((ls, l) => ls + (getLessonProg(l.id).timeSpentSeconds ?? 0), 0),
    0
  );
  const coursePct = totalCourseLessons > 0 ? Math.round((proficientCourseLessons / totalCourseLessons) * 100) : 0;

  // Compute genuine Next Recommended Step from real unlocked state
  const recommendedNext = useMemo(() => {
    for (let uIdx = 0; uIdx < activeCourse.units.length; uIdx++) {
      const u = activeCourse.units[uIdx];
      if (!isUnitUnlocked(uIdx)) continue;
      for (let lIdx = 0; lIdx < u.lessons.length; lIdx++) {
        const l = u.lessons[lIdx];
        if (!getLessonProg(l.id).proficient) {
          return { kind: 'lesson' as const, unit: u, lesson: l, label: `Lesson ${l.order}: ${l.title}` };
        }
      }
      if (!getUnitExamProg(u.id).passed) {
        return { kind: 'exam' as const, unit: u, label: `Unit ${u.order} Test (${u.unitExam.questions.length} Q)` };
      }
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCourse, progressMap]);

  const activeLessonProg = getLessonProg(activeLesson.id);
  const activeUnitIndex = activeCourse.units.findIndex((u) => u.id === activeUnit.id);
  const activeLessonIndex = activeUnit.lessons.findIndex((l) => l.id === activeLesson.id);
  const activeExamProg = getUnitExamProg(activeUnit.id);
  const activeStatus = computeLessonStatus(activeLessonProg, activeExamProg.passed);
  const nextLessonInUnit = activeUnit.lessons[activeLessonIndex + 1];
  const unitExamUnlockedNow = isUnitExamUnlocked(activeUnit, activeUnitIndex);
  const nextUnit = activeCourse.units[activeUnitIndex + 1];

  const visibleUnits = activeCourse.units
    .map((unit, originalIndex) => ({ unit, originalIndex }))
    .filter(({ unit }) => activeBranchFilter === 'all' || unit.branchId === activeBranchFilter);

  const lessonVisuals = useMemo(() => {
    const items = [...(activeLesson.visuals ?? [])];
    if (items.length === 0 && activeLesson.stage1Intro.diagram) {
      items.push({
        kind: 'concept_diagram',
        title: activeLesson.stage1Intro.diagram.title,
        diagram: activeLesson.stage1Intro.diagram,
      });
    }
    return items;
  }, [activeLesson]);

  const combinedPracticeQuestions: Array<{ question: KhanGuidedQuestion; isRemediation: boolean }> = [
    ...activeLesson.stage3Practice.map((q) => ({ question: q, isRemediation: false })),
    ...(activeLessonProg.targetedRemediationQuestions ?? []).map((q) => ({
      question: q,
      isRemediation: true,
    })),
  ];

  const handleStageChange = (stage: KhanStageId) => {
    setActiveStage(stage);
    if (stage === 'visuals') {
      updateLessonProgress(activeCourse.id, activeLesson.id, (prev) => ({
        ...prev,
        visualsExplored: true,
      }));
    }
    if (stage === 'intro') {
      updateLessonProgress(activeCourse.id, activeLesson.id, (prev) => ({
        ...prev,
        introRead: true,
      }));
    }
  };

  const handleCheckPracticeQuestion = (q: KhanGuidedQuestion) => {
    const isCorrect = evaluateQuestionResponse(q, practiceChoices[q.id], practiceTexts[q.id]);
    setPracticeChecked((prev) => ({ ...prev, [q.id]: { isCorrect } }));
    updateLessonProgress(activeCourse.id, activeLesson.id, (prev) => {
      const nextMistakes = { ...(prev.repeatedMistakes ?? {}) };
      if (!isCorrect) {
        nextMistakes[q.conceptTag] = (nextMistakes[q.conceptTag] ?? 0) + 1;
      }
      return {
        ...prev,
        practiceAttemptsCount: {
          ...prev.practiceAttemptsCount,
          [q.id]: (prev.practiceAttemptsCount[q.id] ?? 0) + 1,
        },
        repeatedMistakes: nextMistakes,
        practiceSolvedIds: isCorrect
          ? Array.from(new Set([...prev.practiceSolvedIds, q.id]))
          : prev.practiceSolvedIds,
      };
    });
  };

  const handleRevealHint = (q: KhanGuidedQuestion) => {
    const current = activeLessonProg.hintsUsedByQId[q.id] ?? 0;
    if (current >= q.hints.length) return;
    updateLessonProgress(activeCourse.id, activeLesson.id, (prev) => ({
      ...prev,
      hintsUsedByQId: {
        ...prev.hintsUsedByQId,
        [q.id]: current + 1,
      },
    }));
  };

  const handleSubmitMasteryCheck = () => {
    const questions = activeLesson.stage4MasteryCheck;
    const total = questions.length;
    if (total === 0) return;

    let score = 0;
    const missedIds: string[] = [];
    const weakSet = new Set<string>();

    questions.forEach((q) => {
      const ok = evaluateQuestionResponse(q, masteryChoices[q.id], masteryTexts[q.id]);
      if (ok) {
        score += 1;
      } else {
        missedIds.push(q.id);
        weakSet.add(q.conceptTag);
      }
    });

    const passThreshold = Math.ceil(total * 0.75);
    const passed = score >= passThreshold;
    const weakConcepts = Array.from(weakSet);

    setPacingRunning(false);
    setMasteryResult({ score, total, passed, missedIds, weakConcepts });
    updateLessonProgress(activeCourse.id, activeLesson.id, (prev) => {
      const nextMistakes = { ...(prev.repeatedMistakes ?? {}) };
      weakConcepts.forEach((c) => {
        nextMistakes[c] = (nextMistakes[c] ?? 0) + 1;
      });
      return {
        ...prev,
        proficient: prev.proficient || passed,
        bestMasteryScore: Math.max(prev.bestMasteryScore, score),
        repeatedMistakes: nextMistakes,
        masteryAttempts: [
          ...prev.masteryAttempts,
          {
            timestamp: new Date().toISOString(),
            score,
            total,
            passed,
            weakConcepts,
            missedQuestionIds: missedIds,
          },
        ],
      };
    });
  };

  const handleGenerateTargetedPractice = async () => {
    if (remediationInFlightRef.current || !masteryResult) return;
    remediationInFlightRef.current = true;
    setRemediationLoading(true);
    setRemediationError(null);

    const missedPrompts = activeLesson.stage4MasteryCheck
      .filter((q) => masteryResult.missedIds.includes(q.id))
      .map((q) => q.prompt);

    try {
      const res = await safeFetchJson<{ questions?: KhanGuidedQuestion[]; error?: string }>(
        '/api/khan/targeted-practice',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseTitle: activeCourse.title,
            lessonTitle: activeLesson.title,
            singleConceptFocus: activeLesson.singleConceptFocus,
            subject: activeCourse.subject,
            weakConcepts: masteryResult.weakConcepts,
            missedPrompts,
          }),
        },
        { timeoutMs: 38_000, maxRetries: 1, serviceLabel: 'Targeted practice generator' }
      );

      if (!res.ok || !res.data?.questions?.length) {
        setRemediationError(res.error || 'Could not generate new practice questions right now. Please retry.');
        return;
      }

      updateLessonProgress(activeCourse.id, activeLesson.id, (prev) => ({
        ...prev,
        targetedRemediationQuestions: res.data!.questions,
      }));
    } finally {
      remediationInFlightRef.current = false;
      setRemediationLoading(false);
    }
  };

  const handleSubmitUnitExam = () => {
    const questions = activeUnit.unitExam.questions;
    const total = questions.length;
    if (total === 0) return;

    let score = 0;
    const missedIds: string[] = [];
    const weakConceptsSet = new Set<string>();
    const weakLessonMap = new Map<string, { lessonId: string; lessonTitle: string; count: number; concepts: Set<string> }>();

    questions.forEach((q) => {
      const ok = evaluateQuestionResponse(q, examChoices[q.id], examTexts[q.id]);
      if (ok) {
        score += 1;
      } else {
        missedIds.push(q.id);
        weakConceptsSet.add(q.conceptTag);
        const lessonObj = activeUnit.lessons.find((l) => l.id === q.lessonId) ?? activeUnit.lessons[0];
        if (lessonObj) {
          const entry = weakLessonMap.get(lessonObj.id) ?? {
            lessonId: lessonObj.id,
            lessonTitle: lessonObj.title,
            count: 0,
            concepts: new Set<string>(),
          };
          entry.count += 1;
          entry.concepts.add(q.conceptTag);
          weakLessonMap.set(lessonObj.id, entry);
        }
      }
    });

    const passingRatio = activeUnit.unitExam.passingScoreRatio || 0.75;
    const passed = score / total >= passingRatio;
    const weakByLesson = Array.from(weakLessonMap.values()).map((item) => ({
      lessonId: item.lessonId,
      lessonTitle: item.lessonTitle,
      count: item.count,
      concepts: Array.from(item.concepts),
    }));

    setPacingRunning(false);
    setExamResult({ score, total, passed, missedIds, weakByLesson });
    updateUnitExamProgress(activeCourse.id, activeUnit.id, (prev) => ({
      passed: prev.passed || passed,
      bestScore: Math.max(prev.bestScore, score),
      weakLessonIds: weakByLesson.map((w) => w.lessonId),
      attempts: [
        ...prev.attempts,
        {
          timestamp: new Date().toISOString(),
          score,
          total,
          passed,
          weakConcepts: Array.from(weakConceptsSet),
          missedQuestionIds: missedIds,
        },
      ],
    }));
  };

  const renderQuestionInput = (
    q: KhanGuidedQuestion | KhanAssessmentQuestion,
    chosenIdx: number | undefined,
    textVal: string | undefined,
    onChoose: (idx: number) => void,
    onText: (val: string) => void,
    gradedMode: boolean,
    isCorrectIfGraded: boolean,
    locked: boolean
  ) => {
    if (q.format === 'multiple_choice' || q.format === 'true_false') {
      const opts = q.options ?? (q.format === 'true_false' ? ['True', 'False'] : []);
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {opts.map((opt, idx) => {
            const isSelected = chosenIdx === idx;
            const showAsRight = gradedMode && idx === q.correctIndex;
            const showAsWrong = gradedMode && isSelected && idx !== q.correctIndex;
            return (
              <button
                key={`${q.id}-opt-${idx}`}
                type="button"
                disabled={locked}
                onClick={() => onChoose(idx)}
                className={`px-3.5 py-2.5 rounded-xl text-left text-xs border transition-colors cursor-pointer disabled:cursor-default ${
                  showAsRight
                    ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)]/12 world-text font-medium'
                    : showAsWrong
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 world-text font-medium'
                    : isSelected
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] world-text font-medium'
                    : 'border-[var(--world-border)] hover:border-[var(--world-border-strong)] world-text-muted'
                }`}
              >
                <span className="inline-flex items-start gap-2">
                  <span className="font-mono text-[11px] world-text-soft shrink-0 mt-0.5">
                    {q.format === 'true_false' ? (idx === 0 ? 'T' : 'F') : String.fromCharCode(65 + idx)}.
                  </span>
                  <KhanMathText text={opt} className="leading-relaxed" />
                </span>
              </button>
            );
          })}
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        <input
          type="text"
          value={textVal ?? ''}
          disabled={locked}
          onChange={(e) => onText(e.target.value)}
          placeholder="Type your answer..."
          className={`world-input w-full sm:max-w-md px-3.5 py-2 text-sm font-mono ${
            gradedMode
              ? isCorrectIfGraded
                ? 'border-[var(--accent-sage)]'
                : 'border-[var(--accent-primary)]'
              : ''
          }`}
        />
        {gradedMode && !isCorrectIfGraded && q.acceptedAnswers && q.acceptedAnswers.length > 0 && (
          <div className="text-[11px] world-text-muted">
            Accepted answer: <span className="font-mono font-medium world-text">{q.acceptedAnswers[0]}</span>
          </div>
        )}
      </div>
    );
  };

  const masteryAllAnswered =
    activeLesson.stage4MasteryCheck.length > 0 &&
    activeLesson.stage4MasteryCheck.every((q) =>
      q.format === 'multiple_choice' || q.format === 'true_false'
        ? typeof masteryChoices[q.id] === 'number'
        : Boolean((masteryTexts[q.id] ?? '').trim())
    );

  const examAllAnswered =
    activeUnit.unitExam.questions.length > 0 &&
    activeUnit.unitExam.questions.every((q) =>
      q.format === 'multiple_choice' || q.format === 'true_false'
        ? typeof examChoices[q.id] === 'number'
        : Boolean((examTexts[q.id] ?? '').trim())
    );

  const sidebarContent = (
    <div className="flex flex-col h-full space-y-4">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium world-text-soft">
            Course Curriculum
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpenMobile(false)}
            className="lg:hidden p-1 rounded-lg world-btn-soft"
            aria-label="Close course sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Extra / custom courses selector */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCreatorOpen(true)}
            className="world-btn-soft flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Upload / New Course
          </button>
          {activeCourse.isCustom && (
            <button
              type="button"
              onClick={() => handleDeleteCustomCourse(activeCourse.id)}
              className="world-btn-soft p-1.5 rounded-xl shrink-0"
              title="Delete custom course"
              aria-label="Delete custom course"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {extraCourses.length > 0 && (
          <select
            value={KHAN_CORE_TRACK_IDS.includes(activeCourse.id as typeof KHAN_CORE_TRACK_IDS[number]) ? '' : activeCourse.id}
            onChange={(e) => e.target.value && switchCourse(e.target.value)}
            className="world-input w-full px-2.5 py-1.5 text-[11px]"
            aria-label="Other and custom courses"
          >
            <option value="">More Courses ({extraCourses.length})...</option>
            {extraCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Real Progress Summary (Zero Fabricated Metrics) */}
      <div className="space-y-2 pb-3 border-b border-[var(--world-border)]">
        <div className="flex items-center justify-between text-[11px]">
          <span className="world-text-muted">{activeCourse.levelLabel}</span>
          <span className="font-mono tabular-nums font-medium world-text">
            {proficientCourseLessons}/{totalCourseLessons} proficient
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--world-surface-soft)] overflow-hidden border border-[var(--world-border)]">
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${coursePct}%`, backgroundColor: 'var(--accent-sage)' }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] world-text-soft font-mono tabular-nums">
          <span>{masteredCourseLessons} mastered</span>
          <span>Study: {formatDuration(totalCourseTimeSeconds)}</span>
        </div>

        {/* Next Recommended Step computed strictly from real mastery */}
        {recommendedNext && (
          <button
            type="button"
            onClick={() =>
              recommendedNext.kind === 'lesson'
                ? selectLesson(recommendedNext.unit.id, recommendedNext.lesson.id, 'intro')
                : selectUnitExam(recommendedNext.unit.id)
            }
            className="w-full text-left p-2.5 rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)]/50 hover:bg-[var(--accent-primary-soft)] transition-colors cursor-pointer space-y-0.5"
          >
            <div className="text-[11px] font-medium text-[var(--accent-primary)]">
              Recommended Next
            </div>
            <div className="text-xs font-medium world-text truncate">
              {recommendedNext.label}
            </div>
          </button>
        )}

        {/* Branch filter for SAT (2 branches), ACT (4 branches), IELTS (4 branches) */}
        {activeCourse.branches && activeCourse.branches.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            <button
              type="button"
              onClick={() => setActiveBranchFilter('all')}
              className={`px-2 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                activeBranchFilter === 'all'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] world-text'
                  : 'border-[var(--world-border)] world-text-muted'
              }`}
            >
              All
            </button>
            {activeCourse.branches.map((br) => (
              <button
                key={br.id}
                type="button"
                onClick={() => setActiveBranchFilter(br.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                  activeBranchFilter === br.id
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] world-text'
                    : 'border-[var(--world-border)] world-text-muted'
                }`}
              >
                {br.label}
              </button>
            ))}
          </div>
        )}

        {activeCourse.prerequisites.length > 0 && (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => setPrereqsExpanded((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] world-text-soft hover:text-[var(--world-text)] cursor-pointer"
            >
              {prereqsExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              Prerequisites ({activeCourse.prerequisites.length})
            </button>
            {prereqsExpanded && (
              <ul className="mt-1 pl-4 list-disc space-y-0.5 text-[11px] world-text-muted">
                {activeCourse.prerequisites.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Units -> Lessons -> Unit Test Hierarchy */}
      <nav className="space-y-2 overflow-y-auto pr-1 flex-1" aria-label="Course units and lessons">
        {visibleUnits.map(({ unit, originalIndex: uIdx }) => {
          const unlocked = isUnitUnlocked(uIdx);
          const expanded = Boolean(expandedUnitIds[unit.id]);
          const examUnlocked = isUnitExamUnlocked(unit, uIdx);
          const examProg = getUnitExamProg(unit.id);
          const doneInUnit = unit.lessons.filter((l) => getLessonProg(l.id).proficient).length;

          return (
            <div key={unit.id} className="space-y-1">
              <button
                type="button"
                onClick={() =>
                  setExpandedUnitIds((prev) => ({ ...prev, [unit.id]: !prev[unit.id] }))
                }
                className="w-full flex items-start justify-between gap-2 px-2 py-2 rounded-lg text-left hover:bg-[var(--world-surface-soft)] transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-1.5 min-w-0">
                  {expanded ? (
                    <ChevronDown className="w-3.5 h-3.5 mt-0.5 shrink-0 world-text-soft" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 mt-0.5 shrink-0 world-text-soft" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold world-text leading-snug truncate">
                      U{unit.order}: {unit.title}
                    </div>
                    <div className="text-[11px] world-text-soft font-mono tabular-nums">
                      {examProg.passed
                        ? 'Unit Mastered'
                        : unlocked
                        ? `${doneInUnit}/${unit.lessons.length} proficient`
                        : 'Locked · pass previous unit'}
                    </div>
                  </div>
                </div>
                {!unlocked && <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 world-text-soft" />}
              </button>

              {expanded && (
                <div className="pl-4 space-y-0.5">
                  {unit.lessons.map((lesson, lIdx) => {
                    const lessonUnlocked = isLessonUnlocked(unit, uIdx, lIdx);
                    const lp = getLessonProg(lesson.id);
                    const status = computeLessonStatus(lp, examProg.passed);
                    const isSelected = viewMode === 'lesson' && activeLesson.id === lesson.id;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        disabled={!lessonUnlocked}
                        onClick={() => selectLesson(unit.id, lesson.id, 'intro')}
                        className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors ${
                          isSelected
                            ? 'bg-[var(--accent-primary-soft)] world-text font-medium border border-[var(--accent-primary)]/40'
                            : lessonUnlocked
                            ? 'hover:bg-[var(--world-surface-soft)] world-text-muted cursor-pointer border border-transparent'
                            : 'opacity-50 cursor-not-allowed world-text-soft border border-transparent'
                        }`}
                      >
                        {status === 'mastered' || status === 'proficient' ? (
                          <CheckCircle2
                            className="w-3.5 h-3.5 mt-0.5 shrink-0"
                            style={{ color: 'var(--accent-sage)' }}
                          />
                        ) : lessonUnlocked ? (
                          <Circle className="w-3.5 h-3.5 mt-0.5 shrink-0 world-text-soft" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 world-text-soft" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="leading-snug truncate">
                            {lesson.order}. {lesson.title}
                          </div>
                          <div
                            className="text-[11px] font-mono tabular-nums"
                            style={{ color: STATUS_META[status].colorVar ?? 'var(--world-text-soft)' }}
                          >
                            {lessonUnlocked ? STATUS_META[status].label : 'Locked'}
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={!examUnlocked}
                    onClick={() => selectUnitExam(unit.id)}
                    className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors mt-1 ${
                      viewMode === 'exam' && activeUnit.id === unit.id
                        ? 'bg-[var(--accent-primary-soft)] world-text font-medium border border-[var(--accent-primary)]/40'
                        : examUnlocked
                        ? 'hover:bg-[var(--world-surface-soft)] world-text cursor-pointer border border-dashed border-[var(--world-border-strong)]'
                        : 'opacity-50 cursor-not-allowed world-text-soft border border-dashed border-[var(--world-border)]'
                    }`}
                  >
                    {examProg.passed ? (
                      <Award className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--accent-sage)' }} />
                    ) : examUnlocked ? (
                      <ClipboardCheck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--accent-primary)]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 world-text-soft" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="leading-snug truncate">Unit {unit.order} Test</div>
                      <div className="text-[11px] world-text-soft font-mono tabular-nums">
                        {examProg.passed
                          ? `Passed · ${examProg.bestScore}/${unit.unitExam.questions.length}`
                          : examUnlocked
                          ? `${unit.unitExam.questions.length} Q · Pass ≥${Math.round(unit.unitExam.passingScoreRatio * 100)}%`
                          : 'Pass lessons first'}
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <section className="space-y-4">
      {/* 4 Core Mastery Track Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Core mastery courses"
        >
          {coreTrackCourses.map((track) => {
            const isActive = activeCourse.id === track.id;
            const totalL = track.units.reduce((s, u) => s + u.lessons.length, 0);
            const profL = track.units.reduce(
              (s, u) => s + u.lessons.filter((l) => progressMap[track.id]?.lessons?.[l.id]?.proficient).length,
              0
            );
            return (
              <button
                key={track.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => switchCourse(track.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer inline-flex items-center gap-2 ${
                  isActive
                    ? 'world-btn-primary border-transparent'
                    : 'world-btn-soft'
                }`}
              >
                <span>{track.shortTitle ?? track.title}</span>
                <span className="font-mono text-[11px] opacity-80 tabular-nums">
                  {profL}/{totalL}
                </span>
              </button>
            );
          })}
        </div>

        {/* Optional Pacing Timer toggle (OFF by default) */}
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              const next = !pacingEnabled;
              setPacingEnabled(next);
              setPacingRunning(false);
              if (next) {
                const rec =
                  viewMode === 'exam'
                    ? activeUnit.unitExam.recommendedTimerSeconds ?? 480
                    : activeLesson.recommendedTimerSeconds ?? 360;
                setPacingSecondsLeft(rec);
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap cursor-pointer ${
              pacingEnabled
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] world-text'
                : 'world-btn-soft'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {pacingEnabled ? 'Timer On' : 'Optional Timer'}
          </button>
          {pacingEnabled && (
            <>
              <span className="font-mono tabular-nums font-semibold world-text">
                {Math.floor(pacingSecondsLeft / 60)}:{String(pacingSecondsLeft % 60).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setPacingRunning((r) => !r)}
                className="world-btn-soft p-1.5 rounded-lg"
                aria-label={pacingRunning ? 'Pause timer' : 'Start timer'}
              >
                {pacingRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPacingRunning(false);
                  setPacingSecondsLeft(
                    viewMode === 'exam'
                      ? activeUnit.unitExam.recommendedTimerSeconds ?? 480
                      : activeLesson.recommendedTimerSeconds ?? 360
                  );
                }}
                className="world-btn-soft p-1.5 rounded-lg"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {activeCourse.pacingNote && (
        <div className="text-[11px] world-text-soft px-1">{activeCourse.pacingNote}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="hidden lg:flex lg:col-span-3 world-panel p-4 sticky top-4 max-h-[82vh] overflow-hidden flex-col">
          {sidebarContent}
        </aside>

        {sidebarOpenMobile && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpenMobile(false)} />
            <div className="relative z-10 w-80 max-w-[88vw] h-full world-panel rounded-none p-4 overflow-y-auto">
              {sidebarContent}
            </div>
          </div>
        )}

        <div className="lg:col-span-9 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpenMobile(true)}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
            >
              <Menu className="w-3.5 h-3.5" />
              Course Outline ({proficientCourseLessons}/{totalCourseLessons})
            </button>
            <button
              type="button"
              onClick={() => setCreatorOpen(true)}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Course
            </button>
          </div>

          {viewMode === 'lesson' ? (
            <div className="world-panel p-5 sm:p-7 space-y-6">
              <header className="space-y-2 border-b border-[var(--world-border)] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs world-text-soft">
                  <span>
                    Unit {activeUnit.order}: {activeUnit.title} · Lesson {activeLesson.order}/{activeUnit.lessons.length}
                  </span>
                  <div className="flex items-center gap-3">
                    <span
                      className="font-mono tabular-nums font-medium"
                      style={{ color: STATUS_META[activeStatus].colorVar ?? 'var(--world-text-soft)' }}
                    >
                      {STATUS_META[activeStatus].label}
                    </span>
                    <span className="font-mono tabular-nums">
                      ~{activeLesson.estimatedMinutes} min
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="font-serif-display text-2xl font-semibold world-text leading-tight">
                    {activeLesson.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => askAstraForAlternativeExplanation()}
                    className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    I don’t understand
                  </button>
                </div>
                <p className="text-sm world-text-muted leading-relaxed">
                  <strong className="world-text font-medium">Concept focus:</strong>{' '}
                  <KhanMathText text={activeLesson.singleConceptFocus} />
                </p>
              </header>

              {/* 4 Mandatory Stages */}
              <div
                className="flex gap-1.5 overflow-x-auto pb-1 border-b border-[var(--world-border)]"
                role="tablist"
                aria-label="Lesson stages"
              >
                {STAGE_TABS.map((tab) => {
                  const isActive = activeStage === tab.id;
                  const stageDone =
                    (tab.id === 'intro' && activeLessonProg.introRead) ||
                    (tab.id === 'visuals' && Boolean(activeLessonProg.visualsExplored)) ||
                    (tab.id === 'examples' &&
                      activeLesson.stage2Examples.length > 0 &&
                      activeLesson.stage2Examples.every((ex) =>
                        activeLessonProg.revealedExampleIds.includes(ex.id)
                      )) ||
                    (tab.id === 'practice' && activeLessonProg.proficient);

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleStageChange(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-lg text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[var(--accent-primary)] world-text bg-[var(--accent-primary-soft)]/50'
                          : 'border-transparent world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface-soft)]'
                      }`}
                    >
                      {stageDone && (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-sage)' }} />
                      )}
                      <span className="hidden sm:inline">{tab.label}</span>
                      <span className="sm:hidden">{tab.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* STAGE 1 — LEARN FROM ZERO */}
              {activeStage === 'intro' && (
                <div className="space-y-5 motion-tab-enter">
                  <div className="world-inset p-4 space-y-1.5">
                    <div className="text-[11px] font-medium world-text-soft">Start with a Question</div>
                    <p className="text-sm font-medium world-text leading-relaxed">
                      <KhanMathText text={activeLesson.stage1Intro.hookQuestion} />
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-serif-display text-base font-semibold world-text">
                      The Plain-Language Idea
                    </h3>
                    <p className="text-sm world-text-muted leading-relaxed max-w-[72ch]">
                      <KhanMathText text={activeLesson.stage1Intro.plainExplanation} />
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="world-inset p-4 space-y-1.5">
                      <div className="text-xs font-semibold world-text">Real-World Analogy</div>
                      <p className="text-xs world-text-muted leading-relaxed">
                        <KhanMathText text={activeLesson.stage1Intro.realWorldAnalogy} />
                      </p>
                    </div>
                    <div className="world-inset p-4 space-y-1.5">
                      <div className="text-xs font-semibold world-text">Why This Concept Exists</div>
                      <p className="text-xs world-text-muted leading-relaxed">
                        <KhanMathText text={activeLesson.stage1Intro.whyItExists} />
                      </p>
                    </div>
                  </div>

                  {activeLesson.stage1Intro.prerequisiteConnection && (
                    <div className="text-xs world-text-muted leading-relaxed border border-[var(--world-border)] rounded-xl px-4 py-3 bg-[var(--world-surface-soft)]/50">
                      <strong className="world-text">Connection to prior lessons:</strong>{' '}
                      <KhanMathText text={activeLesson.stage1Intro.prerequisiteConnection} />
                    </div>
                  )}

                  {activeLesson.stage1Intro.commonMisunderstandings &&
                    activeLesson.stage1Intro.commonMisunderstandings.length > 0 && (
                      <div className="p-4 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)]/45 space-y-1.5 text-xs">
                        <div className="font-semibold world-text">Common Misunderstandings to Avoid</div>
                        <ul className="pl-4 list-disc space-y-1 world-text-muted">
                          {activeLesson.stage1Intro.commonMisunderstandings.map((m, idx) => (
                            <li key={idx}><KhanMathText text={m} /></li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {activeLesson.stage1Intro.subjectAdaptation && (
                    <div className="border border-[var(--world-border-strong)] rounded-xl p-4 space-y-2 bg-[var(--world-surface-soft)]/40">
                      <div className="flex items-center gap-2 text-xs font-semibold world-text">
                        {renderSubjectAdaptationIcon(activeLesson.stage1Intro.subjectAdaptation.kind)}
                        <span>{activeLesson.stage1Intro.subjectAdaptation.label}</span>
                      </div>
                      {activeLesson.stage1Intro.subjectAdaptation.kind === 'code_block' ? (
                        <pre className="p-3 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
                          <code>{activeLesson.stage1Intro.subjectAdaptation.content}</code>
                        </pre>
                      ) : (
                        <div className="text-sm world-text leading-relaxed py-1">
                          <KhanMathText text={activeLesson.stage1Intro.subjectAdaptation.content} />
                        </div>
                      )}
                      {activeLesson.stage1Intro.subjectAdaptation.note && (
                        <p className="text-xs world-text-muted leading-relaxed">
                          <KhanMathText text={activeLesson.stage1Intro.subjectAdaptation.note} />
                        </p>
                      )}
                    </div>
                  )}

                  {activeLesson.stage1Intro.definitions.length > 0 && (
                    <div className="border border-[var(--world-border)] rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setDefinitionsOpen((v) => !v)}
                        className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold world-text bg-[var(--world-surface-soft)]/60 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          Key Terms &amp; Symbols ({activeLesson.stage1Intro.definitions.length})
                        </span>
                        {definitionsOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 world-text-soft" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 world-text-soft" />
                        )}
                      </button>
                      {definitionsOpen && (
                        <div className="divide-y divide-[var(--world-border)]">
                          {activeLesson.stage1Intro.definitions.map((def, idx) => (
                            <div key={idx} className="px-4 py-3 text-xs space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold world-text">{def.term}</span>
                                {def.symbol && (
                                  <span className="font-mono text-[11px] world-text-muted">
                                    · <KhanMathText text={`$${def.symbol.replace(/^\$+|\$+$/g, '')}$`} />
                                  </span>
                                )}
                              </div>
                              <p className="world-text-muted leading-relaxed">
                                <KhanMathText text={def.meaning} />
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--world-border)]">
                    <span className="text-[11px] world-text-soft">
                      Opening or reading a stage marks progress only — mastery is earned in Stage 4.
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStageChange('visuals')}
                      className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                    >
                      Go to Visuals &amp; Intuition
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* STAGE 2 — VISUAL DIAGRAMS & INTUITION (+ IELTS AUDIO / WRITING / SPEAKING LABS) */}
              {activeStage === 'visuals' && (
                <div className="space-y-5 motion-tab-enter">
                  {activeLesson.desmosStrategy && (
                    <div className="p-4 rounded-xl border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)]/50 space-y-1 text-xs">
                      <div className="font-semibold world-text">Digital SAT Desmos Strategy</div>
                      <p className="world-text-muted leading-relaxed">
                        <KhanMathText text={activeLesson.desmosStrategy} />
                      </p>
                    </div>
                  )}

                  {activeLesson.ieltsInteractive && (
                    <KhanIeltsInteractiveLab spec={activeLesson.ieltsInteractive} />
                  )}

                  {lessonVisuals.length > 0 ? (
                    <div className="space-y-4">
                      {lessonVisuals.map((v, idx) => (
                        <KhanVisualRenderer key={`${activeLesson.id}-vis-${idx}`} visual={v} />
                      ))}
                    </div>
                  ) : (
                    <div className="world-inset p-5 text-xs world-text-muted leading-relaxed space-y-2">
                      <div className="font-semibold world-text">Mental Model Summary</div>
                      <p><KhanMathText text={activeLesson.stage1Intro.realWorldAnalogy} /></p>
                      <p><KhanMathText text={activeLesson.stage1Intro.plainExplanation} /></p>
                    </div>
                  )}

                  {activeLesson.commonTraps && activeLesson.commonTraps.length > 0 && (
                    <div className="world-inset p-4 space-y-1.5 text-xs">
                      <div className="font-semibold world-text">Exam Traps to Watch For</div>
                      <ul className="pl-4 list-disc space-y-1 world-text-muted">
                        {activeLesson.commonTraps.map((t, i) => (
                          <li key={i}><KhanMathText text={t} /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--world-border)]">
                    <button
                      type="button"
                      onClick={() => askAstraForAlternativeExplanation()}
                      className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      Explain this visual differently
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStageChange('examples')}
                      className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                    >
                      Go to Worked Examples
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* STAGE 3 — STEP-BY-STEP WORKED EXAMPLES */}
              {activeStage === 'examples' && (
                <div className="space-y-5 motion-tab-enter">
                  <p className="text-xs world-text-muted">
                    Reveal each step one at a time and read <strong className="world-text">why</strong> every move is necessary before seeing the answer.
                  </p>

                  {activeLesson.stage2Examples.map((ex) => {
                    const totalSteps = ex.steps.length;
                    const shownCount = revealedStepCounts[ex.id] ?? 1;
                    const allShown = shownCount >= totalSteps;

                    const markExampleRevealed = () => {
                      updateLessonProgress(activeCourse.id, activeLesson.id, (prev) => ({
                        ...prev,
                        revealedExampleIds: Array.from(new Set([...prev.revealedExampleIds, ex.id])),
                      }));
                    };

                    return (
                      <div key={ex.id} className="world-inset p-5 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="text-[11px] world-text-soft">{ex.difficulty} Worked Example</div>
                            <h3 className="font-serif-display text-base font-semibold world-text">{ex.title}</h3>
                          </div>
                          <span className="text-[11px] font-mono tabular-nums world-text-soft">
                            {Math.min(shownCount, totalSteps)}/{totalSteps} steps
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] text-sm world-text">
                          <KhanMathText text={ex.problem} />
                        </div>

                        <div className="space-y-2.5">
                          {ex.steps.slice(0, shownCount).map((st) => (
                            <div
                              key={st.stepNumber}
                              className="p-3.5 rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)]/75 space-y-1.5 motion-tab-enter"
                            >
                              <div className="flex items-start gap-2.5 text-sm">
                                <span className="font-mono text-[11px] font-semibold world-text-soft shrink-0 mt-1">
                                  {st.stepNumber}.
                                </span>
                                <div className="world-text overflow-x-auto">
                                  <KhanMathText
                                    text={
                                      st.expression.includes('$') || !st.expression.includes('\\')
                                        ? st.expression
                                        : `$${st.expression}$`
                                    }
                                  />
                                </div>
                              </div>
                              <p className="pl-5 text-xs world-text-muted leading-relaxed">
                                <strong className="world-text font-medium">Why this step:</strong>{' '}
                                <KhanMathText text={st.whyNecessary} />
                              </p>
                            </div>
                          ))}
                        </div>

                        {allShown ? (
                          <div className="p-3.5 rounded-xl border border-[var(--accent-sage)]/40 bg-[var(--accent-sage)]/10 space-y-1.5 text-xs">
                            <div className="font-semibold world-text">
                              Final Answer: <KhanMathText text={ex.finalAnswer} />
                            </div>
                            <div className="world-text-muted leading-relaxed">
                              <strong className="world-text">Key takeaway:</strong>{' '}
                              <KhanMathText text={ex.keyTakeaway} />
                            </div>
                            {ex.commonMistake && (
                              <div className="world-text-muted leading-relaxed">
                                <strong className="world-text">Common mistake:</strong>{' '}
                                <KhanMathText text={ex.commonMistake} />
                              </div>
                            )}
                            {ex.alternativeMethod && (
                              <div className="world-text-muted leading-relaxed">
                                <strong className="world-text">Alternative method:</strong>{' '}
                                <KhanMathText text={ex.alternativeMethod} />
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const next = Math.min(totalSteps, shownCount + 1);
                                setRevealedStepCounts((prev) => ({ ...prev, [ex.id]: next }));
                                if (next >= totalSteps) markExampleRevealed();
                              }}
                              className="world-btn-primary px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
                            >
                              Reveal Next Step
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRevealedStepCounts((prev) => ({ ...prev, [ex.id]: totalSteps }));
                                markExampleRevealed();
                              }}
                              className="world-btn-soft px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
                            >
                              Show All Steps
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <div className="flex justify-end pt-2 border-t border-[var(--world-border)]">
                    <button
                      type="button"
                      onClick={() => handleStageChange('practice')}
                      className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                    >
                      Go to Practice &amp; Mastery Quiz
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* STAGE 4 — GUIDED PRACTICE (WITH HINTS) + SEPARATE 4-QUESTION HINTLESS MASTERY QUIZ */}
              {activeStage === 'practice' && (
                <div className="space-y-8 motion-tab-enter">
                  {/* PART A: Guided Practice */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-serif-display text-lg font-semibold world-text">
                          Part A · Guided Practice (With Progressive Hints)
                        </h3>
                        <p className="text-xs world-text-muted">
                          Attempt each item first. Use one hint at a time when stuck — answers are never revealed before you check.
                        </p>
                      </div>
                      <span className="text-xs font-mono tabular-nums world-text-soft">
                        Solved:{' '}
                        {combinedPracticeQuestions.filter((item) =>
                          activeLessonProg.practiceSolvedIds.includes(item.question.id)
                        ).length}
                        /{combinedPracticeQuestions.length}
                      </span>
                    </div>

                    {combinedPracticeQuestions.map(({ question: q, isRemediation }, idx) => {
                      const checked = practiceChecked[q.id];
                      const hintsRevealed = activeLessonProg.hintsUsedByQId[q.id] ?? 0;
                      const hasAnswer =
                        q.format === 'multiple_choice' || q.format === 'true_false'
                          ? typeof practiceChoices[q.id] === 'number'
                          : Boolean((practiceTexts[q.id] ?? '').trim());

                      return (
                        <div key={q.id} className="world-inset p-5 space-y-3.5">
                          <div className="flex flex-wrap items-start justify-between gap-2 text-[11px] world-text-soft">
                            <span>
                              {isRemediation ? 'Targeted Extra Practice · ' : `Practice ${idx + 1} · `}
                              {getFormatLabel(q.format)} · {q.conceptTag}
                            </span>
                            {checked && (
                              <span
                                className="font-semibold"
                                style={{
                                  color: checked.isCorrect
                                    ? 'var(--accent-sage)'
                                    : 'var(--accent-primary)',
                                }}
                              >
                                {checked.isCorrect ? 'Correct' : 'Not yet'}
                              </span>
                            )}
                          </div>

                          <div className="text-sm font-medium world-text leading-relaxed">
                            <KhanMathText text={q.prompt} />
                          </div>

                          {renderQuestionInput(
                            q,
                            practiceChoices[q.id],
                            practiceTexts[q.id],
                            (choice) => {
                              setPracticeChoices((prev) => ({ ...prev, [q.id]: choice }));
                              if (checked) {
                                setPracticeChecked((prev) => {
                                  const copy = { ...prev };
                                  delete copy[q.id];
                                  return copy;
                                });
                              }
                            },
                            (val) => {
                              setPracticeTexts((prev) => ({ ...prev, [q.id]: val }));
                              if (checked) {
                                setPracticeChecked((prev) => {
                                  const copy = { ...prev };
                                  delete copy[q.id];
                                  return copy;
                                });
                              }
                            },
                            Boolean(checked),
                            Boolean(checked?.isCorrect),
                            false
                          )}

                          {hintsRevealed > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {q.hints.slice(0, hintsRevealed).map((hint, hIdx) => (
                                <div
                                  key={hIdx}
                                  className="flex items-start gap-2 text-xs world-text-muted px-3 py-2 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)]"
                                >
                                  <Lightbulb className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--accent-primary)]" />
                                  <span>
                                    <strong className="world-text font-medium">Hint {hIdx + 1}:</strong>{' '}
                                    <KhanMathText text={hint} />
                                  </span>
                                </div>
                              ))}
                              {q.desmosTip && hintsRevealed === q.hints.length && (
                                <div className="text-xs world-text-muted px-3 py-2 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)]">
                                  <strong className="world-text font-medium">Desmos tip:</strong> {q.desmosTip}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={!hasAnswer}
                              onClick={() => handleCheckPracticeQuestion(q)}
                              className="world-btn-primary px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-45"
                            >
                              Check Answer
                            </button>
                            {hintsRevealed < q.hints.length && !checked?.isCorrect && (
                              <button
                                type="button"
                                onClick={() => handleRevealHint(q)}
                                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
                              >
                                <HelpCircle className="w-3.5 h-3.5" />
                                Show Hint ({hintsRevealed}/{q.hints.length})
                              </button>
                            )}
                            {checked && !checked.isCorrect && (
                              <button
                                type="button"
                                onClick={() =>
                                  askAstraForAlternativeExplanation(
                                    q.prompt,
                                    q.conceptTag,
                                    q.explanationIncorrect
                                  )
                                }
                                className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap cursor-pointer"
                              >
                                <MessageCircle className="w-3 h-3 text-[var(--accent-primary)]" />
                                Ask Astra why
                              </button>
                            )}
                          </div>

                          {checked && (
                            <div
                              className="p-3.5 rounded-xl border text-xs space-y-1 leading-relaxed"
                              style={{
                                borderColor: checked.isCorrect
                                  ? 'var(--accent-sage)'
                                  : 'var(--accent-primary)',
                                backgroundColor: checked.isCorrect
                                  ? 'color-mix(in srgb, var(--accent-sage) 10%, transparent)'
                                  : 'var(--accent-primary-soft)',
                              }}
                            >
                              <div className="font-semibold world-text">
                                {checked.isCorrect ? 'Well reasoned:' : 'Diagnosis:'}
                              </div>
                              <p className="world-text-muted">
                                <KhanMathText
                                  text={checked.isCorrect ? q.explanationCorrect : q.explanationIncorrect}
                                />
                              </p>
                              {!checked.isCorrect && (
                                <p className="world-text-soft">
                                  <strong className="world-text font-medium">Misconception:</strong>{' '}
                                  <KhanMathText text={q.misconception} />
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* PART B: Separate 4-Question Hintless Mastery Quiz */}
                  <div className="space-y-4 pt-6 border-t border-[var(--world-border-strong)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-serif-display text-lg font-semibold world-text">
                          Part B · Lesson Mastery Quiz (No Hints · Pass ≥75%)
                        </h3>
                        <p className="text-xs world-text-muted">
                          Score at least{' '}
                          <span className="font-mono font-semibold world-text">
                            {Math.ceil(activeLesson.stage4MasteryCheck.length * 0.75)}/
                            {activeLesson.stage4MasteryCheck.length}
                          </span>{' '}
                          to unlock the next lesson.
                        </p>
                      </div>
                      {activeLessonProg.proficient && (
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-semibold"
                          style={{ color: 'var(--accent-sage)' }}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {activeExamProg.passed ? 'Mastered' : 'Proficient'}
                        </span>
                      )}
                    </div>

                    {activeLesson.stage4MasteryCheck.map((q, idx) => {
                      const isMissed = masteryResult?.missedIds.includes(q.id) ?? false;
                      const isRight = Boolean(masteryResult && !isMissed);

                      return (
                        <div key={q.id} className="world-inset p-5 space-y-3">
                          <div className="text-[11px] world-text-soft">
                            Quiz {idx + 1}/{activeLesson.stage4MasteryCheck.length} · {getFormatLabel(q.format)} · {q.conceptTag}
                          </div>
                          <div className="text-sm font-medium world-text leading-relaxed">
                            <KhanMathText text={q.prompt} />
                          </div>
                          {renderQuestionInput(
                            q,
                            masteryChoices[q.id],
                            masteryTexts[q.id],
                            (choice) => setMasteryChoices((prev) => ({ ...prev, [q.id]: choice })),
                            (val) => setMasteryTexts((prev) => ({ ...prev, [q.id]: val })),
                            Boolean(masteryResult),
                            isRight,
                            Boolean(masteryResult)
                          )}
                          {masteryResult && (
                            <div className="text-xs world-text-muted pt-2 border-t border-[var(--world-border)] leading-relaxed flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                              <div className="space-y-1">
                                <div>
                                  <strong
                                    className="font-semibold"
                                    style={{ color: isRight ? 'var(--accent-sage)' : 'var(--accent-primary)' }}
                                  >
                                    {isRight ? 'Correct: ' : 'Needs review: '}
                                  </strong>
                                  <KhanMathText text={isRight ? q.explanationCorrect : q.explanationIncorrect} />
                                </div>
                                {!isRight && (
                                  <div className="world-text-soft">
                                    <strong className="world-text font-medium">Misconception:</strong>{' '}
                                    <KhanMathText text={q.misconception} />
                                  </div>
                                )}
                              </div>
                              {!isRight && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    askAstraForAlternativeExplanation(
                                      q.prompt,
                                      q.conceptTag,
                                      q.explanationIncorrect
                                    )
                                  }
                                  className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <MessageCircle className="w-3 h-3 text-[var(--accent-primary)]" />
                                  Explain differently
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {!masteryResult ? (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[11px] world-text-soft">
                          Complete all {activeLesson.stage4MasteryCheck.length} quiz questions before submitting.
                        </span>
                        <button
                          type="button"
                          disabled={!masteryAllAnswered}
                          onClick={handleSubmitMasteryCheck}
                          className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-45"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Submit Mastery Quiz
                        </button>
                      </div>
                    ) : (
                      <div
                        className="p-5 rounded-xl border space-y-3"
                        style={{
                          borderColor: masteryResult.passed ? 'var(--accent-sage)' : 'var(--accent-primary)',
                          backgroundColor: masteryResult.passed
                            ? 'color-mix(in srgb, var(--accent-sage) 10%, transparent)'
                            : 'var(--accent-primary-soft)',
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-serif-display text-lg font-semibold world-text">
                            {masteryResult.passed
                              ? 'Proficient Earned — Next Step Unlocked'
                              : 'Not Proficient Yet — Targeted Remediation Ready'}
                          </h4>
                          <span className="font-mono tabular-nums text-base font-bold world-text">
                            {masteryResult.score}/{masteryResult.total}
                          </span>
                        </div>

                        {masteryResult.passed ? (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs world-text-muted">
                              {nextLessonInUnit
                                ? `Next unlocked: Lesson ${nextLessonInUnit.order} (${nextLessonInUnit.title}).`
                                : unitExamUnlockedNow
                                ? `All lessons in Unit ${activeUnit.order} are proficient — Unit Test unlocked!`
                                : ''}
                            </p>
                            {nextLessonInUnit ? (
                              <button
                                type="button"
                                onClick={() => selectLesson(activeUnit.id, nextLessonInUnit.id, 'intro')}
                                className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                              >
                                Next Lesson: {nextLessonInUnit.title}
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            ) : unitExamUnlockedNow ? (
                              <button
                                type="button"
                                onClick={() => selectUnitExam(activeUnit.id)}
                                className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                              >
                                Start Unit {activeUnit.order} Test
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            ) : null}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <p className="text-xs world-text-muted leading-relaxed">
                              Weak concepts detected:{' '}
                              <strong className="world-text">
                                {masteryResult.weakConcepts.join(', ') || activeLesson.singleConceptFocus}
                              </strong>
                              . The next lesson stays locked until you pass ≥75%.
                            </p>
                            {remediationError && (
                              <div className="text-xs p-2.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--world-surface)] world-text">
                                {remediationError}
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={remediationLoading}
                                onClick={handleGenerateTargetedPractice}
                                className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-60"
                              >
                                {remediationLoading ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    Generating Practice...
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="w-3.5 h-3.5" />
                                    Generate New Targeted Practice
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={resetTransient}
                                className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Retry Mastery Quiz
                              </button>
                              <button
                                type="button"
                                onClick={() => askAstraForAlternativeExplanation()}
                                className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                                Re-teach with Astra
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* UNIT TEST VIEW (8–10 MIXED-FORMAT QUESTIONS, >= 75% TO MASTER UNIT & UNLOCK NEXT UNIT) */
            <div className="world-panel p-5 sm:p-7 space-y-6 motion-tab-enter">
              <header className="space-y-2 border-b border-[var(--world-border)] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs world-text-soft">
                  <span>Unit {activeUnit.order} Test · Mixed Format · No Hints</span>
                  <span className="font-mono tabular-nums">
                    Pass ≥{Math.round(activeUnit.unitExam.passingScoreRatio * 100)}%
                    {activeExamProg.passed ? ' · Mastered' : ''}
                  </span>
                </div>
                <h2 className="font-serif-display text-2xl font-semibold world-text">
                  {activeUnit.unitExam.title}
                </h2>
                <p className="text-sm world-text-muted leading-relaxed">
                  Passing this unit test upgrades all lessons in {activeUnit.title} to <strong>Mastered</strong>
                  {nextUnit ? ` and unlocks Unit ${nextUnit.order}: ${nextUnit.title}.` : '.'}
                </p>
              </header>

              {activeUnit.unitExam.questions.map((q, idx) => {
                const isMissed = examResult?.missedIds.includes(q.id) ?? false;
                const isRight = Boolean(examResult && !isMissed);
                const lessonRef = activeUnit.lessons.find((l) => l.id === q.lessonId);

                return (
                  <div key={q.id} className="world-inset p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] world-text-soft">
                      <span>
                        Q{idx + 1}/{activeUnit.unitExam.questions.length} · {getFormatLabel(q.format)} · {q.conceptTag}
                      </span>
                      {lessonRef && <span>Lesson {lessonRef.order}</span>}
                    </div>
                    <div className="text-sm font-medium world-text leading-relaxed">
                      <KhanMathText text={q.prompt} />
                    </div>
                    {renderQuestionInput(
                      q,
                      examChoices[q.id],
                      examTexts[q.id],
                      (choice) => setExamChoices((prev) => ({ ...prev, [q.id]: choice })),
                      (val) => setExamTexts((prev) => ({ ...prev, [q.id]: val })),
                      Boolean(examResult),
                      isRight,
                      Boolean(examResult)
                    )}
                    {examResult && (
                      <div className="text-xs world-text-muted pt-2 border-t border-[var(--world-border)] leading-relaxed space-y-1.5">
                        <div>
                          <strong
                            className="font-semibold"
                            style={{ color: isRight ? 'var(--accent-sage)' : 'var(--accent-primary)' }}
                          >
                            {isRight ? 'Correct: ' : 'Needs revision: '}
                          </strong>
                          <KhanMathText text={isRight ? q.explanationCorrect : q.explanationIncorrect} />
                        </div>
                        {!isRight && (
                          <div className="flex flex-wrap gap-2">
                            {lessonRef && (
                              <button
                                type="button"
                                onClick={() => selectLesson(activeUnit.id, lessonRef.id, 'intro')}
                                className="world-btn-soft px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                              >
                                Review Lesson {lessonRef.order}: {lessonRef.title}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                askAstraForAlternativeExplanation(
                                  q.prompt,
                                  q.conceptTag,
                                  q.explanationIncorrect
                                )
                              }
                              className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                            >
                              <MessageCircle className="w-3 h-3 text-[var(--accent-primary)]" />
                              Ask Astra
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {!examResult ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--world-border)]">
                  <span className="text-[11px] world-text-soft">
                    Complete all {activeUnit.unitExam.questions.length} questions to submit your Unit Test.
                  </span>
                  <button
                    type="button"
                    disabled={!examAllAnswered}
                    onClick={handleSubmitUnitExam}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-45"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    Submit Unit Test
                  </button>
                </div>
              ) : (
                <div
                  className="p-5 rounded-xl border space-y-3"
                  style={{
                    borderColor: examResult.passed ? 'var(--accent-sage)' : 'var(--accent-primary)',
                    backgroundColor: examResult.passed
                      ? 'color-mix(in srgb, var(--accent-sage) 10%, transparent)'
                      : 'var(--accent-primary-soft)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif-display text-lg font-semibold world-text">
                      {examResult.passed
                        ? `Unit ${activeUnit.order} Mastered`
                        : `Unit ${activeUnit.order} — Revision Recommended`}
                    </h3>
                    <span className="font-mono tabular-nums text-base font-bold world-text">
                      {examResult.score}/{examResult.total} ({Math.round((examResult.score / examResult.total) * 100)}%)
                    </span>
                  </div>

                  {examResult.weakByLesson.length > 0 && (
                    <div className="space-y-1.5 text-xs">
                      <div className="font-semibold world-text">Recommended Revision Lessons:</div>
                      <div className="flex flex-wrap gap-2">
                        {examResult.weakByLesson.map((item) => (
                          <button
                            key={item.lessonId}
                            type="button"
                            onClick={() => selectLesson(activeUnit.id, item.lessonId, 'practice')}
                            className="world-btn-soft px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                          >
                            Revise {item.lessonTitle} ({item.count} missed)
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {examResult.passed && nextUnit && (
                      <button
                        type="button"
                        onClick={() => selectLesson(nextUnit.id, nextUnit.lessons[0].id, 'intro')}
                        className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                      >
                        Start Unit {nextUnit.order}: {nextUnit.title}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setExamChoices({});
                        setExamTexts({});
                        setExamResult(null);
                      }}
                      className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retake Unit Test
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <KhanCourseCreatorModal
        open={creatorOpen}
        onClose={() => setCreatorOpen(false)}
        onCourseCreated={handleCourseCreated}
      />
    </section>
  );
};
