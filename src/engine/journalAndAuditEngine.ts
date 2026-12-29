import {
  ActivityRecord,
  AssessmentDomain,
  CalendarEventKind,
  ExtracurricularRecord,
  JournalEntry,
  JournalSection,
  MatrixCategoryItem,
  OpportunityRecord,
  PersonalJournalCategoryId,
  UniversityProfile,
} from '../types/foundation';
import type {
  AdaptiveCourse,
  CoreLearningPathwayId,
  StudyDocumentRecord,
  UnitMasteryRecord,
  XpAuditEntry,
} from '../types/adaptiveLearning';
import { getEffectiveActivityXp, isSubstantiatedCompletion } from './evidenceEngine';

export interface PersonalJournalCategoryMeta {
  id: PersonalJournalCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  defaultSection: JournalSection;
  matrixIds: string[];
  color: string;
}

export const PERSONAL_JOURNAL_CATEGORIES: PersonalJournalCategoryMeta[] = [
  {
    id: 'mathematics',
    label: 'Mathematics',
    shortLabel: 'Mathematics',
    description: 'Problem sets, proofs, calculus, algebra, mastery quizzes, and error logs.',
    defaultSection: 'student_personal',
    matrixIds: ['m02'],
    color: '#6366F1',
  },
  {
    id: 'english_literature',
    label: 'English Language & Literature',
    shortLabel: 'English & Lit',
    description: 'Close reading, rhetoric, literary analysis, grammar, and vocabulary mastery.',
    defaultSection: 'student_personal',
    matrixIds: ['m03'],
    color: '#0EA5E9',
  },
  {
    id: 'sat_act',
    label: 'SAT & ACT',
    shortLabel: 'SAT & ACT',
    description: 'Official practice tests, uploaded study PDFs, timed drills, and score logs.',
    defaultSection: 'completion_records',
    matrixIds: ['m04'],
    color: '#8B5CF6',
  },
  {
    id: 'ielts_det_toefl',
    label: 'IELTS, DET & TOEFL',
    shortLabel: 'IELTS / DET / TOEFL',
    description: 'Language proficiency preparation, band scores, listening, reading, and speaking logs.',
    defaultSection: 'completion_records',
    matrixIds: ['m05'],
    color: '#14B8A6',
  },
  {
    id: 'essay_studio',
    label: 'Essay Studio',
    shortLabel: 'Essay Studio',
    description: 'Personal statements, supplemental essays, and preserved original vs. revised drafts.',
    defaultSection: 'student_personal',
    matrixIds: ['m06'],
    color: '#EC4899',
  },
  {
    id: 'university_research',
    label: 'University Admissions Research',
    shortLabel: 'University Research',
    description: 'Verified official admissions policies, CDS data, faculty notes, and institutional fit.',
    defaultSection: 'custom_workspace',
    matrixIds: ['m09'],
    color: '#F59E0B',
  },
  {
    id: 'scholarship_aid',
    label: 'Scholarship & Financial Aid',
    shortLabel: 'Scholarships & Aid',
    description: 'Country funding opportunities, eligibility checks, aid policies, and application logs.',
    defaultSection: 'custom_workspace',
    matrixIds: ['m10'],
    color: '#10B981',
  },
  {
    id: 'business_academy',
    label: 'Business Academy',
    shortLabel: 'Business Academy',
    description: 'Business foundations, entrepreneurship, digital startups, finance, and internship prep.',
    defaultSection: 'completion_records',
    matrixIds: ['m08'],
    color: '#F97316',
  },
  {
    id: 'projects_milestones',
    label: 'Projects & Milestones',
    shortLabel: 'Projects & Milestones',
    description: 'Engineering builds, CS prototypes, research milestones, and shipped deliverables.',
    defaultSection: 'completion_records',
    matrixIds: ['m07', 'm11'],
    color: '#3B82F6',
  },
  {
    id: 'deep_space_astrophysics',
    label: 'Deep Space Finder & Astrophysics',
    shortLabel: 'Deep Space & Astro',
    description: 'Celestial observations, coordinates, spectroscopy notes, and astrophysics studies.',
    defaultSection: 'exploration',
    matrixIds: ['m16'],
    color: '#4F46E5',
  },
  {
    id: 'earth_hub_observatory',
    label: 'Earth Hub Observatory',
    shortLabel: 'Earth Observatory',
    description: 'Planetary monitoring, climate, satellite observations, and geography logs.',
    defaultSection: 'exploration',
    matrixIds: ['m15'],
    color: '#059669',
  },
  {
    id: 'laboratory_research',
    label: 'Laboratory Research & Experiments',
    shortLabel: 'Laboratory Research',
    description: 'Hypotheses, experimental methods, empirical observations, and lab conclusions.',
    defaultSection: 'laboratory',
    matrixIds: ['m17'],
    color: '#06B6D4',
  },
  {
    id: 'textbook_curriculum',
    label: 'Textbook & Curriculum',
    shortLabel: 'Textbook & Curriculum',
    description: 'Textbook reading progress, country e-book shelves, syllabus chapters, and study notes.',
    defaultSection: 'ebook_library',
    matrixIds: ['m12', 'm13'],
    color: '#D97706',
  },
  {
    id: 'extracurricular_leadership',
    label: 'Extracurricular Activities & Leadership',
    shortLabel: 'Extracurriculars',
    description: 'Clubs, leadership roles, community impact, mentorship, and verified commitments.',
    defaultSection: 'custom_workspace',
    matrixIds: ['m14'],
    color: '#E11D48',
  },
  {
    id: 'personal_reflections',
    label: 'Personal Reflections',
    shortLabel: 'Personal Reflections',
    description: 'Daily growth logs, mindset check-ins, goals, missed tasks, and honest self-review.',
    defaultSection: 'student_personal',
    matrixIds: ['m01', 'm19'],
    color: '#9333EA',
  },
  {
    id: 'completed_quests',
    label: 'Completed Quests & Challenges',
    shortLabel: 'Quests & Challenges',
    description: 'Substantiated academic quests, mastery milestones, and completed focus sprints.',
    defaultSection: 'completion_records',
    matrixIds: ['m18'],
    color: '#0D9488',
  },
];

