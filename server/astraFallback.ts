import type {
  AstraActionLauncher,
  AstraInlineVisualSpec,
  AstraMentorReply,
  AstraStudentEvidenceSnapshot,
} from '../src/types/astraMentor';
import { ASTRA_MODE_CONFIG, type AstraModeKey } from './aiConfig';

/**
 * Strictly compact JSON progress summary (<= ~150 tokens).
 * NEVER dumps raw localStorage arrays, full question banks, or entire writing histories.
 * Uses null or "unknown" when a metric has not actually been recorded — never fabricates data.
 */
export interface CompactProgressSummary {
  studyHours: number | null;
  unfinishedTests: string[];
  blackNotebookCount: number;
  chineseAccuracy: string;
  germanAccuracy: string;
  toeflAccuracy: string;
  detAccuracy: string;
  satAccuracy: string;
  mathAccuracy: string;
  currentWeakness: string;
  activeCourse: string;
  lastAssessment: string;
  currentMode: 'FAST' | 'MEDIUM' | 'DEEP';
}

function fmtPct(val: number | null | undefined): string {
  return typeof val === 'number' && Number.isFinite(val) ? `${Math.round(val)}%` : 'unknown';
}

export function buildCompactProgressSummary(params: {
  snapshot?: AstraStudentEvidenceSnapshot;
  activeWeaknesses?: string[];
  activeSection?: string;
  depthMode: AstraModeKey;
}): CompactProgressSummary {
  const { snapshot, activeWeaknesses = [], activeSection = 'overview', depthMode } = params;
  const cl = snapshot?.connectedLearning;
  const modeLabel = ASTRA_MODE_CONFIG[depthMode].label as 'FAST' | 'MEDIUM' | 'DEEP';

  const unfinishedTests: string[] = [];
  if (cl) {
    if (cl.courses.sat.started && cl.courses.sat.unitTestsCompleted === 0) unfinishedTests.push('SAT Unit 1');
    if (cl.courses.act.started && cl.courses.act.unitTestsCompleted === 0) unfinishedTests.push('ACT Science');
    if (cl.courses.math.started && cl.courses.math.unitTestsCompleted === 0) unfinishedTests.push('Math Unit Test');
    if (cl.languages.hsk.started && cl.languages.hsk.simAttemptsCount === 0) unfinishedTests.push('HSK Sim');
    if (cl.languages.german.started && cl.languages.german.simAttemptsCount === 0) unfinishedTests.push('TestDaF Sim');
    if (cl.languages.toefl.started && cl.languages.toefl.simAttemptsCount === 0) unfinishedTests.push('TOEFL Sim');
    if (cl.languages.det.started && cl.languages.det.simAttemptsCount === 0) unfinishedTests.push('DET Sim');
  }

  // Pick single most accurate weakness strictly from recorded data
  let currentWeakness = 'unknown';
  if (activeWeaknesses.length > 0) {
    currentWeakness = activeWeaknesses[0].split(':')[0].slice(0, 48).trim();
  } else if (cl) {
    if (cl.languages.hsk.openMistakesCount > 0) currentWeakness = 'Chinese HSK mistakes';
    else if (cl.languages.german.openMistakesCount > 0) currentWeakness = 'German grammar/script';
    else if (cl.courses.sat.openMistakesCount > 0) currentWeakness = 'SAT errors';
    else if (cl.courses.math.openMistakesCount > 0) currentWeakness = 'Math review';
    else if (cl.languages.toefl.openMistakesCount > 0) currentWeakness = 'TOEFL mistakes';
  }

  // Determine real last assessment (never invented)
  let lastAssessment = 'unknown';
  if (cl) {
    if (cl.courses.sat.latestUnitTestPct !== null) lastAssessment = `SAT (${cl.courses.sat.latestUnitTestPct}%)`;
    else if (cl.languages.hsk.latestSimPct !== null) lastAssessment = `HSK (${cl.languages.hsk.latestSimPct}%)`;
    else if (cl.languages.german.latestSimPct !== null) lastAssessment = `TestDaF (${cl.languages.german.latestSimPct}%)`;
    else if (cl.languages.toefl.latestSimPct !== null) lastAssessment = `TOEFL (${cl.languages.toefl.latestSimPct}%)`;
    else if (cl.courses.math.latestUnitTestPct !== null) lastAssessment = `Math (${cl.courses.math.latestUnitTestPct}%)`;
    else if (cl.courses.act.latestUnitTestPct !== null) lastAssessment = `ACT (${cl.courses.act.latestUnitTestPct}%)`;
  }

  const courseLabelMap: Record<string, string> = {
    hsk_prep: 'Chinese HSK',
    german_prep: 'German TestDaF',
    det_prep: 'DET / TOEFL',
    toefl_prep: 'TOEFL iBT',
    sat_mastery_13: 'Digital SAT',
    act_science_13: 'ACT Science',
    math_mastery_13: 'Mathematics',
    university_explorer: 'University Explorer',
    essay_studio: 'Essay Studio',
    focus_matrix: 'Focus Timer',
  };

  const studyHours =
    typeof snapshot?.totalStudyHours === 'number' && Number.isFinite(snapshot.totalStudyHours)
      ? Math.round(snapshot.totalStudyHours * 10) / 10
      : null;

  return {
    studyHours,
    unfinishedTests: unfinishedTests.slice(0, 4),
    blackNotebookCount: activeWeaknesses.length,
    chineseAccuracy: fmtPct(cl?.languages.hsk.latestSimPct ?? snapshot?.writingSkillHistory?.chinese?.averageOverallPct),
    germanAccuracy: fmtPct(cl?.languages.german.latestSimPct ?? snapshot?.writingSkillHistory?.german?.averageOverallPct),
    toeflAccuracy: fmtPct(cl?.languages.toefl.latestSimPct),
    detAccuracy: fmtPct(cl?.languages.det.latestSimPct),
    satAccuracy: fmtPct(cl?.courses.sat.averagePracticeAccuracyPct),
    mathAccuracy: fmtPct(cl?.courses.math.averagePracticeAccuracyPct),
    currentWeakness,
    activeCourse: courseLabelMap[activeSection] || activeSection || 'Overview',
    lastAssessment,
    currentMode: modeLabel,
  };
}

