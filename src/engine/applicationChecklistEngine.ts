import {
  ActivityRecord,
  AssessmentDomain,
  ChecklistBucket,
  ChecklistCategoryId,
  ChecklistPriority,
  ChecklistStatus,
  ChecklistTaskOverride,
  EssayEntry,
  ExtracurricularRecord,
  JournalEntry,
  OpportunityRecord,
  PlanningHorizon,
  SavedUniversityEntry,
  SavedUniversityReadinessReport,
  StudentAcademicProfile,
  StudentStage,
  UniversityProfile,
  UniversityResearchNote,
} from '../types/foundation';
import { isSubstantiatedCompletion } from './evidenceEngine';

/* ============================================================================
 * PUBLIC METADATA & TRANSPARENT LABELS (ZERO INVENTED PERCENTAGES)
 * ========================================================================== */

export type ChecklistTargetSection =
  | 'overview'
  | 'learning_hours'
  | 'focus_matrix'
  | 'calendar'
  | 'essay_studio'
  | 'learning_intelligence'
  | 'business_academy'
  | 'university_explorer'
  | 'recommendation_notes'
  | 'extracurricular_radar'
  | 'journals_library'
  | 'exploration_hub'
  | 'profile';

export interface ChecklistActionIntent {
  universityTab?: 'level1' | 'level2' | 'level3';
  universityId?: string;
  level2Section?: string;
  radarTab?: 'extracurriculars' | 'radar';
  essayAction?: 'new' | 'prompt';
  essayUniversityContext?: string;
  prepDomain?: AssessmentDomain;
  prepGroupKey?: string;
  prepTitle?: string;
  openCourse?: boolean;
  businessPathwayId?: string;
  focusAnchor?: 'timer' | 'matrix' | 'tasks';
  focusCategoryId?: string;
  journalViewMode?: 'central' | 'sections';
  calendarMode?: 'checklist' | 'timeline' | 'daily' | 'weekly' | 'monthly';
  calendarDate?: string;
}

export interface ChecklistCategoryMeta {
  id: ChecklistCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  subjectLabel: string;
  color: string;
  defaultSection: ChecklistTargetSection;
}

export const CHECKLIST_CATEGORIES: ChecklistCategoryMeta[] = [
  {
    id: 'university_applications',
    label: 'University Applications',
    shortLabel: 'Applications',
    description: 'Academic profile completeness, verified documents, readiness checks, and application submissions.',
    subjectLabel: 'Admissions',
    color: '#A8647D',
    defaultSection: 'university_explorer',
  },
  {
    id: 'university_scholarship_research',
    label: 'University & Scholarship Research',
    shortLabel: 'Research',
    description: 'Researched universities, balanced target list, scholarships, and tracked deadlines.',
    subjectLabel: 'Research',
    color: '#7A649F',
    defaultSection: 'university_explorer',
  },
  {
    id: 'sat_math',
    label: 'SAT Mathematics',
    shortLabel: 'SAT Math',
    description: 'Diagnostic and scored quantitative practice for SAT Math.',
    subjectLabel: 'Mathematics',
    color: '#5B7C99',
    defaultSection: 'learning_intelligence',
  },
  {
    id: 'sat_reading_writing',
    label: 'SAT Reading & Writing',
    shortLabel: 'SAT R&W',
    description: 'Scored reading comprehension, grammar, rhetoric, and evidence-based writing practice.',
    subjectLabel: 'English',
    color: '#6C8EAD',
    defaultSection: 'learning_intelligence',
  },
  {
    id: 'ielts_english',
    label: 'IELTS & English Development',
    shortLabel: 'IELTS / English',
    description: 'English proficiency proof (IELTS, TOEFL, or DET) and scored English skill assessments.',
    subjectLabel: 'English Proficiency',
    color: '#5E8C7A',
    defaultSection: 'learning_intelligence',
  },
  {
    id: 'chinese_japanese',
    label: 'Chinese & Japanese Language Learning',
    shortLabel: 'Chinese / Japanese',
    description: 'Structured study, logs, or proficiency progress in Chinese (HSK) or Japanese (JLPT).',
    subjectLabel: 'Languages',
    color: '#9F6D8E',
    defaultSection: 'focus_matrix',
  },
  {
    id: 'computer_science',
    label: 'Computer Science & Programming',
    shortLabel: 'CS & Coding',
    description: 'Scored computer science assessments, programming sessions, and software builds.',
    subjectLabel: 'Computer Science',
    color: '#4F7B88',
    defaultSection: 'learning_intelligence',
  },
  {
    id: 'math_science_research',
    label: 'Mathematics & Scientific Research',
    shortLabel: 'Math & Science',
    description: 'Higher-level math, scientific inquiry, lab notes, and research observations.',
    subjectLabel: 'STEM & Research',
    color: '#6A8F6B',
    defaultSection: 'exploration_hub',
  },
  {
    id: 'essays_personal_statements',
    label: 'Essays & Personal Statements',
    shortLabel: 'Essays',
    description: 'Personal statements, university supplementals, scholarship essays, and Final Read reviews.',
    subjectLabel: 'Writing',
    color: '#B57B5C',
    defaultSection: 'essay_studio',
  },
  {
    id: 'extracurriculars',
    label: 'Extracurricular Activities',
    shortLabel: 'Extracurriculars',
    description: 'Leadership, community service, clubs, and documented real-world impact.',
    subjectLabel: 'Activities',
    color: '#8E739B',
    defaultSection: 'extracurricular_radar',
  },
  {
    id: 'business_entrepreneurship',
    label: 'Business & Entrepreneurship',
    shortLabel: 'Business',
    description: 'Business Academy modules, entrepreneurial initiatives, and case-study reflections.',
    subjectLabel: 'Business',
    color: '#A9824F',
    defaultSection: 'business_academy',
  },
  {
    id: 'competitions_summer_programs',
    label: 'Competitions & Summer Programs',
    shortLabel: 'Competitions',
    description: 'Academic olympiads, hackathons, fellowships, and summer enrichment opportunities.',
    subjectLabel: 'Enrichment',
    color: '#7C83A8',
    defaultSection: 'extracurricular_radar',
  },
  {
    id: 'certifications_projects',
    label: 'Certifications & Practical Projects',
    shortLabel: 'Projects & Certs',
    description: 'Hands-on portfolio builds, milestone deliverables, and verified certificates.',
    subjectLabel: 'Projects',
    color: '#6B8874',
    defaultSection: 'focus_matrix',
  },
];

export const CHECKLIST_CATEGORY_MAP = new Map<ChecklistCategoryId, ChecklistCategoryMeta>(
  CHECKLIST_CATEGORIES.map((c) => [c.id, c])
);

export const CHECKLIST_STATUS_LABELS: Record<ChecklistStatus, string> = {
  planned: 'Planned',
  attempted: 'Attempted',
  in_progress: 'In progress',
  completed_with_evidence: 'Completed with evidence',
  verified: 'Verified',
  overdue: 'Overdue',
  not_assessed: 'Not assessed',
};

export const CHECKLIST_STATUS_ORDER: ChecklistStatus[] = [
  'overdue',
  'in_progress',
  'attempted',
  'planned',
  'not_assessed',
  'completed_with_evidence',
  'verified',
];

export const CHECKLIST_PRIORITY_LABELS: Record<ChecklistPriority, string> = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const CHECKLIST_BUCKET_LABELS: Record<ChecklistBucket, string> = {
  do_first: 'Do First',
  underway: 'Currently Underway',
  incomplete: 'Incomplete',
  next_up: 'Could Do Next',
  done: 'Completed / Verified',
};

export const PLANNING_HORIZON_LABELS: Record<PlanningHorizon, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  long_term: 'Long-term',
};

export const STUDENT_STAGE_LABELS: Record<StudentStage, string> = {
  beginner: 'Beginner',
  building: 'Building',
  application_ready: 'Application-Ready',
};

/* ============================================================================
 * INPUT & OUTPUT INTERFACES
 * ========================================================================== */

export interface IntelligentPlanInput {
  todayIso?: string;
  studentProfile: StudentAcademicProfile;
  activities: ActivityRecord[];
  essays: EssayEntry[];
  journals: JournalEntry[];
  universities: UniversityProfile[];
  universityNotes: UniversityResearchNote[];
  extracurriculars: ExtracurricularRecord[];
  opportunities: OpportunityRecord[];
  savedUniversities?: SavedUniversityEntry[];
  savedReadinessReports?: SavedUniversityReadinessReport[];
  checklistTaskOverrides?: Record<string, ChecklistTaskOverride>;
}

export interface StageCriterionCheck {
  id: string;
  label: string;
  met: boolean;
  detail: string;
  targetSection: ChecklistTargetSection;
  targetIntent?: ChecklistActionIntent;
}

export interface StudentStageAssessment {
  stage: StudentStage;
  label: string;
  nextStageLabel: string | null;
  summary: string;
  criteriaMet: StageCriterionCheck[];
  criteriaMissingForNext: StageCriterionCheck[];
  factualCounts: {
    profileCoreFieldsFilled: number;
    profileCoreFieldsTotal: number;
    uploadedDocumentsCount: number;
    verifiedTestsCount: number;
    researchedUniversitiesCount: number;
    savedUniversitiesCount: number;
    savedCountriesCount: number;
    savedReadinessReportsCount: number;
    activeEssayDraftsCount: number;
    developedEssaysCount: number;
    finalReadEssaysCount: number;
    scoredAssessmentsCount: number;
    extracurricularsCount: number;
    opportunitiesCount: number;
    deadlinesTrackedCount: number;
  };
}

