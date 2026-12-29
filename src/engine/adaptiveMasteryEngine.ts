import type { ActivityRecord } from '../types/foundation';
import type {
  AdaptiveCourse,
  AdaptiveMasteryState,
  AdaptiveQuestion,
  CoreLearningPathwayId,
  StudyDocumentRecord,
  UnitMasteryRecord,
  XpAuditEntry,
} from '../types/adaptiveLearning';

export interface PathwayCatalogMeta {
  id: CoreLearningPathwayId;
  label: string;
  shortLabel: string;
  group: 'core_five' | 'country_exam' | 'specialized';
  countryOrExamTag: string;
  defaultCollection: string;
  description: string;
  acceptedExamples: string;
}

export const ADAPTIVE_PATHWAY_META: Record<CoreLearningPathwayId, PathwayCatalogMeta> = {
  mathematics: {
    id: 'mathematics',
    label: 'Mathematics Mastery',
    shortLabel: 'Mathematics',
    group: 'core_five',
    countryOrExamTag: 'Core STEM',
    defaultCollection: 'Mathematics Problem Sets & Proofs',
    description: 'Functions, algebra, calculus, probability, and proof strategies without test-prep clutter.',
    acceptedExamples: 'Problem set PDFs, textbook chapters, formula sheets, scanned whiteboard notes, CSV datasets',
  },
  english_literature: {
    id: 'english_literature',
    label: 'English Language & Literature',
    shortLabel: 'English & Lit',
    group: 'core_five',
    countryOrExamTag: 'Core Humanities',
    defaultCollection: 'Literature & Rhetoric Readings',
    description: 'Close reading, literary devices, rhetorical structure, syntax, and evidence-backed textual analysis.',
    acceptedExamples: 'Literary excerpts, annotated poems, lecture slides (PPTX), rhetoric guides (DOCX/PDF)',
  },
  sat_prep: {
    id: 'sat_prep',
    label: 'SAT Practice & Drills',
    shortLabel: 'Digital SAT',
    group: 'core_five',
    countryOrExamTag: 'USA · Digital SAT',
    defaultCollection: 'Digital SAT Practice & Bluebook Notes',
    description: 'Two-pane Digital SAT Reading, Writing conventions, and high-trap quantitative algebra drills.',
    acceptedExamples: 'SAT practice PDFs, Bluebook mistake logs (CSV/MD), vocabulary decks, math formula notes',
  },
  ielts_det: {
    id: 'ielts_det',
    label: 'IELTS & Duolingo English Test Preparation',
    shortLabel: 'IELTS & DET',
    group: 'core_five',
    countryOrExamTag: 'Global · IELTS / DET',
    defaultCollection: 'IELTS & DET Listening / Reading Vault',
    description: 'Academic reading True/False/Not Given logic, Band 8+ lexical cohesion, and DET adaptive reading.',
    acceptedExamples: 'IELTS reading passages, audio listening clips (MP3/WAV), speaking prompts, DET practice sheets',
  },
  essay_writing: {
    id: 'essay_writing',
    label: 'Essay Improvement & Preparation',
    shortLabel: 'Essay Studio',
    group: 'core_five',
    countryOrExamTag: 'Admissions & Academic Writing',
    defaultCollection: 'Essay Drafts, Prompts & Rubrics',
    description: 'Admissions narratives, analytical arguments, thesis precision, revision diagnostics, and rubrics.',
    acceptedExamples: 'Essay drafts (DOCX/MD), university prompt sheets, admissions rubrics, mentor feedback notes',
  },
  act_prep: {
    id: 'act_prep',
    label: 'ACT Science & Reading',
    shortLabel: 'ACT',
    group: 'country_exam',
    countryOrExamTag: 'USA · ACT',
    defaultCollection: 'ACT Data Tables & Passages',
    description: 'Dedicated ACT scientific data interpretation, conflicting viewpoints, and rapid English conventions.',
    acceptedExamples: 'ACT science lab CSV tables, practice PDFs, passage breakdowns',
  },
  toefl_prep: {
    id: 'toefl_prep',
    label: 'TOEFL iBT Academic Prep',
    shortLabel: 'TOEFL iBT',
    group: 'country_exam',
    countryOrExamTag: 'USA / Canada · TOEFL iBT',
    defaultCollection: 'TOEFL Lectures & Academic Readings',
    description: 'University-lecture synthesis, academic reading inference, and integrated speaking/writing cues.',
    acceptedExamples: 'TOEFL reading PDFs, lecture audio (MP3/WAV), note-taking templates',
  },
  german_testdaf: {
    id: 'german_testdaf',
    label: 'German Language & TestDaF',
    shortLabel: 'German / TestDaF',
    group: 'country_exam',
    countryOrExamTag: 'Germany · TestDaF / DSH',
    defaultCollection: 'TestDaF & Studienkolleg Deutsch',
    description: 'Academic German syntax, Leseverstehen, Grafikbeschreibung, and Studienkolleg readiness.',
    acceptedExamples: 'German reading PDFs, Konjunktiv/Passiv grammar notes, TestDaF audio',
  },
  chinese_hsk: {
    id: 'chinese_hsk',
    label: 'Chinese HSK Mastery',
    shortLabel: 'Chinese HSK',
    group: 'country_exam',
    countryOrExamTag: 'China · HSK 4–6',
    defaultCollection: 'HSK Vocabulary & Reading Packs',
    description: 'Dedicated Chinese HSK grammar structures, measure words, character recognition, and reading passages.',
    acceptedExamples: 'HSK vocabulary CSVs, grammar PDFs, listening audio recordings',
  },
  entrance_exams: {
    id: 'entrance_exams',
    label: 'University Entrance Exams',
    shortLabel: 'Entrance Exams',
    group: 'country_exam',
    countryOrExamTag: 'Global · TestAS / TMUA / STEP',
    defaultCollection: 'University Entrance & TestAS Vault',
    description: 'Quantitative reasoning, formal logic, and subject-specific entrance exam drills (TestAS, TMUA, CSAT).',
    acceptedExamples: 'Past entrance exam papers (PDF), proof slides (PPTX), scanned worked solutions',
  },
  business_academy: {
    id: 'business_academy',
    label: 'Business & Internship Academy',
    shortLabel: 'Business Academy',
    group: 'specialized',
    countryOrExamTag: 'Business Literacy',
    defaultCollection: 'Business Case Studies & Financial Models',
    description: 'Strictly business, entrepreneurship, finance, technology strategy, and career preparation.',
    acceptedExamples: 'Case study PDFs, financial model CSVs, pitch deck PPTX, interview guides',
  },
  computer_science: {
    id: 'computer_science',
    label: 'Computer Science & AI',
    shortLabel: 'CS & AI',
    group: 'specialized',
    countryOrExamTag: 'STEM · CS',
    defaultCollection: 'Algorithms & Systems Notes',
    description: 'Algorithms, data structures, systems design, and machine learning foundations.',
    acceptedExamples: 'Lecture slides (PPTX), algorithm PDFs, Markdown notes, datasets (CSV)',
  },
  custom: {
    id: 'custom',
    label: 'Custom Uploaded Course',
    shortLabel: 'Custom Study',
    group: 'specialized',
    countryOrExamTag: 'Personal Study Vault',
    defaultCollection: 'Personal Study Materials',
    description: 'Any academic subject uploaded directly from your files, slides, images, audio, or video.',
    acceptedExamples: 'PDF, DOCX, PPTX, TXT/MD, CSV, PNG/JPG OCR, MP3/WAV audio, MP4 video',
  },
};

