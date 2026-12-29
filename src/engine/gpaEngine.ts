import {
  AcademicCourseLevel,
  AcademicCourseRecord,
  AcademicEvidenceType,
  ActivityRecord,
  GpaScaleSystemId,
  StudentAcademicProfile,
} from '../types/foundation';

export interface GpaScaleDefinition {
  id: GpaScaleSystemId;
  name: string;
  shortLabel: string;
  regionHint: string;
  maxDisplay: string;
  maxNumeric: number;
  minPassNumeric: number;
  lowerIsBetter: boolean;
  supportsWeighting: boolean;
  gradePlaceholder: string;
  validExamples: string;
  methodExplanation: string;
  conversionGuardrail: string;
  gradeTable: { label: string; points: string; note?: string }[];
}

export const GPA_GRADING_SYSTEMS: Record<GpaScaleSystemId, GpaScaleDefinition> = {
  ethiopian_university_4: {
    id: 'ethiopian_university_4',
    name: 'Ethiopian Higher Education 4.0 Scale',
    shortLabel: 'Ethiopia Univ (4.0)',
    regionHint: 'Ethiopia · Ministry of Education / AAU / AASTU / ASTU',
    maxDisplay: '4.00',
    maxNumeric: 4.0,
    minPassNumeric: 2.0,
    lowerIsBetter: false,
    supportsWeighting: false,
    gradePlaceholder: 'A, A-, B+, or 87',
    validExamples: 'A+, A, A-, B+, B, B-, C+, C, C-, D, F or 0–100%',
    methodExplanation:
      'Credit-hour weighted mean: Σ(grade points × credit hours) ÷ Σ(credit hours), using the standard Ethiopian Higher Education letter-point table (A+/A = 4.00, A- = 3.75, B+ = 3.50, B = 3.00, B- = 2.75, C+ = 2.50, C = 2.00, C- = 1.75, D = 1.00, F = 0.00).',
    conversionGuardrail:
      'Displayed strictly on the native Ethiopian 4.00 scale. Although both Ethiopia and the US use a 4.00 ceiling, intermediate steps (A- = 3.75, B+ = 3.50) differ from US 3.70/3.30. No foreign GPA conversion is applied automatically.',
    gradeTable: [
      { label: 'A+ (≥90%)', points: '4.00', note: 'Excellent' },
      { label: 'A (85–89%)', points: '4.00', note: 'Excellent' },
      { label: 'A- (80–84%)', points: '3.75', note: 'Very Good' },
      { label: 'B+ (75–79%)', points: '3.50', note: 'Good+' },
      { label: 'B (70–74%)', points: '3.00', note: 'Good' },
      { label: 'B- (65–69%)', points: '2.75', note: 'Fairly Good' },
      { label: 'C+ (60–64%)', points: '2.50', note: 'Satisfactory+' },
      { label: 'C (50–59%)', points: '2.00', note: 'Satisfactory' },
      { label: 'C- (45–49%)', points: '1.75', note: 'Unsatisfactory' },
      { label: 'D (40–44%)', points: '1.00', note: 'Very Poor' },
      { label: 'F (<40%)', points: '0.00', note: 'Fail' },
    ],
  },
  ethiopian_secondary_100: {
    id: 'ethiopian_secondary_100',
    name: 'Ethiopian Secondary Percentage (0–100% / ESSLCE)',
    shortLabel: 'Ethiopia Sec (100%)',
    regionHint: 'Ethiopia · Grades 9–12 & National Exam Prep',
    maxDisplay: '100%',
    maxNumeric: 100,
    minPassNumeric: 50,
    lowerIsBetter: false,
    supportsWeighting: false,
    gradePlaceholder: 'e.g., 91 or 88.5',
    validExamples: 'Numeric percentage 0–100 (e.g. 92, 86.5)',
    methodExplanation:
      'Credit-weighted percentage average: Σ(subject percentage × weight/credits) ÷ Σ(credits). When all subjects have equal weight (1 credit), this equals the standard Ethiopian report-card average.',
    conversionGuardrail:
      'Never auto-converted to US 4.0 or German 1.0–5.0. Naive division (such as % ÷ 25) distorts Ethiopian transcripts because grading distributions differ by country. Use the optional Reference Equivalency Explorer below only when inspecting a disclosed formula.',
    gradeTable: [
      { label: '90–100%', points: '90–100%', note: 'Distinction / Excellent' },
      { label: '80–89%', points: '80–89%', note: 'Very Good' },
      { label: '70–79%', points: '70–79%', note: 'Good' },
      { label: '60–69%', points: '60–69%', note: 'Satisfactory' },
      { label: '50–59%', points: '50–59%', note: 'Pass' },
      { label: '<50%', points: '<50%', note: 'Below Pass' },
    ],
  },
  us_4_unweighted: {
    id: 'us_4_unweighted',
    name: 'US 4.0 Unweighted Scale',
    shortLabel: 'US 4.0 Unweighted',
    regionHint: 'United States / International US-Curriculum Schools',
    maxDisplay: '4.00',
    maxNumeric: 4.0,
    minPassNumeric: 1.0,
    lowerIsBetter: false,
    supportsWeighting: false,
    gradePlaceholder: 'A, A-, B+, or 94',
    validExamples: 'A+, A, A-, B+, B, B-, C+, C, C-, D+, D, D-, F or 0–100%',
    methodExplanation:
      'Standard US unweighted GPA: Σ(unweighted grade points × credits) ÷ Σ(credits). Every course level (Regular, Honors, AP, IB) carries a maximum of 4.00 points.',
    conversionGuardrail:
      'Only use this scale for courses actually graded under a US letter/4.0 rubric. Keep non-US transcripts in their native system.',
    gradeTable: [
      { label: 'A / A+ (93–100%)', points: '4.00' },
      { label: 'A- (90–92%)', points: '3.70' },
      { label: 'B+ (87–89%)', points: '3.30' },
      { label: 'B (83–86%)', points: '3.00' },
      { label: 'B- (80–82%)', points: '2.70' },
      { label: 'C+ (77–79%)', points: '2.30' },
      { label: 'C (73–76%)', points: '2.00' },
      { label: 'C- (70–72%)', points: '1.70' },
      { label: 'D+ / D / D-', points: '1.30 / 1.00 / 0.70' },
      { label: 'F (<60%)', points: '0.00' },
    ],
  },
  us_5_weighted: {
    id: 'us_5_weighted',
    name: 'US 4.0 Unweighted + 5.0 Weighted Scale',
    shortLabel: 'US Weighted (5.0)',
    regionHint: 'United States · Honors (+0.5) & AP / IB HL / Univ (+1.0)',
    maxDisplay: '5.00',
    maxNumeric: 5.0,
    minPassNumeric: 1.0,
    lowerIsBetter: false,
    supportsWeighting: true,
    gradePlaceholder: 'A, A-, B+, or 93',
    validExamples: 'A+, A, A-, B+, B, B-, C+, C, D, F or 0–100%',
    methodExplanation:
      'Computes BOTH Unweighted GPA (max 4.00) and Weighted GPA (max 5.00) side by side. Weighted bonus adds +0.50 for Honors / IB SL / A-Level and +1.00 for AP / IB HL / University courses (passing grades C- or above, capped at 5.00).',
    conversionGuardrail:
      'Universities often recalculate weighted GPAs using their own internal rubric. Always report both unweighted and weighted values transparently.',
    gradeTable: [
      { label: 'Regular / Standard', points: '+0.00', note: 'Max 4.00' },
      { label: 'Honors / IB SL / A-Level', points: '+0.50', note: 'Max 4.50' },
      { label: 'AP / IB HL / University', points: '+1.00', note: 'Max 5.00' },
    ],
  },
  percentage_100: {
    id: 'percentage_100',
    name: 'Percentage Scale (0–100%)',
    shortLabel: 'Percentage (100%)',
    regionHint: 'Canada, China, and National Percentage Transcripts',
    maxDisplay: '100%',
    maxNumeric: 100,
    minPassNumeric: 60,
    lowerIsBetter: false,
    supportsWeighting: false,
    gradePlaceholder: 'e.g., 93.5',
    validExamples: 'Numeric 0–100',
    methodExplanation:
      'Credit-weighted percentage average: Σ(course percentage × credits) ÷ Σ(credits). Preserves exact native transcript percentage without distortion.',
    conversionGuardrail:
      'Canadian and Chinese admissions offices evaluate native percentage averages directly; no foreign GPA conversion is applied automatically.',
    gradeTable: [
      { label: '90–100%', points: '90–100%', note: 'First-Class / A range' },
      { label: '80–89%', points: '80–89%', note: 'High Honours / A- to B+' },
      { label: '70–79%', points: '70–79%', note: 'Good / B range' },
      { label: '60–69%', points: '60–69%', note: 'Pass' },
    ],
  },
  german_1_to_5: {
    id: 'german_1_to_5',
    name: 'German Grade Scale (1.0 Best – 5.0 Fail)',
    shortLabel: 'German (1.0–5.0)',
    regionHint: 'Germany · Abitur & German University Grading',
    maxDisplay: '1.00 (best)',
    maxNumeric: 1.0,
    minPassNumeric: 4.0,
    lowerIsBetter: true,
    supportsWeighting: false,
    gradePlaceholder: 'e.g., 1.3 or 1.7',
    validExamples: '1.0, 1.3, 1.7, 2.0, 2.3, 2.7, 3.0, 3.3, 3.7, 4.0, 5.0',
    methodExplanation:
      'ECTS / credit-weighted arithmetic mean on the German inverted scale (1.00 = Sehr gut / best, 4.00 = Ausreichend / minimum pass, 5.00 = Fail). Lower numbers indicate stronger performance.',
    conversionGuardrail:
      'Displayed natively on 1.0–5.0 (lower is better). Do not mix inverted German grades with 4.0 ascending scales inside a single average.',
    gradeTable: [
      { label: '1.0 – 1.5', points: 'Sehr gut', note: 'Very Good' },
      { label: '1.6 – 2.5', points: 'Gut', note: 'Good' },
      { label: '2.6 – 3.5', points: 'Befriedigend', note: 'Satisfactory' },
      { label: '3.6 – 4.0', points: 'Ausreichend', note: 'Sufficient (Pass)' },
      { label: '> 4.0 (5.0)', points: 'Nicht ausreichend', note: 'Fail' },
    ],
  },
  ib_7_point: {
    id: 'ib_7_point',
    name: 'IB Diploma Subject Scale (1–7)',
    shortLabel: 'IB (1–7)',
    regionHint: 'International Baccalaureate Diploma Programme',
    maxDisplay: '7.00',
    maxNumeric: 7.0,
    minPassNumeric: 4.0,
    lowerIsBetter: false,
    supportsWeighting: false,
    gradePlaceholder: '1 to 7 (e.g., 7)',
    validExamples: '7, 6, 5, 4, 3, 2, 1',
    methodExplanation:
      'Credit-weighted mean across IB subjects on the 1–7 scale, alongside the sum of subject points (6 core IB subjects max 42 + up to 3 TOK/EE bonus points = 45 max).',
    conversionGuardrail:
      'Universities evaluate IB predicted/final total points directly; IB 1–7 grades are never converted automatically.',
    gradeTable: [
      { label: '7', points: '7.00', note: 'Excellent' },
      { label: '6', points: '6.00', note: 'Very Good' },
      { label: '5', points: '5.00', note: 'Good' },
      { label: '4', points: '4.00', note: 'Satisfactory' },
      { label: '1–3', points: '1.00–3.00', note: 'Mediocre to Very Poor' },
    ],
  },
  uk_a_level: {
    id: 'uk_a_level',
    name: 'UK / Cambridge A-Level Scale (A*–E)',
    shortLabel: 'A-Level (A*–E)',
    regionHint: 'UK & Cambridge International A-Levels',
    maxDisplay: '6.00 (A*)',
    maxNumeric: 6.0,
    minPassNumeric: 1.0,
    lowerIsBetter: false,
    supportsWeighting: false,
    gradePlaceholder: 'A*, A, B, C, D, E',
    validExamples: 'A*, A, B, C, D, E, U',
    methodExplanation:
      'Maps A-Level grades cleanly on a 6-point internal scale (A* = 6, A = 5, B = 4, C = 3, D = 2, E = 1, U = 0) and reports standard UCAS Tariff points (A*=56, A=48, B=40, C=32, D=24, E=16) separately.',
    conversionGuardrail:
      'UK universities review exact A-Level subject grades (e.g., A*A*A) rather than a converted GPA.',
    gradeTable: [
      { label: 'A*', points: '6.00 (56 UCAS)' },
      { label: 'A', points: '5.00 (48 UCAS)' },
      { label: 'B', points: '4.00 (40 UCAS)' },
      { label: 'C', points: '3.00 (32 UCAS)' },
      { label: 'D', points: '2.00 (24 UCAS)' },
      { label: 'E / U', points: '1.00 (16) / 0.00' },
    ],
  },
};

