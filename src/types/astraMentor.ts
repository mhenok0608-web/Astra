import type { ConceptDiagramSpec } from './adaptiveLearning';
import type { NavSectionKey, NavigationIntent } from '../context/FoundationContext';
import type { WritingSkillSummary } from './handwriting';
import type { ConnectedLearningSnapshot } from '../utils/connectedLearningSnapshot';

export type AstraDepthMode = 'low' | 'medium' | 'high';
export type AstraResponseStrengthLabel = 'FAST' | 'MEDIUM' | 'BALANCED' | 'DEEP' | 'Normal' | 'Medium' | 'Strong';
export type AstraViewMode = 'panel' | 'fullscreen';
export type AstraTeachingStage = 'story' | 'flashcards' | 'exam';

export type AstraTeachingMethod =
  | 'basics'
  | 'analogy'
  | 'story'
  | 'diagram'
  | 'worked_example'
  | 'step_breakdown';

export interface AstraPracticeQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  variationLabel?: string;
}

export interface BlackNotebookReassessmentAttempt {
  date: string; // YYYY-MM-DD
  timestamp: string;
  correct: boolean;
  questionPrompt: string;
  note?: string;
}

export interface BlackNotebookEntry {
  id: string;
  conceptTag: string;
  subject: string;
  exactMistake: string;
  whyItHappened: string;
  simpleCorrection: string;
  correctRule: string;
  newExample: string;
  practiceQuestion: AstraPracticeQuestion;
  sourceContext: string;
  reassessmentCount: number;
  /** Number of DISTINCT session days with verified correct reassessment (never cleared after 1 answer) */
  consecutiveCorrectSessions: number;
  requiredCorrectSessions: number;
  lastAttemptDate: string;
  nextReviewDate: string;
  status: 'active_weakness' | 'improving' | 'resolved';
  history: BlackNotebookReassessmentAttempt[];
  createdAt: string;
  updatedAt: string;
}

export interface BlueNotebookEntry {
  id: string;
  title: string;
  subject: string;
  discoverySummary: string;
  whyItMatters: string;
  connectionToGoals: string;
  sourceTitle?: string;
  sourceUrl?: string;
  tags: string[];
  date: string;
  createdAt: string;
  updatedAt: string;
}

export type RetentionStatus =
  | 'Strong'
  | 'Due for Review'
  | 'Declining — Revision Reopened';

export interface SpacedRetentionReviewLog {
  date: string;
  timestamp: string;
  scorePct: number;
  variationType: string;
  passed: boolean;
}

export interface SpacedRetentionRecord {
  id: string;
  topic: string;
  subject: string;
  pathwayId?: string;
  /** Permanently preserved once earned — NEVER overwritten if retention later declines */
  previouslyMastered: boolean;
  masteredAt: string;
  /** Tracked separately from previouslyMastered */
  currentRetentionPct: number;
  retentionStatus: RetentionStatus;
  intervalDays: number;
  nextReviewDate: string;
  lastReviewedAt: string;
  revisionReopenedCount: number;
  reviewHistory: SpacedRetentionReviewLog[];
  updatedAt: string;
}

export type ResourcePricingLabel = 'Free' | 'Paid' | 'Freemium';
export type ResourceSourceClassification =
  | 'Official'
  | 'Independent Advice'
  | 'Student Experience';

export interface AstraResearchResource {
  title: string;
  url: string;
  provider: string;
  pricing: ResourcePricingLabel;
  accessNotes: string;
  sourceClassification: ResourceSourceClassification;
  publicationOrVerificationDate: string;
  summary: string;
  whyRelevant: string;
}

export type AstraSvgSceneKind =
  | 'coordinate_graph'
  | 'process_flow'
  | 'essay_arc'
  | 'timeline'
  | 'comparison_matrix';

export interface AstraVisualStep {
  stepNumber: number;
  title: string;
  visualCue: string;
  caption: string;
}

export interface AstraVisualIllustrationSpec {
  title: string;
  svgSceneKind?: AstraSvgSceneKind;
  diagram?: ConceptDiagramSpec;
  steps?: AstraVisualStep[];
  takeawayCaption?: string;
}

export interface AstraKeyTerm {
  term: string;
  plainMeaning: string;
}

export interface AstraWorkedExample {
  problem: string;
  steps: string[];
  finalAnswer: string;
}

