export type LangDashId = 'det' | 'toefl' | 'german' | 'hsk';

export type NativeSpeakerMode =
  | 'textbook'
  | 'exam'
  | 'native'
  | 'academic'
  | 'professional';

export interface LangDashNativeExample {
  id: string;
  situation: string;
  mode: NativeSpeakerMode;
  textbook: string;
  naturalNative: string;
  pronunciation: string;
  culturalNote: string;
  commonMistake: string;
}

export type LangDashTab =
  | 'dashboard'
  | 'ladder'
  | 'grammar'
  | 'listening'
  | 'speaking'
  | 'roleplay'
  | 'immersion'
  | 'handwriting'
  | 'simulation'
  | 'mistakes';

export type DailyActivityKind =
  | 'focus'
  | 'vocab'
  | 'listening'
  | 'writing'
  | 'grammar'
  | 'flashcards'
  | 'mistakes'
  | 'mini_test';

export interface LangDashCounterMeta {
  key: 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6';
  label: string;
  unitLabel: string;
  target: number;
}

export interface LangDashVocabItem {
  id: string;
  levelId: string;
  word: string;
  pronunciation: string; // IPA / stress guide / Pinyin with tones
  meaning: string;
  frequencyLabel: string;
  // Language-specific enrichment
  article?: string; // German: der / die / das
  gender?: string; // German: Masculine / Feminine / Neuter
  plural?: string; // German plural form
  caseNote?: string; // German case usage
  radical?: string; // Chinese radical
  structure?: string; // Chinese character structure
  synonyms?: string[]; // English synonyms
  collocations?: string[]; // English collocations
  academicExample: string;
  academicTranslation: string;
  everydayExample: string;
  everydayTranslation: string;
  usageNote: string;
  quizOptions: [string, string, string, string];
  quizCorrectIndex: number;
}

export interface LangDashChartBar {
  label: string;
  seriesA: number;
  seriesB: number;
}

export interface LangDashWritingPrompt {
  id: string;
  levelId: string;
  title: string;
  taskType: string;
  instructions: string;
  sceneKey:
    | 'chinese_station'
    | 'chinese_market'
    | 'german_campus'
    | 'english_library'
    | 'english_city'
    | 'grafik_energy'
    | 'grafik_students'
    | 'grafik_digital';
  sceneCaption: string;
  chartSpec?: {
    title: string;
    subtitle: string;
    unit: string;
    seriesALabel: string;
    seriesBLabel: string;
    sourceNote: string;
    bars: LangDashChartBar[];
  };
  wordBank: Array<{ term: string; gloss: string }>;
  sentenceStarters: string[];
  targetMinWords: number;
  targetTimeSeconds: number;
  modelAnswer: string;
  modelHighlights: string[];
  improvementChecklist: string[];
}

export interface LangDashGrammarQuestion {
  id: string;
  levelId: string;
  skillLabel: string;
  format: 'mcq' | 'sentence_order';
  prompt: string;
  passage?: string;
  options?: [string, string, string, string];
  correctIndex?: number;
  optionExplanations?: [string, string, string, string];
  orderTokens?: string[];
  correctOrder?: string[];
  hints: [string, string];
  explanation: string;
  errorCategory: 'Vocabulary' | 'Grammar' | 'Listening' | 'Reading' | 'Syntax';
}

export interface LangDashListeningExercise {
  id: string;
  levelId: string;
  title: string;
  contextLabel: string;
  durationHint: string;
  audioScript: string;
  translation: string;
  questions: Array<{
    id: string;
    prompt: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  }>;
}

export interface LangDashSimItem {
  id: string;
  levelId: string;
  sectionLabel: string;
  format: 'mcq' | 'fill_blank' | 'listening_mcq' | 'sentence_order' | 'writing' | 'speaking';
  prompt: string;
  passage?: string;
  audioScript?: string;
  sceneKey?: LangDashWritingPrompt['sceneKey'];
  options?: [string, string, string, string];
  correctIndex?: number;
  acceptedAnswers?: string[];
  orderTokens?: string[];
  correctOrder?: string[];
  hints?: string[];
  minWords?: number;
  explanation: string;
  sampleAnswer?: string;
  errorCategory: 'Vocabulary' | 'Grammar' | 'Listening' | 'Writing' | 'Speaking' | 'Reading';
}

export interface LangDashSpeakingPrompt {
  id: string;
  levelId: string;
  title: string;
  taskType: string;
  prepSeconds: number;
  speakSeconds: number;
  prompt: string;
  sampleAudioText: string;
  keyStructures: string[];
  rubricChecklist: string[];
  sampleOutline: string;
}

export interface LangDashStudyLetter {
  id: string;
  levelId: string;
  category: string;
  title: string;
  readTime: string;
  paragraphs: string[];
  takeaway: string;
}

export interface LangDashLevelMeta {
  id: string;
  shortLabel: string;
  fullLabel: string;
  examNote: string;
  focusTitle: string;
  focusSummary: string;
}

export interface LangDashPack {
  id: LangDashId;
  pageTitle: string;
  pageSubtitle: string;
  examLabel: string;
  speechLang: string;
  storageKey: string;
  countAsCharacters?: boolean; // true for Chinese Hanzi word count
  counters: LangDashCounterMeta[];
  levels: LangDashLevelMeta[];
  vocab: LangDashVocabItem[];
  writingPrompts: LangDashWritingPrompt[];
  grammarQuestions: LangDashGrammarQuestion[];
  listeningExercises: LangDashListeningExercise[];
  speakingPrompts?: LangDashSpeakingPrompt[];
  simulationTitle: string;
  simulationDurationMinutes: number;
  simulationNote: string;
  examVersionNote?: string;
  examFormatTags?: string[];
  nativeExpressions?: LangDashNativeExample[];
  simulationItems: LangDashSimItem[];
  studyLetters: LangDashStudyLetter[];
}

