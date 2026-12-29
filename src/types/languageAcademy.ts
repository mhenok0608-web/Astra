export type LanguageId = 'det' | 'hsk' | 'german';

export type LanguageModuleId =
  | 'lessons'
  | 'flashcards'
  | 'speaking'
  | 'exam'
  | 'daily_mistakes'
  | 'resources';

export type LanguageLessonStep =
  | 'understand'
  | 'observe'
  | 'practice'
  | 'recall'
  | 'apply'
  | 'test';

export type LanguageSkillKey =
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'skill4'
  | 'skill5'
  | 'skill6';

export interface LanguageSkillMeta {
  key: LanguageSkillKey;
  label: string;
  shortLabel: string;
  description: string;
}

export type LanguageDiagramSpec =
  | {
      kind: 'chinese_tones';
      title: string;
      caption: string;
      syllable?: string;
    }
  | {
      kind: 'hanzi_grid';
      title: string;
      caption: string;
      characters: Array<{
        char: string;
        pinyin: string;
        meaning: string;
        structure: string;
        strokeCount: number;
        radical: string;
        strokeOrderSteps: string[];
      }>;
    }
  | {
      kind: 'german_cases';
      title: string;
      caption: string;
      highlightCase?: 'Nom' | 'Akk' | 'Dat' | 'Gen';
    }
  | {
      kind: 'german_word_order';
      title: string;
      caption: string;
      examples: Array<{
        clauseType: string;
        slots: Array<{ role: string; text: string; highlight?: boolean }>;
        translation: string;
      }>;
    }
  | {
      kind: 'english_syntax';
      title: string;
      caption: string;
      sentences: Array<{
        label: string;
        chunks: Array<{ role: string; text: string; accent?: boolean }>;
        note: string;
      }>;
    }
  | {
      kind: 'photo_scene';
      title: string;
      caption: string;
      sceneId: 'library_study' | 'campus_cafe' | 'train_station' | 'lab_students';
    }
  | {
      kind: 'grafik_chart';
      title: string;
      subtitle: string;
      sourceLabel: string;
      unitLabel: string;
      bars: Array<{ label: string; value2020: number; value2025: number }>;
    };

export interface LanguageExampleLine {
  target: string;
  pronunciation?: string; // Pinyin or IPA / stress guide
  translation: string;
  structureNote: string;
  register: 'Everyday' | 'Academic';
}

export interface LanguageExercise {
  id: string;
  skillKey: LanguageSkillKey;
  format: 'mcq' | 'fill_blank' | 'sentence_order' | 'listening_mcq';
  prompt: string;
  audioText?: string; // Spoken via browser TTS when listening_mcq
  audioLang?: string;
  options?: string[];
  correctIndex?: number;
  acceptedAnswers?: string[];
  orderTokens?: string[]; // For sentence_order
  correctOrder?: string[];
  hints: string[];
  explanation: string;
  errorCategory: string;
}

export interface LanguageLesson {
  id: string;
  levelId: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  targetSkill: LanguageSkillKey;
  understand: {
    hook: string;
    plainExplanation: string[];
    keyRuleTitle: string;
    keyRuleBody: string;
  };
  observe: {
    vocabOrPatterns: Array<{
      term: string;
      pronunciation?: string;
      meaning: string;
      usageNote: string;
    }>;
    examples: LanguageExampleLine[];
    conversation: Array<{ speaker: string; text: string; pronunciation?: string; meaning: string }>;
    academicNote: string;
    diagram?: LanguageDiagramSpec;
  };
  workedExamples: Array<{
    title: string;
    prompt: string;
    steps: string[];
    result: string;
  }>;
  practice: LanguageExercise[]; // Guided w/ progressive hints
  recallPrompt: {
    prompt: string;
    targetKeyPoints: string[];
    sampleAnswer: string;
  };
  applyTask: {
    prompt: string;
    targetPhrases: string[];
    sampleResponse: string;
  };
  testQuiz: LanguageExercise[]; // Independent quiz, >=75% unlocks next lesson
  nextRecommendation: string;
}

export interface LanguageFlashcard {
  id: string;
  levelId: string;
  term: string;
  pronunciation?: string;
  meaning: string;
  example: string;
  exampleTranslation: string;
  contextNote: string;
  difficulty: 'Core' | 'Intermediate' | 'Academic';
  skillKey: LanguageSkillKey;
  isCustom?: boolean;
}

