/**
 * STAGE 0 — CONNECTED STUDENT INTELLIGENCE, PERSONAL RECORDS & EVIDENCE FOUNDATION
 * Shared TypeScript Data Architecture
 */

export type EvidenceStatus =
  | 'planned'
  | 'started'
  | 'attempted'
  | 'completed'
  | 'assessed'
  | 'verified'
  | 'mastered';

export const EVIDENCE_STATUS_ORDER: EvidenceStatus[] = [
  'planned',
  'started',
  'attempted',
  'completed',
  'assessed',
  'verified',
  'mastered',
];

export const EVIDENCE_STATUS_LABELS: Record<EvidenceStatus, string> = {
  planned: 'Planned',
  started: 'Started',
  attempted: 'Attempted',
  completed: 'Completed',
  assessed: 'Assessed',
  verified: 'Verified',
  mastered: 'Mastered',
};

export type ModuleKey =
  | 'focus'
  | 'calendar'
  | 'matrix'
  | 'essay'
  | 'academy'
  | 'test_prep'
  | 'university'
  | 'extracurricular'
  | 'opportunity'
  | 'exploration'
  | 'laboratory'
  | 'journal'
  | 'library'
  | 'workspace'
  | 'analytics'
  | 'mentor';

export type ActivityRecordType =
  | 'study_session'
  | 'lesson'
  | 'exercise'
  | 'assessment'
  | 'writing_session'
  | 'writing_revision'
  | 'university_research'
  | 'scholarship_research'
  | 'project_milestone'
  | 'business_lesson'
  | 'extracurricular'
  | 'exploration_observation'
  | 'lab_experiment'
  | 'journal_entry'
  | 'quest_completion'
  | 'reading_progress'
  | 'custom';

export type SourceAttributionType =
  | 'official'
  | 'cds'
  | 'user_recorded'
  | 'timer_verified'
  | 'assessment_scored'
  | 'expert_advice'
  | 'student_experience'
  | 'estimate'
  | 'imported';

export interface ChangeHistoryEntry {
  id: string;
  timestamp: string;
  action: 'created' | 'updated' | 'status_changed' | 'evidence_added' | 'trashed' | 'restored' | 'imported';
  summary: string;
  previousStatus?: EvidenceStatus;
  newStatus?: EvidenceStatus;
}

export interface EvidenceItem {
  id: string;
  type:
    | 'note'
    | 'link'
    | 'file_ref'
    | 'timer_log'
    | 'assessment_result'
    | 'revision_diff'
    | 'observation_data'
    | 'certificate_ref';
  summary: string;
  sourceUrl?: string;
  createdAt: string;
  verifiedAt?: string;
}

export type AssessmentDomain =
  | 'SAT'
  | 'ACT'
  | 'IELTS'
  | 'TOEFL'
  | 'DET'
  | 'HSK'
  | 'German'
  | 'Entrance Exam'
  | 'Mathematics'
  | 'English'
  | 'Grammar'
  | 'Reading Comprehension'
  | 'Vocabulary'
  | 'Writing'
  | 'Computer Science'
  | 'Science'
  | 'Business'
  | 'Custom';

export interface AssessmentResult {
  domain: AssessmentDomain;
  topic: string;
  /** Strictly comparable assessments must share this key (e.g. "SAT-Math-Full", "IELTS-Reading") */
  comparableGroupKey: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  rawScore?: number;
  maxScore?: number;
  conceptsMastered: string[];
  conceptsNeedingRevision: string[];
  rubricNotes?: string;
}

export type CalendarEventKind =
  | 'study_session'
  | 'study_goal'
  | 'essay_document'
  | 'exam'
  | 'university_deadline'
  | 'scholarship_deadline'
  | 'project_milestone'
  | 'deadline'
  | 'reminder';

export interface ActivityXpAuditAdjustment {
  status: 'active' | 'corrected' | 'revoked';
  originalXp: number;
  adjustedXp: number;
  reason: string;
  adjustedAt: string;
}

export interface ActivityRecord {
  id: string;
  /** Prevents duplicate time, XP, and completion records across connected modules */
  dedupeKey?: string;
  categoryId: string; // Maps to 19-item Matrix ID (m01..m19) or custom category
  module: ModuleKey;
  recordType: ActivityRecordType;
  calendarEventKind?: CalendarEventKind;
  title: string;
  description: string;
  status: EvidenceStatus;
  /** Actual activity date YYYY-MM-DD */
  activityDate: string;
  startTime?: string;
  endTime?: string;
  /** Optional planner reminder date (YYYY-MM-DD) and custom reminder note */
  reminderDate?: string;
  reminderNote?: string;
  /** Recorded duration in minutes — only counted in analytics when status is completed/assessed/verified */
  durationMinutes: number | null;
  subject?: string;
  relatedEntityId?: string;
  relatedEntityLabel?: string;
  relatedEntityType?:
    | 'essay'
    | 'university'
    | 'journal'
    | 'extracurricular'
    | 'opportunity'
    | 'exploration_target'
    | 'book'
    | 'prep_course';
  learningOutcome?: string;
  /** Optional planner organization metadata (preserves custom & scheduled tasks cleanly) */
  priority?: ChecklistPriority;
  planningHorizon?: PlanningHorizon;
  targetUniversityId?: string;
  targetUniversityName?: string;
  evidenceRequired?: string;
  evidence: EvidenceItem[];
  assessment?: AssessmentResult;
  sourceInfo: {
    originModule: ModuleKey;
    sourceType: SourceAttributionType;
    sourceUrl?: string;
    verificationDate?: string;
  };
  /** Transparently computed by evidence rules; 0 for planned/started */
  xpAwarded: number;
  xpAuditAdjustment?: ActivityXpAuditAdjustment;
  createdAt: string;
  updatedAt: string;
  history: ChangeHistoryEntry[];
}

