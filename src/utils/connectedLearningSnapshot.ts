export interface LanguageAcademySnapshot {
  id: 'toefl' | 'det' | 'german' | 'hsk';
  label: string;
  storageKey: string;
  started: boolean;
  selectedLevelId: string | null;
  vocabLearnedCount: number;
  vocabWeakCount: number;
  grammarMasteredCount: number;
  listeningCompletedCount: number;
  speakingCompletedCount: number;
  writingSubmissionsCount: number;
  openMistakesCount: number;
  repeatedMistakesCount: number;
  simAttemptsCount: number;
  latestSimPct: number | null;
  bestSimPct: number | null;
  xpTotal: number;
  streakDaysCount: number;
  recentMistakeTopics: string[];
}

export interface Khan13CourseSnapshot {
  id: 'math' | 'sat' | 'act';
  label: string;
  storageKey: string;
  started: boolean;
  skillsStarted: number;
  skillsMastered: number;
  skillsNeedingReview: number;
  checkpointsCompleted: number;
  unitTestsCompleted: number;
  attemptCount: number;
  averagePracticeAccuracyPct: number | null;
  latestUnitTestPct: number | null;
  openMistakesCount: number;
  totalMinutesRecorded: number;
  recentWeakSkills: string[];
}

export interface ConnectedLearningSnapshot {
  languages: {
    toefl: LanguageAcademySnapshot;
    det: LanguageAcademySnapshot;
    german: LanguageAcademySnapshot;
    hsk: LanguageAcademySnapshot;
  };
  courses: {
    math: Khan13CourseSnapshot;
    sat: Khan13CourseSnapshot;
    act: Khan13CourseSnapshot;
  };
  legacyMathTopicsCompleted: number;
}

function readLangNamespace(
  id: 'toefl' | 'det' | 'german' | 'hsk',
  label: string,
  storageKey: string
): LanguageAcademySnapshot {
  const empty: LanguageAcademySnapshot = {
    id,
    label,
    storageKey,
    started: false,
    selectedLevelId: null,
    vocabLearnedCount: 0,
    vocabWeakCount: 0,
    grammarMasteredCount: 0,
    listeningCompletedCount: 0,
    speakingCompletedCount: 0,
    writingSubmissionsCount: 0,
    openMistakesCount: 0,
    repeatedMistakesCount: 0,
    simAttemptsCount: 0,
    latestSimPct: null,
    bestSimPct: null,
    xpTotal: 0,
    streakDaysCount: 0,
    recentMistakeTopics: [],
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const v2 = (parsed?.dashboardV2 ?? null) as Record<string, unknown> | null;
    if (!v2 || typeof v2 !== 'object') return empty;

    const arrLen = (k: string) => (Array.isArray(v2[k]) ? (v2[k] as unknown[]).length : 0);
    const mistakes = Array.isArray(v2.mistakes) ? (v2.mistakes as Array<Record<string, unknown>>) : [];
    const openMistakes = mistakes.filter((m) => !m.resolved);
    const repeatedMistakes = openMistakes.filter((m) => Number(m.repeatCount || 1) >= 2);
    const sims = Array.isArray(v2.simAttempts)
      ? (v2.simAttempts as Array<Record<string, unknown>>)
      : [];
    const simScores = sims
      .map((s) => (typeof s.scorePct === 'number' && Number.isFinite(s.scorePct) ? s.scorePct : null))
      .filter((n): n is number => n !== null);

    const vocabLearnedCount = arrLen('learnedVocabIds');
    const grammarMasteredCount = arrLen('masteredGrammarIds');
    const listeningCompletedCount = arrLen('completedListeningIds');
    const speakingCompletedCount = arrLen('completedSpeakingIds');
    const writingSubmissionsCount = arrLen('writingSubmissions');
    const simAttemptsCount = sims.length;
    const started =
      vocabLearnedCount +
        grammarMasteredCount +
        listeningCompletedCount +
        speakingCompletedCount +
        writingSubmissionsCount +
        simAttemptsCount +
        openMistakes.length >
      0;

    return {
      id,
      label,
      storageKey,
      started,
      selectedLevelId: typeof v2.selectedLevelId === 'string' ? v2.selectedLevelId : null,
      vocabLearnedCount,
      vocabWeakCount: arrLen('weakVocabIds'),
      grammarMasteredCount,
      listeningCompletedCount,
      speakingCompletedCount,
      writingSubmissionsCount,
      openMistakesCount: openMistakes.length,
      repeatedMistakesCount: repeatedMistakes.length,
      simAttemptsCount,
      latestSimPct: simScores.length > 0 ? Math.round(simScores[0]) : null,
      bestSimPct: simScores.length > 0 ? Math.round(Math.max(...simScores)) : null,
      xpTotal: typeof v2.xpTotal === 'number' ? v2.xpTotal : 0,
      streakDaysCount: arrLen('streakDates'),
      recentMistakeTopics: openMistakes
        .slice(0, 4)
        .map((m) => String(m.category || 'General') + ': ' + String(m.prompt || '').slice(0, 60)),
    };
  } catch {
    return empty;
  }
}

