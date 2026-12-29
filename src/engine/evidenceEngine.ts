import {
  ActivityRecord,
  AssessmentDomain,
  ComputedMetric,
  EssayEntry,
  EvidenceStatus,
  ExtracurricularIntegrityWarning,
  ExtracurricularRecord,
  HistoricalComparisonResult,
  JournalEntry,
  MatrixCategoryItem,
  OpportunityRecord,
  ResearchFitTier,
  StudentAcademicProfile,
  UniversityPersonalAssessment,
  UniversityProfile,
  UniversityRequirementCheckItem,
  UniversityResearchFitResult,
  UniversityResearchNote,
} from '../types/foundation';
import type { ResearchedScholarship } from '../data/scholarshipCatalog';

/**
 * EVIDENCE-FIRST RULES ENGINE
 * Core invariant: NEVER manufacture progress.
 * Planned, Started, and Attempted activities NEVER count as completed time, XP, streaks, or mastery.
 */

export function isSubstantiatedCompletion(status: EvidenceStatus): boolean {
  return (
    status === 'completed' ||
    status === 'assessed' ||
    status === 'verified' ||
    status === 'mastered'
  );
}

/**
 * Explicit, transparent XP calculation rule.
 * - Planned / Started / Attempted: 0 XP (scheduling, opening, or incomplete tries are NEVER rewarded).
 * - Completed / Assessed / Verified / Mastered:
 *   - Base: 1 XP per 2 verified minutes of recorded duration (if duration > 0), OR
 *   - 20 XP for a completed deliverable (essay revision, research note, lab experiment, assessment, milestone)
 *   - +10 XP bonus ONLY when status is 'assessed' or 'verified' with >= 1 evidence item or assessment.
 *   - +15 XP bonus ONLY when status is 'mastered' with >= 1 evidence item or assessment.
 */
export function calculateRuleBasedXp(params: {
  status: EvidenceStatus;
  durationMinutes: number | null;
  evidenceCount: number;
  hasAssessment: boolean;
}): number {
  if (!isSubstantiatedCompletion(params.status)) {
    return 0;
  }

  let xp = 0;
  if (params.durationMinutes && params.durationMinutes > 0) {
    xp += Math.floor(params.durationMinutes / 2);
  } else {
    xp += 20;
  }

  const hasProof = params.evidenceCount > 0 || params.hasAssessment;
  if (params.status === 'mastered' && hasProof) {
    xp += 15;
  } else if ((params.status === 'assessed' || params.status === 'verified') && hasProof) {
    xp += 10;
  }

  return Math.max(0, xp);
}

export interface EvidenceProgressSummary {
  totalRecordedMinutes: number;
  totalVerifiedActivities: number;
  plannedCount: number;
  inProgressOrAttemptedCount: number;
  totalXp: number;
  level: number | null;
  levelLabel: string;
  currentStreakDays: number;
  longestStreakDays: number;
  activeDates: string[];
  xpFormulaExplanation: string;
}

/**
 * Computes study streaks strictly from actual activityDate values of COMPLETED/ASSESSED/VERIFIED records.
 */