export const EVIDENCE_TYPE_META: Record<
  AcademicEvidenceType,
  {
    label: string;
    shortLabel: string;
    description: string;
    toneClass: string;
    countsAsOfficial: boolean;
  }
> = {
  officially_verified: {
    label: 'Officially Verified Document',
    shortLabel: 'Officially Verified',
    description:
      'Confirmed against an official school transcript, registrar seal, or official exam-board score report.',
    toneClass: 'text-[var(--accent-sage)]',
    countsAsOfficial: true,
  },
  uploaded_unverified: {
    label: 'Uploaded (Unverified)',
    shortLabel: 'Uploaded · Unverified',
    description:
      'Supporting document attached locally, awaiting official institutional or exam-board verification.',
    toneClass: 'text-[var(--accent-sky)]',
    countsAsOfficial: false,
  },
  self_entered: {
    label: 'Self-Entered Information',
    shortLabel: 'Self-Entered',
    description:
      'Typed directly by you without an attached or verified document yet.',
    toneClass: 'text-[var(--accent-earth)]',
    countsAsOfficial: false,
  },
  practice_assessment: {
    label: 'Practice Assessment Result',
    shortLabel: 'Practice Result (Non-Official)',
    description:
      'Mock test, drill, or self-study practice result. Never represented as an official transcript or official test score.',
    toneClass: 'text-[var(--accent-secondary)]',
    countsAsOfficial: false,
  },
};

