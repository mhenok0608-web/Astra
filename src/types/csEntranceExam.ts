import type { KhanVisualSpec } from './khanMastery';

export type CsExamId = 'tmua' | 'mat' | 'eju' | 'csca';

export type CsEntranceNavTab =
  | 'matcher'
  | 'tmua'
  | 'mat'
  | 'eju'
  | 'csca'
  | 'mocks'
  | 'black_book'
  | 'wildcard'
  | 'resources'
  | 'dashboard';

export type CsTeachingMode = 'fast' | 'balanced' | 'deep';

export type CsLessonStageId =
  | 'learn_zero'
  | 'visual'
  | 'worked_examples'
  | 'guided_practice'
  | 'mastery_quiz';

export type CsMistakeCategory =
  | 'misread_question'
  | 'algebra_calculation'
  | 'forgot_formula'
  | 'misunderstood_concept'
  | 'logical_reasoning'
  | 'proof_construction'
  | 'time_management';

export const CS_MISTAKE_CATEGORY_LABELS: Record<CsMistakeCategory, string> = {
  misread_question: 'Misread the question',
  algebra_calculation: 'Algebra or calculation error',
  forgot_formula: 'Forgot a formula',
  misunderstood_concept: 'Misunderstood a concept',
  logical_reasoning: 'Logical reasoning error',
  proof_construction: 'Proof construction error',
  time_management: 'Time-management problem',
};

export type ExamRequirementStatus =
  | 'required'
  | 'recommended'
  | 'accepted'
  | 'not_used'
  | 'replaced_by_tmua'
  | 'conditional_route'
  | 'verify_officially';

export type CsCustomDiagramSpec =
  | {
      kind: 'inequality_number_line';
      title: string;
      caption: string;
      min: number;
      max: number;
      intervals: Array<{
        start: number;
        end: number;
        startInclusive: boolean;
        endInclusive: boolean;
        label?: string;
        color?: string;
      }>;
      points?: Array<{ value: number; label: string; filled: boolean }>;
      animationHint?: string;
    }
  | {
      kind: 'logic_venn_implication';
      title: string;
      caption: string;
      outerLabel: string;
      innerLabel: string;
      mode: 'subset' | 'equivalent' | 'disjoint' | 'overlap';
      examplePointInside?: string;
      examplePointBetween?: string;
      examplePointOutside?: string;
    }
  | {
      kind: 'complex_plane_rotation';
      title: string;
      caption: string;
      radius: number;
      angleDeg: number;
      powerN: number;
      labelZ: string;
    }
  | {
      kind: 'conic_ellipse_foci';
      title: string;
      caption: string;
      a: number;
      b: number;
      showFoci?: boolean;
      showDirectrix?: boolean;
    }
  | {
      kind: 'area_between_curves';
      title: string;
      caption: string;
      xMin: number;
      xMax: number;
      yMin: number;
      yMax: number;
      upperPoints: Array<{ x: number; y: number }>;
      lowerPoints: Array<{ x: number; y: number }>;
      upperLabel: string;
      lowerLabel: string;
      integralRange: [number, number];
    }
  | {
      kind: 'vector_projection';
      title: string;
      caption: string;
      vecA: [number, number];
      vecB: [number, number];
      labelA: string;
      labelB: string;
    }
  | {
      kind: 'graph_transform_explorer';
      title: string;
      caption: string;
      baseType: 'quadratic' | 'abs' | 'sine' | 'cubic';
      defaultA: number;
      defaultH: number;
      defaultK: number;
      transformDescription: string;
    };

export type CsVisualItem =
  | { source: 'khan'; spec: KhanVisualSpec; whatItShows: string }
  | { source: 'cs'; spec: CsCustomDiagramSpec; whatItShows: string };

export interface CsSymbolGlossaryItem {
  symbol: string;
  meaning: string;
  plainExample: string;
}

export interface CsWorkedExample {
  id: string;
  tier: 'Basic' | 'Intermediate' | 'Advanced';
  title: string;
  problem: string;
  steps: Array<{
    stepLabel: string;
    expression: string;
    why: string;
  }>;
  finalAnswer: string;
  examTakeaway: string;
  alternativeApproach?: string;
}

export interface CsPracticeQuestion {
  id: string;
  format: 'mcq' | 'short_answer' | 'proof_check';
  prompt: string;
  options?: string[];
  correctIndex?: number;
  acceptedAnswers?: string[];
  /** Per-option diagnostic explaining why a wrong choice happens (index matches options). */
  optionDiagnostics?: string[];
  hints: string[];
  solutionSteps: string[];
  correctAnswerDisplay: string;
  conceptTag: string;
  defaultMistakeCategory: CsMistakeCategory;
  difficulty: 'foundation' | 'standard' | 'exam';
  /** Provenance label: never misrepresent original questions as official past papers. */
  origin: 'original_curriculum' | 'inspired_style_original' | 'ai_generated';
  proofRubricPoints?: string[];
  modelProof?: string;
}

export interface CsEntranceLesson {
  id: string;
  title: string;
  conceptTag: string;
  estimatedMinutes: number;
  paperOrTrack: string;
  stage1LearnFromZero: {
    hook: string;
    paragraphs: string[];
    symbols: CsSymbolGlossaryItem[];
    whyItExists: string;
    commonPitfall: string;
  };
  stage2Visuals: CsVisualItem[];
  stage3WorkedExamples: CsWorkedExample[]; // At least 3: Basic, Intermediate, Advanced
  stage4GuidedPractice: CsPracticeQuestion[];
  stage5MasteryQuiz: CsPracticeQuestion[]; // Independent hintless quiz, >= 75% to unlock next lesson
}