export interface AstraAttachmentMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'pdf' | 'docx' | 'text';
  /** Safe base64 preview stored only for small uploaded images in memory/thread display */
  previewDataUrl?: string;
  /** Extracted plain text summary snippet for document attachments */
  extractedSnippet?: string;
  pageOrSectionCount?: number;
}

export interface AstraLessonFlashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  conceptTag: string;
}

export type AstraLessonExamFormat =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_in_blank'
  | 'problem_solving'
  | 'scenario';

export interface AstraLessonExamQuestion {
  id: string;
  format: AstraLessonExamFormat;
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

export interface AstraThreeStageLessonKit {
  id: string;
  topic: string;
  subject: string;
  sourceLabel?: string;
  stage1: {
    plainIdea: string;
    storyAnalogy: string;
    definitions: { term: string; meaning: string }[];
    whyItMatters: string;
    workedWalkthrough?: { title: string; steps: string[]; result: string };
    visualSpec?: AstraVisualIllustrationSpec;
  };
  stage2Flashcards: AstraLessonFlashcard[];
  stage3Questions: AstraLessonExamQuestion[];
  studyNextRecommendation: string;
  createdAt: string;
}

export interface AstraMathTutorStep {
  stepNumber: number;
  expression: string;
  whyNecessary: string;
}

export interface AstraMathOptionAnalysis {
  label: string;
  verdict: 'correct' | 'incorrect';
  reason: string;
}

export interface AstraMathTutorBreakdown {
  topic: string;
  ruleName: string;
  simpleConcept: string;
  formula: string;
  steps: AstraMathTutorStep[];
  finalResult: string;
  optionAnalysis?: AstraMathOptionAnalysis[];
  commonMistakeToWatch: string;
}

export type AstraInlineVisualKind =
  | 'chinese_tianzige'
  | 'german_cases'
  | 'german_word_order'
  | 'german_separable_verb'
  | 'german_umlaut_eszett'
  | 'math_function'
  | 'cs_flowchart'
  | 'readiness_gap';

export interface AstraInlineVisualSpec {
  kind: AstraInlineVisualKind;
  title: string;
  caption?: string;
  /** Chinese characters to render with verified Tianzige stroke order (e.g. "你好", "学", "习", "写", "中国") */
  chineseChars?: string[];
  /** German example sentence or verb pair */
  germanExample?: {
    sentence?: string;
    infinitive?: string;
    prefix?: string;
    stem?: string;
    clauseLead?: string;
    verbFinal?: string;
  };
  /** Math function plot descriptor (linear | quadratic | exponential | sine | custom label) */
  mathPlot?: {
    fnType: 'linear' | 'quadratic' | 'exponential' | 'sine';
    formulaLabel: string;
    xMin?: number;
    xMax?: number;
    a?: number;
    b?: number;
    c?: number;
    highlightPoint?: { x: number; y: number; label: string };
  };
  /** CS / algorithm flowchart steps */
  flowSteps?: Array<{ label: string; detail?: string; kind?: 'start' | 'process' | 'decision' | 'end' }>;
  /** Real recorded readiness gap bars (null actualPct renders "Unassessed" — never fabricated!) */
  readinessBars?: Array<{
    label: string;
    actualPct: number | null;
    targetPct: number;
    statusNote?: string;
  }>;
}

export interface AstraInlineWritingExercise {
  language: 'chinese' | 'german';
  target: string;
  pinyin?: string;
  meaning?: string;
  requiredStrokeCount?: number;
  promptNote?: string;
  mode?: 'basics' | 'words' | 'sentences';
}

export interface AstraActionLauncher {
  id: string;
  label: string;
  subtitle?: string;
  kind:
    | 'sat_unit'
    | 'act_science'
    | 'math_mastery'
    | 'focus_sprint'
    | 'handwriting_studio'
    | 'chinese_hsk'
    | 'german_lab'
    | 'toefl_det'
    | 'black_notebook'
    | 'university_explorer'
    | 'essay_studio';
  targetId?: string;
  language?: 'chinese' | 'german';
  minutes?: number;
}

export interface AstraMentorReply {
  replyText: string;
  depthMode: AstraDepthMode;
  responseStrengthLabel?: AstraResponseStrengthLabel;
  thinkingLevelApplied?: string;
  webSearchUsed?: boolean;
  teachingMethodUsed: AstraTeachingMethod;
  keyTerms?: AstraKeyTerm[];
  analogy?: string;
  workedExample?: AstraWorkedExample;
  mathTutorBreakdown?: AstraMathTutorBreakdown;
  visualSpec?: AstraVisualIllustrationSpec;
  checkQuestion?: AstraPracticeQuestion;
  recommendedChallenge?: string;
  blackNotebookDraft?: {
    conceptTag: string;
    subject: string;
    exactMistake: string;
    whyItHappened: string;
    simpleCorrection: string;
    correctRule: string;
    newExample: string;
    practiceQuestion: AstraPracticeQuestion;
  };
  blueNotebookDraft?: {
    title: string;
    subject: string;
    discoverySummary: string;
    whyItMatters: string;
    connectionToGoals: string;
    tags: string[];
  };
  suggestedActionKeys?: AstraContextualActionKey[];
  groundingSources?: { title: string; url: string }[];
  sourceDocumentUsed?: string;
  attachmentsProcessed?: { name: string; kind: string; notes: string }[];
  autoModeSelected?: boolean;
  autoModeReason?: string;
  lessonKit?: AstraThreeStageLessonKit;
  suggestThreeStageLesson?: boolean;
  inlineVisuals?: AstraInlineVisualSpec[];
  writingExercise?: AstraInlineWritingExercise;
  actionLaunchers?: AstraActionLauncher[];
  usedLocalFallback?: boolean;
}

export interface AstraChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  promptTopic?: string;
  depthMode?: AstraDepthMode;
  attachments?: AstraAttachmentMeta[];
  reply?: AstraMentorReply;
  triedMethods?: AstraTeachingMethod[];
  error?: string;
  isStreaming?: boolean;
  streamStatus?: string;
  retryable?: boolean;
  retryMeta?: {
    userText: string;
    depthMode: AstraDepthMode;
    autoMode: boolean;
    preferredMethod?: AstraTeachingMethod;
    triedMethods?: AstraTeachingMethod[];
    enableWebSearch?: boolean;
    includeVisual?: boolean;
    recentMathMistake?: string;
    displayUserText?: string;
  };
}