export interface ParsedCourseGrade {
  valid: boolean;
  unweightedPoints: number | null;
  weightedPoints: number | null;
  weightBonusApplied: number;
  normalizedPercentForChart: number | null; // Strictly for relative intra-system visualization (0..100)
  ucasPoints?: number;
  explanation: string;
  error?: string;
}

export function getWeightBonusForLevel(level: AcademicCourseLevel): number {
  switch (level) {
    case 'AP':
    case 'IB HL':
    case 'University / Undergraduate':
      return 1.0;
    case 'Honors':
    case 'IB SL':
    case 'A-Level':
      return 0.5;
    default:
      return 0;
  }
}

function parseEthiopianUniversityGrade(raw: string): { points: number; label: string } | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  const letterMap: Record<string, number> = {
    'A+': 4.0,
    A: 4.0,
    'A-': 3.75,
    'B+': 3.5,
    B: 3.0,
    'B-': 2.75,
    'C+': 2.5,
    C: 2.0,
    'C-': 1.75,
    D: 1.0,
    F: 0.0,
  };
  if (cleaned in letterMap) {
    return { points: letterMap[cleaned], label: `${cleaned} → ${letterMap[cleaned].toFixed(2)}` };
  }
  const num = Number(cleaned.replace('%', ''));
  if (!Number.isFinite(num)) return null;
  if (num >= 0 && num <= 4.0 && !cleaned.includes('%') && num <= 4) {
    return { points: num, label: `Direct point value ${num.toFixed(2)}/4.00` };
  }
  if (num >= 0 && num <= 100) {
    if (num >= 90) return { points: 4.0, label: `${num}% → A+ (4.00)` };
    if (num >= 85) return { points: 4.0, label: `${num}% → A (4.00)` };
    if (num >= 80) return { points: 3.75, label: `${num}% → A- (3.75)` };
    if (num >= 75) return { points: 3.5, label: `${num}% → B+ (3.50)` };
    if (num >= 70) return { points: 3.0, label: `${num}% → B (3.00)` };
    if (num >= 65) return { points: 2.75, label: `${num}% → B- (2.75)` };
    if (num >= 60) return { points: 2.5, label: `${num}% → C+ (2.50)` };
    if (num >= 50) return { points: 2.0, label: `${num}% → C (2.00)` };
    if (num >= 45) return { points: 1.75, label: `${num}% → C- (1.75)` };
    if (num >= 40) return { points: 1.0, label: `${num}% → D (1.00)` };
    return { points: 0.0, label: `${num}% → F (0.00)` };
  }
  return null;
}

function parseUsLetterOrPercent(raw: string): { points: number; label: string } | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  const letterMap: Record<string, number> = {
    'A+': 4.0,
    A: 4.0,
    'A-': 3.7,
    'B+': 3.3,
    B: 3.0,
    'B-': 2.7,
    'C+': 2.3,
    C: 2.0,
    'C-': 1.7,
    'D+': 1.3,
    D: 1.0,
    'D-': 0.7,
    F: 0.0,
  };
  if (cleaned in letterMap) {
    return { points: letterMap[cleaned], label: `${cleaned} → ${letterMap[cleaned].toFixed(2)}` };
  }
  const num = Number(cleaned.replace('%', ''));
  if (!Number.isFinite(num)) return null;
  if (num >= 0 && num <= 4.0 && !cleaned.includes('%')) {
    return { points: num, label: `Direct point value ${num.toFixed(2)}/4.00` };
  }
  if (num >= 0 && num <= 100) {
    if (num >= 93) return { points: 4.0, label: `${num}% → A (4.00)` };
    if (num >= 90) return { points: 3.7, label: `${num}% → A- (3.70)` };
    if (num >= 87) return { points: 3.3, label: `${num}% → B+ (3.30)` };
    if (num >= 83) return { points: 3.0, label: `${num}% → B (3.00)` };
    if (num >= 80) return { points: 2.7, label: `${num}% → B- (2.70)` };
    if (num >= 77) return { points: 2.3, label: `${num}% → C+ (2.30)` };
    if (num >= 73) return { points: 2.0, label: `${num}% → C (2.00)` };
    if (num >= 70) return { points: 1.7, label: `${num}% → C- (1.70)` };
    if (num >= 67) return { points: 1.3, label: `${num}% → D+ (1.30)` };
    if (num >= 63) return { points: 1.0, label: `${num}% → D (1.00)` };
    if (num >= 60) return { points: 0.7, label: `${num}% → D- (0.70)` };
    return { points: 0.0, label: `${num}% → F (0.00)` };
  }
  return null;
}

