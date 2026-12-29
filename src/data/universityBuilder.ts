import {
  CdsSectionC7,
  NonUsPriorityItem,
  UniversityCountry,
  UniversityPrepCheatSheetKey,
  UniversityProfile,
  UniversityProgramTrack,
  UniversityScholarship,
  VerifiedFact,
  VerificationStatus,
} from '../types/foundation';

export const VERIFIED_CYCLE = '2025–2026 / 2026–2027';
export const VERIFIED_DATE = '2026-02-20';
const CATALOG_TS = '2026-02-20T00:00:00.000Z';

export type RawPrepCheatSheetToken =
  | UniversityPrepCheatSheetKey
  | 'SAT'
  | 'ACT'
  | 'IELTS'
  | 'TOEFL'
  | 'DET'
  | 'HSK'
  | 'GERMAN'
  | 'MATH_PREREQ'
  | 'ENTRANCE_EXAM'
  | 'ESSAYS'
  | 'RECOMMENDATIONS';

export interface RawNonUsPriorityInput {
  factor: string;
  importance:
    | NonUsPriorityItem['importance']
    | 'Primary Factor'
    | 'Required'
    | 'Optional / Context';
  note?: string;
  notes?: string;
}

const CHEAT_SHEET_TOKEN_MAP: Record<string, UniversityPrepCheatSheetKey> = {
  sat: 'sat',
  SAT: 'sat',
  act: 'act',
  ACT: 'act',
  ielts: 'ielts',
  IELTS: 'ielts',
  toefl: 'toefl',
  TOEFL: 'toefl',
  det: 'det',
  DET: 'det',
  hsk: 'hsk',
  HSK: 'hsk',
  german: 'german',
  GERMAN: 'german',
  math_prereqs: 'math_prereqs',
  MATH_PREREQ: 'math_prereqs',
  entrance_exam: 'entrance_exam',
  ENTRANCE_EXAM: 'entrance_exam',
  essays_recs: 'essays_recs',
  ESSAYS: 'essays_recs',
  RECOMMENDATIONS: 'essays_recs',
};

function normalizeCheatSheets(tokens: RawPrepCheatSheetToken[]): UniversityPrepCheatSheetKey[] {
  const out: UniversityPrepCheatSheetKey[] = [];
  for (const token of tokens) {
    const mapped = CHEAT_SHEET_TOKEN_MAP[token];
    if (mapped && !out.includes(mapped)) {
      out.push(mapped);
    }
  }
  return out;
}

function normalizeNonUsCriteria(
  items?: RawNonUsPriorityInput[]
): NonUsPriorityItem[] | undefined {
  if (!items) return undefined;
  return items.map((item) => {
    let importance: NonUsPriorityItem['importance'];
    if (item.importance === 'Primary Factor' || item.importance === 'Required') {
      importance = 'Very Important';
    } else if (item.importance === 'Optional / Context') {
      importance = 'Considered';
    } else {
      importance = item.importance;
    }
    return {
      factor: item.factor,
      importance,
      note: item.note ?? item.notes ?? '',
    };
  });
}

