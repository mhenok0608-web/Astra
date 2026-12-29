import type {
  AstraActionLauncher,
  AstraDepthMode,
  AstraInlineVisualSpec,
  AstraMentorReply,
  AstraStudentEvidenceSnapshot,
} from '../types/astraMentor';

/**
 * Client-side local fallback safety net when the server cannot be reached at all
 * (offline, network drop, or proxy error). Never fabricates scores and never crashes.
 */
export function buildClientOfflineAstraFallback(params: {
  userMessage: string;
  depthMode: AstraDepthMode;
  snapshot?: AstraStudentEvidenceSnapshot;
  reason: 'network' | 'rate_limit' | 'server_error';
}): AstraMentorReply {
  const { userMessage, depthMode, snapshot, reason } = params;
  const q = userMessage.toLowerCase();
  const cl = snapshot?.connectedLearning;
  const studyHours =
    typeof snapshot?.totalStudyHours === 'number' && Number.isFinite(snapshot.totalStudyHours)
      ? Math.round(snapshot.totalStudyHours * 10) / 10
      : null;

  const fmt = (n: number | null | undefined) =>
    typeof n === 'number' && Number.isFinite(n) ? `${Math.round(n)}%` : 'unknown';

  const hsk = fmt(cl?.languages.hsk.latestSimPct ?? snapshot?.writingSkillHistory?.chinese?.averageOverallPct);
  const german = fmt(cl?.languages.german.latestSimPct ?? snapshot?.writingSkillHistory?.german?.averageOverallPct);
  const toefl = fmt(cl?.languages.toefl.latestSimPct);
  const sat = fmt(cl?.courses.sat.averagePracticeAccuracyPct);
  const math = fmt(cl?.courses.math.averagePracticeAccuracyPct);

  const unfinished: string[] = [];
  if (cl?.courses.sat.started && cl.courses.sat.unitTestsCompleted === 0) unfinished.push('SAT Unit 1');
  if (cl?.courses.act.started && cl.courses.act.unitTestsCompleted === 0) unfinished.push('ACT Science');
  if (cl?.languages.hsk.started && cl.languages.hsk.simAttemptsCount === 0) unfinished.push('HSK Sim');
  if (cl?.languages.german.started && cl.languages.german.simAttemptsCount === 0) unfinished.push('TestDaF Sim');

  const headerNote =
    reason === 'network'
      ? '*Local coaching fallback active — could not reach the server right now.*'
      : reason === 'rate_limit'
      ? '*Local coaching fallback active while the live AI engine cools down.*'
      : '*Local coaching fallback active — the live AI service returned an unexpected response.*';

  const actionLaunchers: AstraActionLauncher[] = [];
  if (/sat/i.test(q) || unfinished.includes('SAT Unit 1')) {
    actionLaunchers.push({ id: 'off_sat', label: 'Launch SAT Unit 1 Now', subtitle: 'Start baseline check', kind: 'sat_unit' });
  }
  if (/chinese|hsk|hanzi|stroke|写|学/i.test(q)) {
    actionLaunchers.push({ id: 'off_zh', label: 'Open Chinese Handwriting Studio', subtitle: 'Zero-quota local grading', kind: 'handwriting_studio', language: 'chinese' });
  }
  if (/german|deutsch|testdaf|umlaut|ß/i.test(q)) {
    actionLaunchers.push({ id: 'off_de', label: 'Open German Handwriting Studio', subtitle: 'Umlauts, ß & typed check', kind: 'handwriting_studio', language: 'german' });
  }
  if (/toefl|det/i.test(q)) {
    actionLaunchers.push({ id: 'off_toefl', label: 'Continue TOEFL / DET Practice', subtitle: 'Open English exam academy', kind: 'toefl_det' });
  }
  actionLaunchers.push({ id: 'off_focus', label: 'Start 25-Min Focus Sprint', subtitle: 'Open Focus World Timer', kind: 'focus_sprint' });

  const inlineVisuals: AstraInlineVisualSpec[] = cl
    ? [
        {
          kind: 'readiness_gap',
          title: 'Recorded Progress vs. Target (Local Snapshot)',
          caption: 'Strictly reflects your saved local records — empty bars mean Unassessed.',
          readinessBars: [
            { label: 'Digital SAT Practice', actualPct: cl.courses.sat.averagePracticeAccuracyPct, targetPct: 80, statusNote: cl.courses.sat.started ? `${cl.courses.sat.skillsMastered} mastered` : 'Unassessed' },
            { label: 'Math Mastery', actualPct: cl.courses.math.averagePracticeAccuracyPct, targetPct: 85, statusNote: cl.courses.math.started ? `${cl.courses.math.skillsMastered} mastered` : 'Unassessed' },
            { label: 'Chinese HSK Sims', actualPct: cl.languages.hsk.latestSimPct, targetPct: 80, statusNote: cl.languages.hsk.started ? `${cl.languages.hsk.simAttemptsCount} sims` : 'Unassessed' },
            { label: 'German TestDaF Sims', actualPct: cl.languages.german.latestSimPct, targetPct: 80, statusNote: cl.languages.german.started ? `${cl.languages.german.simAttemptsCount} sims` : 'Unassessed' },
            { label: 'TOEFL iBT Sims', actualPct: cl.languages.toefl.latestSimPct, targetPct: 80, statusNote: cl.languages.toefl.started ? `${cl.languages.toefl.simAttemptsCount} sims` : 'Unassessed' },
          ],
        },
      ]
    : [];

  const modeTitle =
    depthMode === 'low'
      ? 'FAST — Rapid Tactical Coach'
      : depthMode === 'high'
      ? 'DEEP — Strict Truth-Seeker'
      : 'MEDIUM — Structured Learning Mentor';

  const truthText =
    `Verified study time: **${studyHours === null ? 'unknown' : `${studyHours}h`}**.` +
    (unfinished.length > 0 ? ` Unfinished: **${unfinished.join(', ')}**.` : '');

  const showText = `Recorded scores — Chinese: **${hsk}**, German: **${german}**, TOEFL: **${toefl}**, SAT: **${sat}**, Math: **${math}**. Missing values are honestly unassessed.`;
  const standardText =
    unfinished.length > 0
      ? `Complete **${unfinished[0]}** now to replace an unassessed gap with a real scored attempt.`
      : `Launch a **25-minute Focus Sprint** and complete one scored drill or instant local handwriting check.`;

  const replyText =
    depthMode === 'low'
      ? `${headerNote}\n\n**${modeTitle}**\n\n> **THE HARD TRUTH:** ${truthText}\n\n> **THE NON-NEGOTIABLE STANDARD:** ${standardText}`
      : `${headerNote}\n\n**${modeTitle}**\n\n> **THE HARD TRUTH:** ${truthText}\n\n> **WHAT THIS SHOWS:** ${showText}\n\n> **THE NON-NEGOTIABLE STANDARD:** ${standardText}\n\n*Live AI generation for open-ended questions will resume automatically once the connection stabilizes.*`;

  return {
    replyText,
    depthMode,
    responseStrengthLabel: depthMode === 'low' ? 'FAST' : depthMode === 'high' ? 'DEEP' : 'MEDIUM',
    teachingMethodUsed: 'basics',
    inlineVisuals,
    actionLaunchers: actionLaunchers.slice(0, 4),
  };
}