export interface IntelligentChecklistItem {
  id: string;
  title: string;
  categoryId: ChecklistCategoryId;
  categoryLabel: string;
  subject: string;
  universityId?: string;
  universityName?: string;
  status: ChecklistStatus;
  bucket: ChecklistBucket;
  priority: ChecklistPriority;
  deadline?: string;
  scheduledDate?: string;
  estimatedMinutes: number | null;
  planningHorizon: PlanningHorizon;
  evidenceRequired: string;
  evidenceFound: string[];
  whyItMatters: string;
  missingRequirementOrProblem: string;
  targetSection: ChecklistTargetSection;
  targetIntent?: ChecklistActionIntent;
  actionLabel: string;
  isAutomatic: true;
  pinned: boolean;
  customNote?: string;
  hasUserOverride: boolean;
}

export interface NextBestStepRecommendation {
  itemId: string;
  title: string;
  categoryLabel: string;
  status: ChecklistStatus;
  priority: ChecklistPriority;
  whyItMatters: string;
  problemAddressed: string;
  estimatedMinutes: number | null;
  evidenceRequired: string;
  targetSection: ChecklistTargetSection;
  targetIntent?: ChecklistActionIntent;
  actionLabel: string;
  deadline?: string;
  pinned: boolean;
  runnersUp: {
    itemId: string;
    title: string;
    categoryLabel: string;
    status: ChecklistStatus;
    priority: ChecklistPriority;
    estimatedMinutes: number | null;
    targetSection: ChecklistTargetSection;
    targetIntent?: ChecklistActionIntent;
    actionLabel: string;
  }[];
}

export interface TransparentStatusCounts {
  planned: number;
  attempted: number;
  in_progress: number;
  completed_with_evidence: number;
  verified: number;
  overdue: number;
  not_assessed: number;
  total: number;
}

export interface IntelligentApplicationPlan {
  stageInfo: StudentStageAssessment;
  items: IntelligentChecklistItem[];
  nextBestStep: NextBestStepRecommendation | null;
  statusCounts: TransparentStatusCounts;
  generatedForDate: string;
}

/* ============================================================================
 * PURE HELPERS
 * ========================================================================== */

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function hasText(v?: string | null): boolean {
  return Boolean(v && v.trim().length > 0);
}

function isPastDate(iso: string | undefined, todayIso: string): boolean {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return iso < todayIso;
}

function isOfficiallyVerifiedTest(
  score: number | string | null | undefined,
  verifiedFlag: boolean | undefined,
  evidenceType: string | undefined
): boolean {
  const hasScore =
    typeof score === 'number' ? Number.isFinite(score) && score > 0 : hasText(score ?? '');
  if (!hasScore) return false;
  return Boolean(verifiedFlag) || evidenceType === 'officially_verified';
}

function isUploadedOrVerifiedDoc(
  profile: StudentAcademicProfile
): { total: number; verified: number; unverified: number; labels: string[] } {
  const docs = profile.academicDocuments ?? [];
  const labels: string[] = [];
  let verified = 0;
  let unverified = 0;

  for (const d of docs) {
    labels.push(`${d.fileName} (${d.category})`);
    if (d.evidenceType === 'officially_verified') verified += 1;
    else unverified += 1;
  }

  if (hasText(profile.transcriptFileRef) && !docs.some((d) => d.fileName === profile.transcriptFileRef)) {
    labels.push(`${profile.transcriptFileRef} (Transcript)`);
    if (profile.gpaVerified || profile.gpaEvidenceType === 'officially_verified') verified += 1;
    else unverified += 1;
  }

  return { total: labels.length, verified, unverified, labels };
}

function matchesKeyword(text: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(text));
}

function isScoredAssessment(act: ActivityRecord): boolean {
  return (
    Boolean(act.assessment) &&
    act.assessment!.totalQuestions > 0 &&
    isSubstantiatedCompletion(act.status)
  );
}

function isPlannedOnly(act: ActivityRecord): boolean {
  return act.status === 'planned';
}

function formatAssessmentEvidence(act: ActivityRecord): string {
  const a = act.assessment!;
  const pct = Math.round((a.correctCount / a.totalQuestions) * 100);
  return `${act.title}: ${a.correctCount}/${a.totalQuestions} (${pct}%) on ${act.activityDate}`;
}

function priorityRank(p: ChecklistPriority): number {
  switch (p) {
    case 'urgent':
      return 0;
    case 'high':
      return 1;
    case 'medium':
      return 2;
    case 'low':
      return 3;
  }
}

function statusBucket(status: ChecklistStatus, priority: ChecklistPriority): ChecklistBucket {
  if (status === 'completed_with_evidence' || status === 'verified') return 'done';
  if (status === 'overdue') return 'do_first';
  if (status === 'in_progress' || status === 'attempted') return 'underway';
  if (priority === 'urgent' || priority === 'high') {
    return status === 'planned' ? 'incomplete' : 'do_first';
  }
  if (status === 'planned') return 'incomplete';
  return 'next_up';
}

function applyOverride(
  base: Omit<IntelligentChecklistItem, 'pinned' | 'hasUserOverride'>,
  override: ChecklistTaskOverride | undefined,
  todayIso: string
): IntelligentChecklistItem {
  const priority = override?.priorityOverride ?? base.priority;
  const planningHorizon = override?.planningHorizon ?? base.planningHorizon;
  const scheduledDate = override?.scheduledDate ?? base.scheduledDate;
  const pinned = Boolean(override?.pinned);
  const customNote = override?.customNote?.trim() || undefined;

  // CRITICAL: An override may NEVER falsely mark an evidence-gated item completed_with_evidence or verified.
  // It CAN move an unassessed item to 'planned' (or 'overdue' if its scheduled date is past).
  let status = base.status;
  if (
    status === 'not_assessed' &&
    scheduledDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)
  ) {
    status = isPastDate(scheduledDate, todayIso) ? 'overdue' : 'planned';
  } else if (
    (status === 'planned' || status === 'not_assessed') &&
    isPastDate(base.deadline, todayIso)
  ) {
    status = 'overdue';
  }

  return {
    ...base,
    status,
    priority,
    planningHorizon,
    scheduledDate,
    pinned,
    customNote,
    bucket: statusBucket(status, priority),
    hasUserOverride: Boolean(override),
  };
}

function collectResearchedUniversityIds(input: IntelligentPlanInput): {
  uniqueIds: Set<string>;
  savedIds: Set<string>;
  savedEntries: SavedUniversityEntry[];
  savedCountries: Set<string>;
  universityNameById: Map<string, string>;
} {
  const savedEntries = input.savedUniversities ?? [];
  const savedIds = new Set<string>(savedEntries.map((s) => s.universityId));
  const uniqueIds = new Set<string>(savedIds);
  const universityNameById = new Map<string, string>();
  const universityCountryById = new Map<string, string>();

  for (const u of input.universities) {
    universityNameById.set(u.id, u.name);
    universityCountryById.set(u.id, u.country);
  }

  for (const note of input.universityNotes) {
    if (hasText(note.universityId)) {
      uniqueIds.add(note.universityId);
    }
  }

  // Only started / completed / verified university research counts (NOT purely planned browsing)
  for (const act of input.activities) {
    if (act.recordType === 'university_research' && !isPlannedOnly(act)) {
      if (hasText(act.relatedEntityId)) {
        uniqueIds.add(act.relatedEntityId!);
      } else {
        uniqueIds.add(`act:${act.title.toLowerCase().trim()}`);
      }
    }
  }

  const savedCountries = new Set<string>();
  for (const s of savedEntries) {
    const c = universityCountryById.get(s.universityId);
    if (c) savedCountries.add(c);
  }

  return { uniqueIds, savedIds, savedEntries, savedCountries, universityNameById };
}

function collectProfileCoreChecks(profile: StudentAcademicProfile) {
  const checks = [
    hasText(profile.nationality),
    hasText(profile.educationalSystem) || hasText(profile.curriculumType),
    hasText(profile.intendedMajor),
    hasText(profile.targetEntryYear),
    hasText(profile.reportedGpa),
    hasText(profile.gpaScale),
  ];
  const filled = checks.filter(Boolean).length;
  return { filled, total: checks.length, established: filled >= 5 };
}