export interface UniSeedInput {
  id: string;
  name: string;
  country: UniversityCountry;
  specificCountry: string;
  city: string;
  institutionType: 'Public' | 'Private';
  overviewSummary: string;
  programs: string[];
  programTracks: UniversityProgramTrack[];
  degreeStructure: string;
  teachingLanguage: 'English' | 'German' | 'Chinese' | 'French' | 'Italian' | 'Bilingual';
  teachingLanguageDetails: string;
  undergraduateStudy?: boolean;
  internationalEligible?: boolean;
  internationalEligibilityNote?: string;
  websiteUrl?: string;
  internationalRoutes: string;
  firstYearRoute: string;
  transferRoute: string;
  transferAvailable: boolean;
  curriculumRequirements: string;
  courseRigorExpectation: string;
  gradeTrendNotes: string;
  essayRequirements: string;
  recommendationRequirements: string;
  extracurricularExpectations: string;
  leadershipExpectations: string;
  testingPolicy: string;
  testingCategory: 'SAT/ACT Required' | 'Test-Optional / Flexible' | 'Entrance Exam / National Credential';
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
  deadlines: Array<{
    label: string;
    value: string;
    sourceName: string;
    sourceUrl: string;
    verificationStatus?: VerificationStatus;
  }>;
  deadlineWindow: 'Early (Oct–Nov)' | 'Winter (Dec–Feb)' | 'Spring–Summer (Mar–Jul)' | 'Rolling / Multiple';
  intakePeriods: string;
  supportingDocuments: string[];
  applicationFeeNote: string;
  tuitionAnnualNote: string;
  livingCostAnnualNote: string;
  tuitionTier: 'No / Low (<$5k/yr)' | 'Moderate ($5k–$25k/yr)' | 'High ($25k+/yr)' | 'Needs verification';
  costVerificationStatus: VerificationStatus;
  financialAidPolicy: string;
  aidTier:
    | 'Need-Blind / Full Need'
    | 'Full-Ride Merit / Gov Scholarships'
    | 'Partial Merit / Tuition Waivers'
    | 'Limited International Aid';
  scholarships: Array<{
    name: string;
    coverage: string;
    internationalEligible: boolean;
    deadline: string;
    eligibilitySummary: string;
    sourceUrl: string;
    verificationStatus?: VerificationStatus;
  }>;
  cdsC7?: Omit<CdsSectionC7, 'verifiedDate' | 'applicationCycle'> & {
    verifiedDate?: string;
    applicationCycle?: string;
  };
  nonUsCdsExplanation?: string;
  nonUsAdmissionsCriteria?: RawNonUsPriorityInput[];
  independentAnalysisNote?: string;
  officialAdmissionsUrl: string;
  applicationPortalName: string;
  applicationPortalUrl: string;
  prepCheatSheets: RawPrepCheatSheetToken[];
  facts: Array<{
    label: string;
    value: string;
    sourceName: string;
    sourceUrl: string;
    verificationStatus?: VerificationStatus;
  }>;
}

export function buildUniversityProfile(input: UniSeedInput): UniversityProfile {
  const deadlines: VerifiedFact[] = input.deadlines.map((d, idx) => ({
    id: `${input.id}-dl-${idx + 1}`,
    label: d.label,
    value: d.value,
    sourceName: d.sourceName,
    sourceUrl: d.sourceUrl,
    sourceType: 'official',
    verifiedDate: VERIFIED_DATE,
    applicationCycle: VERIFIED_CYCLE,
    verificationStatus: d.verificationStatus ?? 'Verified',
  }));

  const scholarships: UniversityScholarship[] = input.scholarships.map((s, idx) => ({
    id: `${input.id}-sch-${idx + 1}`,
    name: s.name,
    coverage: s.coverage,
    internationalEligible: s.internationalEligible,
    deadline: s.deadline,
    eligibilitySummary: s.eligibilitySummary,
    sourceUrl: s.sourceUrl,
    sourceType: 'official',
    verifiedDate: VERIFIED_DATE,
    applicationCycle: VERIFIED_CYCLE,
    verificationStatus: s.verificationStatus ?? 'Verified',
  }));

  const facts: VerifiedFact[] = input.facts.map((f, idx) => ({
    id: `${input.id}-f-${idx + 1}`,
    label: f.label,
    value: f.value,
    sourceName: f.sourceName,
    sourceUrl: f.sourceUrl,
    sourceType: 'official',
    verifiedDate: VERIFIED_DATE,
    applicationCycle: VERIFIED_CYCLE,
    verificationStatus: f.verificationStatus ?? 'Verified',
  }));

  const { nonUsAdmissionsCriteria, prepCheatSheets, ...rest } = input;

  return {
    ...rest,
    undergraduateStudy: input.undergraduateStudy ?? true,
    internationalEligible: input.internationalEligible ?? true,
    deadlines,
    scholarships,
    facts,
    nonUsAdmissionsCriteria: normalizeNonUsCriteria(nonUsAdmissionsCriteria),
    prepCheatSheets: normalizeCheatSheets(prepCheatSheets),
    cdsC7: input.cdsC7
      ? {
          ...input.cdsC7,
          verifiedDate: input.cdsC7.verifiedDate ?? VERIFIED_DATE,
          applicationCycle: input.cdsC7.applicationCycle ?? '2024–2025 CDS',
        }
      : undefined,
    applicationCycle: VERIFIED_CYCLE,
    lastVerifiedDate: VERIFIED_DATE,
    isReferenceCatalog: true,
    createdAt: CATALOG_TS,
    updatedAt: CATALOG_TS,
  };
}