export interface LanguageSpeakingTask {
  id: string;
  levelId: string;
  taskType:
    | 'Read Aloud'
    | 'Repeat After Audio'
    | 'Describe an Image'
    | 'Everyday Question'
    | 'Speak About a Topic'
    | 'Academic Presentation'
    | 'University Interview'
    | 'Timed Challenge';
  title: string;
  prompt: string;
  audioModelText?: string;
  diagram?: LanguageDiagramSpec;
  prepSeconds: number;
  speakSeconds: number;
  pronunciationGuide: string;
  transitionPhrases: string[];
  sampleAnswer: string;
  rubricFocus: string[];
}

export interface LanguageExamItem {
  id: string;
  sectionLabel: string;
  format: 'mcq' | 'fill_blank' | 'listening_mcq' | 'writing' | 'speaking';
  prompt: string;
  passage?: string;
  audioText?: string;
  diagram?: LanguageDiagramSpec;
  options?: string[];
  correctIndex?: number;
  acceptedAnswers?: string[];
  wordMin?: number;
  explanation: string;
  sampleAnswer?: string;
  skillKey: LanguageSkillKey;
  errorCategory: string;
}

export interface LanguageExamSim {
  id: string;
  title: string;
  levelLabel: string;
  durationMinutes: number;
  officialNote: string;
  items: LanguageExamItem[];
}

export interface LanguageDailyChallenge {
  id: string;
  levelId: string;
  focusLabel: string;
  skillKey: LanguageSkillKey;
  question: LanguageExercise;
}

export interface LanguageStudyLetter {
  id: string;
  levelId: string;
  category:
    | 'Grammar Discovery'
    | 'Vocabulary Set'
    | 'Academic Expressions'
    | 'Exam Strategy'
    | 'Common Mistake';
  title: string;
  readMinutes: number;
  body: string[];
  quickTakeaway: string;
}

export interface LanguageResourceItem {
  id: string;
  title: string;
  provider: string;
  url: string;
  kind: 'Official Exam Provider' | 'Free Open Resource' | 'Dictionary / Audio' | 'University Readiness';
  whyUseful: string;
}

export interface LanguageLevelMeta {
  id: string;
  shortLabel: string;
  title: string;
  scoreBadge: string;
  description: string;
  lessons: LanguageLesson[];
}

export interface LanguageCourseConfig {
  id: LanguageId;
  pageTitle: string;
  subtitle: string;
  speechLang: string; // e.g., 'en-US', 'zh-CN', 'de-DE'
  storageKey: string;
  officialExamSummary: Array<{ label: string; value: string }>;
  officialDisclaimer: string;
  universityConnectionNote: string;
  skills: LanguageSkillMeta[]; // Exactly 6 live evidence-based counters
  levels: LanguageLevelMeta[];
  flashcards: LanguageFlashcard[];
  speakingTasks: LanguageSpeakingTask[];
  examSims: LanguageExamSim[];
  dailyChallenges: LanguageDailyChallenge[];
  studyLetters: LanguageStudyLetter[];
  resources: LanguageResourceItem[];
  diagnosticQuestions: LanguageExercise[];
}

export interface CardSrsState {
  intervalDays: number;
  ease: number;
  reps: number;
  dueAt: string; // ISO
  known: boolean;
  inWeakDeck: boolean;
  personalNote: string;
}

export interface LanguageMistakeRecord {
  id: string;
  levelId: string;
  sourceLabel: string;
  prompt: string;
  submittedAnswer: string;
  correctAnswer: string;
  explanation: string;
  errorCategory: string;
  repeatCount: number;
  resolved: boolean;
  recordedAt: string;
}

export interface LanguageLessonProgress {
  practiceSolvedIds: string[];
  recallDone: boolean;
  applyDone: boolean;
  testAttempts: Array<{ at: string; scorePct: number; correct: number; total: number }>;
  bestTestScore: number;
  mastered: boolean;
}

export interface LanguagePersistedState {
  selectedLevelId: string;
  diagnosticResult?: { scorePct: number; recommendedLevelId: string; takenAt: string };
  lessons: Record<string, LanguageLessonProgress>;
  cards: Record<string, CardSrsState>;
  customCards: LanguageFlashcard[];
  speakingCompletedIds: string[];
  examAttempts: Array<{ id: string; simId: string; title: string; at: string; scorePct: number; correct: number; total: number }>;
  dailyCompletedIds: string[];
  mistakes: LanguageMistakeRecord[];
  skillCounts: Record<LanguageSkillKey, { attempts: number; correct: number }>;
}