function collectVerifiedTests(profile: StudentAcademicProfile): string[] {
  const list: string[] = [];
  if (isOfficiallyVerifiedTest(profile.satScore, profile.satVerified, profile.satEvidenceType)) {
    list.push(`SAT ${profile.satScore}`);
  }
  if (isOfficiallyVerifiedTest(profile.actScore, profile.actVerified, profile.actEvidenceType)) {
    list.push(`ACT ${profile.actScore}`);
  }
  if (isOfficiallyVerifiedTest(profile.ieltsScore, profile.ieltsVerified, profile.ieltsEvidenceType)) {
    list.push(`IELTS ${profile.ieltsScore}`);
  }
  if (isOfficiallyVerifiedTest(profile.toeflScore, profile.toeflVerified, profile.toeflEvidenceType)) {
    list.push(`TOEFL ${profile.toeflScore}`);
  }
  if (isOfficiallyVerifiedTest(profile.detScore, profile.detVerified, profile.detEvidenceType)) {
    list.push(`DET ${profile.detScore}`);
  }
  if (isOfficiallyVerifiedTest(profile.hskLevel, profile.hskVerified, profile.hskEvidenceType)) {
    list.push(`HSK ${profile.hskLevel}`);
  }
  if (isOfficiallyVerifiedTest(profile.germanLevel, profile.germanVerified, profile.germanEvidenceType)) {
    list.push(`German ${profile.germanLevel}`);
  }
  return list;
}

function collectDeadlinesTracked(input: IntelligentPlanInput): number {
  let count = 0;
  for (const act of input.activities) {
    if (
      act.calendarEventKind === 'university_deadline' ||
      act.calendarEventKind === 'scholarship_deadline' ||
      act.calendarEventKind === 'deadline' ||
      act.calendarEventKind === 'exam'
    ) {
      count += 1;
    }
  }
  for (const op of input.opportunities) {
    if (hasText(op.deadline) || hasText(op.scholarshipDeadline)) count += 1;
  }
  return count;
}

/* ============================================================================
 * 1. AUTOMATIC STUDENT STAGE DETECTION
 *    NEVER classifies a student as Application-Ready just because profile is complete.
 * ========================================================================== */

export function detectStudentStage(input: IntelligentPlanInput): StudentStageAssessment {
  const { studentProfile, activities, essays, extracurriculars, opportunities } = input;
  const profileCore = collectProfileCoreChecks(studentProfile);
  const docs = isUploadedOrVerifiedDoc(studentProfile);
  const verifiedTests = collectVerifiedTests(studentProfile);
  const uniData = collectResearchedUniversityIds(input);
  const savedReadinessReports = input.savedReadinessReports ?? [];

  const activeEssays = essays.filter((e) => !e.isTrashed);
  const essaysWithDraft = activeEssays.filter((e) => countWords(e.content) >= 20);
  const developedEssays = activeEssays.filter(
    (e) =>
      countWords(e.content) >= 250 &&
      (Boolean(e.finalReadSession) ||
        (e.assessments && e.assessments.length > 0) ||
        e.revisions.length >= 2)
  );
  const finalReadEssays = activeEssays.filter((e) => Boolean(e.finalReadSession));

  const scoredAssessments = activities.filter(isScoredAssessment);
  const completedLearningActivities = activities.filter(
    (a) =>
      isSubstantiatedCompletion(a.status) &&
      (a.recordType === 'study_session' ||
        a.recordType === 'assessment' ||
        a.recordType === 'lesson' ||
        a.recordType === 'exercise' ||
        a.recordType === 'business_lesson' ||
        a.recordType === 'project_milestone')
  );
  const deadlinesTrackedCount = collectDeadlinesTracked(input);
  const hasApplyingOrAppliedUni = uniData.savedEntries.some(
    (s) => s.applicationStatus === 'applying' || s.applicationStatus === 'applied' || s.applicationStatus === 'shortlisted'
  );

  const factualCounts = {
    profileCoreFieldsFilled: profileCore.filled,
    profileCoreFieldsTotal: profileCore.total,
    uploadedDocumentsCount: docs.total,
    verifiedTestsCount: verifiedTests.length,
    researchedUniversitiesCount: uniData.uniqueIds.size,
    savedUniversitiesCount: uniData.savedIds.size,
    savedCountriesCount: uniData.savedCountries.size,
    savedReadinessReportsCount: savedReadinessReports.length,
    activeEssayDraftsCount: essaysWithDraft.length,
    developedEssaysCount: developedEssays.length,
    finalReadEssaysCount: finalReadEssays.length,
    scoredAssessmentsCount: scoredAssessments.length,
    extracurricularsCount: extracurriculars.length,
    opportunitiesCount: opportunities.length,
    deadlinesTrackedCount,
  };

  // Building-stage criteria
  const buildingChecks: StageCriterionCheck[] = [
    {
      id: 'crit_profile_core',
      label: 'Basic academic profile established',
      met: profileCore.established,
      detail: `${profileCore.filled} of ${profileCore.total} core profile fields saved (nationality, education system, major, target year, GPA, scale).`,
      targetSection: 'profile',
    },
    {
      id: 'crit_initial_uni_research',
      label: 'Initial university research saved',
      met: uniData.uniqueIds.size >= 1,
      detail:
        uniData.uniqueIds.size > 0
          ? `${uniData.uniqueIds.size} university(ies) saved or researched.`
          : 'No researched or saved universities recorded yet.',
      targetSection: 'university_explorer',
      targetIntent: { universityTab: 'level1' },
    },
    {
      id: 'crit_academic_improvement',
      label: 'Academic improvement activities underway',
      met: scoredAssessments.length >= 1 || completedLearningActivities.length >= 1,
      detail:
        scoredAssessments.length > 0
          ? `${scoredAssessments.length} scored assessment(s) logged.`
          : completedLearningActivities.length > 0
          ? `${completedLearningActivities.length} completed study/project activity(ies) logged.`
          : 'No scored assessments or completed study sessions recorded yet.',
      targetSection: 'learning_intelligence',
    },
    {
      id: 'crit_ec_or_essay_underway',
      label: 'Extracurricular research or essay draft underway',
      met: essaysWithDraft.length >= 1 || extracurriculars.length >= 1 || opportunities.length >= 1,
      detail: `${essaysWithDraft.length} essay draft(s), ${extracurriculars.length} extracurricular(s), ${opportunities.length} saved scholarship(s)/opportunity(ies).`,
      targetSection: 'essay_studio',
      targetIntent: { essayAction: 'new' },
    },
  ];

  const buildingProgressCount = buildingChecks.slice(1).filter((c) => c.met).length;
  const qualifiesBuilding = profileCore.established && buildingProgressCount >= 2;

  // Application-Ready criteria (strict — profile completeness alone NEVER passes!)
  const hasBalancedList =
    uniData.savedIds.size >= 3 &&
    (uniData.savedCountries.size >= 2 || hasApplyingOrAppliedUni);

  const hasDocsOrVerifiedEvidence =
    docs.total >= 1 ||
    verifiedTests.length >= 1 ||
    studentProfile.gpaVerified ||
    studentProfile.gpaEvidenceType === 'officially_verified';

  const appReadyChecks: StageCriterionCheck[] = [
    {
      id: 'crit_balanced_list',
      label: 'Balanced university list established (3+ saved across countries or shortlisted/applying)',
      met: hasBalancedList,
      detail: `${uniData.savedIds.size} saved university(ies) across ${uniData.savedCountries.size} country(ies).`,
      targetSection: 'university_explorer',
      targetIntent: { universityTab: 'level1' },
    },
    {
      id: 'crit_developed_essays',
      label: 'Application essays developed (250+ words with revision, analysis, or Final Read)',
      met: developedEssays.length >= 1,
      detail: `${developedEssays.length} developed essay(s) (${finalReadEssays.length} with Final Read review).`,
      targetSection: 'essay_studio',
      targetIntent: { essayAction: 'new' },
    },
    {
      id: 'crit_requirements_docs_checked',
      label: 'Requirements & supporting documents checked (readiness report + uploaded/verified evidence)',
      met: savedReadinessReports.length >= 1 && hasDocsOrVerifiedEvidence,
      detail: `${savedReadinessReports.length} readiness report(s) saved; ${docs.total} document(s) uploaded; ${verifiedTests.length} verified test(s).`,
      targetSection: 'university_explorer',
      targetIntent: { universityTab: 'level3' },
    },
    {
      id: 'crit_deadlines_tracked',
      label: 'Deadlines and application progress tracked',
      met: deadlinesTrackedCount >= 1 && (uniData.savedEntries.length >= 1 || opportunities.length >= 1),
      detail: `${deadlinesTrackedCount} deadline/exam item(s) tracked in Planner or Scholarships.`,
      targetSection: 'calendar',
      targetIntent: { calendarMode: 'timeline' },
    },
  ];

  const qualifiesApplicationReady =
    qualifiesBuilding && appReadyChecks.every((c) => c.met);

  let stage: StudentStage = 'beginner';
  let summary = '';
  let criteriaMet: StageCriterionCheck[] = [];
  let criteriaMissingForNext: StageCriterionCheck[] = [];
  let nextStageLabel: string | null = null;

  if (qualifiesApplicationReady) {
    stage = 'application_ready';
    nextStageLabel = null;
    criteriaMet = [...buildingChecks, ...appReadyChecks];
    criteriaMissingForNext = [];
    summary =
      'You have a balanced university list, developed application essays, checked requirements with supporting evidence, and tracked deadlines.';
  } else if (qualifiesBuilding) {
    stage = 'building';
    nextStageLabel = 'Application-Ready';
    criteriaMet = [...buildingChecks.filter((c) => c.met), ...appReadyChecks.filter((c) => c.met)];
    criteriaMissingForNext = appReadyChecks.filter((c) => !c.met);
    summary =
      'Your academic foundation and active preparation are underway. Complete the remaining Application-Ready checks below before calling your list submission-ready.';
  } else {
    stage = 'beginner';
    nextStageLabel = 'Building';
    criteriaMet = buildingChecks.filter((c) => c.met);
    criteriaMissingForNext = buildingChecks.filter((c) => !c.met);
    summary = profileCore.established
      ? 'Your basic academic profile is filled in, which is a strong start—but a complete profile alone never moves you to Application-Ready. Save university research, scored practice, extracurriculars, or an essay draft to enter Building.'
      : 'Your basic academic profile and initial university or essay preparation are still incomplete. Start by establishing your core records so your checklist can verify real progress.';
  }

  return {
    stage,
    label: STUDENT_STAGE_LABELS[stage],
    nextStageLabel,
    summary,
    criteriaMet,
    criteriaMissingForNext,
    factualCounts,
  };
}