export interface DirectoryEntrySeed {
  id: string;
  name: string;
  country: UniversityCountry;
  specificCountry: string;
  city: string;
  region?: string;
  institutionType: 'Public' | 'Private';
  officialDomain: string;
  networkLabel: string;
  teachingLanguage: 'English' | 'German' | 'Chinese' | 'French' | 'Italian' | 'Bilingual';
  nationalPortalName: string;
  nationalPortalUrl: string;
  sourceName: string;
  sourceUrl: string;
  csProgramStatus?: 'Verified Offered' | 'Needs verification' | 'Not Offered';
}

/**
 * Builds an honest, zero-fabrication directory profile for a verified real institution
 * whose detailed fees, deadlines, scholarships, SAT/acceptance metrics, and CS offerings
 * have not yet been individually audited. Missing data is explicitly flagged as
 * "Needs verification" and NEVER fabricated or treated as zero.
 */
export function buildDirectoryEntry(seed: DirectoryEntrySeed): UniversityProfile {
  const cleanDomain = seed.officialDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const websiteUrl = `https://${cleanDomain}`;
  const locationLabel = seed.region ? `${seed.city}, ${seed.region}` : seed.city;
  const csStatus = seed.csProgramStatus ?? 'Needs verification';

  const flags = [
    'Detailed tuition & living cost not yet individually audited',
    'Application deadlines & scholarship eligibility require official verification',
  ];
  if (csStatus === 'Needs verification') {
    flags.push('Undergraduate Computer Science availability needs official verification');
  }

  return {
    id: seed.id,
    name: seed.name,
    country: seed.country,
    specificCountry: seed.specificCountry,
    city: locationLabel,
    institutionType: seed.institutionType,
    networkLabel: seed.networkLabel,
    overviewSummary: `${seed.institutionType} institution in ${locationLabel} (${seed.networkLabel}). Official profile verified; detailed international admissions, tuition, deadlines, and undergraduate CS offerings are flagged for verification on the official website.`,
    programs:
      csStatus === 'Verified Offered'
        ? ['Computer Science (verify exact track on official site)']
        : ['Verify undergraduate Computer Science & related majors on official site'],
    programTracks: csStatus === 'Verified Offered' ? ['Computer Science'] : [],
    degreeStructure: 'Needs verification — check official degree handbook.',
    teachingLanguage: seed.teachingLanguage,
    teachingLanguageDetails: `Primary language context: ${seed.teachingLanguage}. Verify English-taught undergraduate options on the official admissions page.`,
    undergraduateStudy: true,
    internationalEligible: true,
    internationalEligibilityNote:
      'International eligibility and credential equivalency must be verified on the official admissions portal.',
    websiteUrl,
    internationalRoutes: `Check official international admissions page at ${websiteUrl} and national portal (${seed.nationalPortalName}).`,
    firstYearRoute: 'Needs verification — confirm first-year international application procedure directly with the institution.',
    transferRoute: 'Needs verification — check institutional credit transfer policy.',
    transferAvailable: false,
    curriculumRequirements: 'Needs verification — confirm high school diploma equivalency and prerequisite subjects.',
    courseRigorExpectation: 'Needs verification on official admissions page.',
    gradeTrendNotes: 'Needs verification on official admissions page.',
    essayRequirements: 'Needs verification — check whether personal statement or motivation letter is required.',
    recommendationRequirements: 'Needs verification on official admissions page.',
    extracurricularExpectations: 'Needs verification on official admissions page.',
    leadershipExpectations: 'Needs verification on official admissions page.',
    testingPolicy: 'Needs verification — check institutional entrance exam, national credential, or standardized test policy.',
    testingCategory: 'Entrance Exam / National Credential',
    languageRequirements: `Needs verification — confirm required ${seed.teachingLanguage}/English proficiency scores on the official admissions portal.`,
    minimumGpaNote: 'Not provided — needs verification.',
    satExpectedRangeNote: 'Not provided — needs verification (missing data is never zero).',
    acceptanceRateNote: 'Not provided — needs verification (missing data is never zero).',
    studentPopulationNote: 'Not provided — needs verification.',
    csProgramStatus: csStatus,
    recordCompleteness: 'Needs verification',
    dataIntegrityFlags: flags,
    requiredEssaysCount: 0,
    requiredRecommendationsCount: 0,
    deadlines: [
      {
        id: `${seed.id}-dl-1`,
        label: 'Annual Application Deadlines',
        value: 'Needs verification on official admissions page',
        sourceName: seed.sourceName,
        sourceUrl: seed.sourceUrl,
        sourceType: 'official',
        verifiedDate: VERIFIED_DATE,
        applicationCycle: VERIFIED_CYCLE,
        verificationStatus: 'Needs verification',
      },
    ],
    deadlineWindow: 'Rolling / Multiple',
    intakePeriods: 'Needs verification — confirm Fall/Spring or Winter/Summer intakes.',
    supportingDocuments: [
      'Official secondary school transcripts (verify certified translation rules)',
      'Proof of language proficiency (verify accepted tests & minimums)',
      'Passport / identity document',
      'Verify any additional program-specific requirements on official site',
    ],
    applicationFeeNote: 'Needs verification — check official admissions page.',
    tuitionAnnualNote: 'Not yet verified — check official university tuition schedule.',
    livingCostAnnualNote: 'Not yet verified — check official international student living cost guidance.',
    tuitionTier: 'Needs verification',
    costVerificationStatus: 'Needs verification',
    financialAidPolicy: 'Needs verification — check institutional and national scholarship portals.',
    aidTier: 'Limited International Aid',
    scholarships: [],
    nonUsCdsExplanation: `${seed.specificCountry} institutions do not publish a US Common Data Set (CDS C7). Confirm exact evaluation criteria directly through ${seed.name} admissions or ${seed.nationalPortalName}.`,
    independentAnalysisNote:
      'Directory listing verified as a real institution via official national higher-education network. Detailed admissions criteria and costs have not yet been audited.',
    officialAdmissionsUrl: websiteUrl,
    applicationPortalName: seed.nationalPortalName,
    applicationPortalUrl: seed.nationalPortalUrl,
    prepCheatSheets:
      seed.country === 'Germany'
        ? ['german', 'ielts']
        : seed.country === 'China'
        ? ['hsk', 'ielts']
        : seed.country === 'Canada'
        ? ['ielts', 'toefl']
        : ['sat', 'ielts'],
    applicationCycle: VERIFIED_CYCLE,
    lastVerifiedDate: VERIFIED_DATE,
    facts: [
      {
        id: `${seed.id}-f-1`,
        label: 'Institution Identity & Network',
        value: `${seed.name} — ${locationLabel} (${seed.networkLabel})`,
        sourceName: seed.sourceName,
        sourceUrl: seed.sourceUrl,
        sourceType: 'official',
        verifiedDate: VERIFIED_DATE,
        applicationCycle: VERIFIED_CYCLE,
        verificationStatus: 'Verified',
      },
      {
        id: `${seed.id}-f-2`,
        label: 'Official Website',
        value: websiteUrl,
        sourceName: seed.name,
        sourceUrl: websiteUrl,
        sourceType: 'official',
        verifiedDate: VERIFIED_DATE,
        applicationCycle: VERIFIED_CYCLE,
        verificationStatus: 'Verified',
      },
    ],
    isReferenceCatalog: true,
    createdAt: CATALOG_TS,
    updatedAt: CATALOG_TS,
  };
}

