import {
  EssayAssessmentRecord,
  EssayDimensionKey,
  EssayDimensionScore,
  EssayEntry,
  EssayScoringMethodId,
  EssayWeaknessCategory,
  EssayWeaknessFinding,
  FinalReadFlag,
  FinalReadSectionReview,
  FinalReadSession,
  JournalEntry,
} from '../types/foundation';
import { createId } from '../db/indexedDb';

export const ESSAY_WEAKNESS_META: Record<
  EssayWeaknessCategory,
  {
    label: string;
    shortLabel: string;
    pathway: 'english_literature' | 'essay_writing';
    pathwayLabel: string;
  }
> = {
  grammar_punctuation: {
    label: 'Grammar & Punctuation',
    shortLabel: 'Grammar',
    pathway: 'english_literature',
    pathwayLabel: 'English Language & Literature',
  },
  sentence_clarity: {
    label: 'Sentence Structure & Clarity',
    shortLabel: 'Clarity',
    pathway: 'english_literature',
    pathwayLabel: 'English Language & Literature',
  },
  vocabulary_choice: {
    label: 'Vocabulary & Word Choice',
    shortLabel: 'Vocabulary',
    pathway: 'english_literature',
    pathwayLabel: 'English Language & Literature',
  },
  repetition_wordiness: {
    label: 'Repetition & Unnecessary Wording',
    shortLabel: 'Concision',
    pathway: 'essay_writing',
    pathwayLabel: 'Essay Improvement Pathway',
  },
  intro_conclusion: {
    label: 'Introduction & Conclusion Strength',
    shortLabel: 'Intro / Conclusion',
    pathway: 'essay_writing',
    pathwayLabel: 'Essay Improvement Pathway',
  },
  organization_transitions: {
    label: 'Paragraph Organization & Transitions',
    shortLabel: 'Organization',
    pathway: 'essay_writing',
    pathwayLabel: 'Essay Improvement Pathway',
  },
  unsupported_claim: {
    label: 'Missing Explanations & Unsupported Claims',
    shortLabel: 'Support & Logic',
    pathway: 'essay_writing',
    pathwayLabel: 'Essay Improvement Pathway',
  },
  unclear_example: {
    label: 'Unclear Examples & Insufficient Detail',
    shortLabel: 'Specificity',
    pathway: 'essay_writing',
    pathwayLabel: 'Essay Improvement Pathway',
  },
  voice_reflection: {
    label: 'Authenticity, Personal Voice & Reflection',
    shortLabel: 'Voice & Reflection',
    pathway: 'essay_writing',
    pathwayLabel: 'Essay Improvement Pathway',
  },
  prompt_alignment: {
    label: 'Prompt Responsiveness & Focus',
    shortLabel: 'Prompt Focus',
    pathway: 'essay_writing',
    pathwayLabel: 'Essay Improvement Pathway',
  },
};

export const ESSAY_DIMENSION_ORDER: { key: EssayDimensionKey; label: string; shortLabel: string }[] = [
  { key: 'prompt_response', label: 'Prompt Response & Focus', shortLabel: 'Prompt' },
  { key: 'grammar_punctuation', label: 'Grammar & Punctuation', shortLabel: 'Grammar' },
  { key: 'sentence_clarity', label: 'Sentence Structure & Clarity', shortLabel: 'Clarity' },
  { key: 'vocabulary_choice', label: 'Vocabulary & Word Choice', shortLabel: 'Vocabulary' },
  { key: 'concision_repetition', label: 'Concision & Non-Repetition', shortLabel: 'Concision' },
  { key: 'organization_transitions', label: 'Organization & Transitions', shortLabel: 'Organization' },
  { key: 'evidence_specificity', label: 'Explanations & Concrete Examples', shortLabel: 'Evidence' },
  { key: 'voice_reflection', label: 'Authenticity, Voice & Reflection', shortLabel: 'Voice' },
];

export function scoreToBand(score: number): EssayDimensionScore['band'] {
  if (score >= 7.5) return 'Strong';
  if (score >= 5.5) return 'Developing';
  return 'Needs Focused Work';
}