export function parseCourseGrade(
  gradeInput: string,
  gradingSystem: GpaScaleSystemId,
  academicLevel: AcademicCourseLevel
): ParsedCourseGrade {
  const trimmed = gradeInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      unweightedPoints: null,
      weightedPoints: null,
      weightBonusApplied: 0,
      normalizedPercentForChart: null,
      explanation: 'No grade entered',
      error: 'Enter a grade in the selected scale.',
    };
  }

  switch (gradingSystem) {
    case 'ethiopian_university_4': {
      const parsed = parseEthiopianUniversityGrade(trimmed);
      if (!parsed) {
        return {
          valid: false,
          unweightedPoints: null,
          weightedPoints: null,
          weightBonusApplied: 0,
          normalizedPercentForChart: null,
          explanation: 'Unrecognized Ethiopian 4.0 grade',
          error: 'Use A+, A, A-, B+, B, B-, C+, C, C-, D, F, a 0–4.0 number, or a 0–100% score.',
        };
      }
      return {
        valid: true,
        unweightedPoints: parsed.points,
        weightedPoints: null,
        weightBonusApplied: 0,
        normalizedPercentForChart: Math.round((parsed.points / 4.0) * 100),
        explanation: parsed.label,
      };
    }

    case 'ethiopian_secondary_100':
    case 'percentage_100': {
      const num = Number(trimmed.replace('%', ''));
      if (!Number.isFinite(num) || num < 0 || num > 100) {
        return {
          valid: false,
          unweightedPoints: null,
          weightedPoints: null,
          weightBonusApplied: 0,
          normalizedPercentForChart: null,
          explanation: 'Invalid percentage',
          error: 'Enter a numeric percentage between 0 and 100.',
        };
      }
      return {
        valid: true,
        unweightedPoints: num,
        weightedPoints: null,
        weightBonusApplied: 0,
        normalizedPercentForChart: Math.round(num),
        explanation: `${num.toFixed(1)}% (native percentage)`,
      };
    }

    case 'us_4_unweighted': {
      const parsed = parseUsLetterOrPercent(trimmed);
      if (!parsed) {
        return {
          valid: false,
          unweightedPoints: null,
          weightedPoints: null,
          weightBonusApplied: 0,
          normalizedPercentForChart: null,
          explanation: 'Unrecognized US 4.0 grade',
          error: 'Use A+ through F, a 0–4.0 number, or a 0–100% score.',
        };
      }
      return {
        valid: true,
        unweightedPoints: parsed.points,
        weightedPoints: null,
        weightBonusApplied: 0,
        normalizedPercentForChart: Math.round((parsed.points / 4.0) * 100),
        explanation: parsed.label,
      };
    }

    case 'us_5_weighted': {
      const parsed = parseUsLetterOrPercent(trimmed);
      if (!parsed) {
        return {
          valid: false,
          unweightedPoints: null,
          weightedPoints: null,
          weightBonusApplied: 0,
          normalizedPercentForChart: null,
          explanation: 'Unrecognized US weighted grade',
          error: 'Use A+ through F, a 0–4.0 number, or a 0–100% score.',
        };
      }
      const bonus = parsed.points >= 1.7 ? getWeightBonusForLevel(academicLevel) : 0;
      const weighted = Math.min(5.0, parsed.points + bonus);
      return {
        valid: true,
        unweightedPoints: parsed.points,
        weightedPoints: weighted,
        weightBonusApplied: bonus,
        normalizedPercentForChart: Math.round((parsed.points / 4.0) * 100),
        explanation:
          bonus > 0
            ? `${parsed.label} (+${bonus.toFixed(1)} ${academicLevel} weight → ${weighted.toFixed(2)})`
            : `${parsed.label} (no level bonus)`,
      };
    }

    case 'german_1_to_5': {
      const num = Number(trimmed.replace(',', '.'));
      if (!Number.isFinite(num) || num < 1.0 || num > 5.0) {
        return {
          valid: false,
          unweightedPoints: null,
          weightedPoints: null,
          weightBonusApplied: 0,
          normalizedPercentForChart: null,
          explanation: 'Invalid German grade',
          error: 'Enter a German grade from 1.0 (best) to 5.0 (fail).',
        };
      }
      const normalized = Math.max(0, Math.min(100, Math.round(((5.0 - num) / 4.0) * 100)));
      return {
        valid: true,
        unweightedPoints: num,
        weightedPoints: null,
        weightBonusApplied: 0,
        normalizedPercentForChart: normalized,
        explanation: `${num.toFixed(2)} on German 1.0–5.0 scale`,
      };
    }

    case 'ib_7_point': {
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < 1 || num > 7) {
        return {
          valid: false,
          unweightedPoints: null,
          weightedPoints: null,
          weightBonusApplied: 0,
          normalizedPercentForChart: null,
          explanation: 'Invalid IB grade',
          error: 'Enter an IB subject grade between 1 and 7.',
        };
      }
      return {
        valid: true,
        unweightedPoints: num,
        weightedPoints: null,
        weightBonusApplied: 0,
        normalizedPercentForChart: Math.round((num / 7) * 100),
        explanation: `${num}/7 IB subject points`,
      };
    }

    case 'uk_a_level': {
      const cleaned = trimmed.toUpperCase().replace(/\s+/g, '');
      const map: Record<string, { pts: number; ucas: number }> = {
        'A*': { pts: 6, ucas: 56 },
        A: { pts: 5, ucas: 48 },
        B: { pts: 4, ucas: 40 },
        C: { pts: 3, ucas: 32 },
        D: { pts: 2, ucas: 24 },
        E: { pts: 1, ucas: 16 },
        U: { pts: 0, ucas: 0 },
      };
      const hit = map[cleaned];
      if (!hit) {
        return {
          valid: false,
          unweightedPoints: null,
          weightedPoints: null,
          weightBonusApplied: 0,
          normalizedPercentForChart: null,
          explanation: 'Invalid A-Level grade',
          error: 'Enter A*, A, B, C, D, E, or U.',
        };
      }
      return {
        valid: true,
        unweightedPoints: hit.pts,
        weightedPoints: null,
        weightBonusApplied: 0,
        normalizedPercentForChart: Math.round((hit.pts / 6) * 100),
        ucasPoints: hit.ucas,
        explanation: `${cleaned} (${hit.pts}/6 · ${hit.ucas} UCAS points)`,
      };
    }
  }
}

export interface GpaCalculationSummary {
  gradingSystem: GpaScaleSystemId;
  scaleDef: GpaScaleDefinition;
  includedCourses: { course: AcademicCourseRecord; parsed: ParsedCourseGrade }[];
  excludedPracticeCount: number;
  invalidCount: number;
  totalCredits: number;
  totalQualityPointsUnweighted: number;
  totalQualityPointsWeighted: number | null;
  unweightedGpa: number | null;
  weightedGpa: number | null;
  ucasTotal?: number;
  ibPointsTotal?: number;
  formattedUnweighted: string;
  formattedWeighted: string | null;
  formulaText: string;
  evidenceBreakdown: Record<AcademicEvidenceType, number>;
  termBreakdown: {
    term: string;
    latestDate: string;
    courseCount: number;
    credits: number;
    unweightedGpa: number;
    weightedGpa: number | null;
    formattedUnweighted: string;
    dominantEvidence: AcademicEvidenceType;
  }[];
}

