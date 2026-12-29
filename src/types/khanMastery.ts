import type { ConceptDiagramSpec } from './adaptiveLearning';

export type KhanSubjectType =
  | 'math'
  | 'physics'
  | 'cs'
  | 'languages'
  | 'science'
  | 'humanities'
  | 'sat'
  | 'act'
  | 'ielts';

export type KhanQuestionFormat =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_in_blank'
  | 'problem_solving';

export type KhanStageId = 'intro' | 'visuals' | 'examples' | 'practice';

export type KhanMasteryStatus =
  | 'not_started'
  | 'in_progress'
  | 'practicing'
  | 'proficient'
  | 'mastered';

export interface KhanDefinitionItem {
  term: string;
  symbol?: string;
  meaning: string;
}

export interface KhanSubjectAdaptation {
  label: string;
  kind: 'formula_card' | 'experiment' | 'code_block' | 'language_drill' | 'primary_source' | 'desmos_tip' | 'band_descriptor';
  content: string;
  note: string;
}

export interface KhanCoordinateSeries {
  label: string;
  color?: string;
  dashed?: boolean;
  /** Precomputed safe coordinates so no eval/new Function is ever needed */
  points: Array<{ x: number; y: number }>;
}

export interface KhanVisualPoint {
  x: number;
  y: number;
  label?: string;
  color?: string;
}

export type KhanVisualSpec =
  | {
      kind: 'coordinate_graph';
      title: string;
      caption?: string;
      xMin: number;
      xMax: number;
      yMin: number;
      yMax: number;
      xLabel?: string;
      yLabel?: string;
      series: KhanCoordinateSeries[];
      keyPoints?: KhanVisualPoint[];
    }
  | {
      kind: 'geometry_triangle';
      title: string;
      caption?: string;
      sideA: string;
      sideB: string;
      hypotenuse: string;
      angleLabel?: string;
      rightAngle?: boolean;
      highlight?: 'a' | 'b' | 'c' | 'angle' | 'none';
    }
  | {
      kind: 'unit_circle';
      title: string;
      caption?: string;
      angleDeg: number;
      label: string;
      cosLabel: string;
      sinLabel: string;
    }
  | {
      kind: 'data_table';
      title: string;
      caption?: string;
      headers: string[];
      rows: Array<Array<string | number>>;
      highlightColumn?: number;
      footnote?: string;
    }
  | {
      kind: 'bar_chart';
      title: string;
      caption?: string;
      xLabel?: string;
      yLabel?: string;
      unit?: string;
      yMax?: number;
      bars: Array<{ label: string; value: number; secondaryValue?: number }>;
      seriesLabels?: [string, string];
    }
  | {
      kind: 'line_chart';
      title: string;
      caption?: string;
      xLabel?: string;
      yLabel?: string;
      labels: string[];
      series: Array<{ label: string; values: number[]; color?: string }>;
    }
  | {
      kind: 'concept_diagram';
      title: string;
      caption?: string;
      diagram: ConceptDiagramSpec;
    };

export interface KhanStage1Intro {
  hookQuestion: string;
  plainExplanation: string;
  whyItExists: string;
  realWorldAnalogy: string;
  prerequisiteConnection: string;
  commonMisunderstandings?: string[];
  definitions: KhanDefinitionItem[];
  visualBreakdownSteps?: { label: string; detail: string }[];
  diagram?: ConceptDiagramSpec;
  subjectAdaptation?: KhanSubjectAdaptation;
}

export interface KhanWorkedExampleStep {
  stepNumber: number;
  expression: string;
  whyNecessary: string;
}

export interface KhanWorkedExample {
  id: string;
  difficulty: 'Easy' | 'Basic' | 'Intermediate' | 'Exam-Level';
  title: string;
  problem: string;
  notationNotes?: string;
  steps: KhanWorkedExampleStep[];
  finalAnswer: string;
  keyTakeaway: string;
  commonMistake?: string;
  alternativeMethod?: string;
}

export interface KhanGuidedQuestion {
  id: string;
  format: KhanQuestionFormat;
  conceptTag: string;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  acceptedAnswers?: string[];
  sampleSolution?: string;
  hints: string[];
  explanationCorrect: string;
  explanationIncorrect: string;
  misconception: string;
  desmosTip?: string;
}

