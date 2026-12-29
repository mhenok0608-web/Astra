import { AssessmentDomain, ScholarshipCountryKey, SourceAttributionType } from '../types/foundation';

export type ScholarshipWarningCode =
  | 'ADMISSION_NOT_FUNDING'
  | 'SCHOOL_NOMINATION'
  | 'TUITION_ONLY'
  | 'POST_ENROLLMENT_ONLY'
  | 'TRANSFER_EXCLUDED'
  | 'SEPARATE_DEADLINE'
  | 'LIMITED_INTERNATIONAL'
  | 'NEED_BASED_VERIFICATION'
  | 'BLOCKED_ACCOUNT_LIVING';

export type ScholarshipFundingTier =
  | 'Fully Funded'
  | 'Partially Funded'
  | 'Tuition-Only'
  | 'Stipend'
  | 'Other Support';

export const SCHOLARSHIP_FUNDING_TIERS: ScholarshipFundingTier[] = [
  'Fully Funded',
  'Partially Funded',
  'Tuition-Only',
  'Stipend',
  'Other Support',
];

export interface ResearchedScholarship {
  id: string;
  name: string;
  universityOrProvider: string;
  country: ScholarshipCountryKey;
  specificRegion: string;
  relatedUniversityId?: string;
  applicantType: string;
  firstYearEligible: boolean;
  transferEligible: boolean;
  entryRouteSummary: string;
  academicRequirements: string;
  languageRequirements: string;
  minIelts?: number;
  minToefl?: number;
  minDet?: number;
  requiresSatOrAct?: boolean;
  requiresGerman?: boolean;
  requiresHsk?: boolean;
  /** Standardized funding classification — never auto-labels partial/tuition-only awards as Fully Funded */
  fundingTier?: ScholarshipFundingTier;
  /** Explicit eligible countries / nationalities summary */
  eligibleCountries?: string;
  /** Degree level(s) supported by this opportunity */
  degreeLevel?: string;
  /** Eligible majors / academic faculties */
  eligibleSubjects?: string;
  /** Published tuition coverage breakdown */
  tuitionCoverageDetail?: string;
  /** Published living stipend / housing allowance breakdown */
  livingAllowanceDetail?: string;
  /** Published travel, health insurance, books, or other support */
  travelAndOtherSupport?: string;
  /** Summary of nomination or application submission steps */
  applicationProcessSummary?: string;
  /** Explicit post-award obligations, work bonds, visa funds, or renewal rules */
  obligationsSummary?: string;
  /** Approximate primary cycle month (1–12) for sorting by deadline window; always verify exact annual portal dates */
  deadlineCycleMonth?: number;
  /** Honest funding breakdown — NEVER falsely claim "fully funded" unless tuition + living are covered */
  fundingCoverage: {
    coversTuition: boolean;
    coversLiving: boolean;
    coversTravel: boolean;
    coversInsurance: boolean;
    isTrulyFullFunding: boolean;
    coverageLabel: string;
    coverageDetails: string;
    explicitExclusions: string;
  };
  requiredDocuments: string[];
  nominationRequired: boolean;
  nominationDetail?: string;
  postEnrollmentOnly: boolean;
  applicationDeadline: string;
  scholarshipDeadline: string;
  separateDeadlineNote: string;
  renewalConditions: string;
  officialSourceName: string;
  officialSourceUrl: string;
  sourceType: SourceAttributionType;
  verificationDate: string;
  applicationCycle: string;
  warningCodes: ScholarshipWarningCode[];
  honestCautionNote: string;
  recommendedPrepDomains: AssessmentDomain[];
}

export const SCHOLARSHIP_WARNING_LABELS: Record<
  ScholarshipWarningCode,
  { title: string; detail: string }
> = {
  ADMISSION_NOT_FUNDING: {
    title: 'Admission ≠ Automatic Funding',
    detail: 'Receiving an offer of admission does not guarantee a scholarship or full financial aid package.',
  },
  SCHOOL_NOMINATION: {
    title: 'School / Institutional Nomination Required',
    detail: 'Students cannot self-nominate without official high school or embassy/institution endorsement.',
  },
  TUITION_ONLY: {
    title: 'Partial / Tuition-Only Award',
    detail: 'Does not cover full living costs, housing, flights, or health insurance; verify out-of-pocket costs.',
  },
  POST_ENROLLMENT_ONLY: {
    title: 'Post-Enrollment Funding Only',
    detail: 'You must first enroll at the university before applying; cannot be relied on to secure an entry visa.',
  },
  TRANSFER_EXCLUDED: {
    title: 'Transfer Students Excluded / Restricted',
    detail: 'Award is restricted to direct first-year entrants; transfer applicants face different or no eligibility.',
  },
  SEPARATE_DEADLINE: {
    title: 'Separate Scholarship Deadline & Application',
    detail: 'Requires a separate portal, essays, or earlier nomination deadline than standard university admission.',
  },
  LIMITED_INTERNATIONAL: {
    title: 'Highly Competitive / Limited International Pool',
    detail: 'Available seats for non-citizen applicants are strictly capped; treat as high-uncertainty.',
  },
  NEED_BASED_VERIFICATION: {
    title: 'Verified Financial Need Required',
    detail: 'Award depends on documented family income/asset review (e.g., CSS Profile / tax filings), not merit alone.',
  },
  BLOCKED_ACCOUNT_LIVING: {
    title: 'Living Costs & Visa Blocked Account Required',
    detail: 'Even where tuition is €0, students must prove living funds (~€11,904/yr for Germany) for a residence permit.',
  },
};

export const SCHOLARSHIP_COUNTRIES: {
  key: ScholarshipCountryKey;
  label: string;
  summary: string;
  keyWarning: string;
}[] = [
  {
    key: 'Canada',
    label: 'Canada',
    summary:
      'Major Canadian international scholarships (U of T Lester B. Pearson, UBC International Scholars, Waterloo merit awards) are highly competitive, frequently require high-school nomination, and exclude most transfer applicants.',
    keyWarning:
      'Admission to Canadian public universities does not include automatic need-based aid for international students; full scholarships require separate, early nomination applications.',
  },
  {
    key: 'Germany',
    label: 'Germany',
    summary:
      'Most public German universities charge €0 tuition (except Baden-Württemberg non-EU fees and TUM international tuition), shifting the main financial barrier to living costs (~€11,904/yr) and post-enrollment scholarships.',
    keyWarning:
      'Deutschlandstipendium (€300/month) and many DAAD/foundation awards are partial or post-enrollment only and cannot replace initial visa proof of living funds.',
  },
  {
    key: 'China',
    label: 'China',
    summary:
      'Chinese Government Scholarship (CSC Type A/B), Beijing Government Scholarships, and university tuition waivers support international undergraduates, with strict distinctions between full scholarships and tuition-only waivers.',
    keyWarning:
      'Verify whether an award is a Full Scholarship (tuition + dorm + stipend + medical) vs. Partial/Tuition-Only waiver, and verify embassy vs. university channel deadlines.',
  },
  {
    key: 'USA',
    label: 'USA',
    summary:
      'Only a small group of US universities are need-blind and meet 100% of demonstrated need for international first-year applicants (e.g., MIT, Harvard, Princeton, Yale, Amherst, Bowdoin); most US schools are need-aware or offer partial merit.',
    keyWarning:
      'Need-based US aid requires verified financial documentation (CSS Profile/tax records) and is far more restricted for international transfer applicants.',
  },
  {
    key: 'Global',
    label: 'Global',
    summary:
      'Cross-country and multi-nation pathways (UK, Switzerland, Singapore, Japan MEXT, EU/Erasmus, international need-based programs) with explicit side-by-side comparison of tuition, stipends, service bonds, and transfer rules.',
    keyWarning:
      'Check bond obligations (e.g., Singapore Tuition Grant 3-year work bond), embassy nomination caps (MEXT), and never pay third-party agencies promising "guaranteed full scholarships".',
  },
];