export const PERSONAL_JOURNAL_CATEGORY_MAP: Record<
  PersonalJournalCategoryId,
  PersonalJournalCategoryMeta
> = PERSONAL_JOURNAL_CATEGORIES.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {} as Record<PersonalJournalCategoryId, PersonalJournalCategoryMeta>);

export function inferPersonalJournalCategoryFromPathway(
  pathwayId: CoreLearningPathwayId
): PersonalJournalCategoryId {
  switch (pathwayId) {
    case 'mathematics':
    case 'entrance_exams':
      return 'mathematics';
    case 'english_literature':
      return 'english_literature';
    case 'sat_prep':
    case 'act_prep':
      return 'sat_act';
    case 'ielts_det':
    case 'toefl_prep':
    case 'german_testdaf':
    case 'chinese_hsk':
      return 'ielts_det_toefl';
    case 'essay_writing':
      return 'essay_studio';
    case 'business_academy':
      return 'business_academy';
    case 'computer_science':
      return 'projects_milestones';
    default:
      return 'textbook_curriculum';
  }
}

export function inferPersonalJournalCategoryFromDomain(
  domain?: AssessmentDomain
): PersonalJournalCategoryId | null {
  switch (domain) {
    case 'Mathematics':
    case 'Entrance Exam':
      return 'mathematics';
    case 'English':
      return 'english_literature';
    case 'SAT':
    case 'ACT':
      return 'sat_act';
    case 'IELTS':
    case 'DET':
    case 'TOEFL':
    case 'German':
    case 'HSK':
      return 'ielts_det_toefl';
    case 'Writing':
      return 'essay_studio';
    case 'Business':
      return 'business_academy';
    case 'Computer Science':
      return 'projects_milestones';
    default:
      return null;
  }
}

export function inferPersonalJournalCategoryFromActivity(
  activity: Pick<
    ActivityRecord,
    'categoryId' | 'module' | 'recordType' | 'subject' | 'title' | 'assessment'
  >
): PersonalJournalCategoryId {
  if (activity.assessment?.domain) {
    const byDomain = inferPersonalJournalCategoryFromDomain(activity.assessment.domain);
    if (byDomain) return byDomain;
  }
  if (activity.recordType === 'scholarship_research' || activity.categoryId === 'm10') {
    return 'scholarship_aid';
  }
  if (activity.recordType === 'university_research' || activity.categoryId === 'm09' || activity.module === 'university') {
    return 'university_research';
  }
  if (activity.module === 'essay' || activity.categoryId === 'm06' || activity.recordType === 'writing_revision' || activity.recordType === 'writing_session') {
    return 'essay_studio';
  }
  if (activity.categoryId === 'm02') return 'mathematics';
  if (activity.categoryId === 'm03') return 'english_literature';
  if (activity.categoryId === 'm04') return 'sat_act';
  if (activity.categoryId === 'm05') return 'ielts_det_toefl';
  if (activity.categoryId === 'm08') return 'business_academy';
  if (activity.categoryId === 'm07' || activity.categoryId === 'm11' || activity.recordType === 'project_milestone') {
    return 'projects_milestones';
  }
  if (activity.categoryId === 'm16') return 'deep_space_astrophysics';
  if (activity.categoryId === 'm15') return 'earth_hub_observatory';
  if (activity.categoryId === 'm17' || activity.module === 'laboratory' || activity.recordType === 'lab_experiment') {
    return 'laboratory_research';
  }
  if (activity.categoryId === 'm12' || activity.categoryId === 'm13' || activity.module === 'library' || activity.recordType === 'reading_progress') {
    return 'textbook_curriculum';
  }
  if (activity.categoryId === 'm14' || activity.module === 'extracurricular') {
    return 'extracurricular_leadership';
  }
  if (activity.categoryId === 'm18' || activity.recordType === 'quest_completion') {
    return 'completed_quests';
  }
  const combined = `${activity.subject ?? ''} ${activity.title}`.toLowerCase();
  if (combined.includes('sat') || combined.includes('act')) return 'sat_act';
  if (combined.includes('ielts') || combined.includes('toefl') || combined.includes('duolingo') || combined.includes('det')) {
    return 'ielts_det_toefl';
  }
  if (combined.includes('math') || combined.includes('calculus') || combined.includes('algebra')) {
    return 'mathematics';
  }
  if (combined.includes('business') || combined.includes('intern') || combined.includes('startup')) {
    return 'business_academy';
  }
  if (combined.includes('scholar') || combined.includes('financial aid')) return 'scholarship_aid';
  if (combined.includes('deep space') || combined.includes('astro') || combined.includes('nebula')) {
    return 'deep_space_astrophysics';
  }
  if (combined.includes('earth')) return 'earth_hub_observatory';
  return 'personal_reflections';
}