function computeStreaks(completedDates: string[]): { current: number; longest: number } {
  const uniqueDates = Array.from(new Set(completedDates)).sort();
  if (uniqueDates.length === 0) {
    return { current: 0, longest: 0 };
  }

  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(`${uniqueDates[i - 1]}T00:00:00Z`);
    const curr = new Date(`${uniqueDates[i]}T00:00:00Z`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  // Current streak counts consecutive days ending on today or yesterday (UTC local date string)
  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = yesterdayDate.toISOString().slice(0, 10);

  const lastDate = uniqueDates[uniqueDates.length - 1];
  if (lastDate !== todayStr && lastDate !== yesterdayStr) {
    return { current: 0, longest };
  }

  let current = 1;
  for (let i = uniqueDates.length - 2; i >= 0; i--) {
    const next = new Date(`${uniqueDates[i + 1]}T00:00:00Z`);
    const prev = new Date(`${uniqueDates[i]}T00:00:00Z`);
    const diffDays = Math.round((next.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      current += 1;
    } else {
      break;
    }
  }

  return { current, longest };
}

export function getEffectiveActivityXp(activity: ActivityRecord): number {
  if (!isSubstantiatedCompletion(activity.status)) return 0;
  if (activity.xpAuditAdjustment) {
    if (activity.xpAuditAdjustment.status === 'revoked') return 0;
    if (activity.xpAuditAdjustment.status === 'corrected') {
      return Math.max(0, activity.xpAuditAdjustment.adjustedXp);
    }
  }
  return Math.max(0, activity.xpAwarded);
}

export function computeEvidenceProgress(activities: ActivityRecord[]): EvidenceProgressSummary {
  const completed = activities.filter((a) => isSubstantiatedCompletion(a.status));
  const plannedCount = activities.filter((a) => a.status === 'planned').length;
  const inProgressOrAttemptedCount = activities.filter(
    (a) => a.status === 'started' || a.status === 'attempted'
  ).length;

  const totalRecordedMinutes = completed.reduce(
    (sum, a) => sum + (a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0),
    0
  );

  // Recompute XP deterministically per record honoring transparent audit reversals/corrections
  const totalXp = completed.reduce((sum, a) => sum + getEffectiveActivityXp(a), 0);

  const activeDates = completed.map((a) => a.activityDate).filter(Boolean);
  const streaks = computeStreaks(activeDates);

  const level = totalXp > 0 ? Math.floor(totalXp / 250) + 1 : null;

  return {
    totalRecordedMinutes,
    totalVerifiedActivities: completed.length,
    plannedCount,
    inProgressOrAttemptedCount,
    totalXp,
    level,
    levelLabel: level === null ? 'No data yet' : `Level ${level}`,
    currentStreakDays: streaks.current,
    longestStreakDays: streaks.longest,
    activeDates: Array.from(new Set(activeDates)).sort(),
    xpFormulaExplanation:
      '1 XP per 2 verified minutes (or 20 XP per completed deliverable) + 10 XP when Assessed/Verified or +15 XP when Mastered with evidence. Planned, Started, and Attempted earn 0 XP. Reversed transactions deduct 100% cleanly. 250 XP per level.',
  };
}

/* ============================================================================
 * PERSONAL LEARNING INTELLIGENCE (PART 7)
 * ========================================================================== */

function formatDateRange(dates: string[]): string | null {
  if (dates.length === 0) return null;
  const sorted = [...dates].sort();
  return sorted[0] === sorted[sorted.length - 1]
    ? sorted[0]
    : `${sorted[0]} to ${sorted[sorted.length - 1]}`;
}

export interface LearningIntelligenceReport {
  overallMetrics: ComputedMetric[];
  domainBreakdown: {
    domain: AssessmentDomain;
    attemptCount: number;
    accuracyPct: number | null;
    errorPct: number | null;
    dateRange: string | null;
    evidenceIds: string[];
  }[];
  conceptsMastered: { concept: string; count: number }[];
  conceptsNeedingRevision: { concept: string; count: number }[];
  historicalComparisons: HistoricalComparisonResult[];
  rankingMetric: ComputedMetric;
}

export function computeLearningIntelligence(
  activities: ActivityRecord[],
  essays: EssayEntry[]
): LearningIntelligenceReport {
  // Only records that actually have an assessment result AND substantiated status
  const assessedRecords = activities.filter(
    (a) =>
      a.assessment &&
      a.assessment.totalQuestions > 0 &&
      isSubstantiatedCompletion(a.status)
  );

  const dates = assessedRecords.map((a) => a.activityDate);
  const dateRange = formatDateRange(dates);
  const evidenceIds = assessedRecords.map((a) => a.id);

  let totalQ = 0;
  let totalCorrect = 0;
  let totalIncorrect = 0;
  let totalSkipped = 0;

  const masteredMap = new Map<string, number>();
  const revisionMap = new Map<string, number>();
  const domainMap = new Map<AssessmentDomain, ActivityRecord[]>();
  const groupMap = new Map<string, ActivityRecord[]>();

  for (const rec of assessedRecords) {
    const res = rec.assessment!;
    totalQ += res.totalQuestions;
    totalCorrect += res.correctCount;
    totalIncorrect += res.incorrectCount;
    totalSkipped += res.skippedCount;

    for (const c of res.conceptsMastered) {
      const key = c.trim();
      if (key) masteredMap.set(key, (masteredMap.get(key) ?? 0) + 1);
    }
    for (const c of res.conceptsNeedingRevision) {
      const key = c.trim();
      if (key) revisionMap.set(key, (revisionMap.get(key) ?? 0) + 1);
    }

    const domList = domainMap.get(res.domain) ?? [];
    domList.push(rec);
    domainMap.set(res.domain, domList);

    const gKey = res.comparableGroupKey.trim();
    if (gKey) {
      const gList = groupMap.get(gKey) ?? [];
      gList.push(rec);
      groupMap.set(gKey, gList);
    }
  }

  const buildPctMetric = (
    key: string,
    label: string,
    numerator: number,
    denominator: number,
    formula: string,
    explanation: string,
    ids: string[],
    range: string | null
  ): ComputedMetric => {
    if (denominator === 0) {
      return {
        key,
        label,
        value: null,
        unit: '%',
        displayValue: 'Not assessed',
        status: 'not_assessed',
        formula,
        explanation,
        dateRange: null,
        recordCount: 0,
        evidenceIds: [],
      };
    }
    const pct = Number(((numerator / denominator) * 100).toFixed(1));
    return {
      key,
      label,
      value: pct,
      unit: '%',
      displayValue: `${pct.toFixed(1)}%`,
      status: 'sufficient',
      formula,
      explanation,
      dateRange: range,
      recordCount: ids.length,
      evidenceIds: ids,
    };
  };

  const correctPct = buildPctMetric(
    'correct_pct',
    'Correct-Answer Percentage',
    totalCorrect,
    totalQ,
    '(Sum of correct answers ÷ Sum of total questions) × 100',
    'Measures verified accuracy across completed/assessed evaluation attempts.',
    evidenceIds,
    dateRange
  );

  const incorrectPct = buildPctMetric(
    'incorrect_pct',
    'Incorrect-Answer Percentage',
    totalIncorrect,
    totalQ,
    '(Sum of incorrect answers ÷ Sum of total questions) × 100',
    'Measures explicitly wrong responses excluding skipped items.',
    evidenceIds,
    dateRange
  );

  const errorPct = buildPctMetric(
    'error_pct',
    'Total Error Rate (Incorrect + Skipped)',
    totalIncorrect + totalSkipped,
    totalQ,
    '((Incorrect + Skipped) ÷ Total questions) × 100',
    'Captures total non-mastered item rate across scored assessments.',
    evidenceIds,
    dateRange
  );

  const domainMetric = (domain: AssessmentDomain, key: string, label: string, explanation: string): ComputedMetric => {
    const recs = domainMap.get(domain) ?? [];
    const q = recs.reduce((s, r) => s + r.assessment!.totalQuestions, 0);
    const c = recs.reduce((s, r) => s + r.assessment!.correctCount, 0);
    return buildPctMetric(
      key,
      label,
      c,
      q,
      `(Correct ${domain} items ÷ Total ${domain} items) × 100`,
      explanation,
      recs.map((r) => r.id),
      formatDateRange(recs.map((r) => r.activityDate))
    );
  };

  // Writing Performance: STRICTLY evaluated essays (status === 'assessed' or 'verified') OR Writing domain assessments.
  // Never claims writing improvement simply because essays were created or edited.
  const writingAssessments = domainMap.get('Writing') ?? [];
  const assessedEssays = essays.filter(
    (e) => !e.isTrashed && (e.status === 'assessed' || e.status === 'verified')
  );
  const writingMetric: ComputedMetric =
    writingAssessments.length > 0
      ? domainMetric(
          'Writing',
          'writing_perf',
          'Writing Performance',
          'Calculated exclusively from assessed writing rubrics/evaluations — never from raw draft count.'
        )
      : assessedEssays.length > 0
      ? {
          key: 'writing_perf',
          label: 'Writing Performance',
          value: assessedEssays.length,
          unit: 'assessed essays',
          displayValue: `${assessedEssays.length} assessed`,
          status: 'sufficient',
          formula: 'Count of non-trashed essays marked Assessed or Verified',
          explanation: 'Drafting an essay does not prove improvement; only explicitly assessed/verified essays count here.',
          dateRange: formatDateRange(assessedEssays.map((e) => e.updatedAt.slice(0, 10))),
          recordCount: assessedEssays.length,
          evidenceIds: assessedEssays.map((e) => e.id),
        }
      : {
          key: 'writing_perf',
          label: 'Writing Performance',
          value: null,
          displayValue: 'Not assessed',
          status: 'not_assessed',
          formula: 'Requires scored Writing assessment or essay marked Assessed/Verified',
          explanation: 'Writing an essay does not automatically prove writing improvement until formally assessed.',
          dateRange: null,
          recordCount: 0,
          evidenceIds: [],
        };

  const overallMetrics: ComputedMetric[] = [
    correctPct,
    incorrectPct,
    errorPct,
    domainMetric(
      'Reading Comprehension',
      'reading_comp',
      'Reading Comprehension',
      'Derived exclusively from Reading Comprehension assessments.'
    ),
    domainMetric(
      'Vocabulary',
      'vocabulary_dev',
      'Vocabulary Development',
      'Derived exclusively from assessed Vocabulary evaluations.'
    ),
    domainMetric(
      'Grammar',
      'grammar_perf',
      'Grammar-Topic Performance',
      'Derived exclusively from assessed Grammar topic evaluations.'
    ),
    writingMetric,
  ];

  // Historical Improvement: ONLY compares assessments sharing the exact same comparableGroupKey
  const historicalComparisons: HistoricalComparisonResult[] = [];
  for (const [groupKey, recs] of groupMap.entries()) {
    const chronological = [...recs].sort((a, b) =>
      a.activityDate.localeCompare(b.activityDate) || a.createdAt.localeCompare(b.createdAt)
    );
    const first = chronological[0];
    const latest = chronological[chronological.length - 1];
    const firstAcc = Number(
      ((first.assessment!.correctCount / first.assessment!.totalQuestions) * 100).toFixed(1)
    );
    const latestAcc = Number(
      ((latest.assessment!.correctCount / latest.assessment!.totalQuestions) * 100).toFixed(1)
    );
    const delta = Number((latestAcc - firstAcc).toFixed(1));

    historicalComparisons.push({
      comparableGroupKey: groupKey,
      domain: first.assessment!.domain,
      attemptCount: chronological.length,
      firstDate: first.activityDate,
      latestDate: latest.activityDate,
      firstAccuracyPct: firstAcc,
      latestAccuracyPct: latestAcc,
      deltaPct: chronological.length >= 2 ? delta : 0,
      trend:
        chronological.length < 2
          ? 'insufficient'
          : delta > 0
          ? 'improved'
          : delta < 0
          ? 'declined'
          : 'unchanged',
      evidenceIds: chronological.map((r) => r.id),
    });
  }

  const domainBreakdown = Array.from(domainMap.entries()).map(([domain, recs]) => {
    const q = recs.reduce((s, r) => s + r.assessment!.totalQuestions, 0);
    const c = recs.reduce((s, r) => s + r.assessment!.correctCount, 0);
    const err = recs.reduce(
      (s, r) => s + r.assessment!.incorrectCount + r.assessment!.skippedCount,
      0
    );
    return {
      domain,
      attemptCount: recs.length,
      accuracyPct: q > 0 ? Number(((c / q) * 100).toFixed(1)) : null,
      errorPct: q > 0 ? Number(((err / q) * 100).toFixed(1)) : null,
      dateRange: formatDateRange(recs.map((r) => r.activityDate)),
      evidenceIds: recs.map((r) => r.id),
    };
  });

  const rankingMetric: ComputedMetric = {
    key: 'personal_ranking',
    label: 'Personal Ranking',
    value: null,
    displayValue: 'Insufficient evidence',
    status: 'insufficient',
    formula: 'Percentile rank within a verified external cohort',
    explanation:
      'No valid external comparison cohort is connected in Stage 0 local storage. Rankings are never fabricated.',
    dateRange: null,
    recordCount: 0,
    evidenceIds: [],
  };

  return {
    overallMetrics,
    domainBreakdown,
    conceptsMastered: Array.from(masteredMap.entries())
      .map(([concept, count]) => ({ concept, count }))
      .sort((a, b) => b.count - a.count),
    conceptsNeedingRevision: Array.from(revisionMap.entries())
      .map(([concept, count]) => ({ concept, count }))
      .sort((a, b) => b.count - a.count),
    historicalComparisons: historicalComparisons.sort((a, b) =>
      b.latestDate.localeCompare(a.latestDate)
    ),
    rankingMetric,
  };
}

/* ============================================================================
 * EXTRACURRICULAR INTEGRITY & OVERLAP DETECTOR (PART 10)
 * ========================================================================== */

export function detectExtracurricularIssues(
  records: ExtracurricularRecord[]
): ExtracurricularIntegrityWarning[] {
  const warnings: ExtracurricularIntegrityWarning[] = [];
  const ongoing = records.filter((r) => r.isOngoing);

  // 1. Implausible or high weekly hours
  const totalWeeklyHours = ongoing.reduce((sum, r) => sum + (Number(r.weeklyHours) || 0), 0);
  if (totalWeeklyHours > 84) {
    warnings.push({
      severity: 'error',
      code: 'IMPLAUSIBLE_HOURS',
      message: `Ongoing extracurricular commitments total ${totalWeeklyHours.toFixed(
        1
      )} hrs/week, which is physically implausible alongside full-time academics and sleep.`,
      affectedIds: ongoing.map((r) => r.id),
    });
  } else if (totalWeeklyHours > 35) {
    warnings.push({
      severity: 'warning',
      code: 'HIGH_WEEKLY_HOURS',
      message: `Ongoing extracurricular commitments total ${totalWeeklyHours.toFixed(
        1
      )} hrs/week. Verify that weekly hour estimates reflect actual sustained time without double-counting.`,
      affectedIds: ongoing.map((r) => r.id),
    });
  }

  // 2. Overlapping day + time slot detection
  const slotMap = new Map<string, ExtracurricularRecord[]>();
  for (const rec of ongoing) {
    for (const day of rec.scheduleDays) {
      const key = `${day}::${rec.scheduleSlot}`;
      const list = slotMap.get(key) ?? [];
      list.push(rec);
      slotMap.set(key, list);
    }
  }

  for (const [key, group] of slotMap.entries()) {
    if (group.length > 1) {
      const [day, slot] = key.split('::');
      warnings.push({
        severity: 'warning',
        code: 'SCHEDULE_OVERLAP',
        message: `Schedule overlap detected on ${day} (${slot}): ${group
          .map((g) => g.title)
          .join(' & ')}. Confirm whether these actually alternate or need corrected schedules.`,
        affectedIds: group.map((g) => g.id),
      });
    }
  }

  // 3. Impact claims without supporting evidence
  for (const rec of records) {
    if (rec.measurableImpact.trim().length > 0 && rec.evidence.length === 0) {
      warnings.push({
        severity: 'warning',
        code: 'UNVERIFIED_IMPACT',
        message: `"${rec.title}" states measurable impact without attached supporting evidence. Add a link, document ref, or observation log.`,
        affectedIds: [rec.id],
      });
    }
  }

  return warnings;
}

/* ============================================================================
 * UNIVERSITY LEVEL 3 — PERSONAL APPLICATION ASSESSMENT (PART 9)
 * NEVER invents admission probabilities or claims essay scores predict admission.
 * Keeps Eligibility, Readiness, Evidence Strength, and Admission Uncertainty separate.
 * ========================================================================== */

export function evaluateUniversityPersonalAssessment(params: {
  university: UniversityProfile;
  profile: StudentAcademicProfile;
  activities: ActivityRecord[];
  essays: EssayEntry[];
  extracurriculars: ExtracurricularRecord[];
  notes: UniversityResearchNote[];
  opportunities?: OpportunityRecord[];
}): UniversityPersonalAssessment {
  const { university, profile, activities, essays, extracurriculars, notes, opportunities = [] } =
    params;

  const requirementItems: UniversityRequirementCheckItem[] = [];
  const satisfied: { label: string; evidence: string }[] = [];
  const missing: { label: string; detail: string }[] = [];
  const improvements: string[] = [];
  const evidenceAvailable: string[] = [];
  const evidenceStillNeeded: string[] = [];
  const nextActions: string[] = [];

  const assessedActivities = activities.filter(
    (a) => a.assessment && isSubstantiatedCompletion(a.status)
  );
  const countDomainPractice = (domains: AssessmentDomain[]) =>
    assessedActivities.filter((a) => domains.includes(a.assessment!.domain)).length;

  // 1. Academic Transcript / GPA Record (4-tier evidence strictly distinguished: official verified vs uploaded vs self-entered vs practice)
  const nonPracticeCourses = (profile.courses ?? []).filter(
    (c) => c.evidenceType !== 'practice_assessment'
  );
  const verifiedCourseCount = nonPracticeCourses.filter(
    (c) => c.evidenceType === 'officially_verified'
  ).length;
  const systemContextParts = [
    profile.countryOfStudy?.trim(),
    profile.educationalSystem?.trim() || profile.curriculumType?.trim(),
    profile.currentAcademicStatus,
  ].filter(Boolean);
  const systemContextLabel =
    systemContextParts.length > 0 ? systemContextParts.join(' · ') : 'Curriculum unspecified';
  const secondarySummary = profile.secondaryQualification?.trim()
    ? `${profile.secondaryQualification.trim()}${
        profile.secondaryExamScore?.trim() ? ` (${profile.secondaryExamScore.trim()})` : ''
      }`
    : '';
  const verifiedAwards = (profile.academicAwards ?? []).filter(
    (a) => a.evidenceType === 'officially_verified'
  );

  if (profile.reportedGpa.trim() && profile.gpaEvidenceType !== 'practice_assessment') {
    const hasUploadedRef = Boolean(
      profile.transcriptFileRef?.trim() ||
        (profile.academicDocuments ?? []).some(
          (d) =>
            d.category === 'Official Transcript' ||
            d.category === 'Secondary Certificate / National Exam'
        )
    );
    const verLabel = profile.gpaVerified
      ? 'Officially verified transcript'
      : hasUploadedRef
      ? `Uploaded (Unverified): ${profile.transcriptFileRef || 'Transcript document attached'} — awaiting official verification`
      : 'Self-entered information (no official transcript verified yet)';
    const courseNote =
      nonPracticeCourses.length > 0
        ? ` · ${nonPracticeCourses.length} course(s) logged (${verifiedCourseCount} officially verified)`
        : '';
    satisfied.push({
      label: 'Academic GPA Recorded',
      evidence: `GPA ${profile.reportedGpa}/${profile.gpaScale} (${systemContextLabel})${
        secondarySummary ? ` · ${secondarySummary}` : ''
      }${courseNote} — ${verLabel}`,
    });
    requirementItems.push({
      key: 'academic_gpa',
      label: 'Academic Transcript & GPA',
      status: profile.gpaVerified
        ? 'Satisfied with verified evidence'
        : 'Recorded but not verified',
      detail: `Recorded ${profile.reportedGpa}/${profile.gpaScale} (${systemContextLabel})${
        secondarySummary ? ` · Secondary: ${secondarySummary}` : ''
      }${courseNote}. Reference expectation: ${university.minimumGpaNote}`,
      evidenceNote: verLabel,
      actionLabel: profile.gpaVerified ? 'Review Profile & GPA' : 'Verify Transcript in Profile',
      actionSection: 'profile',
    });
    if (profile.gpaVerified) {
      evidenceAvailable.push(
        `Officially verified GPA transcript (${profile.reportedGpa}/${profile.gpaScale} · ${systemContextLabel})`
      );
    } else {
      evidenceStillNeeded.push(
        hasUploadedRef
          ? 'Official school verification for uploaded transcript document'
          : 'Official school transcript upload & verification for self-entered GPA'
      );
    }
    if (verifiedAwards.length > 0) {
      evidenceAvailable.push(
        `${verifiedAwards.length} officially verified academic award(s) on profile`
      );
    }
  } else {
    missing.push({
      label: 'Academic GPA & Curriculum Rigor',
      detail: `No official or self-entered GPA recorded yet${
        profile.gpaEvidenceType === 'practice_assessment'
          ? ' (practice grades are never counted as official transcripts)'
          : ''
      }. Reference expectation: ${university.courseRigorExpectation}`,
    });
    requirementItems.push({
      key: 'academic_gpa',
      label: 'Academic Transcript & GPA',
      status: nonPracticeCourses.length > 0 ? 'In progress' : 'Missing',
      detail:
        nonPracticeCourses.length > 0
          ? `${nonPracticeCourses.length} course(s) logged in your profile, but no summary GPA is synced yet. Published expectation: ${university.courseRigorExpectation}`
          : `No GPA or curriculum recorded yet. Published expectation: ${university.courseRigorExpectation}`,
      actionLabel: 'Open GPA & Profile',
      actionSection: 'profile',
    });
    evidenceStillNeeded.push('Secondary/university GPA and coursework rigor record');
    nextActions.push(
      'Enter your courses, grading scale, and GPA in the Student Academic Profile & GPA Calculator.'
    );
  }

  // 2. Standardized Testing Policy / Subject Entrance Exam
  const requiresSat =
    university.testingCategory === 'SAT/ACT Required' ||
    university.testingPolicy.toLowerCase().includes('sat or act required') ||
    university.testingPolicy.toLowerCase().includes('sat/act required');
  const satPracticeCount = countDomainPractice(['SAT', 'ACT']);
  const entrancePracticeCount = countDomainPractice(['Entrance Exam', 'Mathematics']);

  if (profile.satScore !== null || (profile.actScore !== undefined && profile.actScore !== null)) {
    const isSat = profile.satScore !== null;
    const isVerified = isSat ? profile.satVerified : Boolean(profile.actVerified);
    const scoreDesc = isSat
      ? `SAT ${profile.satScore} (${isVerified ? 'Verified official report' : 'Self-reported'})`
      : `ACT ${profile.actScore} (${isVerified ? 'Verified official report' : 'Self-reported'})`;
    satisfied.push({
      label: 'Standardized Test Score Recorded',
      evidence: scoreDesc,
    });
    requirementItems.push({
      key: 'standardized_testing',
      label: university.entranceExamName
        ? `Testing & ${university.entranceExamName}`
        : 'Standardized Testing (SAT / ACT)',
      status: university.entranceExamName
        ? 'Needs further review'
        : isVerified
        ? 'Satisfied with verified evidence'
        : 'Recorded but not verified',
      detail: `${scoreDesc}. University policy: ${university.testingPolicy}`,
      evidenceNote:
        satPracticeCount > 0
          ? `${satPracticeCount} scored SAT/ACT practice assessment(s) logged in Learning Academy`
          : undefined,
      actionLabel: university.entranceExamName ? 'Prep Entrance Exam' : 'Practice SAT / ACT',
      actionCheatSheetKey: university.entranceExamName ? 'entrance_exam' : 'sat',
      actionSection: 'learning_intelligence',
      actionDomain: university.entranceExamName ? 'Entrance Exam' : 'SAT',
      actionGroupKey: university.entranceExamName ? 'CS-Entrance-Exam' : 'SAT-Math-Full',
    });
    if (isVerified) {
      evidenceAvailable.push(scoreDesc);
    } else {
      evidenceStillNeeded.push('Official SAT/ACT score report verification');
    }
  } else if (requiresSat) {
    missing.push({
      label: 'Standardized Test Score (SAT/ACT)',
      detail: `${university.name} policy: ${university.testingPolicy}`,
    });
    requirementItems.push({
      key: 'standardized_testing',
      label: 'Standardized Testing (SAT / ACT)',
      status: satPracticeCount > 0 ? 'In progress' : 'Missing',
      detail: `${university.name} policy: ${university.testingPolicy}`,
      evidenceNote:
        satPracticeCount > 0
          ? `${satPracticeCount} scored practice attempt(s) logged — practice scores do NOT replace official reports.`
          : 'No official score or practice attempt recorded.',
      actionLabel: 'Open SAT / ACT Prep',
      actionCheatSheetKey: 'sat',
      actionSection: 'learning_intelligence',
      actionDomain: 'SAT',
      actionGroupKey: 'SAT-Math-Full',
    });
    evidenceStillNeeded.push('Official SAT or ACT score');
    nextActions.push(
      satPracticeCount > 0
        ? `Continue SAT/ACT prep (${satPracticeCount} practice assessment(s) logged) and record an official test score.`
        : 'Log baseline SAT/ACT practice assessments in Learning Academy and schedule an official test date.'
    );
  } else if (university.entranceExamName) {
    missing.push({
      label: `Entrance Assessment (${university.entranceExamName})`,
      detail: `${university.testingPolicy}`,
    });
    requirementItems.push({
      key: 'standardized_testing',
      label: `Entrance Assessment (${university.entranceExamName})`,
      status: entrancePracticeCount > 0 ? 'In progress' : 'Needs further review',
      detail: university.testingPolicy,
      evidenceNote:
        entrancePracticeCount > 0
          ? `${entrancePracticeCount} math/entrance exam practice set(s) logged in Learning Academy.`
          : 'Confirm registration deadline and log timed past-paper practice.',
      actionLabel: 'Prep Entrance Exam',
      actionCheatSheetKey: 'entrance_exam',
      actionSection: 'learning_intelligence',
      actionDomain: 'Entrance Exam',
      actionGroupKey: 'CS-Entrance-Exam',
    });
    evidenceStillNeeded.push(`Verified registration/score for ${university.entranceExamName}`);
    nextActions.push(`Practice timed past papers for ${university.entranceExamName} in Learning Academy.`);
  } else {
    satisfied.push({
      label: 'Standardized Testing Policy Checked',
      evidence: `Policy does not strictly mandate SAT/ACT for all curricula: ${university.testingPolicy}`,
    });
    requirementItems.push({
      key: 'standardized_testing',
      label: 'Standardized Testing (SAT / ACT)',
      status: 'Not required',
      detail: university.testingPolicy,
      actionLabel: 'Optional Math Prep',
      actionCheatSheetKey: 'math_prereqs',
      actionSection: 'learning_intelligence',
      actionDomain: 'Mathematics',
      actionGroupKey: 'CS-Math-Prerequisites',
    });
  }

  // 3. Language Proficiency (German, Chinese, French, Italian, or English IELTS/TOEFL/DET)
  const needsGerman =
    university.teachingLanguage === 'German' || Boolean(university.germanRequiredLevel);
  const needsChinese =
    university.teachingLanguage === 'Chinese' ||
    (Boolean(university.hskRequiredLevel) && university.teachingLanguage !== 'English');
  const langPracticeCount = countDomainPractice(['IELTS', 'TOEFL', 'DET', 'HSK', 'German']);

  if (needsGerman && university.teachingLanguage === 'German') {
    const gLevel = (profile.germanLevel ?? '').trim().toUpperCase();
    const meetsGerman =
      gLevel.includes('C1') || gLevel.includes('C2') || gLevel.includes('TESTDAF') || gLevel.includes('DSH');
    const germanPractice = countDomainPractice(['German']);
    if (meetsGerman) {
      const verified = Boolean(profile.germanVerified);
      satisfied.push({
        label: 'German Language Proficiency Recorded',
        evidence: `Recorded German level: ${profile.germanLevel} (${verified ? 'Verified' : 'Unverified'})`,
      });
      requirementItems.push({
        key: 'language_proficiency',
        label: `German Proficiency (${university.germanRequiredLevel ?? 'C1 / TestDaF'})`,
        status: verified ? 'Satisfied with verified evidence' : 'Recorded but not verified',
        detail: `Recorded ${profile.germanLevel}. Published requirement: ${university.languageRequirements}`,
        actionLabel: 'Practice German C1',
        actionCheatSheetKey: 'german',
        actionSection: 'learning_intelligence',
        actionDomain: 'German',
        actionGroupKey: 'German-TestDaF-C1',
      });
      if (verified) evidenceAvailable.push(`Verified German proficiency (${profile.germanLevel})`);
      else evidenceStillNeeded.push('Official TestDaF / DSH / C1 certificate verification');
    } else {
      missing.push({
        label: `German Proficiency Required (${university.germanRequiredLevel ?? 'TestDaF / DSH / C1'})`,
        detail: university.languageRequirements,
      });
      requirementItems.push({
        key: 'language_proficiency',
        label: `German Proficiency (${university.germanRequiredLevel ?? 'TestDaF / DSH / C1'})`,
        status: germanPractice > 0 || gLevel ? 'In progress' : 'Missing',
        detail: university.languageRequirements,
        evidenceNote:
          germanPractice > 0
            ? `${germanPractice} German mock assessment(s) logged in Learning Academy.`
            : undefined,
        actionLabel: 'Open German Prep',
        actionCheatSheetKey: 'german',
        actionSection: 'learning_intelligence',
        actionDomain: 'German',
        actionGroupKey: 'German-TestDaF-C1',
      });
      evidenceStillNeeded.push(`Recognized German certificate (${university.germanRequiredLevel ?? 'C1 / TestDaF'})`);
      nextActions.push('Record German language milestones in Learning Academy or inspect English-taught alternatives.');
    }
  } else if (needsChinese && university.teachingLanguage === 'Chinese') {
    const hsk = (profile.hskLevel ?? '').trim().toUpperCase();
    const meetsHsk =
      hsk.includes('HSK 5') || hsk.includes('HSK5') || hsk.includes('HSK 6') || hsk.includes('HSK6');
    const hskPractice = countDomainPractice(['HSK']);
    if (meetsHsk) {
      const verified = Boolean(profile.hskVerified);
      satisfied.push({
        label: 'Chinese HSK Proficiency Recorded',
        evidence: `Recorded HSK level: ${profile.hskLevel} (${verified ? 'Verified' : 'Unverified'})`,
      });
      requirementItems.push({
        key: 'language_proficiency',
        label: `Chinese Proficiency (${university.hskRequiredLevel ?? 'HSK 5'})`,
        status: verified ? 'Satisfied with verified evidence' : 'Recorded but not verified',
        detail: `Recorded ${profile.hskLevel}. Published requirement: ${university.languageRequirements}`,
        actionLabel: 'Practice HSK',
        actionCheatSheetKey: 'hsk',
        actionSection: 'learning_intelligence',
        actionDomain: 'HSK',
        actionGroupKey: 'HSK-Level5-Mock',
      });
      if (verified) evidenceAvailable.push(`Verified HSK certificate (${profile.hskLevel})`);
      else evidenceStillNeeded.push('Official HSK certificate verification');
    } else {
      missing.push({
        label: `Chinese Proficiency Required (${university.hskRequiredLevel ?? 'HSK 4–5'})`,
        detail: university.languageRequirements,
      });
      requirementItems.push({
        key: 'language_proficiency',
        label: `Chinese Proficiency (${university.hskRequiredLevel ?? 'HSK 4–5'})`,
        status: hskPractice > 0 || hsk ? 'In progress' : 'Missing',
        detail: university.languageRequirements,
        evidenceNote:
          hskPractice > 0 ? `${hskPractice} HSK practice test(s) logged in Learning Academy.` : undefined,
        actionLabel: 'Open HSK Prep',
        actionCheatSheetKey: 'hsk',
        actionSection: 'learning_intelligence',
        actionDomain: 'HSK',
        actionGroupKey: 'HSK-Level5-Mock',
      });
      evidenceStillNeeded.push(`Official HSK certificate (${university.hskRequiredLevel ?? 'HSK 5'})`);
      nextActions.push('Prepare for HSK in Learning Academy or verify English-taught CS program availability.');
    }
  } else if (university.teachingLanguage === 'Italian' || university.teachingLanguage === 'French') {
    const langName = university.teachingLanguage;
    missing.push({
      label: `${langName} Instruction Language Proficiency`,
      detail: university.languageRequirements,
    });
    requirementItems.push({
      key: 'language_proficiency',
      label: `${langName} Proficiency Requirement`,
      status: 'Needs further review',
      detail: university.languageRequirements,
      actionLabel: 'Review Language Policy',
      actionSection: 'profile',
    });
    evidenceStillNeeded.push(`Verified ${langName} language certificate per official program rules`);
    nextActions.push(`Verify ${langName} proficiency certificate requirements or check English-taught CS alternatives.`);
  } else if (university.ieltsMinScore || university.detMinScore || university.toeflMinScore) {
    const meetsIelts =
      profile.ieltsScore !== null &&
      university.ieltsMinScore !== undefined &&
      profile.ieltsScore >= university.ieltsMinScore;
    const meetsToefl =
      profile.toeflScore !== undefined &&
      profile.toeflScore !== null &&
      university.toeflMinScore !== undefined &&
      profile.toeflScore >= university.toeflMinScore;
    const meetsDet =
      profile.detScore !== null &&
      university.detMinScore !== undefined &&
      profile.detScore >= university.detMinScore;

    const engPractice = countDomainPractice(['IELTS', 'TOEFL', 'DET']);

    if (meetsIelts || meetsToefl || meetsDet) {
      const verified =
        (meetsIelts && profile.ieltsVerified) ||
        (meetsToefl && Boolean(profile.toeflVerified)) ||
        (meetsDet && profile.detVerified);
      const evidenceText = meetsIelts
        ? `IELTS ${profile.ieltsScore} (min ${university.ieltsMinScore}) — ${profile.ieltsVerified ? 'Verified' : 'Unverified'}`
        : meetsToefl
        ? `TOEFL iBT ${profile.toeflScore} (min ${university.toeflMinScore}) — ${profile.toeflVerified ? 'Verified' : 'Self-reported'}`
        : `DET ${profile.detScore} (min ${university.detMinScore}) — ${profile.detVerified ? 'Verified' : 'Unverified'}`;
      satisfied.push({
        label: 'English Proficiency Threshold Met',
        evidence: evidenceText,
      });
      requirementItems.push({
        key: 'language_proficiency',
        label: 'English Language Proficiency',
        status: verified ? 'Satisfied with verified evidence' : 'Recorded but not verified',
        detail: `${evidenceText}. Published guideline: ${university.languageRequirements}`,
        evidenceNote:
          engPractice > 0
            ? `${engPractice} English practice assessment(s) logged in Learning Academy.`
            : undefined,
        actionLabel: verified ? 'Review Score' : 'Verify Certificate',
        actionSection: 'profile',
      });
      if (verified) {
        evidenceAvailable.push(`Verified English proficiency certificate (${evidenceText})`);
      } else {
        evidenceStillNeeded.push('Official IELTS/TOEFL/DET score report verification');
      }
    } else if (
      profile.ieltsScore !== null ||
      profile.detScore !== null ||
      (profile.toeflScore ?? null) !== null
    ) {
      missing.push({
        label: 'English Proficiency Below Published Benchmark',
        detail: `Published guideline: ${university.languageRequirements}`,
      });
      requirementItems.push({
        key: 'language_proficiency',
        label: 'English Language Proficiency',
        status: 'In progress',
        detail: `Recorded score does not yet satisfy published minimum: ${university.languageRequirements}`,
        evidenceNote:
          engPractice > 0 ? `${engPractice} English practice assessment(s) logged.` : undefined,
        actionLabel: 'Practice IELTS / TOEFL / DET',
        actionCheatSheetKey: university.ieltsMinScore ? 'ielts' : university.toeflMinScore ? 'toefl' : 'det',
        actionSection: 'learning_intelligence',
        actionDomain: university.ieltsMinScore ? 'IELTS' : university.toeflMinScore ? 'TOEFL' : 'DET',
        actionGroupKey: university.ieltsMinScore ? 'IELTS-Academic-Full' : 'TOEFL-iBT-Full',
      });
      improvements.push('Raise IELTS, TOEFL, or Duolingo English Test score to meet published minimum.');
      nextActions.push('Log targeted IELTS/TOEFL/DET practice assessments in Learning Academy.');
    } else {
      missing.push({
        label: 'Language Proficiency Documentation',
        detail: university.languageRequirements,
      });
      requirementItems.push({
        key: 'language_proficiency',
        label: 'English Language Proficiency',
        status: engPractice > 0 ? 'In progress' : 'Missing',
        detail: university.languageRequirements,
        evidenceNote:
          engPractice > 0
            ? `${engPractice} scored English practice attempt(s) logged — official test score still needed.`
            : undefined,
        actionLabel: 'Open English Test Prep',
        actionCheatSheetKey: 'ielts',
        actionSection: 'learning_intelligence',
        actionDomain: 'IELTS',
        actionGroupKey: 'IELTS-Academic-Full',
      });
      evidenceStillNeeded.push(`Language certificate (${university.languageRequirements})`);
      nextActions.push('Record an IELTS/TOEFL/DET practice assessment in Learning Academy or enter official score.');
    }
  } else {
    missing.push({
      label: 'Program Language Requirement',
      detail: university.languageRequirements,
    });
    requirementItems.push({
      key: 'language_proficiency',
      label: 'Program Language Requirement',
      status: 'Needs further review',
      detail: university.languageRequirements,
      actionLabel: 'Practice Language Prep',
      actionSection: 'learning_intelligence',
      actionDomain: 'English',
    });
    evidenceStillNeeded.push(university.languageRequirements);
  }

  // 4. Essays (only completed/assessed/verified essays count; drafts count strictly as In progress; NEVER claim official portal submission)
  const activeAdmissionsEssays = essays.filter(
    (e) =>
      !e.isTrashed &&
      (e.category === 'Personal Statement' ||
        e.category === 'Supplemental' ||
        e.category === 'Statement of Purpose' ||
        e.category === 'Scholarship Essay')
  );
  const completedEssays = activeAdmissionsEssays.filter((e) =>
    isSubstantiatedCompletion(e.status)
  );
  const verifiedEssays = completedEssays.filter(
    (e) => e.status === 'assessed' || e.status === 'verified'
  );

  if (university.requiredEssaysCount === 0) {
    satisfied.push({
      label: 'Application Essays',
      evidence: 'Not required for standard undergraduate admission at this institution.',
    });
    requirementItems.push({
      key: 'essays',
      label: 'Admissions Essays',
      status: 'Not required',
      detail: university.essayRequirements,
    });
  } else if (completedEssays.length >= university.requiredEssaysCount) {
    const allVerified = verifiedEssays.length >= university.requiredEssaysCount;
    satisfied.push({
      label: 'Application Essay Portfolio (Drafted — Not Portal Submitted)',
      evidence: `${completedEssays.length} completed/assessed admissions essay(s) in Essay Studio (target ${university.requiredEssaysCount}); official portal submission still verified separately.`,
    });
    requirementItems.push({
      key: 'essays',
      label: `Admissions Essays (${completedEssays.length}/${university.requiredEssaysCount})`,
      status: allVerified ? 'Satisfied with verified evidence' : 'Recorded but not verified',
      detail: university.essayRequirements,
      evidenceNote: `${verifiedEssays.length} formally assessed/verified · ${completedEssays.length} completed draft(s) in Essay Studio (NOT an official application portal submission).`,
      actionLabel: 'Open Essay Improvement',
      actionCheatSheetKey: 'essays_recs',
      actionSection: 'essay_studio',
    });
    evidenceAvailable.push(
      `${completedEssays.length} completed/assessed admissions essay(s) in Essay Studio (portal submission separate)`
    );
  } else {
    missing.push({
      label: `Admissions Essays (${completedEssays.length}/${university.requiredEssaysCount} completed)`,
      detail: university.essayRequirements,
    });
    requirementItems.push({
      key: 'essays',
      label: `Admissions Essays (${completedEssays.length}/${university.requiredEssaysCount})`,
      status: activeAdmissionsEssays.length > 0 ? 'In progress' : 'Missing',
      detail: university.essayRequirements,
      evidenceNote:
        activeAdmissionsEssays.length > 0
          ? `${activeAdmissionsEssays.length} draft(s) in Essay Studio (${completedEssays.length} completed). Unfinished drafts never count as satisfied or portal-submitted.`
          : 'No admissions essays drafted yet.',
      actionLabel: 'Essay Improvement & Prep',
      actionCheatSheetKey: 'essays_recs',
      actionSection: 'essay_studio',
    });
    improvements.push(
      `Complete and formally assess ${university.requiredEssaysCount - completedEssays.length} more admissions essay(s). Drafts in progress do not count.`
    );
    nextActions.push(`Draft and complete tailored essays for ${university.name} in Essay Studio.`);
  }

  // 5. Mathematics Prerequisites & Rigor (links to shared Mathematics Mastery course + structured profile math courses)
  const mathPracticeCount = countDomainPractice(['Mathematics']);
  const recordedMathCourses = nonPracticeCourses.filter((c) =>
    /math|calc|algebra|discrete|geometry|trigonometry|statistics|analysis|computer science/i.test(
      `${c.subjectArea} ${c.courseName}`
    )
  );
  const verifiedMathCourses = recordedMathCourses.filter(
    (c) => c.evidenceType === 'officially_verified'
  );
  const hasStrongMathCurriculum = Boolean(
    (profile.curriculumType.trim() &&
      /ib|a-level|ap|hl|calc|stem|math|abitur|gaokao|natural science|ethiopian/i.test(
        `${profile.curriculumType} ${profile.educationalSystem ?? ''} ${profile.currentProgramOrTrack ?? ''}`
      )) ||
      recordedMathCourses.length > 0
  );
  if (
    (profile.gpaVerified && hasStrongMathCurriculum && (mathPracticeCount > 0 || verifiedMathCourses.length > 0)) ||
    verifiedMathCourses.length >= 2
  ) {
    const mathEvSummary =
      verifiedMathCourses.length > 0
        ? `${verifiedMathCourses.length} officially verified Math/CS course(s) (${verifiedMathCourses
            .slice(0, 3)
            .map((c) => `${c.courseName}: ${c.gradeInput}`)
            .join(', ')})`
        : `${profile.curriculumType || profile.educationalSystem} verified + ${mathPracticeCount} scored Mathematics Mastery assessment(s)`;
    satisfied.push({
      label: 'Mathematics Prerequisites & Rigor',
      evidence: mathEvSummary,
    });
    requirementItems.push({
      key: 'math_prerequisites',
      label: 'Mathematics Prerequisites (CS Foundation)',
      status: 'Satisfied with verified evidence',
      detail: university.courseRigorExpectation,
      evidenceNote: mathEvSummary,
      actionLabel: 'Mathematics Mastery',
      actionCheatSheetKey: 'math_prereqs',
      actionSection: 'learning_intelligence',
      actionDomain: 'Mathematics',
      actionGroupKey: 'CS-Math-Prerequisites',
    });
    evidenceAvailable.push(mathEvSummary);
  } else if (mathPracticeCount > 0 || hasStrongMathCurriculum) {
    const courseDetail =
      recordedMathCourses.length > 0
        ? `${recordedMathCourses.length} Math/CS course(s) logged in profile (${recordedMathCourses
            .slice(0, 2)
            .map((c) => `${c.courseName}: ${c.gradeInput}`)
            .join(', ')}) — awaiting official transcript verification.`
        : mathPracticeCount > 0
        ? `${mathPracticeCount} Mathematics Mastery practice assessment(s) logged (practice results are strictly separate from official transcripts).`
        : `Curriculum "${profile.curriculumType || profile.educationalSystem}" recorded — add individual Math courses or verify official transcript.`;
    requirementItems.push({
      key: 'math_prerequisites',
      label: 'Mathematics Prerequisites (CS Foundation)',
      status: recordedMathCourses.length > 0 ? 'Recorded but not verified' : 'In progress',
      detail: university.courseRigorExpectation,
      evidenceNote: courseDetail,
      actionLabel: 'Mathematics Mastery',
      actionCheatSheetKey: 'math_prereqs',
      actionSection: 'learning_intelligence',
      actionDomain: 'Mathematics',
      actionGroupKey: 'CS-Math-Prerequisites',
    });
    improvements.push(
      'Strengthen CS Mathematics prerequisites (calculus, discrete logic, proofs) via Mathematics Mastery and verify math grades on your official transcript.'
    );
    nextActions.push('Complete a Mathematics Mastery drill or verify your Math courses in Profile.');
  } else {
    missing.push({
      label: 'Mathematics Prerequisites Evidence',
      detail: university.courseRigorExpectation,
    });
    requirementItems.push({
      key: 'math_prerequisites',
      label: 'Mathematics Prerequisites (CS Foundation)',
      status: 'Missing',
      detail: university.courseRigorExpectation,
      evidenceNote: 'No Math courses, advanced math curriculum note, or Mathematics Mastery assessment recorded yet.',
      actionLabel: 'Open Mathematics Mastery',
      actionCheatSheetKey: 'math_prereqs',
      actionSection: 'learning_intelligence',
      actionDomain: 'Mathematics',
      actionGroupKey: 'CS-Math-Prerequisites',
    });
    evidenceStillNeeded.push('Verified advanced mathematics coursework and Mathematics Mastery assessment');
    nextActions.push('Record your Mathematics courses in Profile and log a Mathematics Mastery drill.');
  }

  // 6. Recommendations
  if (university.requiredRecommendationsCount === 0) {
    satisfied.push({
      label: 'Recommendation Letters',
      evidence: university.recommendationRequirements,
    });
    requirementItems.push({
      key: 'recommendations',
      label: 'Recommendation Letters',
      status: 'Not required',
      detail: university.recommendationRequirements,
    });
  } else if (profile.recommendersIdentified >= university.requiredRecommendationsCount) {
    satisfied.push({
      label: 'Recommenders Identified',
      evidence: `${profile.recommendersIdentified} recommender(s) recorded (required: ${university.requiredRecommendationsCount}).`,
    });
    requirementItems.push({
      key: 'recommendations',
      label: `Recommendations (${profile.recommendersIdentified}/${university.requiredRecommendationsCount})`,
      status: 'Recorded but not verified',
      detail: university.recommendationRequirements,
      evidenceNote: 'Confirmed recommender count recorded; verify official portal submission when application opens.',
      actionLabel: 'Manage in Matrix m11',
      actionSection: 'focus_matrix',
    });
  } else {
    missing.push({
      label: `Recommendations (${profile.recommendersIdentified}/${university.requiredRecommendationsCount} identified)`,
      detail: university.recommendationRequirements,
    });
    requirementItems.push({
      key: 'recommendations',
      label: `Recommendations (${profile.recommendersIdentified}/${university.requiredRecommendationsCount})`,
      status: profile.recommendersIdentified > 0 ? 'In progress' : 'Missing',
      detail: university.recommendationRequirements,
      actionLabel: 'Update Recommenders',
      actionSection: 'profile',
    });
    evidenceStillNeeded.push(
      `${university.requiredRecommendationsCount} confirmed academic/counselor recommenders`
    );
    nextActions.push('Document recommender choices and brag sheet notes under Matrix m11 / Profile.');
  }

  // 7. Substantiated Extracurriculars & Impact Evidence (never assumes alignment with selective expectations)
  const verifiedEcs = extracurriculars.filter((ec) => ec.evidence.length > 0);
  const ecWarnings = detectExtracurricularIssues(extracurriculars);
  if (verifiedEcs.length > 0) {
    satisfied.push({
      label: 'Evidence-Backed Extracurriculars (Selective Fit Evaluated Separately)',
      evidence: `${verifiedEcs.length} activity record(s) with attached supporting evidence.`,
    });
    requirementItems.push({
      key: 'extracurriculars',
      label: 'Leadership, Projects & Impact Evidence',
      status: ecWarnings.length > 0 ? 'Needs further review' : 'Satisfied with verified evidence',
      detail: university.extracurricularExpectations,
      evidenceNote: `${verifiedEcs.length} of ${extracurriculars.length} record(s) include attached evidence — documented evidence does NOT assume alignment with every selective university's review.`,
      actionLabel: 'Extracurricular & Leadership Dev',
      actionSection: 'extracurricular_radar',
      actionRadarTab: 'extracurriculars',
    });
    evidenceAvailable.push(
      `${verifiedEcs.length} extracurricular/project record(s) with documented evidence`
    );
    if (ecWarnings.length > 0) {
      improvements.push(
        `Resolve ${ecWarnings.length} extracurricular schedule/evidence integrity alert(s) before applying.`
      );
    }
  } else if (extracurriculars.length > 0) {
    improvements.push(
      `${extracurriculars.length} extracurricular(s) recorded, but none have supporting evidence items yet.`
    );
    requirementItems.push({
      key: 'extracurriculars',
      label: 'Leadership, Projects & Impact Evidence',
      status: 'In progress',
      detail: `${extracurriculars.length} record(s) logged, but none have attached supporting evidence links or artifacts yet.`,
      evidenceNote: 'Recording an activity without supporting artifacts does not establish verified impact.',
      actionLabel: 'Extracurricular & Leadership Dev',
      actionSection: 'extracurricular_radar',
      actionRadarTab: 'extracurriculars',
    });
    evidenceStillNeeded.push(
      'Verifiable links, project artifacts, or documentation for extracurricular impact'
    );
    nextActions.push('Attach supporting evidence to your extracurricular and project records.');
  } else {
    missing.push({
      label: 'Extracurricular & Project Evidence',
      detail: university.extracurricularExpectations,
    });
    requirementItems.push({
      key: 'extracurriculars',
      label: 'Leadership, Projects & Impact Evidence',
      status: 'Missing',
      detail: university.extracurricularExpectations,
      actionLabel: 'Extracurricular & Leadership Dev',
      actionSection: 'extracurricular_radar',
      actionRadarTab: 'extracurriculars',
    });
    evidenceStillNeeded.push(
      'Documented extracurricular activities, responsibilities, and measurable outcomes'
    );
  }

  // 8. Supporting Documents Checklist (transcript upload ≠ official verified submission)
  const hasTranscriptAttached = Boolean(profile.transcriptFileRef?.trim());
  const docCount = university.supportingDocuments.length;
  if (profile.gpaVerified && hasTranscriptAttached) {
    satisfied.push({
      label: 'Supporting Documents Preparation',
      evidence: `Verified transcript (${profile.transcriptFileRef}) prepared alongside ${docCount} institutional document item(s).`,
    });
    requirementItems.push({
      key: 'supporting_documents',
      label: `Supporting Documents (${docCount} institutional item(s))`,
      status: 'Recorded but not verified',
      detail: `Required items include: ${university.supportingDocuments.slice(0, 4).join(', ')}${docCount > 4 ? '…' : ''}.`,
      evidenceNote: 'Local transcript file verified; confirm official school/counselor portal transmission for every document.',
      actionLabel: 'Document Prep Checklist',
      actionSection: 'university_explorer',
    });
  } else if (hasTranscriptAttached) {
    requirementItems.push({
      key: 'supporting_documents',
      label: `Supporting Documents (${docCount} institutional item(s))`,
      status: 'In progress',
      detail: `Required items include: ${university.supportingDocuments.slice(0, 4).join(', ')}${docCount > 4 ? '…' : ''}.`,
      evidenceNote: `Uploaded reference "${profile.transcriptFileRef}" is stored locally — NOT yet verified as an official sealed transcript.`,
      actionLabel: 'Document Prep Checklist',
      actionSection: 'university_explorer',
    });
    improvements.push(
      'Verify your attached transcript and review the full Supporting Documents checklist in Level 2 Section 10.'
    );
  } else {
    missing.push({
      label: `Supporting Documents Checklist (${docCount} items)`,
      detail: `Check official rules for: ${university.supportingDocuments.slice(0, 4).join(', ')}.`,
    });
    requirementItems.push({
      key: 'supporting_documents',
      label: `Supporting Documents (${docCount} institutional item(s))`,
      status: 'Missing',
      detail: `Required items include: ${university.supportingDocuments.slice(0, 4).join(', ')}${docCount > 4 ? '…' : ''}.`,
      evidenceNote: 'No uploaded transcript reference or document checklist record yet.',
      actionLabel: 'Document Prep Checklist',
      actionSection: 'university_explorer',
    });
    evidenceStillNeeded.push('Prepared supporting documents package (official transcripts, ID/passport, translations if needed)');
    nextActions.push(`Inspect all ${docCount} Supporting Documents for ${university.name} in Level 2 Section 10.`);
  }

  // 9. Scholarship & Financial Aid Verification (when aid is needed)
  const potentiallyEligibleScholarships = university.scholarships.filter(
    (s) => s.internationalEligible
  );
  const matchingRadarOpps = opportunities.filter(
    (o) =>
      o.qualificationStatus !== 'ineligible' &&
      (o.title.toLowerCase().includes(university.name.toLowerCase().split(' ')[0]) ||
        o.provider.toLowerCase().includes(university.name.toLowerCase().split(' ')[0]) ||
        o.type === 'scholarship')
  );
  const verifiedMatchingOpps = matchingRadarOpps.filter(
    (o) => o.qualificationStatus === 'verified_eligible'
  );

  if (!profile.financialAidNeeded) {
    requirementItems.push({
      key: 'scholarship_aid',
      label: 'Scholarship & Financial Aid Research',
      status: 'Not required',
      detail: `Marked as not requiring international financial aid. Policy: ${university.financialAidPolicy}`,
      actionLabel: 'Explore Scholarships',
      actionSection: 'extracurricular_radar',
      actionRadarTab: 'radar',
    });
  } else if (verifiedMatchingOpps.length > 0) {
    satisfied.push({
      label: 'Scholarship Eligibility Verified',
      evidence: `${verifiedMatchingOpps.length} verified-eligible scholarship/opportunity record(s) saved in Radar.`,
    });
    requirementItems.push({
      key: 'scholarship_aid',
      label: 'Scholarship & Financial Aid Verification',
      status: 'Satisfied with verified evidence',
      detail: `${university.financialAidPolicy} (${potentiallyEligibleScholarships.length} institutional scholarship(s) listed).`,
      evidenceNote: `${verifiedMatchingOpps.length} Radar opportunity(ies) marked Verified Eligible after checking official rules.`,
      actionLabel: 'Scholarship & Aid Research',
      actionSection: 'extracurricular_radar',
      actionRadarTab: 'radar',
    });
    evidenceAvailable.push(`${verifiedMatchingOpps.length} verified-eligible scholarship record(s) in Opportunity Radar`);
  } else if (matchingRadarOpps.length > 0) {
    requirementItems.push({
      key: 'scholarship_aid',
      label: 'Scholarship & Financial Aid Verification',
      status: 'In progress',
      detail: `${university.financialAidPolicy} (${potentiallyEligibleScholarships.length} institutional scholarship(s) listed).`,
      evidenceNote: `${matchingRadarOpps.length} scholarship(s) saved in Radar, awaiting official nationality/deadline eligibility verification.`,
      actionLabel: 'Scholarship & Aid Research',
      actionSection: 'extracurricular_radar',
      actionRadarTab: 'radar',
    });
    improvements.push('Verify official nationality, age, and deadline rules for your saved scholarships in Opportunity Radar.');
  } else {
    missing.push({
      label: 'Scholarship & Financial Aid Plan',
      detail: `Financial aid marked as required. Policy: ${university.financialAidPolicy}`,
    });
    requirementItems.push({
      key: 'scholarship_aid',
      label: 'Scholarship & Financial Aid Verification',
      status: 'Needs further review',
      detail: `${university.financialAidPolicy} (${potentiallyEligibleScholarships.length} institutional scholarship(s) listed).`,
      evidenceNote: 'No scholarships saved or eligibility-checked in Opportunity Radar yet.',
      actionLabel: 'Scholarship & Aid Research',
      actionSection: 'extracurricular_radar',
      actionRadarTab: 'radar',
    });
    evidenceStillNeeded.push('Verified scholarship or financial aid eligibility check for international applicants');
    nextActions.push(`Save and verify scholarships for ${university.name} in Opportunity Radar.`);
  }

  // 10. Documented Institutional Research Notes (visiting a page ≠ completed research!)
  const uniNotes = notes.filter((n) => n.universityId === university.id);
  const verifiedUniNotes = uniNotes.filter((n) => Boolean(n.sourceUrl?.trim()));
  if (uniNotes.length > 0) {
    evidenceAvailable.push(`${uniNotes.length} documented research note(s) for ${university.name}`);
    requirementItems.push({
      key: 'institutional_research',
      label: 'Personal University Research Notes',
      status:
        verifiedUniNotes.length > 0
          ? 'Satisfied with verified evidence'
          : 'Recorded but not verified',
      detail: `${uniNotes.length} research note(s) saved for ${university.name} (${verifiedUniNotes.length} with source URL).`,
      actionLabel: 'Add Note in Level 2',
      actionSection: 'journals_library',
    });
  } else {
    improvements.push(
      `No personal research notes saved for ${university.name} yet (viewing a profile does not count as completed research).`
    );
    requirementItems.push({
      key: 'institutional_research',
      label: 'Personal University Research Notes',
      status: 'Missing',
      detail: `Viewing ${university.name}'s profile never counts as completed research. Record at least one source-cited research note.`,
      actionLabel: 'Log Research Note',
      actionSection: 'journals_library',
    });
    nextActions.push(
      `Log a verified research note on ${university.name}'s CS curriculum, deadlines, or financial aid.`
    );
  }

  // Explicit numerator / denominator calculation (excludes 'Not required', never counts unknowns as satisfied)
  const applicableItems = requirementItems.filter((item) => item.status !== 'Not required');
  const completedCount = applicableItems.filter(
    (item) =>
      item.status === 'Satisfied with verified evidence' ||
      item.status === 'Recorded but not verified'
  ).length;
  const verifiedCount = applicableItems.filter(
    (item) => item.status === 'Satisfied with verified evidence'
  ).length;
  const unknownCount = applicableItems.filter(
    (item) => item.status === 'Missing' || item.status === 'Needs further review'
  ).length;

  const hasAnyProfileScore = Boolean(
    profile.reportedGpa.trim() ||
      profile.satScore !== null ||
      (profile.actScore ?? null) !== null ||
      profile.ieltsScore !== null ||
      (profile.toeflScore ?? null) !== null ||
      profile.detScore !== null ||
      (profile.germanLevel ?? '').trim() ||
      (profile.hskLevel ?? '').trim()
  );

  // Strictly separate 6 concepts: Eligibility, Application Readiness, Evidence Strength, Academic Performance, Admission Uncertainty, Scholarship Eligibility
  const eligibilityStatus: UniversityPersonalAssessment['eligibilityStatus'] = !hasAnyProfileScore
    ? 'Insufficient Data to Verify'
    : missing.length === 0
    ? 'Core Criteria Met (Unverified)'
    : 'Missing Required Criteria';

  const evidenceStrengthLabel: UniversityPersonalAssessment['evidenceStrengthLabel'] =
    evidenceAvailable.length === 0
      ? 'No Evidence Recorded'
      : evidenceAvailable.length <= 2
      ? 'Early Evidence'
      : evidenceAvailable.length <= 4
      ? 'Developing Evidence'
      : 'Substantiated Evidence';

  const readinessSummary = `${completedCount} / ${applicableItems.length} applicable requirements recorded (${verifiedCount} verified · ${unknownCount} missing/unreviewed)`;
  const readinessFormulaNote = `Formula: (${completedCount} recorded or verified ÷ ${applicableItems.length} applicable requirements). ${unknownCount} missing/unreviewed item(s) are explicitly excluded from the numerator and never treated as satisfied.`;

  // Separate Academic Performance summary (never conflated with readiness or admission odds)
  const academicParts: string[] = [];
  if (profile.reportedGpa.trim()) {
    academicParts.push(
      `GPA ${profile.reportedGpa}/${profile.gpaScale} (${profile.gpaVerified ? 'verified' : 'unverified'})`
    );
  }
  if (profile.satScore !== null) {
    academicParts.push(`SAT ${profile.satScore} (${profile.satVerified ? 'official' : 'self-reported'})`);
  }
  if (profile.actScore !== undefined && profile.actScore !== null) {
    academicParts.push(`ACT ${profile.actScore} (${profile.actVerified ? 'official' : 'self-reported'})`);
  }
  if (profile.ieltsScore !== null) {
    academicParts.push(`IELTS ${profile.ieltsScore}`);
  } else if (profile.toeflScore !== undefined && profile.toeflScore !== null) {
    academicParts.push(`TOEFL ${profile.toeflScore}`);
  } else if (profile.detScore !== null) {
    academicParts.push(`DET ${profile.detScore}`);
  }
  const academicPerformanceSummary =
    academicParts.length > 0
      ? `${academicParts.join(' · ')} (kept strictly separate from admission probability).`
      : 'No academic grades or official scores entered yet — enter your real academic record in Profile.';

  // Separate Scholarship Eligibility summary
  const scholarshipEligibilitySummary = !profile.financialAidNeeded
    ? `Financial aid not flagged as required; ${potentiallyEligibleScholarships.length} institutional scholarship(s) still available for review.`
    : verifiedMatchingOpps.length > 0
    ? `${verifiedMatchingOpps.length} scholarship(s) verified eligible in Radar · ${potentiallyEligibleScholarships.length} institutional award(s) published (${university.aidTier ?? 'see policy'}).`
    : `${potentiallyEligibleScholarships.length} institutional international scholarship(s) listed (${university.aidTier ?? 'check official policy'}) — eligibility must be verified directly on official portals.`;

  // Important deadlines and warnings
  const deadlineWarnings: string[] = [];
  for (const dl of university.deadlines) {
    deadlineWarnings.push(
      `${dl.label}: ${dl.value} (Cycle ${dl.applicationCycle ?? university.applicationCycle ?? 'Annual'} · Verify on ${dl.sourceName})`
    );
  }
  if (profile.reportedGpa.trim() && !profile.gpaVerified) {
    deadlineWarnings.push(
      profile.transcriptFileRef?.trim()
        ? `Transcript "${profile.transcriptFileRef}" is uploaded locally but NOT verified as an official school transcript.`
        : 'Reported GPA is self-reported and has no verified official transcript attached.'
    );
  }
  if (
    (profile.satScore !== null && !profile.satVerified) ||
    ((profile.actScore ?? null) !== null && !profile.actVerified)
  ) {
    deadlineWarnings.push(
      'Standardized test score is self-reported — confirm official score report delivery deadlines before applying.'
    );
  }
  for (const w of ecWarnings) {
    deadlineWarnings.push(`[Extracurricular Check · ${w.code}] ${w.message}`);
  }
  deadlineWarnings.push(
    `Annual verification notice: Confirm ${university.name}'s current-cycle fees, language minimums, and deadline dates directly at ${university.officialAdmissionsUrl}.`
  );

  const savedOpportunitiesCount = matchingRadarOpps.length;
  const practiceAssessmentsCount = countDomainPractice([
    'SAT',
    'ACT',
    'IELTS',
    'TOEFL',
    'DET',
    'HSK',
    'German',
    'Entrance Exam',
    'Mathematics',
  ]);

  return {
    universityId: university.id,
    universityName: university.name,
    eligibilityStatus,
    readinessSummary,
    readinessCompletedCount: completedCount,
    readinessApplicableCount: applicableItems.length,
    readinessUnknownCount: unknownCount,
    readinessFormulaNote,
    evidenceStrengthLabel,
    academicPerformanceSummary,
    scholarshipEligibilitySummary,
    admissionUncertaintyNotice:
      'Admission decisions at selective universities depend on applicant pools, institutional priorities, and qualitative review. This platform never generates admission probabilities or claims that test/essay metrics predict admission.',
    requirementItems,
    requirementsSatisfied: satisfied,
    requirementsMissing: missing,
    areasNeedingImprovement: improvements,
    evidenceAvailable,
    evidenceStillNeeded,
    recommendedNextActions: nextActions,
    deadlineWarnings,
    potentiallyEligibleScholarships,
    savedOpportunitiesCount,
    practiceAssessmentsCount,
  };
}

/* ============================================================================
 * STAGE 5.1 — RESEARCH-FIT CLASSIFICATION (3 TRANSPARENT GROUPS)
 * Strictly evaluates published eligibility criteria vs. recorded student profile.
 * NEVER computes admission probabilities or acceptance likelihoods.
 * ========================================================================== */

export function classifyUniversityResearchFit(params: {
  university: UniversityProfile;
  profile: StudentAcademicProfile;
}): UniversityResearchFitResult {
  const { university, profile } = params;
  const reasons: string[] = [];
  const missingDataFlags: string[] = [];
  let majorGapCount = 0;
  let conditionalGapCount = 0;
  let metCriteriaCount = 0;

  const nonPracticeCourseCount = (profile.courses ?? []).filter(
    (c) => c.evidenceType !== 'practice_assessment'
  ).length;
  const hasAnyProfileData = Boolean(
    profile.reportedGpa.trim() ||
      nonPracticeCourseCount > 0 ||
      profile.secondaryQualification?.trim() ||
      profile.satScore !== null ||
      (profile.actScore ?? null) !== null ||
      profile.ieltsScore !== null ||
      (profile.toeflScore ?? null) !== null ||
      profile.detScore !== null ||
      (profile.germanLevel ?? '').trim() ||
      (profile.hskLevel ?? '').trim()
  );

  // 1. Academic GPA & Educational System check
  if (profile.reportedGpa.trim() && profile.gpaEvidenceType !== 'practice_assessment') {
    metCriteriaCount += 1;
    const sysText =
      [profile.countryOfStudy?.trim(), profile.educationalSystem?.trim() || profile.curriculumType?.trim()]
        .filter(Boolean)
        .join(' · ') || 'curriculum unspecified';
    reasons.push(
      `Recorded GPA (${profile.reportedGpa}/${profile.gpaScale}) available for comparison (${sysText}${
        nonPracticeCourseCount > 0 ? ` · ${nonPracticeCourseCount} courses` : ''
      }).`
    );
  } else {
    conditionalGapCount += 1;
    missingDataFlags.push('GPA / secondary curriculum not recorded');
  }

  // 2. Teaching language eligibility check
  if (university.teachingLanguage === 'German') {
    const g = (profile.germanLevel ?? '').trim().toUpperCase();
    if (g.includes('C1') || g.includes('C2') || g.includes('TESTDAF') || g.includes('DSH')) {
      metCriteriaCount += 1;
      reasons.push(`Recorded German proficiency (${profile.germanLevel}) aligns with German-taught program requirement.`);
    } else {
      majorGapCount += 1;
      reasons.push(
        `Primary CS degree is taught in German (${university.germanRequiredLevel ?? 'TestDaF 4x4 / DSH-2 / C1'}), and no matching German C1 certificate is recorded.`
      );
    }
  } else if (university.teachingLanguage === 'Chinese') {
    const h = (profile.hskLevel ?? '').trim().toUpperCase();
    if (h.includes('HSK 5') || h.includes('HSK5') || h.includes('HSK 6') || h.includes('HSK6')) {
      metCriteriaCount += 1;
      reasons.push(`Recorded HSK proficiency (${profile.hskLevel}) aligns with Chinese-taught CS requirement.`);
    } else {
      majorGapCount += 1;
      reasons.push(
        `Chinese-taught CS track requires ${university.hskRequiredLevel ?? 'HSK Level 5'}; no qualifying HSK level is recorded yet.`
      );
    }
  } else if (university.teachingLanguage === 'French') {
    majorGapCount += 1;
    reasons.push(`French-taught instruction requires verified French proficiency (B2/C1); check English-taught alternatives if applicable.`);
  } else if (university.teachingLanguage === 'Italian') {
    majorGapCount += 1;
    reasons.push(`Italian-taught BSc instruction requires verified Italian proficiency (typically B1/B2) plus TOLC-I entrance exam; check English-taught alternatives if applicable.`);
  } else {
    // English or Bilingual (with English-taught option)
    const hasIelts = profile.ieltsScore !== null;
    const hasToefl = profile.toeflScore !== undefined && profile.toeflScore !== null;
    const hasDet = profile.detScore !== null;

    const meetsIelts = hasIelts && (university.ieltsMinScore === undefined || profile.ieltsScore! >= university.ieltsMinScore);
    const meetsToefl = hasToefl && (university.toeflMinScore === undefined || profile.toeflScore! >= university.toeflMinScore);
    const meetsDet = hasDet && university.detMinScore !== undefined && profile.detScore! >= university.detMinScore;

    if (meetsIelts || meetsToefl || meetsDet) {
      metCriteriaCount += 1;
      reasons.push('Recorded English proficiency meets the published minimum threshold.');
    } else if (hasIelts || hasToefl || hasDet) {
      const belowIelts = hasIelts && university.ieltsMinScore !== undefined && profile.ieltsScore! < university.ieltsMinScore;
      const belowToefl = hasToefl && university.toeflMinScore !== undefined && profile.toeflScore! < university.toeflMinScore;
      const belowDet = hasDet && university.detMinScore !== undefined && profile.detScore! < university.detMinScore;
      if (belowIelts || belowToefl || belowDet) {
        majorGapCount += 1;
        reasons.push(
          `Recorded English score is currently below the published minimum (${university.ieltsMinScore ? `IELTS ${university.ieltsMinScore}` : 'see language policy'}).`
        );
      } else {
        conditionalGapCount += 1;
        reasons.push('English test type recorded may not be accepted by this institution; verify accepted exams (IELTS/TOEFL/DET).');
      }
    } else {
      conditionalGapCount += 1;
      missingDataFlags.push('English proficiency score not recorded');
    }
  }

  // 3. Standardized testing & entrance exams
  const requiresSat =
    university.testingCategory === 'SAT/ACT Required' ||
    university.testingPolicy.toLowerCase().includes('sat or act required');
  if (requiresSat) {
    if (profile.satScore !== null || (profile.actScore ?? null) !== null) {
      metCriteriaCount += 1;
      reasons.push(
        `Standardized test score recorded (${profile.satScore !== null ? `SAT ${profile.satScore}` : `ACT ${profile.actScore}`}) for a test-required institution.`
      );
    } else {
      majorGapCount += 1;
      reasons.push('Published policy requires SAT or ACT, and no SAT/ACT score is currently recorded in your profile.');
    }
  } else if (university.entranceExamName) {
    conditionalGapCount += 1;
    reasons.push(`Requires subject entrance exam or credential verification (${university.entranceExamName}).`);
  } else {
    metCriteriaCount += 1;
    reasons.push('Test-optional or curriculum-based admission route (no mandatory SAT/ACT barrier).');
  }

  // 4. Financial aid alignment check (flagging funding constraints transparently without hiding the university)
  if (profile.financialAidNeeded && university.aidTier === 'Limited International Aid' && university.tuitionTier === 'High ($25k+/yr)') {
    majorGapCount += 1;
    reasons.push('You indicated financial aid is needed, while this university publishes high international tuition with limited institutional aid.');
  } else if (profile.financialAidNeeded && (university.aidTier === 'Need-Blind / Full Need' || university.tuitionTier === 'No / Low (<$5k/yr)')) {
    reasons.push(
      university.aidTier === 'Need-Blind / Full Need'
        ? 'Publishes need-blind or full-need international financial aid policy.'
        : 'Publishes low or no public tuition fees for undergraduate study (verify living cost and semester fees).'
    );
  }

  let tier: ResearchFitTier;
  let tierLabel: string;
  let shortLabel: string;

  if (majorGapCount > 0) {
    tier = 'major_gaps';
    tierLabel = '3. Major Eligibility Gaps or Currently Unsuitable Routes';
    shortLabel = 'Major Eligibility Gaps';
  } else if (hasAnyProfileData && conditionalGapCount === 0 && metCriteriaCount >= 3) {
    tier = 'stronger_fit';
    tierLabel = '1. Stronger Apparent Eligibility Fit';
    shortLabel = 'Stronger Apparent Fit';
  } else {
    tier = 'possible_conditional';
    tierLabel = '2. Possible or Conditional Eligibility Fit';
    shortLabel = 'Possible / Conditional Fit';
    if (!hasAnyProfileData) {
      reasons.unshift('No academic scores recorded in your Student Profile yet — categorized as conditional until you enter GPA and test records.');
    }
  }

  return {
    universityId: university.id,
    tier,
    tierLabel,
    shortLabel,
    reasons,
    missingDataFlags,
    cautionNotice:
      'Research-fit category based on recorded eligibility criteria only — NOT an admission probability or acceptance guarantee.',
  };
}

/* ============================================================================
 * VISUAL COMPATIBILITY AGGREGATORS (PART 13)
 * Pure data transformations strictly from stored completed records.
 * ========================================================================== */

export interface DonutSlice {
  categoryId: string;
  label: string;
  color: string;
  minutes: number;
  count: number;
  percentage: number;
}

export function computeSubjectFocusDonut(
  activities: ActivityRecord[],
  categories: MatrixCategoryItem[]
): DonutSlice[] {
  const completed = activities.filter((a) => isSubstantiatedCompletion(a.status));
  const byCat = new Map<string, { minutes: number; count: number }>();

  for (const a of completed) {
    const prev = byCat.get(a.categoryId) ?? { minutes: 0, count: 0 };
    byCat.set(a.categoryId, {
      minutes: prev.minutes + (a.durationMinutes ?? 0),
      count: prev.count + 1,
    });
  }

  const totalMinutes = Array.from(byCat.values()).reduce((s, v) => s + v.minutes, 0);
  const totalCount = Array.from(byCat.values()).reduce((s, v) => s + v.count, 0);

  if (totalCount === 0) return [];

  const catLookup = new Map(categories.map((c) => [c.id, c]));
  const slices: DonutSlice[] = [];

  for (const [catId, stats] of byCat.entries()) {
    const cat = catLookup.get(catId);
    const basis = totalMinutes > 0 ? stats.minutes / totalMinutes : stats.count / totalCount;
    slices.push({
      categoryId: catId,
      label: cat?.shortLabel ?? catId,
      color: cat?.color ?? '#64748B',
      minutes: stats.minutes,
      count: stats.count,
      percentage: Number((basis * 100).toFixed(1)),
    });
  }

  return slices.sort((a, b) => b.percentage - a.percentage);
}

export interface DailyBarPoint {
  date: string; // YYYY-MM-DD
  weekday: string;
  completedMinutes: number;
  completedCount: number;
  plannedCount: number;
}

export function computeLast7DaysBars(activities: ActivityRecord[]): DailyBarPoint[] {
  const days: DailyBarPoint[] = [];
  const today = new Date();
  const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const dayActivities = activities.filter((a) => a.activityDate === iso);
    const completed = dayActivities.filter((a) => isSubstantiatedCompletion(a.status));
    const planned = dayActivities.filter((a) => a.status === 'planned');

    days.push({
      date: iso,
      weekday: weekdayNames[d.getDay()],
      completedMinutes: completed.reduce((s, a) => s + (a.durationMinutes ?? 0), 0),
      completedCount: completed.length,
      plannedCount: planned.length,
    });
  }

  return days;
}

export interface HeatmapCell {
  date: string;
  completedCount: number;
  completedMinutes: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export function computeActivityHeatmap(
  activities: ActivityRecord[],
  totalDays: number = 84
): HeatmapCell[] {
  const completed = activities.filter((a) => isSubstantiatedCompletion(a.status));
  const map = new Map<string, { count: number; minutes: number }>();

  for (const a of completed) {
    const prev = map.get(a.activityDate) ?? { count: 0, minutes: 0 };
    map.set(a.activityDate, {
      count: prev.count + 1,
      minutes: prev.minutes + (a.durationMinutes ?? 0),
    });
  }

  const cells: HeatmapCell[] = [];
  const today = new Date();

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const entry = map.get(iso) ?? { count: 0, minutes: 0 };
    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (entry.count > 0 || entry.minutes > 0) {
      if (entry.minutes >= 180 || entry.count >= 4) intensity = 4;
      else if (entry.minutes >= 90 || entry.count >= 3) intensity = 3;
      else if (entry.minutes >= 30 || entry.count >= 2) intensity = 2;
      else intensity = 1;
    }
    cells.push({
      date: iso,
      completedCount: entry.count,
      completedMinutes: entry.minutes,
      intensity,
    });
  }

  return cells;
}

/* ============================================================================
 * STAGE 1B — CONNECTED ANALYTICS & ACTIVITY VISUALIZATION AGGREGATORS
 * Strict Evidence-First Rules:
 * - Planned, Started, and Attempted NEVER count as completed minutes or completions.
 * - Empty or insufficient datasets return null / empty arrays rather than fake numbers.
 * ========================================================================== */

export type AnalyticsTimeframe = 'daily' | 'weekly' | 'monthly' | 'all';

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTimeframeBounds(
  timeframe: AnalyticsTimeframe,
  referenceDateStr?: string
): { startDate: string | null; endDate: string | null; label: string } {
  const ref = referenceDateStr ? new Date(`${referenceDateStr}T12:00:00`) : new Date();
  const refIso = toLocalIsoDate(ref);

  if (timeframe === 'daily') {
    return { startDate: refIso, endDate: refIso, label: refIso };
  }
  if (timeframe === 'weekly') {
    const start = new Date(ref);
    start.setDate(ref.getDate() - 6);
    const startIso = toLocalIsoDate(start);
    return { startDate: startIso, endDate: refIso, label: `${startIso} to ${refIso}` };
  }
  if (timeframe === 'monthly') {
    const start = new Date(ref.getFullYear(), ref.getMonth(), 1);
    const end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
    const startIso = toLocalIsoDate(start);
    const endIso = toLocalIsoDate(end);
    return { startDate: startIso, endDate: endIso, label: `${startIso} to ${endIso}` };
  }
  return { startDate: null, endDate: null, label: 'All Recorded Dates' };
}

export function filterActivitiesByTimeframe(
  activities: ActivityRecord[],
  timeframe: AnalyticsTimeframe,
  referenceDateStr?: string
): ActivityRecord[] {
  if (timeframe === 'all') return activities;
  const { startDate, endDate } = getTimeframeBounds(timeframe, referenceDateStr);
  return activities.filter((a) => {
    if (!a.activityDate) return false;
    if (startDate && a.activityDate < startDate) return false;
    if (endDate && a.activityDate > endDate) return false;
    return true;
  });
}

export interface SubjectFocusDonutSlice extends DonutSlice {
  fullLabel: string;
  recordIds: string[];
}

export interface SubjectFocusDonutReport {
  timeframe: AnalyticsTimeframe;
  slices: SubjectFocusDonutSlice[];
  totalMinutes: number;
  totalCompletedCount: number;
  dateRange: string | null;
  activeDaysCount: number;
  avgMinutesPerActiveDay: number | null;
}

export function computeSubjectFocusDonutFiltered(
  activities: ActivityRecord[],
  categories: MatrixCategoryItem[],
  timeframe: AnalyticsTimeframe = 'all',
  referenceDateStr?: string
): SubjectFocusDonutReport {
  const scoped = filterActivitiesByTimeframe(activities, timeframe, referenceDateStr);
  const completed = scoped.filter((a) => isSubstantiatedCompletion(a.status));

  if (completed.length === 0) {
    return {
      timeframe,
      slices: [],
      totalMinutes: 0,
      totalCompletedCount: 0,
      dateRange: null,
      activeDaysCount: 0,
      avgMinutesPerActiveDay: null,
    };
  }

  const byCat = new Map<string, { minutes: number; count: number; recordIds: string[] }>();
  const activeDateSet = new Set<string>();

  for (const a of completed) {
    if (a.activityDate) activeDateSet.add(a.activityDate);
    const prev = byCat.get(a.categoryId) ?? { minutes: 0, count: 0, recordIds: [] };
    byCat.set(a.categoryId, {
      minutes: prev.minutes + (a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0),
      count: prev.count + 1,
      recordIds: [...prev.recordIds, a.id],
    });
  }

  const totalMinutes = Array.from(byCat.values()).reduce((s, v) => s + v.minutes, 0);
  const totalCount = completed.length;
  const catLookup = new Map(categories.map((c) => [c.id, c]));

  const slices: SubjectFocusDonutSlice[] = [];
  for (const [catId, stats] of byCat.entries()) {
    const cat = catLookup.get(catId);
    const basis = totalMinutes > 0 ? stats.minutes / totalMinutes : stats.count / totalCount;
    slices.push({
      categoryId: catId,
      label: cat?.shortLabel ?? catId,
      fullLabel: cat?.label ?? catId,
      color: cat?.color ?? '#8168A8',
      minutes: stats.minutes,
      count: stats.count,
      percentage: Number((basis * 100).toFixed(1)),
      recordIds: stats.recordIds,
    });
  }

  const activeDaysCount = activeDateSet.size;
  const avgMinutesPerActiveDay =
    totalMinutes > 0 && activeDaysCount > 0 ? Math.round(totalMinutes / activeDaysCount) : null;

  return {
    timeframe,
    slices: slices.sort((a, b) => b.percentage - a.percentage),
    totalMinutes,
    totalCompletedCount: totalCount,
    dateRange: formatDateRange(Array.from(activeDateSet)),
    activeDaysCount,
    avgMinutesPerActiveDay,
  };
}

export interface WeeklyBarSegment {
  categoryId: string;
  label: string;
  color: string;
  minutes: number;
  count: number;
}

export interface WeeklySegmentedBar {
  weekKey: 'W1' | 'W2' | 'W3' | 'W4' | 'W5';
  startDate: string;
  endDate: string;
  dateRangeLabel: string;
  totalMinutes: number;
  completedCount: number;
  plannedCount: number;
  attemptedCount: number;
  segments: WeeklyBarSegment[];
  records: ActivityRecord[];
}

/**
 * Computes W1, W2, W3, W4, and W5 (when the month has >28 days) segmented vertical bars
 * strictly from stored records in the specified calendar month.
 */
export function computeWeeklySegmentedBars(
  activities: ActivityRecord[],
  categories: MatrixCategoryItem[],
  year: number,
  monthZeroIndexed: number
): WeeklySegmentedBar[] {
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const catLookup = new Map(categories.map((c) => [c.id, c]));

  const ranges: { key: WeeklySegmentedBar['weekKey']; startDay: number; endDay: number }[] = [
    { key: 'W1', startDay: 1, endDay: Math.min(7, daysInMonth) },
    { key: 'W2', startDay: 8, endDay: Math.min(14, daysInMonth) },
    { key: 'W3', startDay: 15, endDay: Math.min(21, daysInMonth) },
    { key: 'W4', startDay: 22, endDay: Math.min(28, daysInMonth) },
  ];
  if (daysInMonth > 28) {
    ranges.push({ key: 'W5', startDay: 29, endDay: daysInMonth });
  }

  const mm = String(monthZeroIndexed + 1).padStart(2, '0');

  return ranges.map((r) => {
    const startDate = `${year}-${mm}-${String(r.startDay).padStart(2, '0')}`;
    const endDate = `${year}-${mm}-${String(r.endDay).padStart(2, '0')}`;
    const weekRecords = activities.filter(
      (a) => a.activityDate >= startDate && a.activityDate <= endDate
    );

    const completed = weekRecords.filter((a) => isSubstantiatedCompletion(a.status));
    const plannedCount = weekRecords.filter((a) => a.status === 'planned').length;
    const attemptedCount = weekRecords.filter(
      (a) => a.status === 'started' || a.status === 'attempted'
    ).length;

    const segMap = new Map<string, { minutes: number; count: number }>();
    for (const a of completed) {
      const prev = segMap.get(a.categoryId) ?? { minutes: 0, count: 0 };
      segMap.set(a.categoryId, {
        minutes: prev.minutes + (a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0),
        count: prev.count + 1,
      });
    }

    const segments: WeeklyBarSegment[] = Array.from(segMap.entries())
      .map(([catId, stat]) => {
        const cat = catLookup.get(catId);
        return {
          categoryId: catId,
          label: cat?.shortLabel ?? catId,
          color: cat?.color ?? '#8168A8',
          minutes: stat.minutes,
          count: stat.count,
        };
      })
      .sort((a, b) => b.minutes - a.minutes || b.count - a.count);

    const totalMinutes = segments.reduce((s, seg) => s + seg.minutes, 0);

    return {
      weekKey: r.key,
      startDate,
      endDate,
      dateRangeLabel: `${mm}/${String(r.startDay).padStart(2, '0')}–${String(r.endDay).padStart(2, '0')}`,
      totalMinutes,
      completedCount: completed.length,
      plannedCount,
      attemptedCount,
      segments,
      records: weekRecords.sort((a, b) => b.activityDate.localeCompare(a.activityDate)),
    };
  });
}

export interface RichHeatmapCell {
  date: string;
  dayOfMonth: number;
  weekdayShort: string;
  completedCount: number;
  inProgressCount: number;
  plannedCount: number;
  completedMinutes: number;
  intensity: 0 | 1 | 2 | 3 | 4;
  dominantCategoryId: string | null;
  dominantCategoryLabel: string | null;
  dominantColor: string | null;
  categoriesInvolved: { id: string; label: string; color: string; minutes: number; count: number }[];
  records: ActivityRecord[];
}

export function computeRichActivityHeatmap(
  activities: ActivityRecord[],
  categories: MatrixCategoryItem[],
  totalDays: number = 42,
  categoryFilterId: string = 'all',
  referenceDateStr?: string
): RichHeatmapCell[] {
  const catLookup = new Map(categories.map((c) => [c.id, c]));
  const scoped =
    categoryFilterId === 'all'
      ? activities
      : activities.filter((a) => a.categoryId === categoryFilterId);

  const byDate = new Map<string, ActivityRecord[]>();
  for (const a of scoped) {
    const list = byDate.get(a.activityDate) ?? [];
    list.push(a);
    byDate.set(a.activityDate, list);
  }

  const ref = referenceDateStr ? new Date(`${referenceDateStr}T12:00:00`) : new Date();
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const cells: RichHeatmapCell[] = [];

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(ref);
    d.setDate(ref.getDate() - i);
    const iso = toLocalIsoDate(d);
    const records = byDate.get(iso) ?? [];

    const completed = records.filter((a) => isSubstantiatedCompletion(a.status));
    const plannedCount = records.filter((a) => a.status === 'planned').length;
    const inProgressCount = records.filter(
      (a) => a.status === 'started' || a.status === 'attempted'
    ).length;

    const catStats = new Map<string, { minutes: number; count: number }>();
    let completedMinutes = 0;

    for (const a of completed) {
      const mins = a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0;
      completedMinutes += mins;
      const prev = catStats.get(a.categoryId) ?? { minutes: 0, count: 0 };
      catStats.set(a.categoryId, { minutes: prev.minutes + mins, count: prev.count + 1 });
    }

    const categoriesInvolved = Array.from(catStats.entries())
      .map(([id, s]) => {
        const cat = catLookup.get(id);
        return {
          id,
          label: cat?.shortLabel ?? id,
          color: cat?.color ?? '#8168A8',
          minutes: s.minutes,
          count: s.count,
        };
      })
      .sort((a, b) => b.minutes - a.minutes || b.count - a.count);

    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (completed.length > 0 || completedMinutes > 0) {
      if (completedMinutes >= 180 || completed.length >= 4) intensity = 4;
      else if (completedMinutes >= 90 || completed.length >= 3) intensity = 3;
      else if (completedMinutes >= 30 || completed.length >= 2) intensity = 2;
      else intensity = 1;
    }

    const top = categoriesInvolved[0] ?? null;
    cells.push({
      date: iso,
      dayOfMonth: d.getDate(),
      weekdayShort: weekdays[d.getDay()],
      completedCount: completed.length,
      inProgressCount,
      plannedCount,
      completedMinutes,
      intensity,
      dominantCategoryId: top?.id ?? null,
      dominantCategoryLabel: top?.label ?? null,
      dominantColor: top?.color ?? null,
      categoriesInvolved,
      records,
    });
  }

  return cells;
}