export interface KhanAssessmentQuestion {
  id: string;
  format: KhanQuestionFormat;
  lessonId?: string;
  conceptTag: string;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  acceptedAnswers?: string[];
  sampleSolution?: string;
  explanationCorrect: string;
  explanationIncorrect: string;
  misconception: string;
}

export type KhanIeltsInteractive =
  | {
      kind: 'listening_audio';
      title: string;
      instructions: string;
      speakerScript: string;
      noteTakingCue: string;
      accentHint?: string;
    }
  | {
      kind: 'writing_lab';
      taskType: 'Task 1' | 'Task 2';
      title: string;
      prompt: string;
      minWords: number;
      recommendedMinutes: number;
      visual?: KhanVisualSpec;
      checklist: string[];
      modelAnswer: string;
      bandNotes: string;
    }
  | {
      kind: 'speaking_sim';
      part: 'Part 1' | 'Part 2' | 'Part 3';
      title: string;
      cueCardPrompt: string;
      bulletPoints: string[];
      prepSeconds: number;
      speakSeconds: number;
      followUpQuestions: string[];
      sampleBandResponse: string;
      bandNotes: string;
    };

export interface KhanLesson {
  id: string;
  order: number;
  title: string;
  singleConceptFocus: string;
  estimatedMinutes: number;
  recommendedTimerSeconds?: number;
  desmosStrategy?: string;
  commonTraps?: string[];
  visuals?: KhanVisualSpec[];
  ieltsInteractive?: KhanIeltsInteractive;
  stage1Intro: KhanStage1Intro;
  stage2Examples: KhanWorkedExample[];
  stage3Practice: KhanGuidedQuestion[];
  stage4MasteryCheck: KhanAssessmentQuestion[];
}

export interface KhanUnitExam {
  id: string;
  title: string;
  passingScoreRatio: number; // e.g. 0.75 (6/8, 7/9, 8/10)
  recommendedTimerSeconds?: number;
  questions: KhanAssessmentQuestion[];
}

export interface KhanUnit {
  id: string;
  order: number;
  branchId?: string;
  title: string;
  summary: string;
  prerequisiteSummary: string;
  lessons: KhanLesson[];
  unitExam: KhanUnitExam;
}

export interface KhanCourseBranch {
  id: string;
  label: string;
  description: string;
}

export interface KhanCourse {
  id: string;
  title: string;
  shortTitle?: string;
  subject: KhanSubjectType;
  levelLabel: string;
  description: string;
  prerequisites: string[];
  branches?: KhanCourseBranch[];
  pacingNote?: string;
  sourceLabel?: string;
  isCustom?: boolean;
  isCoreTrack?: boolean;
  createdAt: string;
  units: KhanUnit[];
}

export interface KhanAttemptRecord {
  timestamp: string;
  score: number;
  total: number;
  passed: boolean;
  weakConcepts: string[];
  missedQuestionIds: string[];
  durationSeconds?: number;
}

export interface KhanLessonProgress {
  introRead: boolean;
  visualsExplored?: boolean;
  revealedExampleIds: string[];
  practiceSolvedIds: string[];
  practiceAttemptsCount: Record<string, number>;
  hintsUsedByQId: Record<string, number>;
  repeatedMistakes?: Record<string, number>;
  timeSpentSeconds?: number;
  lastActivityAt?: string;
  masteryAttempts: KhanAttemptRecord[];
  proficient: boolean;
  bestMasteryScore: number;
  targetedRemediationQuestions?: KhanGuidedQuestion[];
}

export interface KhanUnitExamProgress {
  attempts: KhanAttemptRecord[];
  passed: boolean;
  bestScore: number;
  weakLessonIds: string[];
}

export interface KhanCourseProgressMap {
  [courseId: string]: {
    lessons: Record<string, KhanLessonProgress>;
    unitExams: Record<string, KhanUnitExamProgress>;
    lastUnitId?: string;
    lastLessonId?: string;
    lastStage?: KhanStageId;
  };
}