/* ============================================================================
 * 2. INTELLIGENT SELF-UPDATING CHECKLIST (ALL 13 REQUIRED CATEGORIES)
 * ========================================================================== */

export function evaluateIntelligentChecklist(input: IntelligentPlanInput): IntelligentChecklistItem[] {
  const todayIso = input.todayIso ?? getTodayIso();
  const {
    studentProfile,
    activities,
    essays,
    journals,
    extracurriculars,
    opportunities,
  } = input;
  const overrides = input.checklistTaskOverrides ?? {};
  const docs = isUploadedOrVerifiedDoc(studentProfile);
  const verifiedTests = collectVerifiedTests(studentProfile);
  const profileCore = collectProfileCoreChecks(studentProfile);
  const uniData = collectResearchedUniversityIds(input);
  const savedReadinessReports = input.savedReadinessReports ?? [];
  const activeEssays = essays.filter((e) => !e.isTrashed);
  const nonTrashedJournals = journals.filter((j) => !j.isTrashed);

  const items: IntelligentChecklistItem[] = [];

  const pushItem = (
    raw: Omit<IntelligentChecklistItem, 'categoryLabel' | 'bucket' | 'pinned' | 'hasUserOverride' | 'isAutomatic'>
  ) => {
    const meta = CHECKLIST_CATEGORY_MAP.get(raw.categoryId)!;
    const base: Omit<IntelligentChecklistItem, 'pinned' | 'hasUserOverride'> = {
      ...raw,
      isAutomatic: true,
      categoryLabel: meta.label,
      bucket: statusBucket(raw.status, raw.priority),
    };
    items.push(applyOverride(base, overrides[raw.id], todayIso));
  };

  // Helper to check if user explicitly created a linked planned activity
  const findPlannedActivityDate = (matchFn: (a: ActivityRecord) => boolean): string | undefined => {
    const planned = activities
      .filter((a) => isPlannedOnly(a) && matchFn(a))
      .sort((a, b) => a.activityDate.localeCompare(b.activityDate));
    return planned[0]?.activityDate;
  };

  /* ---- 1. UNIVERSITY APPLICATIONS ---- */
  // 1a. Core academic profile & educational history
  {
    const hasEduHistory =
      hasText(studentProfile.currentInstitution) || hasText(studentProfile.secondarySchoolName);
    let status: ChecklistStatus = 'not_assessed';
    const evidenceFound: string[] = [];
    if (profileCore.filled > 0) {
      evidenceFound.push(`${profileCore.filled}/${profileCore.total} core profile fields saved`);
    }
    if (hasEduHistory) {
      evidenceFound.push(
        `School/institution recorded: ${studentProfile.currentInstitution || studentProfile.secondarySchoolName}`
      );
    }
    if (studentProfile.gpaVerified || studentProfile.gpaEvidenceType === 'officially_verified') {
      status = 'verified';
      evidenceFound.push(`GPA verified (${studentProfile.reportedGpa} / ${studentProfile.gpaScale})`);
    } else if (profileCore.established && hasEduHistory) {
      status = 'completed_with_evidence';
    } else if (profileCore.filled > 0) {
      status = 'in_progress';
    }

    pushItem({
      id: 'chk_academic_profile',
      title: 'Complete Academic Profile & Educational History',
      categoryId: 'university_applications',
      subject: 'Admissions',
      status,
      priority: 'urgent',
      estimatedMinutes: 20,
      planningHorizon: 'daily',
      evidenceRequired: 'Nationality, education system, school history, intended major, target year, GPA, and grading scale saved.',
      evidenceFound,
      whyItMatters: 'Every university readiness check, scholarship filter, and GPA assessment reads from your actual academic profile.',
      missingRequirementOrProblem:
        status === 'verified' || status === 'completed_with_evidence'
          ? 'Core profile fields are saved; keep grades and verified scores updated as new results arrive.'
          : `${profileCore.total - profileCore.filled} core field(s) or school history details still missing.`,
      targetSection: 'profile',
      actionLabel: 'Open Academic Profile',
    });
  }

  // 1b. Upload official transcript & supporting academic documents
  {
    let status: ChecklistStatus = 'not_assessed';
    const evidenceFound = [...docs.labels];
    if (docs.verified > 0) {
      status = 'verified';
    } else if (docs.total > 0) {
      status = 'completed_with_evidence';
    } else {
      const plannedDate = findPlannedActivityDate((a) => /transcript|document|credential/i.test(a.title));
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_academic_documents',
      title: 'Upload Transcript & Supporting Academic Documents',
      categoryId: 'university_applications',
      subject: 'Admissions',
      status,
      priority: 'high',
      estimatedMinutes: 15,
      planningHorizon: 'weekly',
      evidenceRequired: 'At least one uploaded transcript, score report, or diploma in your Academic Profile.',
      evidenceFound,
      whyItMatters: 'Self-entered grades alone remain unverified during admissions readiness assessments.',
      missingRequirementOrProblem:
        docs.total > 0
          ? docs.verified > 0
            ? 'Official verified document(s) attached.'
            : 'Document(s) uploaded but not yet marked officially verified.'
          : 'No transcript or supporting document has been uploaded yet.',
      targetSection: 'profile',
      actionLabel: 'Upload Document',
    });
  }

  // 1c. Verified standardized test scores (academic status)
  {
    const selfEnteredTests: string[] = [];
    if (studentProfile.satScore) selfEnteredTests.push(`SAT ${studentProfile.satScore} (${studentProfile.satVerified ? 'verified' : 'unverified'})`);
    if (studentProfile.actScore) selfEnteredTests.push(`ACT ${studentProfile.actScore} (${studentProfile.actVerified ? 'verified' : 'unverified'})`);
    if (studentProfile.ieltsScore) selfEnteredTests.push(`IELTS ${studentProfile.ieltsScore} (${studentProfile.ieltsVerified ? 'verified' : 'unverified'})`);
    if (studentProfile.toeflScore) selfEnteredTests.push(`TOEFL ${studentProfile.toeflScore} (${studentProfile.toeflVerified ? 'verified' : 'unverified'})`);
    if (studentProfile.detScore) selfEnteredTests.push(`DET ${studentProfile.detScore} (${studentProfile.detVerified ? 'verified' : 'unverified'})`);

    let status: ChecklistStatus = 'not_assessed';
    if (verifiedTests.length > 0) status = 'verified';
    else if (selfEnteredTests.length > 0) status = 'in_progress';
    else {
      const plannedDate = findPlannedActivityDate((a) => /\b(sat|act|ielts|toefl|det)\b/i.test(a.title) && a.calendarEventKind === 'exam');
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_verified_test_scores',
      title: 'Record & Verify Standardized Test Scores',
      categoryId: 'university_applications',
      subject: 'Testing & Credentials',
      status,
      priority: 'high',
      estimatedMinutes: 10,
      planningHorizon: 'long_term',
      evidenceRequired: 'Official verified SAT, ACT, IELTS, TOEFL, or DET score saved with verification evidence.',
      evidenceFound: verifiedTests.length > 0 ? verifiedTests : selfEnteredTests,
      whyItMatters: 'Verified scores unlock honest eligibility checks across universities and scholarships.',
      missingRequirementOrProblem:
        verifiedTests.length > 0
          ? `${verifiedTests.length} officially verified test score(s) recorded.`
          : selfEnteredTests.length > 0
          ? 'Score(s) are self-entered; mark as officially verified with score report evidence.'
          : 'No official standardized or English test score recorded yet.',
      targetSection: 'profile',
      actionLabel: 'Update Test Scores',
    });
  }

  // 1d. Recommendations & application readiness check
  {
    const recCount = studentProfile.recommendersIdentified ?? 0;
    const evidenceFound: string[] = [];
    if (recCount > 0) evidenceFound.push(`${recCount} recommender(s) identified`);
    if (savedReadinessReports.length > 0) {
      evidenceFound.push(`${savedReadinessReports.length} university readiness report(s) saved`);
    }
    let status: ChecklistStatus = 'not_assessed';
    if (recCount >= 2 && savedReadinessReports.length >= 1) status = 'completed_with_evidence';
    else if (recCount > 0 || savedReadinessReports.length > 0) status = 'in_progress';

    pushItem({
      id: 'chk_recommendations_readiness',
      title: 'Confirm Recommenders & Run Application Readiness Report',
      categoryId: 'university_applications',
      subject: 'Admissions',
      status,
      priority: 'medium',
      estimatedMinutes: 25,
      planningHorizon: 'long_term',
      evidenceRequired: 'At least 2 recommenders identified and 1 saved Level 3 Chance Me / Readiness Report.',
      evidenceFound,
      whyItMatters: 'Confirms every published requirement—including teacher letters and documents—against your actual profile.',
      missingRequirementOrProblem:
        status === 'completed_with_evidence'
          ? 'Initial recommenders and readiness review documented.'
          : `Missing: ${recCount < 2 ? `${2 - recCount} recommender(s)` : ''}${recCount < 2 && savedReadinessReports.length === 0 ? ' and ' : ''}${savedReadinessReports.length === 0 ? '1 saved readiness report' : ''}.`,
      targetSection: 'university_explorer',
      targetIntent: { universityTab: 'level3' },
      actionLabel: 'Run Readiness Report',
    });
  }

  /* ---- 2. UNIVERSITY & SCHOLARSHIP RESEARCH ---- */
  // 2a. Save 3 researched universities (initial university list)
  {
    const count = uniData.uniqueIds.size;
    const savedCount = uniData.savedIds.size;
    const evidenceFound: string[] = [];
    if (savedCount > 0) {
      const sampleNames = uniData.savedEntries
        .slice(0, 4)
        .map((s) => uniData.universityNameById.get(s.universityId) ?? s.universityId);
      evidenceFound.push(`${savedCount} saved: ${sampleNames.join(', ')}`);
    }
    const noteCount = input.universityNotes.length;
    if (noteCount > 0) evidenceFound.push(`${noteCount} university research note(s) saved`);

    let status: ChecklistStatus = 'not_assessed';
    if (savedCount >= 3 && savedReadinessReports.length >= 1) status = 'verified';
    else if (count >= 3) status = 'completed_with_evidence';
    else if (count > 0) status = 'in_progress';
    else {
      const plannedDate = findPlannedActivityDate((a) => a.recordType === 'university_research');
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_uni_list_initial',
      title: 'Research & Save 3 Target Universities',
      categoryId: 'university_scholarship_research',
      subject: 'University Research',
      status,
      priority: 'urgent',
      estimatedMinutes: 45,
      planningHorizon: 'weekly',
      evidenceRequired: '3 unique universities saved in your directory or backed by research notes.',
      evidenceFound,
      whyItMatters: 'Requirements, essays, English thresholds, and deadlines only become concrete once you anchor them to real universities.',
      missingRequirementOrProblem:
        count >= 3
          ? 'Initial 3-university list is established.'
          : `${3 - count} more researched/saved university(ies) needed to complete your initial list.`,
      targetSection: 'university_explorer',
      targetIntent: { universityTab: 'level1' },
      actionLabel: 'Explore Universities',
    });
  }

  // 2b. Scholarship discovery & funding deadlines
  {
    const savedScholarships = opportunities.filter(
      (o) => o.type === 'scholarship' || Boolean(o.scholarshipDeadline)
    );
    const withDeadlines = savedScholarships.filter((o) => hasText(o.deadline) || hasText(o.scholarshipDeadline));
    const evidenceFound = savedScholarships.slice(0, 4).map((o) =>
      `${o.title}${o.scholarshipDeadline || o.deadline ? ` (due ${o.scholarshipDeadline || o.deadline})` : ''}`
    );

    let status: ChecklistStatus = 'not_assessed';
    if (savedScholarships.length >= 2 && withDeadlines.length >= 1) status = 'completed_with_evidence';
    else if (savedScholarships.length >= 1) status = 'in_progress';
    else {
      const plannedDate = findPlannedActivityDate((a) => a.recordType === 'scholarship_research');
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_scholarship_research',
      title: 'Shortlist Scholarships & Track Aid Deadlines',
      categoryId: 'university_scholarship_research',
      subject: 'Financial Aid',
      status,
      priority: studentProfile.financialAidNeeded ? 'urgent' : 'medium',
      estimatedMinutes: 35,
      planningHorizon: 'weekly',
      evidenceRequired: 'At least 2 scholarships saved in Scholarship Radar with real deadlines checked.',
      evidenceFound,
      whyItMatters: 'Many full-funding international scholarships close earlier than regular university admissions.',
      missingRequirementOrProblem:
        savedScholarships.length >= 2
          ? 'Initial scholarship shortlist recorded.'
          : 'Save genuine scholarships matching your country and degree route.',
      targetSection: 'extracurricular_radar',
      targetIntent: { radarTab: 'radar' },
      actionLabel: 'Open Scholarship Radar',
    });
  }

  // 2c. Per-university requirement & application items when universities are saved
  for (const saved of uniData.savedEntries.slice(0, 6)) {
    const uniName = uniData.universityNameById.get(saved.universityId) ?? saved.universityId;
    const report = savedReadinessReports.find((r) => r.universityId === saved.universityId);
    const linkedEssay = activeEssays.find(
      (e) => e.targetUniversityId === saved.universityId || (e.targetUniversityName && e.targetUniversityName.toLowerCase() === uniName.toLowerCase())
    );
    const evidenceFound: string[] = [`Status: ${saved.applicationStatus.replace('_', ' ')}`];
    if (report) {
      evidenceFound.push(`Readiness report: ${report.readinessVerifiedCount}/${report.readinessApplicableCount} verified`);
    }
    if (linkedEssay) {
      evidenceFound.push(`Linked essay: ${linkedEssay.title} (${countWords(linkedEssay.content)} words)`);
    }

    let status: ChecklistStatus = 'planned';
    if (saved.applicationStatus === 'applied' || saved.applicationStatus === 'decision_received') {
      status = 'verified';
    } else if (report && linkedEssay && countWords(linkedEssay.content) >= 150) {
      status = 'completed_with_evidence';
    } else if (report || linkedEssay || saved.applicationStatus === 'applying' || saved.applicationStatus === 'shortlisted') {
      status = 'in_progress';
    }

    pushItem({
      id: `chk_uni_${saved.universityId}`,
      title: `Review Requirements & Readiness · ${uniName}`,
      categoryId: 'university_applications',
      subject: 'Admissions',
      universityId: saved.universityId,
      universityName: uniName,
      status,
      priority: saved.applicationStatus === 'applying' ? 'urgent' : 'high',
      estimatedMinutes: 30,
      planningHorizon: 'long_term',
      evidenceRequired: `Level 3 readiness report saved and supplemental essay drafted for ${uniName}.`,
      evidenceFound,
      whyItMatters: `Each university publishes distinct route rules, English scores, and supplemental prompts.`,
      missingRequirementOrProblem: report
        ? linkedEssay
          ? 'Readiness report and essay linked — verify remaining deadline items.'
          : `No supplemental/university-specific essay linked to ${uniName} yet.`
        : `No readiness report saved for ${uniName} yet.`,
      targetSection: 'university_explorer',
      targetIntent: { universityTab: 'level2', universityId: saved.universityId },
      actionLabel: `Open ${uniName}`,
    });
  }

  /* ---- 3. SAT MATHEMATICS ---- */
  {
    const satMathAssessments = activities.filter(
      (a) =>
        isScoredAssessment(a) &&
        a.assessment!.domain === 'SAT' &&
        matchesKeyword(`${a.title} ${a.subject ?? ''} ${a.assessment?.topic ?? ''}`, [/math|algebra|geometry|trig|calculus|quant|problem/i])
    );
    const satMathSessions = activities.filter(
      (a) =>
        !isPlannedOnly(a) &&
        isSubstantiatedCompletion(a.status) &&
        (a.categoryId === 'm02' || (a.assessment?.domain === 'SAT' && /math/i.test(`${a.title} ${a.subject ?? ''}`)))
    );
    const evidenceFound = satMathAssessments.slice(0, 3).map(formatAssessmentEvidence);
    if (satMathAssessments.length === 0 && satMathSessions.length > 0) {
      evidenceFound.push(`${satMathSessions.length} completed SAT Math study session(s)`);
    }

    let status: ChecklistStatus = 'not_assessed';
    if (isOfficiallyVerifiedTest(studentProfile.satScore, studentProfile.satVerified, studentProfile.satEvidenceType)) {
      status = 'verified';
      evidenceFound.unshift(`Official SAT ${studentProfile.satScore}${studentProfile.satSubscores ? ` (${studentProfile.satSubscores})` : ''}`);
    } else if (satMathAssessments.length >= 1) {
      status = 'completed_with_evidence';
    } else if (satMathSessions.length >= 1) {
      status = 'attempted';
    } else {
      const plannedDate = findPlannedActivityDate((a) => /sat/i.test(a.title) && /math/i.test(a.title));
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_sat_math',
      title: 'Complete a Scored SAT Mathematics Assessment',
      categoryId: 'sat_math',
      subject: 'SAT Mathematics',
      status,
      priority: 'high',
      estimatedMinutes: 35,
      planningHorizon: 'weekly',
      evidenceRequired: 'At least one completed scored SAT Math assessment in Learning Academy (or verified SAT score).',
      evidenceFound,
      whyItMatters: 'Pinpoints exact algebra, geometry, and problem-solving gaps with real scored accuracy.',
      missingRequirementOrProblem:
        satMathAssessments.length > 0 || status === 'verified'
          ? 'Real SAT Math score evidence recorded.'
          : 'No scored SAT Math assessment recorded yet.',
      targetSection: 'learning_intelligence',
      targetIntent: { prepDomain: 'SAT', prepTitle: 'SAT Mathematics', openCourse: true },
      actionLabel: 'Practice SAT Math',
    });
  }

  /* ---- 4. SAT READING & WRITING ---- */
  {
    const satRwAssessments = activities.filter(
      (a) =>
        isScoredAssessment(a) &&
        a.assessment!.domain === 'SAT' &&
        matchesKeyword(`${a.title} ${a.subject ?? ''} ${a.assessment?.topic ?? ''}`, [/reading|writing|grammar|verbal|r&w|r\/w|evidence/i])
    );
    const satRwGeneric = activities.filter(
      (a) =>
        isScoredAssessment(a) &&
        a.assessment!.domain === 'SAT' &&
        !matchesKeyword(`${a.title} ${a.subject ?? ''} ${a.assessment?.topic ?? ''}`, [/math|algebra|geometry|trig|quant/i])
    );
    const matched = satRwAssessments.length > 0 ? satRwAssessments : satRwGeneric;
    const evidenceFound = matched.slice(0, 3).map(formatAssessmentEvidence);

    let status: ChecklistStatus = 'not_assessed';
    if (isOfficiallyVerifiedTest(studentProfile.satScore, studentProfile.satVerified, studentProfile.satEvidenceType)) {
      status = 'verified';
      evidenceFound.unshift(`Official SAT ${studentProfile.satScore}`);
    } else if (matched.length >= 1) {
      status = 'completed_with_evidence';
    } else {
      const hasStartedRw = activities.some(
        (a) => !isPlannedOnly(a) && a.categoryId === 'm01' && isSubstantiatedCompletion(a.status)
      );
      if (hasStartedRw) status = 'attempted';
      else {
        const plannedDate = findPlannedActivityDate((a) => /sat/i.test(a.title) && /reading|writing|verbal|r&w/i.test(a.title));
        if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
      }
    }

    pushItem({
      id: 'chk_sat_rw',
      title: 'Complete a Scored SAT Reading & Writing Assessment',
      categoryId: 'sat_reading_writing',
      subject: 'SAT Reading & Writing',
      status,
      priority: 'high',
      estimatedMinutes: 35,
      planningHorizon: 'weekly',
      evidenceRequired: 'At least one completed scored SAT Reading & Writing assessment in Learning Academy.',
      evidenceFound,
      whyItMatters: 'Builds timed comprehension, rhetorical analysis, and standard English conventions.',
      missingRequirementOrProblem:
        matched.length > 0 || status === 'verified'
          ? 'Scored Reading & Writing evidence logged.'
          : 'No scored SAT Reading & Writing assessment recorded yet.',
      targetSection: 'learning_intelligence',
      targetIntent: { prepDomain: 'SAT', prepTitle: 'SAT Reading & Writing', openCourse: true },
      actionLabel: 'Practice SAT R&W',
    });
  }

  /* ---- 5. IELTS & ENGLISH DEVELOPMENT ---- */
  {
    const englishAssessments = activities.filter(
      (a) =>
        isScoredAssessment(a) &&
        (['IELTS', 'TOEFL', 'DET', 'English', 'Grammar', 'Reading Comprehension', 'Vocabulary', 'Writing'] as AssessmentDomain[]).includes(
          a.assessment!.domain
        )
    );
    const verifiedEnglish =
      isOfficiallyVerifiedTest(studentProfile.ieltsScore, studentProfile.ieltsVerified, studentProfile.ieltsEvidenceType) ||
      isOfficiallyVerifiedTest(studentProfile.toeflScore, studentProfile.toeflVerified, studentProfile.toeflEvidenceType) ||
      isOfficiallyVerifiedTest(studentProfile.detScore, studentProfile.detVerified, studentProfile.detEvidenceType);

    const evidenceFound: string[] = [];
    if (studentProfile.ieltsScore) evidenceFound.push(`IELTS ${studentProfile.ieltsScore} (${studentProfile.ieltsVerified ? 'verified' : 'self-entered'})`);
    if (studentProfile.toeflScore) evidenceFound.push(`TOEFL ${studentProfile.toeflScore} (${studentProfile.toeflVerified ? 'verified' : 'self-entered'})`);
    if (studentProfile.detScore) evidenceFound.push(`DET ${studentProfile.detScore} (${studentProfile.detVerified ? 'verified' : 'self-entered'})`);
    evidenceFound.push(...englishAssessments.slice(0, 3).map(formatAssessmentEvidence));

    let status: ChecklistStatus = 'not_assessed';
    if (verifiedEnglish) status = 'verified';
    else if (englishAssessments.length >= 1) status = 'completed_with_evidence';
    else if (studentProfile.ieltsScore || studentProfile.toeflScore || studentProfile.detScore) status = 'in_progress';
    else {
      const plannedDate = findPlannedActivityDate((a) => /\b(ielts|toefl|det|english|vocab|grammar)\b/i.test(a.title));
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_ielts_english',
      title: 'Advance IELTS / English Proficiency Evidence',
      categoryId: 'ielts_english',
      subject: 'English Proficiency',
      status,
      priority: 'high',
      estimatedMinutes: 30,
      planningHorizon: 'weekly',
      evidenceRequired: 'Verified IELTS/TOEFL/DET score or a completed scored English assessment in Learning Academy.',
      evidenceFound,
      whyItMatters: 'Most international degree programs require documented English proficiency before admission.',
      missingRequirementOrProblem:
        verifiedEnglish
          ? 'Official English proficiency score verified.'
          : englishAssessments.length > 0
          ? 'Practice evidence recorded; add an official IELTS/TOEFL/DET score when taken.'
          : 'No English proficiency score or scored practice session logged yet.',
      targetSection: 'learning_intelligence',
      targetIntent: { prepDomain: 'IELTS', openCourse: true },
      actionLabel: 'Open English / IELTS Prep',
    });
  }

  /* ---- 6. CHINESE & JAPANESE LANGUAGE LEARNING ---- */
  {
    const cjMatches = activities.filter(
      (a) =>
        !isPlannedOnly(a) &&
        isSubstantiatedCompletion(a.status) &&
        (a.assessment?.domain === 'HSK' ||
          matchesKeyword(`${a.title} ${a.subject ?? ''} ${a.description}`, [/chinese|mandarin|hsk|japanese|jlpt|kanji|hiragana|katakana/i]))
    );
    const cjJournals = nonTrashedJournals.filter((j) =>
      matchesKeyword(`${j.title} ${j.relatedSubject ?? ''} ${j.subject ?? ''}`, [/chinese|mandarin|hsk|japanese|jlpt/i])
    );
    const hasVerifiedHsk = isOfficiallyVerifiedTest(
      studentProfile.hskLevel,
      studentProfile.hskVerified,
      studentProfile.hskEvidenceType
    );
    const evidenceFound: string[] = [];
    if (hasText(studentProfile.hskLevel)) evidenceFound.push(`HSK ${studentProfile.hskLevel}`);
    if (cjMatches.length > 0) evidenceFound.push(`${cjMatches.length} completed Chinese/Japanese session(s)`);
    if (cjJournals.length > 0) evidenceFound.push(`${cjJournals.length} language journal note(s)`);

    let status: ChecklistStatus = 'not_assessed';
    if (hasVerifiedHsk) status = 'verified';
    else if (cjMatches.length >= 1) status = 'completed_with_evidence';
    else if (hasText(studentProfile.hskLevel) || cjJournals.length >= 1) status = 'in_progress';
    else {
      const plannedDate = findPlannedActivityDate((a) => /chinese|mandarin|hsk|japanese|jlpt/i.test(a.title));
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_chinese_japanese',
      title: 'Log Chinese (HSK) or Japanese Language Study',
      categoryId: 'chinese_japanese',
      subject: 'Languages',
      status,
      priority: 'low',
      estimatedMinutes: 30,
      planningHorizon: 'weekly',
      evidenceRequired: 'Completed Chinese/Japanese study session, scored HSK assessment, or verified HSK level.',
      evidenceFound,
      whyItMatters: 'Strengthens eligibility for Chinese and Japanese university tracks and demonstrates sustained discipline.',
      missingRequirementOrProblem:
        status === 'verified' || status === 'completed_with_evidence'
          ? 'Language study progress documented.'
          : 'No completed Chinese or Japanese study record yet (optional unless applying to those tracks).',
      targetSection: 'focus_matrix',
      targetIntent: { focusAnchor: 'timer' },
      actionLabel: 'Log Language Session',
    });
  }

  /* ---- 7. COMPUTER SCIENCE & PROGRAMMING ---- */
  {
    const csAssessments = activities.filter(
      (a) => isScoredAssessment(a) && a.assessment!.domain === 'Computer Science'
    );
    const csActivities = activities.filter(
      (a) =>
        !isPlannedOnly(a) &&
        isSubstantiatedCompletion(a.status) &&
        (a.categoryId === 'm10' ||
          matchesKeyword(`${a.title} ${a.subject ?? ''}`, [/python|javascript|typescript|coding|programming|algorithm|computer science|\bcs\b|web dev/i]))
    );
    const evidenceFound = csAssessments.slice(0, 3).map(formatAssessmentEvidence);
    if (csActivities.length > 0 && csAssessments.length === 0) {
      evidenceFound.push(`${csActivities.length} completed coding/CS activity(ies)`);
    }

    let status: ChecklistStatus = 'not_assessed';
    if (csAssessments.length >= 1 || csActivities.length >= 2) status = 'completed_with_evidence';
    else if (csActivities.length === 1) status = 'attempted';
    else {
      const plannedDate = findPlannedActivityDate((a) => /coding|programming|computer science|python|\bcs\b/i.test(a.title));
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_computer_science',
      title: 'Complete Computer Science Assessment or Coding Session',
      categoryId: 'computer_science',
      subject: 'Computer Science',
      status,
      priority: 'medium',
      estimatedMinutes: 45,
      planningHorizon: 'weekly',
      evidenceRequired: 'A scored Computer Science assessment or completed programming session with notes/output.',
      evidenceFound,
      whyItMatters: 'Demonstrates technical readiness for STEM and computing majors through concrete artifacts.',
      missingRequirementOrProblem:
        status === 'completed_with_evidence'
          ? 'Real CS / programming evidence recorded.'
          : 'No scored CS assessment or completed coding log yet.',
      targetSection: 'learning_intelligence',
      targetIntent: { prepDomain: 'Computer Science', openCourse: true },
      actionLabel: 'Open CS Prep',
    });
  }

  /* ---- 8. MATHEMATICS & SCIENTIFIC RESEARCH ---- */
  {
    const stemAssessments = activities.filter(
      (a) =>
        isScoredAssessment(a) &&
        (a.assessment!.domain === 'Mathematics' || a.assessment!.domain === 'Science')
    );
    const researchJournals = nonTrashedJournals.filter(
      (j) =>
        j.section === 'laboratory' ||
        j.section === 'exploration' ||
        matchesKeyword(`${j.title} ${j.relatedSubject ?? ''} ${j.subject ?? ''}`, [/research|physics|chemistry|biology|math|calculus|experiment|observatory/i])
    );
    const evidenceFound = [
      ...stemAssessments.slice(0, 2).map(formatAssessmentEvidence),
      ...(researchJournals.length > 0 ? [`${researchJournals.length} lab/research journal entry(ies)`] : []),
    ];

    let status: ChecklistStatus = 'not_assessed';
    if (stemAssessments.length >= 1 || researchJournals.length >= 2) status = 'completed_with_evidence';
    else if (researchJournals.length === 1) status = 'attempted';
    else {
      const plannedDate = findPlannedActivityDate((a) => /research|science|calculus|physics|biology|chemistry/i.test(a.title));
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_math_science_research',
      title: 'Record Mathematics or Scientific Research Evidence',
      categoryId: 'math_science_research',
      subject: 'STEM & Research',
      status,
      priority: 'medium',
      estimatedMinutes: 45,
      planningHorizon: 'long_term',
      evidenceRequired: 'A scored Mathematics/Science assessment or documented research/lab journal entry.',
      evidenceFound,
      whyItMatters: 'Shows intellectual curiosity and analytical depth beyond standard test prep.',
      missingRequirementOrProblem:
        status === 'completed_with_evidence'
          ? 'STEM / research evidence recorded.'
          : 'No scored Mathematics/Science assessment or research note logged yet.',
      targetSection: 'exploration_hub',
      actionLabel: 'Open Exploration Hub',
    });
  }

  /* ---- 9. ESSAYS & PERSONAL STATEMENTS ---- */
  // 9a. Main personal statement draft
  {
    const personalEssays = activeEssays.filter(
      (e) => e.category === 'Personal Statement' || e.category === 'Statement of Purpose'
    );
    const primaryEssay =
      personalEssays.sort((a, b) => countWords(b.content) - countWords(a.content))[0] ??
      activeEssays.sort((a, b) => countWords(b.content) - countWords(a.content))[0];
    const wc = primaryEssay ? countWords(primaryEssay.content) : 0;
    const hasFinalRead = Boolean(primaryEssay?.finalReadSession);
    const hasAnalysis = Boolean(primaryEssay?.assessments && primaryEssay.assessments.length > 0);
    const evidenceFound: string[] = [];
    if (primaryEssay) {
      evidenceFound.push(`${primaryEssay.title}: ${wc} words, ${primaryEssay.revisions.length} revision(s)`);
      if (hasAnalysis) evidenceFound.push(`${primaryEssay.assessments!.length} deep essay review(s) saved`);
      if (hasFinalRead) evidenceFound.push(`Final Read session completed`);
    }

    let status: ChecklistStatus = 'not_assessed';
    if (hasFinalRead && wc >= 250) status = 'verified';
    else if (wc >= 250 && (hasAnalysis || (primaryEssay?.revisions.length ?? 0) >= 2)) {
      status = 'completed_with_evidence';
    } else if (wc >= 100) status = 'in_progress';
    else if (primaryEssay && wc > 0) status = 'attempted';
    else {
      const plannedDate = findPlannedActivityDate((a) => a.calendarEventKind === 'essay_document' || a.recordType === 'writing_session');
      if (plannedDate) status = isPastDate(plannedDate, todayIso) ? 'overdue' : 'planned';
    }

    pushItem({
      id: 'chk_personal_statement',
      title: 'Draft & Refine Personal Statement in Essay Studio',
      categoryId: 'essays_personal_statements',
      subject: 'Writing',
      status,
      priority: 'urgent',
      estimatedMinutes: 60,
      planningHorizon: 'weekly',
      evidenceRequired: 'Active draft saved (250+ words) with revision history, deep review, or Final Read session.',
      evidenceFound,
      whyItMatters: 'Your personal statement carries your authentic voice and connects your story across applications.',
      missingRequirementOrProblem: !primaryEssay
        ? 'No essay draft saved in Essay Studio yet.'
        : wc < 250
        ? `Draft is currently ${wc} words — expand with concrete examples and reflection.`
        : hasFinalRead
        ? 'Final Read review completed.'
        : 'Run Deep Essay Analysis and Final Read before finalizing.',
      targetSection: 'essay_studio',
      targetIntent: { essayAction: 'new' },
      actionLabel: primaryEssay ? 'Continue Essay' : 'Start Essay Draft',
    });
  }

  // 9b. University supplemental & scholarship essays
  {
    const supplementalOrScholarship = activeEssays.filter(
      (e) => e.category === 'Supplemental' || e.category === 'Scholarship Essay'
    );
    const evidenceFound = supplementalOrScholarship.slice(0, 3).map(
      (e) => `${e.title} (${e.category}, ${countWords(e.content)} words)`
    );
    let status: ChecklistStatus = 'not_assessed';
    if (supplementalOrScholarship.some((e) => countWords(e.content) >= 150 && (e.finalReadSession || (e.assessments?.length ?? 0) > 0))) {
      status = 'completed_with_evidence';
    } else if (supplementalOrScholarship.length >= 1) {
      status = 'in_progress';
    }

    pushItem({
      id: 'chk_supplemental_essays',
      title: 'Prepare University Supplemental & Scholarship Essays',
      categoryId: 'essays_personal_statements',
      subject: 'Writing',
      status,
      priority: uniData.savedIds.size > 0 ? 'high' : 'medium',
      estimatedMinutes: 45,
      planningHorizon: 'long_term',
      evidenceRequired: 'At least one Supplemental or Scholarship Essay drafted and reviewed for a real target.',
      evidenceFound,
      whyItMatters: 'Tailored essays explain why a specific university or scholarship fits your goals.',
      missingRequirementOrProblem:
        supplementalOrScholarship.length > 0
          ? 'Draft started; verify word limits and prompt alignment before submission.'
          : 'No university supplemental or scholarship essay drafted yet.',
      targetSection: 'essay_studio',
      targetIntent: { essayAction: 'prompt' },
      actionLabel: 'Draft Supplemental',
    });
  }

  /* ---- 10. EXTRACURRICULAR ACTIVITIES ---- */
  {
    const strongEcs = extracurriculars.filter(
      (ec) => hasText(ec.role) && (hasText(ec.measurableImpact) || ec.evidence.length > 0 || ec.milestones.length > 0)
    );
    const evidenceFound = extracurriculars.slice(0, 4).map((ec) => `${ec.title}${ec.role ? ` — ${ec.role}` : ''}`);
    let status: ChecklistStatus = 'not_assessed';
    if (strongEcs.length >= 2) status = 'completed_with_evidence';
    else if (extracurriculars.length >= 1) status = 'in_progress';

    pushItem({
      id: 'chk_extracurriculars',
      title: 'Document Extracurriculars, Leadership & Concrete Impact',
      categoryId: 'extracurriculars',
      subject: 'Extracurriculars',
      status,
      priority: 'medium',
      estimatedMinutes: 25,
      planningHorizon: 'weekly',
      evidenceRequired: 'At least 2 extracurricular records with role and concrete impact or milestone evidence.',
      evidenceFound,
      whyItMatters: 'Selective universities and scholarships evaluate initiative, leadership, and verified impact outside class.',
      missingRequirementOrProblem:
        strongEcs.length >= 2
          ? 'Multiple documented extracurricular records saved.'
          : 'Add concrete roles, hours, and measurable impact rather than bare activity titles.',
      targetSection: 'extracurricular_radar',
      targetIntent: { radarTab: 'extracurriculars' },
      actionLabel: 'Log Extracurricular',
    });
  }

  /* ---- 11. BUSINESS & ENTREPRENEURSHIP ---- */
  {
    const bizActivities = activities.filter(
      (a) =>
        !isPlannedOnly(a) &&
        isSubstantiatedCompletion(a.status) &&
        (a.recordType === 'business_lesson' ||
          a.assessment?.domain === 'Business' ||
          a.categoryId === 'm08' ||
          matchesKeyword(`${a.title} ${a.subject ?? ''}`, [/business|entrepreneur|startup|finance|marketing|economics/i]))
    );
    const evidenceFound = bizActivities.slice(0, 3).map((a) =>
      a.assessment ? formatAssessmentEvidence(a) : `${a.title} (${a.activityDate})`
    );
    let status: ChecklistStatus = 'not_assessed';
    if (bizActivities.some((a) => isScoredAssessment(a)) || bizActivities.length >= 2) {
      status = 'completed_with_evidence';
    } else if (bizActivities.length === 1) {
      status = 'attempted';
    }

    pushItem({
      id: 'chk_business_entrepreneurship',
      title: 'Complete a Business & Entrepreneurship Module or Reflection',
      categoryId: 'business_entrepreneurship',
      subject: 'Business',
      status,
      priority: 'low',
      estimatedMinutes: 30,
      planningHorizon: 'long_term',
      evidenceRequired: 'At least one completed Business Academy lesson, quiz, or entrepreneurial project log.',
      evidenceFound,
      whyItMatters: 'Builds practical decision-making, finance literacy, and leadership context.',
      missingRequirementOrProblem:
        status === 'completed_with_evidence'
          ? 'Business / entrepreneurship learning logged.'
          : 'No completed Business Academy or entrepreneurship record yet.',
      targetSection: 'business_academy',
      actionLabel: 'Open Business Academy',
    });
  }

  /* ---- 12. COMPETITIONS & SUMMER PROGRAMS ---- */
  {
    const compOpps = opportunities.filter(
      (o) =>
        o.type === 'competition' ||
        o.type === 'summer_program' ||
        o.type === 'research' ||
        o.type === 'internship'
    );
    const compEcs = extracurriculars.filter((ec) =>
      matchesKeyword(`${ec.title} ${ec.category ?? ''}`, [/competition|olympiad|hackathon|summer|fellowship|program|research/i])
    );
    const evidenceFound = [
      ...compOpps.slice(0, 3).map((o) => `${o.title} (${o.type})`),
      ...compEcs.slice(0, 2).map((ec) => `${ec.title} (Activity)`),
    ];

    let status: ChecklistStatus = 'not_assessed';
    if (compOpps.length + compEcs.length >= 2) status = 'completed_with_evidence';
    else if (compOpps.length + compEcs.length === 1) status = 'in_progress';

    pushItem({
      id: 'chk_competitions_summer',
      title: 'Track Relevant Competitions & Summer Programs',
      categoryId: 'competitions_summer_programs',
      subject: 'Enrichment',
      status,
      priority: 'medium',
      estimatedMinutes: 25,
      planningHorizon: 'long_term',
      evidenceRequired: 'At least 2 competitions, olympiads, hackathons, or summer programs logged.',
      evidenceFound,
      whyItMatters: 'External programs and competitions offer independent validation of academic strengths.',
      missingRequirementOrProblem:
        compOpps.length + compEcs.length >= 2
          ? 'Competitions / enrichment programs tracked.'
          : 'Identify upcoming competitions or summer programs aligned with your major.',
      targetSection: 'extracurricular_radar',
      targetIntent: { radarTab: 'radar' },
      actionLabel: 'Explore Opportunities',
    });
  }

  /* ---- 13. CERTIFICATIONS & PRACTICAL PROJECTS ---- */
  {
    const projectRecords = activities.filter(
      (a) =>
        !isPlannedOnly(a) &&
        isSubstantiatedCompletion(a.status) &&
        (a.recordType === 'project_milestone' ||
          a.evidence.some((e) => e.type === 'certificate_ref' || e.type === 'link' || e.type === 'file_ref'))
    );
    const awardDocs = studentProfile.academicAwards ?? [];
    const evidenceFound = [
      ...projectRecords.slice(0, 3).map((p) => `${p.title} (${p.activityDate})`),
      ...awardDocs.slice(0, 2).map((aw) => `${aw.title} (${aw.level})`),
    ];

    let status: ChecklistStatus = 'not_assessed';
    if (projectRecords.some((p) => p.evidence.some((e) => e.type === 'certificate_ref')) || awardDocs.some((a) => a.evidenceType === 'officially_verified')) {
      status = 'verified';
    } else if (projectRecords.length >= 1 || awardDocs.length >= 1) {
      status = 'completed_with_evidence';
    }

    pushItem({
      id: 'chk_certifications_projects',
      title: 'Record a Practical Project Milestone or Certification',
      categoryId: 'certifications_projects',
      subject: 'Projects & Certificates',
      status,
      priority: 'medium',
      estimatedMinutes: 60,
      planningHorizon: 'long_term',
      evidenceRequired: 'A completed project milestone with link/file evidence or a recorded certificate/academic award.',
      evidenceFound,
      whyItMatters: 'Tangible projects and verified certificates turn stated interests into provable capability.',
      missingRequirementOrProblem:
        status === 'verified' || status === 'completed_with_evidence'
          ? 'Project / certification evidence recorded.'
          : 'No completed project milestone, certificate, or academic award attached yet.',
      targetSection: 'profile',
      actionLabel: 'Add Award or Project',
    });
  }

  return items;
}

