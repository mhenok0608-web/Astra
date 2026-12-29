import { VERIFIED_CHINESE_STROKES, type VerifiedChineseCharData } from '../data/verifiedChineseStrokes';
import type {
  ChineseCharBreakdown,
  GermanScriptStyle,
  HandwritingBBoxFeedback,
  HandwritingEvaluationResult,
  HandwritingLanguage,
  HandwritingMode,
  RecordedStroke,
  StrokeDirectionFeedback,
  StrokeOrderStatus,
  StrokePoint,
} from '../types/handwriting';

export const DEEP_AI_COOLDOWN_MS = 3000;

export interface StrokeVectorInfo {
  dx: number;
  dy: number;
  length: number;
  angleDeg: number; // atan2(dy, dx) in degrees (-180..180; 0=Right, 90=Down, -90=Up, 180=Left)
  label: string;
}

/**
 * Returns a human-readable direction description directly from a (dx, dy) vector.
 * Uses screen coordinates where +x is Right and +y is Down.
 */
export function describeStrokeVector(dx: number, dy: number, minLen = 0.015): StrokeVectorInfo {
  const length = Math.hypot(dx, dy);
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (length < minLen) {
    return { dx, dy, length, angleDeg, label: 'Dot / tap' };
  }
  const absAngle = Math.abs(angleDeg);
  let label = 'Diagonal';
  if (absAngle <= 25) label = 'Left → Right';
  else if (absAngle >= 155) label = 'Right → Left';
  else if (angleDeg >= 65 && angleDeg <= 115) label = 'Top → Bottom';
  else if (angleDeg <= -65 && angleDeg >= -115) label = 'Bottom → Top';
  else if (angleDeg > 25 && angleDeg < 65) label = 'Upper Left → Lower Right';
  else if (angleDeg > 115 && angleDeg < 155) label = 'Upper Right → Lower Left';
  else if (angleDeg < -25 && angleDeg > -65) label = 'Lower Left → Upper Right';
  else label = 'Lower Right → Upper Left';

  return { dx, dy, length, angleDeg, label };
}

/**
 * Also derives a clean Chinese stroke name & arrow hint from actual verified median coordinates
 * so characters with slight vertical/sweep slants never display misleading generic labels.
 */
export function refineStrokeLabel(
  name: string,
  direction: string,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  totalSegments = 1
): { name: string; direction: string } {
  const dx = endX - startX;
  const dy = endY - startY;
  const info = describeStrokeVector(dx, dy, 8);
  if (name.includes('横折') || name.includes('弯钩') || name.includes('折/钩')) {
    // Check if the path is actually a clean vertical or left-falling sweep rather than a true multi-turn
    if (totalSegments <= 3 && info.label === 'Top → Bottom') {
      return { name: '竖 (Shù)', direction: 'Top → Bottom' };
    }
    if (totalSegments <= 3 && info.label === 'Upper Right → Lower Left') {
      return { name: '撇 (Piě)', direction: 'Upper Right → Lower Left' };
    }
    return { name, direction };
  }
  if (name.startsWith('捺') && info.label === 'Top → Bottom') {
    return { name: '竖 (Shù)', direction: 'Top → Bottom' };
  }
  return { name, direction: direction || info.label };
}

/**
 * Shortest angular distance between two angles in degrees (0..180).
 */
export function angularDiffDeg(aDeg: number, bDeg: number): number {
  let diff = Math.abs(aDeg - bDeg) % 360;
  if (diff > 180) diff = 360 - diff;
  return Math.round(diff);
}

interface BBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

function computePointsBBox(points: StrokePoint[]): BBox {
  let minX = 1;
  let minY = 1;
  let maxX = 0;
  let maxY = 0;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const width = Math.max(0, maxX - minX);
  const height = Math.max(0, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
  };
}