export interface MatrixCategoryAnalytics {
  category: MatrixCategoryItem;
  plannedCount: number;
  startedCount: number;
  attemptedCount: number;
  completedCount: number;
  verifiedMinutes: number;
  unfinishedCount: number;
  records: ActivityRecord[];
}

export interface MatrixDashboardSummary {
  timeframe: AnalyticsTimeframe;
  dateRangeLabel: string;
  items: MatrixCategoryAnalytics[];
  totals: {
    planned: number;
    startedOrAttempted: number;
    completed: number;
    verifiedMinutes: number;
    unfinished: number;
  };
  recommendedNextFocus: {
    categoryId: string;
    label: string;
    color: string;
    reason: string;
  }[];
}

export function computeMatrixBreakdown(
  activities: ActivityRecord[],
  categories: MatrixCategoryItem[],
  timeframe: AnalyticsTimeframe = 'weekly',
  referenceDateStr?: string
): MatrixDashboardSummary {
  const scoped = filterActivitiesByTimeframe(activities, timeframe, referenceDateStr);
  const bounds = getTimeframeBounds(timeframe, referenceDateStr);

  const byCat = new Map<string, ActivityRecord[]>();
  for (const a of scoped) {
    const list = byCat.get(a.categoryId) ?? [];
    list.push(a);
    byCat.set(a.categoryId, list);
  }

  const items: MatrixCategoryAnalytics[] = categories.map((category) => {
    const records = (byCat.get(category.id) ?? []).sort((a, b) =>
      b.activityDate.localeCompare(a.activityDate)
    );
    const plannedCount = records.filter((r) => r.status === 'planned').length;
    const startedCount = records.filter((r) => r.status === 'started').length;
    const attemptedCount = records.filter((r) => r.status === 'attempted').length;
    const completed = records.filter((r) => isSubstantiatedCompletion(r.status));
    const verifiedMinutes = completed.reduce(
      (s, r) => s + (r.durationMinutes && r.durationMinutes > 0 ? r.durationMinutes : 0),
      0
    );

    return {
      category,
      plannedCount,
      startedCount,
      attemptedCount,
      completedCount: completed.length,
      verifiedMinutes,
      unfinishedCount: plannedCount + startedCount + attemptedCount,
      records,
    };
  });

  const totals = items.reduce(
    (acc, item) => ({
      planned: acc.planned + item.plannedCount,
      startedOrAttempted: acc.startedOrAttempted + item.startedCount + item.attemptedCount,
      completed: acc.completed + item.completedCount,
      verifiedMinutes: acc.verifiedMinutes + item.verifiedMinutes,
      unfinished: acc.unfinished + item.unfinishedCount,
    }),
    { planned: 0, startedOrAttempted: 0, completed: 0, verifiedMinutes: 0, unfinished: 0 }
  );

  // Deterministic, honest next-focus recommendations based strictly on unfinished items first,
  // then core categories with recorded unfinished gaps
  const recommendedNextFocus: MatrixDashboardSummary['recommendedNextFocus'] = [];
  const withInProgress = items
    .filter((i) => i.startedCount + i.attemptedCount > 0)
    .sort((a, b) => b.startedCount + b.attemptedCount - (a.startedCount + a.attemptedCount));
  for (const item of withInProgress.slice(0, 2)) {
    recommendedNextFocus.push({
      categoryId: item.category.id,
      label: item.category.label,
      color: item.category.color,
      reason: `${item.startedCount + item.attemptedCount} started/attempted record(s) awaiting completion`,
    });
  }

  const withPlanned = items
    .filter(
      (i) =>
        i.plannedCount > 0 && !recommendedNextFocus.some((r) => r.categoryId === i.category.id)
    )
    .sort((a, b) => b.plannedCount - a.plannedCount);
  for (const item of withPlanned.slice(0, Math.max(0, 3 - recommendedNextFocus.length))) {
    recommendedNextFocus.push({
      categoryId: item.category.id,
      label: item.category.label,
      color: item.category.color,
      reason: `${item.plannedCount} planned item(s) not yet executed (0% counted)`,
    });
  }

  return {
    timeframe,
    dateRangeLabel: bounds.label,
    items,
    totals,
    recommendedNextFocus,
  };
}