export function splitIntoParagraphs(content: string): string[] {
  return content
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function countEssayWords(content: string): number {
  const trimmed = content.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function splitSentences(paragraph: string): string[] {
  return (
    paragraph
      .match(/[^.!?]+(?:[.!?]+["”']?|$)/g)
      ?.map((s) => s.trim())
      .filter(Boolean) ?? [paragraph.trim()]
  );
}

function clampScore(value: number): number {
  return Math.round(Math.max(1, Math.min(10, value)) * 10) / 10;
}

export function getParagraphRoleLabel(index: number, total: number): string {
  if (total === 1) return 'Section 1 · Single-Paragraph Draft';
  if (index === 0) return 'Section 1 · Introduction';
  if (index === total - 1) return `Section ${index + 1} · Conclusion`;
  return `Section ${index + 1} · Body Paragraph ${index}`;
}

export interface HighlightSegment {
  text: string;
  findingId?: string;
  severity?: 'important' | 'minor';
}

/**
 * Safely splits a paragraph into plain text and highlighted excerpt segments (zero raw HTML injection).
 */
export function buildParagraphHighlightSegments(
  paragraph: string,
  findings: { id: string; excerpt: string; severity: 'important' | 'minor' }[]
): HighlightSegment[] {
  if (!paragraph || findings.length === 0) {
    return [{ text: paragraph }];
  }

  const lowerPara = paragraph.toLowerCase();
  const ranges: { start: number; end: number; findingId: string; severity: 'important' | 'minor' }[] = [];

  for (const f of findings) {
    const cleanExcerpt = f.excerpt.trim().replace(/^["“']|["”']$/g, '');
    if (cleanExcerpt.length < 4) continue;
    let idx = lowerPara.indexOf(cleanExcerpt.toLowerCase());
    let matchLen = cleanExcerpt.length;

    // Fallback: match the first 48 characters if the quote spans slightly differently
    if (idx === -1 && cleanExcerpt.length > 36) {
      const prefix = cleanExcerpt.slice(0, 36).toLowerCase();
      idx = lowerPara.indexOf(prefix);
      if (idx !== -1) {
        matchLen = Math.min(paragraph.length - idx, cleanExcerpt.length);
      }
    }

    if (idx !== -1) {
      const end = idx + matchLen;
      const overlaps = ranges.some((r) => idx < r.end && end > r.start);
      if (!overlaps) {
        ranges.push({ start: idx, end, findingId: f.id, severity: f.severity });
      }
    }
  }

  if (ranges.length === 0) {
    return [{ text: paragraph }];
  }

  ranges.sort((a, b) => a.start - b.start);
  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const r of ranges) {
    if (r.start > cursor) {
      segments.push({ text: paragraph.slice(cursor, r.start) });
    }
    segments.push({
      text: paragraph.slice(r.start, r.end),
      findingId: r.findingId,
      severity: r.severity,
    });
    cursor = r.end;
  }

  if (cursor < paragraph.length) {
    segments.push({ text: paragraph.slice(cursor) });
  }

  return segments;
}

const VALID_CATEGORIES = new Set<EssayWeaknessCategory>([
  'grammar_punctuation',
  'sentence_clarity',
  'vocabulary_choice',
  'repetition_wordiness',
  'intro_conclusion',
  'organization_transitions',
  'unsupported_claim',
  'unclear_example',
  'voice_reflection',
  'prompt_alignment',
]);

function normalizeCategory(raw: unknown): EssayWeaknessCategory {
  const str = String(raw || '').trim() as EssayWeaknessCategory;
  return VALID_CATEGORIES.has(str) ? str : 'sentence_clarity';
}

function locateBestParagraphIndex(excerpt: string, paragraphs: string[], hintedIndex: number): number {
  const clean = excerpt.trim().replace(/^["“']|["”']$/g, '').toLowerCase();
  if (clean.length >= 6) {
    const exactIdx = paragraphs.findIndex((p) => p.toLowerCase().includes(clean));
    if (exactIdx !== -1) return exactIdx + 1;
    const prefix = clean.slice(0, 32);
    const prefixIdx = paragraphs.findIndex((p) => p.toLowerCase().includes(prefix));
    if (prefixIdx !== -1) return prefixIdx + 1;
  }
  if (hintedIndex >= 1 && hintedIndex <= paragraphs.length) return hintedIndex;
  return 1;
}

/**
 * Converts structured Gemini API JSON response into verified EssayAssessmentRecord + FinalReadSession.
 */
export function buildRecordsFromAiResponse(params: {
  essay: EssayEntry;
  content: string;
  scoringMethodId: EssayScoringMethodId;
  scoringMethodLabel: string;
  rawAnalysis: Record<string, unknown>;
  versionLabel: string;
  existingBaselineSnapshot?: string;
  priorRecheckCount?: number;
}): { assessment: EssayAssessmentRecord; finalReadSession: FinalReadSession } {
  const {
    content,
    scoringMethodId,
    scoringMethodLabel,
    rawAnalysis,
    versionLabel,
    existingBaselineSnapshot,
    priorRecheckCount = 0,
  } = params;

  const now = new Date().toISOString();
  const paragraphs = splitIntoParagraphs(content);
  const words = countEssayWords(content);

  const rawDims = Array.isArray(rawAnalysis.dimensions) ? rawAnalysis.dimensions : [];
  const dimMap = new Map<string, Record<string, unknown>>();
  for (const item of rawDims) {
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      dimMap.set(String(rec.key || ''), rec);
    }
  }

  const dimensions: EssayDimensionScore[] = ESSAY_DIMENSION_ORDER.map((meta) => {
    const found = dimMap.get(meta.key);
    const num = found && typeof found.score === 'number' && !Number.isNaN(found.score)
      ? clampScore(found.score)
      : 6.0;
    return {
      key: meta.key,
      label: meta.label,
      score: num,
      band: scoreToBand(num),
      rationale:
        found && typeof found.rationale === 'string' && found.rationale.trim()
          ? found.rationale.trim()
          : 'Evaluated directly against the submitted manuscript.',
    };
  });

  const rawFindings = Array.isArray(rawAnalysis.findings) ? rawAnalysis.findings : [];
  const findings: EssayWeaknessFinding[] = rawFindings
    .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
    .map((f) => {
      const cat = normalizeCategory(f.category);
      const rawExcerpt = String(f.excerpt || '').trim();
      const hintedPara = typeof f.paragraphIndex === 'number' ? Math.round(f.paragraphIndex) : 1;
      const paraIdx = locateBestParagraphIndex(rawExcerpt, paragraphs, hintedPara);
      const fallbackSentence = splitSentences(paragraphs[paraIdx - 1] || content)[0] || content.slice(0, 140);
      const excerpt = rawExcerpt.length >= 4 ? rawExcerpt : fallbackSentence;
      const pathway: 'english_literature' | 'essay_writing' =
        f.learningPathway === 'english_literature' || f.learningPathway === 'essay_writing'
          ? f.learningPathway
          : ESSAY_WEAKNESS_META[cat].pathway;

      const severity: 'important' | 'minor' = f.severity === 'minor' ? 'minor' : 'important';

      return {
        id: createId('efind'),
        category: cat,
        severity,
        paragraphIndex: paraIdx,
        excerpt,
        whatIsWrong: String(f.whatIsWrong || 'This passage needs sharper precision and clarity.').trim(),
        whyItMatters: String(f.whyItMatters || 'Readers may lose clarity or miss the central point of your argument.').trim(),
        howToImprove: String(f.howToImprove || 'Revise this sentence using concrete nouns, active verbs, and direct reasoning.').trim(),
        exampleRevision: String(f.exampleRevision || excerpt).trim(),
        writingRule: String(f.writingRule || 'Anchor each sentence to a clear subject, strong verb, and concrete evidence.').trim(),
        learningPathway: pathway,
      };
    })
    .slice(0, 16);

  const strengths = Array.isArray(rawAnalysis.strengths)
    ? rawAnalysis.strengths.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 5)
    : [];

  const revisionPriorities = Array.isArray(rawAnalysis.revisionPriorities)
    ? rawAnalysis.revisionPriorities.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 6)
    : findings.slice(0, 4).map((f) => `${ESSAY_WEAKNESS_META[f.category].shortLabel}: ${f.howToImprove}`);

  const overallSummary =
    typeof rawAnalysis.overallSummary === 'string' && rawAnalysis.overallSummary.trim()
      ? rawAnalysis.overallSummary.trim()
      : `Analyzed ${words} words across ${paragraphs.length} section(s), surfacing ${findings.filter((f) => f.severity === 'important').length} important and ${findings.filter((f) => f.severity === 'minor').length} minor improvement flags.`;

  const assessment: EssayAssessmentRecord = {
    id: createId('eassess'),
    createdAt: now,
    versionLabel,
    scoringMethodId,
    scoringMethodLabel,
    wordCount: words,
    paragraphCount: paragraphs.length,
    contentSnapshot: content,
    overallSummary,
    strengths:
      strengths.length > 0
        ? strengths
        : ['Draft contains clear working material ready for targeted revision.'],
    dimensions,
    findings,
    revisionPriorities,
  };

  // Build section-by-section Final Read review
  const rawSections = Array.isArray(rawAnalysis.sectionReviews) ? rawAnalysis.sectionReviews : [];
  const sections: FinalReadSectionReview[] = paragraphs.map((para, idx) => {
    const sectionNum = idx + 1;
    const aiSec = rawSections.find(
      (s): s is Record<string, unknown> =>
        Boolean(s && typeof s === 'object' && Number((s as Record<string, unknown>).sectionIndex) === sectionNum)
    );
    const matchingFlags: FinalReadFlag[] = findings
      .filter((f) => f.paragraphIndex === sectionNum)
      .map((f) => ({
        id: createId('frflag'),
        severity: f.severity,
        category: f.category,
        excerpt: f.excerpt,
        whatIsWrong: f.whatIsWrong,
        whyItMatters: f.whyItMatters,
        howToImprove: f.howToImprove,
        exampleRevision: f.exampleRevision,
        writingRule: f.writingRule,
        learningPathway: f.learningPathway,
        resolved: false,
      }));

    const roleLabel =
      aiSec && typeof aiSec.roleLabel === 'string' && aiSec.roleLabel.trim()
        ? aiSec.roleLabel.trim()
        : getParagraphRoleLabel(idx, paragraphs.length);

    const summary =
      aiSec && typeof aiSec.summary === 'string' && aiSec.summary.trim()
        ? aiSec.summary.trim()
        : matchingFlags.length === 0
        ? 'No major structural or grammatical flags surfaced in this section. Verify flow with neighboring paragraphs.'
        : `${matchingFlags.filter((f) => f.severity === 'important').length} important and ${matchingFlags.filter((f) => f.severity === 'minor').length} minor flag(s) identified for targeted revision.`;

    return {
      sectionIndex: sectionNum,
      roleLabel,
      excerptPreview: para.length > 160 ? `${para.slice(0, 157)}...` : para,
      summary,
      flags: matchingFlags,
    };
  });

  const finalReadSession: FinalReadSession = {
    id: createId('fread'),
    startedAt: now,
    updatedAt: now,
    recheckCount: priorRecheckCount,
    scoringMethodId,
    scoringMethodLabel,
    baselineSnapshot: existingBaselineSnapshot ?? content,
    sections,
  };

  return { assessment, finalReadSession };
}

/* ============================================================================
 * DETERMINISTIC LOCAL STRUCTURAL & STYLE DIAGNOSTICS (TRANSPARENT RULE ENGINE)
 * ========================================================================== */

const FILLER_PHRASES: { regex: RegExp; phrase: string; suggestion: string; rule: string }[] = [
  {
    regex: /\bin order to\b/i,
    phrase: 'in order to',
    suggestion: 'Replace "in order to" with the tighter single word "to".',
    rule: 'Cut empty prepositional padding ("in order to" → "to") so verbs carry momentum.',
  },
  {
    regex: /\bdue to the fact that\b/i,
    phrase: 'due to the fact that',
    suggestion: 'Replace "due to the fact that" with "because".',
    rule: 'Prefer concise causal conjunctions ("because") over five-word bureaucratic fillers.',
  },
  {
    regex: /\b(very|really|extremely|literally|basically|actually)\s+[a-z]+\b/i,
    phrase: 'weak intensifier',
    suggestion: 'Replace the intensifier + weak word with one precise verb or adjective.',
    rule: 'Strong nouns and verbs rarely need weak intensifiers like "very", "really", or "basically".',
  },
  {
    regex: /\b(a lot of|lots of|many things|good things|various things|some stuff)\b/i,
    phrase: 'vague quantifier',
    suggestion: 'Name the exact items, number, or concrete phenomenon instead of "a lot of" or "things".',
    rule: 'Concrete specificity beats vague quantifiers ("three lab prototypes" > "a lot of things").',
  },
];

const CLICHE_OPENERS: RegExp[] = [
  /^since i was (a )?(child|young|little|kid)/i,
  /^ever since i can remember/i,
  /^webster'?s dictionary defines/i,
  /^throughout (human )?history/i,
  /^in today'?s (modern )?(world|society)/i,
];

const UNSUPPORTED_CLAIM_PATTERNS: { regex: RegExp; label: string }[] = [
  { regex: /\b(changed my life|taught me everything|made me who i am today)\b/i, label: 'sweeping personal transformation claim' },
  { regex: /\b(i am (very )?passionate about|my greatest passion is)\b/i, label: 'told rather than shown passion claim' },
  { regex: /\b(helped (so )?many people|made a huge impact|big difference)\b/i, label: 'unquantified impact statement' },
];

const TRANSITION_MARKERS = [
  'however', 'nevertheless', 'consequently', 'therefore', 'meanwhile', 'instead',
  'beyond', 'although', 'while', 'yet', 'still', 'furthermore', 'moreover',
  'later', 'soon', 'after', 'before', 'building on', 'this experience', 'that moment',
  'as a result', 'in contrast', 'on the other hand', 'similarly', 'ultimately',
];

const REFLECTION_MARKERS = [
  'realized', 'learned', 'understood', 'questioned', 'reconsidered', 'shifted',
  'noticed', 'discovered', 'taught me', 'perspective', 'assumption', 'challenged',
  'mistake', 'failed', 'refined', 'why', 'because',
];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'you', 'your', 'can', 'will', 'into',
  'about', 'they', 'their', 'them', 'when', 'what', 'which', 'where', 'how',
  'then', 'than', 'also', 'each', 'more', 'most', 'only', 'such', 'been',
  'being', 'over', 'after', 'before', 'between', 'through', 'during', 'under',
  'essay', 'write', 'describe', 'explain', 'discuss', 'tell', 'prompt',
]);

/**
 * Transparent local structural & style analysis engine.
 * Clearly tagged with `essay_rubric_v1_local` so it is never confused with Gemini AI scoring.
 */
export function runLocalEssayAnalysis(params: {
  essay: EssayEntry;
  content: string;
  versionLabel: string;
  existingBaselineSnapshot?: string;
  priorRecheckCount?: number;
}): { assessment: EssayAssessmentRecord; finalReadSession: FinalReadSession } {
  const { essay, content, versionLabel, existingBaselineSnapshot, priorRecheckCount = 0 } = params;
  const now = new Date().toISOString();
  const paragraphs = splitIntoParagraphs(content);
  const words = countEssayWords(content);
  const findings: EssayWeaknessFinding[] = [];

  let grammarIssues = 0;
  let clarityIssues = 0;
  let vocabIssues = 0;
  let repetitionIssues = 0;
  let orgIssues = 0;
  let evidenceIssues = 0;
  let voiceIssues = 0;

  const addFinding = (f: Omit<EssayWeaknessFinding, 'id'>) => {
    if (findings.length >= 16) return;
    // Prevent duplicate identical quotes + categories
    if (findings.some((x) => x.category === f.category && x.excerpt === f.excerpt)) return;
    findings.push({ ...f, id: createId('efind') });
  };

  paragraphs.forEach((para, pIdx) => {
    const paraNum = pIdx + 1;
    const sentences = splitSentences(para);
    const paraWords = countEssayWords(para);

    // 1. Intro / Conclusion checks
    if (pIdx === 0 && sentences[0]) {
      const firstSentence = sentences[0];
      if (CLICHE_OPENERS.some((rx) => rx.test(firstSentence))) {
        orgIssues += 1;
        addFinding({
          category: 'intro_conclusion',
          severity: 'important',
          paragraphIndex: paraNum,
          excerpt: firstSentence,
          whatIsWrong: 'Opening relies on a familiar admissions cliché rather than a specific scene or tension.',
          whyItMatters: 'Admissions readers review thousands of drafts; generic openings delay your unique voice.',
          howToImprove: 'Start directly inside a concrete moment, question, or observation that only you could write.',
          exampleRevision: `Consider opening with the exact turning point or problem from paragraph ${paragraphs.length > 1 ? 2 : 1} instead of summarizing your background broadly.`,
          writingRule: 'Open in motion: begin with a specific scene, question, or tension instead of a broad life-history opener.',
          learningPathway: 'essay_writing',
        });
      }
    }

    // 2. Paragraph length / wall of text check
    if (paraWords > 195) {
      orgIssues += 1;
      addFinding({
        category: 'organization_transitions',
        severity: 'important',
        paragraphIndex: paraNum,
        excerpt: sentences[0] || para.slice(0, 140),
        whatIsWrong: `Paragraph ${paraNum} is ${paraWords} words long, combining multiple distinct ideas in one dense block.`,
        whyItMatters: 'Overly long paragraphs hide your transitions and make it harder for readers to follow each logical turn.',
        howToImprove: 'Split this paragraph where the time, action, or insight shifts so each paragraph advances one clear idea.',
        exampleRevision: 'Break after your concrete example so the reflection and takeaway get their own clean paragraph.',
        writingRule: 'One paragraph = one dominant move (scene, argument, or reflection).',
        learningPathway: 'essay_writing',
      });
    }

    // 3. Body paragraph transition check
    if (pIdx > 0 && pIdx < paragraphs.length - 1 && sentences[0]) {
      const firstLower = sentences[0].toLowerCase();
      const hasBridge = TRANSITION_MARKERS.some((m) => firstLower.includes(m));
      if (!hasBridge && sentences[0].split(/\s+/).length > 5 && orgIssues < 3) {
        orgIssues += 0.5;
        addFinding({
          category: 'organization_transitions',
          severity: 'minor',
          paragraphIndex: paraNum,
          excerpt: sentences[0],
          whatIsWrong: 'Topic sentence jumps into a new point without explicitly connecting back to the previous paragraph.',
          whyItMatters: 'Without a logical bridge, strong paragraphs can feel like disconnected diary entries.',
          howToImprove: 'Echo a key idea or tension from the prior paragraph in the first clause before introducing the new focus.',
          exampleRevision: `Link back to the previous paragraph's question before stating: "${sentences[0]}"`,
          writingRule: 'Bridge old information to new information at the start of every body paragraph.',
          learningPathway: 'essay_writing',
        });
      }
    }

    // 4. Consecutive "I" sentence-opener repetition
    let consecutiveI = 0;
    for (let sIdx = 0; sIdx < sentences.length; sIdx++) {
      const s = sentences[sIdx];
      if (/^I\b/.test(s)) {
        consecutiveI += 1;
        if (consecutiveI === 3) {
          repetitionIssues += 1;
          const runExcerpt = sentences.slice(sIdx - 2, sIdx + 1).join(' ');
          addFinding({
            category: 'repetition_wordiness',
            severity: 'minor',
            paragraphIndex: paraNum,
            excerpt: runExcerpt.length > 260 ? s : runExcerpt,
            whatIsWrong: 'Three consecutive sentences start with "I", creating a repetitive rhythm.',
            whyItMatters: 'Monotonous sentence openings flatten voice even when the underlying story is compelling.',
            howToImprove: 'Begin at least one sentence with a time anchor, action phrase, or the object of your work.',
            exampleRevision: `Try inverting one clause—for example, lead with what happened or what you observed before introducing "I".`,
            writingRule: 'Vary sentence openings across clauses, prepositional anchors, and subjects to maintain rhythm.',
            learningPathway: 'english_literature',
          });
        }
      } else {
        consecutiveI = 0;
      }

      // 5. Grammar & mechanics checks
      const dupWordMatch = s.match(/\b([a-z]{2,})\s+\1\b/i);
      if (dupWordMatch) {
        grammarIssues += 1;
        addFinding({
          category: 'grammar_punctuation',
          severity: 'important',
          paragraphIndex: paraNum,
          excerpt: s,
          whatIsWrong: `Repeated adjacent word "${dupWordMatch[0]}" detected.`,
          whyItMatters: 'Accidental word duplication distracts readers and signals an unfinished proofread.',
          howToImprove: `Delete the extra "${dupWordMatch[1]}" and read the sentence aloud to verify flow.`,
          exampleRevision: s.replace(/\b([a-z]{2,})\s+\1\b/i, '$1'),
          writingRule: 'Always read your final draft aloud slowly to catch doubled words your eyes skip silently.',
          learningPathway: 'english_literature',
        });
      }

      if (/^[a-z]/.test(s)) {
        grammarIssues += 1;
        addFinding({
          category: 'grammar_punctuation',
          severity: 'important',
          paragraphIndex: paraNum,
          excerpt: s,
          whatIsWrong: 'Sentence begins with a lowercase letter.',
          whyItMatters: 'Capitalization errors undermine polish in formal admissions and academic writing.',
          howToImprove: 'Capitalize the first word of the sentence or merge it properly if it was intended as a clause.',
          exampleRevision: s.charAt(0).toUpperCase() + s.slice(1),
          writingRule: 'Every independent sentence must begin with a capital letter and end with clear terminal punctuation.',
          learningPathway: 'english_literature',
        });
      }

      if (/\bi\b/.test(s)) {
        grammarIssues += 1;
        addFinding({
          category: 'grammar_punctuation',
          severity: 'important',
          paragraphIndex: paraNum,
          excerpt: s,
          whatIsWrong: 'Lowercase first-person pronoun "i" found.',
          whyItMatters: 'Uncapitalized pronouns immediately stand out as rushed editing.',
          howToImprove: 'Capitalize "I" throughout the sentence.',
          exampleRevision: s.replace(/\bi\b/g, 'I'),
          writingRule: 'The first-person pronoun "I" is always capitalized in standard English.',
          learningPathway: 'english_literature',
        });
      }

      if (s.length > 25 && !/[.!?]["”']?$/.test(s)) {
        grammarIssues += 0.7;
        addFinding({
          category: 'grammar_punctuation',
          severity: 'minor',
          paragraphIndex: paraNum,
          excerpt: s,
          whatIsWrong: 'Sentence appears to be missing terminal punctuation.',
          whyItMatters: 'Missing periods or question marks leave readers unsure where the thought finishes.',
          howToImprove: 'Add appropriate closing punctuation (period, question mark, or exclamation only if truly warranted).',
          exampleRevision: `${s}.`,
          writingRule: 'Close every complete sentence cleanly before moving to the next thought.',
          learningPathway: 'english_literature',
        });
      }

      // 6. Long/tangled sentence structure
      const sWords = countEssayWords(s);
      if (sWords >= 38) {
        clarityIssues += 1;
        addFinding({
          category: 'sentence_clarity',
          severity: 'important',
          paragraphIndex: paraNum,
          excerpt: s,
          whatIsWrong: `This sentence runs ${sWords} words long, packing multiple clauses together.`,
          whyItMatters: 'Long sentences force readers to hold too many clauses in memory and dilute emphasis.',
          howToImprove: 'Split into two crisp sentences: state the action or claim first, then give the consequence or explanation.',
          exampleRevision: 'Break at the strongest conjunction ("and", "which", or "because") so each sentence makes one sharp point.',
          writingRule: 'Aim for varied sentence lengths—split sentences over 35 words unless the rhythm is deliberately controlled.',
          learningPathway: 'english_literature',
        });
      }

      // 7. Wordiness & vague vocabulary
      for (const filler of FILLER_PHRASES) {
        if (filler.regex.test(s) && vocabIssues < 4) {
          vocabIssues += 0.8;
          addFinding({
            category: filler.phrase === 'in order to' || filler.phrase === 'due to the fact that'
              ? 'repetition_wordiness'
              : 'vocabulary_choice',
            severity: 'minor',
            paragraphIndex: paraNum,
            excerpt: s,
            whatIsWrong: `Uses imprecise or wordy phrasing (${filler.phrase}).`,
            whyItMatters: 'Weak qualifiers and filler phrases take up precious word-limit space without adding meaning.',
            howToImprove: filler.suggestion,
            exampleRevision: s
              .replace(/\bin order to\b/gi, 'to')
              .replace(/\bdue to the fact that\b/gi, 'because'),
            writingRule: filler.rule,
            learningPathway: 'english_literature',
          });
          break;
        }
      }

      // 8. Unsupported claims / tell-not-show
      for (const pat of UNSUPPORTED_CLAIM_PATTERNS) {
        if (pat.regex.test(s)) {
          evidenceIssues += 1;
          addFinding({
            category: 'unsupported_claim',
            severity: 'important',
            paragraphIndex: paraNum,
            excerpt: s,
            whatIsWrong: `Makes a ${pat.label} without concrete proof in the same sentence.`,
            whyItMatters: 'Admissions committees trust specific evidence (numbers, scenes, artifacts, or causal steps) far more than self-declared adjectives.',
            howToImprove: 'Replace the broad assertion with one concrete detail: what specifically happened, how many hours/people/iterations were involved, or what visibly changed?',
            exampleRevision: 'Instead of announcing the impact broadly, describe the single clearest observable moment or measurable outcome.',
            writingRule: 'Show evidence before claiming significance—let the reader conclude your passion or impact from concrete facts.',
            learningPathway: 'essay_writing',
          });
          break;
        }
      }
    }

    // 9. Repeated content word inside same paragraph
    const stemCounts = new Map<string, number>();
    const tokens = para.toLowerCase().match(/\b[a-z]{5,}\b/g) ?? [];
    for (const t of tokens) {
      if (STOP_WORDS.has(t)) continue;
      stemCounts.set(t, (stemCounts.get(t) ?? 0) + 1);
    }
    const repeatedEntry = Array.from(stemCounts.entries()).find(([, c]) => c >= 4);
    if (repeatedEntry && repetitionIssues < 3) {
      repetitionIssues += 0.8;
      const [repWord, count] = repeatedEntry;
      const matchSentence = sentences.find((s) => s.toLowerCase().includes(repWord)) || sentences[0];
      addFinding({
        category: 'repetition_wordiness',
        severity: 'minor',
        paragraphIndex: paraNum,
        excerpt: matchSentence,
        whatIsWrong: `The word "${repWord}" appears ${count} times within Paragraph ${paraNum}.`,
        whyItMatters: 'Heavy repetition of a single word inside one paragraph makes the prose sound narrower than your thinking.',
        howToImprove: `Keep "${repWord}" where it carries technical precision, and vary or tighten the other occurrences.`,
        exampleRevision: `Recast one or two sentences in Paragraph ${paraNum} to show the idea in action instead of repeating "${repWord}".`,
        writingRule: 'Check each paragraph for unintentional word echoes; repeat words only for deliberate rhetorical emphasis.',
        learningPathway: 'english_literature',
      });
    }
  });

  // 10. Reflection & personal voice check across whole essay
  const lowerAll = content.toLowerCase();
  const reflectionHits = REFLECTION_MARKERS.filter((m) => lowerAll.includes(m)).length;
  if (reflectionHits < 2 && words >= 80) {
    voiceIssues += 1.5;
    const lastPara = paragraphs[paragraphs.length - 1] || content;
    const lastSentence = splitSentences(lastPara).slice(-1)[0] || lastPara.slice(0, 150);
    addFinding({
      category: 'voice_reflection',
      severity: 'important',
      paragraphIndex: paragraphs.length,
      excerpt: lastSentence,
      whatIsWrong: 'Draft focuses heavily on events/facts with limited explicit personal reflection or intellectual shift.',
      whyItMatters: 'Strong personal statements and scholarship essays show not just what you did, but how your thinking evolved because of it.',
      howToImprove: 'Add 2–3 sentences explaining what assumption changed, what tension you still wrestle with, or how this shapes your future inquiry.',
      exampleRevision: 'Ask yourself: "What did I believe before this experience that I now see differently?" Write that exact shift.',
      writingRule: 'Event + Reflection = Insight. Never end a story without naming how it changed your perspective or actions.',
      learningPathway: 'essay_writing',
    });
  }

  // 11. Prompt alignment check (when essay.topic or promptUsed is filled)
  const promptText = (essay.promptUsed?.promptText || essay.topic || '').trim();
  let promptScore = 7.2;
  if (promptText.length >= 12) {
    const promptKeywords = Array.from(
      new Set(
        (promptText.toLowerCase().match(/\b[a-z]{4,}\b/g) ?? []).filter((w) => !STOP_WORDS.has(w))
      )
    );
    const matchedKeywords = promptKeywords.filter((kw) => lowerAll.includes(kw));
    const overlapRatio = promptKeywords.length > 0 ? matchedKeywords.length / promptKeywords.length : 1;
    if (overlapRatio < 0.25 && promptKeywords.length >= 3) {
      promptScore = 4.8;
      const firstSentence = splitSentences(paragraphs[0] || content)[0] || content.slice(0, 140);
      addFinding({
        category: 'prompt_alignment',
        severity: 'important',
        paragraphIndex: 1,
        excerpt: firstSentence,
        whatIsWrong: 'Draft shows low direct conceptual overlap with the stated prompt keywords.',
        whyItMatters: 'Even well-written essays lose impact if they appear recycled rather than answering the actual prompt.',
        howToImprove: `Explicitly address the core focus of your prompt ("${promptText.slice(0, 90)}${promptText.length > 90 ? '...' : ''}") in your opening and conclusion.`,
        exampleRevision: 'Tie your opening claim and concluding takeaway directly back to the exact question being asked.',
        writingRule: 'Mirror the prompt’s core question conceptually in your thesis and resolve it directly in your conclusion.',
        learningPathway: 'essay_writing',
      });
    } else if (overlapRatio >= 0.5) {
      promptScore = 8.1;
    } else {
      promptScore = 6.6;
    }
  } else {
    promptScore = 6.5;
  }

  // 12. Word limit check if set
  if (essay.wordLimit && essay.wordLimit > 0 && words > essay.wordLimit) {
    const overBy = words - essay.wordLimit;
    const lastPara = paragraphs[paragraphs.length - 1] || content;
    addFinding({
      category: 'repetition_wordiness',
      severity: 'important',
      paragraphIndex: paragraphs.length,
      excerpt: splitSentences(lastPara)[0] || lastPara.slice(0, 140),
      whatIsWrong: `Draft is ${words} words, which exceeds your target limit of ${essay.wordLimit} words by ${overBy} word(s).`,
      whyItMatters: 'Application portals strictly truncate or reject essays that exceed published word limits.',
      howToImprove: `Trim ${overBy} words by tightening filler phrases, merging redundant setup sentences, and keeping your sharpest examples.`,
      exampleRevision: 'Cut warm-up clauses in your opening and redundant restatements in your conclusion first.',
      writingRule: 'Respect the published word limit strictly—tightening usually strengthens clarity and voice simultaneously.',
      learningPathway: 'essay_writing',
    });
  }

  // Compute transparent 0-10 rubric dimensions grounded in actual findings
  const hasConcreteNumbersOrNames = /\b\d+\b/.test(content) || /\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/.test(content);
  const lengthFactor = words < 120 ? -1.4 : words < 220 ? -0.5 : 0;

  const dimensions: EssayDimensionScore[] = [
    {
      key: 'prompt_response',
      label: 'Prompt Response & Focus',
      score: clampScore(promptScore + (lengthFactor * 0.5)),
      band: scoreToBand(clampScore(promptScore + (lengthFactor * 0.5))),
      rationale: promptText
        ? 'Measured by direct conceptual coverage of your stated prompt and focus stability.'
        : 'Add a specific essay prompt in the header so alignment can be verified strictly.',
    },
    {
      key: 'grammar_punctuation',
      label: 'Grammar & Punctuation',
      score: clampScore(8.8 - grammarIssues * 1.3),
      band: scoreToBand(clampScore(8.8 - grammarIssues * 1.3)),
      rationale:
        grammarIssues === 0
          ? 'No surface mechanical or punctuation errors flagged by local rule checks.'
          : `${Math.ceil(grammarIssues)} surface grammar or punctuation flag(s) detected in the draft.`,
    },
    {
      key: 'sentence_clarity',
      label: 'Sentence Structure & Clarity',
      score: clampScore(8.4 - clarityIssues * 1.2 + lengthFactor * 0.3),
      band: scoreToBand(clampScore(8.4 - clarityIssues * 1.2 + lengthFactor * 0.3)),
      rationale:
        clarityIssues === 0
          ? 'Sentence lengths stay readable without oversized tangled clauses.'
          : `${Math.ceil(clarityIssues)} long sentence(s) would read more clearly if split or tightened.`,
    },
    {
      key: 'vocabulary_choice',
      label: 'Vocabulary & Word Choice',
      score: clampScore(8.0 - vocabIssues * 1.1),
      band: scoreToBand(clampScore(8.0 - vocabIssues * 1.1)),
      rationale:
        vocabIssues === 0
          ? 'Word choice avoids common vague fillers and weak intensifiers.'
          : 'Several vague qualifiers or filler phrases can be replaced with sharper nouns and verbs.',
    },
    {
      key: 'concision_repetition',
      label: 'Concision & Non-Repetition',
      score: clampScore(8.2 - repetitionIssues * 1.2),
      band: scoreToBand(clampScore(8.2 - repetitionIssues * 1.2)),
      rationale:
        repetitionIssues === 0
          ? 'Minimal word-echo or repetitive opener patterns found.'
          : 'Repeated openers or word echoes flagged for tighter pacing.',
    },
    {
      key: 'organization_transitions',
      label: 'Organization & Transitions',
      score: clampScore(
        (paragraphs.length >= 3 ? 8.1 : 6.2) - orgIssues * 1.1
      ),
      band: scoreToBand(clampScore((paragraphs.length >= 3 ? 8.1 : 6.2) - orgIssues * 1.1)),
      rationale:
        paragraphs.length < 3
          ? `Draft currently has ${paragraphs.length} paragraph(s); distinct intro, body, and conclusion sections improve structure.`
          : `${paragraphs.length} structured sections reviewed for opening strength, paragraph focus, and transitions.`,
    },
    {
      key: 'evidence_specificity',
      label: 'Explanations & Concrete Examples',
      score: clampScore(
        (hasConcreteNumbersOrNames ? 7.8 : 6.4) - evidenceIssues * 1.3 + lengthFactor * 0.4
      ),
      band: scoreToBand(
        clampScore((hasConcreteNumbersOrNames ? 7.8 : 6.4) - evidenceIssues * 1.3 + lengthFactor * 0.4)
      ),
      rationale:
        evidenceIssues === 0 && hasConcreteNumbersOrNames
          ? 'Contains concrete details and avoids unsupported sweeping claims.'
          : 'Add measurable details, concrete scenes, or causal explanations where broad claims appear.',
    },
    {
      key: 'voice_reflection',
      label: 'Authenticity, Voice & Reflection',
      score: clampScore(
        (reflectionHits >= 3 ? 8.2 : reflectionHits >= 2 ? 7.2 : 5.6) - voiceIssues * 1.1
      ),
      band: scoreToBand(
        clampScore((reflectionHits >= 3 ? 8.2 : reflectionHits >= 2 ? 7.2 : 5.6) - voiceIssues * 1.1)
      ),
      rationale:
        reflectionHits >= 2
          ? 'Reflective cues appear in the draft; ensure your final takeaway feels distinctly yours.'
          : 'Deepen personal reflection by explaining how your perspective or reasoning shifted.',
    },
  ];

  const strengths: string[] = [];
  if (grammarIssues === 0) strengths.push('Clean surface mechanics with zero obvious capitalization or doubled-word errors.');
  if (paragraphs.length >= 3) strengths.push(`Organized across ${paragraphs.length} clear paragraphs for readable pacing.`);
  if (reflectionHits >= 2) strengths.push('Includes genuine reflective moments rather than pure chronological summary.');
  if (hasConcreteNumbersOrNames) strengths.push('Uses specific details/anchors instead of staying purely abstract.');
  if (strengths.length === 0) {
    strengths.push('Working draft established — ready for concrete detail and structural sharpening.');
  }

  const importantCount = findings.filter((f) => f.severity === 'important').length;
  const minorCount = findings.filter((f) => f.severity === 'minor').length;

  const assessment: EssayAssessmentRecord = {
    id: createId('eassess'),
    createdAt: now,
    versionLabel,
    scoringMethodId: 'essay_rubric_v1_local',
    scoringMethodLabel: 'Local Structural & Style Diagnostics v1 (0–10)',
    wordCount: words,
    paragraphCount: paragraphs.length,
    contentSnapshot: content,
    overallSummary:
      findings.length === 0
        ? `Local structural diagnostics inspected ${words} words across ${paragraphs.length} section(s) and found no surface mechanical or cliché flags. Run AI Deep Review for nuanced semantic, rhetorical, and voice evaluation.`
        : `Local structural diagnostics inspected ${words} words across ${paragraphs.length} section(s), surfacing ${importantCount} important and ${minorCount} minor flag(s). Address important structure, support, and clarity flags first while keeping your authentic voice.`,
    strengths,
    dimensions,
    findings,
    revisionPriorities:
      findings.length > 0
        ? findings.slice(0, 5).map((f) => `${ESSAY_WEAKNESS_META[f.category].shortLabel} (P${f.paragraphIndex}): ${f.howToImprove}`)
        : ['Run AI Deep Review to examine nuanced argument depth, examples, and admissions voice.'],
  };

  const sections: FinalReadSectionReview[] = paragraphs.map((para, idx) => {
    const secNum = idx + 1;
    const secFlags: FinalReadFlag[] = findings
      .filter((f) => f.paragraphIndex === secNum)
      .map((f) => ({
        id: createId('frflag'),
        severity: f.severity,
        category: f.category,
        excerpt: f.excerpt,
        whatIsWrong: f.whatIsWrong,
        whyItMatters: f.whyItMatters,
        howToImprove: f.howToImprove,
        exampleRevision: f.exampleRevision,
        writingRule: f.writingRule,
        learningPathway: f.learningPathway,
        resolved: false,
      }));

    return {
      sectionIndex: secNum,
      roleLabel: getParagraphRoleLabel(idx, paragraphs.length),
      excerptPreview: para.length > 160 ? `${para.slice(0, 157)}...` : para,
      summary:
        secFlags.length === 0
          ? 'No surface rule flags in this section. Read aloud once to confirm rhythm and smooth transitions.'
          : `${secFlags.filter((f) => f.severity === 'important').length} important and ${secFlags.filter((f) => f.severity === 'minor').length} minor flag(s) to review and resolve.`,
      flags: secFlags,
    };
  });

  const finalReadSession: FinalReadSession = {
    id: createId('fread'),
    startedAt: now,
    updatedAt: now,
    recheckCount: priorRecheckCount,
    scoringMethodId: 'essay_rubric_v1_local',
    scoringMethodLabel: 'Local Structural & Style Diagnostics v1 (0–10)',
    baselineSnapshot: existingBaselineSnapshot ?? content,
    sections,
  };

  return { assessment, finalReadSession };
}

/**
 * Builds a complete POST body for `/api/astra/black-notebook` from an actual writing weakness.
 */
export function buildBlackNotebookPayloadFromEssayIssue(
  issue: Pick<
    EssayWeaknessFinding,
    'category' | 'excerpt' | 'whatIsWrong' | 'whyItMatters' | 'howToImprove' | 'exampleRevision' | 'writingRule'
  >,
  essay: EssayEntry
) {
  const meta = ESSAY_WEAKNESS_META[issue.category];
  return {
    conceptTag: `${meta.label} (${essay.category})`.slice(0, 100),
    subject: meta.pathway === 'english_literature' ? 'English Language & Literature' : 'Essay Writing',
    exactMistake: `"${issue.excerpt.slice(0, 180)}" — ${issue.whatIsWrong}`,
    whyItHappened: issue.whyItMatters,
    simpleCorrection: issue.howToImprove,
    correctRule: issue.writingRule,
    newExample: `Example revision: "${issue.exampleRevision.slice(0, 220)}"`,
    practiceQuestion: {
      prompt: `In "${essay.title}", which revision principle best resolves this ${meta.shortLabel.toLowerCase()} issue: "${issue.whatIsWrong.slice(0, 120)}"?`,
      options: [
        issue.writingRule.slice(0, 160),
        'Leave the passage unchanged and add more adjectives for emphasis.',
        'Replace the entire essay with a generic template to remove personal tone.',
        'Remove all specific details so the claim sounds broader.',
      ],
      correctIndex: 0,
      explanation: `${issue.writingRule} (${issue.howToImprove})`,
      variationLabel: `Essay Studio · ${meta.shortLabel}`,
    },
    sourceContext: `Essay Studio (${essay.title} · ${essay.category})`,
  };
}

/**
 * Builds a rich Personal Journal archive entry preserving original vs revised drafts & feedback.
 */
export function buildJournalEntryFromEssayAssessment(
  essay: EssayEntry,
  assessment: EssayAssessmentRecord,
  previousSnapshot?: string
): JournalEntry {
  const now = new Date().toISOString();
  const avgScore =
    assessment.dimensions.length > 0
      ? (
          assessment.dimensions.reduce((sum, d) => sum + d.score, 0) /
          assessment.dimensions.length
        ).toFixed(1)
      : '—';

  const importantFlags = assessment.findings.filter((f) => f.severity === 'important');
  const minorFlags = assessment.findings.filter((f) => f.severity === 'minor');

  return {
    id: `autoj_eassess_${assessment.id}`,
    section: 'student_personal',
    journalCategory: 'essay_studio',
    dedupeKey: `essay_assessment_${assessment.id}`,
    autoRecordedSource: 'essay',
    title: `Essay Review: ${essay.title} (${assessment.versionLabel})`,
    date: now.slice(0, 10),
    activityTime: now.slice(11, 16),
    status: 'completed',
    relatedSubject: essay.category,
    subject: essay.category,
    topic: essay.topic || essay.category,
    relatedUniversityId: essay.targetUniversityId,
    relatedUniversityName: essay.targetUniversityName,
    whatCompleted: `Completed ${assessment.scoringMethodLabel} on "${essay.title}" (${assessment.wordCount} words across ${assessment.paragraphCount} paragraphs).`,
    assessmentSummary: `${assessment.overallSummary} Average rubric rating: ${avgScore}/10 (${importantFlags.length} important, ${minorFlags.length} minor flags).`,
    mistakesAndWeakPoints:
      assessment.findings.length > 0
        ? assessment.findings
            .slice(0, 5)
            .map((f) => `[${ESSAY_WEAKNESS_META[f.category].shortLabel}] ${f.whatIsWrong} — Rule: ${f.writingRule}`)
            .join(' | ')
        : 'No major weaknesses flagged in this pass.',
    keyLearning:
      assessment.findings[0]?.writingRule ||
      essay.keyLearning ||
      assessment.strengths[0] ||
      'Completed structured writing review.',
    originalContentSnapshot: previousSnapshot || '(First analyzed snapshot of this essay)',
    revisedContentSnapshot: assessment.contentSnapshot,
    nextActions: assessment.revisionPriorities,
    resourcesAndLinks: essay.resourcesUsed,
    tags: ['Essay Studio', essay.category, assessment.versionLabel, 'Deep Analysis'],
    isTrashed: false,
    trashedAt: null,
    createdAt: now,
    updatedAt: now,
    history: [
      {
        id: createId('hist'),
        timestamp: now,
        action: 'created',
        summary: `Archived Essay Studio assessment (${assessment.versionLabel}) preserving writing history.`,
        newStatus: 'completed',
      },
    ],
  };
}

export function buildJournalEntryFromFinalRead(
  essay: EssayEntry,
  session: FinalReadSession,
  currentContent: string
): JournalEntry {
  const now = new Date().toISOString();
  const allFlags = session.sections.flatMap((s) => s.flags);
  const resolvedCount = allFlags.filter((f) => f.resolved).length;
  const unresolvedImportant = allFlags.filter((f) => !f.resolved && f.severity === 'important');

  return {
    id: `autoj_fread_${session.id}_${session.recheckCount}`,
    section: 'student_personal',
    journalCategory: 'essay_studio',
    dedupeKey: `essay_final_read_${session.id}_${session.recheckCount}`,
    autoRecordedSource: 'essay',
    title: `Final Read Check: ${essay.title} (Pass #${session.recheckCount + 1})`,
    date: now.slice(0, 10),
    activityTime: now.slice(11, 16),
    status: unresolvedImportant.length === 0 ? 'completed' : 'started',
    relatedSubject: essay.category,
    subject: essay.category,
    topic: essay.topic || essay.category,
    relatedUniversityId: essay.targetUniversityId,
    relatedUniversityName: essay.targetUniversityName,
    whatCompleted: `Completed section-by-section Final Read across ${session.sections.length} section(s). Resolved ${resolvedCount}/${allFlags.length} flags.`,
    assessmentSummary: `Method: ${session.scoringMethodLabel} · Rechecks completed: ${session.recheckCount} · Important flags remaining: ${unresolvedImportant.length}.`,
    mistakesAndWeakPoints:
      unresolvedImportant.length > 0
        ? unresolvedImportant.map((f) => `${ESSAY_WEAKNESS_META[f.category].shortLabel}: ${f.whatIsWrong}`).join(' | ')
        : 'All important Final Read flags resolved.',
    keyLearning:
      allFlags
        .filter((f) => f.resolved)
        .slice(0, 3)
        .map((f) => f.writingRule)
        .join(' · ') || 'Preserved original and revised drafts through Final Read.',
    originalContentSnapshot: session.baselineSnapshot,
    revisedContentSnapshot: currentContent,
    nextActions:
      unresolvedImportant.length > 0
        ? unresolvedImportant.slice(0, 4).map((f) => f.howToImprove)
        : ['Confirm portal word limit and formatting before submission.'],
    tags: ['Essay Studio', essay.category, 'Final Read'],
    isTrashed: false,
    trashedAt: null,
    createdAt: now,
    updatedAt: now,
    history: [
      {
        id: createId('hist'),
        timestamp: now,
        action: 'created',
        summary: 'Archived Final Read review preserving original baseline and revised draft.',
        newStatus: unresolvedImportant.length === 0 ? 'completed' : 'started',
      },
    ],
  };
}
