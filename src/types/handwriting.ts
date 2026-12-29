export type HandwritingLanguage = 'chinese' | 'german';

export type HandwritingMode = 'basics' | 'words' | 'sentences';

export type SentencePracticeKind = 'copy' | 'memory' | 'dictation';

export type GermanScriptStyle = 'print' | 'cursive';

export type StrokeOrderStatus =
  | 'correct'
  | 'needs_correction'
  | 'uncertain'
  | 'not_assessed';

export type EvaluationConfidence = 'high' | 'medium' | 'low' | 'unreadable';

export interface StrokePoint {
  x: number; // normalized 0..1 relative to canvas width
  y: number; // normalized 0..1 relative to canvas height
  t: number; // elapsed ms from stroke start
  p?: number; // pointer pressure 0..1 when available
}

export interface RecordedStroke {
  id: string;
  points: StrokePoint[];
  startedAt: number;
  endedAt: number;
}

export interface StrokeOrderGuideStep {
  /** 1-based stroke order index */
  number: number;
  /** Stroke name in Chinese & English (e.g. "横 (Héng) — Horizontal") */
  name: string;
  /** Short drawing direction hint */
  direction: string;
  /** Optional stroke category for direction matching */
  shortDir?: 'heng' | 'shu' | 'pie' | 'na' | 'dian' | 'ti' | 'turn' | 'other';
  /** SVG path in 0..256 (verified) or 0..100 coordinate space inside a single Tianzige cell */
  path: string;
  /** Label anchor coordinate */
  labelX: number;
  labelY: number;
  /** Start point coordinate */
  startX: number;
  startY: number;
  /** End point coordinate (for exact vector direction checks & arrowheads) */
  endX?: number;
  endY?: number;
  /** True when this stroke belongs to the character's radical */
  isRadical?: boolean;
  /** Recommended stroke draw duration in milliseconds (default 600ms) */
  durationMs?: number;
}

export interface ChineseCharBreakdown {
  char: string;
  pinyin: string;
  meaning: string;
  strokeCount: number;
  radical: string;
  verifiedSource?: string;
  /** Coordinate viewBox size (256 for verified hanzi-writer-data, 100 for legacy) */
  coordSize?: 100 | 256;
  strokes: StrokeOrderGuideStep[];
}

export interface StrokeDirectionFeedback {
  strokeNumber: number;
  strokeName: string;
  expectedDir: string;
  drawnDir: string;
  angleDiffDeg: number;
  status: 'good' | 'warn' | 'wrong';
  note: string;
}

export interface HandwritingBBoxFeedback {
  fillPct: number;
  widthPct: number;
  heightPct: number;
  centered: boolean;
  centerOffsetX: number;
  centerOffsetY: number;
  clippedEdge: boolean;
  note: string;
}

export interface HandwritingTargetItem {
  id: string;
  language: HandwritingLanguage;
  mode: HandwritingMode;
  target: string;
  label: string;
  meaning: string;
  /** Chinese pinyin reading */
  pinyin?: string;
  /** Chinese required stroke count across all characters in target */
  requiredStrokeCount?: number;
  /** Chinese per-character Tianzige stroke-order diagrams */
  chineseChars?: ChineseCharBreakdown[];
  /** Number of Tianzige cells for Chinese canvas (1, 2, or multi) */
  cellCount?: number;
  /** Step-by-step formation instructions */
  howToDraw: string[];
  /** Common learner pitfalls to watch out for */
  commonMistakes: string[];
  /** German focus tags */
  germanFocus?: Array<'umlaut' | 'eszett' | 'capitalization' | 'noun_cap' | 'spelling' | 'grammar'>;
  /** German word/sentence note */
  grammarNote?: string;
  /** German cursive writing tip */
  cursiveTip?: string;
  /** Dictation speech string */
  dictationText?: string;
}

export interface ChineseEvaluationMetrics {
  /** 0-100 if assessed, null if unreadable/not applicable */
  characterAccuracy: number | null;
  drawnStrokeCount: number;
  requiredStrokeCount: number | null;
  /** Exact deterministic check: drawn === required */
  strokeCountMatch: boolean | null;
  missingStrokes: number | null;
  extraStrokes: number | null;
  /** Strictly separated from strokeCountMatch — never claimed correct from count alone */
  strokeOrderStatus: StrokeOrderStatus;
  strokeOrderNote: string;
  proportionsNote: string;
}

