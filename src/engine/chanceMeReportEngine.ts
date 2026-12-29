import {
  AcademicEvidenceType,
  ActivityRecord,
  ApplicationRouteType,
  AssessmentDomain,
  ChanceMeActionTarget,
  ChanceMeRadarPoint,
  ChanceMeReportSection,
  ChanceMeSectionStatus,
  EssayEntry,
  ExtracurricularRecord,
  OpportunityRecord,
  ReadinessReportType,
  SavedUniversityReadinessReport,
  StudentAcademicProfile,
  UniversityProfile,
  UniversityResearchNote,
} from '../types/foundation';
import { createId } from '../db/indexedDb';
import { buildPersonalAcademicAssessment } from './gpaEngine';
import { isSubstantiatedCompletion } from './evidenceEngine';

export const APPLICATION_ROUTE_META: Record<
  ApplicationRouteType,
  {
    label: string;
    shortLabel: string;
    description: string;
    isTransfer: boolean;
    isInternational: boolean;
  }
> = {
  first_year_international: {
    label: 'First-Year International Applicant',
    shortLabel: 'First-Year Intl',
    description:
      'Entering undergraduate study from secondary school or gap year as an international citizen.',
    isTransfer: false,
    isInternational: true,
  },
  transfer_international: {
    label: 'Transfer International Applicant',
    shortLabel: 'Transfer Intl',
    description:
      'Transferring from a current university (e.g., after Year 1 or Year 2) as an international applicant.',
    isTransfer: true,
    isInternational: true,
  },
  first_year_domestic: {
    label: 'First-Year Domestic / National Applicant',
    shortLabel: 'First-Year Domestic',
    description:
      'Applying as a citizen or national exam entrant inside the university’s home country.',
    isTransfer: false,
    isInternational: false,
  },
  transfer_domestic: {
    label: 'Transfer Domestic Applicant',
    shortLabel: 'Transfer Domestic',
    description:
      'Transferring between institutions within the university’s home country.',
    isTransfer: true,
    isInternational: false,
  },
};

export const CHANCE_ME_STATUS_META: Record<
  ChanceMeSectionStatus,
  {
    label: ChanceMeSectionStatus;
    toneClass: string;
    barColor: string;
    description: string;
  }
> = {
  Satisfied: {
    label: 'Satisfied',
    toneClass: 'text-[var(--accent-sage)]',
    barColor: 'var(--accent-sage)',
    description: 'Backed by officially verified evidence that meets the published requirement.',
  },
  Unverified: {
    label: 'Unverified',
    toneClass: 'text-[var(--accent-sky)]',
    barColor: 'var(--accent-sky)',
    description:
      'Self-entered record or locally uploaded file meets the guideline, but official institutional or exam-board verification is not confirmed yet.',
  },
  'Partially satisfied': {
    label: 'Partially satisfied',
    toneClass: 'text-[var(--accent-earth)]',
    barColor: 'var(--accent-earth)',
    description:
      'Meaningful preparation, drafts, or practice results exist, or only part of the published requirement is currently covered.',
  },
  Missing: {
    label: 'Missing',
    toneClass: 'text-[var(--accent-primary)]',
    barColor: 'var(--accent-primary)',
    description: 'Published requirement has no recorded evidence yet.',
  },
  'Not applicable': {
    label: 'Not applicable',
    toneClass: 'world-text-soft',
    barColor: 'var(--world-border-strong)',
    description: 'Does not apply to this university or your selected application route.',
  },
  'Not published by the university': {
    label: 'Not published by the university',
    toneClass: 'text-[var(--accent-secondary)]',
    barColor: 'var(--accent-secondary)',
    description:
      'The university does not publish a fixed threshold or formal policy for this dimension; confirm directly on the official portal.',
  },
};

function isUnpublishedText(text?: string): boolean {
  if (!text) return true;
  return /unknown|not published|verify on official|varies by|no fixed minimum|no published/i.test(
    text
  );
}

