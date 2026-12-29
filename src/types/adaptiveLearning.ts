/**
 * STAGE 5.4.3 — UPLOAD-BASED ADAPTIVE AI MICRO-LEARNING & MASTERY TYPES
 * Shared between server persistence / extraction / RAG APIs and client interactive UI.
 */

export type CoreLearningPathwayId =
  | 'mathematics'
  | 'english_literature'
  | 'sat_prep'
  | 'ielts_det'
  | 'essay_writing'
  | 'act_prep'
  | 'toefl_prep'
  | 'german_testdaf'
  | 'chinese_hsk'
  | 'entrance_exams'
  | 'business_academy'
  | 'computer_science'
  | 'custom';

export type StudyFileCategory =
  | 'pdf'
  | 'text'
  | 'docx'
  | 'pptx'
  | 'image'
  | 'csv'
  | 'audio'
  | 'video';

export interface DocumentChunk {
  id: string;
  pageOrSlide: string;
  heading: string;
  text: string;
  keywords: string[];
}

export interface ParsedDataTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface StudyDocumentRecord {
  id: string;
  originalName: string;
  storedFileName: string;
  mimeType: string;
  fileCategory: StudyFileCategory;
  sizeBytes: number;
  pathwayId: CoreLearningPathwayId;
  subjectLabel: string;
  collectionName: string;
  status: 'processing' | 'ready' | 'error';
  processingNotes: string;
  errorMessage?: string;
  extractedWordCount: number;
  pageOrSectionCount: number;
  extractedHeadings: string[];
  chunks: DocumentChunk[];
  parsedTables?: ParsedDataTable[];
  createdAt: string;
  updatedAt: string;
}

export interface StorageQuotaStatus {
  usedBytes: number;
  quotaBytes: number;
  usedPct: number;
  maxFileSizeBytes: number;
  documentCount: number;
  courseCount: number;
  supportedFormats: {
    category: StudyFileCategory;
    label: string;
    extensions: string[];
    method: string;
  }[];
}

export type AdaptiveMasteryState =
  | 'Not Started'
  | 'Learning'
  | 'Familiar'
  | 'Developing'
  | 'Proficient'
  | 'Mastered'
  | 'Needs Revision';

export const ADAPTIVE_MASTERY_ORDER: AdaptiveMasteryState[] = [
  'Not Started',
  'Learning',
  'Familiar',
  'Developing',
  'Proficient',
  'Mastered',
  'Needs Revision',
];

export type QuestionFormat =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_in_blank'
  | 'matching'
  | 'short_answer';

export type DifficultyTier = 'foundation' | 'standard' | 'exam_trap';

export type RemediationMethod =
  | 'analogy'
  | 'story'
  | 'diagram'
  | 'worked_example'
  | 'step_breakdown';

export interface ConceptDiagramSpec {
  title: string;
  kind: 'flow' | 'comparison' | 'cycle' | 'hierarchy';
  nodes: {
    id: string;
    label: string;
    sublabel?: string;
    highlight?: boolean;
  }[];
  edges: {
    from: string;
    to: string;
    label?: string;
  }[];
}

export interface SourceReferenceQuote {
  documentName: string;
  pageOrSection: string;
  quote: string;
}

export interface AdaptiveMicroLesson {
  id: string;
  title: string;
  conceptTag: string;
  estimatedMinutes: number;
  simpleExplanation: string;
  definitions: {
    term: string;
    meaning: string;
  }[];
  workedExample: {
    problem: string;
    steps: string[];
    answer: string;
  };
  realLifeAnalogy: string;
  diagram: ConceptDiagramSpec;
  examCluesAndRules: string[];
  sourceReferences: SourceReferenceQuote[];
  aiExplanationBoundaryNote: string;
}

export interface AdaptiveQuestion {
  id: string;
  format: QuestionFormat;
  difficulty: DifficultyTier;
  conceptTag: string;
  leftPaneContext: {
    kind: 'passage' | 'math_problem' | 'table' | 'diagram' | 'source_excerpt';
    title: string;
    body: string;
    sourceCitation?: string;
    table?: ParsedDataTable;
    diagram?: ConceptDiagramSpec;
    workedExamplePreview?: string;
  };
  prompt: string;
  options?: string[];
  correctIndex?: number;
  eliminatableIndices?: number[];
  correctText?: string;
  acceptedAnswers?: string[];
  matchingPairs?: { left: string; right: string }[];
  shortAnswerKeywords?: string[];
  hints: string[];
  workedSolution: string;
  explanationCorrect: string;
  explanationIncorrect: string;
  commonMisconception: string;
  sourceCitation?: string;
}

export interface AdaptiveFlashcard {
  id: string;
  front: string;
  back: string;
  conceptTag: string;
  sourceCitation?: string;
}

export interface AdaptiveUnit {
  id: string;
  unitNumber: number;
  title: string;
  summary: string;
  sourceCoverage: string;
  microLessons: AdaptiveMicroLesson[];
  flashcards: AdaptiveFlashcard[];
  practiceExercises: AdaptiveQuestion[];
  quiz1: AdaptiveQuestion[];
  quiz2: AdaptiveQuestion[];
  unitTest: AdaptiveQuestion[];
}

export interface AdaptiveCourse {
  id: string;
  title: string;
  pathwayId: CoreLearningPathwayId;
  subjectDomain: string;
  countryOrExamTag?: string;
  sourceDocumentIds: string[];
  sourceDocumentNames: string[];
  isUploadedGenerated: boolean;
  overview: string;
  createdAt: string;
  updatedAt: string;
  units: AdaptiveUnit[];
  finalAssessment: AdaptiveQuestion[];
}

export interface UnitMasteryRecord {
  courseId: string;
  unitId: string;
  pathwayId: CoreLearningPathwayId;
  state: AdaptiveMasteryState;
  masteryPct: number;
  lessonsViewedIds: string[];
  quiz1BestPct: number | null;
  quiz2BestPct: number | null;
  practiceBestPct: number | null;
  unitTestBestPct: number | null;
  finalTestBestPct: number | null;
  attemptsCount: number;
  missedConceptCounts: Record<string, number>;
  nextReviewDate: string | null;
  lastAssessedAt: string | null;
  updatedAt: string;
}

export interface XpAuditEntry {
  id: string;
  dedupeKey: string;
  timestamp: string;
  activityDate: string;
  sourceLabel: string;
  pathwayId: CoreLearningPathwayId;
  xpDelta: number;
  formulaNote: string;
  status: 'active' | 'corrected' | 'revoked';
  correctionReason?: string;
  correctedAt?: string;
}

export interface AdaptiveRemediationResponse {
  method: RemediationMethod;
  methodLabel: string;
  diagnosedMisconception: string;
  title: string;
  explanation: string;
  diagram?: ConceptDiagramSpec;
  checkQuestion: {
    prompt: string;
    options: string[];
    correctIndex: number;
    feedback: string;
  };
  sourceCitations: SourceReferenceQuote[];
}

export interface RagPassageHit {
  documentId: string;
  documentName: string;
  chunkId: string;
  pageOrSlide: string;
  heading: string;
  excerpt: string;
  score: number;
}