export const RESEARCHED_SCHOLARSHIP_CATALOG: ResearchedScholarship[] = [
  /* ================================ CANADA ================================ */
  {
    id: 'sch-ca-pearson',
    name: 'Lester B. Pearson International Scholarship',
    universityOrProvider: 'University of Toronto',
    country: 'Canada',
    specificRegion: 'Toronto, Ontario, Canada',
    relatedUniversityId: 'uni-uoft',
    applicantType: 'International high school seniors (non-Canadian citizens requiring a study permit)',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year undergraduate entry only; post-secondary transfer students are not eligible.',
    academicRequirements: 'Exceptional high school academic standing, school-level distinction, and demonstrated creative leadership.',
    languageRequirements: 'IELTS 6.5 (no band below 6.0), TOEFL iBT 89–100+, or Duolingo English Test 120+ per U of T standards.',
    minIelts: 6.5,
    minToefl: 89,
    minDet: 120,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: true,
      coverageLabel: 'Full Tuition + Residence + Books (Excludes Flights)',
      coverageDetails: 'Covers tuition, books, incidental fees, and full residence support for four years at U of T.',
      explicitExclusions: 'International airfare, visa processing fees, and personal/summer expenses are not guaranteed.',
    },
    requiredDocuments: [
      'Official High School Nomination (1 student per school)',
      'OUAC application to University of Toronto',
      'Separate Lester B. Pearson scholarship application & essays',
      'Official academic transcripts & English proficiency score',
    ],
    nominationRequired: true,
    nominationDetail: 'Your high school must verify/register with U of T and formally nominate only ONE student per cycle.',
    postEnrollmentOnly: false,
    applicationDeadline: 'Mid-October to November (OUAC early recommendation)',
    scholarshipDeadline: 'School nomination ~Oct/Nov; student scholarship application ~Nov/Dec (verify exact cycle dates)',
    separateDeadlineNote: 'High school nomination deadline occurs weeks BEFORE standard OUAC admission deadlines.',
    renewalConditions: 'Maintain full-time enrollment and satisfactory academic standing at U of T across 4 years.',
    officialSourceName: 'University of Toronto — Future Students (Pearson Scholarship)',
    officialSourceUrl: 'https://future.utoronto.ca/pearson/about/',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['SCHOOL_NOMINATION', 'TRANSFER_EXCLUDED', 'SEPARATE_DEADLINE', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'Only ~37 scholars are selected globally each year. You cannot apply without an official high school nomination, and transfer students are excluded.',
    recommendedPrepDomains: ['IELTS', 'Mathematics', 'Writing'],
  },
  {
    id: 'sch-ca-ubc-is',
    name: 'UBC International Scholars Program (KMIS & ILOT)',
    universityOrProvider: 'University of British Columbia (UBC)',
    country: 'Canada',
    specificRegion: 'Vancouver / Okanagan, Canada',
    relatedUniversityId: 'uni-ubc',
    applicantType: 'International first-year applicants demonstrating both academic excellence and verified financial need',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct entry from secondary school only; transfer students are ineligible for International Scholars.',
    academicRequirements: 'Strong academic record meeting UBC CS/Science admission prerequisites plus community leadership.',
    languageRequirements: 'IELTS 6.5 (no part < 6.0) or TOEFL iBT 90 (R/L 22, W/S 21).',
    minIelts: 6.5,
    minToefl: 90,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: true,
      coverageLabel: 'Need-Based Full Tuition + Living Support (KMIS/ILOT)',
      coverageDetails: 'Amount is tailored to demonstrated financial need and can cover full tuition plus living costs.',
      explicitExclusions: 'Not automatically full-ride for every recipient; funding is strictly capped to verified need.',
    },
    requiredDocuments: [
      'School or non-profit organization nomination',
      'UBC Admissions application submitted by early November',
      'Detailed family financial need documentation',
      'Personal profile essays & references',
    ],
    nominationRequired: true,
    nominationDetail: 'Requires formal nomination by your high school or an approved non-profit partner organization.',
    postEnrollmentOnly: false,
    applicationDeadline: 'November 15 (early deadline required for International Scholars)',
    scholarshipDeadline: 'November 15 (nomination & scholarship package)',
    separateDeadlineNote: 'Must apply by the November 15 International Scholars deadline — much earlier than standard January admission.',
    renewalConditions: 'Renewable for up to 3 additional years subject to full-time academic standing and continued study permit.',
    officialSourceName: 'UBC Undergraduate Programs and Admissions',
    officialSourceUrl: 'https://you.ubc.ca/financial-planning/scholarships-awards-international-students/international-scholars/',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['SCHOOL_NOMINATION', 'NEED_BASED_VERIFICATION', 'TRANSFER_EXCLUDED', 'SEPARATE_DEADLINE'],
    honestCautionNote:
      'UBC also offers separate partial entrance awards (IMES/OIS), which are partial tuition reductions — do not confuse those with the full need-based International Scholars awards.',
    recommendedPrepDomains: ['IELTS', 'Mathematics', 'Writing'],
  },
  {
    id: 'sch-ca-waterloo-merit',
    name: 'University of Waterloo International Entrance & Faculty of Math Scholarships',
    universityOrProvider: 'University of Waterloo',
    country: 'Canada',
    specificRegion: 'Waterloo, Ontario, Canada',
    relatedUniversityId: 'uni-waterloo',
    applicantType: 'International first-year entrants to Computer Science / Faculty of Mathematics',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'First-year entrance awards; co-op work terms provide paid earnings after enrollment rather than full upfront tuition coverage.',
    academicRequirements: 'High admission average (~95%+ competitive for CS) and strong Euclid / Canadian Senior Math Contest performance.',
    languageRequirements: 'IELTS 6.5 (W/S 6.5, R/L 6.0), TOEFL iBT 90 (W/S 25), or DET 120.',
    minIelts: 6.5,
    minToefl: 90,
    minDet: 120,
    fundingCoverage: {
      coversTuition: false,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Partial Merit Only (CAD $2,000–$40,000 over 4 yrs)',
      coverageDetails: 'Entrance scholarships offset only a fraction of international CS tuition (~CAD $65k–$75k/yr). Co-op wages are earned during work terms.',
      explicitExclusions: 'Does NOT cover full international tuition, housing, travel, or health insurance.',
    },
    requiredDocuments: [
      'OUAC Application & Admission Information Form (AIF)',
      'Separate Faculty of Mathematics Entrance Scholarship application',
      'Euclid Mathematics Contest / CCC participation (strongly recommended)',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'Late January / Early February (OUAC)',
    scholarshipDeadline: 'Mid-February (Faculty of Math Scholarship Application)',
    separateDeadlineNote: 'Faculty of Mathematics scholarship form is separate from OUAC and has a strict February deadline.',
    renewalConditions: 'Multi-year awards require maintaining minimum Faculty of Mathematics average each term.',
    officialSourceName: 'University of Waterloo — Student Awards & Financial Aid',
    officialSourceUrl: 'https://uwaterloo.ca/future-students/financing/scholarships',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['TUITION_ONLY', 'ADMISSION_NOT_FUNDING', 'SEPARATE_DEADLINE', 'TRANSFER_EXCLUDED'],
    honestCautionNote:
      'NOT a fully funded scholarship. International CS tuition at Waterloo is high; entrance awards are partial and co-op earnings only begin after enrollment.',
    recommendedPrepDomains: ['Mathematics', 'IELTS'],
  },

  /* ================================ GERMANY ================================ */
  {
    id: 'sch-de-public-tuition',
    name: 'German Public University €0 Tuition Pathway (e.g., RWTH Aachen / LMU / TU Berlin)',
    universityOrProvider: 'German Public Universities (Non-Baden-Württemberg & Non-TUM Fee Tracks)',
    country: 'Germany',
    specificRegion: 'Germany (Federal States without Non-EU Tuition)',
    relatedUniversityId: 'uni-rwth',
    applicantType: 'International first-year & transfer students with recognized HZB (Abitur equivalent or Studienkolleg)',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary: 'Both first-year and credit-transfer (höheres Fachsemester) pathways exist, subject to strict curriculum module matching.',
    academicRequirements: 'Direct university entrance qualification (Anabin HZB) or Feststellungsprüfung via Studienkolleg.',
    languageRequirements: 'German C1 (TestDaF 4×4 / DSH-2) for German-taught B.Sc. CS, or IELTS 6.5+ for limited English tracks.',
    requiresGerman: true,
    minIelts: 6.5,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Tuition-Free Public Model (Living Costs NOT Covered)',
      coverageDetails: '€0 tuition fees at most German public universities; students pay only ~€150–€350 semester contribution (often includes transit pass).',
      explicitExclusions: 'Living expenses (~€11,904/yr Sperrkonto blocked account), flights, rent, food, and mandatory statutory health insurance (~€125/mo) are self-funded. Note: TUM & Baden-Württemberg universities charge non-EU tuition fees!',
    },
    requiredDocuments: [
      'Recognized secondary diploma (Anabin check / Uni-Assist VPD)',
      'Official German C1 (TestDaF/DSH) or English certificate',
      'Proof of financial resources (Sperrkonto ~€11,904/yr for student visa)',
      'Health insurance proof for enrollment',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'July 15 (Winter Semester) / January 15 (Summer Semester) — check earlier Uni-Assist deadlines',
    scholarshipDeadline: 'No scholarship application needed for €0 public tuition; verify TUM / BW waiver rules separately',
    separateDeadlineNote: 'Uni-Assist VPD processing takes 4–8 weeks BEFORE the university portal deadline.',
    renewalConditions: 'Maintain enrollment and pay semester contribution each term (check state rules on long-term study fees).',
    officialSourceName: 'DAAD — Study in Germany Official Portal',
    officialSourceUrl: 'https://www.study-in-germany.de/en/plan-your-studies/requirements/',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['BLOCKED_ACCOUNT_LIVING', 'TUITION_ONLY', 'ADMISSION_NOT_FUNDING'],
    honestCautionNote:
      '€0 tuition is NOT "fully funded": international non-EU students must prove ~€11,904/yr in a blocked bank account for visa issuance, and TUM (Bavaria) + Baden-Württemberg charge non-EU tuition fees.',
    recommendedPrepDomains: ['German', 'Mathematics'],
  },
  {
    id: 'sch-de-deutschlandstipendium',
    name: 'Deutschlandstipendium (National Merit Scholarship)',
    universityOrProvider: 'Participating German Public Universities (TUM, RWTH, KIT, TU Berlin, etc.)',
    country: 'Germany',
    specificRegion: 'Germany (Nationwide — University Administered)',
    relatedUniversityId: 'uni-tum',
    applicantType: 'Enrolled German and international undergraduate/graduate students with strong academic & civic records',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary: 'Open to first-year and higher-semester students, but selection occurs via the university around or after admission/enrollment.',
    academicRequirements: 'High academic grades, civic engagement, or overcoming personal/social obstacles.',
    languageRequirements: 'Matches enrolled degree program language (German C1 or English B2/C1).',
    requiresGerman: true,
    fundingCoverage: {
      coversTuition: false,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Partial Stipend Only (€300 / month)',
      coverageDetails: 'Provides €300/month (€150 federal government + €150 private sponsors) for at least two semesters.',
      explicitExclusions: 'Does NOT cover full living expenses (~€992+/mo), TUM/BW non-EU tuition fees, travel, or insurance.',
    },
    requiredDocuments: [
      'University enrollment or admission confirmation',
      'Official academic transcripts / Abitur or equivalent grades',
      'CV, motivation statement & proof of extracurricular/social commitment',
    ],
    nominationRequired: false,
    postEnrollmentOnly: true,
    applicationDeadline: 'Varies by university (typically May–September for Winter Semester)',
    scholarshipDeadline: 'Separate university-specific Deutschlandstipendium portal window',
    separateDeadlineNote: 'Each German university runs its own application cycle; cannot be used for initial student visa blocked-account proof.',
    renewalConditions: 'Annual academic performance review by the host university.',
    officialSourceName: 'Federal Ministry of Education and Research (BMBF) — Deutschlandstipendium',
    officialSourceUrl: 'https://www.deutschlandstipendium.de/deutschlandstipendium/de/home/home_node.html',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['POST_ENROLLMENT_ONLY', 'TUITION_ONLY', 'BLOCKED_ACCOUNT_LIVING', 'SEPARATE_DEADLINE'],
    honestCautionNote:
      'Strictly partial (€300/mo) and typically awarded after enrollment. Do NOT count on it for initial visa financial proof or full living costs.',
    recommendedPrepDomains: ['German', 'Mathematics'],
  },
  {
    id: 'sch-de-daad-foundations',
    name: 'German Begabtenförderungswerke & DAAD Scholarships (e.g., Friedrich-Ebert / Heinrich-Böll / DAAD)',
    universityOrProvider: 'DAAD & German Political / Academic Foundations',
    country: 'Germany',
    specificRegion: 'Germany (Federal Foundations)',
    applicantType: 'Enrolled or admitted international students (rules vary strictly by foundation and nationality)',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary: 'Many DAAD undergraduate programs are limited to specific tracks (e.g., German schools abroad); foundations typically require enrollment + strong German (B2/C1).',
    academicRequirements: 'Top academic performance plus documented social, political, or civic engagement aligned with the foundation.',
    languageRequirements: 'Most German foundations require German B2/C1 even for English-taught programs.',
    requiresGerman: true,
    fundingCoverage: {
      coversTuition: false,
      coversLiving: true,
      coversTravel: false,
      coversInsurance: true,
      isTrulyFullFunding: false,
      coverageLabel: 'Monthly Living Stipend (~€934–€992/mo) — Mostly Post-Enrollment',
      coverageDetails: 'Stipend aligned with BAföG maximum rate plus study allowance (~€300/mo) and possible health insurance supplement.',
      explicitExclusions: 'DAAD offers very few full undergraduate scholarships for general international high schoolers; most full DAAD scholarships target Master’s/PhD students.',
    },
    requiredDocuments: [
      'Admission or enrollment at an accredited German university',
      'German language certificate (B2/C1 for most foundations)',
      'Two academic / civic recommendation letters & motivation essay',
    ],
    nominationRequired: false,
    postEnrollmentOnly: true,
    applicationDeadline: 'Foundation-specific (commonly March 1 and September 1)',
    scholarshipDeadline: 'Independent foundation application windows',
    separateDeadlineNote: 'Verify eligibility carefully in the official DAAD Scholarship Database — most undergraduate international applicants are ineligible for general DAAD Master’s tracks.',
    renewalConditions: 'Ongoing academic progress reports and active participation in foundation seminars.',
    officialSourceName: 'DAAD Official Scholarship Database',
    officialSourceUrl: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['POST_ENROLLMENT_ONLY', 'LIMITED_INTERNATIONAL', 'SEPARATE_DEADLINE'],
    honestCautionNote:
      'Many students mistakenly believe DAAD funds all international undergraduates. In reality, DAAD mainly funds graduate/postgrad students; undergraduates must verify exact country/foundation eligibility.',
    recommendedPrepDomains: ['German', 'Writing'],
  },

  /* ================================ CHINA ================================ */
  {
    id: 'sch-cn-csc-type-a',
    name: 'Chinese Government Scholarship (CSC — Type A Bilateral Program)',
    universityOrProvider: 'China Scholarship Council (CSC) via Home Country Embassy / Dispatching Authorities',
    country: 'China',
    specificRegion: 'China (Tsinghua, Peking U, SJTU, Zhejiang U, Fudan, etc.)',
    relatedUniversityId: 'uni-tsinghua',
    applicantType: 'Non-Chinese citizens under age 25 applying for Bachelor’s degrees through home-country bilateral channels',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year undergraduate admission (plus 1-year Chinese preparatory year if required); credit transfers are generally not supported under CSC Type A.',
    academicRequirements: 'High school diploma with strong GPA, CSCA/entrance review or strong math/science grades, and clean health examination.',
    languageRequirements: 'HSK Level 4–5 for Chinese-taught programs (or 1-year preparatory Chinese), or IELTS 6.0–6.5 / TOEFL 80–90+ for English-taught programs.',
    requiresHsk: true,
    minIelts: 6.5,
    minToefl: 85,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: false,
      coversInsurance: true,
      isTrulyFullFunding: true,
      coverageLabel: 'Full CSC Coverage (Tuition + Dorm + 2,500 RMB/mo Stipend + Medical)',
      coverageDetails: 'Full CSC Type A covers tuition waiver, university dormitory (or accommodation subsidy), monthly living stipend (2,500 RMB/mo for undergraduates), and comprehensive medical insurance.',
      explicitExclusions: 'International airfare is NOT covered by CSC (unless separately funded by your home government). Partial CSC awards also exist — verify whether you are nominated for Full vs. Partial!',
    },
    requiredDocuments: [
      'Home country Embassy / Ministry nomination (Type A Agency Number)',
      'CSC Online Application System form + Pre-Admission Letter (if required)',
      'Notarized High School Transcripts & Diploma',
      'Foreigner Physical Examination Form, Non-Criminal Record & Study Plan',
      'HSK or IELTS/TOEFL score report',
    ],
    nominationRequired: true,
    nominationDetail: 'CSC Type A requires nomination by your home country’s Chinese Embassy or designated Ministry of Education.',
    postEnrollmentOnly: false,
    applicationDeadline: 'Typically December to March (varies strictly by home country embassy)',
    scholarshipDeadline: 'Usually January–March (often earlier than university self-funded deadlines)',
    separateDeadlineNote: 'Type A (Embassy) and Type B (University — mostly Master/PhD) have completely different agency numbers, eligibility rules, and deadlines.',
    renewalConditions: 'Mandatory annual CSC review checking grades, attendance, and conduct each spring.',
    officialSourceName: 'Campus China — Official China Scholarship Council (CSC)',
    officialSourceUrl: 'https://www.campuschina.org/scholarships/index.html',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['SCHOOL_NOMINATION', 'TRANSFER_EXCLUDED', 'SEPARATE_DEADLINE', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'Beware of paid agencies claiming guaranteed CSC placement. CSC Type A is strictly administered through official embassies/ministries and CampusChina.org, and Type B rarely covers undergraduate degrees.',
    recommendedPrepDomains: ['HSK', 'Mathematics', 'IELTS'],
  },
  {
    id: 'sch-cn-beijing-gov',
    name: 'Beijing Government Scholarship & Tsinghua / Peking University Tuition Waivers',
    universityOrProvider: 'Beijing Municipal Government / Tsinghua University / Peking University',
    country: 'China',
    specificRegion: 'Beijing, China',
    relatedUniversityId: 'uni-pku',
    applicantType: 'Admitted international undergraduate students at participating Beijing universities',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'First-year undergraduate merit/tuition awards evaluated alongside or after university admission.',
    academicRequirements: 'Competitive admission into Tsinghua, Peking University, or other Beijing universities with strong math & academic profile.',
    languageRequirements: 'HSK 5+ (180–210+ points) for Chinese-taught CS, or strong English score where English tracks apply.',
    requiresHsk: true,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Tuition Waiver Only (Full or 50% Tuition — Excludes Living)',
      coverageDetails: 'Provides full or partial (e.g., 50%) undergraduate tuition waiver for one academic year (renewable upon review).',
      explicitExclusions: 'Does NOT cover dormitory/housing, monthly living stipend, flights, visa fees, or medical insurance.',
    },
    requiredDocuments: [
      'University Undergraduate International Application (Tsinghua/PKU portal)',
      'Beijing Government Scholarship application form',
      'Transcripts, HSK/English scores, recommendation letters & personal statement',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'October – February (Tsinghua / PKU international intake rounds)',
    scholarshipDeadline: 'Concurrent with university application or spring scholarship window',
    separateDeadlineNote: 'Scholarship review is competitive and separate from admission; admission does NOT guarantee tuition waiver.',
    renewalConditions: 'Annual renewal required based on GPA ranking and disciplinary standing.',
    officialSourceName: 'Tsinghua University International Admissions — Scholarships',
    officialSourceUrl: 'https://www.tsinghua.edu.cn/en/Admissions/Undergraduate.htm',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['TUITION_ONLY', 'ADMISSION_NOT_FUNDING', 'TRANSFER_EXCLUDED'],
    honestCautionNote:
      'Tuition-only waiver — NOT fully funded. You must budget separately for Beijing housing, food, flights, and mandatory insurance.',
    recommendedPrepDomains: ['HSK', 'Mathematics', 'Writing'],
  },
  {
    id: 'sch-cn-sjtu-zju',
    name: 'Shanghai Government Scholarship (SGS) & Zhejiang University International Scholarships',
    universityOrProvider: 'Shanghai Jiao Tong University (SJTU) / Zhejiang University (ZJU)',
    country: 'China',
    specificRegion: 'Shanghai & Hangzhou, China',
    relatedUniversityId: 'uni-sjtu',
    applicantType: 'Non-Chinese international undergraduate applicants with high academic standing',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year undergraduate intake (Class A Full vs. Class B Partial tuition tiers).',
    academicRequirements: 'High school transcript, math/physics strength, and university interview or entrance assessment.',
    languageRequirements: 'IELTS 6.0–6.5 / TOEFL 80–90+ for English-taught programs (e.g., SJTU JI / ZJU-UIUC) or HSK 5 for Chinese tracks.',
    minIelts: 6.0,
    minToefl: 80,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Tiered Award (Class B Tuition-Only is Common; Class A Full is Rare)',
      coverageDetails: 'Class A covers tuition, dorm, stipend, and insurance, whereas Class B covers tuition waiver + insurance only.',
      explicitExclusions: 'Most undergraduate recipients receive Class B (partial or tuition-only), leaving living expenses and flights self-funded.',
    },
    requiredDocuments: [
      'University online admission portal application',
      'Separate municipal/university scholarship checkbox & essays',
      'Official transcripts, standardized scores (SAT/IB/A-Level/AP if available) & interview',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'December – March (early round strongly prioritized for scholarships)',
    scholarshipDeadline: 'Early spring (check specific SJTU / ZJU scholarship calendar)',
    separateDeadlineNote: 'Late-round applicants are rarely considered for Class A funding.',
    renewalConditions: 'Annual academic performance review required to keep tuition waiver or stipend.',
    officialSourceName: 'Study in Shanghai / SJTU International Undergraduate Admissions',
    officialSourceUrl: 'https://isc.sjtu.edu.cn/EN/content.aspx?info_lb=41&flag=2',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['TUITION_ONLY', 'ADMISSION_NOT_FUNDING', 'LIMITED_INTERNATIONAL', 'TRANSFER_EXCLUDED'],
    honestCautionNote:
      'Do not assume "Class A Full" coverage — confirm exact award letter terms (Class A vs. Class B tuition-only) before committing.',
    recommendedPrepDomains: ['Mathematics', 'IELTS', 'SAT'],
  },

  /* ================================ USA ================================ */
  {
    id: 'sch-us-mit-need',
    name: 'MIT Need-Based International Financial Aid',
    universityOrProvider: 'Massachusetts Institute of Technology (MIT)',
    country: 'USA',
    specificRegion: 'Cambridge, Massachusetts, USA',
    relatedUniversityId: 'uni-mit',
    applicantType: 'All admitted undergraduate students (need-blind for both domestic & international first-year and transfer applicants)',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary: 'MIT is one of the very few US universities that is need-blind and meets 100% of demonstrated need for international students.',
    academicRequirements: 'Extreme academic rigor (Calculus/STEM excellence), SAT/ACT REQUIRED, and high-impact personal initiative.',
    languageRequirements: 'Strong English proficiency (TOEFL iBT 90–100+, IELTS 7.0+, or DET 120+ recommended for non-native speakers).',
    requiresSatOrAct: true,
    minIelts: 7.0,
    minToefl: 100,
    minDet: 120,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: false,
      coversInsurance: true,
      isTrulyFullFunding: true,
      coverageLabel: '100% Demonstrated Need Met (Conditional on Financial Review)',
      coverageDetails: 'Meets 100% of verified family financial need through grants (no merit scholarships). Families under published income thresholds typically pay $0 tuition.',
      explicitExclusions: 'NOT a merit award; family contribution is determined strictly by MIT Student Financial Services using CSS Profile & verified tax/income documents. Student work expectation applies.',
    },
    requiredDocuments: [
      'MIT Application + SAT/ACT official scores',
      'CSS Profile (College Board)',
      'Parents’ verified income tax returns / income statements translated to English (IDOC)',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'November 1 (EA) / Early January (RD) / March 15 (Transfer)',
    scholarshipDeadline: 'February 15 (Financial Aid documentation deadline for RD)',
    separateDeadlineNote: 'CSS Profile and IDOC financial documents have their own deadline separate from the admissions portal.',
    renewalConditions: 'Re-evaluated annually via updated family financial documentation and satisfactory academic progress.',
    officialSourceName: 'MIT Student Financial Services',
    officialSourceUrl: 'https://sfs.mit.edu/undergraduate-students/apply-for-aid/international/',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['NEED_BASED_VERIFICATION', 'LIMITED_INTERNATIONAL', 'SEPARATE_DEADLINE'],
    honestCautionNote:
      'MIT international acceptance rate is roughly ~1–2%. Financial aid is strictly need-based (zero merit scholarships) and requires complete family financial verification.',
    recommendedPrepDomains: ['SAT', 'Mathematics', 'Writing'],
  },
  {
    id: 'sch-us-stanford-need',
    name: 'Stanford University International Need-Based Financial Aid (Need-Aware)',
    universityOrProvider: 'Stanford University',
    country: 'USA',
    specificRegion: 'Stanford, California, USA',
    relatedUniversityId: 'uni-stanford',
    applicantType: 'International first-year applicants who request financial aid at the time of admission',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'First-year applicants MUST declare financial aid intent during admissions; international students cannot apply for institutional aid later if they did not request it initially, and international transfer aid is extremely limited.',
    academicRequirements: 'Exceptional academic achievement, SAT/ACT required (from 2025–2026 cycle onward), essays, and intellectual vitality.',
    languageRequirements: 'Fluent academic English demonstrated across coursework, essays, and testing.',
    requiresSatOrAct: true,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: true,
      coverageLabel: 'Need-Based Full Need Met If Awarded (Need-Aware Admissions)',
      coverageDetails: 'For international students admitted with financial aid, Stanford meets full demonstrated need.',
      explicitExclusions: 'Stanford is NEED-AWARE for international students (requesting aid affects admission consideration). If you enroll without requesting aid, you CANNOT request Stanford institutional aid in later years.',
    },
    requiredDocuments: [
      'Common Application + Stanford supplement essays',
      'Financial aid request checkbox during initial application',
      'CSS Profile & verified parent income documentation',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'November 1 (REA) / January 5 (RD)',
    scholarshipDeadline: 'November 15 (REA) / February 15 (RD) for CSS Profile',
    separateDeadlineNote: 'Failing to request aid at initial application permanently disqualifies international students from institutional aid during enrollment.',
    renewalConditions: 'Annual financial renewal review + continued full-time standing.',
    officialSourceName: 'Stanford Financial Aid Office — International Applicants',
    officialSourceUrl: 'https://financialaid.stanford.edu/undergrad/apply/international.html',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['NEED_BASED_VERIFICATION', 'TRANSFER_EXCLUDED', 'LIMITED_INTERNATIONAL', 'SEPARATE_DEADLINE'],
    honestCautionNote:
      'Need-aware for international applicants and strictly restricts late aid requests or transfer aid. Never assume admission without aid can be converted to aid later.',
    recommendedPrepDomains: ['SAT', 'Writing', 'Mathematics'],
  },
  {
    id: 'sch-us-public-merit',
    name: 'US Public University Out-of-State / International Merit Aid (e.g., UC Berkeley / Georgia Tech / UIUC)',
    universityOrProvider: 'US State Flagship Public Universities',
    country: 'USA',
    specificRegion: 'California, Georgia, Illinois, USA',
    relatedUniversityId: 'uni-ucb',
    applicantType: 'International first-year & transfer applicants (state-funded need-based aid is restricted to domestic residents)',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary: 'Both first-year and transfer routes exist, but state universities generally offer NO need-based financial aid to non-US citizens.',
    academicRequirements: 'High GPA, strong STEM coursework, and competitive SAT/ACT where required (e.g., Georgia Tech requires SAT/ACT; UCs are test-blind).',
    languageRequirements: 'IELTS 6.5–7.0, TOEFL iBT 80–100+, or DET 115–120+ (verify per campus).',
    minIelts: 6.5,
    minToefl: 80,
    fundingCoverage: {
      coversTuition: false,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Minimal / No International Need-Based Aid (~$55k–$75k+/yr Cost)',
      coverageDetails: 'Public US flagships reserve state/federal aid for US citizens/residents; rare merit awards cover only a small portion of total cost.',
      explicitExclusions: 'No federal Pell/FAFSA grants, no state resident tuition waivers, and no living/travel coverage for international undergraduates.',
    },
    requiredDocuments: [
      'University application & official transcripts',
      'Certification of Finances showing full first-year funds for I-20 visa',
      'External home-country or private scholarship documentation if applicable',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'October – January (campus-dependent)',
    scholarshipDeadline: 'Most do not offer full international aid; external scholarships apply separately',
    separateDeadlineNote: 'Verify financial feasibility BEFORE spending application fees on US public universities if you require substantial financial aid.',
    renewalConditions: 'N/A for standard unfunded international enrollment; external awards follow sponsor rules.',
    officialSourceName: 'UC Berkeley Financial Aid — International Students',
    officialSourceUrl: 'https://financialaid.berkeley.edu/how-aid-works/student-groups/international-students/',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['ADMISSION_NOT_FUNDING', 'TUITION_ONLY', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'CRITICAL WARNING: Admission to US public flagships (UC Berkeley, UIUC, UMich, Georgia Tech) does NOT come with international need-based aid. Expect ~$55k–$75k+/yr unless funded by an external government or private scholarship.',
    recommendedPrepDomains: ['IELTS', 'SAT', 'Mathematics'],
  },

  /* ================================ GLOBAL ================================ */
  {
    id: 'sch-gl-mext',
    name: 'MEXT Japanese Government Undergraduate Scholarship (Embassy Recommendation)',
    universityOrProvider: 'Ministry of Education, Culture, Sports, Science and Technology (MEXT), Japan',
    country: 'Global',
    specificRegion: 'Japan (National Universities — Tokyo, Kyoto, Osaka, etc.)',
    applicantType: 'Non-Japanese citizens (typically aged 17–24) applying via the Japanese Embassy in their home country',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct undergraduate entry (includes 1-year preparatory Japanese & academic year before 4-year university degree); transfer not supported.',
    academicRequirements: 'High school completion + mandatory MEXT written exams (Mathematics, English, Physics/Chemistry, Japanese) and embassy interview.',
    languageRequirements: 'Japanese not strictly required at entry for Natural Sciences track, but intensive 1-year Japanese study is mandatory.',
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: true,
      coversInsurance: false,
      isTrulyFullFunding: true,
      coverageLabel: 'Full Government Coverage (Tuition + ~¥117,000/mo Stipend + Round-Trip Airfare)',
      coverageDetails: 'Covers university entrance/tuition fees, monthly living stipend (~¥117,000/mo), and economy round-trip flights.',
      explicitExclusions: 'National Health Insurance co-pays and personal settlement costs remain the student’s responsibility.',
    },
    requiredDocuments: [
      'Home country Japanese Embassy MEXT application package',
      'Official transcripts, recommendation letter & medical certificate',
      'MEXT written subject examinations (Math B, English, Sciences) & interview',
    ],
    nominationRequired: true,
    nominationDetail: 'Must pass screening, written exams, and interview at the Japanese Embassy/Consulate in your country of nationality.',
    postEnrollmentOnly: false,
    applicationDeadline: 'April – June (nearly 1 year before April departure — verify local Embassy dates)',
    scholarshipDeadline: 'Same as Embassy screening window (typically May)',
    separateDeadlineNote: 'Embassy MEXT deadlines occur in spring — much earlier than US/European autumn university applications.',
    renewalConditions: 'Must pass 1-year preparatory course and maintain required GPA at assigned Japanese national university.',
    officialSourceName: 'Study in Japan (JASSO / MEXT Official)',
    officialSourceUrl: 'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['SCHOOL_NOMINATION', 'TRANSFER_EXCLUDED', 'SEPARATE_DEADLINE', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'Requires passing difficult written mathematics/science entrance examinations administered directly by the Japanese Embassy.',
    recommendedPrepDomains: ['Mathematics', 'English', 'Entrance Exam'],
  },
  {
    id: 'sch-gl-sg-moe',
    name: 'Singapore MOE Tuition Grant & NUS / NTU Science & Technology Undergraduate Scholarship',
    universityOrProvider: 'Singapore Ministry of Education / NUS / NTU',
    country: 'Global',
    specificRegion: 'Singapore (NUS & NTU)',
    relatedUniversityId: 'uni-nus',
    applicantType: 'International undergraduate applicants (S&T Scholarship targets Asian countries; MOE Tuition Grant open to admitted internationals)',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year admission; recipients of MOE Tuition Grant or S&T Scholarship sign a legally binding work bond.',
    academicRequirements: 'Exceptional high school credentials (IB 40+, 4 A* A-Levels, or national Olympiad/top standing).',
    languageRequirements: 'IELTS 6.5 / TOEFL iBT 92–93+ where secondary instruction was not in English.',
    minIelts: 6.5,
    minToefl: 92,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: true,
      coversInsurance: false,
      isTrulyFullFunding: true,
      coverageLabel: 'Full S&T Scholarship (With Mandatory 6-Year Bond) OR Partial MOE Tuition Grant (3-Year Bond)',
      coverageDetails: 'S&T Scholarship covers tuition, S$6,000/yr living allowance, accommodation allowance, and settling-in/flight allowance. MOE Tuition Grant alone subsidizes part of tuition only.',
      explicitExclusions: 'MANDATORY WORK BOND: MOE Tuition Grant requires working in a Singapore entity for 3 years post-graduation; S&T Scholarship carries a 6-year Singapore work bond. Breaking the bond requires liquidated damages repayment.',
    },
    requiredDocuments: [
      'NUS or NTU undergraduate admission application',
      'MOE Tuition Grant indication & Scholarship interview (by invitation)',
      'Two guarantors for the legally binding Tuition Grant / Scholarship bond',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'February – March (NUS/NTU international undergraduate deadlines)',
    scholarshipDeadline: 'Evaluated via admissions application; shortlisted candidates invited to interview',
    separateDeadlineNote: 'Check nationality eligibility for S&T Scholarship (Asian countries) vs. general MOE Tuition Grant.',
    renewalConditions: 'Maintain minimum CAP/GPA (typically 3.5/5.0+) and fulfill post-graduation Singapore employment bond.',
    officialSourceName: 'NUS Office of Admissions — Science & Technology Undergraduate Scholarship',
    officialSourceUrl: 'https://www.nus.edu.sg/oam/scholarships/freshmen-singapore-citizens/science-technology-undergraduate-scholarship',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['ADMISSION_NOT_FUNDING', 'TRANSFER_EXCLUDED', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'Carefully weigh the legally binding 3-year (Tuition Grant) or 6-year (S&T Scholarship) Singapore work bond before accepting. Also distinguish partial MOE Grant from full S&T Scholarship.',
    recommendedPrepDomains: ['Mathematics', 'IELTS'],
  },
  {
    id: 'sch-gl-oxbridge-reach',
    name: 'Reach Oxford Scholarship (Developing Countries) & Cambridge Trust Undergraduate Awards',
    universityOrProvider: 'University of Oxford / Cambridge Commonwealth, European & International Trust',
    country: 'Global',
    specificRegion: 'United Kingdom (Oxford & Cambridge)',
    relatedUniversityId: 'uni-oxford',
    applicantType: 'Admitted international undergraduate offer-holders from eligible low-income / ODA-recipient countries (Reach Oxford)',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year undergraduate entry via UCAS October 15 deadline only; UK universities do not typically accept international CS transfers.',
    academicRequirements: 'Must FIRST secure an academic offer of admission to Oxford/Cambridge (A*A*A / IB 40–42+ + MAT/TMUA admissions test + interviews).',
    languageRequirements: 'IELTS 7.5 (minimum 7.0 per component) or TOEFL iBT 110.',
    minIelts: 7.5,
    minToefl: 110,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: true,
      coversInsurance: false,
      isTrulyFullFunding: true,
      coverageLabel: 'Reach Oxford: Full Tuition + Living + 1 Return Flight/yr (Only ~2–3 Awards/yr!)',
      coverageDetails: 'Reach Oxford covers full international fees, living grant, and one annual return airfare. Cambridge Trust awards vary from partial to full based on need.',
      explicitExclusions: 'Only ~2–3 Reach Oxford scholarships exist across ALL subjects each year, strictly limited to specific ODA countries. Most UK universities offer partial £2k–£10k discounts, NOT full undergraduate funding.',
    },
    requiredDocuments: [
      'UCAS application submitted by October 15',
      'Oxford MAT or Cambridge TMUA admissions test & college interviews',
      'Separate Reach Oxford scholarship application (after holding an offer, ~Feb)',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'October 15 (UCAS strict Oxbridge deadline)',
    scholarshipDeadline: 'Early February (only open after receiving an Oxford offer)',
    separateDeadlineNote: 'You MUST win an Oxford admission offer first, then apply separately for Reach Oxford; receiving an offer does NOT guarantee funding.',
    renewalConditions: 'Satisfactory academic progression across the 3-year BA / 4-year MCompSci degree.',
    officialSourceName: 'University of Oxford — Reach Oxford Scholarships',
    officialSourceUrl: 'https://www.ox.ac.uk/admissions/undergraduate/fees-and-funding/oxford-support/reach-oxford-scholarship',
    sourceType: 'official',
    verificationDate: '2026-02-15',
    applicationCycle: '2026–2027',
    warningCodes: ['ADMISSION_NOT_FUNDING', 'LIMITED_INTERNATIONAL', 'TRANSFER_EXCLUDED', 'SEPARATE_DEADLINE', 'NEED_BASED_VERIFICATION'],
    honestCautionNote:
      'Extremely small global pool (~2–3 Reach Oxford awards/year) and strict nationality list. Treat UK undergraduate full scholarships as exceptionally rare and always verify country eligibility first.',
    recommendedPrepDomains: ['Mathematics', 'Entrance Exam', 'IELTS'],
  },

  /* ========================== EXPANDED USA PROGRAMS ========================== */
  {
    id: 'sch-us-harvard-need',
    name: 'Harvard College Need-Based International Financial Aid',
    universityOrProvider: 'Harvard University',
    country: 'USA',
    specificRegion: 'Cambridge, Massachusetts, USA',
    relatedUniversityId: 'uni-harvard',
    applicantType: 'All admitted international undergraduate students (Need-Blind for all nationalities)',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary:
      'Need-blind admission and 100% demonstrated need met for both first-year and transfer international students (transfer acceptance rate is extremely low).',
    academicRequirements:
      'Extraordinary academic transcript, strongest available secondary rigor, standardized testing (Harvard requires SAT/ACT), essays, and teacher recommendations.',
    languageRequirements:
      'English proficiency demonstrated through academic record, writing, and SAT/ACT; IELTS/TOEFL optional if English is not primary medium.',
    requiresSatOrAct: true,
    fundingTier: 'Fully Funded',
    eligibleCountries: 'All nationalities worldwide (citizenship does not affect admission or aid calculation)',
    degreeLevel: "Undergraduate (Bachelor's — A.B. / S.B.)",
    eligibleSubjects: 'All Harvard College concentrations including Computer Science, Applied Math, and Engineering',
    tuitionCoverageDetail: 'Up to 100% of tuition covered via need-based scholarship grants (zero loans).',
    livingAllowanceDetail: 'Housing, dining, and personal/book budget included in demonstrated need calculation.',
    travelAndOtherSupport: 'Travel allowance and health services fee factored into need-based cost of attendance; student term-time/summer work expectation applies.',
    applicationProcessSummary:
      'Apply to Harvard College via Common App or Coalition App + submit CSS Profile and verified family income/tax documentation to Harvard Financial Aid Office.',
    obligationsSummary:
      'No post-graduation work bond; requires annual financial aid renewal via updated family financial documentation and satisfactory academic progress.',
    deadlineCycleMonth: 1,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: true,
      coversInsurance: true,
      isTrulyFullFunding: true,
      coverageLabel: '100% Demonstrated Need Met (No-Loan Grant Aid; Need-Blind)',
      coverageDetails:
        'Families with verified annual income under Harvard thresholds pay $0 toward tuition, housing, and food; families above thresholds contribute based on audited need.',
      explicitExclusions:
        'Not a merit scholarship; requires full verified family income/asset disclosure. Admission is extraordinarily selective (~3–4% overall, lower for international transfers).',
    },
    requiredDocuments: [
      'Common App or Coalition App + Harvard supplement',
      'Official SAT or ACT score report',
      'Official secondary transcripts + 2 teacher recommendations + counselor report',
      'CSS Profile + translated family income/tax verification',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'Nov 1 (Restrictive Early Action) / Jan 1 (Regular Decision) / Mar 1 (Transfer)',
    scholarshipDeadline: 'Nov 1 (REA) / Feb 1 (RD) for CSS Profile & financial documents',
    separateDeadlineNote: 'CSS Profile and verified financial documentation are evaluated by the Financial Aid Office separately from admission.',
    renewalConditions: 'Annual financial re-application with updated family income records and good academic standing.',
    officialSourceName: 'Harvard College Griffin Financial Aid Office — International Applicants',
    officialSourceUrl: 'https://college.harvard.edu/financial-aid/how-aid-works',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['NEED_BASED_VERIFICATION', 'LIMITED_INTERNATIONAL', 'SEPARATE_DEADLINE'],
    honestCautionNote:
      'Harvard is one of the very few US institutions that is truly need-blind for international applicants, but overall admission odds remain single-digit and aid depends strictly on verified financial need.',
    recommendedPrepDomains: ['SAT', 'Writing', 'Mathematics'],
  },
  {
    id: 'sch-us-princeton-need',
    name: 'Princeton University Need-Based Financial Aid (No-Loan Policy)',
    universityOrProvider: 'Princeton University',
    country: 'USA',
    specificRegion: 'Princeton, New Jersey, USA',
    relatedUniversityId: 'uni-princeton',
    applicantType: 'All admitted international first-year and transfer undergraduates (Need-Blind)',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary:
      'Need-blind admission and 100% demonstrated need met through grants (no loans) for international first-year and transfer students (transfer pool is very small and emphasizes community college/military/non-traditional backgrounds).',
    academicRequirements:
      'Exceptional secondary academic record, rigorous math/science preparation, essays, graded written paper, and recommendations.',
    languageRequirements:
      'TOEFL iBT, IELTS, or Duolingo English Test required if English is not native language and secondary school instruction was not primarily in English.',
    minIelts: 7.0,
    minToefl: 100,
    minDet: 130,
    fundingTier: 'Fully Funded',
    eligibleCountries: 'All nationalities worldwide (need-blind regardless of citizenship)',
    degreeLevel: "Undergraduate (A.B. or B.S.E. including Computer Science)",
    eligibleSubjects: 'All undergraduate departments (A.B. and B.S.E. Computer Science)',
    tuitionCoverageDetail: 'Up to 100% of tuition covered via institutional grant aid (zero student loans).',
    livingAllowanceDetail: 'Full room, board, and residential college fees covered according to demonstrated financial need.',
    travelAndOtherSupport: 'Books, personal expenses, and travel allowance factored into demonstrated financial need; campus job expectation typically included.',
    applicationProcessSummary:
      'Submit Princeton admission application + Princeton Financial Aid Application (PFAA) with verified family tax/income documentation directly to Princeton.',
    obligationsSummary:
      'No service bond; annual renewal requires re-submitting family income verification and maintaining satisfactory academic progress.',
    deadlineCycleMonth: 1,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: true,
      coversInsurance: true,
      isTrulyFullFunding: true,
      coverageLabel: '100% Demonstrated Need Met (No-Loan Grants; Need-Blind)',
      coverageDetails:
        'Princeton meets 100% of verified demonstrated financial need exclusively with grants that do not need to be repaid.',
      explicitExclusions:
        'No merit-based scholarships are offered; families must complete full income/asset verification via PFAA. Admission is extremely selective.',
    },
    requiredDocuments: [
      'Common App + Princeton supplemental essays + graded written paper',
      'Official transcripts + school report + 2 academic teacher recommendations',
      'Princeton Financial Aid Application (PFAA) + translated family income/tax statements',
      'English proficiency score (TOEFL / IELTS / DET) if applicable',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'Nov 1 (Single-Choice Early Action) / Jan 1 (Regular Decision) / Mar 1 (Transfer)',
    scholarshipDeadline: 'Nov 9 (SCEA) / Feb 1 (RD) for PFAA financial documentation',
    separateDeadlineNote: 'Princeton uses its own Princeton Financial Aid Application (PFAA) rather than CSS Profile.',
    renewalConditions: 'Annual PFAA re-verification and satisfactory academic progression.',
    officialSourceName: 'Princeton University Undergraduate Financial Aid',
    officialSourceUrl: 'https://admission.princeton.edu/cost-aid',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['NEED_BASED_VERIFICATION', 'LIMITED_INTERNATIONAL', 'SEPARATE_DEADLINE'],
    honestCautionNote:
      'Princeton offers one of the strongest need-based packages globally, including for international applicants, but offers zero merit awards and admits under ~4–5% of applicants.',
    recommendedPrepDomains: ['SAT', 'Writing', 'Mathematics', 'IELTS'],
  },
  {
    id: 'sch-us-yale-need',
    name: 'Yale University Need-Based International Financial Aid',
    universityOrProvider: 'Yale University',
    country: 'USA',
    specificRegion: 'New Haven, Connecticut, USA',
    relatedUniversityId: 'uni-yale',
    applicantType: 'All admitted international first-year and transfer undergraduates (Need-Blind)',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary:
      'Need-blind admission and 100% demonstrated need met without loans for all international citizens (first-year and transfer).',
    academicRequirements:
      'Top academic achievement, rigorous curriculum, test-flexible standardized score (SAT, ACT, AP, or IB required under Yale test-flexible policy), essays, and recommendations.',
    languageRequirements:
      'Recommended IELTS 7.0+, TOEFL iBT 100+, or Duolingo English Test 120+ if English is not primary language of instruction.',
    minIelts: 7.0,
    minToefl: 100,
    minDet: 120,
    requiresSatOrAct: true,
    fundingTier: 'Fully Funded',
    eligibleCountries: 'All nationalities worldwide (need-blind for international applicants)',
    degreeLevel: "Undergraduate (B.A. / B.S.)",
    eligibleSubjects: 'All Yale College majors including Computer Science, CS & Economics, and CS & Math',
    tuitionCoverageDetail: 'Up to 100% of tuition covered via Yale Scholarship grants (no loans required).',
    livingAllowanceDetail: 'Housing, meal plan, and residential college expenses included in demonstrated need award.',
    travelAndOtherSupport: 'Books, travel allowance, and hospitalization/health coverage included for high-need international students.',
    applicationProcessSummary:
      'Submit Common App / Coalition App + Yale supplement, then complete CSS Profile and upload signed family tax/income documentation via IDOC/Yale portal.',
    obligationsSummary:
      'No post-graduation bond; requires annual financial aid renewal and satisfactory academic standing.',
    deadlineCycleMonth: 1,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: true,
      coversInsurance: true,
      isTrulyFullFunding: true,
      coverageLabel: '100% Demonstrated Need Met (No-Loan Grants; Need-Blind)',
      coverageDetails:
        'Yale meets 100% of demonstrated need with need-based grants for admitted international students regardless of nationality.',
      explicitExclusions:
        'No merit scholarships; requires audited financial documentation and student effort expectation (campus employment).',
    },
    requiredDocuments: [
      'Common App / Coalition App + Yale essays',
      'Standardized test score under Yale Test-Flexible policy (SAT/ACT/AP/IB)',
      'Transcripts + counselor report + 2 teacher evaluations',
      'CSS Profile + family tax/income verification',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'Nov 1 (SCEA) / Jan 2 (Regular Decision) / Mar 1 (Transfer)',
    scholarshipDeadline: 'Nov 15 (SCEA) / Mar 1 (RD) for financial aid materials',
    separateDeadlineNote: 'Financial aid verification uses CSS Profile + official income records on a separate checklist.',
    renewalConditions: 'Annual financial review and satisfactory academic standing across 8 terms.',
    officialSourceName: 'Yale Office of Undergraduate Financial Aid — International Students',
    officialSourceUrl: 'https://finaid.yale.edu/affordability-yale/international-students',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['NEED_BASED_VERIFICATION', 'LIMITED_INTERNATIONAL', 'SEPARATE_DEADLINE'],
    honestCautionNote:
      'Yale is need-blind for international applicants and meets 100% of demonstrated need, but admission is intensely selective and requires verified financial need.',
    recommendedPrepDomains: ['SAT', 'Writing', 'Mathematics', 'IELTS'],
  },
  {
    id: 'sch-us-vanderbilt-merit',
    name: 'Cornelius Vanderbilt Scholarship (Full-Tuition Merit Award)',
    universityOrProvider: 'Vanderbilt University',
    country: 'USA',
    specificRegion: 'Nashville, Tennessee, USA',
    relatedUniversityId: 'uni-vanderbilt',
    applicantType: 'First-year undergraduate applicants including international citizens (separate merit application)',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary:
      'First-year entry only via separate MyAppVU merit scholarship application due December 1; transfer applicants are not eligible.',
    academicRequirements:
      'Extraordinary academic achievement, intellectual leadership, and impact across school and community.',
    languageRequirements:
      'TOEFL iBT 100+, IELTS 7.0+, or Duolingo English Test 130+ for non-native English applicants.',
    minIelts: 7.0,
    minToefl: 100,
    minDet: 130,
    fundingTier: 'Tuition-Only',
    eligibleCountries: 'All nationalities (US and international first-year applicants)',
    degreeLevel: "Undergraduate (Bachelor's)",
    eligibleSubjects: 'All 4 undergraduate schools including School of Engineering (Computer Science)',
    tuitionCoverageDetail: '100% full undergraduate tuition for 4 years (8 semesters).',
    livingAllowanceDetail: 'Does NOT automatically cover room, board, or living costs (additional need-based aid may be requested separately).',
    travelAndOtherSupport: 'Includes a one-time summer stipend for an immersive research/study experience after sophomore or junior year; flights and insurance excluded.',
    applicationProcessSummary:
      'Submit Vanderbilt admission application first, activate MyAppVU portal, and submit the separate Cornelius Vanderbilt Scholarship essay application by December 1.',
    obligationsSummary:
      'Must maintain minimum 3.0 cumulative GPA and good standing at Vanderbilt for renewal; no post-graduation work bond.',
    deadlineCycleMonth: 12,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Tuition-Only Merit + One-Time Summer Stipend (Living Costs Separate)',
      coverageDetails:
        'Covers full undergraduate tuition for four years plus a one-time summer research/immersion stipend.',
      explicitExclusions:
        'Room, dining, health insurance, books, and airfare (~$24,000+/yr) are NOT included unless supplemented by separate need-based aid (note: Vanderbilt is need-aware for international aid).',
    },
    requiredDocuments: [
      'Vanderbilt Common App / Coalition App submitted before Dec 1',
      'Separate Cornelius Vanderbilt Scholarship essay via MyAppVU portal',
      'Official transcripts, recommendations, and English proficiency score',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'Nov 1 (ED I) / Jan 1 (ED II & RD) — must submit early enough to meet Dec 1 scholarship deadline',
    scholarshipDeadline: 'December 1 (strict separate MyAppVU scholarship deadline)',
    separateDeadlineNote: 'Even Regular Decision applicants MUST submit their admission application early enough to submit the Dec 1 merit scholarship application.',
    renewalConditions: 'Maintain minimum 3.0 GPA and full-time enrollment.',
    officialSourceName: 'Vanderbilt University — Cornelius Vanderbilt Scholarship',
    officialSourceUrl: 'https://www.vanderbilt.edu/scholarships/signature-scholarships.php',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['TUITION_ONLY', 'SEPARATE_DEADLINE', 'TRANSFER_EXCLUDED', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'Full tuition does NOT equal full funding: housing, dining, health insurance, and flights remain significant annual costs unless additional financial aid is awarded.',
    recommendedPrepDomains: ['SAT', 'Writing', 'IELTS'],
  },

  /* ======================== EXPANDED CANADA PROGRAMS ======================== */
  {
    id: 'sch-ca-mcgill-major',
    name: 'McGill University Major Entrance Scholarships',
    universityOrProvider: 'McGill University',
    country: 'Canada',
    specificRegion: 'Montreal, Quebec, Canada',
    relatedUniversityId: 'uni-mcgill',
    applicantType: 'First-year undergraduate entrants (domestic and international) entering directly from secondary school',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year undergraduate admission only; university transfer students are not eligible for entrance scholarships.',
    academicRequirements:
      'Exceptional high school grades (typically 95%+ / IB 39–42+ / A*A*A equivalent) plus demonstrated leadership and community involvement.',
    languageRequirements: 'IELTS 6.5 (no band below 6.0), TOEFL iBT 90 (21+ per section), or equivalent.',
    minIelts: 6.5,
    minToefl: 90,
    fundingTier: 'Partially Funded',
    eligibleCountries: 'All nationalities entering directly from high school',
    degreeLevel: "Undergraduate (Bachelor's)",
    eligibleSubjects: 'All undergraduate faculties including Faculty of Science & Faculty of Engineering (Computer Science)',
    tuitionCoverageDetail: 'Partial tuition offset: CAD $3,000 to CAD $12,000 per year (renewable up to 4 years) against CAD $45,000–$65,000+/yr international tuition.',
    livingAllowanceDetail: 'Not covered — students must fund full Montreal housing, food, and living expenses.',
    travelAndOtherSupport: 'Flights, Quebec CAQ/study permit fees, and mandatory international health insurance are not covered.',
    applicationProcessSummary:
      'Apply for McGill undergraduate admission, then submit the separate Major Entrance Scholarship application with referee letter and activity summary in Minerva portal.',
    obligationsSummary:
      'Renewable for up to 3–4 years by maintaining a minimum 3.70 CGPA at McGill (verify current faculty threshold).',
    deadlineCycleMonth: 1,
    fundingCoverage: {
      coversTuition: false,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Partial Merit Award (CAD $3,000–$12,000/yr; Does NOT Cover Full Tuition)',
      coverageDetails:
        'Renewable merit scholarship offsetting a portion of annual tuition (typically CAD $3k–$12k/yr).',
      explicitExclusions:
        'Leaves CAD $40,000–$60,000+/yr in remaining international tuition, living expenses, and insurance uncovered. Separate Entrance Bursary Program exists for demonstrated need but rarely covers full international cost.',
    },
    requiredDocuments: [
      'McGill undergraduate admission application',
      'Separate Major Entrance Scholarship application (Minerva)',
      'Official transcripts + school referee letter + leadership list',
      'English proficiency test report',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'January 15 (standard international admission deadline)',
    scholarshipDeadline: 'January 22 (typically 1 week after admission deadline — verify Minerva exact date)',
    separateDeadlineNote: 'Major Entrance Scholarships require a separate application shortly after submitting the admission form.',
    renewalConditions: 'Maintain full-time enrollment and high standing (typically 3.70 GPA) annually.',
    officialSourceName: 'McGill Scholarships and Student Aid — Entrance Scholarships',
    officialSourceUrl: 'https://www.mcgill.ca/studentaid/scholarships-aid/future-undergrads/entrance-scholarships',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['TUITION_ONLY', 'ADMISSION_NOT_FUNDING', 'SEPARATE_DEADLINE', 'TRANSFER_EXCLUDED'],
    honestCautionNote:
      'Even the top CAD $12,000/yr McGill Major Entrance Scholarship covers only a fraction of international tuition + Montreal living costs. Do not treat it as full funding.',
    recommendedPrepDomains: ['Mathematics', 'IELTS', 'Writing'],
  },
  {
    id: 'sch-ca-ualberta-intl',
    name: "University of Alberta International Admission & President's International Distinction Scholarships",
    universityOrProvider: 'University of Alberta',
    country: 'Canada',
    specificRegion: 'Edmonton, Alberta, Canada',
    relatedUniversityId: 'uni-ualberta',
    applicantType: 'International first-year undergraduate applicants entering on a Canadian study permit',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct high-school entry to first-year undergraduate degree; transfer students have separate, smaller transfer awards.',
    academicRequirements:
      'Superior admission average (typically 90–95%+ equivalent) and strong leadership for application-based distinction awards.',
    languageRequirements: 'IELTS 6.5 (no band below 6.0), TOEFL iBT 90 (21+ per band), or Duolingo English Test 120+ (no subscore below 100).',
    minIelts: 6.5,
    minToefl: 90,
    minDet: 120,
    fundingTier: 'Partially Funded',
    eligibleCountries: 'All international nationalities requiring a Canadian study permit',
    degreeLevel: "Undergraduate (Bachelor's)",
    eligibleSubjects: 'All undergraduate faculties including Computing Science (BSc) and Computer Engineering',
    tuitionCoverageDetail:
      "Automatic International Admission Scholarship (up to CAD $5,000) or application-based President's International Distinction Scholarship (up to CAD $120,000 over 4 years = CAD $30,000/yr for ~25 top recipients).",
    livingAllowanceDetail: 'Not separately funded; even the top CAD $30,000/yr award does not cover full international tuition (~CAD $34k–$42k/yr) + Edmonton living costs (~CAD $15k–$18k/yr).',
    travelAndOtherSupport: 'Airfare, study permit fees, and living costs are excluded.',
    applicationProcessSummary:
      'Apply for U of Alberta undergraduate admission first, then complete the application-based scholarship form in the Awards portal by the January deadline.',
    obligationsSummary:
      'Multi-year distinction awards require maintaining satisfactory academic GPA and full-time enrollment each year.',
    deadlineCycleMonth: 1,
    fundingCoverage: {
      coversTuition: false,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Partial Merit (CAD $5,000 Automatic to CAD $120,000 / 4 yrs Competitive)',
      coverageDetails:
        'Ranges from CAD $5,000 entrance awards up to CAD $120,000 over 4 years (CAD $30,000/yr) for a very small number of top international leaders.',
      explicitExclusions:
        'Even the highest distinction tier leaves remaining tuition differential, housing, food, flights, and insurance uncovered.',
    },
    requiredDocuments: [
      'University of Alberta admission application + official transcripts',
      'Separate application-based scholarship form (leadership & community essays)',
      'English proficiency report (IELTS / TOEFL / DET)',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'March 1 (general admission; must apply by early January for major scholarships)',
    scholarshipDeadline: 'January 10 (application-based international entrance scholarships)',
    separateDeadlineNote: 'Must apply for admission early enough to access the Awards portal before the January scholarship deadline.',
    renewalConditions: 'Full-time course load and minimum annual GPA (verify exact annual scholarship letter).',
    officialSourceName: 'University of Alberta — International Undergraduate Scholarships',
    officialSourceUrl: 'https://www.ualberta.ca/admissions/international/tuition-and-scholarships/scholarships-and-awards/index.html',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['TUITION_ONLY', 'SEPARATE_DEADLINE', 'TRANSFER_EXCLUDED', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'The headline "CAD $120,000" figure is divided across 4 years (CAD $30k/yr) and awarded to roughly 25 students globally; budget carefully for remaining tuition + living costs.',
    recommendedPrepDomains: ['Mathematics', 'IELTS', 'DET'],
  },

  /* ======================== EXPANDED GERMANY PROGRAMS ======================== */
  {
    id: 'sch-de-tum-intl',
    name: 'TUM Scholarship for International Students & Non-EU Tuition Fee Waiver',
    universityOrProvider: 'Technical University of Munich (TUM)',
    country: 'Germany',
    specificRegion: 'Munich, Bavaria, Germany',
    relatedUniversityId: 'uni-tum',
    applicantType: 'Non-EU international students enrolled or admitted to TUM degree programs',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary:
      'TUM introduced non-EU tuition fees (€2,000–€3,000/semester for Bachelor programs). Tuition fee waivers can be requested upon admission/enrollment; the TUM International Scholarship is post-enrollment only.',
    academicRequirements:
      'Admission to TUM (HZB recognition / Studienkolleg / university equivalency) + strong academic performance and documented financial need.',
    languageRequirements:
      'German C1 (TestDaF 4×4 / DSH-2) for German-taught Informatics B.Sc., or IELTS 6.5+ / TOEFL 88+ for English-taught Information Engineering B.Sc.',
    minIelts: 6.5,
    minToefl: 88,
    requiresGerman: true,
    fundingTier: 'Other Support',
    eligibleCountries: 'Non-EU / EEA international students admitted or enrolled at TUM',
    degreeLevel: "Undergraduate & Master's (B.Sc. / M.Sc.)",
    eligibleSubjects: 'All TUM degree programs including Informatics (CS) and Information Engineering',
    tuitionCoverageDetail:
      'Separate TUM Tuition Fee Waiver may waive €2,000–€3,000/semester non-EU tuition for eligible low-income / high-merit applicants (competitive, not automatic).',
    livingAllowanceDetail:
      'TUM Scholarship for International Students provides only a one-time €500–€1,800 semester grant after enrollment — does NOT cover Munich living costs (~€1,100–€1,300/month).',
    travelAndOtherSupport: 'No airfare, visa blocked account, or health insurance support.',
    applicationProcessSummary:
      'Apply to TUM via TUMonline; submit separate tuition waiver application with income proof if admitted, and apply for the semester scholarship only after completing at least 1 semester at TUM.',
    obligationsSummary:
      'You must still prove German student visa living funds (~€11,904/yr blocked account) independently before arrival.',
    deadlineCycleMonth: 7,
    fundingCoverage: {
      coversTuition: false,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Tuition Waiver (Competitive) + €500–€1,800 Post-Enrollment Grant',
      coverageDetails:
        'Combines an optional need/merit tuition fee waiver for TUM non-EU fees with a small one-time post-enrollment grant (€500–€1,800).',
      explicitExclusions:
        'Does NOT cover Munich rent, food, health insurance (~€130/mo), semester contribution, flights, or the ~€11,904/yr German visa blocked account.',
    },
    requiredDocuments: [
      'TUM admission / enrollment verification & VPD (uni-assist)',
      'Verified family income / financial hardship documentation (for tuition waiver)',
      'Transcript of records at TUM (required for the post-enrollment semester grant)',
    ],
    nominationRequired: false,
    postEnrollmentOnly: true,
    applicationDeadline: 'July 15 (Winter Semester Bachelor admission)',
    scholarshipDeadline: 'Separate waiver deadline after admission; semester grant opens mid-semester for enrolled students',
    separateDeadlineNote: 'Tuition waiver and post-enrollment scholarship are completely separate processes with different deadlines.',
    renewalConditions: 'Waivers and semester grants must be re-verified or re-applied per TUM rules.',
    officialSourceName: 'Technical University of Munich — Scholarships & Tuition Fee Waivers',
    officialSourceUrl: 'https://www.tum.de/en/studies/fees-and-financial-aid/scholarships',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['POST_ENROLLMENT_ONLY', 'BLOCKED_ACCOUNT_LIVING', 'ADMISSION_NOT_FUNDING', 'SEPARATE_DEADLINE'],
    honestCautionNote:
      'Unlike most German public universities, TUM charges €2,000–€3,000/semester tuition to non-EU Bachelor students. Verify waiver eligibility AND prepare full Munich living funds (~€11,904+/yr).',
    recommendedPrepDomains: ['German', 'Mathematics', 'IELTS'],
  },
  {
    id: 'sch-de-kit-bw-waiver',
    name: 'Baden-Württemberg Non-EU Tuition Exemption & KIT Support Pathway',
    universityOrProvider: 'Karlsruhe Institute of Technology (KIT) / State of Baden-Württemberg',
    country: 'Germany',
    specificRegion: 'Karlsruhe, Baden-Württemberg, Germany',
    relatedUniversityId: 'uni-kit',
    applicantType: 'Non-EU international students applying to public universities in Baden-Württemberg (e.g., KIT)',
    firstYearEligible: true,
    transferEligible: true,
    entryRouteSummary:
      'Public universities in Baden-Württemberg charge €1,500/semester to non-EU citizens; narrow statutory exemptions and limited university hardship waivers exist alongside €300/mo Deutschlandstipendium.',
    academicRequirements:
      'German HZB equivalence (e.g., completed Ethiopian freshman university year or Studienkolleg) + German C1 (DSH-2 / TestDaF 4×4) for Informatik B.Sc.',
    languageRequirements: 'German C1 (DSH-2 or TestDaF 4×4) required for KIT Informatik B.Sc.',
    requiresGerman: true,
    fundingTier: 'Other Support',
    eligibleCountries: 'Non-EU citizens (statutory exemptions apply to specific residency/asylum/exchange categories; limited merit/hardship waivers)',
    degreeLevel: "Undergraduate & Master's",
    eligibleSubjects: 'Informatics (CS), Engineering, Natural Sciences at KIT',
    tuitionCoverageDetail:
      'Standard non-EU tuition is €1,500/semester (~€3,000/yr) + ~€175 semester fee; narrow waivers apply only if you meet specific statutory or university exemption rules.',
    livingAllowanceDetail: 'No pre-arrival living stipend; post-enrollment Deutschlandstipendium (€300/month) is competitive and partial.',
    travelAndOtherSupport: 'Flights, health insurance, and visa blocked account are not covered.',
    applicationProcessSummary:
      'Apply to KIT by July 15 (Winter Semester); submit any statutory exemption form during enrollment; apply separately for Deutschlandstipendium once enrolled.',
    obligationsSummary:
      'Must fund German blocked account (~€11,904/yr) and verify whether €1,500/semester tuition applies to your residency category.',
    deadlineCycleMonth: 7,
    fundingCoverage: {
      coversTuition: false,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Low-Fee Public Pathway (€1,500/sem Non-EU) + Narrow Exemption Rules',
      coverageDetails:
        'Clarifies actual Baden-Württemberg state tuition (€1,500/semester for non-EU students) versus €0-tuition German states like NRW (RWTH) or Berlin (TU Berlin).',
      explicitExclusions:
        'Not a scholarship grant; non-EU students must budget €3,000/yr tuition + ~€11,904/yr living costs unless granted a specific statutory exemption.',
    },
    requiredDocuments: [
      'Secondary & university transcripts evaluated for HZB recognition',
      'German C1 proficiency certificate (TestDaF / DSH-2)',
      'Statutory exemption proof (only if qualifying under state law)',
      'Blocked account proof (~€11,904/yr) for German student visa',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'July 15 (Winter Semester) / January 15 (Summer Semester)',
    scholarshipDeadline: 'Exemption forms due at enrollment; KIT Deutschlandstipendium opens annually post-enrollment',
    separateDeadlineNote: 'Compare KIT (€1,500/sem non-EU fee) with RWTH Aachen / Saarland / TU Berlin (€0 tuition) before budgeting.',
    renewalConditions: 'Statutory exemptions verified each semester; Deutschlandstipendium reviewed annually.',
    officialSourceName: 'KIT International Students Office — Tuition Fees & Exemptions',
    officialSourceUrl: 'https://www.intl.kit.edu/istudies/12500.php',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['BLOCKED_ACCOUNT_LIVING', 'ADMISSION_NOT_FUNDING', 'TUITION_ONLY'],
    honestCautionNote:
      'Many students mistakenly assume all German public universities have €0 tuition. Baden-Württemberg (KIT) charges €1,500/semester for non-EU students plus full living costs.',
    recommendedPrepDomains: ['German', 'Mathematics'],
  },

  /* ========================= EXPANDED CHINA PROGRAMS ========================= */
  {
    id: 'sch-cn-ustc-fellowship',
    name: 'USTC Fellowship (Undergraduate International Scholarship Levels A & B)',
    universityOrProvider: 'University of Science and Technology of China (USTC)',
    country: 'China',
    specificRegion: 'Hefei, Anhui, China',
    relatedUniversityId: 'uni-ustc',
    applicantType: 'Non-Chinese international high school graduates under age 30 applying for undergraduate study at USTC',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year undergraduate admission to USTC; transfer students are generally excluded from freshman fellowship tiers.',
    academicRequirements:
      'Strong mathematics and physics background, high school diploma/transcripts, and USTC online interview/evaluation.',
    languageRequirements:
      'HSK 5+ required for Chinese-taught undergraduate programs (most USTC undergraduate CS/STEM tracks are Chinese-taught).',
    requiresHsk: true,
    fundingTier: 'Partially Funded',
    eligibleCountries: 'Non-Chinese citizens in good health worldwide',
    degreeLevel: "Undergraduate (Bachelor's — 4 years)",
    eligibleSubjects: 'Computer Science, Mathematics, Physics, Engineering, and Natural Sciences at USTC',
    tuitionCoverageDetail: 'Level A and Level B both include a full undergraduate tuition waiver.',
    livingAllowanceDetail:
      'Level A includes free university dormitory (or housing subsidy) + 2,500 RMB/month stipend; Level B covers TUITION ONLY (no stipend or free housing).',
    travelAndOtherSupport: 'Level A includes comprehensive medical insurance in China; international airfare is NOT covered.',
    applicationProcessSummary:
      'Apply online directly through the USTC International Application Portal and select USTC Fellowship (Level A or B) inside the application.',
    obligationsSummary:
      'Must pass annual USTC Fellowship review (academic standing, attendance, and conduct) to retain funding for the next academic year.',
    deadlineCycleMonth: 3,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: false,
      coversInsurance: true,
      isTrulyFullFunding: false,
      coverageLabel: 'Tiered: Level A (Full Tuition + Dorm + 2,500 RMB/mo) vs. Level B (Tuition-Only)',
      coverageDetails:
        'Level A covers tuition, campus housing, medical insurance, and 2,500 RMB/month stipend; Level B waives tuition only without living support.',
      explicitExclusions:
        'International airfare is never covered; applicants admitted under Level B must fund housing, food, and insurance independently. Level A seats are highly competitive.',
    },
    requiredDocuments: [
      'USTC Online Application Form + passport copy',
      'Notarized high school diploma & full transcripts (especially Math/Physics)',
      'HSK 5 certificate (for Chinese-taught undergraduate programs)',
      '2 recommendation letters + Foreigner Physical Examination Form + study plan',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'March 31 (typical annual deadline — verify USTC ISA portal)',
    scholarshipDeadline: 'March 31 (submitted alongside admission in USTC portal)',
    separateDeadlineNote: 'Select USTC Fellowship within the USTC application before the March deadline; late admission rounds may have reduced scholarship slots.',
    renewalConditions: 'Annual academic performance and behavioral review conducted by USTC.',
    officialSourceName: 'USTC International College — Undergraduate Admissions & Fellowship',
    officialSourceUrl: 'https://isa.ustc.edu.cn/xs/login_scho.asp',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['ADMISSION_NOT_FUNDING', 'TRANSFER_EXCLUDED', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'Confirm whether an offer grants USTC Fellowship Level A (tuition + dorm + stipend) or Level B (tuition-only), and note that most undergraduate CS courses at USTC require HSK 5 Chinese proficiency.',
    recommendedPrepDomains: ['HSK', 'Mathematics'],
  },
  {
    id: 'sch-cn-nju-jasmine',
    name: 'Nanjing University & Jiangsu Government Jasmine Scholarship',
    universityOrProvider: 'Nanjing University / Jiangsu Provincial Department of Education',
    country: 'China',
    specificRegion: 'Nanjing, Jiangsu, China',
    relatedUniversityId: 'uni-nju',
    applicantType: 'Non-Chinese international undergraduate applicants admitted to Nanjing University or Jiangsu universities',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year undergraduate entrants; separate provincial and university-level tiers.',
    academicRequirements:
      'Strong high school GPA, mathematics readiness, and admission to Nanjing University.',
    languageRequirements:
      'HSK 4–5+ (180+ score) for Chinese-taught undergraduate CS; IELTS 6.0+ / TOEFL 80+ where English tracks exist.',
    minIelts: 6.0,
    minToefl: 80,
    requiresHsk: true,
    fundingTier: 'Partially Funded',
    eligibleCountries: 'Non-Chinese international students worldwide',
    degreeLevel: "Undergraduate (Bachelor's)",
    eligibleSubjects: 'Computer Science, Software Engineering, AI, and general undergraduate faculties at NJU',
    tuitionCoverageDetail:
      'Jasmine Partial Scholarship provides a one-time or annual RMB 20,000–30,000 grant; Full Jasmine Scholarship (very limited) covers tuition + dorm + ~1,500 RMB/mo stipend.',
    livingAllowanceDetail: 'Partial tier does NOT cover full living costs; Full tier stipend (~1,500 RMB/mo) covers basic campus living only.',
    travelAndOtherSupport: 'International flights are excluded; medical insurance included only in Full Jasmine tier.',
    applicationProcessSummary:
      'Apply to Nanjing University International Admissions portal and submit the separate Study in Jiangsu Jasmine Scholarship portal form within the spring window.',
    obligationsSummary:
      'Annual academic review required for multi-year awards; partial awards often apply only to Year 1 unless renewed.',
    deadlineCycleMonth: 4,
    fundingCoverage: {
      coversTuition: false,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Mostly Partial (RMB 20k–30k Grant) · Limited Full Tier',
      coverageDetails:
        'Most undergraduate recipients receive a partial RMB 20,000–30,000 grant applied toward tuition/expenses; full scholarships are highly limited.',
      explicitExclusions:
        'International airfare excluded; partial awards do not cover multi-year housing, food, or full tuition.',
    },
    requiredDocuments: [
      'Nanjing University admission application & pre-admission notice',
      'Study in Jiangsu Jasmine Scholarship online application',
      'Notarized high school transcripts, diploma, HSK/English score, recommendation letters',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'March – April (verify Nanjing University International School calendar)',
    scholarshipDeadline: 'April – May (Jasmine provincial portal deadline)',
    separateDeadlineNote: 'Requires both university admission application and separate Jiangsu Jasmine portal submission.',
    renewalConditions: 'Annual academic performance review; partial awards may be one-year non-renewable.',
    officialSourceName: 'Nanjing University Institute for International Students',
    officialSourceUrl: 'https://hwxy.nju.edu.cn/English/Admissions/Scholarships/index.html',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['ADMISSION_NOT_FUNDING', 'TUITION_ONLY', 'SEPARATE_DEADLINE', 'TRANSFER_EXCLUDED'],
    honestCautionNote:
      'Most provincial Jasmine awards for undergraduates are partial 1-year grants rather than 4-year full funding. Always verify the exact tier and duration on your official admission letter.',
    recommendedPrepDomains: ['HSK', 'Mathematics', 'IELTS'],
  },

  /* ======================== EXPANDED GLOBAL PROGRAMS ======================== */
  {
    id: 'sch-gl-kaist-intl',
    name: 'KAIST International Undergraduate Scholarship (South Korea)',
    universityOrProvider: 'Korea Advanced Institute of Science and Technology (KAIST)',
    country: 'Global',
    specificRegion: 'Daejeon, South Korea',
    relatedUniversityId: 'uni-kaist',
    applicantType: 'Admitted international undergraduate students (non-Korean citizenship)',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year undergraduate admission to KAIST (Early, Regular, or Late tracks); transfer international seats are extremely limited.',
    academicRequirements:
      'Strong STEM high school profile (Math, Physics, Chemistry/CS), school profile, teacher recommendation, and strong standardized test scores (SAT/ACT/AP/IB strongly recommended).',
    languageRequirements:
      'English-taught curriculum! IELTS 6.5+, TOEFL iBT 83+, or equivalent (verify KAIST current accepted test table; DET check required).',
    minIelts: 6.5,
    minToefl: 83,
    fundingTier: 'Fully Funded',
    eligibleCountries: 'All non-Korean nationalities worldwide (including Ethiopian citizens)',
    degreeLevel: "Undergraduate (Bachelor's — 8 semesters, English-taught)",
    eligibleSubjects: 'All KAIST STEM majors including School of Computing (Computer Science), Electrical Engineering, and Mathematical Sciences',
    tuitionCoverageDetail: '100% full tuition exemption for 8 semesters.',
    livingAllowanceDetail: 'Monthly living allowance of 350,000 KRW/month (modest student budget; dormitory fees are low on campus).',
    travelAndOtherSupport: 'Covers Korean National Health Insurance; international airfare and initial settlement costs are NOT covered.',
    applicationProcessSummary:
      'Apply directly via KAIST Admissions online portal (Early / Regular / Late track) and check the "KAIST Scholarship" box inside the admission application — no separate nomination required.',
    obligationsSummary:
      'CRITICAL RENEWAL RULE: Must maintain a minimum GPA of 2.7 out of 4.3 each semester to keep full tuition exemption and stipend (falling below 2.7 reduces/suspends tuition coverage).',
    deadlineCycleMonth: 1,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: false,
      coversInsurance: true,
      isTrulyFullFunding: true,
      coverageLabel: 'Full Tuition (8 Semesters) + 350,000 KRW/mo Stipend + Health Insurance',
      coverageDetails:
        'Admitted international undergraduates selected for KAIST Scholarship receive full tuition exemption, 350,000 KRW monthly living stipend, and medical insurance.',
      explicitExclusions:
        'International airfare is NOT covered. Stipend (350,000 KRW/mo) is modest and requires careful budgeting. Dropping below 2.7/4.3 GPA triggers partial/full tuition charges.',
    },
    requiredDocuments: [
      'KAIST Online Admission Application + 5 short personal essays',
      'Official high school transcript + school profile',
      '1 academic teacher recommendation letter',
      'English proficiency score (TOEFL / IELTS) + optional SAT/AP/IB/Olympiad proofs',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'October (Early) / January (Regular) / May (Late — Spring entry)',
    scholarshipDeadline: 'Evaluated automatically when KAIST Scholarship is selected on admission application',
    separateDeadlineNote: 'No separate scholarship portal, but Early/Regular tracks have the primary Fall intake availability.',
    renewalConditions: 'Maintain GPA ≥ 2.7 / 4.3 every semester (GPA 2.0–2.69 pays half tuition; below 2.0 pays full tuition).',
    officialSourceName: 'KAIST Admissions — International Undergraduate Scholarships',
    officialSourceUrl: 'https://admission.kaist.ac.kr/intl-undergraduate/support/scholarships/kaist',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['ADMISSION_NOT_FUNDING', 'TRANSFER_EXCLUDED', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'KAIST is one of the strongest English-taught STEM full-scholarship options globally, but the 2.7/4.3 semester GPA renewal rule is strictly enforced and flights are not covered.',
    recommendedPrepDomains: ['Mathematics', 'SAT', 'IELTS', 'Writing'],
  },
  {
    id: 'sch-gl-hkust-intl',
    name: 'HKUST University Admissions Scholarship Scheme (International Students)',
    universityOrProvider: 'Hong Kong University of Science and Technology (HKUST)',
    country: 'Global',
    specificRegion: 'Hong Kong SAR',
    relatedUniversityId: 'uni-hkust',
    applicantType: 'Non-local international high school applicants with exceptional public/international exam qualifications',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary: 'Direct first-year undergraduate admission; evaluated automatically based on international qualifications (IB, GCE A-Levels, SAT + APs, national top ranks).',
    academicRequirements:
      'Top exam scores (e.g., IB 40–45, 3–4 A* in A-Levels, or SAT 1500+ with 5+ AP scores of 5) required for full-tuition or tuition+allowance tiers.',
    languageRequirements: 'IELTS 6.5, TOEFL iBT 80+, or SAT Evidence-Based Reading & Writing threshold.',
    minIelts: 6.5,
    minToefl: 80,
    fundingTier: 'Tuition-Only',
    eligibleCountries: 'All non-local international nationalities worldwide',
    degreeLevel: "Undergraduate (Bachelor's — 4 years, English-taught)",
    eligibleSubjects: 'School of Engineering (Computer Science & Engineering), School of Science, Business, and Interdisciplinary Programs',
    tuitionCoverageDetail:
      'Tiered awards: 50% tuition, 100% Full Tuition (~HK$170,000/yr), or Top-Tier Full Tuition + HK$55,000–$60,000/yr living allowance (reserved for maximum exam scores such as IB 43–45 / 4–5 A*).',
    livingAllowanceDetail: 'Only the highest exam tier receives an HK$55,000–$60,000/yr allowance; standard full-tuition tier covers TUITION ONLY.',
    travelAndOtherSupport: 'Flights, visa fee, and full Hong Kong off-campus living costs are not covered.',
    applicationProcessSummary:
      'Apply online via HKUST Undergraduate Admissions (Early Round in November or Main Round in January); admission scholarships are assessed automatically with your offer.',
    obligationsSummary:
      'Renewable annually across 4 years subject to maintaining Cumulative Grade Average (CGA) ≥ 3.00 / 4.30.',
    deadlineCycleMonth: 11,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: false,
      coversTravel: false,
      coversInsurance: false,
      isTrulyFullFunding: false,
      coverageLabel: 'Tiered Merit: Half/Full Tuition (Top Exam Tier Adds HK$55k–60k/yr)',
      coverageDetails:
        'Automatic merit scholarships tied tightly to standardized/international exam scores (IB, A-Levels, SAT/AP).',
      explicitExclusions:
        'Most scholarship tiers do not cover Hong Kong living expenses, dorm/rent, flights, or visa costs; students from national curricula without IB/A-Levels/APs should verify exact conversion rules with HKUST.',
    },
    requiredDocuments: [
      'HKUST Online Admission Application + personal statement',
      'Official transcripts + predicted/final international exam scores (IB/A-Level/SAT/AP)',
      '1 academic reference + English proficiency score',
    ],
    nominationRequired: false,
    postEnrollmentOnly: false,
    applicationDeadline: 'November (Early Round) / January (Main Round)',
    scholarshipDeadline: 'Automatic consideration upon submitting Early or Main Round admission application',
    separateDeadlineNote: 'Applying in the Early Round (Nov) maximizes scholarship allocation before pools tighten.',
    renewalConditions: 'Maintain minimum CGA of 3.00/4.30 each academic year.',
    officialSourceName: 'HKUST Undergraduate Admissions — Scholarships for International Qualifications',
    officialSourceUrl: 'https://join.hkust.edu.hk/fees-and-scholarships',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['TUITION_ONLY', 'ADMISSION_NOT_FUNDING', 'TRANSFER_EXCLUDED'],
    honestCautionNote:
      'HKUST full tuition + allowance tiers are closely tied to recognized international exam benchmarks (IB 43+, 4+ A*, SAT+APs). Verify how your national curriculum is evaluated before relying on full funding.',
    recommendedPrepDomains: ['SAT', 'Mathematics', 'IELTS'],
  },
  {
    id: 'sch-gl-stipendium-hungaricum',
    name: 'Stipendium Hungaricum Scholarship Programme (Hungary)',
    universityOrProvider: 'Tempus Public Foundation (Government of Hungary)',
    country: 'Global',
    specificRegion: 'Hungary (Budapest, Debrecen, Szeged, etc.)',
    applicantType: 'Citizens of eligible partner countries (including Ethiopia!) nominated by their home country Sending Partner',
    firstYearEligible: true,
    transferEligible: false,
    entryRouteSummary:
      'Government-to-government bilateral scholarship for full Bachelor degrees (including English-taught Computer Science BSc); requires official nomination by your country Sending Partner (e.g., Ethiopian Ministry of Education).',
    academicRequirements:
      'Completed secondary school qualification, strong mathematics grades, university entrance exam/interview (e.g., ELTE / BME math test), and Sending Partner nomination.',
    languageRequirements:
      'IELTS 5.5–6.5 or TOEFL iBT 72–90 depending on chosen Hungarian university Computer Science BSc program.',
    minIelts: 6.0,
    minToefl: 79,
    fundingTier: 'Fully Funded',
    eligibleCountries:
      'Citizens of ~90 official Stipendium Hungaricum partner countries (Ethiopia is an active partner — verify current annual quota & eligible study fields with the Ethiopian Ministry of Education)',
    degreeLevel: "Undergraduate (BSc — 3 to 3.5 years), Master's, and PhD",
    eligibleSubjects: 'Computer Science, Software Engineering, Data Science, Engineering (subject to bilateral partner agreement list)',
    tuitionCoverageDetail: '100% exemption from university tuition fees for the entire degree duration.',
    livingAllowanceDetail:
      'Monthly stipend of HUF 43,700 (~€110/month) + free university dormitory place OR HUF 40,000/month (~€100/month) housing contribution — WARNING: stipend is very modest and does NOT cover full Budapest rent/living costs!',
    travelAndOtherSupport: 'Covers Hungarian health care services + supplementary medical insurance (~HUF 65,000/yr); international airfare is NOT covered by Hungary.',
    applicationProcessSummary:
      'Submit online application on Tempus Public Foundation portal (apply.stipendiumhungaricum.hu) by mid-January AND simultaneously apply to your home country Sending Partner for nomination, followed by university entrance exams.',
    obligationsSummary:
      'Must earn required ECTS credits each year and attend mandatory Hungarian language/culture course in Year 1; must supplement modest monthly living stipend with personal savings.',
    deadlineCycleMonth: 1,
    fundingCoverage: {
      coversTuition: true,
      coversLiving: true,
      coversTravel: false,
      coversInsurance: true,
      isTrulyFullFunding: true,
      coverageLabel: 'Tuition-Free + Modest Monthly Stipend (HUF 43,700) + Dorm/Housing Contribution',
      coverageDetails:
        'Provides full tuition exemption, dormitory placement (or HUF 40,000/mo contribution), HUF 43,700/mo living stipend, and health insurance.',
      explicitExclusions:
        'International airfare is NOT covered, and the HUF 43,700/mo (~€110) stipend does NOT cover full European living costs — students explicitly need personal supplemental funds (~€250–€450+/mo in Budapest).',
    },
    requiredDocuments: [
      'Tempus Public Foundation online application + Motivation Letter',
      'Official Sending Partner nomination (e.g., Ethiopian Ministry of Education)',
      'Translated high school diploma & transcripts + English proficiency score',
      'Medical certificate + passport copy + university entrance math exam/interview',
    ],
    nominationRequired: true,
    nominationDetail:
      'Mandatory nomination by your home country Sending Partner (e.g., Ministry of Education in Ethiopia) before Hungarian universities evaluate your file.',
    postEnrollmentOnly: false,
    applicationDeadline: 'January 15 (strict annual Stipendium Hungaricum portal deadline)',
    scholarshipDeadline: 'January 15 (check Sending Partner internal deadline, which may be earlier)',
    separateDeadlineNote: 'You must apply BOTH on the Stipendium Hungaricum portal and follow your home Ministry Sending Partner instructions.',
    renewalConditions: 'Complete required minimum ECTS credits per year (typically 36 credits/2 semesters) and maintain active student status.',
    officialSourceName: 'Tempus Public Foundation — Stipendium Hungaricum Official Portal',
    officialSourceUrl: 'https://stipendiumhungaricum.hu/apply/',
    sourceType: 'official',
    verificationDate: '2026-03-01',
    applicationCycle: '2026–2027',
    warningCodes: ['SCHOOL_NOMINATION', 'SEPARATE_DEADLINE', 'TRANSFER_EXCLUDED', 'LIMITED_INTERNATIONAL'],
    honestCautionNote:
      'Stipendium Hungaricum is a genuine government scholarship with an active Ethiopia bilateral track, but the HUF 43,700/month stipend is strictly a contribution — you must budget personal funds for flights and full living costs.',
    recommendedPrepDomains: ['Mathematics', 'IELTS', 'Writing'],
  },
];

export interface ScholarshipStructuredMeta {
  fundingTier: ScholarshipFundingTier;
  eligibleCountries: string;
  degreeLevel: string;
  eligibleSubjects: string;
  tuitionCoverageDetail: string;
  livingAllowanceDetail: string;
  travelAndOtherSupport: string;
  applicationProcessSummary: string;
  obligationsSummary: string;
  deadlineCycleMonth: number;
}

const EXISTING_SCHOLARSHIP_META: Record<string, ScholarshipStructuredMeta> = {
  'sch-ca-pearson': {
    fundingTier: 'Fully Funded',
    eligibleCountries: 'All non-Canadian nationalities graduating from a recognized secondary school worldwide',
    degreeLevel: "Undergraduate (Bachelor's — 4 years)",
    eligibleSubjects: 'All University of Toronto undergraduate faculties including Computer Science & Engineering',
    tuitionCoverageDetail: '100% full international undergraduate tuition covered for 4 years.',
    livingAllowanceDetail: 'Full on-campus residence support for 4 years included.',
    travelAndOtherSupport: 'Books and incidental fees included; international flights and Canadian study permit fees are NOT covered.',
    applicationProcessSummary:
      'Step 1: Obtain official high school nomination (~Oct/Nov). Step 2: Apply to U of T via OUAC. Step 3: Submit Pearson Scholarship application by January.',
    obligationsSummary: 'Must maintain full-time study and satisfactory academic standing at U of T; no post-graduation work bond.',
    deadlineCycleMonth: 11,
  },
  'sch-ca-ubc-is': {
    fundingTier: 'Fully Funded',
    eligibleCountries: 'All international nationalities requiring a Canadian study permit with verified financial need',
    degreeLevel: "Undergraduate (Bachelor's — 4 years)",
    eligibleSubjects: 'All UBC Vancouver & Okanagan undergraduate degrees including Computer Science',
    tuitionCoverageDetail: 'Need-based up to 100% of full international tuition (ILOT / Vantage One / Karen McKellin International Leader of Tomorrow).',
    livingAllowanceDetail: 'Need-based living costs included up to verified demonstrated financial need.',
    travelAndOtherSupport: 'Award is calibrated to total demonstrated financial need minus calculated family contribution; airfare/visa costs vary by need package.',
    applicationProcessSummary:
      'Step 1: High school or recognized non-profit submits nomination package (~Nov 15). Step 2: Apply to UBC by Dec 1. Step 3: Verify family financial documents.',
    obligationsSummary: 'Requires verified financial need, full-time enrollment, and satisfactory academic standing for renewal (up to 3 additional years).',
    deadlineCycleMonth: 11,
  },
  'sch-ca-waterloo-merit': {
    fundingTier: 'Partially Funded',
    eligibleCountries: 'All international nationalities admitted to University of Waterloo Faculty of Mathematics / CS',
    degreeLevel: "Undergraduate (Bachelor's — Honours CS / Math)",
    eligibleSubjects: 'Computer Science, Software Engineering, Mathematics, and Engineering faculties',
    tuitionCoverageDetail: 'Partial merit award: CAD $2,000–$10,000 entrance (rarely up to CAD $40,000 over 4 years) vs. CAD $65,000–$75,000+/yr international tuition.',
    livingAllowanceDetail: 'Not covered — students must fund full Waterloo living expenses (co-op earnings begin only after Term 1–2).',
    travelAndOtherSupport: 'Flights, study permit fees, and health insurance (UHIP) are not covered.',
    applicationProcessSummary:
      'Apply via OUAC by early February, complete Waterloo Admission Information Form (AIF), and sit Euclid Math / CCC contests + Faculty of Math Scholarship form.',
    obligationsSummary: 'Most entrance awards are one-time Year 1 or require maintaining 80%+ academic standing; co-op work terms are earned competitively.',
    deadlineCycleMonth: 2,
  },
  'sch-de-public-tuition': {
    fundingTier: 'Other Support',
    eligibleCountries: 'All nationalities worldwide (public tuition-free policy applies in 15 of 16 German states excluding Baden-Württemberg & TUM)',
    degreeLevel: "Undergraduate (B.Sc. — 3 years, mostly German-taught)",
    eligibleSubjects: 'Computer Science (Informatik), Engineering, Mathematics, and Sciences at public German universities',
    tuitionCoverageDetail: '€0 tuition at most public universities (only ~€150–€350/semester mandatory administrative/transit fee).',
    livingAllowanceDetail: '€0 living stipend — students MUST prove ~€11,904/year in a German blocked bank account (Sperrkonto) to receive a student visa.',
    travelAndOtherSupport: 'No airfare or health insurance grant; mandatory student health insurance costs ~€125–€140/month.',
    applicationProcessSummary:
      'Verify HZB eligibility on Anabin/DAAD (often requires 1 year of university in Ethiopia or Studienkolleg), earn German C1 (or apply to Saarland English B.Sc.), and submit via uni-assist/portal by July 15.',
    obligationsSummary: 'Visa renewal requires proving sufficient living funds annually; working part-time is capped at 140 full / 280 half days per year.',
    deadlineCycleMonth: 7,
  },
  'sch-de-deutschlandstipendium': {
    fundingTier: 'Stipend',
    eligibleCountries: 'All nationalities (German & international) already enrolled at participating German universities',
    degreeLevel: "Undergraduate & Master's",
    eligibleSubjects: 'All academic subjects at participating German universities (including CS & Engineering)',
    tuitionCoverageDetail: 'Does not pay tuition directly (most host public universities are €0 tuition; does NOT waive TUM/BW non-EU fees).',
    livingAllowanceDetail: '€300/month (€3,600/year) income-independent stipend — covers roughly 25–30% of German student living costs.',
    travelAndOtherSupport: 'Includes optional mentor/sponsor network; no flights or health insurance coverage.',
    applicationProcessSummary:
      'First enroll at a German university, then apply directly to your university’s Deutschlandstipendium office during its annual application window.',
    obligationsSummary: 'Post-enrollment only (cannot be used to satisfy initial visa blocked account); granted for 2 semesters at a time with annual re-application.',
    deadlineCycleMonth: 6,
  },
  'sch-de-daad-foundations': {
    fundingTier: 'Stipend',
    eligibleCountries: 'International students enrolled in Germany (DAAD undergraduate grants are extremely limited; Begabtenförderungswerke require enrollment & German proficiency)',
    degreeLevel: "Primarily Master's/PhD (very limited Undergraduate post-enrollment support)",
    eligibleSubjects: 'All subjects; political/religious foundations require civic/social commitment in addition to academic merit',
    tuitionCoverageDetail: 'Living stipend structure rather than tuition scholarship (public German tuition is €0 in most states).',
    livingAllowanceDetail: 'Foundation stipends can reach ~€934–€992/month + study allowance if selected after enrollment, but pre-arrival undergraduate grants are rare.',
    travelAndOtherSupport: 'Health insurance subsidy may apply for full foundation fellows; initial arrival flights and visa blocked account are typically self-funded.',
    applicationProcessSummary:
      'Check DAAD Scholarship Database for your exact country/degree level, or apply directly to German foundations (e.g., Friedrich-Ebert, Heinrich-Böll, KAS, Studienstiftung) once enrolled in Germany.',
    obligationsSummary: 'Requires strong German proficiency (typically B2/C1), demonstrated civic engagement, and regular academic progress reports.',
    deadlineCycleMonth: 5,
  },
  'sch-cn-csc-type-a': {
    fundingTier: 'Fully Funded',
    eligibleCountries: 'Non-Chinese citizens applying via Chinese Embassy / Ministry of Education bilateral quota in their home country (Ethiopia is eligible)',
    degreeLevel: "Undergraduate (Bachelor's — 4 to 5 years including 1-year Chinese prep if needed)",
    eligibleSubjects: 'Computer Science, Engineering, Sciences, and other approved undergraduate majors at designated Chinese universities',
    tuitionCoverageDetail: 'Full CSC Type A covers 100% of tuition fees.',
    livingAllowanceDetail: 'Full CSC Type A covers free university dormitory (or ~700 RMB/mo housing subsidy) + 2,500 RMB/month living stipend for undergraduates.',
    travelAndOtherSupport: 'Covers comprehensive medical insurance in China (800 RMB/yr); international airfare is NOT covered by CSC (check if home ministry offers travel support).',
    applicationProcessSummary:
      'Apply through the Chinese Embassy or your home country Ministry of Education (Type A Bilateral Channel) AND submit CSC CampusChina portal form (Jan–Mar).',
    obligationsSummary: 'Mandatory annual CSC review (GPA, attendance, conduct); undergraduate Chinese-taught tracks require passing HSK 4–5 after preparatory year.',
    deadlineCycleMonth: 2,
  },
  'sch-cn-beijing-gov': {
    fundingTier: 'Tuition-Only',
    eligibleCountries: 'Non-Chinese international students admitted to participating Beijing universities (Tsinghua, Peking University, BUAA, etc.)',
    degreeLevel: "Undergraduate (Bachelor's)",
    eligibleSubjects: 'Computer Science, Engineering, Sciences, and other faculties at Beijing universities',
    tuitionCoverageDetail: 'Partial or full tuition waiver (typically 50%–100% of Year 1 tuition; ~RMB 20,000–40,000/yr).',
    livingAllowanceDetail: 'Not covered — students must pay Beijing dormitory/rent (~RMB 10,000–25,000/yr) and food/living expenses.',
    travelAndOtherSupport: 'Airfare, visa, and comprehensive insurance are excluded.',
    applicationProcessSummary:
      'Apply for admission to Tsinghua, Peking University, or another Beijing university, then apply for Beijing Government Scholarship inside the university international admissions portal.',
    obligationsSummary: 'Often granted for 1 year initially and requires annual re-evaluation based on strong GPA and conduct.',
    deadlineCycleMonth: 3,
  },
  'sch-cn-sjtu-zju': {
    fundingTier: 'Partially Funded',
    eligibleCountries: 'Non-Chinese international undergraduates admitted to Shanghai Jiao Tong University (SJTU) or Zhejiang University (ZJU)',
    degreeLevel: "Undergraduate (Bachelor's)",
    eligibleSubjects: 'Computer Science, Electrical & Computer Engineering (SJTU JI / ZJU ZJUI), and Sciences',
    tuitionCoverageDetail: 'Tiered: Class A / First-Class may waive 100% tuition; Class B/C waive 50% or partial tuition.',
    livingAllowanceDetail: 'Only top Shanghai Government Class A awards include dorm + ~2,500 RMB/mo stipend; university Class B/C awards cover tuition only.',
    travelAndOtherSupport: 'International airfare is excluded; medical insurance only included in top full-tier government awards.',
    applicationProcessSummary:
      'Apply via SJTU or ZJU International Admissions portal and submit the accompanying Shanghai / Zhejiang Government Scholarship application before spring deadlines.',
    obligationsSummary: 'Annual GPA/academic review determines renewal; tuition-only recipients must finance living costs independently.',
    deadlineCycleMonth: 3,
  },
  'sch-us-mit-need': {
    fundingTier: 'Fully Funded',
    eligibleCountries: 'All nationalities worldwide (MIT is need-blind for all international applicants)',
    degreeLevel: "Undergraduate (S.B. — 4 years)",
    eligibleSubjects: 'All MIT courses including Course 6-3 (Computer Science & Engineering) and 6-4 (AI & Decision Making)',
    tuitionCoverageDetail: 'Up to 100% of tuition covered via MIT Scholarships based on verified family financial need.',
    livingAllowanceDetail: 'Housing, dining, and personal living costs included in verified demonstrated need award.',
    travelAndOtherSupport: 'Books, travel allowance, and student health coverage factored into cost of attendance; includes student work/summer earnings expectation.',
    applicationProcessSummary:
      'Submit MIT Application (mitadmissions.org — not Common App) + official SAT/ACT scores + CSS Profile and translated family tax/income verification.',
    obligationsSummary: 'No work bond; requires annual financial aid re-application and satisfactory academic progress.',
    deadlineCycleMonth: 1,
    },
  'sch-us-stanford-need': {
    fundingTier: 'Fully Funded',
    eligibleCountries: 'All nationalities worldwide (WARNING: Stanford is NEED-AWARE for international admission!)',
    degreeLevel: "Undergraduate (B.S. / B.A. — 4 years)",
    eligibleSubjects: 'All Stanford undergraduate majors including Computer Science',
    tuitionCoverageDetail: 'Up to 100% of tuition met via need-based grants IF admitted after requesting financial aid at application time.',
    livingAllowanceDetail: 'Room, board, and living allowance included in demonstrated financial need package for admitted aid recipients.',
    travelAndOtherSupport: 'Books, health insurance (Cardinal Care subsidy for high need), and travel allowance included in need package.',
    applicationProcessSummary:
      'Check "Yes" to financial aid on your initial Stanford Common App submission (cannot request aid later as an international student!), then submit CSS Profile + income verification.',
    obligationsSummary: 'Need-aware admission means requesting aid is weighed during admissions review; annual financial verification required for renewal.',
    deadlineCycleMonth: 1,
  },
  'sch-us-public-merit': {
    fundingTier: 'Partially Funded',
    eligibleCountries: 'International non-resident applicants (zero state/federal need-based aid available)',
    degreeLevel: "Undergraduate (Bachelor's — First-Year & Transfer)",
    eligibleSubjects: 'Computer Science, Engineering, and all majors at US state flagships (UC Berkeley, Georgia Tech, UIUC, UMich)',
    tuitionCoverageDetail: 'Typically $0 to partial $5,000–$20,000/yr merit against $45,000–$60,000+/yr out-of-state tuition.',
    livingAllowanceDetail: 'Not covered — living costs ($18,000–$25,000+/yr) are fully self-funded.',
    travelAndOtherSupport: 'Flights, visa, and mandatory US university health insurance ($2,500–$4,000/yr) are excluded.',
    applicationProcessSummary:
      'Apply through UC Application or Common App by Oct–Nov priority deadlines; rare campus merit fellowships (e.g., Stamps President’s Scholars at Georgia Tech) require Early Action.',
    obligationsSummary: 'Full proof of ability to pay 1st-year total cost ($65,000–$80,000+) is required to obtain a US F-1 Form I-20.',
    deadlineCycleMonth: 11,
  },
  'sch-gl-mext': {
    fundingTier: 'Fully Funded',
    eligibleCountries: 'Citizens of countries with diplomatic relations with Japan (including Ethiopia) nominated by the Embassy of Japan',
    degreeLevel: "Undergraduate (5 years total: 1-year intensive Japanese prep + 4-year B.Sc.)",
    eligibleSubjects: 'Natural Sciences A (Computer Science, Mathematics, Physics, Electrical/Information Engineering)',
    tuitionCoverageDetail: '100% full tuition, entrance examination fee, and enrollment fee waived at Japanese national universities.',
    livingAllowanceDetail: 'Monthly stipend of ~117,000 JPY/month (subject to annual MEXT budget; regional supplement may apply).',
    travelAndOtherSupport: 'Includes round-trip economy international airfare between home country and Japan!',
    applicationProcessSummary:
      'Apply via Embassy of Japan in your home country (~April–May) → pass written MEXT exams (Math B, Physics, Chemistry, English, Japanese) → Embassy interview → MEXT Tokyo final screening.',
    obligationsSummary: 'Must complete 1-year Japanese preparatory course, maintain academic progression, and study in Japanese-taught undergraduate curriculum.',
    deadlineCycleMonth: 5,
  },
  'sch-gl-sg-moe': {
    fundingTier: 'Partially Funded',
    eligibleCountries: 'MOE Tuition Grant: all international nationalities; NUS S&T Full Scholarship: restricted specifically to citizens of Asian countries (excluding Singapore)',
    degreeLevel: "Undergraduate (Bachelor's — 4 years, English-taught)",
    eligibleSubjects: 'Computer Science, Computing, Science, and Engineering at NUS / NTU',
    tuitionCoverageDetail: 'MOE Tuition Grant subsidizes ~50% of tuition (remaining ~S$17,500+/yr still payable); Asian-only S&T Scholarship covers full subsidized tuition.',
    livingAllowanceDetail: 'MOE Tuition Grant covers €0 living costs; Asian-only S&T Scholarship adds S$6,000/yr living allowance + S$2,000 settling-in + housing allowance.',
    travelAndOtherSupport: 'MOE Grant excludes travel/insurance; S&T Scholarship includes one-way airfare upon graduation.',
    applicationProcessSummary:
      'Apply to NUS/NTU international undergraduate admissions and indicate MOE Tuition Grant interest; eligible Asian applicants are automatically shortlisted for S&T Scholarship interviews.',
    obligationsSummary: 'LEGALLY BINDING WORK BOND: 3-year full-time employment in a Singapore-registered entity for MOE Tuition Grant (6-year bond for S&T Scholarship) with liquidated damages if broken.',
    deadlineCycleMonth: 2,
  },
  'sch-gl-oxbridge-reach': {
    fundingTier: 'Fully Funded',
    eligibleCountries: 'Strictly limited to nationals of low-income / ODA-recipient countries listed by Oxford (Ethiopia is typically eligible — verify annual Reach Oxford list)',
    degreeLevel: "Undergraduate (3-year BA or 4-year MCompSci)",
    eligibleSubjects: 'All Oxford undergraduate courses except Medicine (includes Computer Science & Math)',
    tuitionCoverageDetail: '100% full international course fees covered for 3 or 4 years.',
    livingAllowanceDetail: 'Full living costs grant included.',
    travelAndOtherSupport: 'Includes 1 return international airfare per year; UK IHS visa surcharge check required.',
    applicationProcessSummary:
      'Step 1: Apply to Oxford via UCAS by October 15 + sit MAT admissions test + pass Oxford interviews. Step 2: Only AFTER receiving an academic offer, submit Reach Oxford form in February.',
    obligationsSummary: 'Only ~2–3 awards exist globally across all Oxford subjects each year; recipients are expected to return home after studies to contribute to their home country.',
    deadlineCycleMonth: 10,
  },
};

export function getScholarshipStructuredMeta(sch: ResearchedScholarship): ScholarshipStructuredMeta {
  const mapped = EXISTING_SCHOLARSHIP_META[sch.id];
  if (mapped) {
    return mapped;
  }

  let derivedTier: ScholarshipFundingTier = 'Other Support';
  if (sch.fundingTier) {
    derivedTier = sch.fundingTier;
  } else if (sch.fundingCoverage.isTrulyFullFunding) {
    derivedTier = 'Fully Funded';
  } else if (sch.fundingCoverage.coversTuition && !sch.fundingCoverage.coversLiving) {
    derivedTier = 'Tuition-Only';
  } else if (!sch.fundingCoverage.coversTuition && sch.fundingCoverage.coversLiving) {
    derivedTier = 'Stipend';
  } else if (sch.fundingCoverage.coversTuition || sch.fundingCoverage.coversLiving) {
    derivedTier = 'Partially Funded';
  }

  return {
    fundingTier: derivedTier,
    eligibleCountries: sch.eligibleCountries ?? sch.applicantType,
    degreeLevel: sch.degreeLevel ?? "Undergraduate (Bachelor's)",
    eligibleSubjects: sch.eligibleSubjects ?? 'Computer Science and eligible undergraduate programs (verify official portal)',
    tuitionCoverageDetail:
      sch.tuitionCoverageDetail ??
      (sch.fundingCoverage.coversTuition
        ? 'Tuition covered (verify full vs. partial cap on official page).'
        : 'Tuition not fully covered — verify out-of-pocket tuition.'),
    livingAllowanceDetail:
      sch.livingAllowanceDetail ??
      (sch.fundingCoverage.coversLiving
        ? 'Living stipend/housing included (verify exact monthly amount).'
        : 'Not covered — living costs must be self-funded.'),
    travelAndOtherSupport:
      sch.travelAndOtherSupport ??
      [
        sch.fundingCoverage.coversTravel ? 'Travel/airfare included' : 'Airfare excluded',
        sch.fundingCoverage.coversInsurance ? 'Health insurance included' : 'Health insurance excluded',
      ].join(' · '),
    applicationProcessSummary:
      sch.applicationProcessSummary ??
      (sch.nominationRequired
        ? sch.nominationDetail ?? 'Institutional/school or embassy nomination required before or alongside university application.'
        : 'Apply directly through the official university or scholarship portal.'),
    obligationsSummary: sch.obligationsSummary ?? sch.renewalConditions,
    deadlineCycleMonth: sch.deadlineCycleMonth ?? 1,
  };
}

export function getScholarshipsByCountry(country: ScholarshipCountryKey): ResearchedScholarship[] {
  return RESEARCHED_SCHOLARSHIP_CATALOG.filter((s) => s.country === country);
}