/* ============================================================================
 * 3. NEXT BEST STEP RECOMMENDATION (HOME HUB)
 * ========================================================================== */

export function computeNextBestStep(
  items: IntelligentChecklistItem[]
): NextBestStepRecommendation | null {
  const actionable = items.filter(
    (item) => item.status !== 'completed_with_evidence' && item.status !== 'verified'
  );
  if (actionable.length === 0) return null;

  const statusOrderScore = (s: ChecklistStatus): number => {
    switch (s) {
      case 'overdue':
        return 0;
      case 'in_progress':
        return 1;
      case 'attempted':
        return 2;
      case 'not_assessed':
        return 3;
      case 'planned':
        return 4;
      default:
        return 5;
    }
  };

  const ranked = [...actionable].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    const overdueA = a.status === 'overdue' ? 0 : 1;
    const overdueB = b.status === 'overdue' ? 0 : 1;
    if (overdueA !== overdueB) return overdueA - overdueB;
    const prDiff = priorityRank(a.priority) - priorityRank(b.priority);
    if (prDiff !== 0) return prDiff;
    return statusOrderScore(a.status) - statusOrderScore(b.status);
  });

  const top = ranked[0];
  const runnersUp = ranked.slice(1, 4).map((r) => ({
    itemId: r.id,
    title: r.title,
    categoryLabel: r.categoryLabel,
    status: r.status,
    priority: r.priority,
    estimatedMinutes: r.estimatedMinutes,
    targetSection: r.targetSection,
    targetIntent: r.targetIntent,
    actionLabel: r.actionLabel,
  }));

  return {
    itemId: top.id,
    title: top.title,
    categoryLabel: top.categoryLabel,
    status: top.status,
    priority: top.priority,
    whyItMatters: top.whyItMatters,
    problemAddressed: top.missingRequirementOrProblem,
    estimatedMinutes: top.estimatedMinutes,
    evidenceRequired: top.evidenceRequired,
    targetSection: top.targetSection,
    targetIntent: top.targetIntent,
    actionLabel: top.actionLabel,
    deadline: top.deadline ?? top.scheduledDate,
    pinned: top.pinned,
    runnersUp,
  };
}