export function calculateGpaForSystem(
  courses: AcademicCourseRecord[],
  gradingSystem: GpaScaleSystemId,
  options?: { includePractice?: boolean }
): GpaCalculationSummary {
  const scaleDef = GPA_GRADING_SYSTEMS[gradingSystem];
  const includePractice = Boolean(options?.includePractice);

  const evidenceBreakdown: Record<AcademicEvidenceType, number> = {
    officially_verified: 0,
    uploaded_unverified: 0,
    self_entered: 0,
    practice_assessment: 0,
  };

  const matchingSystemCourses = courses.filter((c) => c.gradingSystem === gradingSystem);
  let excludedPracticeCount = 0;
  let invalidCount = 0;

  const includedCourses: { course: AcademicCourseRecord; parsed: ParsedCourseGrade }[] = [];

  for (const course of matchingSystemCourses) {
    evidenceBreakdown[course.evidenceType] = (evidenceBreakdown[course.evidenceType] ?? 0) + 1;
    if (course.evidenceType === 'practice_assessment' && !includePractice) {
      excludedPracticeCount += 1;
      continue;
    }
    const parsed = parseCourseGrade(course.gradeInput, gradingSystem, course.academicLevel);
    if (!parsed.valid || parsed.unweightedPoints === null || course.credits <= 0) {
      invalidCount += 1;
      continue;
    }
    includedCourses.push({ course, parsed });
  }

  let totalCredits = 0;
  let totalQualityPointsUnweighted = 0;
  let totalQualityPointsWeighted = 0;
  let ucasTotal = 0;
  let ibPointsTotal = 0;

  for (const item of includedCourses) {
    const cr = item.course.credits;
    totalCredits += cr;
    totalQualityPointsUnweighted += item.parsed.unweightedPoints! * cr;
    if (scaleDef.supportsWeighting && item.parsed.weightedPoints !== null) {
      totalQualityPointsWeighted += item.parsed.weightedPoints * cr;
    }
    if (item.parsed.ucasPoints !== undefined) {
      ucasTotal += item.parsed.ucasPoints;
    }
    if (gradingSystem === 'ib_7_point') {
      ibPointsTotal += item.parsed.unweightedPoints!;
    }
  }

  const unweightedGpa =
    totalCredits > 0 ? totalQualityPointsUnweighted / totalCredits : null;
  const weightedGpa =
    scaleDef.supportsWeighting && totalCredits > 0
      ? totalQualityPointsWeighted / totalCredits
      : null;

  const formatVal = (val: number | null) => {
    if (val === null) return '—';
    if (gradingSystem === 'ethiopian_secondary_100' || gradingSystem === 'percentage_100') {
      return `${val.toFixed(1)}%`;
    }
    return val.toFixed(2);
  };

  // Group by term chronologically
  const termMap = new Map<
    string,
    {
      term: string;
      latestDate: string;
      items: { course: AcademicCourseRecord; parsed: ParsedCourseGrade }[];
    }
  >();

  for (const item of includedCourses) {
    const key = item.course.term.trim() || 'Unspecified Term';
    const existing = termMap.get(key);
    if (!existing) {
      termMap.set(key, {
        term: key,
        latestDate: item.course.recordedDate || item.course.updatedAt.slice(0, 10),
        items: [item],
      });
    } else {
      existing.items.push(item);
      const d = item.course.recordedDate || item.course.updatedAt.slice(0, 10);
      if (d > existing.latestDate) existing.latestDate = d;
    }
  }

  const termBreakdown = Array.from(termMap.values())
    .map((group) => {
      let crSum = 0;
      let uwSum = 0;
      let wSum = 0;
      const evCounts: Record<AcademicEvidenceType, number> = {
        officially_verified: 0,
        uploaded_unverified: 0,
        self_entered: 0,
        practice_assessment: 0,
      };
      for (const it of group.items) {
        crSum += it.course.credits;
        uwSum += it.parsed.unweightedPoints! * it.course.credits;
        if (scaleDef.supportsWeighting && it.parsed.weightedPoints !== null) {
          wSum += it.parsed.weightedPoints * it.course.credits;
        }
        evCounts[it.course.evidenceType] += 1;
      }
      const uw = crSum > 0 ? uwSum / crSum : 0;
      const w = scaleDef.supportsWeighting && crSum > 0 ? wSum / crSum : null;
      const dominantEvidence: AcademicEvidenceType =
        evCounts.officially_verified === group.items.length
          ? 'officially_verified'
          : evCounts.uploaded_unverified > 0
          ? 'uploaded_unverified'
          : evCounts.practice_assessment === group.items.length
          ? 'practice_assessment'
          : 'self_entered';

      return {
        term: group.term,
        latestDate: group.latestDate,
        courseCount: group.items.length,
        credits: crSum,
        unweightedGpa: uw,
        weightedGpa: w,
        formattedUnweighted: formatVal(uw),
        dominantEvidence,
      };
    })
    .sort((a, b) => a.latestDate.localeCompare(b.latestDate));

  const formulaText =
    totalCredits > 0
      ? `${totalQualityPointsUnweighted.toFixed(2)} quality points ÷ ${totalCredits.toFixed(
          totalCredits % 1 === 0 ? 0 : 1
        )} credits = ${formatVal(unweightedGpa)}`
      : 'Add at least one graded non-practice course in this scale to compute GPA.';

  return {
    gradingSystem,
    scaleDef,
    includedCourses,
    excludedPracticeCount,
    invalidCount,
    totalCredits,
    totalQualityPointsUnweighted,
    totalQualityPointsWeighted: scaleDef.supportsWeighting ? totalQualityPointsWeighted : null,
    unweightedGpa,
    weightedGpa,
    ucasTotal: gradingSystem === 'uk_a_level' ? ucasTotal : undefined,
    ibPointsTotal: gradingSystem === 'ib_7_point' ? ibPointsTotal : undefined,
    formattedUnweighted: formatVal(unweightedGpa),
    formattedWeighted: weightedGpa !== null ? formatVal(weightedGpa) : null,
    formulaText,
    evidenceBreakdown,
    termBreakdown,
  };
}

/**
 * Explicit opt-in Bavarian Formula calculator (standard German uni-assist formula).
 * Never runs automatically on Ethiopian grades — only when explicitly requested by user with disclosed Nmax/Nmin.
 */
export function computeModifiedBavarianEstimate(params: {
  studentGrade: number;
  maxPossibleGrade: number;
  minPassingGrade: number;
}): { germanGrade: number; formulaDisplay: string; valid: boolean; error?: string } {
  const { studentGrade, maxPossibleGrade, minPassingGrade } = params;
  if (maxPossibleGrade <= minPassingGrade) {
    return {
      germanGrade: 0,
      formulaDisplay: '',
      valid: false,
      error: 'Maximum grade (Nmax) must be strictly greater than minimum passing grade (Nmin).',
    };
  }
  if (studentGrade > maxPossibleGrade || studentGrade < minPassingGrade) {
    return {
      germanGrade: 0,
      formulaDisplay: '',
      valid: false,
      error: `Grade (${studentGrade}) must fall between Nmin (${minPassingGrade}) and Nmax (${maxPossibleGrade}).`,
    };
  }
  const raw = 1 + 3 * ((maxPossibleGrade - studentGrade) / (maxPossibleGrade - minPassingGrade));
  const clamped = Math.max(1.0, Math.min(4.0, Math.round(raw * 100) / 100));
  return {
    germanGrade: clamped,
    formulaDisplay: `1 + 3 × (${maxPossibleGrade} − ${studentGrade.toFixed(2)}) ÷ (${maxPossibleGrade} − ${minPassingGrade}) = ${clamped.toFixed(2)}`,
    valid: true,
  };
}