function computePathLength(points: StrokePoint[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}

function evaluateBBoxProportions(
  strokes: RecordedStroke[],
  isChinese: boolean,
  cellCount = 1
): HandwritingBBoxFeedback {
  const allPts = strokes.flatMap((s) => s.points);
  if (allPts.length === 0) {
    return {
      fillPct: 0,
      widthPct: 0,
      heightPct: 0,
      centered: false,
      centerOffsetX: 0,
      centerOffsetY: 0,
      clippedEdge: false,
      note: 'No ink detected on the canvas.',
    };
  }
  const bb = computePointsBBox(allPts);
  const widthPct = Math.round(bb.width * 100);
  const heightPct = Math.round(bb.height * 100);
  // For single Chinese square or German line, evaluate fill based on dominant span + area
  const dominantPct = isChinese && cellCount === 1
    ? Math.round(Math.max(bb.width, bb.height) * 100)
    : Math.round(Math.max(bb.width * 0.85, bb.height) * 100);
  const centerOffsetX = Math.round((bb.cx - 0.5) * 100);
  const centerOffsetY = Math.round((bb.cy - 0.5) * 100);
  const clippedEdge = bb.minX < 0.02 || bb.maxX > 0.98 || bb.minY < 0.02 || bb.maxY > 0.98;
  const centered = Math.abs(centerOffsetX) <= 18 && Math.abs(centerOffsetY) <= 18;

  const notes: string[] = [];
  if (clippedEdge) {
    notes.push('Touches the canvas edge — leave a clean margin inside the grid.');
  }
  if (dominantPct < 24) {
    notes.push(`Drawing is quite small (${dominantPct}% span) — write larger to fill the guide comfortably.`);
  } else if (dominantPct > 92) {
    notes.push(`Drawing crowds the frame (${dominantPct}% span) — scale down slightly for balance.`);
  } else {
    notes.push(`Good scale (${widthPct}% wide × ${heightPct}% tall).`);
  }
  if (!centered && isChinese && cellCount === 1) {
    const shiftX = centerOffsetX > 18 ? 'right' : centerOffsetX < -18 ? 'left' : '';
    const shiftY = centerOffsetY > 18 ? 'low' : centerOffsetY < -18 ? 'high' : '';
    const pos = [shiftY, shiftX].filter(Boolean).join(' & ');
    if (pos) notes.push(`Slightly ${pos} relative to the 田字格 center.`);
  } else if (centered && isChinese && cellCount === 1) {
    notes.push('Well centered in the 田字格 square.');
  }

  return {
    fillPct: dominantPct,
    widthPct,
    heightPct,
    centered,
    centerOffsetX,
    centerOffsetY,
    clippedEdge,
    note: notes.join(' '),
  };
}

function getExpectedStrokesForChar(
  char: string,
  dynamicCharData?: VerifiedChineseCharData | ChineseCharBreakdown | null
): Array<{
  number: number;
  name: string;
  direction: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  shortDir?: string;
}> | null {
  if (dynamicCharData && dynamicCharData.char === char && dynamicCharData.strokes.length > 0) {
    return dynamicCharData.strokes.map((st) => ({
      number: st.number,
      name: st.name,
      direction: st.direction,
      startX: st.startX,
      startY: st.startY,
      endX: 'endX' in st && typeof st.endX === 'number' ? st.endX : st.startX,
      endY: 'endY' in st && typeof st.endY === 'number' ? st.endY : st.startY,
      shortDir: st.shortDir,
    }));
  }
  const verified = VERIFIED_CHINESE_STROKES[char];
  if (verified) {
    return verified.strokes.map((st) => ({
      number: st.number,
      name: st.name,
      direction: st.direction,
      startX: st.startX,
      startY: st.startY,
      endX: st.endX,
      endY: st.endY,
      shortDir: st.shortDir,
    }));
  }
  return null;
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export interface LocalGradeInput {
  language: HandwritingLanguage;
  mode: HandwritingMode;
  target: string;
  strokes: RecordedStroke[];
  requiredStrokeCount?: number;
  germanScriptStyle?: GermanScriptStyle;
  typedText?: string;
  inputKind?: 'canvas' | 'typed_german';
  cellCount?: number;
  /** Optional dynamically fetched verified data for characters outside the 34 preloaded library */
  dynamicChars?: Array<VerifiedChineseCharData | ChineseCharBreakdown>;
}

/**
 * Instant, deterministic local geometric handwriting grader — ZERO Gemini API quota used!
 * Explicitly labels output as a geometric estimate (not AI calligraphic recognition / OCR).
 */
export function gradeHandwritingLocally(input: LocalGradeInput): HandwritingEvaluationResult {
  const { language, mode, target, strokes, inputKind = 'canvas', typedText } = input;
  const id = `hw_local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const evaluatedAt = new Date().toISOString();

  // ── 1. Typed German Sentence Deterministic Checker (Zero API) ────────────
  if (language === 'german' && inputKind === 'typed_german') {
    const cleanTarget = target.trim();
    const cleanTyped = (typedText ?? '').trim();
    const dist = levenshteinDistance(cleanTarget, cleanTyped);
    const maxLen = Math.max(cleanTarget.length, cleanTyped.length, 1);
    const spellingAccuracy = Math.max(0, Math.round((1 - dist / maxLen) * 100));

    // Check umlauts
    const umlautChars = ['ä', 'ö', 'ü', 'Ä', 'Ö', 'Ü'];
    let targetUmlauts = 0;
    let matchedUmlauts = 0;
    const issues: string[] = [];
    const corrections: string[] = [];
    const weakPatterns: string[] = [];

    const targetWords = cleanTarget.replace(/[.,!?;:]/g, '').split(/\s+/).filter(Boolean);
    const typedWords = cleanTyped.replace(/[.,!?;:]/g, '').split(/\s+/).filter(Boolean);

    for (let i = 0; i < targetWords.length; i++) {
      const tw = targetWords[i];
      const uw = typedWords[i] ?? '';
      const hasUmlaut = umlautChars.some((c) => tw.includes(c));
      if (hasUmlaut) {
        targetUmlauts++;
        if (uw === tw || umlautChars.every((c) => !tw.includes(c) || uw.includes(c))) {
          matchedUmlauts++;
        } else {
          issues.push(`Umlaut mismatch in "${tw}" (you wrote "${uw || 'missing'}").`);
          corrections.push(`Use exact umlaut spelling: ${tw}.`);
          if (!weakPatterns.includes('umlaut')) weakPatterns.push('umlaut');
        }
      }
    }

    // Check Eszett (ß)
    let targetEszett = 0;
    let matchedEszett = 0;
    for (let i = 0; i < targetWords.length; i++) {
      const tw = targetWords[i];
      const uw = typedWords[i] ?? '';
      if (tw.includes('ß')) {
        targetEszett++;
        if (uw.includes('ß')) {
          matchedEszett++;
        } else {
          issues.push(`Missing Eszett (ß) in "${tw}" (you wrote "${uw || 'missing'}").`);
          corrections.push(`Keep "ß" after long vowels/diphthongs: ${tw}.`);
          if (!weakPatterns.includes('eszett')) weakPatterns.push('eszett');
        }
      }
    }

    // Check noun / sentence capitalization
    let capChecks = 0;
    let capMatches = 0;
    for (let i = 0; i < targetWords.length; i++) {
      const tw = targetWords[i];
      const uw = typedWords[i] ?? '';
      if (/^[A-ZÄÖÜ]/.test(tw)) {
        capChecks++;
        if (uw.length > 0 && uw[0] === tw[0]) {
          capMatches++;
        } else if (uw.length > 0 && uw[0].toLowerCase() === tw[0].toLowerCase()) {
          issues.push(`Capitalization missing on "${tw}" (you wrote "${uw}").`);
          corrections.push(`Capitalize German nouns & sentence starts: ${tw}.`);
          if (!weakPatterns.includes('capitalization')) weakPatterns.push('capitalization');
        }
      }
    }

    // Check ending punctuation
    const targetEnd = cleanTarget.slice(-1);
    if (['.', '!', '?'].includes(targetEnd) && cleanTyped.slice(-1) !== targetEnd) {
      issues.push(`Sentence punctuation mismatch: expected ending "${targetEnd}".`);
      corrections.push(`Close the sentence with "${targetEnd}".`);
    }

    const umlautAccuracy = targetUmlauts > 0 ? Math.round((matchedUmlauts / targetUmlauts) * 100) : null;
    const eszettAccuracy = targetEszett > 0 ? Math.round((matchedEszett / targetEszett) * 100) : null;
    const capitalizationAccuracy = capChecks > 0 ? Math.round((capMatches / capChecks) * 100) : null;
    const exactMatch = cleanTyped === cleanTarget;

    if (!exactMatch && issues.length === 0) {
      issues.push(`Minor spelling difference detected (${dist} character ${dist === 1 ? 'edit' : 'edits'}).`);
      corrections.push(`Compare carefully with target: "${cleanTarget}".`);
    }

    return {
      id,
      language: 'german',
      mode,
      target: cleanTarget,
      inputKind: 'typed_german',
      evaluationSource: 'local_deterministic',
      typedText: cleanTyped,
      recognizedText: cleanTyped || '(empty)',
      matchesTarget: exactMatch,
      confidence: 'high',
      unreadableFlag: false,
      legibilityScore: null,
      overallScore: exactMatch ? 100 : spellingAccuracy,
      correctPoints: exactMatch
        ? ['Exact match: spelling, umlauts, Eszett (ß), capitalization, and punctuation are all correct.']
        : [
            ...(umlautAccuracy === 100 ? ['All umlauts (ä, ö, ü) typed correctly.'] : []),
            ...(eszettAccuracy === 100 ? ['Eszett (ß) used correctly.'] : []),
            ...(capitalizationAccuracy === 100 ? ['German capitalization is accurate.'] : []),
          ],
      issues,
      specificCorrections: corrections,
      nextExercise: exactMatch
        ? 'Try switching to Dictation mode to reproduce this sentence by ear.'
        : 'Fix the highlighted umlaut, ß, or capitalization issues and check again.',
      germanMetrics: {
        umlautAccuracy,
        eszettAccuracy,
        capitalizationAccuracy,
        spellingAccuracy,
        grammarScore: exactMatch ? 100 : Math.max(0, spellingAccuracy - (weakPatterns.length * 5)),
        weakPatterns,
      },
      mistakeSummary: !exactMatch
        ? {
            shouldLog: true,
            conceptTag: `German Spelling · ${weakPatterns[0] || 'Sentence Accuracy'}`,
            errorCategory:
              weakPatterns[0] === 'umlaut'
                ? 'umlaut'
                : weakPatterns[0] === 'eszett'
                ? 'eszett'
                : weakPatterns[0] === 'capitalization'
                ? 'capitalization'
                : 'spelling',
            exactMistake: issues[0] || `Typed "${cleanTyped}" instead of "${cleanTarget}".`,
            whyItHappened: 'German orthography requires exact umlauts, ß, and capitalized nouns.',
            simpleCorrection: corrections[0] || `Write: ${cleanTarget}`,
            correctRule: 'Always capitalize German nouns and preserve ä/ö/ü and ß.',
            newExample: cleanTarget,
            practiceQuestion: {
              prompt: `Which spelling matches the target German sentence accurately?`,
              options: [
                cleanTarget,
                cleanTyped || cleanTarget.toLowerCase(),
                cleanTarget.replace(/ß/g, 'ss').replace(/ä/g, 'a'),
                cleanTarget.toLowerCase(),
              ].slice(0, 4) as [string, string, string, string],
              correctIndex: 0,
              explanation: `The exact German orthography is: "${cleanTarget}".`,
            },
          }
        : undefined,
      evaluatedAt,
    };
  }

  // ── 2. Empty / Micro-tap Guard ───────────────────────────────────────────
  const drawnCount = strokes.length;
  const totalLen = strokes.reduce((acc, s) => acc + computePathLength(s.points), 0);
  if (drawnCount === 0 || totalLen < 0.03) {
    return {
      id,
      language,
      mode,
      target,
      inputKind: 'canvas',
      evaluationSource: 'local_geometric',
      recognizedText: 'Too faint / empty',
      matchesTarget: false,
      confidence: 'unreadable',
      unreadableFlag: true,
      legibilityScore: 0,
      overallScore: 0,
      correctPoints: [],
      issues: ['No substantial strokes were detected on the canvas.'],
      specificCorrections: ['Draw clearly across the paper guide before checking your writing.'],
      nextExercise: 'Trace the guide once slowly, then clear and write from memory.',
      bboxFeedback: evaluateBBoxProportions(strokes, language === 'chinese', input.cellCount ?? 1),
      ...(language === 'chinese'
        ? {
            chineseMetrics: {
              characterAccuracy: 0,
              drawnStrokeCount: drawnCount,
              requiredStrokeCount: input.requiredStrokeCount ?? null,
              strokeCountMatch: input.requiredStrokeCount ? false : null,
              missingStrokes: input.requiredStrokeCount ?? null,
              extraStrokes: 0,
              strokeOrderStatus: 'not_assessed',
              strokeOrderNote: 'Not enough stroke data to evaluate order.',
              proportionsNote: 'Canvas appears empty.',
            },
          }
        : {}),
      evaluatedAt,
    };
  }

  // ── 3. Chinese Geometric Stroke Grading (Zero API Quota!) ────────────────
  if (language === 'chinese') {
    const cleanChars = Array.from(target.replace(/[，。！？、\s]/g, ''));
    const dynMap = new Map<string, VerifiedChineseCharData | ChineseCharBreakdown>();
    for (const d of input.dynamicChars ?? []) dynMap.set(d.char, d);

    // Collect verified expected strokes across characters (for single-char exact check or multi-char aggregate)
    const isSingleChar = cleanChars.length === 1;
    const expectedSingle = isSingleChar
      ? getExpectedStrokesForChar(cleanChars[0], dynMap.get(cleanChars[0]) ?? null)
      : null;

    const requiredStrokeCount =
      input.requiredStrokeCount ??
      (expectedSingle
        ? expectedSingle.length
        : cleanChars.reduce((sum, ch) => sum + (getExpectedStrokesForChar(ch, dynMap.get(ch))?.length ?? 0), 0) ||
          null);

    const strokeCountMatch =
      requiredStrokeCount !== null ? drawnCount === requiredStrokeCount : null;
    const missingStrokes =
      requiredStrokeCount !== null ? Math.max(0, requiredStrokeCount - drawnCount) : null;
    const extraStrokes =
      requiredStrokeCount !== null ? Math.max(0, drawnCount - requiredStrokeCount) : null;

    const bbox = evaluateBBoxProportions(strokes, true, input.cellCount ?? cleanChars.length);

    // Per-stroke direction & angle comparison against verified PRC start→end vectors
    const directionFeedback: StrokeDirectionFeedback[] = [];
    const correctPoints: string[] = [];
    const issues: string[] = [];
    const specificCorrections: string[] = [];

    if (strokeCountMatch === true) {
      correctPoints.push(`Exact stroke count: ${drawnCount} / ${requiredStrokeCount}.`);
    } else if (strokeCountMatch === false) {
      if ((missingStrokes ?? 0) > 0) {
        issues.push(`Stroke count too low: drew ${drawnCount} of ${requiredStrokeCount} (${missingStrokes} missing).`);
        specificCorrections.push(`Add the missing ${missingStrokes} ${missingStrokes === 1 ? 'stroke' : 'strokes'} — watch Play Order to spot each step.`);
      } else {
        issues.push(`Too many strokes: drew ${drawnCount} instead of ${requiredStrokeCount} (${extraStrokes} extra).`);
        specificCorrections.push(`Combine turning strokes into one continuous stroke where shown in Play Order.`);
      }
    }

    let dirScoreAvg: number | null = null;
    let strokeOrderStatus: StrokeOrderStatus = 'not_assessed';
    let strokeOrderNote = 'Direction & order estimate requires single-character verified stroke data.';

    if (expectedSingle && expectedSingle.length > 0) {
      const compareCount = Math.min(strokes.length, expectedSingle.length);
      let scoreSum = 0;
      let wrongCount = 0;
      let warnCount = 0;

      for (let i = 0; i < compareCount; i++) {
        const exp = expectedSingle[i];
        const drawn = strokes[i];
        const p0 = drawn.points[0];
        const p1 = drawn.points[drawn.points.length - 1];
        const dVec = describeStrokeVector(p1.x - p0.x, p1.y - p0.y, 0.018);
        const eVec = describeStrokeVector(exp.endX - exp.startX, exp.endY - exp.startY, 6);

        // Special handling for short dots (点) and multi-turn strokes (折/钩 / 乙) where overall chord angle can mislead
        const isDotStroke = exp.shortDir === 'dian' || exp.name.startsWith('点');
        const isTurnStroke = exp.shortDir === 'turn' || exp.name.includes('折') || exp.name.includes('钩');
        const pathLen = computePathLength(drawn.points);
        const diffDeg = angularDiffDeg(dVec.angleDeg, eVec.angleDeg);

        let status: 'good' | 'warn' | 'wrong' = 'good';
        let note = 'Direction matches the expected stroke vector.';
        let strokePts = 100;

        if (isDotStroke) {
          if (pathLen <= 0.38 && diffDeg <= 85) {
            status = 'good';
            note = 'Compact dot placement and angle look good.';
            strokePts = 92;
          } else if (pathLen > 0.45) {
            status = 'warn';
            note = 'Dot stroke looks long — keep 点 compact and teardrop-shaped.';
            strokePts = 68;
            warnCount++;
          } else {
            status = 'warn';
            note = `Expected ${eVec.label} (${diffDeg}° off).`;
            strokePts = 72;
            warnCount++;
          }
        } else if (isTurnStroke) {
          // For multi-segment turns/hooks, check that the stroke actually bends (pathLen significantly > chord length)
          const chordLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          const bendRatio = pathLen / Math.max(0.01, chordLen);
          if (diffDeg <= 65 || bendRatio >= 1.22) {
            status = 'good';
            note = 'Turning/hook path captured with continuous motion.';
            strokePts = diffDeg <= 50 ? 95 : 80;
          } else if (diffDeg <= 105) {
            status = 'warn';
            note = `Check the turn angle (${diffDeg}° off expected overall path).`;
            strokePts = 60;
            warnCount++;
          } else {
            status = 'wrong';
            note = `Stroke ${exp.number} (${exp.name}) appears reversed (${dVec.label} vs ${eVec.label}, off by ${diffDeg}°).`;
            strokePts = 28;
            wrongCount++;
          }
        } else if (diffDeg <= 38) {
          status = 'good';
          note = `Aligned (${dVec.label}, ${diffDeg}° variance).`;
          strokePts = Math.round(100 - diffDeg * 0.4);
        } else if (diffDeg <= 72) {
          status = 'warn';
          note = `Slightly tilted: drew ${dVec.label} instead of ${eVec.label} (${diffDeg}° off).`;
          strokePts = Math.round(74 - (diffDeg - 38) * 0.5);
          warnCount++;
        } else {
          status = 'wrong';
          note = `Reversed or wrong direction: drew ${dVec.label} instead of ${eVec.label} (off by ${diffDeg}°).`;
          strokePts = diffDeg >= 135 ? 10 : 30;
          wrongCount++;
        }

        scoreSum += strokePts;
        directionFeedback.push({
          strokeNumber: exp.number,
          strokeName: exp.name,
          expectedDir: eVec.label,
          drawnDir: dVec.label,
          angleDiffDeg: diffDeg,
          status,
          note,
        });
      }

      dirScoreAvg = compareCount > 0 ? Math.round(scoreSum / compareCount) : 0;

      if (wrongCount > 0) {
        const firstWrong = directionFeedback.find((f) => f.status === 'wrong')!;
        issues.push(`Stroke ${firstWrong.strokeNumber}: ${firstWrong.note}`);
        specificCorrections.push(`Start Stroke ${firstWrong.strokeNumber} (${firstWrong.strokeName}) moving ${firstWrong.expectedDir}.`);
        strokeOrderStatus = 'needs_correction';
        strokeOrderNote = `${wrongCount} stroke ${wrongCount === 1 ? 'direction appears' : 'directions appear'} reversed or mismatched (geometric estimate).`;
      } else if (strokeCountMatch === false) {
        strokeOrderStatus = 'needs_correction';
        strokeOrderNote = 'Stroke count differs from target, so sequence is incomplete (geometric estimate).';
      } else if (warnCount > 0) {
        strokeOrderStatus = 'uncertain';
        strokeOrderNote = `${compareCount - warnCount}/${compareCount} stroke vectors aligned closely; adjust tilted strokes for sharper form (geometric estimate).`;
      } else {
        strokeOrderStatus = 'correct';
        strokeOrderNote = `All ${compareCount} strokes match expected count & direction vectors (geometric estimate).`;
        correctPoints.push(`Direction alignment strong across ${compareCount} verified ${compareCount === 1 ? 'stroke' : 'strokes'}.`);
      }
    } else if (mode === 'sentences') {
      strokeOrderNote = 'Multi-character sentence mode: stroke-count & grid balance checked locally; click Deep AI Coach Critique for full character OCR.';
    }

    // Centering / spacing / legibility score (geometric estimate — clearly labeled)
    let balanceScore = 100;
    if (bbox.clippedEdge) balanceScore -= 18;
    if (bbox.fillPct < 24) balanceScore -= 25;
    else if (bbox.fillPct < 36) balanceScore -= 10;
    else if (bbox.fillPct > 94) balanceScore -= 10;
    if (!bbox.centered && isSingleChar) balanceScore -= 16;
    balanceScore = Math.max(20, Math.min(100, balanceScore));

    if (bbox.centered && !bbox.clippedEdge && bbox.fillPct >= 28 && bbox.fillPct <= 92) {
      correctPoints.push('Balanced size and centering inside the 田字格 grid.');
    } else if (bbox.fillPct < 28 || bbox.clippedEdge || !bbox.centered) {
      issues.push(bbox.note);
    }

    // Count accuracy score (0..100)
    const countScore =
      requiredStrokeCount !== null && requiredStrokeCount > 0
        ? Math.max(0, Math.round((1 - Math.abs(drawnCount - requiredStrokeCount) / Math.max(requiredStrokeCount, drawnCount)) * 100))
        : 80;

    // Weighted geometric estimate score
    const legibilityScore = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          dirScoreAvg !== null
            ? countScore * 0.3 + dirScoreAvg * 0.45 + balanceScore * 0.25
            : countScore * 0.55 + balanceScore * 0.45
        )
      )
    );
    const overallScore = legibilityScore;
    const matchesTarget =
      strokeCountMatch !== false &&
      (dirScoreAvg === null || dirScoreAvg >= 68) &&
      legibilityScore >= 68;

    return {
      id,
      language: 'chinese',
      mode,
      target,
      inputKind: 'canvas',
      evaluationSource: 'local_geometric',
      recognizedText: `${target} (geometric check — not AI OCR)`,
      matchesTarget,
      confidence: isSingleChar && expectedSingle ? 'medium' : 'low',
      unreadableFlag: false,
      legibilityScore,
      overallScore,
      correctPoints,
      issues,
      specificCorrections:
        specificCorrections.length > 0
          ? specificCorrections
          : matchesTarget
          ? ['Nice alignment! For visual glyph recognition beyond geometry, try "Get Deep AI Coach Critique".']
          : ['Replay the animated stroke order guide and retry each stroke in sequence.'],
      nextExercise: matchesTarget
        ? 'Turn off the Trace Guide and write this character once from memory.'
        : 'Watch Play Order once, then focus on the flagged stroke count or direction above.',
      directionFeedback,
      bboxFeedback: bbox,
      chineseMetrics: {
        characterAccuracy: null, // Honest: local geometry does NOT claim true OCR character accuracy!
        drawnStrokeCount: drawnCount,
        requiredStrokeCount,
        strokeCountMatch,
        missingStrokes,
        extraStrokes,
        strokeOrderStatus,
        strokeOrderNote,
        proportionsNote: bbox.note,
      },
      mistakeSummary: !matchesTarget
        ? {
            shouldLog: true,
            conceptTag: `Chinese Stroke · ${target}`,
            errorCategory: strokeCountMatch === false ? 'stroke_count' : 'stroke_order',
            exactMistake:
              issues[0] || `Stroke geometry mismatch on "${target}" (${drawnCount} drawn vs ${requiredStrokeCount ?? '?'} required).`,
            whyItHappened: 'Accurate Chinese characters depend on exact stroke count and consistent start→end direction.',
            simpleCorrection: specificCorrections[0] || `Review the animated stroke order for ${target}.`,
            correctRule: `Write ${target} in exactly ${requiredStrokeCount ?? 'the verified number of'} strokes following PRC stroke order.`,
            newExample: target,
            practiceQuestion: {
              prompt: `How many strokes does "${target}" require in standard Simplified Chinese?`,
              options: requiredStrokeCount
                ? ([
                    `${requiredStrokeCount} ${requiredStrokeCount === 1 ? 'stroke' : 'strokes'}`,
                    `${requiredStrokeCount + 1} strokes`,
                    `${Math.max(1, requiredStrokeCount - 1)} ${Math.max(1, requiredStrokeCount - 1) === 1 ? 'stroke' : 'strokes'}`,
                    `${requiredStrokeCount + 2} strokes`,
                  ] as [string, string, string, string])
                : ['Check guide', '1 stroke', '2 strokes', '3 strokes'],
              correctIndex: 0,
              explanation: `${target} requires ${requiredStrokeCount ?? 'exact'} strokes.`,
            },
          }
        : undefined,
      evaluatedAt,
    };
  }

  // ── 4. German Canvas Geometric Grading (Zero API Quota!) ─────────────────
  const bbox = evaluateBBoxProportions(strokes, false, 1);
  const allPts = strokes.flatMap((s) => s.points);
  const overallBB = computePointsBBox(allPts);
  const hasUmlaut = /[äöüÄÖÜ]/.test(target);
  const hasEszett = /ß/.test(target);

  // Detect small compact strokes positioned in the upper band relative to the main glyph body (umlaut dots!)
  const upperDots = strokes.filter((s) => {
    const sb = computePointsBBox(s.points);
    const len = computePathLength(s.points);
    const relY = (sb.cy - overallBB.minY) / Math.max(0.05, overallBB.height);
    return len < 0.14 && sb.height < 0.12 && relY <= 0.36;
  });

  const correctPoints: string[] = [];
  const issues: string[] = [];
  const specificCorrections: string[] = [];
  const weakPatterns: string[] = [];
  let umlautGeoScore: number | null = null;

  if (hasUmlaut) {
    if (upperDots.length >= 2) {
      umlautGeoScore = 85;
      correctPoints.push(`Detected ${upperDots.length} compact upper marks (looks consistent with umlaut dots).`);
    } else if (upperDots.length === 1) {
      umlautGeoScore = 45;
      issues.push('Only 1 small upper dot detected — German umlauts (ä, ö, ü) require 2 distinct dots above the letter.');
      specificCorrections.push('Place two clearly separated small dots centered above the vowel.');
      weakPatterns.push('umlaut');
    } else {
      umlautGeoScore = 25;
      issues.push('No separate upper umlaut dots detected above the main letter body.');
      specificCorrections.push('Lift the pen and add 2 crisp dots above ä/ö/ü.');
      weakPatterns.push('umlaut');
    }
  }

  if (hasEszett) {
    if (overallBB.height >= 0.32) {
      correctPoints.push('Tall vertical span detected — good height for Eszett (ß).');
    } else {
      issues.push('Writing looks compact vertically — ensure ß rises tall to the ascender line.');
      specificCorrections.push('Pull the left spine of ß down clearly and keep its rounded shoulder above the midline.');
      weakPatterns.push('eszett');
    }
  }

  if (bbox.fillPct >= 28 && !bbox.clippedEdge) {
    correctPoints.push(`Clear spacing & scale (${bbox.widthPct}% wide × ${bbox.heightPct}% tall).`);
  } else {
    issues.push(bbox.note);
  }

  let score = 82;
  if (bbox.clippedEdge) score -= 14;
  if (bbox.fillPct < 24) score -= 22;
  if (umlautGeoScore !== null && umlautGeoScore < 60) score -= 20;
  score = Math.max(25, Math.min(95, score));

  return {
    id,
    language: 'german',
    mode,
    target,
    inputKind: 'canvas',
    evaluationSource: 'local_geometric',
    recognizedText: `${target} (geometric check — use Deep AI for OCR)`,
    matchesTarget: issues.length === 0,
    confidence: 'low',
    unreadableFlag: false,
    legibilityScore: score,
    overallScore: score,
    correctPoints,
    issues,
    specificCorrections:
      specificCorrections.length > 0
        ? specificCorrections
        : ['Local check verified geometry & umlaut dot count. Click "Get Deep AI Coach Critique" to check exact letterforms.'],
    nextExercise: 'Try writing slightly larger on the baseline and check Deep AI Critique when ready.',
    bboxFeedback: bbox,
    germanMetrics: {
      umlautAccuracy: umlautGeoScore,
      eszettAccuracy: hasEszett ? (overallBB.height >= 0.32 ? 80 : 50) : null,
      capitalizationAccuracy: null,
      spellingAccuracy: null,
      grammarScore: null,
      weakPatterns,
    },
    evaluatedAt,
  };
}

/**
 * Exports a clean, tightly compressed 256×256 JPEG (quality 0.7) of ONLY the student's strokes
 * (zero trace guide!) to minimize payload size and API quota pressure during optional Deep AI checks.
 */
export function exportCompressedJpeg256(
  strokes: RecordedStroke[],
  language: HandwritingLanguage,
  mode: HandwritingMode,
  cellCount: number,
  penSize: number,
  canvasWidthPx = 480
): string {
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return '';

  // Clean high-contrast white background for JPEG vision OCR (offscreen export only — never rendered on UI!)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(180,180,180,0.45)';
  ctx.lineWidth = 1;
  if (language === 'chinese') {
    const cols = Math.max(1, Math.min(cellCount, 8));
    const pad = 10;
    const boxSize = Math.min((size - pad * 2) / cols, size - pad * 2);
    const totalW = boxSize * cols;
    const ox = (size - totalW) / 2;
    const oy = (size - boxSize) / 2;
    for (let c = 0; c < cols; c++) {
      ctx.strokeRect(ox + c * boxSize, oy, boxSize, boxSize);
    }
  } else {
    const rows = mode === 'sentences' ? 2 : 1;
    const padY = 14;
    const rowH = (size - padY * 2) / rows;
    for (let r = 0; r < rows; r++) {
      const baseY = padY + r * rowH + rowH * 0.76;
      ctx.beginPath();
      ctx.moveTo(12, baseY);
      ctx.lineTo(size - 12, baseY);
      ctx.stroke();
    }
  }

  const scaledPen = Math.max(2.4, Math.min(6, penSize * (size / Math.max(200, canvasWidthPx))));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111111';
  ctx.fillStyle = '#111111';

  for (const s of strokes) {
    const pts = s.points;
    if (pts.length === 0) continue;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x * size, pts[0].y * size, Math.max(1.5, scaledPen / 2), 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.lineWidth = scaledPen;
    ctx.beginPath();
    ctx.moveTo(pts[0].x * size, pts[0].y * size);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x * size, pts[i].y * size);
    }
    ctx.stroke();
  }

  return off.toDataURL('image/jpeg', 0.7);
}

/**
 * Calls POST /api/handwriting/evaluate with automatic exponential backoff on HTTP 429.
 * Never throws away local grading results — caller displays error cleanly alongside local result.
 */
export async function callDeepAiCritiqueWithBackoff(
  payload: Record<string, unknown>,
  options: { maxRetries?: number; onRetry?: (attempt: number, waitMs: number) => void } = {}
): Promise<{ evaluation: HandwritingEvaluationResult }> {
  const maxRetries = options.maxRetries ?? 2;
  const delays = [1500, 3500];

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const resp = await fetch('/api/handwriting/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (resp.status === 429 && attempt < maxRetries) {
      const waitMs = delays[attempt] ?? 4000;
      options.onRetry?.(attempt + 1, waitMs);
      await new Promise((resolve) => window.setTimeout(resolve, waitMs));
      continue;
    }

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.evaluation) {
      if (resp.status === 429) {
        throw new Error(
          'Deep AI Vision is temporarily busy (rate limit reached). Your instant local geometric evaluation is safe above — please wait a few seconds and retry.'
        );
      }
      throw new Error(
        typeof data?.error === 'string' && data.error.trim()
          ? data.error
          : `Deep AI critique failed (HTTP ${resp.status}). Your local evaluation is preserved.`
      );
    }

    return {
      evaluation: {
        ...(data.evaluation as HandwritingEvaluationResult),
        evaluationSource: 'gemini_vision',
      },
    };
  }

  throw new Error(
    'Deep AI Vision is temporarily unavailable. Your instant local evaluation remains saved above.'
  );
}