/* ============================================================================
 * 4. TRANSPARENT STATUS COUNTS (NO INVENTED PERCENTAGES)
 * ========================================================================== */

export function computeTransparentStatusCounts(
  items: IntelligentChecklistItem[]
): TransparentStatusCounts {
  const counts: TransparentStatusCounts = {
    planned: 0,
    attempted: 0,
    in_progress: 0,
    completed_with_evidence: 0,
    verified: 0,
    overdue: 0,
    not_assessed: 0,
    total: items.length,
  };
  for (const item of items) {
    counts[item.status] += 1;
  }
  return counts;
}

/* ============================================================================
 * 5. COMBINED ENTRY POINT
 * ========================================================================== */

export function buildIntelligentApplicationPlan(
  input: IntelligentPlanInput
): IntelligentApplicationPlan {
  const todayIso = input.todayIso ?? getTodayIso();
  const enrichedInput: IntelligentPlanInput = { ...input, todayIso };
  const stageInfo = detectStudentStage(enrichedInput);
  const items = evaluateIntelligentChecklist(enrichedInput);
  const nextBestStep = computeNextBestStep(items);
  const statusCounts = computeTransparentStatusCounts(items);

  return {
    stageInfo,
    items,
    nextBestStep,
    statusCounts,
    generatedForDate: todayIso,
  };
}