/**
 * Generates a genuinely useful local coaching response when Gemini returns HTTP 429 twice
 * or experiences a transient outage. Reads ONLY actual saved stats — never invents data,
 * never shows the generic "AI request limit reached temporarily" error message.
 */
export function generateLocalAstraFallback(params: {
  userMessage: string;
  depthMode: AstraModeKey;
  compact: CompactProgressSummary;
  snapshot?: AstraStudentEvidenceSnapshot;
  activeWeaknesses: string[];
  reason: 'rate_limit' | 'network' | 'unavailable';
}): {
  replyText: string;
  inlineVisuals: AstraInlineVisualSpec[];
  actionLaunchers: AstraActionLauncher[];
  writingExercise?: AstraMentorReply['writingExercise'];
} {
  const { userMessage, depthMode, compact, snapshot, activeWeaknesses, reason } = params;
  const q = userMessage.toLowerCase();
  const modeProfile = ASTRA_MODE_CONFIG[depthMode];

  const hasAnyAccuracy =
    compact.chineseAccuracy !== 'unknown' ||
    compact.germanAccuracy !== 'unknown' ||
    compact.toeflAccuracy !== 'unknown' ||
    compact.satAccuracy !== 'unknown' ||
    compact.mathAccuracy !== 'unknown';

  const reasonNote =
    reason === 'rate_limit'
      ? '*Generated locally from your real saved study data while the live AI engine cools down after a rate limit.*'
      : reason === 'network'
      ? '*Generated locally from your real saved study data while offline or reconnecting.*'
      : '*Generated locally from your real saved study data while the live AI service recovers.*';

  const hardTruthLines: string[] = [];
  if (compact.studyHours === null || compact.studyHours === 0) {
    hardTruthLines.push(`Recorded verified study time is **${compact.studyHours === null ? 'unknown' : '0h'}**.`);
  } else {
    hardTruthLines.push(`You have **${compact.studyHours}h** of recorded study time.`);
  }
  if (compact.unfinishedTests.length > 0) {
    hardTruthLines.push(`Unfinished assessments: **${compact.unfinishedTests.join(', ')}**.`);
  }
  if (compact.blackNotebookCount > 0) {
    hardTruthLines.push(`**${compact.blackNotebookCount}** unresolved error${compact.blackNotebookCount === 1 ? '' : 's'} remain in your Black Notebook.`);
  }
  if (!hasAnyAccuracy) {
    hardTruthLines.push('No completed timed simulations or accuracy scores are recorded yet — most tracks are currently **Unassessed**.');
  }

  const weakEvidence =
    compact.currentWeakness !== 'unknown'
      ? `Your clearest recorded bottleneck is **${compact.currentWeakness}**.`
      : 'There is not enough recorded mistake evidence yet to isolate a single weak topic.';

  const whatThisShows = hasAnyAccuracy
    ? `${weakEvidence} Recorded scores — Chinese HSK: **${compact.chineseAccuracy}**, German: **${compact.germanAccuracy}**, TOEFL: **${compact.toeflAccuracy}**, SAT: **${compact.satAccuracy}**, Math: **${compact.mathAccuracy}**. Missing fields mean unassessed work, not mastery.`
    : `${weakEvidence} Right now you have plans and workspaces open, not scored evidence. Until you finish one baseline check, readiness cannot be claimed honestly.`;

  const singleAction =
    compact.unfinishedTests.length > 0
      ? `Start and finish **${compact.unfinishedTests[0]}** today without pausing. Completion standard: 1 submitted scored attempt logged to your tracker.`
      : compact.blackNotebookCount > 0
      ? `Open your **Black Notebook** and clear **3 unresolved entries** (` +
        (activeWeaknesses[0] ? `starting with *${activeWeaknesses[0].split(':')[0].trim()}*` : 'oldest first') +
        `). Completion standard: pass each retest cleanly.`
      : /chinese|hsk|hanzi|stroke|写|学/i.test(q)
      ? `Open the **Chinese HSK Handwriting Studio** and complete **10 verified strokes** using instant local grading (zero AI quota needed).`
      : /german|deutsch|testdaf|umlaut|ß/i.test(q)
      ? `Open the **German Handwriting Studio** and complete **1 umlaut/ß drill** plus a typed sentence check.`
      : `Run **one 25-minute Focus Sprint** and finish 1 scored practice check in **${compact.activeCourse}**. Completion standard: 1 saved score on record.`;

  // Build real action buttons matching the user's question + saved unfinished tests
  const actionLaunchers: AstraActionLauncher[] = [];
  if (compact.unfinishedTests.includes('SAT Unit 1') || /\bsat\b/i.test(q)) {
    actionLaunchers.push({ id: 'fb_sat', label: 'Launch SAT Unit 1 Now', subtitle: 'Record a baseline score', kind: 'sat_unit' });
  }
  if (/chinese|hsk|hanzi|stroke|写|学|你好|中国/i.test(q)) {
    actionLaunchers.push({ id: 'fb_zh_hw', label: 'Open Chinese Handwriting Studio', subtitle: 'Instant local stroke grader', kind: 'handwriting_studio', language: 'chinese' });
    actionLaunchers.push({ id: 'fb_hsk', label: 'Start Chinese HSK Practice', subtitle: 'Continue academy drills', kind: 'chinese_hsk' });
  }
  if (/german|deutsch|testdaf|dsh|umlaut|ß/i.test(q)) {
    actionLaunchers.push({ id: 'fb_de_hw', label: 'Open German Handwriting Studio', subtitle: 'Umlauts, ß & typed check', kind: 'handwriting_studio', language: 'german' });
    actionLaunchers.push({ id: 'fb_de', label: 'Launch German TestDaF Lab', subtitle: 'Grammar & exam simulation', kind: 'german_lab' });
  }
  if (/toefl|det|english|duolingo/i.test(q)) {
    actionLaunchers.push({ id: 'fb_toefl', label: 'Continue TOEFL / DET Practice', subtitle: 'Open English exam academy', kind: 'toefl_det' });
  }
  if (compact.blackNotebookCount > 0) {
    actionLaunchers.push({ id: 'fb_bn', label: `Review Black Notebook (${compact.blackNotebookCount})`, subtitle: 'Clear unresolved mistakes', kind: 'black_notebook' });
  }
  actionLaunchers.push({ id: 'fb_focus', label: 'Start 25-Min Focus Sprint', subtitle: 'Open Focus World Timer', kind: 'focus_sprint' });

  // Attach real readiness gap bars when relevant (zero invented numbers!)
  const inlineVisuals: AstraInlineVisualSpec[] = [];
  const cl = snapshot?.connectedLearning;
  if (cl) {
    inlineVisuals.push({
      kind: 'readiness_gap',
      title: 'Recorded Progress vs. Target Bar (Live Local Data)',
      caption: 'Uses your real saved records only. Empty bars are honestly marked Unassessed.',
      readinessBars: [
        { label: 'Digital SAT Practice', actualPct: cl.courses.sat.averagePracticeAccuracyPct, targetPct: 80, statusNote: cl.courses.sat.started ? `${cl.courses.sat.skillsMastered} mastered` : 'Unassessed' },
        { label: 'Math Mastery', actualPct: cl.courses.math.averagePracticeAccuracyPct, targetPct: 85, statusNote: cl.courses.math.started ? `${cl.courses.math.skillsMastered} mastered` : 'Unassessed' },
        { label: 'Chinese HSK Sims', actualPct: cl.languages.hsk.latestSimPct, targetPct: 80, statusNote: cl.languages.hsk.started ? `${cl.languages.hsk.simAttemptsCount} sims` : 'Unassessed' },
        { label: 'German TestDaF Sims', actualPct: cl.languages.german.latestSimPct, targetPct: 80, statusNote: cl.languages.german.started ? `${cl.languages.german.simAttemptsCount} sims` : 'Unassessed' },
        { label: 'TOEFL iBT Sims', actualPct: cl.languages.toefl.latestSimPct, targetPct: 80, statusNote: cl.languages.toefl.started ? `${cl.languages.toefl.simAttemptsCount} sims` : 'Unassessed' },
      ],
    });
  }

  let writingExercise: AstraMentorReply['writingExercise'];
  if (/write|writing|draw|stroke|handwriting|trace/i.test(q)) {
    if (/german|deutsch|umlaut|ß|straße/i.test(q)) {
      writingExercise = {
        language: 'german',
        target: q.includes('straße') ? 'Straße' : 'ä ö ü ß',
        meaning: 'German diacritics & letterform practice',
        mode: q.includes('straße') ? 'words' : 'basics',
      };
    } else {
      writingExercise = {
        language: 'chinese',
        target: '学',
        pinyin: 'xué',
        meaning: 'to study / learn',
        requiredStrokeCount: 8,
        mode: 'words',
      };
    }
  }

  // Differentiate honestly by selected mode (FAST / MEDIUM / DEEP)
  const aiOnlyNotice = !/how am i doing|progress|status|ready|weak|next|plan|audit|check/i.test(q)
    ? `\n\n**Note on your prompt:** Open-ended custom tutoring for *"${userMessage.slice(0, 90)}"* requires the live AI engine, which is cooling down right now. Below is your verified local coaching briefing so you can keep moving immediately.`
    : '';

  let replyText = '';
  if (depthMode === 'low') {
    replyText = `${reasonNote}

**${modeProfile.label} — ${modeProfile.title}**

> **THE HARD TRUTH:** ${hardTruthLines.join(' ')}

> **THE NON-NEGOTIABLE STANDARD:** ${singleAction}${aiOnlyNotice}`;
  } else if (depthMode === 'medium') {
    replyText = `${reasonNote}

**${modeProfile.label} — ${modeProfile.title}**

> **THE HARD TRUTH:** ${hardTruthLines.join(' ')}

> **WHAT THIS SHOWS:** ${whatThisShows}

> **THE NON-NEGOTIABLE STANDARD:** ${singleAction}

**Immediate Next Steps**
- Tap one of the live launch buttons below to jump straight into the right module.
- Use the **Handwriting Studio's Instant Local Grader** anytime — it uses zero AI quota.
- Tap **Retry** shortly once you finish this step if you also want a full live AI explanation.${aiOnlyNotice}`;
  } else {
    replyText = `${reasonNote}

**${modeProfile.label} — ${modeProfile.title}**

> **THE HARD TRUTH:** ${hardTruthLines.join(' ')}

> **WHAT THIS SHOWS:** ${whatThisShows}

> **THE NON-NEGOTIABLE STANDARD:** ${singleAction}

### Recorded Academic Snapshot
| Track | Recorded Result | Status |
| :--- | :--- | :--- |
| Chinese HSK | ${compact.chineseAccuracy} | ${compact.chineseAccuracy === 'unknown' ? 'Unassessed' : 'Recorded'} |
| German TestDaF / DSH | ${compact.germanAccuracy} | ${compact.germanAccuracy === 'unknown' ? 'Unassessed' : 'Recorded'} |
| TOEFL iBT | ${compact.toeflAccuracy} | ${compact.toeflAccuracy === 'unknown' ? 'Unassessed' : 'Recorded'} |
| Digital SAT | ${compact.satAccuracy} | ${compact.satAccuracy === 'unknown' ? 'Unassessed' : 'Recorded'} |
| Mathematics | ${compact.mathAccuracy} | ${compact.mathAccuracy === 'unknown' ? 'Unassessed' : 'Recorded'} |
| Black Notebook | ${compact.blackNotebookCount} open | ${compact.blackNotebookCount > 0 ? 'Needs Review' : 'Clear'} |

### Execution Priority
1. **Replace guesses with scored data.** Competitive admissions and exam targets require verified practice results, not open tabs or unassessed modules.
2. **Close active weaknesses first.** Unresolved Black Notebook entries compound faster than learning new chapters.
3. **Use zero-quota tools right now.** Chinese and German handwriting grading, timed practice, and Focus Sprints run 100% locally without waiting on AI quotas.${aiOnlyNotice}`;
  }

  return {
    replyText,
    inlineVisuals,
    actionLaunchers: actionLaunchers.slice(0, 4),
    writingExercise,
  };
}