export interface LangDashMistakeEntry {
  id: string;
  levelId: string;
  category: 'Vocabulary' | 'Grammar' | 'Listening' | 'Writing' | 'Reading' | 'Speaking' | 'Syntax';
  source: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  options?: string[];
  repeatCount: number;
  retestStreak?: number;
  resolved: boolean;
  recordedAt: string;
}

export interface LangDashSimAttempt {
  id: string;
  at: string;
  levelId: string;
  title: string;
  examVersion?: string;
  timeUsedSeconds?: number;
  correct: number;
  total: number;
  scorePct: number;
  byCategory: Record<string, { correct: number; total: number }>;
}

export interface LangDashDailyRecord {
  dateKey: string; // YYYY-MM-DD
  completedIds: DailyActivityKind[];
  todayVocabIds?: string[];
  todayGrammarIds?: string[];
}

// ==================== WAVE 6 TYPES ====================

export type FluencyStageId = 1 | 2 | 3 | 4 | 5;
export type RoleplayCategory = 'survival' | 'campus' | 'professional';

export interface RoleplayNativeUpgrade {
  original: string;
  naturalNative: string;
  corrections: string;
  whyMoreNatural: string;
  idiomsAndCulture: string;
  formalVsInformal: string;
}

export interface RoleplayTurn {
  id: string;
  role: 'character' | 'learner';
  text: string;
  at: string;
  nativeUpgrade?: RoleplayNativeUpgrade;
  source?: 'ai' | 'local';
}

export interface RoleplaySessionRecord {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  updatedAt: string;
  turns: RoleplayTurn[];
}

export interface Wave6SoundDrill {
  id: string;
  title: string;
  focusSymbol: string;
  phoneticGuide: string;
  mouthPosition: string;
  audioSample: string;
  contrastPrompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface Wave6Stage4Prompt {
  id: string;
  context: 'Everyday' | 'Academic';
  question: string;
  audioPrompt: string;
  modelAnswer: string;
  naturalPhrases: string[];
  selfRubric: string[];
}

export interface Wave6RoleplayScenario {
  id: string;
  category: RoleplayCategory;
  title: string;
  characterName: string;
  characterRole: string;
  setting: string;
  difficulty: 'Beginner (A1–A2)' | 'Intermediate (B1–B2)' | 'Advanced (C1 / Exam)';
  openingLine: string;
  starterHints: string[];
  keyVocab: string[];
}

export interface Wave6ShadowingPhrase {
  id: string;
  difficulty: 'Core' | 'Conversational' | 'Academic Fast';
  text: string;
  translation: string;
  chunks: string[];
  stressOrToneGuide: string;
  languageTip: string;
  intonationCue: string;
}

export interface Wave6ImmersionItem {
  id: string;
  title: string;
  targetText: string;
  targetDefinition: string;
  contextQuestion: string;
  options: [string, string, string, string];
  correctIndex: number;
  englishTranslation: string;
  contextNote: string;
  sceneKey?: LangDashWritingPrompt['sceneKey'];
}

export interface Wave6ReflexPrompt {
  id: string;
  difficulty: 'Everyday' | 'Academic' | 'Professional';
  sceneKey: LangDashWritingPrompt['sceneKey'];
  scenarioTitle: string;
  prompt: string;
  modelNativeAnswer: string;
  englishHint: string;
  targetExpressions: string[];
}

export interface Wave6ReflexAttempt {
  id: string;
  promptId: string;
  response: string;
  at: string;
  timeUsedSeconds: number;
  scoreBand: string;
  naturalnessNote: string;
  source: 'ai' | 'local';
}

export interface Wave6PersistedState {
  targetUniversityIds: string[];
  stage1SoundIds: string[];
  stage4SpokenIds: string[];
  stage3NoiseListeningIds: string[];
  roleplaySessions: RoleplaySessionRecord[];
  shadowingCompletedIds: string[];
  shadowingWeakIds: string[];
  shadowingSessionCount: number;
  immersionEnabled: boolean;
  immersionCompletedIds: string[];
  reflexAttempts: Wave6ReflexAttempt[];
}

export interface LangDashPersistedV2 {
  selectedLevelId: string;
  learnedVocabIds: string[];
  weakVocabIds: string[];
  masteredGrammarIds: string[];
  completedTaskIds: string[];
  completedListeningIds: string[];
  completedSpeakingIds?: string[];
  completedReadingIds?: string[];
  writingSubmissions: Array<{
    id: string;
    promptId: string;
    levelId: string;
    text: string;
    wordCount: number;
    at: string;
  }>;
  xpTotal: number;
  streakDates: string[]; // unique YYYY-MM-DD dates with >=1 completed activity
  daily: LangDashDailyRecord;
  mistakes: LangDashMistakeEntry[];
  simAttempts: LangDashSimAttempt[];
  srsSchedule?: Record<string, { dueDate: string; intervalDays: number; reviews: number }>;
  firstSimPct?: number;
  // Counters specifically added on top of real interactions
  extraCounters?: { c1: number; c2: number; c3: number };
  // Wave 6 optional persisted state (isolated inside each academy's storageKey)
  wave6?: Wave6PersistedState;
}