export const CORE_FIVE_PATHWAY_IDS: CoreLearningPathwayId[] = [
  'mathematics',
  'english_literature',
  'sat_prep',
  'ielts_det',
  'essay_writing',
];

export const COUNTRY_EXAM_PATHWAY_IDS: CoreLearningPathwayId[] = [
  'act_prep',
  'toefl_prep',
  'german_testdaf',
  'chinese_hsk',
  'entrance_exams',
];

function addDaysIso(base: Date, days: number): string {
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next.toISOString().slice(0, 10);
}

export function evaluateUnitMasteryState(
  record: UnitMasteryRecord,
  options?: { latestAssessmentPct?: number; nowDate?: Date }
): {
  state: AdaptiveMasteryState;
  masteryPct: number;
  nextReviewDate: string | null;
} {
  const now = options?.nowDate ?? new Date();
  const scores: { weight: number; value: number }[] = [];

  if (record.practiceBestPct !== null) scores.push({ weight: 0.15, value: record.practiceBestPct });
  if (record.quiz1BestPct !== null) scores.push({ weight: 0.25, value: record.quiz1BestPct });
  if (record.quiz2BestPct !== null) scores.push({ weight: 0.25, value: record.quiz2BestPct });
  if (record.unitTestBestPct !== null) scores.push({ weight: 0.35, value: record.unitTestBestPct });

  const totalAttempts = record.attemptsCount;
  const lessonsViewed = record.lessonsViewedIds.length;

  if (totalAttempts === 0 && lessonsViewed === 0 && scores.length === 0) {
    return { state: 'Not Started', masteryPct: 0, nextReviewDate: null };
  }

  if (scores.length === 0) {
    return {
      state: 'Learning',
      masteryPct: Math.min(18, lessonsViewed * 6),
      nextReviewDate: addDaysIso(now, 1),
    };
  }

  const weightSum = scores.reduce((sum, s) => sum + s.weight, 0);
  const weightedAvg = scores.reduce((sum, s) => sum + s.weight * s.value, 0) / weightSum;
  const coverageFactor = Math.min(1, 0.55 + weightSum * 0.45);
  const masteryPct = Math.max(0, Math.min(100, Math.round(weightedAvg * coverageFactor)));

  const totalMissed = Object.values(record.missedConceptCounts).reduce((a, b) => a + b, 0);

  if (options?.latestAssessmentPct !== undefined && options.latestAssessmentPct < 55 && totalAttempts >= 2) {
    return {
      state: 'Needs Revision',
      masteryPct: Math.min(masteryPct, 58),
      nextReviewDate: addDaysIso(now, 1),
    };
  }

  if (record.lastAssessedAt) {
    const daysSince = Math.floor((now.getTime() - new Date(record.lastAssessedAt).getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince >= 14 && masteryPct >= 50 && totalMissed > 0) {
      return {
        state: 'Needs Revision',
        masteryPct,
        nextReviewDate: addDaysIso(now, 0),
      };
    }
  }

  const hasQuiz1 = (record.quiz1BestPct ?? 0) >= 75;
  const hasQuiz2 = (record.quiz2BestPct ?? 0) >= 75;
  const hasStrongUnitTest = (record.unitTestBestPct ?? 0) >= 85;
  if (hasStrongUnitTest && (hasQuiz1 || hasQuiz2) && masteryPct >= 85) {
    return {
      state: 'Mastered',
      masteryPct: Math.max(90, masteryPct),
      nextReviewDate: addDaysIso(now, 21),
    };
  }

  if (((record.unitTestBestPct ?? 0) >= 75 || (hasQuiz1 && hasQuiz2)) && masteryPct >= 75) {
    return {
      state: 'Proficient',
      masteryPct,
      nextReviewDate: addDaysIso(now, 10),
    };
  }

  if (masteryPct >= 62 || (record.quiz1BestPct ?? 0) >= 65 || (record.quiz2BestPct ?? 0) >= 65) {
    return {
      state: 'Developing',
      masteryPct,
      nextReviewDate: addDaysIso(now, 5),
    };
  }

  if (masteryPct >= 45 || (record.practiceBestPct ?? 0) >= 60) {
    return {
      state: 'Familiar',
      masteryPct,
      nextReviewDate: addDaysIso(now, 3),
    };
  }

  if (totalAttempts >= 2 && masteryPct < 45) {
    return {
      state: 'Needs Revision',
      masteryPct,
      nextReviewDate: addDaysIso(now, 1),
    };
  }

  return {
    state: 'Learning',
    masteryPct,
    nextReviewDate: addDaysIso(now, 1),
  };
}

export function createEmptyUnitMastery(
  courseId: string,
  unitId: string,
  pathwayId: CoreLearningPathwayId
): UnitMasteryRecord {
  return {
    courseId,
    unitId,
    pathwayId,
    state: 'Not Started',
    masteryPct: 0,
    lessonsViewedIds: [],
    quiz1BestPct: null,
    quiz2BestPct: null,
    practiceBestPct: null,
    unitTestBestPct: null,
    finalTestBestPct: null,
    attemptsCount: 0,
    missedConceptCounts: {},
    nextReviewDate: null,
    lastAssessedAt: null,
    updatedAt: new Date().toISOString(),
  };
}

export interface AdaptiveQuestionAnswerInput {
  selectedIndex?: number;
  textAnswer?: string;
  matchingSelections?: Record<string, string>;
}

export function gradeAdaptiveQuestion(
  question: AdaptiveQuestion,
  input: AdaptiveQuestionAnswerInput
): {
  isCorrect: boolean;
  displayUserAnswer: string;
  displayCorrectAnswer: string;
} {
  if (question.format === 'multiple_choice' || question.format === 'true_false') {
    const opts = question.options ?? (question.format === 'true_false' ? ['True', 'False'] : []);
    const correctIdx = question.correctIndex ?? 0;
    const isCorrect = input.selectedIndex === correctIdx;
    return {
      isCorrect,
      displayUserAnswer:
        input.selectedIndex !== undefined && opts[input.selectedIndex]
          ? opts[input.selectedIndex]
          : '(No choice selected)',
      displayCorrectAnswer: opts[correctIdx] ?? 'Correct Option',
    };
  }

  if (question.format === 'fill_in_blank') {
    const raw = (input.textAnswer ?? '').trim();
    const norm = raw.toLowerCase().replace(/\s+/g, ' ');
    const accepted = (question.acceptedAnswers ?? (question.correctText ? [question.correctText] : []))
      .map((a) => a.trim().toLowerCase().replace(/\s+/g, ' '))
      .filter(Boolean);
    const isCorrect = norm.length > 0 && accepted.some((ans) => norm === ans || norm.includes(ans));
    return {
      isCorrect,
      displayUserAnswer: raw || '(Blank)',
      displayCorrectAnswer: question.correctText ?? question.acceptedAnswers?.[0] ?? '',
    };
  }

  if (question.format === 'matching') {
    const pairs = question.matchingPairs ?? [];
    const selections = input.matchingSelections ?? {};
    const total = pairs.length;
    const matched = pairs.filter((p) => selections[p.left] === p.right).length;
    const isCorrect = total > 0 && matched === total;
    return {
      isCorrect,
      displayUserAnswer: `${matched}/${total} pairs matched`,
      displayCorrectAnswer: pairs.map((p) => `${p.left} -> ${p.right}`).join(' · '),
    };
  }

  const raw = (input.textAnswer ?? '').trim();
  const norm = raw.toLowerCase();
  const keywords = (question.shortAnswerKeywords ?? []).map((k) => k.toLowerCase()).filter(Boolean);
  const hits = keywords.filter((k) => norm.includes(k)).length;
  const requiredHits = Math.max(1, Math.ceil(keywords.length * 0.5));
  const isCorrect = raw.length >= 12 && (keywords.length === 0 || hits >= requiredHits);
  return {
    isCorrect,
    displayUserAnswer: raw || '(Empty response)',
    displayCorrectAnswer: question.correctText ?? `Include key concepts: ${keywords.join(', ')}`,
  };
}

export type AssessmentTierKind = 'practice' | 'quiz1' | 'quiz2' | 'unitTest' | 'finalAssessment';

export function calculateAssessmentXp(params: {
  courseId: string;
  unitId: string;
  kind: AssessmentTierKind;
  scorePct: number;
  correctCount: number;
  totalCount: number;
}): {
  xpDelta: number;
  dedupeKey: string;
  formulaNote: string;
} {
  const { courseId, unitId, kind, scorePct, correctCount, totalCount } = params;
  if (scorePct < 50 || correctCount === 0) {
    return {
      xpDelta: 0,
      dedupeKey: `adaptive:${courseId}:${unitId}:${kind}:below_threshold`,
      formulaNote: 'Score below 50% threshold — complete remediation and retry to earn XP.',
    };
  }

  const baseByKind: Record<AssessmentTierKind, number> = {
    practice: 20,
    quiz1: 35,
    quiz2: 40,
    unitTest: 65,
    finalAssessment: 95,
  };

  const accuracyBonus = Math.round((scorePct / 100) * 20);
  const xpDelta = baseByKind[kind] + accuracyBonus;
  const tierBand = scorePct >= 85 ? 'mastery_band' : 'pass_band';
  return {
    xpDelta,
    dedupeKey: `adaptive:${courseId}:${unitId}:${kind}:${tierBand}`,
    formulaNote: `${kind} scored ${correctCount}/${totalCount} (${scorePct}%) -> ${baseByKind[kind]} base + ${accuracyBonus} accuracy XP`,
  };
}

export interface AdaptiveAchievement {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  progressLabel: string;
}

export interface AdaptiveXpSummary {
  totalXp: number;
  adaptiveXp: number;
  foundationXp: number;
  currentLevel: number;
  levelTitle: string;
  xpIntoLevel: number;
  xpRequiredForLevel: number;
  xpToNextLevel: number;
  nextLevelRequirement: string;
  dailyStreakDays: number;
  longestStreakDays: number;
  masteredUnitsCount: number;
  proficientOrBetterCount: number;
  documentsUploadedCount: number;
  generatedCoursesCount: number;
  achievements: AdaptiveAchievement[];
}

const LEVEL_TITLES = [
  'Foundations Initiate',
  'Active Scholar',
  'Analytical Thinker',
  'Methodical Researcher',
  'Mastery Strategist',
  'Global Honors Fellow',
  'Cosmos Polymath',
];

export function computeAdaptiveXpSummary(params: {
  xpLedger: XpAuditEntry[];
  activities: ActivityRecord[];
  documents: StudyDocumentRecord[];
  courses: AdaptiveCourse[];
  masteryRecords: UnitMasteryRecord[];
}): AdaptiveXpSummary {
  const { xpLedger, activities, documents, courses, masteryRecords } = params;

  const activeLedger = xpLedger.filter((e) => e.status !== 'revoked');
  const adaptiveXp = activeLedger.reduce((sum, e) => sum + Math.max(0, Number(e.xpDelta) || 0), 0);

  const ledgerDedupeKeys = new Set(activeLedger.map((e) => e.dedupeKey));
  const foundationXp = activities.reduce((sum, act) => {
    if (act.dedupeKey && ledgerDedupeKeys.has(act.dedupeKey)) return sum;
    return sum + Math.max(0, Number(act.xpAwarded) || 0);
  }, 0);

  const totalXp = adaptiveXp + foundationXp;
  const XP_PER_LEVEL = 250;
  const currentLevel = Math.floor(totalXp / XP_PER_LEVEL) + 1;
  const xpIntoLevel = totalXp % XP_PER_LEVEL;
  const xpToNextLevel = XP_PER_LEVEL - xpIntoLevel;
  const levelTitle = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, currentLevel - 1)];

  const activeDates = new Set<string>();
  activeLedger.forEach((e) => {
    if (e.activityDate) activeDates.add(e.activityDate.slice(0, 10));
  });
  activities.forEach((a) => {
    if (a.activityDate) activeDates.add(a.activityDate.slice(0, 10));
  });

  const sortedDates = Array.from(activeDates).sort();
  let longestStreakDays = 0;
  let running = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      running = 1;
    } else {
      const prev = new Date(sortedDates[i - 1] + 'T00:00:00Z').getTime();
      const curr = new Date(sortedDates[i] + 'T00:00:00Z').getTime();
      const diff = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
      running = diff === 1 ? running + 1 : 1;
    }
    if (running > longestStreakDays) longestStreakDays = running;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const yesterdayIso = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  let dailyStreakDays = 0;
  if (activeDates.has(todayIso) || activeDates.has(yesterdayIso)) {
    let cursor = new Date((activeDates.has(todayIso) ? todayIso : yesterdayIso) + 'T00:00:00Z');
    while (activeDates.has(cursor.toISOString().slice(0, 10))) {
      dailyStreakDays += 1;
      cursor = new Date(cursor.getTime() - 86400000);
    }
  }

  const masteredUnitsCount = masteryRecords.filter((m) => m.state === 'Mastered').length;
  const proficientOrBetterCount = masteryRecords.filter(
    (m) => m.state === 'Mastered' || m.state === 'Proficient'
  ).length;
  const generatedCoursesCount = courses.filter((c) => c.isUploadedGenerated).length;
  const passedUnitTests = masteryRecords.filter((m) => (m.unitTestBestPct ?? 0) >= 80).length;

  const achievements: AdaptiveAchievement[] = [
    {
      id: 'ach_first_upload',
      title: 'Source Vault Builder',
      description: 'Upload and index your first real study document.',
      earned: documents.length >= 1,
      progressLabel: `${Math.min(1, documents.length)}/1 document`,
    },
    {
      id: 'ach_rag_course',
      title: 'Document-to-Course Architect',
      description: 'Generate an adaptive Skill Tree directly from uploaded material.',
      earned: generatedCoursesCount >= 1,
      progressLabel: `${Math.min(1, generatedCoursesCount)}/1 AI course`,
    },
    {
      id: 'ach_first_scored',
      title: 'Evidence Over Passive Reading',
      description: 'Earn verified XP by passing a scored practice, quiz, or unit test.',
      earned: activeLedger.length >= 1,
      progressLabel: `${Math.min(1, activeLedger.length)}/1 scored pass`,
    },
    {
      id: 'ach_unit_test_pro',
      title: 'Unit Test Strategist',
      description: 'Score 80% or higher on a full adaptive Unit Test.',
      earned: passedUnitTests >= 1,
      progressLabel: `${Math.min(1, passedUnitTests)}/1 unit test >=80%`,
    },
    {
      id: 'ach_mastered_unit',
      title: 'True Concept Mastery',
      description: 'Reach Mastered status on an adaptive Skill Tree unit.',
      earned: masteredUnitsCount >= 1,
      progressLabel: `${Math.min(1, masteredUnitsCount)}/1 mastered unit`,
    },
    {
      id: 'ach_streak_3',
      title: 'Consistent Daily Scholar',
      description: 'Maintain a 3-day verified study and assessment streak.',
      earned: longestStreakDays >= 3,
      progressLabel: `${Math.min(3, longestStreakDays)}/3 streak days`,
    },
  ];

  return {
    totalXp,
    adaptiveXp,
    foundationXp,
    currentLevel,
    levelTitle,
    xpIntoLevel,
    xpRequiredForLevel: XP_PER_LEVEL,
    xpToNextLevel,
    nextLevelRequirement: `Earn ${xpToNextLevel} more verified XP (e.g., pass ${Math.max(
      1,
      Math.ceil(xpToNextLevel / 55)
    )} quiz/unit test) to reach Level ${currentLevel + 1}.`,
    dailyStreakDays,
    longestStreakDays,
    masteredUnitsCount,
    proficientOrBetterCount,
    documentsUploadedCount: documents.length,
    generatedCoursesCount,
    achievements,
  };
}