export function inferPersonalJournalCategoryFromJournal(
  entry: JournalEntry
): PersonalJournalCategoryId {
  if (entry.journalCategory && PERSONAL_JOURNAL_CATEGORY_MAP[entry.journalCategory]) {
    return entry.journalCategory;
  }
  if (entry.section === 'laboratory') return 'laboratory_research';
  if (entry.section === 'ebook_library') return 'textbook_curriculum';
  if (entry.section === 'exploration') {
    if (entry.observatoryMode === 'Deep Space Finder') return 'deep_space_astrophysics';
    return 'earth_hub_observatory';
  }
  const text = `${entry.title} ${entry.topic ?? ''} ${entry.relatedSubject ?? ''} ${entry.subject ?? ''} ${entry.customCategory ?? ''} ${(entry.tags ?? []).join(' ')}`.toLowerCase();
  if (text.includes('scholarship') || text.includes('financial aid') || entry.relatedOpportunityId) {
    return 'scholarship_aid';
  }
  if (entry.relatedUniversityId || text.includes('university') || text.includes('admissions')) {
    return 'university_research';
  }
  if (text.includes('essay') || text.includes('personal statement') || entry.originalContentSnapshot || entry.revisedContentSnapshot) {
    return 'essay_studio';
  }
  if (text.includes('sat') || text.includes('act ')) return 'sat_act';
  if (text.includes('ielts') || text.includes('toefl') || text.includes('duolingo') || text.includes('det')) {
    return 'ielts_det_toefl';
  }
  if (text.includes('math') || text.includes('calculus') || text.includes('algebra') || text.includes('geometry')) {
    return 'mathematics';
  }
  if (text.includes('english') || text.includes('literature') || text.includes('rhetoric')) {
    return 'english_literature';
  }
  if (text.includes('business') || text.includes('entrepreneur') || text.includes('internship')) {
    return 'business_academy';
  }
  if (text.includes('project') || text.includes('milestone') || text.includes('prototype')) {
    return 'projects_milestones';
  }
  if (text.includes('extracurricular') || text.includes('leadership') || text.includes('club')) {
    return 'extracurricular_leadership';
  }
  if (text.includes('textbook') || text.includes('curriculum') || text.includes('syllabus')) {
    return 'textbook_curriculum';
  }
  if (entry.section === 'completion_records' || text.includes('quest') || text.includes('challenge')) {
    return 'completed_quests';
  }
  return 'personal_reflections';
}

/**
 * Automatically builds a structured 10-field Central Development Journal entry from a substantiated ActivityRecord.
 */
export function buildAutoJournalFromActivity(
  activity: ActivityRecord,
  existingEntry?: JournalEntry
): JournalEntry {
  const categoryId = inferPersonalJournalCategoryFromActivity(activity);
  const categoryMeta = PERSONAL_JOURNAL_CATEGORY_MAP[categoryId];
  const now = new Date().toISOString();
  const timeStr = activity.startTime
    ? activity.startTime.includes('T')
      ? activity.startTime.slice(11, 16)
      : activity.startTime
    : now.slice(11, 16);

  const assessmentPct = activity.assessment
    ? Math.round(
        (activity.assessment.correctCount / Math.max(1, activity.assessment.totalQuestions)) * 100
      )
    : 0;
  const assessmentSummary = activity.assessment
    ? `${activity.assessment.domain} (${assessmentPct}%) · ${activity.assessment.correctCount}/${activity.assessment.totalQuestions} correct, ${activity.assessment.incorrectCount} incorrect, ${activity.assessment.skippedCount} skipped.${
        activity.assessment.rubricNotes ? ` ${activity.assessment.rubricNotes}` : ''
      }`
    : existingEntry?.assessmentSummary;

  const mistakesAndWeakPoints = activity.assessment?.conceptsNeedingRevision.length
    ? `Concepts needing revision: ${activity.assessment.conceptsNeedingRevision.join(', ')}.`
    : existingEntry?.mistakesAndWeakPoints;

  const masteredText = activity.assessment?.conceptsMastered.length
    ? `Mastered: ${activity.assessment.conceptsMastered.join(', ')}.`
    : '';

  const resources = Array.from(
    new Set([
      ...(existingEntry?.resourcesAndLinks ?? []),
      ...(activity.sourceInfo.sourceUrl ? [activity.sourceInfo.sourceUrl] : []),
      ...activity.evidence.map((e) => e.sourceUrl).filter((u): u is string => Boolean(u)),
    ])
  );

  const attachments = Array.from(
    new Set([
      ...(existingEntry?.evidenceAttachments ?? []),
      ...activity.evidence.map((e) => `[${e.type}] ${e.summary}`),
    ])
  );

  const recommendedNext =
    activity.assessment && activity.assessment.conceptsNeedingRevision.length > 0
      ? [
          `Review weak concepts: ${activity.assessment.conceptsNeedingRevision.slice(0, 3).join(', ')}`,
          `Retake comparable assessment in ${activity.assessment.domain} to verify improvement`,
        ]
      : existingEntry?.nextActions && existingEntry.nextActions.length > 0
      ? existingEntry.nextActions
      : [`Schedule follow-up consolidation practice in ${categoryMeta.label}`];

  return {
    id: existingEntry?.id ?? `autoj_${activity.id}`,
    section: existingEntry?.section ?? categoryMeta.defaultSection,
    journalCategory: categoryId,
    dedupeKey: `auto_act_${activity.id}`,
    autoRecordedSource: activity.module,
    title: activity.title,
    date: activity.activityDate,
    activityTime: timeStr,
    status: activity.status,
    linkedActivityId: activity.id,
    relatedSubject: activity.subject || categoryMeta.label,
    subject: activity.subject || categoryMeta.label,
    topic: activity.relatedEntityLabel || activity.assessment?.comparableGroupKey || categoryMeta.label,
    keyLearning:
      activity.learningOutcome ||
      masteredText ||
      activity.description ||
      existingEntry?.keyLearning ||
      `Completed ${activity.title}.`,
    whatCompleted: `${activity.title} (${activity.status}${
      activity.durationMinutes ? ` · ${activity.durationMinutes} min` : ''
    }${getEffectiveActivityXp(activity) > 0 ? ` · +${getEffectiveActivityXp(activity)} XP` : ''})`,
    assessmentSummary,
    mistakesAndWeakPoints,
    resourcesAndLinks: resources,
    evidenceAttachments: attachments,
    evidenceSummary: attachments.join(' | ') || activity.description,
    sourceUrl: activity.sourceInfo.sourceUrl,
    sourceType: activity.sourceInfo.sourceType,
    verificationDate: activity.sourceInfo.verificationDate,
    relatedUniversityId:
      activity.relatedEntityType === 'university' ? activity.relatedEntityId : existingEntry?.relatedUniversityId,
    relatedUniversityName:
      activity.relatedEntityType === 'university'
        ? activity.relatedEntityLabel || activity.subject
        : existingEntry?.relatedUniversityName,
    completedModule: activity.module,
    nextActions: recommendedNext,
    tags: Array.from(
      new Set([
        ...(existingEntry?.tags ?? []),
        categoryMeta.shortLabel,
        activity.recordType.replace(/_/g, ' '),
        ...(activity.assessment ? [activity.assessment.domain] : []),
      ])
    ),
    isTrashed: existingEntry?.isTrashed ?? false,
    trashedAt: existingEntry?.trashedAt ?? null,
    createdAt: existingEntry?.createdAt ?? activity.createdAt ?? now,
    updatedAt: now,
    history: existingEntry
      ? [
          ...existingEntry.history,
          {
            id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            timestamp: now,
            action: 'updated',
            summary: `Auto-synced from ${activity.module} activity (${activity.status}).`,
            previousStatus: existingEntry.status,
            newStatus: activity.status,
          },
        ]
      : [
          {
            id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            timestamp: now,
            action: 'created',
            summary: `Automatically recorded from completed ${activity.module} activity.`,
            newStatus: activity.status,
          },
        ],
  };
}