/* ============================================================================
 * 19-ITEM CORE ACTIVITY MATRIX
 * ========================================================================== */

export interface MatrixCategoryItem {
  id: string; // m01 .. m19 or custom_*
  order: number;
  label: string;
  shortLabel: string;
  description: string;
  domain: 'Global Scholar' | 'Cosmos Legacy' | 'Cross-Domain';
  color: string; // Hex color for calendar, donut, bars, heatmap, tiles
  isCore19: boolean;
  weeklyTargetMinutes?: number;
}

/* ============================================================================
 * ESSAY STUDIO
 * ========================================================================== */

export type EssayCategory =
  | 'Personal Statement'
  | 'Supplemental'
  | 'Scholarship Essay'
  | 'Statement of Purpose'
  | 'Academic & Research Document'
  | 'Application Document'
  | 'Academic Essay'
  | 'SAT / IELTS / DET Writing'
  | 'Research Paper'
  | 'Reflection'
  | 'Creative';

export type EssayScoringMethodId = 'essay_rubric_v1_ai' | 'essay_rubric_v1_local';

export type EssayWeaknessCategory =
  | 'grammar_punctuation'
  | 'sentence_clarity'
  | 'vocabulary_choice'
  | 'repetition_wordiness'
  | 'intro_conclusion'
  | 'organization_transitions'
  | 'unsupported_claim'
  | 'unclear_example'
  | 'voice_reflection'
  | 'prompt_alignment';

export type EssayDimensionKey =
  | 'prompt_response'
  | 'grammar_punctuation'
  | 'sentence_clarity'
  | 'vocabulary_choice'
  | 'concision_repetition'
  | 'organization_transitions'
  | 'evidence_specificity'
  | 'voice_reflection';

export interface EssayDimensionScore {
  key: EssayDimensionKey;
  label: string;
  /** Numeric score on a transparent 0–10 rubric scale */
  score: number;
  band: 'Strong' | 'Developing' | 'Needs Focused Work';
  rationale: string;
}

export interface EssayWeaknessFinding {
  id: string;
  category: EssayWeaknessCategory;
  severity: 'important' | 'minor';
  /** 1-indexed paragraph number where this passage appears */
  paragraphIndex: number;
  /** Exact sentence or passage quoted verbatim from the essay */
  excerpt: string;
  whatIsWrong: string;
  whyItMatters: string;
  howToImprove: string;
  /** One example of a possible revision — never silently overwrites the student's text */
  exampleRevision: string;
  /** Transferable writing rule or principle to remember */
  writingRule: string;
  learningPathway: 'english_literature' | 'essay_writing';
  blackNotebookSaved?: boolean;
}

export interface EssayAssessmentRecord {
  id: string;
  createdAt: string;
  versionLabel: string;
  scoringMethodId: EssayScoringMethodId;
  scoringMethodLabel: string;
  wordCount: number;
  paragraphCount: number;
  contentSnapshot: string;
  /** Concise 2–3 sentence summary (never a giant wall of text) */
  overallSummary: string;
  strengths: string[];
  dimensions: EssayDimensionScore[];
  findings: EssayWeaknessFinding[];
  revisionPriorities: string[];
  archivedToJournal?: boolean;
}

export interface FinalReadFlag {
  id: string;
  severity: 'important' | 'minor';
  category: EssayWeaknessCategory;
  excerpt: string;
  whatIsWrong: string;
  whyItMatters: string;
  howToImprove: string;
  exampleRevision: string;
  writingRule: string;
  learningPathway: 'english_literature' | 'essay_writing';
  resolved: boolean;
  resolvedAt?: string;
  resolutionNote?: string;
  blackNotebookSaved?: boolean;
}

export interface FinalReadSectionReview {
  sectionIndex: number; // 1-indexed
  roleLabel: string; // e.g., "Section 1 · Introduction"
  excerptPreview: string;
  summary: string;
  flags: FinalReadFlag[];
}

export interface FinalReadSession {
  id: string;
  startedAt: string;
  updatedAt: string;
  recheckCount: number;
  scoringMethodId: EssayScoringMethodId;
  scoringMethodLabel: string;
  /** Original draft preserved before Final Read edits */
  baselineSnapshot: string;
  sections: FinalReadSectionReview[];
  archivedToJournal?: boolean;
}

export interface EssayRevision {
  id: string;
  timestamp: string;
  wordCount: number;
  summary: string;
  contentSnapshot: string;
}

export interface EssayTimedSession {
  id: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  wordsDelta: number;
  completedFullTarget: boolean;
  activityRecordId: string;
}