export interface TaskPerformanceSummary {
  timeframe: AnalyticsTimeframe;
  completedCount: number;
  inProgressCount: number;
  plannedCount: number;
  totalCount: number;
  verifiedMinutes: number;
  completionRatePct: number | null;
}

export function computeTaskPerformance(
  activities: ActivityRecord[],
  timeframe: AnalyticsTimeframe = 'weekly',
  referenceDateStr?: string
): TaskPerformanceSummary {
  const scoped = filterActivitiesByTimeframe(activities, timeframe, referenceDateStr);
  const completed = scoped.filter((a) => isSubstantiatedCompletion(a.status));
  const inProgress = scoped.filter((a) => a.status === 'started' || a.status === 'attempted');
  const planned = scoped.filter((a) => a.status === 'planned');
  const verifiedMinutes = completed.reduce(
    (s, a) => s + (a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0),
    0
  );
  const totalCount = scoped.length;
  const completionRatePct =
    totalCount > 0 ? Number(((completed.length / totalCount) * 100).toFixed(1)) : null;

  return {
    timeframe,
    completedCount: completed.length,
    inProgressCount: inProgress.length,
    plannedCount: planned.length,
    totalCount,
    verifiedMinutes,
    completionRatePct,
  };
}

/* ============================================================================
 * STAGE 4 — EVIDENCE-HONEST LEVEL PROGRESSION & VERIFIED ACHIEVEMENTS
 * Zero XP, zero percentage, and zero achievements are ever awarded for
 * uncompleted, planned, started, or attempted items.
 * ========================================================================== */
export interface LevelProgressionInfo {
  level: number | null;
  levelLabel: string;
  nextLevelLabel: string;
  totalXp: number;
  xpIntoLevel: number;
  xpPerLevel: number;
  xpToNextLevel: number;
  progressPct: number;
}

export function computeLevelProgression(totalXp: number): LevelProgressionInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const xpPerLevel = 250;
  if (safeXp === 0) {
    return {
      level: null,
      levelLabel: 'No data yet',
      nextLevelLabel: 'Level 1',
      totalXp: 0,
      xpIntoLevel: 0,
      xpPerLevel,
      xpToNextLevel: xpPerLevel,
      progressPct: 0,
    };
  }
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const xpIntoLevel = safeXp % xpPerLevel;
  const xpToNextLevel = xpPerLevel - xpIntoLevel;
  const progressPct = Math.round((xpIntoLevel / xpPerLevel) * 100);
  return {
    level,
    levelLabel: `Level ${level}`,
    nextLevelLabel: `Level ${level + 1}`,
    totalXp: safeXp,
    xpIntoLevel,
    xpPerLevel,
    xpToNextLevel,
    progressPct,
  };
}

export interface VerifiedAchievement {
  id: string;
  title: string;
  pillar: 'Cosmos Legacy' | 'Global Scholar' | 'Cross-Domain';
  criteriaLabel: string;
  currentCount: number;
  targetCount: number;
  unlocked: boolean;
  progressPct: number;
  evidenceLabel: string;
  targetSection:
    | 'focus_matrix'
    | 'exploration_hub'
    | 'essay_studio'
    | 'university_explorer'
    | 'learning_intelligence'
    | 'calendar';
}

export function evaluateVerifiedAchievements(params: {
  activities: ActivityRecord[];
  essays: EssayEntry[];
  journals: JournalEntry[];
  universityNotes: UniversityResearchNote[];
}): VerifiedAchievement[] {
  const progress = computeEvidenceProgress(params.activities);
  const verifiedFocusCount = params.activities.filter(
    (a) => isSubstantiatedCompletion(a.status) && (a.module === 'focus' || a.recordType === 'study_session')
  ).length;

  const verifiedScienceLogs = params.journals.filter(
    (j) =>
      isSubstantiatedCompletion(j.status) &&
      (j.section === 'exploration' || j.section === 'laboratory')
  ).length;

  const activeEssays = params.essays.filter((e) => !e.isTrashed);
  const essayMilestonesCount =
    activeEssays.reduce((sum, e) => sum + e.revisions.length, 0) +
    activeEssays.filter((e) => isSubstantiatedCompletion(e.status)).length;

  const verifiedNotesCount = params.universityNotes.length;

  const scoredAssessmentsCount = params.activities.filter(
    (a) =>
      isSubstantiatedCompletion(a.status) &&
      a.assessment &&
      a.assessment.totalQuestions > 0
  ).length;

  const streakDays = progress.longestStreakDays;

  const build = (
    id: string,
    title: string,
    pillar: VerifiedAchievement['pillar'],
    criteriaLabel: string,
    currentCount: number,
    targetCount: number,
    targetSection: VerifiedAchievement['targetSection'],
    unitLabel: string
  ): VerifiedAchievement => {
    const safeCurrent = Math.max(0, currentCount);
    const unlocked = safeCurrent >= targetCount;
    const progressPct = Math.min(100, Math.round((safeCurrent / targetCount) * 100));
    return {
      id,
      title,
      pillar,
      criteriaLabel,
      currentCount: safeCurrent,
      targetCount,
      unlocked,
      progressPct,
      evidenceLabel: unlocked
        ? `Unlocked · ${safeCurrent} ${unitLabel}`
        : `${safeCurrent} / ${targetCount} ${unitLabel}`,
      targetSection,
    };
  };

  return [
    build(
      'ach-focus-verified',
      'First Verified Focus Block',
      'Cross-Domain',
      'Complete at least 1 timed or verified study session',
      verifiedFocusCount,
      1,
      'focus_matrix',
      'verified session(s)'
    ),
    build(
      'ach-observatory-log',
      'Observatory Field Observer',
      'Cosmos Legacy',
      'Record at least 1 completed Exploration or Laboratory observation',
      verifiedScienceLogs,
      1,
      'exploration_hub',
      'science log(s)'
    ),
    build(
      'ach-essay-revision',
      'Essay Revision Archivist',
      'Global Scholar',
      'Save a revision snapshot or complete a verified essay draft',
      essayMilestonesCount,
      1,
      'essay_studio',
      'revision/completed draft(s)'
    ),
    build(
      'ach-university-note',
      'University Research Analyst',
      'Global Scholar',
      'Document at least 1 source-attributed university research note',
      verifiedNotesCount,
      1,
      'university_explorer',
      'research note(s)'
    ),
    build(
      'ach-scored-assessment',
      'Scored Assessment Tracker',
      'Global Scholar',
      'Log at least 1 scored SAT, IELTS, DET, or academic assessment',
      scoredAssessmentsCount,
      1,
      'learning_intelligence',
      'scored assessment(s)'
    ),
    build(
      'ach-three-day-streak',
      '3-Day Verified Rhythm',
      'Cross-Domain',
      'Reach a 3-day streak of genuinely completed activities',
      streakDays,
      3,
      'calendar',
      'verified streak day(s)'
    ),
  ];
}

/* ============================================================================
 * STAGE 5.4 — MY 12 LEARNING HOURS STUDY-TIME ANALYTICS & RADAR INTELLIGENCE
 * Strict Evidence Honesty:
 * - Planned, started, and attempted records NEVER count as completed study time.
 * - Empty categories or lenses honestly return hasData = false ("No data yet").
 * - Every chart total, comparison, and radar axis exposes exact underlying record IDs.
 * ========================================================================== */

export interface StudyTimeMonthPoint {
  monthKey: string; // YYYY-MM
  label: string; // e.g. "Dec 2026"
  shortLabel: string; // e.g. "Dec"
  completedMinutes: number;
  completedHours: number;
  sessionCount: number;
  plannedCount: number;
  recordIds: string[];
}

export interface StudyTimeSubjectRow {
  categoryId: string;
  order: number;
  label: string;
  shortLabel: string;
  domain: MatrixCategoryItem['domain'];
  color: string;
  completedMinutes: number;
  completedHours: number;
  pctOfTotal: number;
  sessionCount: number;
  plannedCount: number;
  inProgressCount: number;
  weeklyTargetMinutes: number;
  currentWeekMinutes: number;
  weeklyTargetPct: number | null;
  recordIds: string[];
}

export interface StudyTimeWeekComparison {
  currentWeekMinutes: number;
  previousWeekMinutes: number;
  deltaMinutes: number;
  deltaPct: number | null;
  currentWeekSessions: number;
  previousWeekSessions: number;
  currentRangeLabel: string;
  previousRangeLabel: string;
  currentRecordIds: string[];
  previousRecordIds: string[];
}

export interface StudyTimeSummary {
  hasData: boolean;
  totalCompletedMinutes: number;
  totalCompletedHours: number;
  completedSessionCount: number;
  plannedSessionCount: number;
  inProgressSessionCount: number;
  todayIso: string;
  todayCompletedMinutes: number;
  todayTargetMinutes: number; // 12 hours = 720 min
  todayTargetPct: number;
  activeDayCount: number;
  avgMinutesPerActiveDay: number | null;
  avgMinutesPerDayLast7: number | null;
  avgMinutesPerDayLast30: number | null;
  weekComparison: StudyTimeWeekComparison;
  monthlyHistory: StudyTimeMonthPoint[];
  subjectBreakdown: StudyTimeSubjectRow[];
  completedRecordIds: string[];
}

