import { AssessmentDomain, UniversityPrepCheatSheetKey } from '../types/foundation';
import { NavSectionKey } from '../context/FoundationContext';

export interface PrepCheatSheetSpec {
  key: UniversityPrepCheatSheetKey;
  label: string;
  shortLabel: string;
  targetSection: NavSectionKey;
  assessmentDomain?: AssessmentDomain;
  defaultGroupKey?: string;
  matrixCategoryId: string;
  officialOrgName: string;
  officialOrgUrl: string;
  summary: string;
  checklist: string[];
}

/**
 * STAGE 5.1 (PART D) — UNIVERSITY-SPECIFIC TEST & REQUIREMENT CHEAT SHEETS
 * Every button routes into the EXISTING shared Learning Academy, Essay Studio,
 * or Recommendation/Focus Matrix modules rather than creating an unrelated duplicate course.
 */
export const PREP_CHEAT_SHEETS: Record<UniversityPrepCheatSheetKey, PrepCheatSheetSpec> = {
  sat: {
    key: 'sat',
    label: 'SAT Preparation',
    shortLabel: 'SAT Prep',
    targetSection: 'learning_intelligence',
    assessmentDomain: 'SAT',
    defaultGroupKey: 'SAT-Math-Full',
    matrixCategoryId: 'm04',
    officialOrgName: 'College Board Digital SAT',
    officialOrgUrl: 'https://satsuite.collegeboard.org/sat',
    summary:
      'Digital adaptive exam (Reading & Writing + Math, 1600 scale). Log timed Bluebook practice tests under a consistent Comparable Group Key in Learning Academy.',
    checklist: [
      'Complete official College Board Bluebook diagnostic and log exact score breakdown',
      'Track Math (Algebra, Advanced Math, Geometry/Trig) and R&W error roots separately',
      'Verify university super-scoring policy and official score-send deadline',
    ],
  },
  act: {
    key: 'act',
    label: 'ACT Preparation',
    shortLabel: 'ACT Prep',
    targetSection: 'learning_intelligence',
    assessmentDomain: 'ACT',
    defaultGroupKey: 'ACT-STEM-Composite',
    matrixCategoryId: 'm04',
    officialOrgName: 'ACT Official',
    officialOrgUrl: 'https://www.act.org/',
    summary:
      'Fast-paced 36-scale standardized exam covering English, Math, Reading, and Science (optional/updated format). Accepted interchangeably with SAT at US institutions.',
    checklist: [
      'Practice strict pacing drills across English, Math, and Reading sections',
      'Verify whether Science section is required or optional for your application cycle',
      'Log timed ACT section scores in Learning Academy to measure real trend',
    ],
  },
  ielts: {
    key: 'ielts',
    label: 'IELTS Preparation',
    shortLabel: 'IELTS Prep',
    targetSection: 'learning_intelligence',
    assessmentDomain: 'IELTS',
    defaultGroupKey: 'IELTS-Academic-Full',
    matrixCategoryId: 'm05',
    officialOrgName: 'IELTS Official',
    officialOrgUrl: 'https://ielts.org/',
    summary:
      'IELTS Academic (0–9 band scale) measuring Listening, Reading, Writing, and Speaking. Always verify both overall band AND minimum individual subscore requirements.',
    checklist: [
      'Check both overall cutoff (e.g., 6.5–7.5) and minimum band subscores (e.g., Writing ≥6.5)',
      'Log timed Reading/Listening accuracy and Writing rubric scores in Learning Academy',
      'Ensure test date remains within the 2-year validity window at enrollment',
    ],
  },
  toefl: {
    key: 'toefl',
    label: 'TOEFL iBT Preparation',
    shortLabel: 'TOEFL Prep',
    targetSection: 'learning_intelligence',
    assessmentDomain: 'TOEFL',
    defaultGroupKey: 'TOEFL-iBT-Full',
    matrixCategoryId: 'm05',
    officialOrgName: 'ETS TOEFL iBT',
    officialOrgUrl: 'https://www.ets.org/toefl.html',
    summary:
      'Academic English test (0–120 scale across Reading, Listening, Speaking, Writing). Verify whether the institution accepts TOEFL Home Edition or MyBest scores.',
    checklist: [
      'Check institution minimum total (typically 80–100+) and section minimums',
      'Confirm whether ETS institutional recipient code must be sent directly',
      'Log scored Reading/Listening/Writing practice sets in Learning Academy',
    ],
  },
  det: {
    key: 'det',
    label: 'Duolingo English Test Prep',
    shortLabel: 'DET Prep',
    targetSection: 'learning_intelligence',
    assessmentDomain: 'DET',
    defaultGroupKey: 'DET-Adaptive-Practice',
    matrixCategoryId: 'm05',
    officialOrgName: 'Duolingo English Test Official',
    officialOrgUrl: 'https://englishtest.duolingo.com/',
    summary:
      'Online adaptive English proficiency exam (10–160 scale). Accepted at many US/Canadian institutions (e.g., MIT, Stanford, U of T, Waterloo) — always verify subscore rules.',
    checklist: [
      'Verify institution accepts DET for your exact entry year (not all UK/German/Asian schools accept it)',
      'Target both overall minimum (typically 120–135+) and Literacy/Production subscores',
      'Record scored practice drills in Learning Academy',
    ],
  },
  hsk: {
    key: 'hsk',
    label: 'HSK Preparation (Chinese-Taught)',
    shortLabel: 'HSK Prep',
    targetSection: 'learning_intelligence',
    assessmentDomain: 'HSK',
    defaultGroupKey: 'HSK-Level5-Mock',
    matrixCategoryId: 'm05',
    officialOrgName: 'Chinese Testing International (HSK)',
    officialOrgUrl: 'https://www.chinesetest.cn/',
    summary:
      'Standardized Mandarin Chinese proficiency exam required specifically for Chinese-taught CS/Engineering programs in China (typically HSK 4–5 ≥180–210; English-taught tracks do NOT require HSK).',
    checklist: [
      'Verify exact HSK level and minimum score (e.g., HSK 5 ≥180 or HSK 4 with Year 1 upgrade)',
      'Build technical STEM vocabulary alongside standard HSK Listening/Reading/Writing',
      'Log scored HSK mock papers in Learning Academy',
    ],
  },
  german: {
    key: 'german',
    label: 'German Language Prep (TestDaF / DSH / C1)',
    shortLabel: 'German Prep',
    targetSection: 'learning_intelligence',
    assessmentDomain: 'German',
    defaultGroupKey: 'German-TestDaF-C1',
    matrixCategoryId: 'm05',
    officialOrgName: 'TestDaF / Goethe-Institut',
    officialOrgUrl: 'https://www.testdaf.de/',
    summary:
      'Required for German-taught B.Sc. Informatik programs in Germany (TestDaF 4x4 / DSH-2 / telc C1 Hochschule) and all ETH Zurich Bachelor degrees (German C1).',
    checklist: [
      'Confirm exact accepted certificate (TestDaF TDN 4x4, DSH-2, Goethe C1/C2, or DSD II)',
      'Check whether application allows B2 at application + C1 at enrollment or requires C1 upfront',
      'Log German reading/listening/writing mock scores in Learning Academy',
    ],
  },
  math_prereqs: {
    key: 'math_prereqs',
    label: 'Mathematics Prerequisites',
    shortLabel: 'Math Prereqs',
    targetSection: 'learning_intelligence',
    assessmentDomain: 'Mathematics',
    defaultGroupKey: 'CS-Math-Prerequisites',
    matrixCategoryId: 'm02',
    officialOrgName: 'Core CS Math Foundation',
    officialOrgUrl: 'https://ocw.mit.edu/courses/mathematics/',
    summary:
      'Single-variable Calculus, Vectors/Linear Algebra, Discrete Logic, and Proof readiness—the single most decisive academic prerequisite across global undergraduate CS admissions.',
    checklist: [
      'Verify senior-year Calculus / IB Math AA HL / A-Level Mathematics transcript coverage',
      'Practice proof-based algebra, combinatorics, functions, and calculus problem sets',
      'Log scored Mathematics drills in Learning Academy to expose recurring concept gaps',
    ],
  },
  entrance_exam: {
    key: 'entrance_exam',
    label: 'Subject Entrance Examination',
    shortLabel: 'Entrance Exam',
    targetSection: 'learning_intelligence',
    assessmentDomain: 'Entrance Exam',
    defaultGroupKey: 'CS-Entrance-Exam',
    matrixCategoryId: 'm02',
    officialOrgName: 'Institutional Entrance Assessment',
    officialOrgUrl: 'https://www.admissionstesting.org/',
    summary:
      'University- or country-specific CS/Math entrance exams such as Oxford MAT, Imperial/Cambridge TMUA, TU Delft CST, ETH Entrance Exam, TestAS, or Politecnico TOLC-I.',
    checklist: [
      'Verify official registration deadline (often 1–3 months before the test date)',
      'Solve official past papers under strict timed conditions',
      'Log every past-paper score and missed topic in Learning Academy',
    ],
  },
  essays_recs: {
    key: 'essays_recs',
    label: 'Essays, Recommendations & Docs',
    shortLabel: 'Essays & Recs',
    targetSection: 'essay_studio',
    matrixCategoryId: 'm11',
    officialOrgName: 'Shared Essay Studio & Recommendation Notes',
    officialOrgUrl: 'https://bigfuture.collegeboard.org/',
    summary:
      'Personal statements, supplemental essays, Letters of Motivation, recommender brag sheets, and official supporting document checklists connected to Essay Studio and Matrix Category m11.',
    checklist: [
      'Draft and version-control essays in Essay Studio with dated revision snapshots',
      'Prepare teacher/counselor brag sheets & confirm recommender deadlines in Matrix m11',
      'Verify transcript translations, school reports, and VPD/credential certifications early',
    ],
  },
};