export interface EssayEntry {
  id: string;
  title: string;
  topic: string;
  category: EssayCategory;
  targetUniversityId?: string;
  targetUniversityName?: string;
  wordLimit?: number | null;
  uploadedFileName?: string;
  content: string;
  resourcesUsed: string[];
  keyLearning: string;
  nextActions: string[];
  promptUsed?: {
    promptText: string;
    suggestedMinutes: number;
  };
  status: EvidenceStatus;
  revisions: EssayRevision[];
  timedSessions: EssayTimedSession[];
  assessments?: EssayAssessmentRecord[];
  finalReadSession?: FinalReadSession;
  isTrashed: boolean;
  trashedAt: string | null;
  createdAt: string;
  updatedAt: string;
  history: ChangeHistoryEntry[];
}

/* ============================================================================
 * SIX JOURNAL SECTIONS & PERSONAL E-BOOK LIBRARY
 * ========================================================================== */

export type JournalSection =
  | 'exploration'
  | 'laboratory'
  | 'student_personal'
  | 'completion_records'
  | 'ebook_library'
  | 'custom_workspace';

export type EBookShelfCountry = 'China' | 'Germany' | 'Canada' | 'USA' | 'Global';

export type PersonalJournalCategoryId =
  | 'mathematics'
  | 'english_literature'
  | 'sat_act'
  | 'ielts_det_toefl'
  | 'essay_studio'
  | 'university_research'
  | 'scholarship_aid'
  | 'business_academy'
  | 'projects_milestones'
  | 'deep_space_astrophysics'
  | 'earth_hub_observatory'
  | 'laboratory_research'
  | 'textbook_curriculum'
  | 'extracurricular_leadership'
  | 'personal_reflections'
  | 'completed_quests';

export interface JournalEntry {
  id: string;
  section: JournalSection;
  journalCategory?: PersonalJournalCategoryId;
  dedupeKey?: string;
  autoRecordedSource?: string;
  title: string;
  date: string; // YYYY-MM-DD
  activityTime?: string; // HH:MM or ISO timestamp
  status: EvidenceStatus;
  linkedActivityId?: string;
  // Unified 10-field Central Development Record properties (Stage 5.4.4)
  whatCompleted?: string;
  assessmentSummary?: string;
  mistakesAndWeakPoints?: string;
  resourcesAndLinks?: string[];
  evidenceAttachments?: string[];
  originalContentSnapshot?: string;
  revisedContentSnapshot?: string;
  isTrashed?: boolean;
  trashedAt?: string | null;
  // Exploration Journal fields
  observatoryMode?: 'Earth Hub Observatory' | 'Deep Space Finder' | 'Universe Exploration';
  targetName?: string;
  coordinates?: string;
  observationNotes?: string;
  scientificContext?: string;
  // Laboratory Research Journal fields
  researchQuestion?: string;
  hypothesis?: string;
  experimentMethod?: string;
  observations?: string;
  findings?: string;
  conclusions?: string;
  // Student Personal Journal fields
  dailyActivities?: string;
  reflections?: string;
  goals?: string;
  missedTasks?: string;
  keyLearning?: string;
  personalDevelopment?: string;
  // Completion Records fields
  evidenceSummary?: string;
  artifactRef?: string;
  completedModule?: ModuleKey;
  // Personal E-Book Library fields
  shelf?: EBookShelfCountry;
  author?: string;
  subject?: string;
  totalPages?: number;
  pagesRead?: number;
  readingNotes?: string;
  sourceUrl?: string;
  // Custom Workspace fields
  collectionName?: string;
  customCategory?: string;
  body?: string;
  tags?: string[];
  // Structured Research & Cross-Module Connection metadata (Stage 5.5)
  topic?: string;
  relatedUniversityId?: string;
  relatedUniversityName?: string;
  relatedOpportunityId?: string;
  relatedOpportunityTitle?: string;
  relatedSubject?: string;
  sourceName?: string;
  sourceType?: SourceAttributionType;
  verificationDate?: string;
  keyFindings?: string;
  personalNotes?: string;
  nextActions?: string[];
  relatedLessonIds?: string[];
  createdAt: string;
  updatedAt: string;
  history: ChangeHistoryEntry[];
}

/* ============================================================================
 * 3-LEVEL UNIVERSITY ADMISSIONS & RESEARCH INTELLIGENCE
 * ========================================================================== */

export type UniversityCountry = 'USA' | 'Canada' | 'Germany' | 'China' | 'Global';

export type UniversityCountryFilter = UniversityCountry | 'ALL';

export type VerificationStatus = 'Verified' | 'Needs verification' | 'Annual update pending';

export type CdsImportance =
  | 'Very Important'
  | 'Important'
  | 'Considered'
  | 'Not Considered'
  | 'Not Published'
  | 'Not Applicable';

export type UniversityProgramTrack =
  | 'Computer Science'
  | 'Artificial Intelligence'
  | 'Software Engineering'
  | 'Computer Engineering'
  | 'Data Science'
  | 'Cybersecurity'
  | 'Robotics';

export type UniversityPrepCheatSheetKey =
  | 'sat'
  | 'act'
  | 'ielts'
  | 'toefl'
  | 'det'
  | 'hsk'
  | 'german'
  | 'math_prereqs'
  | 'entrance_exam'
  | 'essays_recs';