/* ============================================================================
 * UNIFIED XP & LEVELS AUDIT ENGINE (STAGE 5.4.4)
 * ========================================================================== */

export interface UnifiedXpTransaction {
  id: string;
  sourceStore: 'foundation_activity' | 'study_vault_ledger';
  dedupeKey?: string;
  timestamp: string;
  activityDate: string;
  title: string;
  subjectLabel: string;
  categoryId: PersonalJournalCategoryId;
  qualifyingActivityId?: string;
  qualifyingActivityType: string;
  originalXp: number;
  effectiveXp: number;
  formulaNote: string;
  status: 'active' | 'corrected' | 'revoked';
  correctionReason?: string;
  correctedAt?: string;
}

export interface SubjectXpBreakdown {
  categoryId: PersonalJournalCategoryId;
  label: string;
  color: string;
  totalXp: number;
  transactionCount: number;
  sharePct: number;
}

export interface UnifiedAchievementItem {
  id: string;
  title: string;
  description: string;
  criteria: string;
  earned: boolean;
  progressLabel: string;
  earnedAt?: string;
}

export interface StreakDayRecord {
  date: string;
  verifiedCount: number;
  xpEarned: number;
}

export interface UnifiedXpAuditReport {
  totalEarnedXp: number;
  currentLevel: number;
  levelTitle: string;
  xpIntoLevel: number;
  xpPerLevel: number;
  xpNeededForNextLevel: number;
  nextLevelProgressPct: number;
  nextLevelRequirements: string[];
  currentStreakDays: number;
  longestStreakDays: number;
  streakHistory: StreakDayRecord[];
  subjectBreakdown: SubjectXpBreakdown[];
  transactions: UnifiedXpTransaction[];
  reversedOrCorrectedTransactions: UnifiedXpTransaction[];
  achievements: UnifiedAchievementItem[];
  totalOriginalXpBeforeAdjustments: number;
  totalReversedOrDeductedXp: number;
}

const LEVEL_TITLES = [
  'Foundations Explorer',
  'Apprentice Scholar',
  'Evidence Builder',
  'Analytical Researcher',
  'Disciplined Polymath',
  'Honors Strategist',
  'Cosmos Fellow',
  'Legacy Laureate',
];