export interface AstraConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastSection?: string;
  depthMode: AstraDepthMode;
  messages: AstraChatMessage[];
}

export interface AstraConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastSection?: string;
  depthMode: AstraDepthMode;
  messageCount: number;
  preview: string;
  matchedSnippet?: string;
  matchSource?: 'title' | 'message' | 'attachment';
}

export type AstraContextualActionKey =
  | 'continue_lesson'
  | 'review_weakness'
  | 'practice_again'
  | 'open_pdf'
  | 'start_assessment'
  | 'view_journal'
  | 'research_university';

export interface AstraContextualAction {
  key: AstraContextualActionKey;
  label: string;
  detail: string;
  section?: NavSectionKey;
  intent?: NavigationIntent;
  drawerTab?: 'mentor' | 'black_notebook' | 'blue_notebook' | 'retention' | 'research';
}

export interface AstraStatePayload {
  blackNotebook: BlackNotebookEntry[];
  blueNotebook: BlueNotebookEntry[];
  retentionRecords: SpacedRetentionRecord[];
  conversations: AstraConversation[];
}

export interface AstraStudentEvidenceSnapshot {
  studentName: string;
  currentGradeOrLevel: string;
  intendedMajors: string[];
  targetCountries: string[];
  activeSection: string;
  activeUniversityName: string | null;
  totalStudyHours: number;
  substantiatedCompletions: number;
  verifiedXp: number;
  currentLevel: number;
  masteredConcepts: string[];
  weakConcepts: string[];
  activeBlackNotebookConcepts: string[];
  dueRetentionTopics: string[];
  decliningRetentionTopics: string[];
  upcomingDeadlines: { title: string; date: string; category: string }[];
  currentProjects: string[];
  targetUniversities: { name: string; country: string; status: string }[];
  uploadedDocuments: { id: string; name: string; pathwayId: string }[];
  recentActivities: { title: string; domain: string; date: string; scorePct?: number }[];
  writingSkillHistory?: {
    chinese: WritingSkillSummary;
    german: WritingSkillSummary;
  };
  connectedLearning?: ConnectedLearningSnapshot;
}