export interface VerifiedFact {
  id: string;
  label: string;
  value: string;
  sourceName: string;
  sourceUrl: string;
  sourceType: SourceAttributionType;
  verifiedDate: string;
  applicationCycle?: string;
  verificationStatus?: VerificationStatus;
}

export interface CdsSectionC7 {
  academicRigor: CdsImportance;
  classRank: CdsImportance;
  academicGpa: CdsImportance;
  standardizedTests: CdsImportance;
  applicationEssay: CdsImportance;
  recommendations: CdsImportance;
  extracurricularActivities: CdsImportance;
  talentAbility: CdsImportance;
  characterPersonalQualities: CdsImportance;
  firstGeneration: CdsImportance;
  sourceName: string;
  sourceUrl: string;
  verifiedDate: string;
  applicationCycle?: string;
}

export interface NonUsPriorityItem {
  factor: string;
  importance: CdsImportance;
  note: string;
}

export interface UniversityScholarship {
  id: string;
  name: string;
  coverage: string;
  internationalEligible: boolean;
  deadline: string;
  eligibilitySummary: string;
  sourceUrl: string;
  sourceType: SourceAttributionType;
  verifiedDate: string;
  applicationCycle?: string;
  verificationStatus?: VerificationStatus;
}

export interface UniversityProfile {
  id: string;
  name: string;
  country: UniversityCountry;
  /** Specific destination nation (e.g., United Kingdom, Switzerland, Singapore, United States) */
  specificCountry?: string;
  city: string;
  institutionType?: 'Public' | 'Private';
  overviewSummary?: string;
  programs: string[]; // CS & related undergraduate programs
  programTracks?: UniversityProgramTrack[];
  degreeStructure?: string;
  teachingLanguage?: 'English' | 'German' | 'Chinese' | 'French' | 'Italian' | 'Bilingual';
  teachingLanguageDetails?: string;
  undergraduateStudy?: boolean;
  internationalEligible?: boolean;
  internationalEligibilityNote?: string;
  websiteUrl?: string;
  internationalRoutes: string;
  firstYearRoute: string;
  transferRoute: string;
  transferAvailable?: boolean;
  curriculumRequirements?: string;
  courseRigorExpectation: string;
  gradeTrendNotes: string;
  essayRequirements: string;
  recommendationRequirements: string;
  extracurricularExpectations: string;
  leadershipExpectations: string;
  testingPolicy: string;
  testingCategory?: 'SAT/ACT Required' | 'Test-Optional / Flexible' | 'Entrance Exam / National Credential';
  languageRequirements: string;
  minimumGpaNote: string;
  satExpectedRangeNote: string;
  actExpectedNote?: string;
  ieltsMinScore?: number;
  toeflMinScore?: number;
  detMinScore?: number;
  hskRequiredLevel?: string;
  germanRequiredLevel?: string;
  entranceExamName?: string;
  requiredEssaysCount: number;
  requiredRecommendationsCount: number;
  deadlines: VerifiedFact[];
  deadlineWindow?: 'Early (Oct–Nov)' | 'Winter (Dec–Feb)' | 'Spring–Summer (Mar–Jul)' | 'Rolling / Multiple';
  intakePeriods?: string;
  supportingDocuments: string[];
  applicationFeeNote?: string;
  tuitionAnnualNote?: string;
  livingCostAnnualNote?: string;
  tuitionTier?: 'No / Low (<$5k/yr)' | 'Moderate ($5k–$25k/yr)' | 'High ($25k+/yr)' | 'Needs verification';
  costVerificationStatus?: VerificationStatus;
  financialAidPolicy: string;
  aidTier?:
    | 'Need-Blind / Full Need'
    | 'Full-Ride Merit / Gov Scholarships'
    | 'Partial Merit / Tuition Waivers'
    | 'Limited International Aid';
  scholarships: UniversityScholarship[];
  cdsC7?: CdsSectionC7;
  nonUsAdmissionsCriteria?: NonUsPriorityItem[];
  nonUsCdsExplanation?: string;
  independentAnalysisNote?: string;
  officialAdmissionsUrl: string;
  applicationPortalName?: string;
  applicationPortalUrl?: string;
  prepCheatSheets?: UniversityPrepCheatSheetKey[];
  applicationCycle?: string;
  lastVerifiedDate?: string;
  facts: VerifiedFact[];
  /** Original row number/index preserved from imported datasets (e.g., USA list). */
  sourceNumber?: number | string;
  /** Published acceptance rate text or explicit missing-data note (never treat missing as 0). */
  acceptanceRateNote?: string;
  /** Published student population text or explicit missing-data note. */
  studentPopulationNote?: string;
  /** Explicit status of undergraduate Computer Science program availability. */
  csProgramStatus?: 'Verified Offered' | 'Needs verification' | 'Not Offered';
  /** Institutional network/classification (e.g., TU9, German U15, Double First-Class, U15, Polytechnics Canada). */
  networkLabel?: string;
  /** Overall record verification/completeness classification. */
  recordCompleteness?: 'Verified' | 'Estimate' | 'Needs verification' | 'Incomplete';
  /** Explicit integrity flags surfaced honestly to students (never silently hidden). */
  dataIntegrityFlags?: string[];
  isReferenceCatalog: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UniversityResearchNote {
  id: string;
  universityId: string;
  universityName: string;
  title: string;
  category:
    | 'Admissions Priorities'
    | 'Program & Curriculum'
    | 'Essays & Recommendations'
    | 'Financial Aid & Scholarships'
    | 'Deadlines & Documents'
    | 'Independent Advice / Student Perspective';
  content: string;
  sourceName: string;
  sourceUrl?: string;
  sourceType: SourceAttributionType;
  verifiedDate: string;
  linkedActivityId?: string;
  createdAt: string;
  updatedAt: string;
  history: ChangeHistoryEntry[];
}

/* ============================================================================
 * EXTRACURRICULAR, PROJECTS & OPPORTUNITY RADAR
 * ========================================================================== */

export type ScheduleDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type ScheduleSlot = 'Early Morning' | 'Morning' | 'Afternoon' | 'Evening' | 'Late Evening';

export interface ProjectMilestone {
  id: string;
  title: string;
  date: string;
  status: EvidenceStatus;
  evidenceNote?: string;
  linkedActivityId?: string;
}

export interface ExtracurricularRecord {
  id: string;
  title: string;
  organization: string;
  role: string;
  category: 'Leadership' | 'Research' | 'Engineering / CS Project' | 'Community Service' | 'Competition' | 'Entrepreneurship' | 'Arts / Athletics' | 'Other';
  startDate: string;
  endDate?: string;
  isOngoing: boolean;
  weeklyHours: number;
  weeksPerYear: number;
  scheduleDays: ScheduleDay[];
  scheduleSlot: ScheduleSlot;
  leadershipDescription: string;
  initiativeDescription: string;
  responsibilities: string;
  problemAddressed: string;
  actionsTaken: string;
  measurableImpact: string;
  /** How this commitment connects to specific target universities, CS/STEM tracks, or admissions priorities */
  universityRelevance?: string;
  evidence: EvidenceItem[];
  milestones: ProjectMilestone[];
  status: EvidenceStatus;
  createdAt: string;
  updatedAt: string;
  history: ChangeHistoryEntry[];
}

export type OpportunityType =
  | 'scholarship'
  | 'competition'
  | 'internship'
  | 'research'
  | 'free_course'
  | 'certificate'
  | 'summer_program';

export type QualificationStatus =
  | 'not_checked'
  | 'likely_eligible_unverified'
  | 'verified_eligible'
  | 'ineligible';

export type OpportunityApplicationStatus =
  | 'discovered'
  | 'researching'
  | 'planned'
  | 'in_progress'
  | 'submitted'
  | 'outcome_recorded';

export type ScholarshipCountryKey = 'Canada' | 'Germany' | 'China' | 'USA' | 'Global';

export interface OpportunityRecord {
  id: string;
  title: string;
  provider: string;
  type: OpportunityType;
  country?: ScholarshipCountryKey;
  universityName?: string;
  catalogScholarshipId?: string;
  applicantType?: string;
  entryRoute?: 'First-Year Only' | 'Transfer Eligible' | 'First-Year & Transfer' | 'Post-Enrollment Only' | 'Check Official Rules';
  academicRequirements?: string;
  languageRequirements?: string;
  officialUrl: string;
  deadline: string;
  scholarshipDeadline?: string;
  eligibilityCriteria: string;
  nationalityRestrictions: string;
  fundingInfo: string;
  fundingExclusions?: string;
  requiredDocuments?: string;
  renewalConditions?: string;
  nominationRequired?: boolean;
  postEnrollmentOnly?: boolean;
  cautionFlags?: string[];
  verificationDate: string;
  sourceType: SourceAttributionType;
  /** Finding an opportunity NEVER automatically qualifies the user */
  qualificationStatus: QualificationStatus;
  applicationStatus: OpportunityApplicationStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
  history: ChangeHistoryEntry[];
}

/* ============================================================================
 * STUDENT PROFILE, SETTINGS & BACKUP SNAPSHOT
 * ========================================================================== */

export type ScholarAvatarId =
  | 'astronomer'
  | 'botanist'
  | 'architect'
  | 'navigator'
  | 'alchemist'
  | 'scribe';

export type AcademicEvidenceType =
  | 'self_entered'
  | 'practice_assessment'
  | 'uploaded_unverified'
  | 'officially_verified';

export type GpaScaleSystemId =
  | 'ethiopian_university_4'
  | 'ethiopian_secondary_100'
  | 'us_4_unweighted'
  | 'us_5_weighted'
  | 'percentage_100'
  | 'german_1_to_5'
  | 'ib_7_point'
  | 'uk_a_level';

export type AcademicCourseLevel =
  | 'Regular / Standard'
  | 'Honors'
  | 'AP'
  | 'IB SL'
  | 'IB HL'
  | 'A-Level'
  | 'University / Undergraduate'
  | 'National Exam Track';

export type CurrentAcademicStatus =
  | 'High School / Secondary'
  | 'Graduated Secondary'
  | 'Gap Year / Pre-University'
  | 'Current University Undergraduate'
  | 'Transfer Applicant'
  | 'Other';

export interface AcademicCourseRecord {
  id: string;
  term: string; // e.g., "2025 Fall", "Year 1 Sem 1", "Grade 12"
  recordedDate: string; // YYYY-MM-DD for chronological graphing
  subjectArea: string; // e.g., "Mathematics", "Computer Science", "Physics", "English"
  courseName: string;
  academicLevel: AcademicCourseLevel;
  gradingSystem: GpaScaleSystemId;
  gradeInput: string; // Raw grade entered in native system (e.g. "A", "A-", "92", "1.3", "7")
  credits: number;
  evidenceType: AcademicEvidenceType;
  documentRef?: string;
  notes?: string;
  updatedAt: string;
}

export interface GpaHistorySnapshot {
  id: string;
  recordedAt: string; // ISO timestamp
  termLabel: string; // e.g., "Year 1 Semester 1", "Cumulative through Fall 2025"
  gradingSystem: GpaScaleSystemId;
  nativeScaleLabel: string;
  unweightedGpa: number;
  weightedGpa?: number | null;
  totalCredits: number;
  courseCount: number;
  methodSummary: string;
  evidenceType: AcademicEvidenceType;
  note?: string;
}

export interface AcademicAwardRecord {
  id: string;
  title: string;
  issuer: string;
  level: 'School' | 'Regional' | 'National' | 'International';
  year: string;
  subjectArea?: string;
  description?: string;
  evidenceType: AcademicEvidenceType;
  documentRef?: string;
  createdAt: string;
}

export interface AcademicDocumentRecord {
  id: string;
  title: string;
  category:
    | 'Official Transcript'
    | 'Secondary Certificate / National Exam'
    | 'Test Score Report'
    | 'Award Certificate'
    | 'University Enrollment Letter'
    | 'Practice Score Sheet'
    | 'Other';
  fileName: string;
  fileSizeBytes?: number;
  uploadedAt: string;
  evidenceType: 'uploaded_unverified' | 'officially_verified' | 'practice_assessment';
  issuerOrSource?: string;
  notes?: string;
}

export interface StandardizedTestEntry {
  id: string;
  testType: 'SAT' | 'ACT' | 'IELTS' | 'TOEFL' | 'DET' | 'German' | 'HSK' | 'ESSLCE' | 'Other';
  scoreDisplay: string;
  numericScore?: number | null;
  subscores?: string; // e.g. "Math 780 / RW 710" or "L 8.0, R 8.0, W 7.0, S 7.5"
  testDate?: string; // YYYY-MM-DD
  evidenceType: AcademicEvidenceType;
  documentRef?: string;
  notes?: string;
}

export interface StudentAcademicProfile {
  id: 'primary';
  displayName: string;
  avatarId?: ScholarAvatarId;
  scholarTitle?: string;
  bio?: string;
  nationality: string;
  countryOfStudy?: string;
  educationalSystem?: string;
  currentAcademicStatus?: CurrentAcademicStatus;
  currentInstitution?: string;
  currentProgramOrTrack?: string;
  currentAcademicYear?: string;
  secondarySchoolName?: string;
  secondarySchoolLocation?: string;
  secondaryGraduationYear?: string;
  secondaryQualification?: string;
  secondaryExamScore?: string;
  secondaryEvidenceType?: AcademicEvidenceType;
  secondaryDocumentRef?: string;
  intendedMajor: string;
  targetEntryYear: string;
  curriculumType: string; // e.g., IB, A-Levels, AP, Ethiopian National Curriculum
  reportedGpa: string; // Stored explicitly as user-entered string until verified
  gpaScale: string;
  gpaScaleSystem?: GpaScaleSystemId;
  gpaEvidenceType?: AcademicEvidenceType;
  gpaVerified: boolean;
  transcriptFileRef?: string;
  satScore: number | null;
  satVerified: boolean;
  satEvidenceType?: AcademicEvidenceType;
  satSubscores?: string;
  satDate?: string;
  actScore?: number | null;
  actVerified?: boolean;
  actEvidenceType?: AcademicEvidenceType;
  actDate?: string;
  ieltsScore: number | null;
  ieltsVerified: boolean;
  ieltsEvidenceType?: AcademicEvidenceType;
  ieltsSubscores?: string;
  ieltsDate?: string;
  toeflScore?: number | null;
  toeflVerified?: boolean;
  toeflEvidenceType?: AcademicEvidenceType;
  toeflSubscores?: string;
  toeflDate?: string;
  detScore: number | null;
  detVerified: boolean;
  detEvidenceType?: AcademicEvidenceType;
  detDate?: string;
  hskLevel?: string;
  hskVerified?: boolean;
  hskEvidenceType?: AcademicEvidenceType;
  germanLevel?: string;
  germanVerified?: boolean;
  germanEvidenceType?: AcademicEvidenceType;
  courses?: AcademicCourseRecord[];
  gpaHistory?: GpaHistorySnapshot[];
  academicAwards?: AcademicAwardRecord[];
  academicDocuments?: AcademicDocumentRecord[];
  testHistory?: StandardizedTestEntry[];
  recommendersIdentified: number;
  financialAidNeeded: boolean;
  updatedAt: string;
}

export interface PersonalThemeColors {
  canvas: string;
  surface: string;
  accentPrimary: string;
  accentSecondary: string;
  supportSage: string;
  supportBlue: string;
  supportEarth: string;
  textPrimary: string;
}

export interface PersonalThemeConfig {
  presetId: string;
  mode: 'light' | 'dark';
  colors: PersonalThemeColors;
}

export type UniversityApplicationStatus =
  | 'researching'
  | 'shortlisted'
  | 'applying'
  | 'applied'
  | 'decision_received'
  | 'not_applying';

export interface SavedUniversityEntry {
  universityId: string;
  applicationStatus: UniversityApplicationStatus;
  targetIntake?: string;
  personalNote?: string;
  savedAt: string;
  updatedAt: string;
}

export type ApplicationRouteType =
  | 'first_year_international'
  | 'transfer_international'
  | 'first_year_domestic'
  | 'transfer_domestic';

export type ReadinessReportType = 'concise' | 'full_detailed';

export type ChanceMeSectionStatus =
  | 'Satisfied'
  | 'Partially satisfied'
  | 'Missing'
  | 'Unverified'
  | 'Not applicable'
  | 'Not published by the university';

export type ChanceMeSectionKey =
  | 'academic_preparation'
  | 'gpa_course_rigor'
  | 'standardized_testing'
  | 'english_language'
  | 'extracurricular_leadership'
  | 'awards_projects_research'
  | 'essays_statements'
  | 'recommendations_documents'
  | 'financial_aid_scholarships'
  | 'missing_actions';

export interface ChanceMeActionTarget {
  label: string;
  targetSection:
    | 'learning_intelligence'
    | 'essay_studio'
    | 'extracurricular_radar'
    | 'profile'
    | 'university_explorer'
    | 'focus_matrix'
    | 'journals_library';
  domain?: AssessmentDomain;
  groupKey?: string;
  cheatSheetKey?: UniversityPrepCheatSheetKey;
  radarTab?: 'extracurriculars' | 'radar';
  level2Section?: string;
}

export interface ChanceMeReportSection {
  key: ChanceMeSectionKey;
  index: number;
  title: string;
  status: ChanceMeSectionStatus;
  publishedRequirement: string;
  actualEvidenceSummary: string;
  gapOrNextStep: string;
  evidenceDetails: string[];
  verifiedBacked: boolean;
  actionTarget?: ChanceMeActionTarget;
}

export interface ChanceMeRadarPoint {
  key: string;
  label: string;
  verifiedPct: number; // 0..100 based strictly on actual evidence
  recordedPct: number; // 0..100 including unverified/partial real records
  hasActualData: boolean;
  explanation: string;
}

export interface SavedUniversityReadinessReport {
  id: string;
  universityId: string;
  universityName: string;
  universityCountry: string;
  route: ApplicationRouteType;
  reportType: ReadinessReportType;
  generatedAt: string;
  updatedAt: string;
  eligibilityHeadline: string;
  eligibilityDetail: string;
  readinessHeadline: string;
  readinessVerifiedCount: number;
  readinessApplicableCount: number;
  readinessVerifiedPct: number;
  competitivenessContext: string;
  uncertaintyLimits: string[];
  statusCounts: Record<ChanceMeSectionStatus, number>;
  evidenceCounts: Record<AcademicEvidenceType, number>;
  sections: ChanceMeReportSection[];
  radarPoints: ChanceMeRadarPoint[];
  radarDataCategoryCount: number;
  strengths: { label: string; detail: string; evidenceType: AcademicEvidenceType }[];
  weaknesses: { label: string; detail: string; evidenceType: AcademicEvidenceType }[];
  improvementAreas: { sectionTitle: string; status: ChanceMeSectionStatus; reason: string; actionTarget?: ChanceMeActionTarget }[];
  profileSnapshotSummary: {
    gpa: string;
    gpaVerified: boolean;
    coursesCount: number;
    satScore: number | null;
    actScore: number | null;
    ieltsScore: number | null;
    toeflScore: number | null;
    detScore: number | null;
    extracurricularsCount: number;
    awardsCount: number;
    completedEssaysCount: number;
    recommendersCount: number;
  };
}

export type StudentStage = 'beginner' | 'building' | 'application_ready';

export type ChecklistPriority = 'urgent' | 'high' | 'medium' | 'low';

export type PlanningHorizon = 'daily' | 'weekly' | 'long_term';

export type ChecklistStatus =
  | 'planned'
  | 'attempted'
  | 'in_progress'
  | 'completed_with_evidence'
  | 'verified'
  | 'overdue'
  | 'not_assessed';

export type ChecklistBucket = 'do_first' | 'underway' | 'incomplete' | 'next_up' | 'done';

export type ChecklistCategoryId =
  | 'university_applications'
  | 'university_scholarship_research'
  | 'sat_math'
  | 'sat_reading_writing'
  | 'ielts_english'
  | 'chinese_japanese'
  | 'computer_science'
  | 'math_science_research'
  | 'essays_personal_statements'
  | 'extracurriculars'
  | 'business_entrepreneurship'
  | 'competitions_summer_programs'
  | 'certifications_projects';

export interface ChecklistTaskOverride {
  taskId: string;
  scheduledDate?: string; // YYYY-MM-DD
  priorityOverride?: ChecklistPriority;
  planningHorizon?: PlanningHorizon;
  customNote?: string;
  pinned?: boolean;
  updatedAt: string;
}

export interface AstraChecklistTask {
  id: string;
  title: string;
  horizon: 'daily' | 'weekly';
  completed: boolean;
  completedAt?: string;
  source: 'custom' | 'auto_suggested';
  linkedAutoId?: string;
  categoryLabel?: string;
  targetSection?: string;
  targetIntent?: Record<string, unknown>;
  note?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type AstraAvatarSize = 'small' | 'medium' | 'normal';

export interface PlatformSettings {
  id: 'primary';
  theme: 'dark' | 'light';
  personalTheme?: PersonalThemeConfig;
  matrixCategories: MatrixCategoryItem[];
  customCollections: string[];
  savedUniversities?: SavedUniversityEntry[];
  savedReadinessReports?: SavedUniversityReadinessReport[];
  checklistTaskOverrides?: Record<string, ChecklistTaskOverride>;
  astraChecklistTasks?: AstraChecklistTask[];
  astraChecklistDismissedAutoIds?: string[];
  astraAvatarSize?: AstraAvatarSize;
  dailyStudyTargetMinutes: number;
  updatedAt: string;
}

export interface FoundationBackupSnapshot {
  schemaVersion: number;
  exportedAt: string;
  platformIdentity: 'Cosmos Legacy / UNIVERSE — My Global Scholar Journey';
  storageNote: string;
  data: {
    activities: ActivityRecord[];
    essays: EssayEntry[];
    journals: JournalEntry[];
    universities: UniversityProfile[];
    universityNotes: UniversityResearchNote[];
    extracurriculars: ExtracurricularRecord[];
    opportunities: OpportunityRecord[];
    studentProfile: StudentAcademicProfile | null;
    settings: PlatformSettings | null;
  };
}

/* ============================================================================
 * EVIDENCE-FIRST COMPUTED INTELLIGENCE OUTPUTS
 * ========================================================================== */

export interface ComputedMetric {
  key: string;
  label: string;
  value: number | null;
  unit?: string;
  displayValue: string;
  status: 'sufficient' | 'insufficient' | 'not_assessed';
  formula: string;
  explanation: string;
  dateRange: string | null;
  recordCount: number;
  evidenceIds: string[];
}

export interface HistoricalComparisonResult {
  comparableGroupKey: string;
  domain: AssessmentDomain;
  attemptCount: number;
  firstDate: string;
  latestDate: string;
  firstAccuracyPct: number;
  latestAccuracyPct: number;
  deltaPct: number;
  trend: 'improved' | 'declined' | 'unchanged' | 'insufficient';
  evidenceIds: string[];
}

export interface ExtracurricularIntegrityWarning {
  severity: 'warning' | 'error';
  code: 'SCHEDULE_OVERLAP' | 'HIGH_WEEKLY_HOURS' | 'IMPLAUSIBLE_HOURS' | 'UNVERIFIED_IMPACT';
  message: string;
  affectedIds: string[];
}

export type ResearchFitTier = 'stronger_fit' | 'possible_conditional' | 'major_gaps';

export interface UniversityResearchFitResult {
  universityId: string;
  tier: ResearchFitTier;
  tierLabel: string;
  shortLabel: string;
  reasons: string[];
  missingDataFlags: string[];
  cautionNotice: string;
}

export type RequirementEvaluationStatus =
  | 'Satisfied with verified evidence'
  | 'Recorded but not verified'
  | 'In progress'
  | 'Missing'
  | 'Not required'
  | 'Needs further review';

export interface UniversityRequirementCheckItem {
  key: string;
  label: string;
  status: RequirementEvaluationStatus;
  detail: string;
  evidenceNote?: string;
  actionLabel?: string;
  actionCheatSheetKey?: UniversityPrepCheatSheetKey;
  actionSection?:
    | 'learning_intelligence'
    | 'essay_studio'
    | 'extracurricular_radar'
    | 'profile'
    | 'journals_library'
    | 'focus_matrix'
    | 'university_explorer';
  actionDomain?: AssessmentDomain;
  actionGroupKey?: string;
  actionRadarTab?: 'extracurriculars' | 'radar';
}

export interface UniversityPersonalAssessment {
  universityId: string;
  universityName: string;
  eligibilityStatus: 'Insufficient Data to Verify' | 'Core Criteria Met (Unverified)' | 'Missing Required Criteria';
  readinessSummary: string;
  readinessCompletedCount: number;
  readinessApplicableCount: number;
  readinessUnknownCount: number;
  readinessFormulaNote: string;
  evidenceStrengthLabel: 'No Evidence Recorded' | 'Early Evidence' | 'Developing Evidence' | 'Substantiated Evidence';
  academicPerformanceSummary: string;
  scholarshipEligibilitySummary: string;
  admissionUncertaintyNotice: string;
  requirementItems: UniversityRequirementCheckItem[];
  requirementsSatisfied: { label: string; evidence: string }[];
  requirementsMissing: { label: string; detail: string }[];
  areasNeedingImprovement: string[];
  evidenceAvailable: string[];
  evidenceStillNeeded: string[];
  recommendedNextActions: string[];
  deadlineWarnings: string[];
  potentiallyEligibleScholarships: UniversityScholarship[];
  savedOpportunitiesCount: number;
  practiceAssessmentsCount: number;
}