function computeConsecutiveStreaks(dates: string[]): { current: number; longest: number } {
  const uniqueDates = Array.from(new Set(dates.filter(Boolean))).sort();
  if (uniqueDates.length === 0) return { current: 0, longest: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(`${uniqueDates[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${uniqueDates[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const last = uniqueDates[uniqueDates.length - 1];
  if (last !== today && last !== yesterday) {
    return { current: 0, longest };
  }

  let current = 1;
  for (let i = uniqueDates.length - 2; i >= 0; i--) {
    const next = new Date(`${uniqueDates[i + 1]}T00:00:00Z`).getTime();
    const prev = new Date(`${uniqueDates[i]}T00:00:00Z`).getTime();
    if (Math.round((next - prev) / 86400000) === 1) {
      current += 1;
    } else {
      break;
    }
  }
  return { current, longest };
}

export function computeUnifiedXpAudit(params: {
  activities: ActivityRecord[];
  serverXpLedger: XpAuditEntry[];
  documents: StudyDocumentRecord[];
  courses: AdaptiveCourse[];
  masteryRecords: UnitMasteryRecord[];
  journals: JournalEntry[];
}): UnifiedXpAuditReport {
  const { activities, serverXpLedger, documents, courses, masteryRecords, journals } = params;
  const transactions: UnifiedXpTransaction[] = [];
  const seenDedupeKeys = new Set<string>();

  // 1. Server Study Vault XP ledger entries first (preserves granular assessment XP formulas & server reversals)
  for (const entry of serverXpLedger) {
    const catId = inferPersonalJournalCategoryFromPathway(entry.pathwayId);
    const meta = PERSONAL_JOURNAL_CATEGORY_MAP[catId];
    if (entry.dedupeKey) seenDedupeKeys.add(entry.dedupeKey);

    const status = entry.status;
    const originalXp = Math.max(0, entry.xpDelta);
    const effectiveXp = status === 'revoked' ? 0 : Math.max(0, entry.xpDelta);

    transactions.push({
      id: entry.id,
      sourceStore: 'study_vault_ledger',
      dedupeKey: entry.dedupeKey,
      timestamp: entry.timestamp,
      activityDate: entry.activityDate,
      title: entry.sourceLabel,
      subjectLabel: meta.label,
      categoryId: catId,
      qualifyingActivityType: 'Adaptive Mastery Assessment',
      originalXp,
      effectiveXp,
      formulaNote: entry.formulaNote,
      status,
      correctionReason: entry.correctionReason,
      correctedAt: entry.correctedAt,
    });
  }

  // 2. IndexedDB Foundation Activities (deduplicated against server ledger by dedupeKey)
  for (const act of activities) {
    if (!isSubstantiatedCompletion(act.status)) continue;
    if (act.xpAwarded <= 0 && !act.xpAuditAdjustment) continue;
    if (act.dedupeKey && seenDedupeKeys.has(act.dedupeKey)) continue;
    if (act.dedupeKey) seenDedupeKeys.add(act.dedupeKey);

    const catId = inferPersonalJournalCategoryFromActivity(act);
    const meta = PERSONAL_JOURNAL_CATEGORY_MAP[catId];
    const adj = act.xpAuditAdjustment;
    const status = adj?.status ?? 'active';
    const originalXp = adj ? adj.originalXp : Math.max(0, act.xpAwarded);
    const effectiveXp = getEffectiveActivityXp(act);

    const actPct = act.assessment
      ? Math.round((act.assessment.correctCount / Math.max(1, act.assessment.totalQuestions)) * 100)
      : 0;
    const formulaNote = act.assessment
      ? `${act.assessment.domain} assessment (${actPct}%) · ${act.status} with evidence`
      : act.durationMinutes && act.durationMinutes > 0
      ? `Verified duration (${act.durationMinutes} min ÷ 2) + ${act.status} status bonus`
      : `Substantiated ${act.recordType.replace(/_/g, ' ')} (${act.status})`;

    transactions.push({
      id: act.id,
      sourceStore: 'foundation_activity',
      dedupeKey: act.dedupeKey,
      timestamp: act.updatedAt || act.createdAt,
      activityDate: act.activityDate,
      title: act.title,
      subjectLabel: act.subject || meta.label,
      categoryId: catId,
      qualifyingActivityId: act.id,
      qualifyingActivityType: `${act.module} · ${act.recordType.replace(/_/g, ' ')}`,
      originalXp,
      effectiveXp,
      formulaNote,
      status,
      correctionReason: adj?.reason,
      correctedAt: adj?.adjustedAt,
    });
  }

  transactions.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const totalEarnedXp = transactions.reduce((sum, t) => sum + t.effectiveXp, 0);
  const totalOriginalXpBeforeAdjustments = transactions.reduce((sum, t) => sum + t.originalXp, 0);
  const totalReversedOrDeductedXp = Math.max(0, totalOriginalXpBeforeAdjustments - totalEarnedXp);

  const xpPerLevel = 250;
  const currentLevel = Math.floor(totalEarnedXp / xpPerLevel) + 1;
  const xpIntoLevel = totalEarnedXp % xpPerLevel;
  const xpNeededForNextLevel = xpPerLevel - xpIntoLevel;
  const nextLevelProgressPct = Math.round((xpIntoLevel / xpPerLevel) * 100);
  const levelTitle = LEVEL_TITLES[Math.min(currentLevel - 1, LEVEL_TITLES.length - 1)];

  // Subject breakdown (active + corrected effective XP)
  const subjectMap = new Map<PersonalJournalCategoryId, { xp: number; count: number }>();
  for (const t of transactions) {
    if (t.effectiveXp <= 0) continue;
    const prev = subjectMap.get(t.categoryId) ?? { xp: 0, count: 0 };
    subjectMap.set(t.categoryId, { xp: prev.xp + t.effectiveXp, count: prev.count + 1 });
  }

  const subjectBreakdown: SubjectXpBreakdown[] = Array.from(subjectMap.entries())
    .map(([categoryId, stats]) => {
      const meta = PERSONAL_JOURNAL_CATEGORY_MAP[categoryId];
      return {
        categoryId,
        label: meta.label,
        color: meta.color,
        totalXp: stats.xp,
        transactionCount: stats.count,
        sharePct: totalEarnedXp > 0 ? Math.round((stats.xp / totalEarnedXp) * 100) : 0,
      };
    })
    .sort((a, b) => b.totalXp - a.totalXp);

  // Streak records strictly from active qualifying dates
  const dayMap = new Map<string, { count: number; xp: number }>();
  for (const t of transactions) {
    if (t.status === 'revoked' || t.effectiveXp <= 0 || !t.activityDate) continue;
    const prev = dayMap.get(t.activityDate) ?? { count: 0, xp: 0 };
    dayMap.set(t.activityDate, { count: prev.count + 1, xp: prev.xp + t.effectiveXp });
  }
  const activeDates = Array.from(dayMap.keys()).sort();
  const streaks = computeConsecutiveStreaks(activeDates);
  const streakHistory: StreakDayRecord[] = activeDates
    .slice()
    .reverse()
    .map((date) => ({
      date,
      verifiedCount: dayMap.get(date)?.count ?? 0,
      xpEarned: dayMap.get(date)?.xp ?? 0,
    }));

  const reversedOrCorrectedTransactions = transactions.filter(
    (t) => t.status === 'revoked' || t.status === 'corrected'
  );

  // Evidence-backed achievements
  const activeVerifiedCount = transactions.filter((t) => t.status !== 'revoked' && t.effectiveXp > 0).length;
  const masteredUnits = masteryRecords.filter((m) => m.state === 'Mastered').length;
  const activeJournalCount = journals.filter((j) => !j.isTrashed).length;
  const distinctSubjects = subjectBreakdown.length;
  const latestActiveTx = transactions.find((t) => t.status !== 'revoked' && t.effectiveXp > 0);

  const achievements: UnifiedAchievementItem[] = [
    {
      id: 'ach_first_verified',
      title: 'First Verified Milestone',
      description: 'Complete and log your first substantiated study session, quiz, or research record.',
      criteria: '1+ active XP transaction',
      earned: activeVerifiedCount >= 1,
      progressLabel: `${Math.min(activeVerifiedCount, 1)} / 1 verified`,
      earnedAt: activeVerifiedCount >= 1 ? latestActiveTx?.activityDate : undefined,
    },
    {
      id: 'ach_source_scholar',
      title: 'Document-Grounded Learner',
      description: 'Upload personal study material and generate an adaptive Skill Tree course.',
      criteria: '1+ uploaded document & 1+ generated course',
      earned: documents.length >= 1 && courses.length >= 1,
      progressLabel: `${documents.length} doc(s) · ${courses.length} course(s)`,
    },
    {
      id: 'ach_unit_mastery',
      title: 'Verified Unit Mastery',
      description: 'Achieve Mastered status on any adaptive learning unit through scored assessments.',
      criteria: '1+ Mastered unit',
      earned: masteredUnits >= 1,
      progressLabel: `${masteredUnits} mastered unit(s)`,
    },
    {
      id: 'ach_polymath_3',
      title: 'Multi-Subject Scholar',
      description: 'Earn verified XP across at least three distinct academic or research categories.',
      criteria: '3+ distinct categories with XP',
      earned: distinctSubjects >= 3,
      progressLabel: `${distinctSubjects} / 3 categories`,
    },
    {
      id: 'ach_journal_archivist',
      title: 'Development Archivist',
      description: 'Maintain at least five substantive records in your Central Personal Journal.',
      criteria: '5+ active journal records',
      earned: activeJournalCount >= 5,
      progressLabel: `${activeJournalCount} / 5 journal entries`,
    },
    {
      id: 'ach_streak_3',
      title: 'Three-Day Evidence Streak',
      description: 'Record substantiated learning or research activity on 3 consecutive calendar days.',
      criteria: '3+ day streak',
      earned: streaks.longest >= 3,
      progressLabel: `Best ${streaks.longest} / 3 days`,
    },
    {
      id: 'ach_level_3',
      title: 'Evidence Builder (Level 3)',
      description: 'Accumulate 500 net verified XP through genuine completed work.',
      criteria: '500+ total net XP',
      earned: totalEarnedXp >= 500,
      progressLabel: `${totalEarnedXp} / 500 XP`,
    },
  ];

  const nextLevelRequirements = [
    `Earn ${xpNeededForNextLevel} more verified XP to advance from Level ${currentLevel} to Level ${currentLevel + 1}.`,
    'Only substantiated completions (completed focus timers, scored assessments, saved essay revisions, verified research notes, and lab experiments) award XP.',
    'Opening pages, scheduling plans, or leaving lessons unfinished strictly earns 0 XP.',
  ];

  return {
    totalEarnedXp,
    currentLevel,
    levelTitle,
    xpIntoLevel,
    xpPerLevel,
    xpNeededForNextLevel,
    nextLevelProgressPct,
    nextLevelRequirements,
    currentStreakDays: streaks.current,
    longestStreakDays: streaks.longest,
    streakHistory,
    subjectBreakdown,
    transactions,
    reversedOrCorrectedTransactions,
    achievements,
    totalOriginalXpBeforeAdjustments,
    totalReversedOrDeductedXp,
  };
}

/* ============================================================================
 * CALENDAR DEADLINES, UNFINISHED WORK & REALISTIC NEXT-ACTION PLANNER
 * ========================================================================== */

export interface CalendarDeadlineItem {
  id: string;
  kind: CalendarEventKind;
  title: string;
  date: string; // YYYY-MM-DD or descriptive cycle label
  isIsoDate: boolean;
  daysUntil: number | null;
  subjectLabel: string;
  color: string;
  sourceLabel: string;
  statusLabel: string;
  targetSection:
    | 'calendar'
    | 'university_explorer'
    | 'extracurricular_radar'
    | 'learning_intelligence'
    | 'essay_studio';
  targetEntityId?: string;
}

export interface RealisticCalendarRecommendation {
  id: string;
  priority: 'Urgent' | 'High' | 'Recommended';
  title: string;
  rationale: string;
  estimatedMinutes: number;
  categoryId: string;
  eventKind: CalendarEventKind;
  actionLabel: string;
  targetSection:
    | 'learning_intelligence'
    | 'essay_studio'
    | 'university_explorer'
    | 'extracurricular_radar'
    | 'focus_matrix';
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function daysUntilIsoDate(dateStr: string): number | null {
  if (!ISO_DATE_RE.test(dateStr)) return null;
  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.round((targetUtc - todayUtc) / 86400000);
}

export function buildCalendarUpcomingItems(params: {
  activities: ActivityRecord[];
  universities: UniversityProfile[];
  opportunities: OpportunityRecord[];
  extracurriculars: ExtracurricularRecord[];
  matrixCategories: MatrixCategoryItem[];
}): {
  deadlinesAndEvents: CalendarDeadlineItem[];
  unfinishedTasks: ActivityRecord[];
} {
  const { activities, universities, opportunities, extracurriculars, matrixCategories } = params;
  const catMap = new Map(matrixCategories.map((c) => [c.id, c]));
  const items: CalendarDeadlineItem[] = [];

  // 1. User-scheduled deadlines, exams, goals, reminders from ActivityRecord ledger
  for (const act of activities) {
    if (isSubstantiatedCompletion(act.status)) continue;
    const kind: CalendarEventKind =
      act.calendarEventKind ??
      (act.recordType === 'assessment'
        ? 'exam'
        : act.recordType === 'writing_session' ||
          act.recordType === 'writing_revision' ||
          act.categoryId === 'm06'
        ? 'essay_document'
        : act.recordType === 'project_milestone'
        ? 'project_milestone'
        : act.recordType === 'scholarship_research'
        ? 'scholarship_deadline'
        : act.recordType === 'university_research'
        ? 'university_deadline'
        : 'study_goal');
    const cat = catMap.get(act.categoryId);
    items.push({
      id: `act_${act.id}`,
      kind,
      title: act.title,
      date: act.activityDate,
      isIsoDate: ISO_DATE_RE.test(act.activityDate),
      daysUntil: daysUntilIsoDate(act.activityDate),
      subjectLabel: act.subject || cat?.shortLabel || 'Study Plan',
      color: cat?.color ?? '#6366F1',
      sourceLabel: act.reminderDate
        ? `Reminder ${act.reminderDate}${act.startTime ? ` · ${act.startTime}` : ''}`
        : act.startTime
        ? `Planned · ${act.startTime}`
        : `Status: ${act.status}`,
      statusLabel: act.status,
      targetSection: 'calendar',
      targetEntityId: act.id,
    });
  }

  // 2. Tracked University Application Deadlines (universities the student actively researched or added)
  const activeUniIds = new Set(
    activities
      .filter((a) => a.relatedEntityType === 'university' && a.relatedEntityId)
      .map((a) => a.relatedEntityId!)
  );
  for (const uni of universities) {
    if (!activeUniIds.has(uni.id) && uni.isReferenceCatalog) {
      continue;
    }
    const deadlineFact = uni.deadlines.find((d) => d.value && d.value.trim().length > 0);
    if (deadlineFact) {
      items.push({
        id: `uni_dl_${uni.id}`,
        kind: 'university_deadline',
        title: `${uni.name}: ${deadlineFact.label}`,
        date: deadlineFact.value,
        isIsoDate: ISO_DATE_RE.test(deadlineFact.value),
        daysUntil: daysUntilIsoDate(deadlineFact.value),
        subjectLabel: `${uni.country} Admissions`,
        color: '#F59E0B',
        sourceLabel: `University Explorer · ${uni.deadlineWindow ?? 'Official Cycle'}`,
        statusLabel: 'Active Research',
        targetSection: 'university_explorer',
        targetEntityId: uni.id,
      });
    }
  }

  // 3. Scholarship & Opportunity Deadlines
  for (const opp of opportunities) {
    if (
      !opp.deadline ||
      opp.applicationStatus === 'submitted' ||
      opp.applicationStatus === 'outcome_recorded'
    ) {
      continue;
    }
    items.push({
      id: `opp_dl_${opp.id}`,
      kind: 'scholarship_deadline',
      title: `${opp.title} (${opp.provider})`,
      date: opp.deadline,
      isIsoDate: ISO_DATE_RE.test(opp.deadline),
      daysUntil: daysUntilIsoDate(opp.deadline),
      subjectLabel: opp.type === 'scholarship' ? 'Scholarship Aid' : opp.type,
      color: '#10B981',
      sourceLabel: `Opportunity Radar · ${opp.applicationStatus}`,
      statusLabel: opp.applicationStatus,
      targetSection: 'extracurricular_radar',
      targetEntityId: opp.id,
    });
  }

  // 4. Unfinished Project Milestones from Extracurriculars
  for (const ec of extracurriculars) {
    for (const ms of ec.milestones) {
      if (isSubstantiatedCompletion(ms.status)) continue;
      items.push({
        id: `ec_ms_${ec.id}_${ms.id}`,
        kind: 'project_milestone',
        title: `${ec.title}: ${ms.title}`,
        date: ms.date,
        isIsoDate: ISO_DATE_RE.test(ms.date),
        daysUntil: daysUntilIsoDate(ms.date),
        subjectLabel: ec.category,
        color: '#3B82F6',
        sourceLabel: `Milestone · ${ms.status}`,
        statusLabel: ms.status,
        targetSection: 'extracurricular_radar',
        targetEntityId: ec.id,
      });
    }
  }

  items.sort((a, b) => {
    if (a.daysUntil !== null && b.daysUntil !== null) return a.daysUntil - b.daysUntil;
    if (a.daysUntil !== null) return -1;
    if (b.daysUntil !== null) return 1;
    return a.date.localeCompare(b.date);
  });

  const unfinishedTasks = activities
    .filter((a) => a.status === 'planned' || a.status === 'started' || a.status === 'attempted')
    .sort((a, b) => a.activityDate.localeCompare(b.activityDate));

  return { deadlinesAndEvents: items, unfinishedTasks };
}

export function computeRealisticCalendarRecommendations(params: {
  availableMinutes: number;
  unfinishedTasks: ActivityRecord[];
  deadlines: CalendarDeadlineItem[];
  weakConcepts: { concept: string; count: number }[];
}): RealisticCalendarRecommendation[] {
  const { availableMinutes, unfinishedTasks, deadlines, weakConcepts } = params;
  const recs: RealisticCalendarRecommendation[] = [];
  const budget = Math.max(15, availableMinutes);

  // 1. Prioritize started/attempted unfinished sessions first (never lose momentum)
  const inProgress = unfinishedTasks.filter((t) => t.status === 'started' || t.status === 'attempted');
  for (const task of inProgress.slice(0, 2)) {
    const est = Math.min(budget, task.durationMinutes && task.durationMinutes > 0 ? task.durationMinutes : 30);
    recs.push({
      id: `rec_unfin_${task.id}`,
      priority: 'Urgent',
      title: `Finish "${task.title}"`,
      rationale: `Currently marked ${task.status} (${task.activityDate}). Completing it moves it from unfinished into verified progress.`,
      estimatedMinutes: est,
      categoryId: task.categoryId,
      eventKind: task.calendarEventKind ?? 'study_session',
      actionLabel: 'Open Focus Session',
      targetSection: 'focus_matrix',
    });
  }

  // 2. Approaching ISO deadlines within 14 days
  const urgentDeadlines = deadlines.filter(
    (d) => d.daysUntil !== null && d.daysUntil >= 0 && d.daysUntil <= 14 && !d.id.startsWith('act_')
  );
  for (const dl of urgentDeadlines.slice(0, 2)) {
    recs.push({
      id: `rec_dl_${dl.id}`,
      priority: dl.daysUntil !== null && dl.daysUntil <= 5 ? 'Urgent' : 'High',
      title: `Prepare for ${dl.title}`,
      rationale: `Due in ${dl.daysUntil} day(s) (${dl.date}). Allocate focused preparation time without rushing.`,
      estimatedMinutes: Math.min(budget, 45),
      categoryId: dl.kind === 'scholarship_deadline' ? 'm10' : dl.kind === 'university_deadline' ? 'm09' : 'm07',
      eventKind: dl.kind,
      actionLabel: dl.kind === 'university_deadline' ? 'Open University Explorer' : 'Open Opportunities',
      targetSection: dl.kind === 'university_deadline' ? 'university_explorer' : 'extracurricular_radar',
    });
  }

  // 3. Weak concepts needing targeted remediation
  for (const weak of weakConcepts.slice(0, 2)) {
    recs.push({
      id: `rec_weak_${weak.concept}`,
      priority: 'High',
      title: `Targeted Drill: ${weak.concept}`,
      rationale: `Flagged ${weak.count} time(s) in your scored assessments. A concise focused drill fits inside your ${budget}-minute window.`,
      estimatedMinutes: Math.min(budget, 25),
      categoryId: 'm04',
      eventKind: 'study_goal',
      actionLabel: 'Open Learning Studio',
      targetSection: 'learning_intelligence',
    });
  }

  // 4. Planned future tasks if still room
  const plannedOnly = unfinishedTasks.filter((t) => t.status === 'planned');
  if (recs.length < 4 && plannedOnly.length > 0) {
    const nextPlan = plannedOnly[0];
    recs.push({
      id: `rec_plan_${nextPlan.id}`,
      priority: 'Recommended',
      title: `Start Planned Block: ${nextPlan.title}`,
      rationale: `Scheduled for ${nextPlan.activityDate}. Start when ready — plans remain Planned until you record actual completion.`,
      estimatedMinutes: Math.min(budget, nextPlan.durationMinutes ?? 30),
      categoryId: nextPlan.categoryId,
      eventKind: nextPlan.calendarEventKind ?? 'study_goal',
      actionLabel: 'Open Focus Timer',
      targetSection: 'focus_matrix',
    });
  }

  if (recs.length === 0) {
    recs.push({
      id: 'rec_baseline',
      priority: 'Recommended',
      title: `Log a ${Math.min(budget, 30)}-minute Diagnostic or Study Block`,
      rationale: `You have ${budget} minutes available and no overdue tasks. Complete one timed drill, essay draft, or research note to build evidence.`,
      estimatedMinutes: Math.min(budget, 30),
      categoryId: 'm01',
      eventKind: 'study_goal',
      actionLabel: 'Open Learning Studio',
      targetSection: 'learning_intelligence',
    });
  }

  return recs.slice(0, 5);
}
