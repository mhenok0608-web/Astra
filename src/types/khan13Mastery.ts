import type { KhanVisualSpec } from './khanMastery';

export type Khan13CourseId = 'math_mastery_13' | 'sat_adaptive_13' | 'act_science_13';

export type Khan13TierId = 'foundations' | 'intermediate' | 'advanced' | 'challenge';

/**
 * Five-level mastery scale matching exact point rewards:
 * Not Started = 0, Attempted = 0, Familiar = 50, Proficient = 80, Mastered = 100
 */
export type Khan13MasteryLevel =
  | 'not_started'
  | 'attempted'
  | 'familiar'
  | 'proficient'
  | 'mastered';

export const MASTERY_POINTS_MAP: Record<Khan13MasteryLevel, number> = {
  not_started: 0,
  attempted: 0,
  familiar: 50,
  proficient: 80,
  mastered: 100,
};

export const MASTERY_LABELS: Record<Khan13MasteryLevel, string> = {
  not_started: 'Not Started',
  attempted: 'Attempted',
  familiar: 'Familiar',
  proficient: 'Proficient',
  mastered: 'Mastered',
};

export interface Khan13Definition {
  term: string;
  symbol?: string;
  meaning: string;
}

export interface Khan13WorkedStep {
  stepNumber: number;
  expression: string;
  whyNecessary: string;
}

export interface Khan13WorkedExample {
  id: string;
  difficulty: 'Foundation' | 'Standard' | 'Exam-Level';
  title: string;
  problem: string;
  steps: Khan13WorkedStep[];
  finalAnswer: string;
  takeaway: string;
}

export interface Khan13Question {
  id: string;
  skillId: string;
  unitNumber: number;
  conceptTag: string;
  format: 'mcq' | 'written';
  difficulty: 'foundation' | 'intermediate' | 'advanced' | 'challenge';
  prompt: string;
  passage?: string; // Used for Digital SAT R&W and ACT Science investigations
  visual?: KhanVisualSpec;
  options?: string[]; // 4 options for MCQ
  correctIndex?: number; // 0-based for MCQ
  distractorExplanations?: string[]; // Parallel to options: explains why each trap fails
  acceptedAnswers?: string[]; // For written/numeric inputs
  numericTolerance?: number; // Optional float tolerance for numeric answers
  hints: string[]; // 2–3 progressive hints
  solutionSteps: string[];
  explanation: string;
  desmosHint?: string; // Optional Desmos/grapher strategy
  commonTrap: string;
}

export interface Khan13Skill {
  id: string;
  unitId: string;
  unitNumber: number; // 2..14
  orderInUnit: number; // 1..9
  clusterIndex: number; // Maps to checkpoint quiz cluster
  title: string;
  domainLabel: string;
  singleConcept: string;
  tier: Khan13TierId;
  prerequisiteSkillId?: string;
  prerequisiteLabel: string;
  estimatedMinutes: number;
  enableGrapher?: boolean;
  defaultGraphExprs?: string[];
  learn: {
    hook: string;
    explanation: string[];
    definitions: Khan13Definition[];
    formulaCard?: { label: string; formula: string; note: string };
    realWorldApp: string;
    commonTrap: string;
    desmosTip?: string;
    visual?: KhanVisualSpec;
    workedExamples: Khan13WorkedExample[];
  };
  practiceQuestions: Khan13Question[]; // Exactly 4 per skill
}

export interface Khan13CheckpointQuiz {
  id: string;
  unitId: string;
  unitNumber: number;
  orderInUnit: number; // 1..3
  title: string;
  skillIds: string[]; // Preceding cluster of 3–5 skills
  passingPct: number; // 80
  estimatedMinutes: number;
  questions: Khan13Question[];
}

export interface Khan13UnitTest {
  id: string;
  unitId: string;
  unitNumber: number;
  title: string;
  passingPct: number; // 80
  estimatedMinutes: number; // 15–25
  questions: Khan13Question[]; // 10–13 mixed questions covering all 9 skills + synthesis
}

export interface Khan13Unit {
  id: string;
  unitNumber: number; // 2..14 (13 units total)
  title: string;
  tier: Khan13TierId;
  tierLabel: string;
  summary: string;
  objectives: string[];
  domainFocus: string;
  skills: Khan13Skill[]; // 9 skills per unit (117 total)
  checkpoints: Khan13CheckpointQuiz[]; // 34 total across the 13 units
  unitTest: Khan13UnitTest; // 13 total
}

export interface Khan13Course {
  id: Khan13CourseId;
  title: string;
  shortTitle: string;
  subtitle: string;
  storageKey: string;
  badgeLabel: string;
  totalSkillsTarget: number; // 117
  totalPointsTarget: number; // 11,700
  totalCheckpointsTarget: number; // 34
  totalUnitTestsTarget: number; // 13
  examMeta: Array<{ label: string; value: string }>;
  units: Khan13Unit[];
}

export interface Khan13MistakeEntry {
  id: string;
  skillId: string;
  unitNumber: number;
  skillTitle: string;
  conceptTag: string;
  sourceLabel: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  prerequisiteLabel: string;
  courseTitle?: string;
  commonTrap?: string;
  ruleToRemember?: string;
  solutionSteps?: string[];
  recommendedReview?: string;
  repeatCount: number;
  resolved: boolean;
  recordedAt: string;
}

export interface Khan13AttemptLog {
  id: string;
  kind: 'practice' | 'checkpoint' | 'unit_test';
  targetId: string;
  title: string;
  score: number;
  total: number;
  pct: number;
  passed: boolean;
  durationSeconds: number;
  timestamp: string;
}

export interface Khan13SkillState {
  level: Khan13MasteryLevel;
  learnOpened: boolean;
  practiceAttempts: number;
  practiceBestScore: number; // out of 4
  practiceTotalCorrect: number;
  practiceTotalAnswered: number;
  timeSpentSeconds: number;
  lastPracticedAt?: string;
  needsReview: boolean; // True when downgraded from Mastered on Unit Test
}

export interface Khan13QuizState {
  attempts: number;
  bestPct: number;
  passed: boolean;
  lastAttemptAt?: string;
}

export interface Khan13PersistedState {
  skills: Record<string, Khan13SkillState>;
  checkpoints: Record<string, Khan13QuizState>;
  unitTests: Record<string, Khan13QuizState>;
  attemptHistory: Khan13AttemptLog[];
  mistakes: Khan13MistakeEntry[];
  totalTimeSpentSeconds: number;
  totalHintsUsed?: number;
  lastUnitId?: string;
  lastSkillId?: string;
  scratchpadNotes: Record<string, string>;
}