/**
 * Explicit opt-in Ethiopian University 4.0 -> US 4.0 Course-by-Course Recalculation Reference.
 * Transparently shows the difference between Ethiopian points (A-=3.75, B+=3.50, B-=2.75, C+=2.50)
 * and standard US letter points (A-=3.70, B+=3.30, B-=2.70, C+=2.30).
 */
export function computeEthiopianToUsCourseByCourseReference(
  courses: AcademicCourseRecord[]
): {
  valid: boolean;
  ethiopianGpa: number | null;
  usCourseRecalcGpa: number | null;
  courseCount: number;
  explanation: string;
} {
  const ethCourses = courses.filter(
    (c) => c.gradingSystem === 'ethiopian_university_4' && c.evidenceType !== 'practice_assessment'
  );
  if (ethCourses.length === 0) {
    return {
      valid: false,
      ethiopianGpa: null,
      usCourseRecalcGpa: null,
      courseCount: 0,
      explanation:
        'Add Ethiopian Higher Education 4.0 courses to compare native Ethiopian points against US course-by-course letter points.',
    };
  }

  let credits = 0;
  let ethSum = 0;
  let usSum = 0;
  let count = 0;

  for (const c of ethCourses) {
    const ethParsed = parseEthiopianUniversityGrade(c.gradeInput);
    if (!ethParsed || c.credits <= 0) continue;
    // Map Ethiopian letter/percent to US letter point conservatively using the Ethiopian letter achieved
    const cleaned = c.gradeInput.trim().toUpperCase();
    let usPts: number;
    if (cleaned === 'A+' || cleaned === 'A' || ethParsed.points >= 4.0) usPts = 4.0;
    else if (cleaned === 'A-' || ethParsed.points >= 3.75) usPts = 3.7;
    else if (cleaned === 'B+' || ethParsed.points >= 3.5) usPts = 3.3;
    else if (cleaned === 'B' || ethParsed.points >= 3.0) usPts = 3.0;
    else if (cleaned === 'B-' || ethParsed.points >= 2.75) usPts = 2.7;
    else if (cleaned === 'C+' || ethParsed.points >= 2.5) usPts = 2.3;
    else if (cleaned === 'C' || ethParsed.points >= 2.0) usPts = 2.0;
    else if (cleaned === 'C-' || ethParsed.points >= 1.75) usPts = 1.7;
    else if (cleaned === 'D' || ethParsed.points >= 1.0) usPts = 1.0;
    else usPts = 0.0;

    credits += c.credits;
    ethSum += ethParsed.points * c.credits;
    usSum += usPts * c.credits;
    count += 1;
  }

  if (credits <= 0) {
    return {
      valid: false,
      ethiopianGpa: null,
      usCourseRecalcGpa: null,
      courseCount: 0,
      explanation: 'No valid credit-bearing Ethiopian 4.0 courses found.',
    };
  }

  return {
    valid: true,
    ethiopianGpa: ethSum / credits,
    usCourseRecalcGpa: usSum / credits,
    courseCount: count,
    explanation:
      'Recalculated course-by-course by mapping each Ethiopian letter grade (A- 3.75→3.70, B+ 3.50→3.30, B- 2.75→2.70, C+ 2.50→2.30) to US 4.0 letter points. Unofficial reference only; admitting universities and WES/ECE determine official foreign conversions.',
  };
}

/* ============================================================================
 * PERSONAL ACADEMIC ASSESSMENT & GRAPH DATA BUILDER
 * Strictly real recorded data — ZERO fabricated scores or fake completion %.
 * ========================================================================== */

export interface SubjectPerformanceItem {
  subjectArea: string;
  courseCount: number;
  totalCredits: number;
  normalizedPct: number; // 0..100 for consistent bar visualization
  nativeSummary: string;
  evidenceTypes: AcademicEvidenceType[];
  source: 'coursework' | 'practice_assessment';
}

export interface PracticeTrendPoint {
  id: string;
  date: string;
  domain: string;
  title: string;
  scorePercent: number;
  rawScoreDisplay: string;
}

export interface AcademicMissingItem {
  key: string;
  section: string;
  label: string;
  detail: string;
  priority: 'Required' | 'Recommended' | 'Verification Needed';
}

export interface PersonalAcademicAssessmentReport {
  evidenceInventory: Record<AcademicEvidenceType, number>;
  subjectCoursePerformance: SubjectPerformanceItem[];
  subjectPracticePerformance: SubjectPerformanceItem[];
  strengths: {
    subject: string;
    detail: string;
    evidenceType: AcademicEvidenceType;
    source: 'coursework' | 'practice_assessment';
  }[];
  weakerAreas: {
    subject: string;
    detail: string;
    evidenceType: AcademicEvidenceType;
    source: 'coursework' | 'practice_assessment';
  }[];
  missingItems: AcademicMissingItem[];
  practiceTrendPoints: PracticeTrendPoint[];
  gpaTimelinePoints: {
    id: string;
    label: string;
    date: string;
    value: number;
    formatted: string;
    scaleLabel: string;
    gradingSystem: GpaScaleSystemId;
    evidenceType: AcademicEvidenceType;
    source: 'snapshot' | 'term_courses';
  }[];
}