export function buildUniversityReadinessReport(params: {
  university: UniversityProfile;
  route: ApplicationRouteType;
  reportType: ReadinessReportType;
  profile: StudentAcademicProfile;
  activities: ActivityRecord[];
  essays: EssayEntry[];
  extracurriculars: ExtracurricularRecord[];
  notes: UniversityResearchNote[];
  opportunities: OpportunityRecord[];
  existingReportId?: string;
  existingGeneratedAt?: string;
}): SavedUniversityReadinessReport {
  const {
    university,
    route,
    reportType,
    profile,
    activities,
    essays,
    extracurriculars,
    notes,
    opportunities,
    existingReportId,
    existingGeneratedAt,
  } = params;

  const routeMeta = APPLICATION_ROUTE_META[route];
  const now = new Date().toISOString();
  const academicEval = buildPersonalAcademicAssessment(profile, activities);

  const nonPracticeCourses = (profile.courses ?? []).filter(
    (c) => c.evidenceType !== 'practice_assessment'
  );
  const verifiedCourses = nonPracticeCourses.filter(
    (c) => c.evidenceType === 'officially_verified'
  );
  const mathCourses = nonPracticeCourses.filter((c) =>
    /math|calc|algebra|discrete|geometry|trigonometry|statistics|analysis|computer science/i.test(
      `${c.subjectArea} ${c.courseName}`
    )
  );
  const verifiedMathCourses = mathCourses.filter(
    (c) => c.evidenceType === 'officially_verified'
  );
  const assessedActivities = activities.filter(
    (a) => a.assessment && isSubstantiatedCompletion(a.status)
  );
  const countPractice = (domains: AssessmentDomain[]) =>
    assessedActivities.filter((a) => domains.includes(a.assessment!.domain)).length;

  const mathPracticeCount = countPractice(['Mathematics']);
  const satPracticeCount = countPractice(['SAT', 'ACT']);
  const entrancePracticeCount = countPractice(['Entrance Exam', 'Mathematics']);
  const englishPracticeCount = countPractice(['IELTS', 'TOEFL', 'DET', 'English']);
  const germanPracticeCount = countPractice(['German']);
  const hskPracticeCount = countPractice(['HSK']);

  const awards = profile.academicAwards ?? [];
  const verifiedAwards = awards.filter((a) => a.evidenceType === 'officially_verified');
  const uploadedDocuments = profile.academicDocuments ?? [];
  const verifiedDocuments = uploadedDocuments.filter(
    (d) => d.evidenceType === 'officially_verified'
  );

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

  const substantiatedEcs = extracurriculars.filter((ec) =>
    isSubstantiatedCompletion(ec.status)
  );
  const leadershipEcs = extracurriculars.filter(
    (ec) =>
      ec.category === 'Leadership' ||
      ec.leadershipDescription.trim().length >= 20 ||
      /founder|president|lead|captain|chair|director|coordinator/i.test(ec.role)
  );
  const researchProjectEcs = extracurriculars.filter(
    (ec) =>
      ec.category === 'Research' ||
      ec.category === 'Engineering / CS Project' ||
      ec.category === 'Competition'
  );
  const completedProjectActivities = activities.filter(
    (a) =>
      isSubstantiatedCompletion(a.status) &&
      (a.module === 'exploration' ||
        a.categoryId === 'm15' ||
        a.categoryId === 'm16' ||
        a.categoryId === 'm17')
  );

  const sections: ChanceMeReportSection[] = [];

  /* ------------------------------------------------------------------------
   * SECTION 1: ACADEMIC PREPARATION
   * ---------------------------------------------------------------------- */
  const routePolicyText = routeMeta.isTransfer
    ? university.transferRoute || 'Transfer pathway details not published — verify on official portal.'
    : routeMeta.isInternational
    ? `${university.firstYearRoute} ${university.internationalRoutes}`.trim()
    : university.firstYearRoute;

  const transferUnavailable =
    routeMeta.isTransfer &&
    (university.transferAvailable === false ||
      /not accepted|not available|no transfer/i.test(university.transferRoute));
  const transferUnpublished =
    routeMeta.isTransfer && !transferUnavailable && isUnpublishedText(university.transferRoute);

  const hasSecondaryQual = Boolean(
    profile.secondaryQualification?.trim() || profile.curriculumType.trim()
  );
  const secondaryVerified = profile.secondaryEvidenceType === 'officially_verified';
  const hasCurrentUniversityRecord = Boolean(
    profile.currentAcademicStatus === 'Current University Undergraduate' ||
      profile.currentAcademicStatus === 'Transfer Applicant' ||
      profile.currentInstitution?.trim()
  );
  const hasMathFoundation = mathCourses.length > 0 || mathPracticeCount > 0;
  const hasVerifiedMathFoundation =
    verifiedMathCourses.length >= 2 || (profile.gpaVerified && mathCourses.length > 0);

  let sec1Status: ChanceMeSectionStatus;
  let sec1Gap: string;
  let sec1Action: ChanceMeActionTarget | undefined;

  if (transferUnavailable) {
    sec1Status = 'Not applicable';
    sec1Gap = `${university.name} indicates that standard transfer admission is unavailable or heavily restricted. Verify official rules or switch to First-Year route.`;
    sec1Action = {
      label: 'Review Official Route Policy',
      targetSection: 'university_explorer',
    };
  } else if (transferUnpublished) {
    sec1Status = 'Not published by the university';
    sec1Gap =
      'Transfer entry prerequisites are not fully published in this directory; verify credit-transfer rules directly on the university admissions site.';
    sec1Action = {
      label: 'Inspect University Profile',
      targetSection: 'university_explorer',
    };
  } else if (
    hasSecondaryQual &&
    secondaryVerified &&
    hasVerifiedMathFoundation &&
    (!routeMeta.isTransfer || hasCurrentUniversityRecord)
  ) {
    sec1Status = 'Satisfied';
    sec1Gap =
      'Secondary qualification and foundational math preparation are backed by verified profile records.';
  } else if (
    hasSecondaryQual &&
    hasMathFoundation &&
    (!routeMeta.isTransfer || hasCurrentUniversityRecord)
  ) {
    sec1Status = 'Unverified';
    sec1Gap =
      'Secondary curriculum and math coursework are recorded, but official school qualification and transcript verification are still pending.';
    sec1Action = {
      label: 'Verify Academic Profile',
      targetSection: 'profile',
    };
  } else if (hasSecondaryQual || hasMathFoundation || hasCurrentUniversityRecord) {
    sec1Status = 'Partially satisfied';
    if (!hasMathFoundation) {
      sec1Gap =
        'Mathematics foundation evidence is currently weak or missing for CS/STEM admission. Strengthen prerequisites through your existing Mathematics Mastery pathway.';
      sec1Action = {
        label: 'Open Mathematics Mastery',
        targetSection: 'learning_intelligence',
        domain: 'Mathematics',
        groupKey: 'CS-Math-Prerequisites',
        cheatSheetKey: 'math_prereqs',
      };
    } else if (routeMeta.isTransfer && !hasCurrentUniversityRecord) {
      sec1Gap =
        'Transfer route selected, but your current university enrollment and undergraduate coursework are not yet recorded in your Student Profile.';
      sec1Action = {
        label: 'Update University Status in Profile',
        targetSection: 'profile',
      };
    } else {
      sec1Gap =
        'Record your secondary school leaving qualification (e.g., ESSLCE, IB, A-Levels) and verify math prerequisites.';
      sec1Action = {
        label: 'Complete Secondary History in Profile',
        targetSection: 'profile',
      };
    }
  } else {
    sec1Status = 'Missing';
    sec1Gap =
      'No secondary qualification, educational system, or Mathematics foundation record is entered yet. Start with your profile and Mathematics Mastery.';
    sec1Action = {
      label: 'Open Mathematics Mastery',
      targetSection: 'learning_intelligence',
      domain: 'Mathematics',
      groupKey: 'CS-Math-Prerequisites',
      cheatSheetKey: 'math_prereqs',
    };
  }

  sections.push({
    key: 'academic_preparation',
    index: 1,
    title: 'Academic preparation',
    status: sec1Status,
    publishedRequirement: `${routeMeta.label}: ${routePolicyText}`,
    actualEvidenceSummary: [
      profile.countryOfStudy?.trim() || profile.nationality
        ? `System: ${[
            profile.countryOfStudy?.trim() || profile.nationality,
            profile.educationalSystem?.trim() || profile.curriculumType.trim(),
          ]
            .filter(Boolean)
            .join(' · ')}`
        : 'Educational system not recorded',
      profile.secondaryQualification?.trim()
        ? `Secondary: ${profile.secondaryQualification}${
            profile.secondaryExamScore ? ` (${profile.secondaryExamScore})` : ''
          }`
        : 'Secondary qualification blank',
      mathCourses.length > 0
        ? `Math/CS courses: ${mathCourses.length} logged (${verifiedMathCourses.length} verified)`
        : mathPracticeCount > 0
        ? `Mathematics Mastery practice: ${mathPracticeCount} scored set(s) (non-official)`
        : 'No Math/CS courses or math practice logged',
    ].join(' | '),
    gapOrNextStep: sec1Gap,
    evidenceDetails: [
      ...(profile.currentInstitution?.trim()
        ? [`Current institution: ${profile.currentInstitution} (${profile.currentAcademicStatus ?? 'status unset'})`]
        : []),
      ...(mathCourses.slice(0, 4).map((c) => `${c.courseName}: ${c.gradeInput} (${c.evidenceType.replace('_', ' ')})`)),
    ],
    verifiedBacked: sec1Status === 'Satisfied',
    actionTarget: sec1Action,
  });

  /* ------------------------------------------------------------------------
   * SECTION 2: GPA AND COURSE RIGOR
   * ---------------------------------------------------------------------- */
  const hasRealGpa =
    Boolean(profile.reportedGpa.trim()) && profile.gpaEvidenceType !== 'practice_assessment';
  const gpaCutOffUnpublished = isUnpublishedText(university.minimumGpaNote);
  let sec2Status: ChanceMeSectionStatus;
  let sec2Gap: string;
  let sec2Action: ChanceMeActionTarget | undefined;

  if (hasRealGpa && profile.gpaVerified && nonPracticeCourses.length >= 3) {
    sec2Status = 'Satisfied';
    sec2Gap =
      'Officially verified GPA and multi-course rigor ledger are recorded. Confirm institutional grading scale recognition when submitting.';
  } else if (hasRealGpa && profile.gpaVerified) {
    sec2Status = 'Partially satisfied';
    sec2Gap =
      'Verified summary GPA is recorded, but adding individual courses in the GPA Calculator strengthens course-rigor evaluation.';
    sec2Action = { label: 'Add Courses in GPA Calculator', targetSection: 'profile' };
  } else if (hasRealGpa) {
    sec2Status = 'Unverified';
    sec2Gap = profile.transcriptFileRef?.trim()
      ? 'GPA and uploaded transcript file reference are present, but official school/registrar verification is still unconfirmed.'
      : 'GPA is self-entered without an officially verified transcript. Attach and verify your official transcript in Student Profile.';
    sec2Action = { label: 'Verify GPA & Transcript', targetSection: 'profile' };
  } else if (nonPracticeCourses.length > 0) {
    sec2Status = 'Partially satisfied';
    sec2Gap = `${nonPracticeCourses.length} course(s) are logged in your GPA ledger, but no cumulative GPA is synced to your profile yet.`;
    sec2Action = { label: 'Sync GPA in Calculator', targetSection: 'profile' };
  } else if (gpaCutOffUnpublished) {
    sec2Status = 'Missing';
    sec2Gap =
      'No GPA or coursework is recorded yet. Even where a university does not publish a fixed minimum GPA cut-off, official transcripts are required.';
    sec2Action = { label: 'Record GPA & Courses', targetSection: 'profile' };
  } else {
    sec2Status = 'Missing';
    sec2Gap =
      'No GPA or course rigor record entered yet. Enter your courses on your native grading scale (without distorted automatic conversions).';
    sec2Action = { label: 'Open GPA Calculator', targetSection: 'profile' };
  }

  sections.push({
    key: 'gpa_course_rigor',
    index: 2,
    title: 'GPA and course rigor',
    status: sec2Status,
    publishedRequirement: `GPA guideline: ${university.minimumGpaNote} | Course rigor: ${university.courseRigorExpectation}`,
    actualEvidenceSummary: hasRealGpa
      ? `GPA ${profile.reportedGpa}/${profile.gpaScale} (${
          profile.gpaVerified
            ? 'Officially verified'
            : profile.transcriptFileRef?.trim()
            ? 'Uploaded · unverified'
            : 'Self-entered'
        }) · ${nonPracticeCourses.length} course(s) logged (${verifiedCourses.length} verified)`
      : `No summary GPA synced · ${nonPracticeCourses.length} course(s) in ledger`,
    gapOrNextStep: sec2Gap,
    evidenceDetails: [
      ...(profile.transcriptFileRef?.trim()
        ? [`Transcript file ref: ${profile.transcriptFileRef}`]
        : []),
      ...(profile.gpaHistory && profile.gpaHistory.length > 0
        ? [`${profile.gpaHistory.length} historical GPA snapshot(s) preserved`]
        : []),
      ...(gpaCutOffUnpublished
        ? ['University note: No fixed minimum GPA cut-off is published — holistic rigor review applies.']
        : []),
    ],
    verifiedBacked: sec2Status === 'Satisfied',
    actionTarget: sec2Action,
  });

  /* ------------------------------------------------------------------------
   * SECTION 3: STANDARDIZED TESTING
   * ---------------------------------------------------------------------- */
  const requiresSatAct =
    university.testingCategory === 'SAT/ACT Required' ||
    /sat or act required|sat\/act required/i.test(university.testingPolicy);
  const hasEntranceExam = Boolean(university.entranceExamName);
  const testingUnpublished = isUnpublishedText(university.testingPolicy);
  const hasOfficialSatOrAct =
    profile.satScore !== null ||
    (profile.actScore !== undefined && profile.actScore !== null);
  const satOrActVerified =
    (profile.satScore !== null && profile.satVerified) ||
    (profile.actScore !== undefined && profile.actScore !== null && Boolean(profile.actVerified));

  let sec3Status: ChanceMeSectionStatus;
  let sec3Gap: string;
  let sec3Action: ChanceMeActionTarget | undefined;

  if (testingUnpublished && !requiresSatAct && !hasEntranceExam) {
    sec3Status = 'Not published by the university';
    sec3Gap =
      'Standardized testing rules for this route are not published in detail. Verify official test requirements on the university portal.';
    sec3Action = { label: 'Check Official Testing Policy', targetSection: 'university_explorer' };
  } else if (hasEntranceExam) {
    sec3Status = entrancePracticeCount > 0 ? 'Partially satisfied' : 'Missing';
    sec3Gap =
      entrancePracticeCount > 0
        ? `${entrancePracticeCount} math/entrance exam practice set(s) logged. Practice builds skill, but official registration and sitting for ${university.entranceExamName} are still required.`
        : `This university uses ${university.entranceExamName}. Begin timed prerequisite drills in Learning Academy and verify exam registration dates.`;
    sec3Action = {
      label: `Prep ${university.entranceExamName}`,
      targetSection: 'learning_intelligence',
      domain: 'Entrance Exam',
      groupKey: 'CS-Entrance-Exam',
      cheatSheetKey: 'entrance_exam',
    };
  } else if (!requiresSatAct) {
    if (hasOfficialSatOrAct && satOrActVerified) {
      sec3Status = 'Satisfied';
      sec3Gap = 'Verified SAT/ACT score recorded (optional under current published policy).';
    } else if (hasOfficialSatOrAct) {
      sec3Status = 'Unverified';
      sec3Gap =
        'Optional SAT/ACT score is self-entered. Confirm official score report only if you decide to submit scores.';
      sec3Action = { label: 'Review Test Evidence in Profile', targetSection: 'profile' };
    } else {
      sec3Status = 'Not applicable';
      sec3Gap =
        'SAT/ACT is test-optional or not required for this university. Focus instead on academic rigor and mandatory entrance requirements.';
    }
  } else {
    // SAT/ACT Required
    if (hasOfficialSatOrAct && satOrActVerified) {
      sec3Status = 'Satisfied';
      sec3Gap =
        'Officially verified SAT or ACT score report recorded. Confirm official agency score transmission before deadline.';
    } else if (hasOfficialSatOrAct) {
      sec3Status = 'Unverified';
      sec3Gap =
        'SAT/ACT score is self-entered without official report verification. Confirm official score delivery and upload score report reference.';
      sec3Action = { label: 'Verify Test Report in Profile', targetSection: 'profile' };
    } else if (satPracticeCount > 0) {
      sec3Status = 'Partially satisfied';
      sec3Gap = `${satPracticeCount} SAT/ACT practice assessment(s) logged. Practice results never substitute for an official test score — schedule an official sitting.`;
      sec3Action = {
        label: 'Continue SAT Practice',
        targetSection: 'learning_intelligence',
        domain: 'SAT',
        groupKey: 'SAT-Math-Full',
        cheatSheetKey: 'sat',
      };
    } else {
      sec3Status = 'Missing';
      sec3Gap = `${university.name} requires an official SAT or ACT score for this route, and none is recorded yet.`;
      sec3Action = {
        label: 'Open SAT Practice Pathway',
        targetSection: 'learning_intelligence',
        domain: 'SAT',
        groupKey: 'SAT-Math-Full',
        cheatSheetKey: 'sat',
      };
    }
  }

  sections.push({
    key: 'standardized_testing',
    index: 3,
    title: 'Standardized testing',
    status: sec3Status,
    publishedRequirement: `${university.testingPolicy}${
      university.satExpectedRangeNote ? ` | Reference range: ${university.satExpectedRangeNote}` : ''
    }`,
    actualEvidenceSummary: hasOfficialSatOrAct
      ? [
          profile.satScore !== null
            ? `SAT ${profile.satScore} (${profile.satVerified ? 'Officially verified' : 'Unverified'})`
            : null,
          profile.actScore !== undefined && profile.actScore !== null
            ? `ACT ${profile.actScore} (${profile.actVerified ? 'Officially verified' : 'Unverified'})`
            : null,
          satPracticeCount > 0 ? `${satPracticeCount} practice test(s) (non-official)` : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : satPracticeCount > 0
      ? `No official SAT/ACT score · ${satPracticeCount} practice set(s) logged (non-official)`
      : 'No official SAT/ACT score or practice tests recorded',
    gapOrNextStep: sec3Gap,
    evidenceDetails: [
      ...(profile.satSubscores ? [`SAT subscores: ${profile.satSubscores}`] : []),
      ...(university.entranceExamName ? [`Required exam: ${university.entranceExamName}`] : []),
    ],
    verifiedBacked: sec3Status === 'Satisfied',
    actionTarget: sec3Action,
  });

  /* ------------------------------------------------------------------------
   * SECTION 4: ENGLISH-LANGUAGE REQUIREMENTS (OR INSTRUCTION LANGUAGE)
   * ---------------------------------------------------------------------- */
  const teachingLang = university.teachingLanguage ?? 'English';
  const needsGerman = teachingLang === 'German';
  const needsChinese = teachingLang === 'Chinese';
  const needsOtherLang = teachingLang === 'French' || teachingLang === 'Italian';

  let sec4Status: ChanceMeSectionStatus;
  let sec4Evidence: string;
  let sec4Gap: string;
  let sec4Action: ChanceMeActionTarget | undefined;

  if (!routeMeta.isInternational && teachingLang === 'English') {
    sec4Status = 'Not applicable';
    sec4Evidence = 'Domestic applicant route selected — international English exam typically waived unless educated in a non-English system.';
    sec4Gap = 'Verify domestic language exemption rules on the official portal.';
  } else if (needsGerman) {
    const g = (profile.germanLevel ?? '').trim().toUpperCase();
    const qualifies =
      g.includes('C1') || g.includes('C2') || g.includes('TESTDAF') || g.includes('DSH');
    sec4Evidence = g
      ? `German: ${profile.germanLevel} (${profile.germanVerified ? 'Officially verified' : 'Unverified'})`
      : germanPracticeCount > 0
      ? `No certificate · ${germanPracticeCount} German practice set(s) logged`
      : 'No German proficiency certificate recorded';
    if (qualifies && profile.germanVerified) {
      sec4Status = 'Satisfied';
      sec4Gap = 'Officially verified German C1/TestDaF/DSH proficiency recorded.';
    } else if (qualifies) {
      sec4Status = 'Unverified';
      sec4Gap = 'German proficiency recorded, but official TestDaF/DSH/Goethe certificate verification is pending.';
      sec4Action = { label: 'Verify German Certificate in Profile', targetSection: 'profile' };
    } else if (g || germanPracticeCount > 0) {
      sec4Status = 'Partially satisfied';
      sec4Gap = 'Current German level is below published C1/TestDaF requirement or still in preparation.';
      sec4Action = {
        label: 'Continue German Prep',
        targetSection: 'learning_intelligence',
        domain: 'German',
        groupKey: 'German-TestDaF-C1',
        cheatSheetKey: 'german',
      };
    } else {
      sec4Status = 'Missing';
      sec4Gap = `German-taught program requires ${university.germanRequiredLevel ?? 'TestDaF 4x4 / DSH-2 / C1'}.`;
      sec4Action = {
        label: 'Open German Language Prep',
        targetSection: 'learning_intelligence',
        domain: 'German',
        groupKey: 'German-TestDaF-C1',
        cheatSheetKey: 'german',
      };
    }
  } else if (needsChinese) {
    const h = (profile.hskLevel ?? '').trim().toUpperCase();
    const qualifies =
      h.includes('HSK 5') || h.includes('HSK5') || h.includes('HSK 6') || h.includes('HSK6');
    sec4Evidence = h
      ? `Chinese: ${profile.hskLevel} (${profile.hskVerified ? 'Officially verified' : 'Unverified'})`
      : hskPracticeCount > 0
      ? `No HSK certificate · ${hskPracticeCount} HSK practice set(s)`
      : 'No HSK score recorded';
    if (qualifies && profile.hskVerified) {
      sec4Status = 'Satisfied';
      sec4Gap = 'Officially verified HSK proficiency meets the published threshold.';
    } else if (qualifies) {
      sec4Status = 'Unverified';
      sec4Gap = 'HSK level recorded without official certificate verification.';
      sec4Action = { label: 'Verify HSK Certificate in Profile', targetSection: 'profile' };
    } else if (h || hskPracticeCount > 0) {
      sec4Status = 'Partially satisfied';
      sec4Gap = 'HSK preparation in progress; official qualifying score still needed.';
      sec4Action = {
        label: 'Continue HSK Prep',
        targetSection: 'learning_intelligence',
        domain: 'HSK',
        groupKey: 'HSK-Level5-Mock',
        cheatSheetKey: 'hsk',
      };
    } else {
      sec4Status = 'Missing';
      sec4Gap = `Chinese-taught program requires ${university.hskRequiredLevel ?? 'HSK 4–5'}.`;
      sec4Action = {
        label: 'Open HSK Prep',
        targetSection: 'learning_intelligence',
        domain: 'HSK',
        groupKey: 'HSK-Level5-Mock',
        cheatSheetKey: 'hsk',
      };
    }
  } else if (needsOtherLang) {
    sec4Status = 'Not published by the university';
    sec4Evidence = `Instruction language is ${teachingLang}; no dedicated ${teachingLang} certificate field recorded.`;
    sec4Gap = `Verify exact ${teachingLang} proficiency exam rules (e.g., DELF/DALF or CELI/CILS) or English-taught track availability.`;
    sec4Action = { label: 'Verify Language Rules in Profile', targetSection: 'profile' };
  } else {
    // English-taught / Bilingual
    const hasIelts = profile.ieltsScore !== null;
    const hasToefl = profile.toeflScore !== undefined && profile.toeflScore !== null;
    const hasDet = profile.detScore !== null;
    const hasAnyEnglish = hasIelts || hasToefl || hasDet;
    const hasPublishedMin = Boolean(
      university.ieltsMinScore || university.toeflMinScore || university.detMinScore
    );

    const meetsIelts =
      hasIelts &&
      (university.ieltsMinScore === undefined || profile.ieltsScore! >= university.ieltsMinScore);
    const meetsToefl =
      hasToefl &&
      (university.toeflMinScore === undefined || profile.toeflScore! >= university.toeflMinScore);
    const meetsDet =
      hasDet &&
      university.detMinScore !== undefined &&
      profile.detScore! >= university.detMinScore;

    const verifiedQualifying =
      (meetsIelts && profile.ieltsVerified) ||
      (meetsToefl && Boolean(profile.toeflVerified)) ||
      (meetsDet && profile.detVerified);

    sec4Evidence = hasAnyEnglish
      ? [
          hasIelts ? `IELTS ${profile.ieltsScore} (${profile.ieltsVerified ? 'Verified' : 'Unverified'})` : null,
          hasToefl ? `TOEFL ${profile.toeflScore} (${profile.toeflVerified ? 'Verified' : 'Unverified'})` : null,
          hasDet ? `DET ${profile.detScore} (${profile.detVerified ? 'Verified' : 'Unverified'})` : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : englishPracticeCount > 0
      ? `No official English test score · ${englishPracticeCount} practice set(s) logged (non-official)`
      : 'No IELTS, TOEFL iBT, or Duolingo English Test score recorded';

    if (!hasPublishedMin && isUnpublishedText(university.languageRequirements)) {
      sec4Status = hasAnyEnglish
        ? verifiedQualifying
          ? 'Satisfied'
          : 'Unverified'
        : 'Not published by the university';
      sec4Gap =
        'Exact numeric English test cut-offs are not published in this record; verify accepted tests and minimum scores on the official admissions page.';
      sec4Action = {
        label: 'Open IELTS / DET Prep',
        targetSection: 'learning_intelligence',
        domain: 'IELTS',
        groupKey: 'IELTS-Academic-Full',
        cheatSheetKey: 'ielts',
      };
    } else if ((meetsIelts || meetsToefl || meetsDet) && verifiedQualifying) {
      sec4Status = 'Satisfied';
      sec4Gap = 'Officially verified English proficiency score meets the published minimum threshold.';
    } else if (meetsIelts || meetsToefl || meetsDet) {
      sec4Status = 'Unverified';
      sec4Gap =
        'Recorded English score meets the published threshold, but official TRF/ETS/DET certificate verification is not yet confirmed.';
      sec4Action = { label: 'Verify English Certificate in Profile', targetSection: 'profile' };
    } else if (hasAnyEnglish || englishPracticeCount > 0) {
      sec4Status = 'Partially satisfied';
      sec4Gap = hasAnyEnglish
        ? 'Recorded English score is currently below the published minimum or uses an exam not listed as accepted — verify policy and continue targeted prep.'
        : `${englishPracticeCount} English practice set(s) logged. Official IELTS, TOEFL, or DET score is still required.`;
      sec4Action = {
        label: 'Practice IELTS / TOEFL / DET',
        targetSection: 'learning_intelligence',
        domain: university.ieltsMinScore ? 'IELTS' : university.toeflMinScore ? 'TOEFL' : 'DET',
        groupKey: university.ieltsMinScore ? 'IELTS-Academic-Full' : 'TOEFL-iBT-Full',
        cheatSheetKey: university.ieltsMinScore ? 'ielts' : university.toeflMinScore ? 'toefl' : 'det',
      };
    } else {
      sec4Status = 'Missing';
      sec4Gap = 'No English-language proficiency exam score recorded yet.';
      sec4Action = {
        label: 'Start IELTS / DET Preparation',
        targetSection: 'learning_intelligence',
        domain: 'IELTS',
        groupKey: 'IELTS-Academic-Full',
        cheatSheetKey: 'ielts',
      };
    }
  }

  sections.push({
    key: 'english_language',
    index: 4,
    title: 'English-language requirements',
    status: sec4Status,
    publishedRequirement: `Instruction: ${teachingLang} | Policy: ${university.languageRequirements}`,
    actualEvidenceSummary: sec4Evidence,
    gapOrNextStep: sec4Gap,
    evidenceDetails: [
      ...(university.ieltsMinScore ? [`Published IELTS min: ${university.ieltsMinScore}`] : []),
      ...(university.toeflMinScore ? [`Published TOEFL iBT min: ${university.toeflMinScore}`] : []),
      ...(university.detMinScore ? [`Published DET min: ${university.detMinScore}`] : []),
    ],
    verifiedBacked: sec4Status === 'Satisfied',
    actionTarget: sec4Action,
  });

  /* ------------------------------------------------------------------------
   * SECTION 5: EXTRACURRICULAR ACTIVITIES AND LEADERSHIP
   * ---------------------------------------------------------------------- */
  const ecNotEvaluated =
    /not required|not considered|exam-based|grade-based only|national exam/i.test(
      `${university.extracurricularExpectations} ${university.leadershipExpectations}`
    ) && university.requiredEssaysCount === 0;
  const ecWithEvidence = substantiatedEcs.filter((ec) => ec.evidence.length > 0);

  let sec5Status: ChanceMeSectionStatus;
  let sec5Gap: string;
  let sec5Action: ChanceMeActionTarget | undefined;

  if (ecNotEvaluated) {
    sec5Status = 'Not applicable';
    sec5Gap =
      'Admission at this institution is primarily exam- or credential-based rather than holistic extracurricular review (activities may still help scholarship applications).';
  } else if (ecWithEvidence.length >= 2 && leadershipEcs.length >= 1) {
    sec5Status = 'Satisfied';
    sec5Gap = `${ecWithEvidence.length} substantiated extracurricular record(s) with supporting evidence and ${leadershipEcs.length} leadership role(s) logged.`;
  } else if (extracurriculars.length >= 2 && leadershipEcs.length >= 1) {
    sec5Status = 'Unverified';
    sec5Gap = `${extracurriculars.length} activities recorded, including leadership roles, but supporting links/certificates or verified evidence items are missing.`;
    sec5Action = {
      label: 'Attach Evidence in Extracurriculars',
      targetSection: 'extracurricular_radar',
      radarTab: 'extracurriculars',
    };
  } else if (extracurriculars.length > 0) {
    sec5Status = 'Partially satisfied';
    sec5Gap =
      'Some extracurricular activities are recorded, but leadership depth, measurable impact, and evidence artifacts need further documentation.';
    sec5Action = {
      label: 'Strengthen Extracurricular Portfolio',
      targetSection: 'extracurricular_radar',
      radarTab: 'extracurriculars',
    };
  } else {
    sec5Status = 'Missing';
    sec5Gap =
      'No extracurricular activities or leadership commitments recorded yet.';
    sec5Action = {
      label: 'Log Extracurriculars & Leadership',
      targetSection: 'extracurricular_radar',
      radarTab: 'extracurriculars',
    };
  }

  sections.push({
    key: 'extracurricular_leadership',
    index: 5,
    title: 'Extracurricular activities and leadership',
    status: sec5Status,
    publishedRequirement: `${university.extracurricularExpectations} Leadership: ${university.leadershipExpectations}`,
    actualEvidenceSummary:
      extracurriculars.length > 0
        ? `${extracurriculars.length} recorded (${substantiatedEcs.length} substantiated · ${leadershipEcs.length} leadership · ${ecWithEvidence.length} with attached evidence)`
        : '0 extracurricular activities recorded',
    gapOrNextStep: sec5Gap,
    evidenceDetails: extracurriculars
      .slice(0, 4)
      .map((ec) => `${ec.title} (${ec.role}, ${ec.organization})`),
    verifiedBacked: sec5Status === 'Satisfied',
    actionTarget: sec5Action,
  });

  /* ------------------------------------------------------------------------
   * SECTION 6: AWARDS, PROJECTS, AND RESEARCH
   * ---------------------------------------------------------------------- */
  const totalArtifacts =
    awards.length + researchProjectEcs.length + completedProjectActivities.length;
  const verifiedArtifacts =
    verifiedAwards.length +
    researchProjectEcs.filter((e) => e.evidence.length > 0 && isSubstantiatedCompletion(e.status))
      .length;

  let sec6Status: ChanceMeSectionStatus;
  let sec6Gap: string;
  let sec6Action: ChanceMeActionTarget | undefined;

  if (ecNotEvaluated && totalArtifacts === 0) {
    sec6Status = 'Not published by the university';
    sec6Gap =
      'Formal academic awards or independent research portfolios are not published as mandatory admission criteria here, though they can strengthen merit scholarships.';
    sec6Action = { label: 'Record Awards in Profile', targetSection: 'profile' };
  } else if (verifiedArtifacts >= 2) {
    sec6Status = 'Satisfied';
    sec6Gap = `${verifiedArtifacts} verified academic award/research/project artifact(s) documented.`;
  } else if (totalArtifacts >= 2) {
    sec6Status = 'Unverified';
    sec6Gap = `${totalArtifacts} award/project/research item(s) recorded, but official certificates, links, or project documentation should be attached and verified.`;
    sec6Action = { label: 'Verify Awards & Documents in Profile', targetSection: 'profile' };
  } else if (totalArtifacts === 1) {
    sec6Status = 'Partially satisfied';
    sec6Gap =
      'One award/project record exists. Adding a concrete CS/STEM research milestone or olympiad distinction strengthens evidence for competitive CS tracks.';
    sec6Action = {
      label: 'Log Research / CS Project',
      targetSection: 'extracurricular_radar',
      radarTab: 'extracurriculars',
    };
  } else {
    sec6Status = 'Missing';
    sec6Gap =
      'No academic awards, CS engineering projects, or lab research milestones recorded yet.';
    sec6Action = { label: 'Add Awards or Projects', targetSection: 'profile' };
  }

  sections.push({
    key: 'awards_projects_research',
    index: 6,
    title: 'Awards, projects, and research',
    status: sec6Status,
    publishedRequirement:
      university.cdsC7?.talentAbility || university.cdsC7?.academicRigor
        ? `Published priority context: Rigor (${university.cdsC7.academicRigor}), Talent/Research (${university.cdsC7.talentAbility}).`
        : 'Independent CS projects, competitions, or academic honors evaluated where holistic or scholarship review applies.',
    actualEvidenceSummary: `${awards.length} academic award(s) (${verifiedAwards.length} verified) · ${researchProjectEcs.length} research/CS project(s) · ${completedProjectActivities.length} completed lab/exploration log(s)`,
    gapOrNextStep: sec6Gap,
    evidenceDetails: [
      ...awards.slice(0, 3).map((a) => `${a.title} (${a.level}, ${a.year})`),
      ...researchProjectEcs.slice(0, 2).map((p) => `${p.title} (${p.category})`),
    ],
    verifiedBacked: sec6Status === 'Satisfied',
    actionTarget: sec6Action,
  });

  /* ------------------------------------------------------------------------
   * SECTION 7: ESSAYS AND PERSONAL STATEMENTS
   * ---------------------------------------------------------------------- */
  let sec7Status: ChanceMeSectionStatus;
  let sec7Gap: string;
  let sec7Action: ChanceMeActionTarget | undefined;

  if (university.requiredEssaysCount === 0) {
    sec7Status = 'Not applicable';
    sec7Gap =
      'Standard undergraduate admission at this university does not require personal statements or supplemental essays.';
  } else if (completedEssays.length >= university.requiredEssaysCount) {
    const formallyAssessed = completedEssays.filter(
      (e) => e.status === 'assessed' || e.status === 'verified'
    ).length;
    sec7Status = formallyAssessed >= university.requiredEssaysCount ? 'Unverified' : 'Partially satisfied';
    sec7Gap =
      'Essays are drafted and reviewed in Essay Studio, but remain Unverified until formally submitted through the official university application portal.';
    sec7Action = {
      label: 'Review & Refine in Essay Studio',
      targetSection: 'essay_studio',
      cheatSheetKey: 'essays_recs',
    };
  } else if (activeAdmissionsEssays.length > 0) {
    sec7Status = 'Partially satisfied';
    sec7Gap = `${activeAdmissionsEssays.length} draft(s) in Essay Studio (${completedEssays.length}/${university.requiredEssaysCount} completed). Finish and revise remaining prompts.`;
    sec7Action = {
      label: 'Continue Essays in Essay Studio',
      targetSection: 'essay_studio',
      cheatSheetKey: 'essays_recs',
    };
  } else {
    sec7Status = 'Missing';
    sec7Gap = `${university.requiredEssaysCount} admissions essay(s) required, and none have been started in Essay Studio yet.`;
    sec7Action = {
      label: 'Start Essay in Essay Studio',
      targetSection: 'essay_studio',
      cheatSheetKey: 'essays_recs',
    };
  }

  sections.push({
    key: 'essays_statements',
    index: 7,
    title: 'Essays and personal statements',
    status: sec7Status,
    publishedRequirement: `${university.essayRequirements} (Required count: ${university.requiredEssaysCount})`,
    actualEvidenceSummary:
      university.requiredEssaysCount === 0
        ? 'No essays required'
        : `${completedEssays.length} completed/assessed · ${activeAdmissionsEssays.length} total admissions draft(s) in Essay Studio`,
    gapOrNextStep: sec7Gap,
    evidenceDetails: activeAdmissionsEssays
      .slice(0, 3)
      .map((e) => {
        const wc = e.content.trim() ? e.content.trim().split(/\s+/).length : 0;
        return `${e.title} (${e.status}, ${wc} words)`;
      }),
    verifiedBacked: false, // Local essay studio drafts never equal official portal submission
    actionTarget: sec7Action,
  });

  /* ------------------------------------------------------------------------
   * SECTION 8: RECOMMENDATIONS AND SUPPORTING DOCUMENTS
   * ---------------------------------------------------------------------- */
  const recsRequired = university.requiredRecommendationsCount;
  const recsMet = recsRequired === 0 || profile.recommendersIdentified >= recsRequired;
  const hasDocEvidence =
    verifiedDocuments.length > 0 || (profile.gpaVerified && Boolean(profile.transcriptFileRef?.trim()));
  const hasAnyUploadedDoc =
    uploadedDocuments.length > 0 || Boolean(profile.transcriptFileRef?.trim());

  let sec8Status: ChanceMeSectionStatus;
  let sec8Gap: string;
  let sec8Action: ChanceMeActionTarget | undefined;

  if (recsMet && hasDocEvidence) {
    sec8Status = recsRequired > 0 ? 'Unverified' : 'Satisfied';
    sec8Gap =
      recsRequired > 0
        ? `Recommenders (${profile.recommendersIdentified}/${recsRequired}) and verified supporting documents are tracked; official letter submission is verified on the application portal.`
        : 'Supporting academic documents are verified in your profile vault.';
    sec8Action = {
      label: 'Inspect Document Checklist',
      targetSection: 'university_explorer',
      level2Section: 'supporting_docs',
    };
  } else if (recsMet || hasAnyUploadedDoc || profile.recommendersIdentified > 0) {
    sec8Status = 'Partially satisfied';
    sec8Gap = !recsMet
      ? `Identify ${recsRequired - profile.recommendersIdentified} more recommender(s) and upload/verify required supporting documents (${university.supportingDocuments.slice(0, 3).join(', ')}).`
      : 'Confirm official verification of your uploaded transcript and required supporting documents.';
    sec8Action = { label: 'Update Recommenders & Documents', targetSection: 'profile' };
  } else {
    sec8Status = 'Missing';
    sec8Gap = `Required recommendations (${recsRequired}) and supporting documents (${university.supportingDocuments.length} listed) are not yet recorded.`;
    sec8Action = { label: 'Add Recommenders & Documents', targetSection: 'profile' };
  }

  sections.push({
    key: 'recommendations_documents',
    index: 8,
    title: 'Recommendations and supporting documents',
    status: sec8Status,
    publishedRequirement: `${university.recommendationRequirements} | Documents: ${university.supportingDocuments.join(', ')}`,
    actualEvidenceSummary: `Recommenders identified: ${profile.recommendersIdentified}/${recsRequired} · Documents vault: ${uploadedDocuments.length} file(s) (${verifiedDocuments.length} verified)`,
    gapOrNextStep: sec8Gap,
    evidenceDetails: [
      ...uploadedDocuments
        .slice(0, 4)
        .map((d) => `${d.title} (${d.category} · ${d.evidenceType.replace('_', ' ')})`),
    ],
    verifiedBacked: sec8Status === 'Satisfied',
    actionTarget: sec8Action,
  });

  /* ------------------------------------------------------------------------
   * SECTION 9: FINANCIAL-AID AND SCHOLARSHIP ELIGIBILITY
   * ---------------------------------------------------------------------- */
  const matchingRadarOpps = opportunities.filter(
    (o) =>
      o.provider.toLowerCase().includes(university.name.toLowerCase().split(' ')[0]) ||
      (o.universityName ?? '').toLowerCase() === university.name.toLowerCase()
  );
  const verifiedEligibleOpp = matchingRadarOpps.some(
    (o) => o.qualificationStatus === 'verified_eligible'
  );
  const aidPolicyUnpublished = isUnpublishedText(university.financialAidPolicy);

  let sec9Status: ChanceMeSectionStatus;
  let sec9Gap: string;
  let sec9Action: ChanceMeActionTarget | undefined;

  if (!profile.financialAidNeeded) {
    sec9Status = 'Not applicable';
    sec9Gap =
      'Your profile indicates financial aid is not required. You may still inspect merit scholarships on the university profile.';
  } else if (aidPolicyUnpublished && university.scholarships.length === 0) {
    sec9Status = 'Not published by the university';
    sec9Gap =
      'Institutional international financial aid details are not published here. Confirm tuition waivers or external scholarships (e.g., DAAD, CSC, MasterCard Foundation) on official pages.';
    sec9Action = {
      label: 'Search Scholarships in Opportunity Radar',
      targetSection: 'extracurricular_radar',
      radarTab: 'radar',
    };
  } else if (verifiedEligibleOpp) {
    sec9Status = 'Satisfied';
    sec9Gap =
      'At least one university-linked scholarship in Opportunity Radar is marked verified eligible. Track exact scholarship deadlines.';
    sec9Action = {
      label: 'Manage in Opportunity Radar',
      targetSection: 'extracurricular_radar',
      radarTab: 'radar',
    };
  } else if (routeMeta.isTransfer && university.aidTier === 'Limited International Aid') {
    sec9Status = 'Partially satisfied';
    sec9Gap =
      'Transfer international financial aid is commonly restricted even at well-funded universities. Verify transfer-specific aid eligibility directly and pair with external funding.';
    sec9Action = {
      label: 'Verify Scholarships in Radar',
      targetSection: 'extracurricular_radar',
      radarTab: 'radar',
    };
  } else if (university.scholarships.length > 0 || matchingRadarOpps.length > 0) {
    sec9Status = 'Unverified';
    sec9Gap = `${university.scholarships.length} institutional scholarship(s) listed (${matchingRadarOpps.length} saved in Opportunity Radar). Eligibility is never automatic — verify citizenship, route (${routeMeta.shortLabel}), and deadline rules.`;
    sec9Action = {
      label: 'Verify Funding in Opportunity Radar',
      targetSection: 'extracurricular_radar',
      radarTab: 'radar',
    };
  } else {
    sec9Status = 'Missing';
    sec9Gap =
      'Financial aid is marked as needed, and no verified scholarship pathway is saved for this university yet.';
    sec9Action = {
      label: 'Find Scholarships in Opportunity Radar',
      targetSection: 'extracurricular_radar',
      radarTab: 'radar',
    };
  }

  sections.push({
    key: 'financial_aid_scholarships',
    index: 9,
    title: 'Financial-aid and scholarship eligibility',
    status: sec9Status,
    publishedRequirement: `${university.financialAidPolicy}${
      university.tuitionAnnualNote ? ` | Tuition: ${university.tuitionAnnualNote}` : ''
    }`,
    actualEvidenceSummary: profile.financialAidNeeded
      ? `Aid needed: Yes · ${university.scholarships.length} institutional scholarship(s) cataloged · ${matchingRadarOpps.length} saved in Radar`
      : 'Aid needed: No (self-funded indicated)',
    gapOrNextStep: sec9Gap,
    evidenceDetails: university.scholarships
      .slice(0, 3)
      .map((s) => `${s.name} — ${s.coverage} (Deadline: ${s.deadline})`),
    verifiedBacked: sec9Status === 'Satisfied',
    actionTarget: sec9Action,
  });

  /* ------------------------------------------------------------------------
   * SECTION 10: MISSING REQUIREMENTS AND NEXT ACTIONS (CONSOLIDATED)
   * ---------------------------------------------------------------------- */
  const coreSections = sections.slice(0, 9);
  const missingSections = coreSections.filter((s) => s.status === 'Missing');
  const unverifiedSections = coreSections.filter((s) => s.status === 'Unverified');
  const partialSections = coreSections.filter((s) => s.status === 'Partially satisfied');

  const sec10Status: ChanceMeSectionStatus =
    missingSections.length > 0
      ? 'Missing'
      : partialSections.length > 0
      ? 'Partially satisfied'
      : unverifiedSections.length > 0
      ? 'Unverified'
      : 'Satisfied';

  sections.push({
    key: 'missing_actions',
    index: 10,
    title: 'Missing requirements and next actions',
    status: sec10Status,
    publishedRequirement: `Action queue for ${university.name} (${routeMeta.label}) — verified against your current IndexedDB records.`,
    actualEvidenceSummary: `${missingSections.length} missing · ${partialSections.length} partially satisfied · ${unverifiedSections.length} unverified · ${
      coreSections.filter((s) => s.status === 'Satisfied').length
    } officially satisfied`,
    gapOrNextStep:
      missingSections.length > 0
        ? `Prioritize closing missing requirements first: ${missingSections
            .map((m) => m.title)
            .join(', ')}.`
        : unverifiedSections.length > 0
        ? `Convert self-entered and uploaded records into officially verified documents: ${unverifiedSections
            .map((u) => u.title)
            .join(', ')}.`
        : 'All applicable tracked sections are verified; monitor official portal deadlines before submission.',
    evidenceDetails: [
      ...missingSections.map((m) => `Missing — ${m.title}: ${m.gapOrNextStep}`),
      ...partialSections.map((p) => `In progress — ${p.title}: ${p.gapOrNextStep}`),
      ...unverifiedSections.map((u) => `Verify — ${u.title}: ${u.gapOrNextStep}`),
    ],
    verifiedBacked: sec10Status === 'Satisfied',
    actionTarget:
      missingSections[0]?.actionTarget ??
      partialSections[0]?.actionTarget ??
      unverifiedSections[0]?.actionTarget ?? {
        label: 'Open Student Academic Profile',
        targetSection: 'profile',
      },
  });

  /* ------------------------------------------------------------------------
   * AGGREGATIONS: STATUS COUNTS, VERIFIED READINESS, RADAR & 4-PILLAR HONESTY
   * ---------------------------------------------------------------------- */
  const statusCounts: Record<ChanceMeSectionStatus, number> = {
    Satisfied: 0,
    'Partially satisfied': 0,
    Missing: 0,
    Unverified: 0,
    'Not applicable': 0,
    'Not published by the university': 0,
  };
  for (const s of coreSections) {
    statusCounts[s.status] += 1;
  }

  const applicableCore = coreSections.filter(
    (s) => s.status !== 'Not applicable' && s.status !== 'Not published by the university'
  );
  const readinessApplicableCount = applicableCore.length;
  const readinessVerifiedCount = applicableCore.filter((s) => s.status === 'Satisfied').length;
  const readinessVerifiedPct =
    readinessApplicableCount > 0
      ? Math.round((readinessVerifiedCount / readinessApplicableCount) * 100)
      : 0;

  // Pillar 1: Eligibility
  let eligibilityHeadline: string;
  let eligibilityDetail: string;
  if (transferUnavailable) {
    eligibilityHeadline = 'Route Blocked / Restricted';
    eligibilityDetail = `Published policy indicates standard transfer entry is unavailable or restricted at ${university.name}. Switch to First-Year or verify exceptions officially.`;
  } else if (missingSections.length === 0 && partialSections.length === 0 && unverifiedSections.length === 0) {
    eligibilityHeadline = 'Published Criteria Verified';
    eligibilityDetail = `All ${readinessApplicableCount} applicable published sections are backed by verified evidence for ${routeMeta.label}.`;
  } else if (missingSections.length === 0) {
    eligibilityHeadline = 'Potentially Eligible (Verification Pending)';
    eligibilityDetail = `No core published requirements are completely blank, but ${unverifiedSections.length} section(s) await official verification and ${partialSections.length} remain partial.`;
  } else {
    eligibilityHeadline = 'Incomplete / Missing Published Requirements';
    eligibilityDetail = `${missingSections.length} published requirement area(s) currently have no recorded evidence (${missingSections
      .map((s) => s.title)
      .join(', ')}).`;
  }

  // Pillar 2: Readiness
  const readinessHeadline = `${readinessVerifiedCount} / ${readinessApplicableCount} verified (${readinessVerifiedPct}%)`;

  // Pillar 3: Competitiveness Context (ZERO invented probabilities!)
  const competitivenessParts: string[] = [];
  if (university.cdsC7) {
    competitivenessParts.push(
      `Common Data Set C7 priorities: Course Rigor (${university.cdsC7.academicRigor}), GPA (${university.cdsC7.academicGpa}), Testing (${university.cdsC7.standardizedTests}), Essays (${university.cdsC7.applicationEssay}).`
    );
  } else {
    competitivenessParts.push(
      `Published academic expectation: ${university.courseRigorExpectation}`
    );
  }
  competitivenessParts.push(
    'Competitiveness depends on the live applicant pool, institutional capacity, and holistic evaluation — this tool intentionally refuses to generate an acceptance percentage or guaranteed outcome.'
  );
  const competitivenessContext = competitivenessParts.join(' ');

  // Pillar 4: Uncertainty & Assessment Limits
  const uncertaintyLimits: string[] = [
    'No acceptance probability, admission prediction, or guaranteed admission claim is calculated.',
    'Admission committees weigh holistic essays, confidential recommendation letters, school context, and annual seat availability that cannot be quantified locally.',
    ...(unverifiedSections.length > 0
      ? [
          `${unverifiedSections.length} section(s) rely on self-entered or locally uploaded unverified records; official transcripts and test reports may change your standing.`,
        ]
      : []),
    ...(statusCounts['Not published by the university'] > 0
      ? [
          `${statusCounts['Not published by the university']} dimension(s) have unpublished institutional cut-offs — confirm directly on ${university.name}’s official admissions website.`,
        ]
      : []),
    ...(notes.filter((n) => n.universityId === university.id).length === 0
      ? ['You have not logged personal official-portal verification notes for this university yet.']
      : []),
  ];

  // Conditional Radar Chart Points (ONLY categories with real underlying data count!)
  const scoreSection = (s: ChanceMeReportSection) => {
    if (s.status === 'Satisfied') return { verified: 100, recorded: 100 };
    if (s.status === 'Unverified') return { verified: 0, recorded: 75 };
    if (s.status === 'Partially satisfied') return { verified: 25, recorded: 45 };
    return { verified: 0, recorded: 0 };
  };

  const radarDefs: {
    key: string;
    label: string;
    section: ChanceMeReportSection;
    hasActualData: boolean;
    explanation: string;
  }[] = [
    {
      key: 'academics',
      label: 'GPA & Rigor',
      section: sections[1],
      hasActualData: hasRealGpa || nonPracticeCourses.length > 0,
      explanation: 'Recorded GPA, transcript verification, and course rigor ledger.',
    },
    {
      key: 'testing',
      label: 'Testing',
      section: sections[2],
      hasActualData: hasOfficialSatOrAct || satPracticeCount > 0 || entrancePracticeCount > 0,
      explanation: 'Official SAT/ACT reports or entrance-exam practice assessments.',
    },
    {
      key: 'language',
      label: 'Language',
      section: sections[3],
      hasActualData:
        profile.ieltsScore !== null ||
        (profile.toeflScore ?? null) !== null ||
        profile.detScore !== null ||
        Boolean(profile.germanLevel?.trim()) ||
        Boolean(profile.hskLevel?.trim()) ||
        englishPracticeCount > 0 ||
        germanPracticeCount > 0 ||
        hskPracticeCount > 0,
      explanation: 'Verified or recorded English / German / Chinese proficiency evidence.',
    },
    {
      key: 'extracurriculars',
      label: 'Activities & Awards',
      section: sections[4],
      hasActualData: extracurriculars.length > 0 || awards.length > 0,
      explanation: 'Documented extracurricular leadership, awards, and research projects.',
    },
    {
      key: 'essays',
      label: 'Essays',
      section: sections[6],
      hasActualData: activeAdmissionsEssays.length > 0,
      explanation: 'Completed and revised admissions essays in Essay Studio.',
    },
    {
      key: 'documents',
      label: 'Docs & Recs',
      section: sections[7],
      hasActualData:
        profile.recommendersIdentified > 0 ||
        uploadedDocuments.length > 0 ||
        Boolean(profile.transcriptFileRef?.trim()),
      explanation: 'Confirmed recommenders and uploaded/verified supporting documents.',
    },
  ];

  const radarPoints: ChanceMeRadarPoint[] = radarDefs.map((d) => {
    const scores = scoreSection(d.section);
    return {
      key: d.key,
      label: d.label,
      verifiedPct: d.hasActualData ? scores.verified : 0,
      recordedPct: d.hasActualData ? scores.recorded : 0,
      hasActualData: d.hasActualData,
      explanation: d.explanation,
    };
  });

  const radarDataCategoryCount = radarPoints.filter((p) => p.hasActualData).length;

  const improvementAreas = coreSections
    .filter(
      (s) =>
        s.status === 'Missing' ||
        s.status === 'Partially satisfied' ||
        s.status === 'Unverified'
    )
    .map((s) => ({
      sectionTitle: s.title,
      status: s.status,
      reason: s.gapOrNextStep,
      actionTarget: s.actionTarget,
    }));

  return {
    id: existingReportId ?? createId('report'),
    universityId: university.id,
    universityName: university.name,
    universityCountry: university.specificCountry ?? university.country,
    route,
    reportType,
    generatedAt: existingGeneratedAt ?? now,
    updatedAt: now,
    eligibilityHeadline,
    eligibilityDetail,
    readinessHeadline,
    readinessVerifiedCount,
    readinessApplicableCount,
    readinessVerifiedPct,
    competitivenessContext,
    uncertaintyLimits,
    statusCounts,
    evidenceCounts: academicEval.evidenceInventory,
    sections,
    radarPoints,
    radarDataCategoryCount,
    strengths: academicEval.strengths.map((s) => ({
      label: s.subject,
      detail: s.detail,
      evidenceType: s.evidenceType,
    })),
    weaknesses: academicEval.weakerAreas.map((w) => ({
      label: w.subject,
      detail: w.detail,
      evidenceType: w.evidenceType,
    })),
    improvementAreas,
    profileSnapshotSummary: {
      gpa: profile.reportedGpa.trim()
        ? `${profile.reportedGpa}/${profile.gpaScale}`
        : 'Not recorded',
      gpaVerified: profile.gpaVerified,
      coursesCount: nonPracticeCourses.length,
      satScore: profile.satScore,
      actScore: profile.actScore ?? null,
      ieltsScore: profile.ieltsScore,
      toeflScore: profile.toeflScore ?? null,
      detScore: profile.detScore,
      extracurricularsCount: extracurriculars.length,
      awardsCount: awards.length,
      completedEssaysCount: completedEssays.length,
      recommendersCount: profile.recommendersIdentified,
    },
  };
}