export interface CsEntranceUnit {
  id: string;
  title: string;
  paperOrSection: string;
  description: string;
  prerequisiteNote?: string;
  lessons: CsEntranceLesson[];
  unitTest: CsPracticeQuestion[]; // >= 75% unlocks next unit
}

export interface CsExamAcademy {
  id: CsExamId;
  shortName: string;
  title: string;
  tagline: string;
  officialStatusNotice: string;
  officialFormatSummary: Array<{ label: string; value: string }>;
  calculatorPolicy: string;
  tracksOrPapers: string[];
  officialUrl: string;
  units: CsEntranceUnit[];
  defaultMockQuestions: number;
  defaultMockMinutes: number;
}

export interface UniversityExamMatrixEntry {
  universityId: string;
  fallbackName: string;
  fallbackCountry: string;
  fallbackCity: string;
  priorityTier: 'High Priority' | 'Strong Target' | 'Compare Option';
  /** Official deadline summary for international undergraduate applicants. */
  deadlineSummary: string;
  deadlineSortOrder: number;
  exams: {
    tmua: ExamRequirementStatus;
    mat: ExamRequirementStatus;
    eju: ExamRequirementStatus;
    csca: ExamRequirementStatus;
    satAct: ExamRequirementStatus;
    otherExams?: string;
  };
  /** Explains the exact policy clearly without conflating acceptance rate with admission chance. */
  requirementNotes: string;
  /** Distinguishes eligibility, readiness, and competitiveness. */
  eligibilityVsCompetitiveness: string;
  /** Official university admissions URL verified from source. */
  officialUrl: string;
  verificationDate: string;
  /** Links to academies most relevant to this university's CS / Math route. */
  relevantAcademies: CsExamId[];
  /** Explicit readiness requirement keys mapped to student profile/progress. */
  readinessChecks: {
    needsStrongMath: boolean;
    needsProofReasoning: boolean;
    needsSatOrAct: boolean;
    needsEnglishProof: boolean;
    needsCscaSubjects?: string[];
    needsEjuCourse2?: boolean;
  };
}

export interface BlackBookRetestRecord {
  attemptedAt: string;
  submittedAnswer: string;
  correct: boolean;
}

export interface BlackBookMistake {
  id: string;
  examId: CsExamId | 'wildcard';
  examLabel: string;
  unitId: string;
  unitTitle: string;
  lessonId: string;
  lessonTitle: string;
  questionId: string;
  originalQuestion: string;
  submittedAnswer: string;
  correctAnswer: string;
  stepByStepSolution: string[];
  whyIncorrect: string;
  category: CsMistakeCategory;
  personalReflection: string;
  retestHistory: BlackBookRetestRecord[];
  /** Needs 2 correct retests on separate attempts to clear. */
  cleared: boolean;
  conceptTag: string;
  options?: string[];
  correctIndex?: number;
  acceptedAnswers?: string[];
  recordedAt: string;
  lastRetestedAt?: string;
  lastRetestDateKey?: string;
}

export type WildcardCategory = 'rapid_response' | 'out_of_syllabus' | 'think_mathematician';

export interface WildcardChallenge {
  id: string;
  category: WildcardCategory;
  subtopic: string;
  title: string;
  prompt: string;
  difficulty: 'Warmup' | 'Challenging' | 'Olympiad Spark';
  timeLimitSeconds?: number; // 15-30s for rapid response
  inputKind: 'short_answer' | 'mcq' | 'free_reasoning';
  options?: string[];
  correctIndex?: number;
  acceptedAnswers?: string[];
  correctAnswerDisplay: string;
  hint: string;
  solutionSteps: string[];
  corePrinciple: string;
  followUpQuestion: string;
  origin: 'original_curriculum';
}

export interface CsResourceItem {
  id: string;
  title: string;
  provider: string;
  url: string;
  examScope: Array<CsExamId | 'proof' | 'general'>;
  resourceType:
    | 'official_website'
    | 'official_syllabus'
    | 'official_sample'
    | 'reconstructed_notice'
    | 'open_resource';
  costLabel: 'Free' | 'Free / Optional Paid' | 'Official Exam Portal';
  whyUseful: string;
}

export interface CsQuizAttemptRecord {
  at: string;
  scorePct: number;
  correctCount: number;
  totalCount: number;
  weakConcepts: string[];
}

export interface CsLessonProgressState {
  learnZeroDone: boolean;
  visualsDone: boolean;
  revealedExampleIds: string[];
  guidedSolvedIds: string[];
  guidedAttemptCounts: Record<string, number>;
  hintsUsed: Record<string, number>;
  quizAttempts: CsQuizAttemptRecord[];
  bestQuizScore: number;
  mastered: boolean; // >= 75% on independent lesson quiz
  timeSpentSeconds: number;
}

export interface CsUnitTestState {
  attempts: CsQuizAttemptRecord[];
  bestScore: number;
  passed: boolean; // >= 75%
}

export interface CsMockAttemptRecord {
  id: string;
  examId: CsExamId;
  title: string;
  at: string;
  durationSeconds: number;
  configuredMinutes: number;
  totalQuestions: number;
  correctCount: number;
  scorePct: number;
  weakConcepts: string[];
  mistakeCount: number;
}

export interface CsEntrancePersistedState {
  lessons: Record<string, CsLessonProgressState>;
  unitTests: Record<string, CsUnitTestState>;
  mockAttempts: CsMockAttemptRecord[];
  blackBook: BlackBookMistake[];
  wildcardSolvedIds: string[];
  wildcardAttemptedIds: string[];
  timeSpentByExam: Record<CsExamId, number>;
  teachingMode: CsTeachingMode;
  highPriorityUniIds: string[];
}