function addDaysIso(baseDate: Date, deltaDays: number): string {
  const d = new Date(baseDate.getTime());
  d.setDate(d.getDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function computeStudyTimeSummary(
  activities: ActivityRecord[],
  categories: MatrixCategoryItem[],
  referenceDateStr?: string
): StudyTimeSummary {
  const refDate = referenceDateStr ? new Date(`${referenceDateStr}T12:00:00`) : new Date();
  const todayIso = refDate.toISOString().slice(0, 10);

  const completedWithTime = activities.filter(
    (a) =>
      isSubstantiatedCompletion(a.status) &&
      typeof a.durationMinutes === 'number' &&
      a.durationMinutes > 0
  );
  const plannedSessions = activities.filter((a) => a.status === 'planned');
  const inProgressSessions = activities.filter(
    (a) => a.status === 'started' || a.status === 'attempted'
  );

  const totalCompletedMinutes = completedWithTime.reduce(
    (sum, a) => sum + (a.durationMinutes ?? 0),
    0
  );
  const totalCompletedHours = Number((totalCompletedMinutes / 60).toFixed(2));
  const completedRecordIds = completedWithTime.map((a) => a.id);

  // Today's verified study time toward the 12-hour study capacity scale
  const todayCompletedMinutes = completedWithTime
    .filter((a) => a.activityDate === todayIso)
    .reduce((sum, a) => sum + (a.durationMinutes ?? 0), 0);
  const todayTargetMinutes = 720; // 12 hours
  const todayTargetPct =
    todayCompletedMinutes > 0
      ? Math.min(100, Number(((todayCompletedMinutes / todayTargetMinutes) * 100).toFixed(1)))
      : 0;

  // Active study days & averages
  const activeDateSet = new Set(completedWithTime.map((a) => a.activityDate));
  const activeDayCount = activeDateSet.size;
  const avgMinutesPerActiveDay =
    activeDayCount > 0 ? Number((totalCompletedMinutes / activeDayCount).toFixed(1)) : null;

  // Week-by-week comparison (Last 7 days inclusive vs Prior 7 days)
  const currentWeekStart = addDaysIso(refDate, -6);
  const previousWeekStart = addDaysIso(refDate, -13);
  const previousWeekEnd = addDaysIso(refDate, -7);

  const currentWeekRecords = completedWithTime.filter(
    (a) => a.activityDate >= currentWeekStart && a.activityDate <= todayIso
  );
  const previousWeekRecords = completedWithTime.filter(
    (a) => a.activityDate >= previousWeekStart && a.activityDate <= previousWeekEnd
  );

  const currentWeekMinutes = currentWeekRecords.reduce((s, a) => s + (a.durationMinutes ?? 0), 0);
  const previousWeekMinutes = previousWeekRecords.reduce((s, a) => s + (a.durationMinutes ?? 0), 0);
  const deltaMinutes = currentWeekMinutes - previousWeekMinutes;
  const deltaPct =
    previousWeekMinutes > 0
      ? Number(((deltaMinutes / previousWeekMinutes) * 100).toFixed(1))
      : null;

  const avgMinutesPerDayLast7 =
    currentWeekMinutes > 0 ? Number((currentWeekMinutes / 7).toFixed(1)) : null;

  const last30Start = addDaysIso(refDate, -29);
  const last30Minutes = completedWithTime
    .filter((a) => a.activityDate >= last30Start && a.activityDate <= todayIso)
    .reduce((s, a) => s + (a.durationMinutes ?? 0), 0);
  const avgMinutesPerDayLast30 =
    last30Minutes > 0 ? Number((last30Minutes / 30).toFixed(1)) : null;

  // Monthly & Historical Comparison (Last 6 calendar months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyHistory: StudyTimeMonthPoint[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const mDate = new Date(refDate.getFullYear(), refDate.getMonth() - offset, 1);
    const y = mDate.getFullYear();
    const m = mDate.getMonth();
    const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
    const monthCompleted = completedWithTime.filter((a) => a.activityDate.startsWith(monthKey));
    const monthPlanned = plannedSessions.filter((a) => a.activityDate.startsWith(monthKey));
    const mins = monthCompleted.reduce((s, a) => s + (a.durationMinutes ?? 0), 0);

    monthlyHistory.push({
      monthKey,
      label: `${monthNames[m]} ${y}`,
      shortLabel: monthNames[m],
      completedMinutes: mins,
      completedHours: Number((mins / 60).toFixed(2)),
      sessionCount: monthCompleted.length,
      plannedCount: monthPlanned.length,
      recordIds: monthCompleted.map((a) => a.id),
    });
  }

  // Subject-specific hours, percentages, weekly target progress, and underlying records
  const subjectBreakdown: StudyTimeSubjectRow[] = categories
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((cat) => {
      const catCompleted = completedWithTime.filter((a) => a.categoryId === cat.id);
      const catPlanned = plannedSessions.filter((a) => a.categoryId === cat.id);
      const catInProgress = inProgressSessions.filter((a) => a.categoryId === cat.id);
      const mins = catCompleted.reduce((s, a) => s + (a.durationMinutes ?? 0), 0);
      const currentWkMins = catCompleted
        .filter((a) => a.activityDate >= currentWeekStart && a.activityDate <= todayIso)
        .reduce((s, a) => s + (a.durationMinutes ?? 0), 0);
      const weeklyTargetMinutes = cat.weeklyTargetMinutes ?? 120;
      const weeklyTargetPct =
        weeklyTargetMinutes > 0 && currentWkMins > 0
          ? Math.min(100, Number(((currentWkMins / weeklyTargetMinutes) * 100).toFixed(1)))
          : null;

      return {
        categoryId: cat.id,
        order: cat.order,
        label: cat.label,
        shortLabel: cat.shortLabel,
        domain: cat.domain,
        color: cat.color,
        completedMinutes: mins,
        completedHours: Number((mins / 60).toFixed(2)),
        pctOfTotal:
          totalCompletedMinutes > 0
            ? Number(((mins / totalCompletedMinutes) * 100).toFixed(1))
            : 0,
        sessionCount: catCompleted.length,
        plannedCount: catPlanned.length,
        inProgressCount: catInProgress.length,
        weeklyTargetMinutes,
        currentWeekMinutes: currentWkMins,
        weeklyTargetPct,
        recordIds: catCompleted.map((a) => a.id),
      };
    });

  return {
    hasData: completedWithTime.length > 0,
    totalCompletedMinutes,
    totalCompletedHours,
    completedSessionCount: completedWithTime.length,
    plannedSessionCount: plannedSessions.length,
    inProgressSessionCount: inProgressSessions.length,
    todayIso,
    todayCompletedMinutes,
    todayTargetMinutes,
    todayTargetPct,
    activeDayCount,
    avgMinutesPerActiveDay,
    avgMinutesPerDayLast7,
    avgMinutesPerDayLast30,
    weekComparison: {
      currentWeekMinutes,
      previousWeekMinutes,
      deltaMinutes,
      deltaPct,
      currentWeekSessions: currentWeekRecords.length,
      previousWeekSessions: previousWeekRecords.length,
      currentRangeLabel: `${currentWeekStart} – ${todayIso}`,
      previousRangeLabel: `${previousWeekStart} – ${previousWeekEnd}`,
      currentRecordIds: currentWeekRecords.map((a) => a.id),
      previousRecordIds: previousWeekRecords.map((a) => a.id),
    },
    monthlyHistory,
    subjectBreakdown,
    completedRecordIds,
  };
}

export type RadarDomainKey = 'academic' | 'scholar_extracurricular' | 'cosmos_reflection';

export interface EvidenceRadarAxis {
  id: string;
  label: string;
  shortLabel: string;
  score0to100: number;
  hasData: boolean;
  rawValueLabel: string;
  definition: string;
  formula: string;
  dateRange: string;
  recordCount: number;
  recordIds: string[];
  targetSection:
    | 'learning_hours'
    | 'learning_intelligence'
    | 'essay_studio'
    | 'university_explorer'
    | 'extracurricular_radar'
    | 'exploration_hub'
    | 'journals_library'
    | 'focus_matrix'
    | 'profile';
}

export interface EvidenceRadarDomainReport {
  domainKey: RadarDomainKey;
  title: string;
  subtitle: string;
  accentColor: string;
  hasAnyData: boolean;
  activeAxesCount: number;
  axes: EvidenceRadarAxis[];
}

export function computeMultidimensionalRadar(params: {
  activities: ActivityRecord[];
  essays: EssayEntry[];
  journals: JournalEntry[];
  universityNotes: UniversityResearchNote[];
  extracurriculars: ExtracurricularRecord[];
  opportunities: OpportunityRecord[];
  studentProfile: StudentAcademicProfile;
  referenceDateStr?: string;
}): Record<RadarDomainKey, EvidenceRadarDomainReport> {
  const refDate = params.referenceDateStr ? new Date(`${params.referenceDateStr}T12:00:00`) : new Date();
  const todayIso = refDate.toISOString().slice(0, 10);
  const start30Iso = addDaysIso(refDate, -29);
  const start14Iso = addDaysIso(refDate, -13);
  const range30 = `${start30Iso} – ${todayIso}`;
  const range14 = `${start14Iso} – ${todayIso}`;

  const completedAll = params.activities.filter((a) => isSubstantiatedCompletion(a.status));
  const completed30 = completedAll.filter(
    (a) => a.activityDate >= start30Iso && a.activityDate <= todayIso
  );
  const completed14 = completedAll.filter(
    (a) => a.activityDate >= start14Iso && a.activityDate <= todayIso
  );

  const sumMinutes = (list: ActivityRecord[]) =>
    list.reduce((s, a) => s + (a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0), 0);

  const scoredInDomains = (domains: AssessmentDomain[]) =>
    completedAll.filter(
      (a) => a.assessment && a.assessment.totalQuestions > 0 && domains.includes(a.assessment.domain)
    );

  const computeAccuracyPct = (list: ActivityRecord[]): number | null => {
    const totalQ = list.reduce((s, a) => s + (a.assessment?.totalQuestions ?? 0), 0);
    if (totalQ === 0) return null;
    const correctQ = list.reduce((s, a) => s + (a.assessment?.correctCount ?? 0), 0);
    return Math.round((correctQ / totalQ) * 100);
  };

  /* ---------------- 1. ACADEMIC SKILLS & STUDY EXECUTION ---------------- */
  const studyMins30 = sumMinutes(completed30);
  const studyTimeRecords30 = completed30.filter((a) => (a.durationMinutes ?? 0) > 0);
  const studyRhythmAxis: EvidenceRadarAxis = {
    id: 'acad-study-rhythm',
    label: '30-Day Study Volume',
    shortLabel: 'Study Vol.',
    score0to100: studyMins30 > 0 ? Math.min(100, Math.round((studyMins30 / 600) * 100)) : 0,
    hasData: studyMins30 > 0,
    rawValueLabel: studyMins30 > 0 ? `${(studyMins30 / 60).toFixed(1)} hrs (${studyMins30}m)` : 'No data yet',
    definition: 'Verified completed study duration recorded over the last 30 calendar days.',
    formula: 'min(100, round(verifiedMinutes30d / 600 min × 100)) · 10h = 100 benchmark',
    dateRange: range30,
    recordCount: studyTimeRecords30.length,
    recordIds: studyTimeRecords30.map((a) => a.id),
    targetSection: 'learning_hours',
  };

  const mathAssessments = scoredInDomains(['Mathematics', 'Computer Science', 'Science']);
  const mathAcc = computeAccuracyPct(mathAssessments);
  const mathSessions = completedAll.filter((a) => a.categoryId === 'm02');
  const mathMins = sumMinutes(mathSessions);
  const mathAxis: EvidenceRadarAxis = {
    id: 'acad-math-stem',
    label: 'Math & STEM Mastery',
    shortLabel: 'Math & STEM',
    score0to100:
      mathAcc !== null
        ? mathAcc
        : mathMins > 0
          ? Math.min(100, Math.round((mathMins / 180) * 100))
          : mathSessions.length > 0
            ? Math.min(100, mathSessions.length * 25)
            : 0,
    hasData: mathAcc !== null || mathSessions.length > 0,
    rawValueLabel:
      mathAcc !== null
        ? `${mathAcc}% accuracy (${mathAssessments.length} scored)`
        : mathMins > 0
          ? `${mathMins} min completed`
          : mathSessions.length > 0
            ? `${mathSessions.length} completed record(s)`
            : 'No data yet',
    definition: 'Scored STEM assessment accuracy when available, otherwise verified Mathematics Mastery time.',
    formula:
      mathAcc !== null
        ? 'sum(correct) / sum(totalQuestions) across scored Math/CS/Science assessments'
        : 'min(100, round(verifiedMathMinutes / 180 min × 100))',
    dateRange: 'All verified records',
    recordCount: mathAcc !== null ? mathAssessments.length : mathSessions.length,
    recordIds: (mathAcc !== null ? mathAssessments : mathSessions).map((a) => a.id),
    targetSection: 'learning_intelligence',
  };

  const activeEssays = params.essays.filter((e) => !e.isTrashed);
  const englishWritingSessions = completedAll.filter(
    (a) => a.categoryId === 'm03' || a.categoryId === 'm06'
  );
  const essayRevisionsCount = activeEssays.reduce((s, e) => s + e.revisions.length, 0);
  const englishWritingEvidenceCount = englishWritingSessions.length + essayRevisionsCount;
  const englishWritingAxis: EvidenceRadarAxis = {
    id: 'acad-english-writing',
    label: 'English & Writing Craft',
    shortLabel: 'English/Writing',
    score0to100:
      englishWritingEvidenceCount > 0
        ? Math.min(100, Math.round((englishWritingEvidenceCount / 6) * 100))
        : 0,
    hasData: englishWritingEvidenceCount > 0,
    rawValueLabel:
      englishWritingEvidenceCount > 0
        ? `${englishWritingSessions.length} session(s) · ${essayRevisionsCount} revision(s)`
        : 'No data yet',
    definition: 'Verified English & Essay Improvement records plus saved Essay Studio revision snapshots.',
    formula: 'min(100, round((verifiedEnglishEssayRecords + essayRevisions) / 6 × 100))',
    dateRange: 'All verified records',
    recordCount: englishWritingEvidenceCount,
    recordIds: englishWritingSessions.map((a) => a.id),
    targetSection: 'essay_studio',
  };

  const testPrepAssessments = scoredInDomains(['SAT', 'ACT', 'IELTS', 'TOEFL', 'DET', 'HSK', 'German']);
  const testPrepAcc = computeAccuracyPct(testPrepAssessments);
  const testPrepSessions = completedAll.filter((a) => a.categoryId === 'm04' || a.categoryId === 'm05');
  const testPrepMins = sumMinutes(testPrepSessions);
  const testPrepAxis: EvidenceRadarAxis = {
    id: 'acad-test-prep',
    label: 'Standardized Test Prep',
    shortLabel: 'Test Prep',
    score0to100:
      testPrepAcc !== null
        ? testPrepAcc
        : testPrepMins > 0
          ? Math.min(100, Math.round((testPrepMins / 180) * 100))
          : testPrepSessions.length > 0
            ? Math.min(100, testPrepSessions.length * 25)
            : 0,
    hasData: testPrepAcc !== null || testPrepSessions.length > 0,
    rawValueLabel:
      testPrepAcc !== null
        ? `${testPrepAcc}% accuracy (${testPrepAssessments.length} test(s))`
        : testPrepMins > 0
          ? `${testPrepMins} min SAT/IELTS/DET`
          : testPrepSessions.length > 0
            ? `${testPrepSessions.length} completed drill(s)`
            : 'No data yet',
    definition: 'Scored SAT/ACT/IELTS/DET/TOEFL drill accuracy or completed exam-prep focus sessions.',
    formula:
      testPrepAcc !== null
        ? 'sum(correct) / sum(totalQuestions) across scored exam-prep assessments'
        : 'min(100, round(verifiedExamPrepMinutes / 180 min × 100))',
    dateRange: 'All verified records',
    recordCount: testPrepAcc !== null ? testPrepAssessments.length : testPrepSessions.length,
    recordIds: (testPrepAcc !== null ? testPrepAssessments : testPrepSessions).map((a) => a.id),
    targetSection: 'learning_intelligence',
  };

  const readingSessions = completedAll.filter((a) => a.categoryId === 'm12');
  const ebookRecords = params.journals.filter((j) => j.section === 'ebook_library');
  const readingTotal = readingSessions.length + ebookRecords.length;
  const readingAxis: EvidenceRadarAxis = {
    id: 'acad-reading-curriculum',
    label: 'Textbook & Curriculum',
    shortLabel: 'Curriculum',
    score0to100: readingTotal > 0 ? Math.min(100, Math.round((readingTotal / 5) * 100)) : 0,
    hasData: readingTotal > 0,
    rawValueLabel:
      readingTotal > 0
        ? `${ebookRecords.length} book(s) · ${readingSessions.length} session(s)`
        : 'No data yet',
    definition: 'Personal E-Book Library books logged plus verified Textbook & Curriculum study sessions.',
    formula: 'min(100, round((ebookLibraryEntries + verifiedM12Sessions) / 5 × 100))',
    dateRange: 'All stored records',
    recordCount: readingTotal,
    recordIds: readingSessions.map((a) => a.id),
    targetSection: 'journals_library',
  };

  const activeDays14 = new Set(completed14.map((a) => a.activityDate)).size;
  const consistencyAxis: EvidenceRadarAxis = {
    id: 'acad-focus-consistency',
    label: '14-Day Consistency',
    shortLabel: 'Consistency',
    score0to100: activeDays14 > 0 ? Math.min(100, Math.round((activeDays14 / 14) * 100)) : 0,
    hasData: activeDays14 > 0,
    rawValueLabel: activeDays14 > 0 ? `${activeDays14} / 14 active day(s)` : 'No data yet',
    definition: 'Distinct calendar days with at least one verified/completed activity during the last 14 days.',
    formula: 'round(distinctActiveCompletedDays14d / 14 × 100)',
    dateRange: range14,
    recordCount: completed14.length,
    recordIds: completed14.map((a) => a.id),
    targetSection: 'focus_matrix',
  };

  const academicAxes = [
    studyRhythmAxis,
    mathAxis,
    englishWritingAxis,
    testPrepAxis,
    readingAxis,
    consistencyAxis,
  ];

  /* ---------------- 2. GLOBAL SCHOLAR & EXTRACURRICULAR ---------------- */
  const uniResearchSessions = completedAll.filter(
    (a) => a.categoryId === 'm09' || a.categoryId === 'm11'
  );
  const uniEvidenceTotal = params.universityNotes.length + uniResearchSessions.length;
  const uniResearchAxis: EvidenceRadarAxis = {
    id: 'sch-university-research',
    label: 'University Research Depth',
    shortLabel: 'Uni Research',
    score0to100: uniEvidenceTotal > 0 ? Math.min(100, Math.round((uniEvidenceTotal / 5) * 100)) : 0,
    hasData: uniEvidenceTotal > 0,
    rawValueLabel:
      uniEvidenceTotal > 0
        ? `${params.universityNotes.length} note(s) · ${uniResearchSessions.length} session(s)`
        : 'No data yet',
    definition: 'Saved source-attributed University Research Notes plus verified m09/m11 sessions.',
    formula: 'min(100, round((savedUniversityNotes + verifiedM09M11Sessions) / 5 × 100))',
    dateRange: 'All stored records',
    recordCount: uniEvidenceTotal,
    recordIds: uniResearchSessions.map((a) => a.id),
    targetSection: 'university_explorer',
  };

  const p = params.studentProfile;
  const profileChecks = [
    Boolean(p.reportedGpa.trim()),
    Boolean(p.curriculumType.trim()),
    p.satScore !== null || (p.actScore ?? null) !== null,
    p.ieltsScore !== null || (p.toeflScore ?? null) !== null || p.detScore !== null,
    Boolean(p.intendedMajor.trim()),
    Boolean(p.nationality.trim() || p.targetEntryYear.trim()),
  ];
  const profileFilledCount = profileChecks.filter(Boolean).length;
  const profileAxis: EvidenceRadarAxis = {
    id: 'sch-profile-completeness',
    label: 'Academic Profile Data',
    shortLabel: 'Profile Data',
    score0to100: profileFilledCount > 0 ? Math.round((profileFilledCount / profileChecks.length) * 100) : 0,
    hasData: profileFilledCount > 0,
    rawValueLabel:
      profileFilledCount > 0
        ? `${profileFilledCount} / ${profileChecks.length} profile fields`
        : 'No data yet',
    definition: 'Core Admissions Profile fields recorded (GPA, curriculum, SAT/ACT, English score, major, nationality/entry year).',
    formula: 'round(completedCoreProfileFields / 6 × 100)',
    dateRange: 'Current profile',
    recordCount: profileFilledCount,
    recordIds: [],
    targetSection: 'profile',
  };

  const substantialEssays = activeEssays.filter(
    (e) => e.revisions.length > 0 || isSubstantiatedCompletion(e.status)
  );
  const essayPortfolioAxis: EvidenceRadarAxis = {
    id: 'sch-essay-portfolio',
    label: 'Essay Portfolio Progress',
    shortLabel: 'Essays',
    score0to100:
      substantialEssays.length > 0
        ? Math.min(100, Math.round((substantialEssays.length / 3) * 100))
        : 0,
    hasData: substantialEssays.length > 0,
    rawValueLabel:
      substantialEssays.length > 0
        ? `${substantialEssays.length} revised/completed essay(s)`
        : 'No data yet',
    definition: 'Active Essay Studio manuscripts with at least one saved revision snapshot or completed status.',
    formula: 'min(100, round(revisedOrCompletedEssays / 3 × 100))',
    dateRange: 'All active essays',
    recordCount: substantialEssays.length,
    recordIds: completedAll.filter((a) => a.categoryId === 'm06').map((a) => a.id),
    targetSection: 'essay_studio',
  };

  const ecSessions = completedAll.filter((a) => a.categoryId === 'm14');
  const documentedEcs = params.extracurriculars.filter(
    (ec) => ec.milestones.length > 0 || ec.weeklyHours > 0
  );
  const ecCount = documentedEcs.length + ecSessions.length;
  const ecAxis: EvidenceRadarAxis = {
    id: 'sch-extracurricular-depth',
    label: 'Leadership & Activities',
    shortLabel: 'Leadership',
    score0to100: ecCount > 0 ? Math.min(100, Math.round((ecCount / 5) * 100)) : 0,
    hasData: ecCount > 0,
    rawValueLabel:
      ecCount > 0
        ? `${documentedEcs.length} commitment(s) · ${ecSessions.length} session(s)`
        : 'No data yet',
    definition: 'Documented extracurricular commitments with weekly hours/milestones plus verified m14 records.',
    formula: 'min(100, round((documentedExtracurriculars + verifiedM14Sessions) / 5 × 100))',
    dateRange: 'All stored records',
    recordCount: ecCount,
    recordIds: ecSessions.map((a) => a.id),
    targetSection: 'extracurricular_radar',
  };

  const scholarshipSessions = completedAll.filter((a) => a.categoryId === 'm10');
  const scholarshipTotal = params.opportunities.length + scholarshipSessions.length;
  const scholarshipAxis: EvidenceRadarAxis = {
    id: 'sch-scholarship-radar',
    label: 'Scholarships & Aid Radar',
    shortLabel: 'Scholarships',
    score0to100: scholarshipTotal > 0 ? Math.min(100, Math.round((scholarshipTotal / 4) * 100)) : 0,
    hasData: scholarshipTotal > 0,
    rawValueLabel:
      scholarshipTotal > 0
        ? `${params.opportunities.length} tracked · ${scholarshipSessions.length} session(s)`
        : 'No data yet',
    definition: 'Tracked scholarships/opportunities in Opportunity Radar plus verified m10 research records.',
    formula: 'min(100, round((trackedOpportunities + verifiedM10Sessions) / 4 × 100))',
    dateRange: 'All stored records',
    recordCount: scholarshipTotal,
    recordIds: scholarshipSessions.map((a) => a.id),
    targetSection: 'extracurricular_radar',
  };

  const buildBizSessions = completedAll.filter(
    (a) => a.categoryId === 'm07' || a.categoryId === 'm08'
  );
  const buildBizAxis: EvidenceRadarAxis = {
    id: 'sch-projects-business',
    label: 'Projects & Entrepreneurship',
    shortLabel: 'Projects/Biz',
    score0to100:
      buildBizSessions.length > 0 ? Math.min(100, Math.round((buildBizSessions.length / 4) * 100)) : 0,
    hasData: buildBizSessions.length > 0,
    rawValueLabel:
      buildBizSessions.length > 0 ? `${buildBizSessions.length} verified milestone(s)` : 'No data yet',
    definition: 'Verified Project Milestones & Builds (m07) and Business & Entrepreneurship (m08) sessions.',
    formula: 'min(100, round(verifiedM07AndM08Records / 4 × 100))',
    dateRange: 'All verified records',
    recordCount: buildBizSessions.length,
    recordIds: buildBizSessions.map((a) => a.id),
    targetSection: 'extracurricular_radar',
  };

  const scholarAxes = [
    uniResearchAxis,
    profileAxis,
    essayPortfolioAxis,
    ecAxis,
    scholarshipAxis,
    buildBizAxis,
  ];

  /* ---------------- 3. SCIENTIFIC DISCOVERY & PERSONAL REFLECTION ---------------- */
  const earthSessions = completedAll.filter((a) => a.categoryId === 'm15');
  const explorationJournals = params.journals.filter((j) => j.section === 'exploration');
  const earthTotal = earthSessions.length + explorationJournals.length;
  const earthAxis: EvidenceRadarAxis = {
    id: 'cos-earth-hub',
    label: 'Earth Hub Observatory',
    shortLabel: 'Earth Hub',
    score0to100: earthTotal > 0 ? Math.min(100, Math.round((earthTotal / 4) * 100)) : 0,
    hasData: earthTotal > 0,
    rawValueLabel:
      earthTotal > 0
        ? `${explorationJournals.length} log(s) · ${earthSessions.length} session(s)`
        : 'No data yet',
    definition: 'Exploration Journal entries plus verified Earth Hub Observatory (m15) study records.',
    formula: 'min(100, round((explorationJournalEntries + verifiedM15Records) / 4 × 100))',
    dateRange: 'All stored records',
    recordCount: earthTotal,
    recordIds: earthSessions.map((a) => a.id),
    targetSection: 'exploration_hub',
  };

  const deepSpaceSessions = completedAll.filter((a) => a.categoryId === 'm16');
  const deepSpaceAxis: EvidenceRadarAxis = {
    id: 'cos-deep-space',
    label: 'Deep Space & Astrophysics',
    shortLabel: 'Deep Space',
    score0to100:
      deepSpaceSessions.length > 0 ? Math.min(100, Math.round((deepSpaceSessions.length / 4) * 100)) : 0,
    hasData: deepSpaceSessions.length > 0,
    rawValueLabel:
      deepSpaceSessions.length > 0 ? `${deepSpaceSessions.length} verified observation(s)` : 'No data yet',
    definition: 'Verified Deep Space Finder & Astrophysics (m16) observations and study logs.',
    formula: 'min(100, round(verifiedM16Records / 4 × 100))',
    dateRange: 'All verified records',
    recordCount: deepSpaceSessions.length,
    recordIds: deepSpaceSessions.map((a) => a.id),
    targetSection: 'exploration_hub',
  };

  const labSessions = completedAll.filter((a) => a.categoryId === 'm17');
  const labJournals = params.journals.filter((j) => j.section === 'laboratory');
  const labTotal = labSessions.length + labJournals.length;
  const labAxis: EvidenceRadarAxis = {
    id: 'cos-laboratory',
    label: 'Laboratory Experiments',
    shortLabel: 'Laboratory',
    score0to100: labTotal > 0 ? Math.min(100, Math.round((labTotal / 4) * 100)) : 0,
    hasData: labTotal > 0,
    rawValueLabel:
      labTotal > 0 ? `${labJournals.length} experiment(s) · ${labSessions.length} session(s)` : 'No data yet',
    definition: 'Laboratory Research Journal entries plus verified m17 experiment sessions.',
    formula: 'min(100, round((labJournalEntries + verifiedM17Records) / 4 × 100))',
    dateRange: 'All stored records',
    recordCount: labTotal,
    recordIds: labSessions.map((a) => a.id),
    targetSection: 'journals_library',
  };

  const reflectionSessions = completedAll.filter((a) => a.categoryId === 'm19');
  const personalJournals = params.journals.filter((j) => j.section === 'student_personal');
  const reflectionTotal = reflectionSessions.length + personalJournals.length;
  const reflectionAxis: EvidenceRadarAxis = {
    id: 'cos-reflection',
    label: 'Personal Reflection',
    shortLabel: 'Reflection',
    score0to100: reflectionTotal > 0 ? Math.min(100, Math.round((reflectionTotal / 4) * 100)) : 0,
    hasData: reflectionTotal > 0,
    rawValueLabel:
      reflectionTotal > 0
        ? `${personalJournals.length} journal(s) · ${reflectionSessions.length} session(s)`
        : 'No data yet',
    definition: 'Student Personal Journal entries plus verified reflection/audit records (m19).',
    formula: 'min(100, round((personalJournalEntries + verifiedM19Records) / 4 × 100))',
    dateRange: 'All stored records',
    recordCount: reflectionTotal,
    recordIds: reflectionSessions.map((a) => a.id),
    targetSection: 'journals_library',
  };

  const questSessions = completedAll.filter((a) => a.categoryId === 'm18');
  const completionJournals = params.journals.filter((j) => j.section === 'completion_records');
  const questTotal = questSessions.length + completionJournals.length;
  const questAxis: EvidenceRadarAxis = {
    id: 'cos-quests',
    label: 'Verified Quests',
    shortLabel: 'Quests',
    score0to100: questTotal > 0 ? Math.min(100, Math.round((questTotal / 4) * 100)) : 0,
    hasData: questTotal > 0,
    rawValueLabel:
      questTotal > 0 ? `${completionJournals.length} record(s) · ${questSessions.length} quest(s)` : 'No data yet',
    definition: 'Completion Records Journal entries plus verified m18 challenge completions.',
    formula: 'min(100, round((completionJournalEntries + verifiedM18Records) / 4 × 100))',
    dateRange: 'All stored records',
    recordCount: questTotal,
    recordIds: questSessions.map((a) => a.id),
    targetSection: 'journals_library',
  };

  const evidencedActivities = completedAll.filter((a) => a.evidence.length > 0);
  const evidenceQualityPct =
    completedAll.length > 0
      ? Math.round((evidencedActivities.length / completedAll.length) * 100)
      : 0;
  const evidenceQualityAxis: EvidenceRadarAxis = {
    id: 'cos-evidence-quality',
    label: 'Evidence Substantiation',
    shortLabel: 'Evidence %',
    score0to100: evidenceQualityPct,
    hasData: completedAll.length > 0,
    rawValueLabel:
      completedAll.length > 0
        ? `${evidenceQualityPct}% (${evidencedActivities.length}/${completedAll.length})`
        : 'No data yet',
    definition: 'Share of completed/verified activities that attach explicit notes, timer logs, revisions, or scores.',
    formula: 'round(completedWithEvidence / totalCompletedActivities × 100)',
    dateRange: 'All verified records',
    recordCount: evidencedActivities.length,
    recordIds: evidencedActivities.map((a) => a.id),
    targetSection: 'learning_hours',
  };

  const cosmosAxes = [
    earthAxis,
    deepSpaceAxis,
    labAxis,
    reflectionAxis,
    questAxis,
    evidenceQualityAxis,
  ];

  return {
    academic: {
      domainKey: 'academic',
      title: 'Academic Skills & Study Rhythm',
      subtitle: 'Strictly computed from verified study time, scored assessments, essays, and active days',
      accentColor: 'var(--accent-secondary)',
      hasAnyData: academicAxes.some((a) => a.hasData),
      activeAxesCount: academicAxes.filter((a) => a.hasData).length,
      axes: academicAxes,
    },
    scholar_extracurricular: {
      domainKey: 'scholar_extracurricular',
      title: 'Global Scholar & Extracurricular Readiness',
      subtitle: 'Computed from saved university notes, academic profile fields, essays, leadership, and scholarships',
      accentColor: 'var(--accent-primary)',
      hasAnyData: scholarAxes.some((a) => a.hasData),
      activeAxesCount: scholarAxes.filter((a) => a.hasData).length,
      axes: scholarAxes,
    },
    cosmos_reflection: {
      domainKey: 'cosmos_reflection',
      title: 'Scientific Discovery & Personal Reflection',
      subtitle: 'Computed from Observatory observations, Laboratory hypotheses, personal reflections, and evidence quality',
      accentColor: 'var(--accent-sky)',
      hasAnyData: cosmosAxes.some((a) => a.hasData),
      activeAxesCount: cosmosAxes.filter((a) => a.hasData).length,
      axes: cosmosAxes,
    },
  };
}

/* ============================================================================
 * STAGE 5.5 — SCHOLARSHIP ELIGIBILITY EVALUATION, RED-FLAG CHECKER &
 * EVIDENCE-BACKED EXTRACURRICULAR / LEADERSHIP RADAR
 * ========================================================================== */

export interface ScholarshipRequirementGap {
  id: string;
  label: string;
  detail: string;
  actionLabel: string;
  targetSection:
    | 'learning_intelligence'
    | 'essay_studio'
    | 'profile'
    | 'extracurricular_radar'
    | 'university_explorer'
    | 'journals_library';
  targetDomain?: AssessmentDomain;
  openCourse?: boolean;
  radarTab?: 'extracurriculars' | 'radar';
}

export type ScholarshipEligibilityState =
  | 'eligible'
  | 'potentially_eligible'
  | 'missing_information'
  | 'ineligible'
  | 'unverified';

export const SCHOLARSHIP_ELIGIBILITY_STATE_LABELS: Record<
  ScholarshipEligibilityState,
  string
> = {
  eligible: 'Eligible',
  potentially_eligible: 'Potentially Eligible',
  missing_information: 'Missing Information',
  ineligible: 'Ineligible',
  unverified: 'Unverified',
};

export interface ScholarshipEligibilityEvaluation {
  scholarshipId: string;
  eligibilityState: ScholarshipEligibilityState;
  eligibilityStateLabel: string;
  eligibilityReason: string;
  statusLabel:
    | 'Potentially Eligible (Needs Official Verification)'
    | 'Conditional — Missing Requirements'
    | 'Insufficient Profile Data';
  satisfiedItems: string[];
  unverifiedItems: string[];
  disqualifiers: string[];
  missingRequirements: ScholarshipRequirementGap[];
  fundingTruthNote: string;
}

export function evaluateScholarshipEligibility(params: {
  scholarship: ResearchedScholarship;
  profile: StudentAcademicProfile;
  activities: ActivityRecord[];
  essays: EssayEntry[];
  extracurriculars: ExtracurricularRecord[];
  savedOpportunity?: OpportunityRecord;
}): ScholarshipEligibilityEvaluation {
  const { scholarship, profile, activities, essays, extracurriculars, savedOpportunity } = params;
  const satisfiedItems: string[] = [];
  const unverifiedItems: string[] = [];
  const disqualifiers: string[] = [];
  const missingRequirements: ScholarshipRequirementGap[] = [];
  const coreDataGaps: string[] = [];

  const hasBasicProfile = Boolean(
    profile.reportedGpa.trim() ||
      profile.nationality.trim() ||
      profile.curriculumType.trim()
  );

  // 0. Check explicit user-confirmed ineligibility or published transfer/route disqualifier
  if (savedOpportunity?.qualificationStatus === 'ineligible') {
    disqualifiers.push(
      'Marked Ineligible in your personal Opportunity Radar tracker after reviewing official criteria.'
    );
  }

  const isTransferOrCurrentUni =
    profile.currentAcademicStatus === 'Transfer Applicant' ||
    profile.currentAcademicStatus === 'Current University Undergraduate';

  if (isTransferOrCurrentUni && !scholarship.transferEligible) {
    disqualifiers.push(
      `Published entry-route restriction: your academic status is "${profile.currentAcademicStatus}", whereas this scholarship restricts eligibility to direct first-year entrants (${scholarship.entryRouteSummary}).`
    );
  }

  // 1. Academic Profile / GPA / Curriculum
  if (profile.reportedGpa.trim()) {
    const isVerifiedGpa =
      profile.gpaVerified || profile.gpaEvidenceType === 'officially_verified';
    if (isVerifiedGpa) {
      satisfiedItems.push(
        `Verified academic GPA recorded (${profile.reportedGpa}${
          profile.gpaScale ? ` / ${profile.gpaScale}` : ''
        })`
      );
    } else {
      unverifiedItems.push(
        `Academic GPA (${profile.reportedGpa}${
          profile.gpaScale ? ` / ${profile.gpaScale}` : ''
        }) is self-entered / unverified against official transcripts`
      );
      missingRequirements.push({
        id: 'gpa-verify',
        label: 'Official Transcript Verification',
        detail:
          'Reported GPA is saved on your profile but not yet marked verified against official transcripts.',
        actionLabel: 'Verify on Profile',
        targetSection: 'profile',
      });
    }
  } else {
    coreDataGaps.push('GPA & academic transcript');
    missingRequirements.push({
      id: 'gpa-missing',
      label: 'Academic GPA & Curriculum Record',
      detail: `Required to compare against: ${scholarship.academicRequirements}`,
      actionLabel: 'Update Academic Profile',
      targetSection: 'profile',
    });
  }

  // 2. Nationality & Citizenship Awareness
  if (profile.nationality.trim()) {
    satisfiedItems.push(
      `Nationality recorded (${profile.nationality}) — confirm current cycle country list on official source`
    );
    const natLower = profile.nationality.trim().toLowerCase();
    if (
      scholarship.country === 'Canada' &&
      (natLower === 'canada' || natLower === 'canadian') &&
      scholarship.applicantType.toLowerCase().includes('non-canadian')
    ) {
      disqualifiers.push(
        'Published citizenship restriction: award is restricted to non-Canadian international students requiring a study permit.'
      );
    }
    if (
      scholarship.country === 'China' &&
      (natLower === 'china' || natLower === 'chinese') &&
      scholarship.applicantType.toLowerCase().includes('non-chinese')
    ) {
      disqualifiers.push(
        'Published citizenship restriction: award is restricted to non-Chinese citizens.'
      );
    }
  } else {
    coreDataGaps.push('nationality / citizenship');
    missingRequirements.push({
      id: 'nationality-missing',
      label: 'Nationality / Citizenship Confirmation',
      detail:
        'Scholarship eligibility, embassy channels, and work bonds depend strictly on citizenship.',
      actionLabel: 'Set Nationality in Profile',
      targetSection: 'profile',
    });
  }

  // 3. Language Requirements (German / HSK / English)
  if (scholarship.requiresGerman) {
    const german = (profile.germanLevel ?? '').trim().toUpperCase();
    const meetsGerman =
      german.includes('C1') ||
      german.includes('C2') ||
      german.includes('B2') ||
      german.includes('TESTDAF') ||
      german.includes('DSH');
    if (meetsGerman) {
      if (profile.germanVerified || profile.germanEvidenceType === 'officially_verified') {
        satisfiedItems.push(`Verified German proficiency recorded (${profile.germanLevel})`);
      } else {
        unverifiedItems.push(`German proficiency (${profile.germanLevel}) is unverified`);
        satisfiedItems.push(`German proficiency recorded (${profile.germanLevel} — unverified)`);
      }
    } else if (german.length > 0 && (german.includes('A1') || german.includes('A2'))) {
      coreDataGaps.push('German B2/C1 proficiency');
      missingRequirements.push({
        id: 'lang-german',
        label: 'German Language Proficiency Below Published Target (B2/C1)',
        detail: `Recorded ${profile.germanLevel}. Published requirement: ${scholarship.languageRequirements}`,
        actionLabel: 'Open German Prep',
        targetSection: 'learning_intelligence',
        targetDomain: 'German',
        openCourse: true,
      });
    } else {
      coreDataGaps.push('German proficiency score');
      missingRequirements.push({
        id: 'lang-german',
        label: 'German Language Proficiency (B2/C1 / TestDaF)',
        detail: scholarship.languageRequirements,
        actionLabel: 'Open German Prep',
        targetSection: 'learning_intelligence',
        targetDomain: 'German',
        openCourse: true,
      });
    }
  } else if (scholarship.requiresHsk) {
    const hsk = (profile.hskLevel ?? '').trim().toUpperCase();
    const meetsEnglishFallback =
      (scholarship.minIelts !== undefined &&
        profile.ieltsScore !== null &&
        profile.ieltsScore >= scholarship.minIelts) ||
      (scholarship.minToefl !== undefined &&
        profile.toeflScore !== undefined &&
        profile.toeflScore !== null &&
        profile.toeflScore >= scholarship.minToefl);
    const meetsHsk =
      hsk.includes('HSK 4') ||
      hsk.includes('HSK 5') ||
      hsk.includes('HSK 6') ||
      hsk.includes('HSK4') ||
      hsk.includes('HSK5') ||
      hsk.includes('HSK6');
    if (meetsHsk) {
      if (profile.hskVerified || profile.hskEvidenceType === 'officially_verified') {
        satisfiedItems.push(`Verified Chinese HSK level recorded (${profile.hskLevel})`);
      } else {
        unverifiedItems.push(`Chinese HSK (${profile.hskLevel}) is unverified`);
        satisfiedItems.push(`Chinese HSK level recorded (${profile.hskLevel} — unverified)`);
      }
    } else if (meetsEnglishFallback) {
      satisfiedItems.push(
        'English proficiency meets English-taught track minimum (verify whether chosen major requires HSK)'
      );
      if (!profile.ieltsVerified && !profile.toeflVerified) {
        unverifiedItems.push('Recorded English test score is unverified');
      }
    } else {
      coreDataGaps.push('HSK 4–5 or English score');
      missingRequirements.push({
        id: 'lang-hsk',
        label: 'Chinese (HSK 4–5) or English Proficiency',
        detail: scholarship.languageRequirements,
        actionLabel: 'Open HSK / IELTS Prep',
        targetSection: 'learning_intelligence',
        targetDomain: 'HSK',
        openCourse: true,
      });
    }
  } else if (scholarship.minIelts || scholarship.minToefl || scholarship.minDet) {
    const hasIelts = profile.ieltsScore !== null;
    const hasToefl = profile.toeflScore !== undefined && profile.toeflScore !== null;
    const hasDet = profile.detScore !== null;

    const meetsIelts =
      scholarship.minIelts !== undefined &&
      profile.ieltsScore !== null &&
      profile.ieltsScore >= scholarship.minIelts;
    const meetsToefl =
      scholarship.minToefl !== undefined &&
      profile.toeflScore !== undefined &&
      profile.toeflScore !== null &&
      profile.toeflScore >= scholarship.minToefl;
    const meetsDet =
      scholarship.minDet !== undefined &&
      profile.detScore !== null &&
      profile.detScore >= scholarship.minDet;

    if (meetsIelts || meetsToefl || meetsDet) {
      const matchedVerified =
        (meetsIelts &&
          (profile.ieltsVerified || profile.ieltsEvidenceType === 'officially_verified')) ||
        (meetsToefl &&
          (profile.toeflVerified || profile.toeflEvidenceType === 'officially_verified')) ||
        (meetsDet &&
          (profile.detVerified || profile.detEvidenceType === 'officially_verified'));

      const scoreText = meetsIelts
        ? `IELTS ${profile.ieltsScore} meets minimum ${scholarship.minIelts}`
        : meetsToefl
        ? `TOEFL ${profile.toeflScore} meets minimum ${scholarship.minToefl}`
        : `DET ${profile.detScore} meets minimum ${scholarship.minDet}`;

      if (matchedVerified) {
        satisfiedItems.push(`Verified ${scoreText}`);
      } else {
        unverifiedItems.push(`${scoreText} (official score report not yet verified)`);
        satisfiedItems.push(`${scoreText} — unverified`);
      }
    } else {
      const hasAnyOfficialBelowMin =
        (hasIelts &&
          scholarship.minIelts !== undefined &&
          profile.ieltsScore! < scholarship.minIelts &&
          profile.ieltsVerified) ||
        (hasToefl &&
          scholarship.minToefl !== undefined &&
          profile.toeflScore! < scholarship.minToefl &&
          profile.toeflVerified) ||
        (hasDet &&
          scholarship.minDet !== undefined &&
          profile.detScore! < scholarship.minDet &&
          profile.detVerified);

      if (hasAnyOfficialBelowMin) {
        disqualifiers.push(
          `Verified English score is currently below the published minimum (${scholarship.languageRequirements}). A higher official retake score is required before applying.`
        );
      } else {
        coreDataGaps.push('English proficiency score');
      }

      missingRequirements.push({
        id: 'lang-english',
        label: 'English Proficiency Benchmark',
        detail: scholarship.languageRequirements,
        actionLabel: 'Open IELTS / DET Prep',
        targetSection: 'learning_intelligence',
        targetDomain: 'IELTS',
        openCourse: true,
      });
    }
  }

  // 4. Standardized Testing (SAT/ACT) when required
  if (scholarship.requiresSatOrAct) {
    if (profile.satScore !== null || (profile.actScore !== undefined && profile.actScore !== null)) {
      const testVerified =
        (profile.satScore !== null &&
          (profile.satVerified || profile.satEvidenceType === 'officially_verified')) ||
        (profile.actScore !== undefined &&
          profile.actScore !== null &&
          (profile.actVerified || profile.actEvidenceType === 'officially_verified'));
      const label =
        profile.satScore !== null
          ? `SAT ${profile.satScore} recorded`
          : `ACT ${profile.actScore} recorded`;
      if (testVerified) {
        satisfiedItems.push(`Verified ${label}`);
      } else {
        unverifiedItems.push(`${label} (official score report unverified)`);
        satisfiedItems.push(`${label} — unverified`);
      }
    } else {
      coreDataGaps.push('SAT or ACT score');
      missingRequirements.push({
        id: 'sat-required',
        label: 'SAT / ACT Score Required',
        detail: 'Required for admissions consideration at this institution alongside financial aid review.',
        actionLabel: 'Open SAT Practice & Drills',
        targetSection: 'learning_intelligence',
        targetDomain: 'SAT',
        openCourse: true,
      });
    }
  }

  // 5. Essays / Personal Statement / Study Plan
  const completedEssays = essays.filter(
    (e) => !e.isTrashed && isSubstantiatedCompletion(e.status)
  );
  if (completedEssays.length > 0) {
    satisfiedItems.push(`${completedEssays.length} completed/assessed essay(s) in Essay Studio`);
  } else {
    missingRequirements.push({
      id: 'essay-missing',
      label: 'Scholarship Personal Statement / Study Plan Essay',
      detail: 'No completed or assessed essays in Essay Studio yet; drafts in progress do not count.',
      actionLabel: 'Open Essay Studio',
      targetSection: 'essay_studio',
    });
  }

  // 6. Evidenced Leadership / Extracurriculars
  const evidencedEcs = extracurriculars.filter((ec) => ec.evidence.length > 0);
  if (evidencedEcs.length > 0) {
    satisfiedItems.push(`${evidencedEcs.length} extracurricular/leadership record(s) with attached evidence`);
  } else {
    missingRequirements.push({
      id: 'ec-evidence-missing',
      label: 'Documented Leadership & Impact Evidence',
      detail: 'Competitive scholarships require verifiable activities, community impact, or project artifacts.',
      actionLabel: 'Open Extracurriculars & Projects',
      targetSection: 'extracurricular_radar',
      radarTab: 'extracurriculars',
    });
  }

  // 7. School / Embassy Nomination reminder
  if (scholarship.nominationRequired) {
    missingRequirements.push({
      id: 'nomination-check',
      label: 'Formal School / Embassy Nomination Required',
      detail: scholarship.nominationDetail ?? 'Must secure official institutional nomination before deadline.',
      actionLabel: 'Log Nomination Note in Journal',
      targetSection: 'journals_library',
    });
  }

  // 8. Scored Math / Subject Readiness Signal
  const scoredMath = activities.filter(
    (a) =>
      a.assessment &&
      (a.assessment.domain === 'Mathematics' || a.assessment.domain === 'Entrance Exam') &&
      isSubstantiatedCompletion(a.status)
  );
  if (scoredMath.length > 0) {
    satisfiedItems.push(`${scoredMath.length} scored Mathematics / Entrance Exam practice record(s)`);
  }

  // 9. Determine 5-State Personal Eligibility transparently
  const hasExternalGate =
    scholarship.nominationRequired ||
    scholarship.postEnrollmentOnly ||
    scholarship.warningCodes.includes('NEED_BASED_VERIFICATION');

  const nonVerificationMissing = missingRequirements.filter(
    (m) => m.id !== 'gpa-verify' && m.id !== 'nomination-check'
  );

  let eligibilityState: ScholarshipEligibilityState;
  let eligibilityReason: string;

  if (disqualifiers.length > 0) {
    eligibilityState = 'ineligible';
    eligibilityReason = disqualifiers[0];
  } else if (!hasBasicProfile || coreDataGaps.length > 0) {
    eligibilityState = 'missing_information';
    eligibilityReason = !hasBasicProfile
      ? 'Personal academic profile lacks GPA, nationality, and test records needed to compare against published rules.'
      : `Missing required profile evidence to verify eligibility: ${coreDataGaps.join(', ')}.`;
  } else if (
    unverifiedItems.length > 0 &&
    savedOpportunity?.qualificationStatus !== 'verified_eligible'
  ) {
    eligibilityState = 'unverified';
    eligibilityReason = `Recorded credentials meet core published thresholds, but ${unverifiedItems.length} credential(s) are self-entered/unverified against official documents.`;
  } else if (
    nonVerificationMissing.length === 0 &&
    unverifiedItems.length === 0 &&
    (!hasExternalGate || savedOpportunity?.qualificationStatus === 'verified_eligible')
  ) {
    eligibilityState = 'eligible';
    eligibilityReason =
      'All core academic, language, and documentation checks are verified against published criteria (admission and award selection still remain competitive).';
  } else {
    eligibilityState = 'potentially_eligible';
    eligibilityReason = hasExternalGate
      ? 'Core academic/language thresholds are met, subject to official nomination, financial-need audit, or enrollment gate.'
      : 'Core profile thresholds are met; complete remaining application materials (essays/leadership evidence) before submission.';
  }

  const fundingTruthNote = scholarship.fundingCoverage.isTrulyFullFunding
    ? `Substantial coverage (${scholarship.fundingCoverage.coverageLabel}), but still verify exclusions: ${scholarship.fundingCoverage.explicitExclusions}`
    : `NOT fully funded (${scholarship.fundingCoverage.coverageLabel}). Exclusions: ${scholarship.fundingCoverage.explicitExclusions}`;

  const statusLabel: ScholarshipEligibilityEvaluation['statusLabel'] = !hasBasicProfile
    ? 'Insufficient Profile Data'
    : missingRequirements.length === 0
    ? 'Potentially Eligible (Needs Official Verification)'
    : 'Conditional — Missing Requirements';

  return {
    scholarshipId: scholarship.id,
    eligibilityState,
    eligibilityStateLabel: SCHOLARSHIP_ELIGIBILITY_STATE_LABELS[eligibilityState],
    eligibilityReason,
    statusLabel,
    satisfiedItems,
    unverifiedItems,
    disqualifiers,
    missingRequirements,
    fundingTruthNote,
  };
}

export interface OpportunityRedFlag {
  severity: 'warning' | 'danger';
  message: string;
}

/**
 * Flags suspicious scholarship offers, paid agency claims, unclear funding, or unverified links.
 */
export function detectOpportunityRedFlags(opp: Pick<
  OpportunityRecord,
  'title' | 'provider' | 'officialUrl' | 'fundingInfo' | 'eligibilityCriteria' | 'notes'
>): OpportunityRedFlag[] {
  const flags: OpportunityRedFlag[] = [];
  const combined = `${opp.title} ${opp.provider} ${opp.fundingInfo} ${opp.eligibilityCriteria} ${opp.notes}`.toLowerCase();

  if (!opp.officialUrl.trim()) {
    flags.push({
      severity: 'warning',
      message: 'No official URL recorded — verify directly on the university or government portal before applying.',
    });
  } else if (!/\.(edu|gov|ac\.|org|de|ca|cn|sg|jp|uk|ch|eu)(\/|$)/i.test(opp.officialUrl)) {
    flags.push({
      severity: 'warning',
      message: 'URL is not a recognized .edu/.gov/.ac/.org institutional domain — double-check authenticity.',
    });
  }

  if (/(guaranteed|100% guarantee|pay.*agent|agency fee|processing fee|deposit required|whatsapp|telegram)/i.test(combined)) {
    flags.push({
      severity: 'danger',
      message: 'Potential scam / paid-agency red flag detected (mentions guaranteed award, agency fee, or messaging contact). Legitimate scholarships never sell guaranteed awards.',
    });
  }

  if (/fully funded|full ride|full scholarship/i.test(combined) && !/(living|stipend|housing|dorm|residence)/i.test(combined)) {
    flags.push({
      severity: 'warning',
      message: 'Labeled "fully funded" without explicitly noting living costs/stipend — verify whether it is tuition-only.',
    });
  }

  if (/tuition only|partial|waiver only|post-enrollment/i.test(combined)) {
    flags.push({
      severity: 'warning',
      message: 'Partial, tuition-only, or post-enrollment condition noted — budget separately for living, travel, and visa proof.',
    });
  }

  return flags;
}

export interface ExtracurricularRadarDimension {
  id: string;
  label: string;
  shortLabel: string;
  score0to100: number;
  hasData: boolean;
  rawSummary: string;
  formula: string;
  recordCount: number;
  evidenceCount: number;
  underlyingItems: {
    id: string;
    title: string;
    subtitle: string;
    status: EvidenceStatus;
  }[];
}

export interface ExtracurricularRadarReport {
  hasAnyData: boolean;
  activeDimensionsCount: number;
  dimensions: ExtracurricularRadarDimension[];
}

/**
 * Evidence-backed 6-dimension Extracurricular & Leadership Radar Chart.
 * Core invariant: NEVER rewards merely creating an empty/planned record.
 * Only renders non-zero values when genuine activities, milestones, evidence, quests, or reflections exist.
 */
export function computeExtracurricularRadar(params: {
  extracurriculars: ExtracurricularRecord[];
  activities: ActivityRecord[];
  journals: JournalEntry[];
}): ExtracurricularRadarReport {
  const { extracurriculars, activities, journals } = params;

  const isSubstantiatedEc = (ec: ExtracurricularRecord) =>
    isSubstantiatedCompletion(ec.status) ||
    ec.evidence.length > 0 ||
    ec.milestones.some((m) => isSubstantiatedCompletion(m.status));

  // 1. Leadership & Initiative
  const leadershipEcs = extracurriculars.filter(
    (ec) =>
      (ec.category === 'Leadership' ||
        ec.category === 'Entrepreneurship' ||
        Boolean(ec.leadershipDescription.trim() && ec.actionsTaken.trim())) &&
      isSubstantiatedEc(ec)
  );
  const leadershipEv = leadershipEcs.reduce((s, e) => s + e.evidence.length + e.milestones.length, 0);

  // 2. Research & Innovation (Engineering/CS Projects + Research + Lab Journals)
  const researchEcs = extracurriculars.filter(
    (ec) =>
      (ec.category === 'Research' || ec.category === 'Engineering / CS Project') &&
      isSubstantiatedEc(ec)
  );
  const labJournals = journals.filter(
    (j) => j.section === 'laboratory' && isSubstantiatedCompletion(j.status)
  );
  const researchCount = researchEcs.length + labJournals.length;
  const researchEv =
    researchEcs.reduce((s, e) => s + e.evidence.length + e.milestones.length, 0) + labJournals.length;

  // 3. Community Contribution
  const communityEcs = extracurriculars.filter(
    (ec) => ec.category === 'Community Service' && isSubstantiatedEc(ec)
  );
  const communityEv = communityEcs.reduce((s, e) => s + e.evidence.length + e.milestones.length, 0);

  // 4. Competitions & Verified Quests
  const compEcs = extracurriculars.filter(
    (ec) => ec.category === 'Competition' && isSubstantiatedEc(ec)
  );
  const questActivities = activities.filter(
    (a) => a.categoryId === 'm18' && isSubstantiatedCompletion(a.status)
  );
  const compCount = compEcs.length + questActivities.length;
  const compEv =
    compEcs.reduce((s, e) => s + e.evidence.length + e.milestones.length, 0) +
    questActivities.reduce((s, a) => s + a.evidence.length, 0);

  // 5. Evidence & Supporting Artifacts
  const evidencedEcs = extracurriculars.filter((ec) => ec.evidence.length > 0);
  const totalArtifacts =
    extracurriculars.reduce((s, e) => s + e.evidence.length, 0) +
    extracurriculars.reduce(
      (s, e) => s + e.milestones.filter((m) => Boolean(m.evidenceNote?.trim())).length,
      0
    );

  // 6. Personal Reflections & Sustained Depth
  const reflectionJournals = journals.filter(
    (j) => j.section === 'student_personal' && isSubstantiatedCompletion(j.status)
  );
  const reflectionActs = activities.filter(
    (a) => a.categoryId === 'm19' && isSubstantiatedCompletion(a.status)
  );
  const reflectionCount = reflectionJournals.length + reflectionActs.length;

  const dimensions: ExtracurricularRadarDimension[] = [
    {
      id: 'ec-leadership',
      label: 'Leadership & Initiative',
      shortLabel: 'Leadership',
      score0to100:
        leadershipEcs.length > 0
          ? Math.min(100, Math.round(((leadershipEcs.length * 25 + leadershipEv * 15) / 100) * 100))
          : 0,
      hasData: leadershipEcs.length > 0,
      rawSummary:
        leadershipEcs.length > 0
          ? `${leadershipEcs.length} substantiated role(s) · ${leadershipEv} artifact/milestone(s)`
          : 'No data yet',
      formula: 'min(100, substantiatedLeadershipRoles × 25 + attachedEvidenceOrMilestones × 15)',
      recordCount: leadershipEcs.length,
      evidenceCount: leadershipEv,
      underlyingItems: leadershipEcs.map((e) => ({
        id: e.id,
        title: e.title,
        subtitle: `${e.role} · ${e.organization} · ${e.evidence.length} evidence item(s)`,
        status: e.status,
      })),
    },
    {
      id: 'ec-research',
      label: 'Research & Innovation',
      shortLabel: 'Research',
      score0to100:
        researchCount > 0
          ? Math.min(100, researchCount * 25 + Math.min(25, researchEv * 10))
          : 0,
      hasData: researchCount > 0,
      rawSummary:
        researchCount > 0
          ? `${researchEcs.length} project/research record(s) · ${labJournals.length} lab log(s)`
          : 'No data yet',
      formula: 'min(100, (substantiatedResearchAndCSProjects + completedLabJournals) × 25 + evidenceBonus)',
      recordCount: researchCount,
      evidenceCount: researchEv,
      underlyingItems: [
        ...researchEcs.map((e) => ({
          id: e.id,
          title: e.title,
          subtitle: `${e.category} · ${e.milestones.length} milestone(s)`,
          status: e.status,
        })),
        ...labJournals.map((j) => ({
          id: j.id,
          title: j.title,
          subtitle: `Laboratory Research · ${j.date}`,
          status: j.status,
        })),
      ],
    },
    {
      id: 'ec-community',
      label: 'Community Contribution',
      shortLabel: 'Community',
      score0to100:
        communityEcs.length > 0
          ? Math.min(100, communityEcs.length * 30 + communityEv * 15)
          : 0,
      hasData: communityEcs.length > 0,
      rawSummary:
        communityEcs.length > 0
          ? `${communityEcs.length} substantiated record(s) · ${communityEv} proof item(s)`
          : 'No data yet',
      formula: 'min(100, substantiatedCommunityRecords × 30 + evidenceOrMilestones × 15)',
      recordCount: communityEcs.length,
      evidenceCount: communityEv,
      underlyingItems: communityEcs.map((e) => ({
        id: e.id,
        title: e.title,
        subtitle: `${e.organization} · ${e.weeklyHours}h/wk`,
        status: e.status,
      })),
    },
    {
      id: 'ec-competitions',
      label: 'Competitions & Quests',
      shortLabel: 'Competitions',
      score0to100:
        compCount > 0 ? Math.min(100, compCount * 25 + Math.min(25, compEv * 10)) : 0,
      hasData: compCount > 0,
      rawSummary:
        compCount > 0
          ? `${compEcs.length} competition(s) · ${questActivities.length} verified quest(s)`
          : 'No data yet',
      formula: 'min(100, (substantiatedCompetitions + verifiedM18Quests) × 25 + evidenceBonus)',
      recordCount: compCount,
      evidenceCount: compEv,
      underlyingItems: [
        ...compEcs.map((e) => ({
          id: e.id,
          title: e.title,
          subtitle: `Competition · ${e.measurableImpact || e.organization}`,
          status: e.status,
        })),
        ...questActivities.map((a) => ({
          id: a.id,
          title: a.title,
          subtitle: `Completed Quest (m18) · ${a.activityDate}`,
          status: a.status,
        })),
      ],
    },
    {
      id: 'ec-evidence',
      label: 'Evidence & Artifacts',
      shortLabel: 'Evidence',
      score0to100:
        totalArtifacts > 0 ? Math.min(100, totalArtifacts * 20) : 0,
      hasData: totalArtifacts > 0,
      rawSummary:
        totalArtifacts > 0
          ? `${totalArtifacts} artifact/evidence note(s) across ${evidencedEcs.length} activity(ies)`
          : 'No data yet',
      formula: 'min(100, totalAttachedArtifactsAndEvidencedMilestones × 20)',
      recordCount: evidencedEcs.length,
      evidenceCount: totalArtifacts,
      underlyingItems: evidencedEcs.map((e) => ({
        id: e.id,
        title: e.title,
        subtitle: `${e.evidence.length} supporting document/link(s)`,
        status: e.status,
      })),
    },
    {
      id: 'ec-reflections',
      label: 'Personal Reflections',
      shortLabel: 'Reflections',
      score0to100:
        reflectionCount > 0 ? Math.min(100, reflectionCount * 25) : 0,
      hasData: reflectionCount > 0,
      rawSummary:
        reflectionCount > 0
          ? `${reflectionJournals.length} personal reflection(s) · ${reflectionActs.length} m19 audit(s)`
          : 'No data yet',
      formula: 'min(100, (completedPersonalReflections + verifiedM19Records) × 25)',
      recordCount: reflectionCount,
      evidenceCount: reflectionCount,
      underlyingItems: [
        ...reflectionJournals.map((j) => ({
          id: j.id,
          title: j.title,
          subtitle: `Student Personal Journal · ${j.date}`,
          status: j.status,
        })),
        ...reflectionActs.map((a) => ({
          id: a.id,
          title: a.title,
          subtitle: `Reflection / Audit (m19) · ${a.activityDate}`,
          status: a.status,
        })),
      ],
    },
  ];

  return {
    hasAnyData: dimensions.some((d) => d.hasData),
    activeDimensionsCount: dimensions.filter((d) => d.hasData).length,
    dimensions,
  };
}

/* ============================================================================
 * STAGE 5.4.1 — HOME HUB VISUAL ANALYTICS, REFLECTION/XP AUDIT, QUESTS AUDIT
 * & RICH 19-ITEM MATRIX CARD INTELLIGENCE
 * Strict Evidence-First Guarantees:
 * - Zero invented historical activity, zero fake scores, zero inflation.
 * - Opening a page or creating a planned/started/attempted item NEVER counts
 *   as completed time, XP, streaks, or verified mastery.
 * ========================================================================== */

export interface CalendarMonthGridCell {
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  weekdayShort: string;
  inCurrentMonth: boolean;
  completedCount: number;
  inProgressCount: number;
  plannedCount: number;
  completedMinutes: number;
  intensity: 0 | 1 | 2 | 3 | 4;
  dominantCategoryId: string | null;
  dominantCategoryLabel: string | null;
  dominantColor: string | null;
  categoriesInvolved: { id: string; label: string; color: string; minutes: number; count: number }[];
  records: ActivityRecord[];
}

export function computeCalendarMonthHeatmap(
  activities: ActivityRecord[],
  categories: MatrixCategoryItem[],
  year: number,
  monthZeroIndexed: number,
  categoryFilterId: string = 'all'
): CalendarMonthGridCell[] {
  const catLookup = new Map(categories.map((c) => [c.id, c]));
  const scoped =
    categoryFilterId === 'all'
      ? activities
      : activities.filter((a) => a.categoryId === categoryFilterId);

  const byDate = new Map<string, ActivityRecord[]>();
  for (const a of scoped) {
    const list = byDate.get(a.activityDate) ?? [];
    list.push(a);
    byDate.set(a.activityDate, list);
  }

  const firstOfMonth = new Date(year, monthZeroIndexed, 1);
  const startWeekday = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const totalSlots = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const cells: CalendarMonthGridCell[] = [];

  for (let idx = 0; idx < totalSlots; idx++) {
    const d = new Date(year, monthZeroIndexed, 1 - startWeekday + idx);
    const inCurrentMonth = d.getMonth() === monthZeroIndexed && d.getFullYear() === year;
    const iso = toLocalIsoDate(d);
    const records = byDate.get(iso) ?? [];

    const completed = records.filter((a) => isSubstantiatedCompletion(a.status));
    const plannedCount = records.filter((a) => a.status === 'planned').length;
    const inProgressCount = records.filter(
      (a) => a.status === 'started' || a.status === 'attempted'
    ).length;

    const catStats = new Map<string, { minutes: number; count: number }>();
    let completedMinutes = 0;

    for (const a of completed) {
      const mins = a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0;
      completedMinutes += mins;
      const prev = catStats.get(a.categoryId) ?? { minutes: 0, count: 0 };
      catStats.set(a.categoryId, { minutes: prev.minutes + mins, count: prev.count + 1 });
    }

    const categoriesInvolved = Array.from(catStats.entries())
      .map(([id, s]) => {
        const cat = catLookup.get(id);
        return {
          id,
          label: cat?.shortLabel ?? id,
          color: cat?.color ?? '#8168A8',
          minutes: s.minutes,
          count: s.count,
        };
      })
      .sort((a, b) => b.minutes - a.minutes || b.count - a.count);

    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (completed.length > 0 || completedMinutes > 0) {
      if (completedMinutes >= 180 || completed.length >= 4) intensity = 4;
      else if (completedMinutes >= 90 || completed.length >= 3) intensity = 3;
      else if (completedMinutes >= 30 || completed.length >= 2) intensity = 2;
      else intensity = 1;
    }

    const top = categoriesInvolved[0] ?? null;
    cells.push({
      date: iso,
      dayOfMonth: d.getDate(),
      weekdayShort: weekdays[d.getDay()],
      inCurrentMonth,
      completedCount: completed.length,
      inProgressCount,
      plannedCount,
      completedMinutes,
      intensity,
      dominantCategoryId: top?.id ?? null,
      dominantCategoryLabel: top?.label ?? null,
      dominantColor: top?.color ?? null,
      categoriesInvolved,
      records,
    });
  }

  return cells;
}

/* ---------------- PERSONAL REFLECTION STREAKS & XP AUDIT ---------------- */

export interface ReflectionRadarAxis {
  id: string;
  label: string;
  shortLabel: string;
  score0to100: number;
  hasData: boolean;
  rawValueLabel: string;
  formula: string;
  recordCount: number;
  dateRange: string;
}

export interface ReflectionHistoryItem {
  id: string;
  source: 'journal' | 'activity';
  title: string;
  date: string;
  status: EvidenceStatus;
  isCompleted: boolean;
  summary: string;
  keyLearning?: string;
  missedTasks?: string;
  xpAwarded: number;
}

export interface ReflectionConsistencyDay {
  date: string;
  weekday: string;
  hasCompletedReflection: boolean;
  hasCompletedStudy: boolean;
  completedMinutes: number;
  xpEarned: number;
}

export interface ReflectionConsistencyWeek {
  label: string;
  startDate: string;
  endDate: string;
  activeStudyDays: number;
  reflectionCount: number;
  completedMinutes: number;
  xpEarned: number;
}

export interface ReflectionStreaksAuditReport {
  hasAnyData: boolean;
  activeAxesCount: number;
  radarAxes: ReflectionRadarAxis[];
  levelInfo: LevelProgressionInfo;
  currentStreakDays: number;
  longestStreakDays: number;
  xpBreakdown: {
    timedStudyXp: number;
    deliverableXp: number;
    verificationBonusXp: number;
    zeroXpUnfinishedCount: number;
  };
  reflectionCounts: {
    total: number;
    completed: number;
    inProgress: number;
    planned: number;
    completionRatePct: number | null;
  };
  dailyConsistency7d: ReflectionConsistencyDay[];
  weeklyConsistency4w: ReflectionConsistencyWeek[];
  history: ReflectionHistoryItem[];
}

export function computeReflectionStreaksAudit(params: {
  activities: ActivityRecord[];
  journals: JournalEntry[];
  referenceDateStr?: string;
}): ReflectionStreaksAuditReport {
  const { activities, journals } = params;
  const refDate = params.referenceDateStr ? new Date(`${params.referenceDateStr}T12:00:00`) : new Date();
  const todayIso = toLocalIsoDate(refDate);
  const progress = computeEvidenceProgress(activities);
  const levelInfo = computeLevelProgression(progress.totalXp);

  // Deduplicate reflections: personal journals + m19 activities not already linked to a personal journal
  const personalJournals = journals.filter((j) => j.section === 'student_personal');
  const linkedActIds = new Set(
    personalJournals.map((j) => j.linkedActivityId).filter((id): id is string => Boolean(id))
  );
  const standaloneM19 = activities.filter(
    (a) => a.categoryId === 'm19' && !linkedActIds.has(a.id)
  );

  const history: ReflectionHistoryItem[] = [
    ...personalJournals.map((j) => {
      const linkedAct = j.linkedActivityId
        ? activities.find((a) => a.id === j.linkedActivityId)
        : undefined;
      return {
        id: j.id,
        source: 'journal' as const,
        title: j.title,
        date: j.date,
        status: j.status,
        isCompleted: isSubstantiatedCompletion(j.status),
        summary:
          j.reflections?.trim() ||
          j.dailyActivities?.trim() ||
          j.personalDevelopment?.trim() ||
          'Personal reflection journal entry',
        keyLearning: j.keyLearning?.trim() || undefined,
        missedTasks: j.missedTasks?.trim() || undefined,
        xpAwarded: linkedAct?.xpAwarded ?? 0,
      };
    }),
    ...standaloneM19.map((a) => ({
      id: a.id,
      source: 'activity' as const,
      title: a.title,
      date: a.activityDate,
      status: a.status,
      isCompleted: isSubstantiatedCompletion(a.status),
      summary: a.description || a.learningOutcome || 'Reflection & XP audit record',
      keyLearning: a.learningOutcome || undefined,
      missedTasks: undefined,
      xpAwarded: a.xpAwarded,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const completedReflections = history.filter((h) => h.isCompleted);
  const inProgressReflections = history.filter(
    (h) => h.status === 'started' || h.status === 'attempted'
  );
  const plannedReflections = history.filter((h) => h.status === 'planned');
  const reflectionCompletionPct =
    history.length > 0
      ? Number(((completedReflections.length / history.length) * 100).toFixed(1))
      : null;

  // Transparent XP source breakdown from substantiated activities
  const completedActivities = activities.filter((a) => isSubstantiatedCompletion(a.status));
  let timedStudyXp = 0;
  let deliverableXp = 0;
  let verificationBonusXp = 0;
  for (const a of completedActivities) {
    const hasProof = a.evidence.length > 0 || Boolean(a.assessment);
    const bonus =
      a.status === 'mastered' && hasProof
        ? 15
        : (a.status === 'assessed' || a.status === 'verified') && hasProof
        ? 10
        : 0;
    const base = Math.max(0, a.xpAwarded - bonus);
    if (a.durationMinutes && a.durationMinutes > 0) {
      timedStudyXp += base;
    } else {
      deliverableXp += base;
    }
    verificationBonusXp += bonus;
  }
  const zeroXpUnfinishedCount = activities.filter(
    (a) => !isSubstantiatedCompletion(a.status)
  ).length;

  // Daily consistency (last 7 calendar days)
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dailyConsistency7d: ReflectionConsistencyDay[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(refDate);
    d.setDate(refDate.getDate() - offset);
    const iso = toLocalIsoDate(d);
    const dayCompleted = completedActivities.filter((a) => a.activityDate === iso);
    const dayMins = dayCompleted.reduce(
      (s, a) => s + (a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0),
      0
    );
    const dayXp = dayCompleted.reduce((s, a) => s + Math.max(0, a.xpAwarded), 0);
    const hasCompletedReflection = completedReflections.some((r) => r.date === iso);
    dailyConsistency7d.push({
      date: iso,
      weekday: weekdays[d.getDay()],
      hasCompletedReflection,
      hasCompletedStudy: dayCompleted.length > 0,
      completedMinutes: dayMins,
      xpEarned: dayXp,
    });
  }

  // Weekly consistency (last 4 7-day rolling windows)
  const weeklyConsistency4w: ReflectionConsistencyWeek[] = [];
  for (let w = 3; w >= 0; w--) {
    const endD = new Date(refDate);
    endD.setDate(refDate.getDate() - w * 7);
    const startD = new Date(endD);
    startD.setDate(endD.getDate() - 6);
    const startIso = toLocalIsoDate(startD);
    const endIso = toLocalIsoDate(endD);
    const wkCompleted = completedActivities.filter(
      (a) => a.activityDate >= startIso && a.activityDate <= endIso
    );
    const activeStudyDays = new Set(wkCompleted.map((a) => a.activityDate)).size;
    const wkReflections = completedReflections.filter(
      (r) => r.date >= startIso && r.date <= endIso
    ).length;
    const wkMins = wkCompleted.reduce(
      (s, a) => s + (a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0),
      0
    );
    const wkXp = wkCompleted.reduce((s, a) => s + Math.max(0, a.xpAwarded), 0);
    weeklyConsistency4w.push({
      label: w === 0 ? 'This Wk' : w === 1 ? '1w Ago' : `${w}w Ago`,
      startDate: startIso,
      endDate: endIso,
      activeStudyDays,
      reflectionCount: wkReflections,
      completedMinutes: wkMins,
      xpEarned: wkXp,
    });
  }

  // 6-Axis Reflection & Learning Radar (strictly evidence-based)
  const activeDays7 = dailyConsistency7d.filter((d) => d.hasCompletedStudy).length;
  const reflectionDays14Start = addDaysIso(refDate, -13);
  const completedRef14 = completedReflections.filter(
    (r) => r.date >= reflectionDays14Start && r.date <= todayIso
  );
  const insightsLoggedCount =
    personalJournals.filter((j) => isSubstantiatedCompletion(j.status) && Boolean(j.keyLearning?.trim())).length +
    completedActivities.filter((a) => Boolean(a.learningOutcome?.trim())).length;
  const honestAuditCount =
    personalJournals.filter(
      (j) =>
        isSubstantiatedCompletion(j.status) &&
        Boolean(j.goals?.trim() || j.missedTasks?.trim())
    ).length +
    standaloneM19.filter((a) => isSubstantiatedCompletion(a.status)).length;
  const evidencedCompleted = completedActivities.filter((a) => a.evidence.length > 0).length;
  const evidenceRatioPct =
    completedActivities.length > 0
      ? Math.round((evidencedCompleted / completedActivities.length) * 100)
      : 0;

  const radarAxes: ReflectionRadarAxis[] = [
    {
      id: 'ref-daily-rhythm',
      label: 'Daily Consistency (7d)',
      shortLabel: 'Daily 7d',
      score0to100: activeDays7 > 0 ? Math.round((activeDays7 / 7) * 100) : 0,
      hasData: activeDays7 > 0,
      rawValueLabel: activeDays7 > 0 ? `${activeDays7} / 7 active day(s)` : 'No data yet',
      formula: 'round(verifiedActiveDaysLast7 / 7 × 100)',
      recordCount: activeDays7,
      dateRange: `${dailyConsistency7d[0]?.date ?? todayIso} – ${todayIso}`,
    },
    {
      id: 'ref-reflection-cadence',
      label: 'Reflection Cadence (14d)',
      shortLabel: 'Reflections',
      score0to100:
        completedRef14.length > 0
          ? Math.min(100, Math.round((completedRef14.length / 7) * 100))
          : 0,
      hasData: completedRef14.length > 0,
      rawValueLabel:
        completedRef14.length > 0
          ? `${completedRef14.length} completed reflection(s)`
          : 'No data yet',
      formula: 'min(100, round(completedReflectionsLast14d / 7 × 100))',
      recordCount: completedRef14.length,
      dateRange: `${reflectionDays14Start} – ${todayIso}`,
    },
    {
      id: 'ref-insight-depth',
      label: 'Learning Insights Logged',
      shortLabel: 'Insights',
      score0to100:
        insightsLoggedCount > 0 ? Math.min(100, Math.round((insightsLoggedCount / 5) * 100)) : 0,
      hasData: insightsLoggedCount > 0,
      rawValueLabel:
        insightsLoggedCount > 0
          ? `${insightsLoggedCount} insight / outcome note(s)`
          : 'No data yet',
      formula: 'min(100, round(completedKeyLearningAndOutcomeNotes / 5 × 100))',
      recordCount: insightsLoggedCount,
      dateRange: 'All verified records',
    },
    {
      id: 'ref-honest-audit',
      label: 'Goal & Missed-Task Audit',
      shortLabel: 'Goal Audit',
      score0to100:
        honestAuditCount > 0 ? Math.min(100, Math.round((honestAuditCount / 4) * 100)) : 0,
      hasData: honestAuditCount > 0,
      rawValueLabel:
        honestAuditCount > 0 ? `${honestAuditCount} goal/audit reflection(s)` : 'No data yet',
      formula: 'min(100, round(completedGoalOrMissedTaskAudits / 4 × 100))',
      recordCount: honestAuditCount,
      dateRange: 'All verified records',
    },
    {
      id: 'ref-xp-momentum',
      label: 'Verified XP Momentum',
      shortLabel: 'XP Level',
      score0to100:
        progress.totalXp > 0
          ? Math.min(100, Math.max(8, Math.round((progress.totalXp / 250) * 100)))
          : 0,
      hasData: progress.totalXp > 0,
      rawValueLabel:
        progress.totalXp > 0
          ? `${progress.totalXp} XP (${levelInfo.levelLabel})`
          : 'No data yet',
      formula: 'min(100, round(totalVerifiedXp / 250 XP per level × 100))',
      recordCount: completedActivities.length,
      dateRange: 'All verified records',
    },
    {
      id: 'ref-evidence-integrity',
      label: 'Evidence Substantiation',
      shortLabel: 'Evidence %',
      score0to100: evidenceRatioPct,
      hasData: completedActivities.length > 0,
      rawValueLabel:
        completedActivities.length > 0
          ? `${evidenceRatioPct}% (${evidencedCompleted}/${completedActivities.length})`
          : 'No data yet',
      formula: 'round(completedActivitiesWithProof / totalCompletedActivities × 100)',
      recordCount: evidencedCompleted,
      dateRange: 'All verified records',
    },
  ];

  return {
    hasAnyData: radarAxes.some((a) => a.hasData) || history.length > 0,
    activeAxesCount: radarAxes.filter((a) => a.hasData).length,
    radarAxes,
    levelInfo,
    currentStreakDays: progress.currentStreakDays,
    longestStreakDays: progress.longestStreakDays,
    xpBreakdown: {
      timedStudyXp,
      deliverableXp,
      verificationBonusXp,
      zeroXpUnfinishedCount,
    },
    reflectionCounts: {
      total: history.length,
      completed: completedReflections.length,
      inProgress: inProgressReflections.length,
      planned: plannedReflections.length,
      completionRatePct: reflectionCompletionPct,
    },
    dailyConsistency7d,
    weeklyConsistency4w,
    history,
  };
}

/* ---------------- COMPLETED QUESTS & VERIFIED CHALLENGES AUDIT ---------------- */

export type ChallengeAuditBucket =
  | 'completed_verified'
  | 'completed_unverified'
  | 'attempted'
  | 'in_progress'
  | 'planned';

export interface ChallengeAuditRecord {
  id: string;
  title: string;
  date: string;
  categoryLabel: string;
  categoryColor: string;
  status: EvidenceStatus;
  bucket: ChallengeAuditBucket;
  xpAwarded: number;
  durationMinutes: number | null;
  scorePct: number | null;
  evidenceItems: { summary: string; type: string; sourceUrl?: string }[];
  originLabel: string;
  targetSection:
    | 'focus_matrix'
    | 'learning_intelligence'
    | 'essay_studio'
    | 'extracurricular_radar'
    | 'exploration_hub'
    | 'journals_library'
    | 'university_explorer';
}

export interface ChallengeHistoricalPoint {
  date: string;
  label: string;
  verifiedCount: number;
  avgAccuracyPct: number | null;
  xpEarned: number;
}

export interface QuestsChallengesAuditReport {
  hasAnyData: boolean;
  activeAxesCount: number;
  radarAxes: ReflectionRadarAxis[];
  counts: {
    completedVerified: number;
    completedUnverified: number;
    attempted: number;
    inProgress: number;
    planned: number;
    total: number;
  };
  historicalPerformance: ChallengeHistoricalPoint[];
  records: ChallengeAuditRecord[];
}

export function computeQuestsAndChallengesAudit(params: {
  activities: ActivityRecord[];
  categories: MatrixCategoryItem[];
  essays: EssayEntry[];
  journals: JournalEntry[];
  extracurriculars: ExtracurricularRecord[];
  universityNotes: UniversityResearchNote[];
}): QuestsChallengesAuditReport {
  const { activities, categories, essays, journals, extracurriculars, universityNotes } = params;
  const catLookup = new Map(categories.map((c) => [c.id, c]));

  const records: ChallengeAuditRecord[] = [];
  const linkedActIds = new Set<string>();

  // 1. Activities representing assessments, quests, labs, observations, milestones, writing, or verified challenges
  for (const a of activities) {
    const cat = catLookup.get(a.categoryId);
    const isCompleted = isSubstantiatedCompletion(a.status);
    const hasEvidence =
      a.evidence.length > 0 ||
      Boolean(a.assessment && a.assessment.totalQuestions > 0) ||
      Boolean(a.learningOutcome?.trim());

    const bucket: ChallengeAuditBucket = isCompleted
      ? hasEvidence
        ? 'completed_verified'
        : 'completed_unverified'
      : a.status === 'attempted'
      ? 'attempted'
      : a.status === 'started'
      ? 'in_progress'
      : 'planned';

    const scorePct =
      a.assessment && a.assessment.totalQuestions > 0
        ? Math.round((a.assessment.correctCount / a.assessment.totalQuestions) * 100)
        : null;

    const evidenceItems: ChallengeAuditRecord['evidenceItems'] = a.evidence.map((e) => ({
      summary: e.summary,
      type: e.type,
      sourceUrl: e.sourceUrl,
    }));
    if (a.assessment && a.assessment.totalQuestions > 0) {
      evidenceItems.unshift({
        summary: `Scored ${a.assessment.domain}: ${a.assessment.correctCount}/${a.assessment.totalQuestions} (${scorePct}%)`,
        type: 'assessment_result',
      });
    } else if (a.learningOutcome?.trim() && evidenceItems.length === 0) {
      evidenceItems.push({
        summary: a.learningOutcome.trim(),
        type: 'note',
      });
    }

    const targetSection: ChallengeAuditRecord['targetSection'] =
      a.module === 'essay'
        ? 'essay_studio'
        : a.module === 'academy' || a.module === 'test_prep' || Boolean(a.assessment)
        ? 'learning_intelligence'
        : a.module === 'exploration'
        ? 'exploration_hub'
        : a.module === 'university'
        ? 'university_explorer'
        : a.module === 'extracurricular' || a.module === 'opportunity'
        ? 'extracurricular_radar'
        : a.module === 'journal' || a.module === 'laboratory' || a.module === 'library'
        ? 'journals_library'
        : 'focus_matrix';

    records.push({
      id: a.id,
      title: a.title,
      date: a.activityDate,
      categoryLabel: cat?.shortLabel ?? a.categoryId,
      categoryColor: cat?.color ?? '#8168A8',
      status: a.status,
      bucket,
      xpAwarded: a.xpAwarded,
      durationMinutes: a.durationMinutes,
      scorePct,
      evidenceItems,
      originLabel: a.assessment
        ? `${a.assessment.domain} Assessment`
        : a.recordType.replace(/_/g, ' '),
      targetSection,
    });
    linkedActIds.add(a.id);
  }

  // 2. Completion Records Journal entries not already duplicated by linkedActivityId
  const completionJournals = journals.filter(
    (j) =>
      j.section === 'completion_records' &&
      (!j.linkedActivityId || !linkedActIds.has(j.linkedActivityId))
  );
  for (const j of completionJournals) {
    const isCompleted = isSubstantiatedCompletion(j.status);
    const hasEvidence = Boolean(j.evidenceSummary?.trim() || j.artifactRef?.trim() || j.sourceUrl?.trim());
    const bucket: ChallengeAuditBucket = isCompleted
      ? hasEvidence
        ? 'completed_verified'
        : 'completed_unverified'
      : j.status === 'attempted'
      ? 'attempted'
      : j.status === 'started'
      ? 'in_progress'
      : 'planned';

    const ev: ChallengeAuditRecord['evidenceItems'] = [];
    if (j.evidenceSummary?.trim()) {
      ev.push({ summary: j.evidenceSummary.trim(), type: 'note', sourceUrl: j.sourceUrl });
    }
    if (j.artifactRef?.trim()) {
      ev.push({ summary: `Artifact: ${j.artifactRef.trim()}`, type: 'file_ref' });
    }

    records.push({
      id: `j-${j.id}`,
      title: j.title,
      date: j.date,
      categoryLabel: 'Quests',
      categoryColor: catLookup.get('m18')?.color ?? '#B58A4E',
      status: j.status,
      bucket,
      xpAwarded: 0,
      durationMinutes: null,
      scorePct: null,
      evidenceItems: ev,
      originLabel: 'Completion Records Archive',
      targetSection: 'journals_library',
    });
  }

  // Sort newest first
  records.sort((a, b) => b.date.localeCompare(a.date));

  const counts = {
    completedVerified: records.filter((r) => r.bucket === 'completed_verified').length,
    completedUnverified: records.filter((r) => r.bucket === 'completed_unverified').length,
    attempted: records.filter((r) => r.bucket === 'attempted').length,
    inProgress: records.filter((r) => r.bucket === 'in_progress').length,
    planned: records.filter((r) => r.bucket === 'planned').length,
    total: records.length,
  };

  // Historical performance grouped by actual recorded dates (up to latest 10 active dates)
  const byDate = new Map<string, ChallengeAuditRecord[]>();
  for (const r of records) {
    if (r.bucket === 'completed_verified' || r.bucket === 'completed_unverified') {
      const list = byDate.get(r.date) ?? [];
      list.push(r);
      byDate.set(r.date, list);
    }
  }
  const historicalPerformance: ChallengeHistoricalPoint[] = Array.from(byDate.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-10)
    .map(([date, list]) => {
      const scored = list.filter((x) => x.scorePct !== null);
      const avgAcc =
        scored.length > 0
          ? Math.round(scored.reduce((s, x) => s + (x.scorePct ?? 0), 0) / scored.length)
          : null;
      return {
        date,
        label: date.slice(5), // MM-DD
        verifiedCount: list.filter((x) => x.bucket === 'completed_verified').length,
        avgAccuracyPct: avgAcc,
        xpEarned: list.reduce((s, x) => s + x.xpAwarded, 0),
      };
    });

  // 6-Axis Demonstrated Skills & Completed Challenges Radar
  const completedActs = activities.filter((a) => isSubstantiatedCompletion(a.status));
  const scoredAssessments = completedActs.filter(
    (a) => a.assessment && a.assessment.totalQuestions > 0
  );
  const overallAcc =
    scoredAssessments.length > 0
      ? Math.round(
          (scoredAssessments.reduce((s, a) => s + (a.assessment?.correctCount ?? 0), 0) /
            Math.max(
              1,
              scoredAssessments.reduce((s, a) => s + (a.assessment?.totalQuestions ?? 0), 0)
            )) *
            100
        )
      : null;

  const activeEssays = essays.filter((e) => !e.isTrashed);
  const writingProofCount =
    activeEssays.filter((e) => isSubstantiatedCompletion(e.status) || e.revisions.length > 0)
      .length + completedActs.filter((a) => a.categoryId === 'm06' || a.categoryId === 'm03').length;

  const stemLabCount =
    completedActs.filter((a) => a.categoryId === 'm02' || a.categoryId === 'm17').length +
    journals.filter((j) => j.section === 'laboratory' && isSubstantiatedCompletion(j.status)).length;

  const observatoryCount =
    completedActs.filter((a) => a.categoryId === 'm15' || a.categoryId === 'm16').length +
    journals.filter((j) => j.section === 'exploration' && isSubstantiatedCompletion(j.status)).length;

  const projectLeadCount =
    extracurriculars.filter(
      (ec) => isSubstantiatedCompletion(ec.status) || ec.evidence.length > 0 || ec.milestones.some((m) => isSubstantiatedCompletion(m.status))
    ).length +
    completedActs.filter((a) => a.categoryId === 'm07' || a.categoryId === 'm14').length;

  const researchQuestCount =
    universityNotes.length +
    completedActs.filter((a) => a.categoryId === 'm18' || a.categoryId === 'm09' || a.categoryId === 'm10').length +
    completionJournals.filter((j) => isSubstantiatedCompletion(j.status)).length;

  const radarAxes: ReflectionRadarAxis[] = [
    {
      id: 'q-assessments',
      label: 'Scored Assessments',
      shortLabel: 'Assessments',
      score0to100: overallAcc !== null ? overallAcc : 0,
      hasData: overallAcc !== null,
      rawValueLabel:
        overallAcc !== null
          ? `${overallAcc}% across ${scoredAssessments.length} test(s)`
          : 'No data yet',
      formula: 'round(sum(correct) / sum(totalQuestions) × 100) from scored assessments',
      recordCount: scoredAssessments.length,
      dateRange: 'All scored records',
    },
    {
      id: 'q-writing',
      label: 'Writing & Essay Craft',
      shortLabel: 'Writing',
      score0to100: writingProofCount > 0 ? Math.min(100, writingProofCount * 20) : 0,
      hasData: writingProofCount > 0,
      rawValueLabel:
        writingProofCount > 0 ? `${writingProofCount} revised/completed work(s)` : 'No data yet',
      formula: 'min(100, (revisedOrCompletedEssays + verifiedWritingSessions) × 20)',
      recordCount: writingProofCount,
      dateRange: 'All verified records',
    },
    {
      id: 'q-stem-lab',
      label: 'STEM & Lab Inquiry',
      shortLabel: 'STEM & Lab',
      score0to100: stemLabCount > 0 ? Math.min(100, stemLabCount * 25) : 0,
      hasData: stemLabCount > 0,
      rawValueLabel: stemLabCount > 0 ? `${stemLabCount} math/lab record(s)` : 'No data yet',
      formula: 'min(100, (verifiedMathAndLabRecords + completedLabJournals) × 25)',
      recordCount: stemLabCount,
      dateRange: 'All verified records',
    },
    {
      id: 'q-observatory',
      label: 'Observatory Discovery',
      shortLabel: 'Observatory',
      score0to100: observatoryCount > 0 ? Math.min(100, observatoryCount * 25) : 0,
      hasData: observatoryCount > 0,
      rawValueLabel:
        observatoryCount > 0 ? `${observatoryCount} verified observation(s)` : 'No data yet',
      formula: 'min(100, (verifiedEarthAndDeepSpaceLogs + explorationJournals) × 25)',
      recordCount: observatoryCount,
      dateRange: 'All verified records',
    },
    {
      id: 'q-projects',
      label: 'Projects & Leadership',
      shortLabel: 'Leadership',
      score0to100: projectLeadCount > 0 ? Math.min(100, projectLeadCount * 25) : 0,
      hasData: projectLeadCount > 0,
      rawValueLabel:
        projectLeadCount > 0 ? `${projectLeadCount} substantiated item(s)` : 'No data yet',
      formula: 'min(100, (evidencedExtracurriculars + verifiedProjectMilestones) × 25)',
      recordCount: projectLeadCount,
      dateRange: 'All verified records',
    },
    {
      id: 'q-quests',
      label: 'Quests & Research',
      shortLabel: 'Quests',
      score0to100: researchQuestCount > 0 ? Math.min(100, researchQuestCount * 20) : 0,
      hasData: researchQuestCount > 0,
      rawValueLabel:
        researchQuestCount > 0 ? `${researchQuestCount} verified quest/note(s)` : 'No data yet',
      formula: 'min(100, (verifiedQuests + completionRecords + universityNotes) × 20)',
      recordCount: researchQuestCount,
      dateRange: 'All verified records',
    },
  ];

  return {
    hasAnyData: radarAxes.some((a) => a.hasData) || records.length > 0,
    activeAxesCount: radarAxes.filter((a) => a.hasData).length,
    radarAxes,
    counts,
    historicalPerformance,
    records,
  };
}

/* ---------------- RICH 19-ITEM MATRIX CARD INTELLIGENCE ---------------- */

export interface MatrixCategoryCardMeta {
  categoryId: string;
  currentStatusLabel:
    | 'No activity yet'
    | 'Mastered'
    | 'Verified'
    | 'Completed'
    | 'In Progress'
    | 'Planned Only';
  statusTone: 'neutral' | 'sage' | 'earth' | 'secondary' | 'primary';
  lastActivityDate: string | null;
  evidenceCount: number;
  evidenceSummary: string;
  outstandingCount: number;
  outstandingSummary: string;
  nextDeadline: { date: string; label: string } | null;
  progressPct: number;
  actualProgressLabel: string;
}

export function computeMatrixCardsMetadata(params: {
  activities: ActivityRecord[];
  categories: MatrixCategoryItem[];
  essays: EssayEntry[];
  journals: JournalEntry[];
  universityNotes: UniversityResearchNote[];
  extracurriculars: ExtracurricularRecord[];
  opportunities: OpportunityRecord[];
  timeframe: AnalyticsTimeframe;
}): Record<string, MatrixCategoryCardMeta> {
  const {
    activities,
    categories,
    essays,
    journals,
    universityNotes,
    extracurriculars,
    opportunities,
    timeframe,
  } = params;
  const scoped = filterActivitiesByTimeframe(activities, timeframe);
  const todayIso = toLocalIsoDate(new Date());
  const result: Record<string, MatrixCategoryCardMeta> = {};

  for (const cat of categories) {
    const allCatActs = activities.filter((a) => a.categoryId === cat.id);
    const periodActs = scoped.filter((a) => a.categoryId === cat.id);

    // Cross-module real records tied to this category (never fabricates time/XP)
    let linkedEvidenceCount = 0;
    let linkedExtraDates: string[] = [];
    let linkedCompletedCount = 0;
    let linkedOutstandingCount = 0;
    let linkedDeadlines: { date: string; label: string }[] = [];

    if (cat.id === 'm01') {
      const allTimedCompleted = activities.filter(
        (a) => isSubstantiatedCompletion(a.status) && (a.durationMinutes ?? 0) > 0
      );
      const periodTimedCompleted = scoped.filter(
        (a) => isSubstantiatedCompletion(a.status) && (a.durationMinutes ?? 0) > 0
      );
      linkedEvidenceCount += allTimedCompleted.length;
      linkedCompletedCount += periodTimedCompleted.length;
      linkedExtraDates = allTimedCompleted.map((a) => a.activityDate);
    } else if (cat.id === 'm06') {
      const activeEssays = essays.filter((e) => !e.isTrashed);
      linkedEvidenceCount += activeEssays.reduce((s, e) => s + e.revisions.length, 0);
      linkedCompletedCount += activeEssays.filter((e) => isSubstantiatedCompletion(e.status)).length;
      linkedOutstandingCount += activeEssays.filter((e) => !isSubstantiatedCompletion(e.status)).length;
      linkedExtraDates = activeEssays.map((e) => e.updatedAt.slice(0, 10));
    } else if (cat.id === 'm09' || cat.id === 'm11') {
      linkedEvidenceCount += universityNotes.length;
      linkedCompletedCount += universityNotes.length;
      linkedExtraDates = universityNotes.map((n) => n.verifiedDate || n.updatedAt.slice(0, 10));
    } else if (cat.id === 'm10') {
      linkedEvidenceCount += opportunities.filter((o) => Boolean(o.officialUrl.trim())).length;
      linkedOutstandingCount += opportunities.filter(
        (o) => o.applicationStatus !== 'submitted' && o.applicationStatus !== 'outcome_recorded'
      ).length;
      linkedExtraDates = opportunities.map((o) => o.updatedAt.slice(0, 10));
      linkedDeadlines = opportunities
        .filter((o) => /^\d{4}-\d{2}-\d{2}$/.test(o.deadline) && o.deadline >= todayIso)
        .map((o) => ({ date: o.deadline, label: o.title }));
    } else if (cat.id === 'm12') {
      const books = journals.filter((j) => j.section === 'ebook_library');
      linkedEvidenceCount += books.filter((b) => Boolean(b.readingNotes?.trim() || b.sourceUrl?.trim())).length;
      linkedCompletedCount += books.filter((b) => isSubstantiatedCompletion(b.status)).length;
      linkedOutstandingCount += books.filter((b) => !isSubstantiatedCompletion(b.status)).length;
      linkedExtraDates = books.map((b) => b.date);
    } else if (cat.id === 'm07' || cat.id === 'm14') {
      const relevant = extracurriculars.filter((ec) =>
        cat.id === 'm07'
          ? ec.category === 'Engineering / CS Project' || ec.category === 'Research'
          : true
      );
      linkedEvidenceCount += relevant.reduce((s, e) => s + e.evidence.length, 0);
      linkedCompletedCount += relevant.filter((e) => isSubstantiatedCompletion(e.status)).length;
      linkedOutstandingCount += relevant.filter((e) => !isSubstantiatedCompletion(e.status)).length;
      linkedExtraDates = relevant.map((e) => e.updatedAt.slice(0, 10));
    } else if (cat.id === 'm15' || cat.id === 'm16') {
      const exp = journals.filter(
        (j) =>
          j.section === 'exploration' &&
          (cat.id === 'm16'
            ? j.observatoryMode === 'Deep Space Finder'
            : j.observatoryMode !== 'Deep Space Finder')
      );
      linkedEvidenceCount += exp.length;
      linkedCompletedCount += exp.filter((j) => isSubstantiatedCompletion(j.status)).length;
      linkedExtraDates = exp.map((j) => j.date);
    } else if (cat.id === 'm17') {
      const labs = journals.filter((j) => j.section === 'laboratory');
      linkedEvidenceCount += labs.filter((j) => Boolean(j.findings?.trim() || j.observations?.trim())).length;
      linkedCompletedCount += labs.filter((j) => isSubstantiatedCompletion(j.status)).length;
      linkedOutstandingCount += labs.filter((j) => !isSubstantiatedCompletion(j.status)).length;
      linkedExtraDates = labs.map((j) => j.date);
    } else if (cat.id === 'm18') {
      const compJ = journals.filter((j) => j.section === 'completion_records');
      linkedEvidenceCount += compJ.filter((j) => Boolean(j.evidenceSummary?.trim() || j.artifactRef?.trim())).length;
      linkedCompletedCount += compJ.filter((j) => isSubstantiatedCompletion(j.status)).length;
      linkedExtraDates = compJ.map((j) => j.date);
    } else if (cat.id === 'm19') {
      const pers = journals.filter((j) => j.section === 'student_personal');
      linkedEvidenceCount += pers.filter((j) => Boolean(j.reflections?.trim() || j.keyLearning?.trim())).length;
      linkedCompletedCount += pers.filter((j) => isSubstantiatedCompletion(j.status)).length;
      linkedOutstandingCount += pers.filter((j) => !isSubstantiatedCompletion(j.status)).length;
      linkedExtraDates = pers.map((j) => j.date);
    }

    const periodCompleted = periodActs.filter((a) => isSubstantiatedCompletion(a.status));
    const periodMinutes = periodCompleted.reduce(
      (s, a) => s + (a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0),
      0
    );
    const periodInProgress = periodActs.filter(
      (a) => a.status === 'started' || a.status === 'attempted'
    ).length;
    const periodPlanned = periodActs.filter((a) => a.status === 'planned').length;

    const allCompleted = allCatActs.filter((a) => isSubstantiatedCompletion(a.status));
    const allInProgress = allCatActs.filter(
      (a) => a.status === 'started' || a.status === 'attempted'
    ).length;
    const allPlanned = allCatActs.filter((a) => a.status === 'planned').length;

    const hasMastered = allCatActs.some((a) => a.status === 'mastered');
    const hasVerified = allCatActs.some((a) => a.status === 'verified' || a.status === 'assessed');

    let currentStatusLabel: MatrixCategoryCardMeta['currentStatusLabel'] = 'No activity yet';
    let statusTone: MatrixCategoryCardMeta['statusTone'] = 'neutral';
    if (hasMastered) {
      currentStatusLabel = 'Mastered';
      statusTone = 'primary';
    } else if (hasVerified) {
      currentStatusLabel = 'Verified';
      statusTone = 'sage';
    } else if (allCompleted.length > 0 || linkedCompletedCount > 0) {
      currentStatusLabel = 'Completed';
      statusTone = 'sage';
    } else if (allInProgress > 0) {
      currentStatusLabel = 'In Progress';
      statusTone = 'earth';
    } else if (allPlanned > 0 || linkedOutstandingCount > 0) {
      currentStatusLabel = 'Planned Only';
      statusTone = 'secondary';
    }

    const allDates = [
      ...allCatActs.map((a) => a.activityDate),
      ...linkedExtraDates,
    ]
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();
    const lastActivityDate = allDates.length > 0 ? allDates[allDates.length - 1] : null;

    const activityEvidenceCount = allCatActs.reduce(
      (s, a) => s + a.evidence.length + (a.assessment ? 1 : 0),
      0
    );
    const evidenceCount = activityEvidenceCount + linkedEvidenceCount;
    const evidenceSummary =
      evidenceCount > 0 ? `${evidenceCount} recorded proof item${evidenceCount === 1 ? '' : 's'}` : 'No evidence yet';

    const outstandingCount = allInProgress + allPlanned + linkedOutstandingCount;
    const outstandingSummary =
      outstandingCount > 0
        ? `${outstandingCount} open item${outstandingCount === 1 ? '' : 's'}`
        : 'None';

    // Upcoming real deadlines from planned future activities or opportunity deadlines
    const futurePlanned = allCatActs
      .filter((a) => !isSubstantiatedCompletion(a.status) && a.activityDate >= todayIso)
      .map((a) => ({ date: a.activityDate, label: a.title }));
    const allDeadlines = [...linkedDeadlines, ...futurePlanned].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const nextDeadline = allDeadlines[0] ?? null;

    const totalInPeriod = periodCompleted.length + periodInProgress + periodPlanned;
    const weeklyTarget = cat.weeklyTargetMinutes ?? 120;
    const progressPct =
      periodMinutes > 0 && timeframe === 'weekly'
        ? Math.min(100, Math.round((periodMinutes / weeklyTarget) * 100))
        : totalInPeriod > 0
        ? Math.round((periodCompleted.length / totalInPeriod) * 100)
        : linkedCompletedCount > 0
        ? Math.min(100, linkedCompletedCount * 25)
        : 0;

    const actualProgressLabel =
      periodMinutes > 0
        ? `${periodMinutes >= 60 ? `${(periodMinutes / 60).toFixed(1)}h` : `${periodMinutes}m`} · ${periodCompleted.length} done`
        : periodCompleted.length > 0
        ? `${periodCompleted.length} verified record${periodCompleted.length === 1 ? '' : 's'}`
        : linkedCompletedCount > 0
        ? `${linkedCompletedCount} linked record${linkedCompletedCount === 1 ? '' : 's'}`
        : 'No data yet';

    result[cat.id] = {
      categoryId: cat.id,
      currentStatusLabel,
      statusTone,
      lastActivityDate,
      evidenceCount,
      evidenceSummary,
      outstandingCount,
      outstandingSummary,
      nextDeadline,
      progressPct,
      actualProgressLabel,
    };
  }

  return result;
}