export function buildPersonalAcademicAssessment(
  profile: StudentAcademicProfile,
  activities: ActivityRecord[]
): PersonalAcademicAssessmentReport {
  const courses = profile.courses ?? [];
  const awards = profile.academicAwards ?? [];
  const documents = profile.academicDocuments ?? [];
  const gpaHistory = profile.gpaHistory ?? [];

  // 1. Strict 4-tier Evidence Inventory across actual recorded items
  const evidenceInventory: Record<AcademicEvidenceType, number> = {
    officially_verified: 0,
    uploaded_unverified: 0,
    self_entered: 0,
    practice_assessment: 0,
  };

  // Profile-level GPA record
  if (profile.reportedGpa.trim()) {
    const gpaEv: AcademicEvidenceType = profile.gpaVerified
      ? 'officially_verified'
      : profile.transcriptFileRef?.trim()
      ? 'uploaded_unverified'
      : profile.gpaEvidenceType === 'practice_assessment'
      ? 'practice_assessment'
      : 'self_entered';
    evidenceInventory[gpaEv] += 1;
  }

  // Secondary qualification record
  if (profile.secondaryQualification?.trim() || profile.secondaryExamScore?.trim()) {
    const secEv: AcademicEvidenceType =
      profile.secondaryEvidenceType ??
      (profile.secondaryDocumentRef?.trim() ? 'uploaded_unverified' : 'self_entered');
    evidenceInventory[secEv] += 1;
  }

  // Standardized tests on profile
  const testChecks: { hasVal: boolean; verified: boolean; ev?: AcademicEvidenceType }[] = [
    { hasVal: profile.satScore !== null, verified: profile.satVerified, ev: profile.satEvidenceType },
    {
      hasVal: profile.actScore !== undefined && profile.actScore !== null,
      verified: Boolean(profile.actVerified),
      ev: profile.actEvidenceType,
    },
    {
      hasVal: profile.ieltsScore !== null,
      verified: profile.ieltsVerified,
      ev: profile.ieltsEvidenceType,
    },
    {
      hasVal: profile.toeflScore !== undefined && profile.toeflScore !== null,
      verified: Boolean(profile.toeflVerified),
      ev: profile.toeflEvidenceType,
    },
    { hasVal: profile.detScore !== null, verified: profile.detVerified, ev: profile.detEvidenceType },
    {
      hasVal: Boolean(profile.germanLevel?.trim()),
      verified: Boolean(profile.germanVerified),
      ev: profile.germanEvidenceType,
    },
    {
      hasVal: Boolean(profile.hskLevel?.trim()),
      verified: Boolean(profile.hskVerified),
      ev: profile.hskEvidenceType,
    },
  ];
  for (const t of testChecks) {
    if (!t.hasVal) continue;
    const ev: AcademicEvidenceType = t.verified
      ? 'officially_verified'
      : t.ev ?? 'self_entered';
    evidenceInventory[ev] += 1;
  }

  // Courses, Awards, Documents
  for (const c of courses) {
    evidenceInventory[c.evidenceType] = (evidenceInventory[c.evidenceType] ?? 0) + 1;
  }
  for (const a of awards) {
    evidenceInventory[a.evidenceType] = (evidenceInventory[a.evidenceType] ?? 0) + 1;
  }
  for (const d of documents) {
    evidenceInventory[d.evidenceType] = (evidenceInventory[d.evidenceType] ?? 0) + 1;
  }

  // Practice assessments logged in Learning Academy / Activities
  const assessedActivities = activities
    .filter((a) => {
      const ass = a.assessment;
      if (!ass) return false;
      const hasRaw =
        typeof ass.rawScore === 'number' &&
        typeof ass.maxScore === 'number' &&
        ass.maxScore > 0;
      const hasQuestions = ass.totalQuestions > 0;
      return hasRaw || hasQuestions;
    })
    .sort((a, b) => a.activityDate.localeCompare(b.activityDate));
  evidenceInventory.practice_assessment += assessedActivities.length;

  // 2. Subject Performance from recorded non-practice courses
  const courseSubjectMap = new Map<
    string,
    {
      pcts: number[];
      credits: number;
      grades: string[];
      evs: Set<AcademicEvidenceType>;
    }
  >();

  for (const c of courses) {
    if (c.evidenceType === 'practice_assessment') continue;
    const parsed = parseCourseGrade(c.gradeInput, c.gradingSystem, c.academicLevel);
    if (!parsed.valid || parsed.normalizedPercentForChart === null) continue;
    const key = c.subjectArea.trim() || 'General Studies';
    const cur = courseSubjectMap.get(key) ?? {
      pcts: [],
      credits: 0,
      grades: [],
      evs: new Set<AcademicEvidenceType>(),
    };
    cur.pcts.push(parsed.normalizedPercentForChart);
    cur.credits += c.credits;
    cur.grades.push(c.gradeInput.trim());
    cur.evs.add(c.evidenceType);
    courseSubjectMap.set(key, cur);
  }

  const subjectCoursePerformance: SubjectPerformanceItem[] = Array.from(courseSubjectMap.entries())
    .map(([subjectArea, entry]) => {
      const avgPct = Math.round(
        entry.pcts.reduce((acc, v) => acc + v, 0) / entry.pcts.length
      );
      return {
        subjectArea,
        courseCount: entry.pcts.length,
        totalCredits: entry.credits,
        normalizedPct: avgPct,
        nativeSummary: entry.grades.slice(0, 4).join(', '),
        evidenceTypes: Array.from(entry.evs),
        source: 'coursework' as const,
      };
    })
    .sort((a, b) => b.normalizedPct - a.normalizedPct);

  // 3. Separate Practice Assessment Performance by Domain
  const practiceDomainMap = new Map<string, { pcts: number[]; raw: string[] }>();
  const practiceTrendPoints: PracticeTrendPoint[] = [];

  for (const act of assessedActivities) {
    const ass = act.assessment!;
    const hasRaw =
      typeof ass.rawScore === 'number' &&
      typeof ass.maxScore === 'number' &&
      ass.maxScore > 0;
    const scoreVal = hasRaw ? ass.rawScore! : ass.correctCount;
    const maxVal = hasRaw ? ass.maxScore! : ass.totalQuestions;
    const pct = Math.max(0, Math.min(100, Math.round((scoreVal / (maxVal || 1)) * 100)));
    const dom = ass.domain;
    const cur = practiceDomainMap.get(dom) ?? { pcts: [], raw: [] };
    cur.pcts.push(pct);
    cur.raw.push(`${scoreVal}/${maxVal}`);
    practiceDomainMap.set(dom, cur);

    practiceTrendPoints.push({
      id: act.id,
      date: act.activityDate,
      domain: dom,
      title: act.title,
      scorePercent: pct,
      rawScoreDisplay: `${scoreVal}/${maxVal} (${pct}%)`,
    });
  }

  const subjectPracticePerformance: SubjectPerformanceItem[] = Array.from(
    practiceDomainMap.entries()
  )
    .map(([subjectArea, entry]) => {
      const avgPct = Math.round(
        entry.pcts.reduce((acc, v) => acc + v, 0) / entry.pcts.length
      );
      return {
        subjectArea,
        courseCount: entry.pcts.length,
        totalCredits: 0,
        normalizedPct: avgPct,
        nativeSummary: `Avg ${avgPct}% across ${entry.pcts.length} practice set${
          entry.pcts.length === 1 ? '' : 's'
        }`,
        evidenceTypes: ['practice_assessment' as AcademicEvidenceType],
        source: 'practice_assessment' as const,
      };
    })
    .sort((a, b) => b.normalizedPct - a.normalizedPct);

  // 4. Strengths & Weaker Areas (strictly from real recorded coursework + practice results)
  const strengths: PersonalAcademicAssessmentReport['strengths'] = [];
  const weakerAreas: PersonalAcademicAssessmentReport['weakerAreas'] = [];

  for (const s of subjectCoursePerformance) {
    const dominantEv: AcademicEvidenceType = s.evidenceTypes.includes('officially_verified')
      ? 'officially_verified'
      : s.evidenceTypes.includes('uploaded_unverified')
      ? 'uploaded_unverified'
      : 'self_entered';
    if (s.normalizedPct >= 85) {
      strengths.push({
        subject: s.subjectArea,
        detail: `${s.courseCount} course${s.courseCount === 1 ? '' : 's'} (${s.nativeSummary})`,
        evidenceType: dominantEv,
        source: 'coursework',
      });
    } else if (s.normalizedPct < 75) {
      weakerAreas.push({
        subject: s.subjectArea,
        detail: `${s.courseCount} course${s.courseCount === 1 ? '' : 's'} (${s.nativeSummary}) — below strong threshold`,
        evidenceType: dominantEv,
        source: 'coursework',
      });
    }
  }

  for (const p of subjectPracticePerformance) {
    if (p.normalizedPct >= 82) {
      strengths.push({
        subject: `${p.subjectArea} (Practice)`,
        detail: p.nativeSummary,
        evidenceType: 'practice_assessment',
        source: 'practice_assessment',
      });
    } else if (p.normalizedPct < 72) {
      weakerAreas.push({
        subject: `${p.subjectArea} (Practice)`,
        detail: `${p.nativeSummary} — prioritize targeted review`,
        evidenceType: 'practice_assessment',
        source: 'practice_assessment',
      });
    }
  }

  // 5. Missing Information & Evidence Verification Audit (NO fake % score)
  const missingItems: AcademicMissingItem[] = [];

  if (!profile.countryOfStudy?.trim() || !profile.educationalSystem?.trim()) {
    missingItems.push({
      key: 'country_system',
      section: 'Country & Educational System',
      label: 'Country of study or educational system not recorded',
      detail:
        'Specify your country and national/international curriculum so university eligibility checks can interpret your academic pathway accurately.',
      priority: 'Required',
    });
  }
  if (!profile.currentAcademicStatus || !profile.currentInstitution?.trim()) {
    missingItems.push({
      key: 'current_status',
      section: 'Current Academic Status',
      label: 'Current institution or enrollment status missing',
      detail:
        'Record whether you are a secondary student, gap-year applicant, or current undergraduate (needed to distinguish first-year vs transfer pathways).',
      priority: 'Required',
    });
  }
  if (!profile.secondarySchoolName?.trim() || !profile.secondaryQualification?.trim()) {
    missingItems.push({
      key: 'secondary_history',
      section: 'Secondary History',
      label: 'Secondary school qualification not recorded',
      detail:
        'Add your secondary school name and leaving qualification (e.g., ESSLCE, IB Diploma, A-Levels, High School Diploma).',
      priority: 'Required',
    });
  }
  if (!profile.reportedGpa.trim()) {
    missingItems.push({
      key: 'reported_gpa',
      section: 'GPA & Transcript',
      label: 'Academic GPA not recorded yet',
      detail:
        'Enter your GPA on your native grading scale or compute it in the GPA Calculator tab.',
      priority: 'Required',
    });
  } else if (!profile.gpaVerified) {
    missingItems.push({
      key: 'gpa_verification',
      section: 'GPA & Transcript',
      label: profile.transcriptFileRef?.trim()
        ? 'Uploaded transcript awaiting official verification'
        : 'Reported GPA is self-entered without an official transcript',
      detail:
        'Admissions assessments distinguish self-entered and locally uploaded transcripts from officially verified school records.',
      priority: 'Verification Needed',
    });
  }
  if (courses.length === 0) {
    missingItems.push({
      key: 'coursework_list',
      section: 'Coursework & GPA Calculator',
      label: 'No individual subjects or courses recorded',
      detail:
        'Add your Mathematics, Computer Science, Physics, English, and core subjects to analyze strengths, weaker areas, and term GPA trends.',
      priority: 'Recommended',
    });
  }
  if (
    profile.satScore === null &&
    (profile.actScore === undefined || profile.actScore === null)
  ) {
    missingItems.push({
      key: 'sat_act',
      section: 'Standardized Tests',
      label: 'No official SAT or ACT score recorded',
      detail:
        'Required for test-required US institutions (e.g., MIT, Harvard, Caltech, Stanford, Yale, Brown). Leave blank if not yet taken.',
      priority: 'Recommended',
    });
  }
  if (
    profile.ieltsScore === null &&
    (profile.toeflScore === undefined || profile.toeflScore === null) &&
    profile.detScore === null
  ) {
    missingItems.push({
      key: 'english_proficiency',
      section: 'Standardized Tests',
      label: 'No English proficiency score recorded (IELTS, TOEFL, or DET)',
      detail:
        'Most international English-taught undergraduate programs require IELTS Academic, TOEFL iBT, or Duolingo English Test.',
      priority: 'Recommended',
    });
  }

  // 6. Chronological GPA Timeline for Graph (prefers saved snapshots; falls back to term breakdown on active scale)
  const activeSystem: GpaScaleSystemId = profile.gpaScaleSystem ?? 'ethiopian_university_4';
  const snapshotPoints = [...gpaHistory]
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
    .map((snap) => ({
      id: snap.id,
      label: snap.termLabel,
      date: snap.recordedAt.slice(0, 10),
      value: snap.unweightedGpa,
      formatted:
        snap.gradingSystem === 'ethiopian_secondary_100' ||
        snap.gradingSystem === 'percentage_100'
          ? `${snap.unweightedGpa.toFixed(1)}%`
          : snap.unweightedGpa.toFixed(2),
      scaleLabel: snap.nativeScaleLabel,
      gradingSystem: snap.gradingSystem,
      evidenceType: snap.evidenceType,
      source: 'snapshot' as const,
    }));

  const activeCalc = calculateGpaForSystem(courses, activeSystem);
  const termCoursePoints = activeCalc.termBreakdown.map((t, idx) => ({
    id: `term_${idx}_${t.term}`,
    label: t.term,
    date: t.latestDate,
    value: t.unweightedGpa,
    formatted: t.formattedUnweighted,
    scaleLabel: activeCalc.scaleDef.maxDisplay,
    gradingSystem: activeSystem,
    evidenceType: t.dominantEvidence,
    source: 'term_courses' as const,
  }));

  const gpaTimelinePoints =
    snapshotPoints.length >= 2
      ? snapshotPoints
      : termCoursePoints.length > 0
      ? termCoursePoints
      : snapshotPoints;

  return {
    evidenceInventory,
    subjectCoursePerformance,
    subjectPracticePerformance,
    strengths,
    weakerAreas,
    missingItems,
    practiceTrendPoints,
    gpaTimelinePoints,
  };
}