export interface GermanEvaluationMetrics {
  umlautAccuracy: number | null;
  eszettAccuracy: number | null;
  capitalizationAccuracy: number | null;
  spellingAccuracy: number | null;
  grammarScore: number | null;
  weakPatterns: string[];
}

export interface HandwritingMistakeSummary {
  shouldLog: boolean;
  conceptTag: string;
  errorCategory:
    | 'stroke_count'
    | 'stroke_order'
    | 'character_form'
    | 'umlaut'
    | 'eszett'
    | 'capitalization'
    | 'spelling'
    | 'grammar'
    | 'legibility';
  exactMistake: string;
  whyItHappened: string;
  simpleCorrection: string;
  correctRule: string;
  newExample: string;
  practiceQuestion: {
    prompt: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  };
}

export interface HandwritingEvaluationResult {
  id: string;
  language: HandwritingLanguage;
  mode: HandwritingMode;
  target: string;
  inputKind: 'canvas' | 'typed_german';
  /** Distinguishes instant zero-quota local geometric estimates from optional AI vision checks */
  evaluationSource?: 'local_geometric' | 'local_deterministic' | 'gemini_vision';
  typedText?: string;
  recognizedText: string;
  matchesTarget: boolean;
  confidence: EvaluationConfidence;
  unreadableFlag: boolean;
  /** 0-100 or null when unreadable / typed mode */
  legibilityScore: number | null;
  /** 0-100 overall accuracy or null when unreadable */
  overallScore: number | null;
  correctPoints: string[];
  issues: string[];
  specificCorrections: string[];
  nextExercise: string;
  directionFeedback?: StrokeDirectionFeedback[];
  bboxFeedback?: HandwritingBBoxFeedback;
  chineseMetrics?: ChineseEvaluationMetrics;
  germanMetrics?: GermanEvaluationMetrics;
  mistakeSummary?: HandwritingMistakeSummary;
  evaluatedAt: string;
}

export interface HandwritingSubmissionRecord {
  id: string;
  language: HandwritingLanguage;
  mode: HandwritingMode;
  targetId: string;
  target: string;
  meaning: string;
  pinyin?: string;
  inputKind: 'canvas' | 'typed_german';
  sentencePracticeKind?: SentencePracticeKind;
  germanScriptStyle?: GermanScriptStyle;
  traceGuideUsed: boolean;
  drawnStrokeCount: number;
  requiredStrokeCount?: number;
  typedText?: string;
  evaluation: HandwritingEvaluationResult;
  /** Count of units (characters for Chinese, words for German) */
  characterCount: number;
  wordCount: number;
  createdAt: string;
  loggedToBlackNotebook?: boolean;
  loggedToWeakPoints?: boolean;
}

export interface WritingSkillSummary {
  language: HandwritingLanguage;
  submissionCount: number;
  totalCharactersWritten: number;
  totalWordsWritten: number;
  lastPracticedAt: string | null;
  /** Average across assessed records only; null = "Not Assessed" */
  averageLegibilityPct: number | null;
  averageOverallPct: number | null;
  /** Chinese-specific real metrics (null = Not Assessed) */
  chinese?: {
    characterAccuracyPct: number | null;
    strokeCountAccuracyPct: number | null;
    strokeOrderAssessedCount: number;
    strokeOrderAccuracyPct: number | null;
    weakestCharacters: Array<{ target: string; pinyin?: string; attempts: number; misses: number; avgScore: number | null }>;
    charactersNeedingPractice: string[];
  };
  /** German-specific real metrics (null = Not Assessed) */
  german?: {
    umlautAccuracyPct: number | null;
    eszettAccuracyPct: number | null;
    capitalizationAccuracyPct: number | null;
    spellingAccuracyPct: number | null;
    grammarScorePct: number | null;
    weakestWords: Array<{ target: string; attempts: number; misses: number; avgScore: number | null }>;
    weakPatterns: string[];
  };
  recentMistakes: Array<{
    target: string;
    conceptTag: string;
    issue: string;
    correction: string;
    date: string;
  }>;
}

export interface SeparateWritingSkillHistory {
  chinese: HandwritingSubmissionRecord[];
  german: HandwritingSubmissionRecord[];
}

export interface OpenHandwritingStudioDetail {
  language: HandwritingLanguage;
  mode?: HandwritingMode;
  targetId?: string;
  sourceLabel?: string;
}