function readKhan13Namespace(
  id: 'math' | 'sat' | 'act',
  label: string,
  storageKey: string
): Khan13CourseSnapshot {
  const empty: Khan13CourseSnapshot = {
    id,
    label,
    storageKey,
    started: false,
    skillsStarted: 0,
    skillsMastered: 0,
    skillsNeedingReview: 0,
    checkpointsCompleted: 0,
    unitTestsCompleted: 0,
    attemptCount: 0,
    averagePracticeAccuracyPct: null,
    latestUnitTestPct: null,
    openMistakesCount: 0,
    totalMinutesRecorded: 0,
    recentWeakSkills: [],
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const skills =
      parsed.skills && typeof parsed.skills === 'object'
        ? (parsed.skills as Record<string, Record<string, unknown>>)
        : {};
    const checkpoints =
      parsed.checkpoints && typeof parsed.checkpoints === 'object'
        ? (parsed.checkpoints as Record<string, Record<string, unknown>>)
        : {};
    const unitTests =
      parsed.unitTests && typeof parsed.unitTests === 'object'
        ? (parsed.unitTests as Record<string, Record<string, unknown>>)
        : {};
    const attemptHistory = Array.isArray(parsed.attemptHistory) ? parsed.attemptHistory : [];
    const mistakes = Array.isArray(parsed.mistakes)
      ? (parsed.mistakes as Array<Record<string, unknown>>)
      : [];

    const skillEntries = Object.entries(skills);
    let skillsStarted = 0;
    let skillsMastered = 0;
    let skillsNeedingReview = 0;
    let totalCorrect = 0;
    let totalAnswered = 0;
    const weakSkills: string[] = [];

    for (const [skillId, st] of skillEntries) {
      const level = String(st?.level || 'not_started');
      const attempts = Number(st?.practiceAttempts || 0);
      if (level !== 'not_started' || attempts > 0 || Boolean(st?.learnOpened)) {
        skillsStarted += 1;
      }
      if (level === 'mastered') skillsMastered += 1;
      if (Boolean(st?.needsReview)) {
        skillsNeedingReview += 1;
        weakSkills.push(skillId);
      }
      totalCorrect += Number(st?.practiceTotalCorrect || 0);
      totalAnswered += Number(st?.practiceTotalAnswered || 0);
    }

    const utVals = Object.values(unitTests);
    const utScores = utVals
      .map((u) => (typeof u?.bestScorePct === 'number' ? u.bestScorePct : typeof u?.scorePct === 'number' ? u.scorePct : null))
      .filter((n): n is number => n !== null);

    const openMistakesCount = mistakes.filter((m) => !m.resolved).length;
    const totalMinutesRecorded =
      typeof parsed.totalTimeSpentSeconds === 'number'
        ? Math.round(parsed.totalTimeSpentSeconds / 60)
        : 0;

    return {
      id,
      label,
      storageKey,
      started: skillsStarted > 0 || attemptHistory.length > 0 || utVals.length > 0,
      skillsStarted,
      skillsMastered,
      skillsNeedingReview,
      checkpointsCompleted: Object.keys(checkpoints).length,
      unitTestsCompleted: utVals.length,
      attemptCount: attemptHistory.length,
      averagePracticeAccuracyPct:
        totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null,
      latestUnitTestPct: utScores.length > 0 ? Math.round(utScores[utScores.length - 1]) : null,
      openMistakesCount,
      totalMinutesRecorded,
      recentWeakSkills: weakSkills.slice(0, 5),
    };
  } catch {
    return empty;
  }
}

function readLegacyMathCount(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem('khan_mastery_progress_v1');
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return Object.keys(parsed ?? {}).length;
  } catch {
    return 0;
  }
}

/**
 * Reads all separate, isolated learning storage namespaces without ever mixing
 * Chinese, German, TOEFL, DET, Mathematics, Digital SAT, or ACT progress.
 */
export function buildConnectedLearningSnapshot(): ConnectedLearningSnapshot {
  return {
    languages: {
      toefl: readLangNamespace('toefl', 'TOEFL iBT Mastery', 'lang_academy_toefl_v1'),
      det: readLangNamespace('det', 'Duolingo English Test (DET)', 'lang_academy_det_v1'),
      german: readLangNamespace('german', 'German TestDaF / DSH', 'lang_academy_german_v1'),
      hsk: readLangNamespace('hsk', 'Chinese HSK Mastery', 'lang_academy_hsk_v1'),
    },
    courses: {
      math: readKhan13Namespace('math', 'Mathematics Mastery (13-Unit)', 'khan13_math_mastery_v1'),
      sat: readKhan13Namespace('sat', 'Digital SAT Practice (13-Unit)', 'khan13_sat_adaptive_v1'),
      act: readKhan13Namespace('act', 'ACT Science Prep (13-Unit)', 'khan13_act_science_v1'),
    },
    legacyMathTopicsCompleted: readLegacyMathCount(),
  };
}
