import {
  getScholarshipStructuredMeta,
  RESEARCHED_SCHOLARSHIP_CATALOG,
  ResearchedScholarship,
  SCHOLARSHIP_COUNTRIES,
  SCHOLARSHIP_FUNDING_TIERS,
  ScholarshipFundingTier,
} from '../data/scholarshipCatalog';
import {
  ActivityRecord,
  AssessmentDomain,
  EssayEntry,
  ExtracurricularRecord,
  JournalEntry,
  OpportunityApplicationStatus,
  OpportunityRecord,
  ScholarshipCountryKey,
  StudentAcademicProfile,
} from '../types/foundation';
import {
  evaluateScholarshipEligibility,
  SCHOLARSHIP_ELIGIBILITY_STATE_LABELS,
  ScholarshipEligibilityEvaluation,
  ScholarshipEligibilityState,
} from './evidenceEngine';

export interface ApproachingDeadlineItem {
  id: string;
  title: string;
  provider: string;
  country?: ScholarshipCountryKey;
  dateDisplay: string;
  daysUntil: number | null;
  source: 'calendar_milestone' | 'tracked_opportunity';
  statusLabel: string;
  officialUrl?: string;
}

export interface MissingDocumentTally {
  id: string;
  label: string;
  affectedCount: number;
  actionLabel: string;
  targetSection:
    | 'profile'
    | 'essay_studio'
    | 'learning_intelligence'
    | 'extracurricular_radar'
    | 'university_explorer'
    | 'journals_library';
  targetDomain?: AssessmentDomain;
  openCourse?: boolean;
  radarTab?: 'extracurriculars' | 'radar';
}

export interface ScholarshipAnalyticsSummary {
  catalogTotalCount: number;
  opportunitiesResearchedCount: number;
  scholarshipJournalNotesCount: number;
  opportunitiesSavedCount: number;
  calendarMilestonesCount: number;
  approachingDeadlines: ApproachingDeadlineItem[];
  eligibilityDistributionCatalog: {
    state: ScholarshipEligibilityState;
    label: string;
    count: number;
  }[];
  eligibilityDistributionSaved: {
    state: ScholarshipEligibilityState;
    label: string;
    count: number;
  }[];
  fundingTierDistributionCatalog: {
    tier: ScholarshipFundingTier;
    count: number;
  }[];
  savedByCountry: {
    country: ScholarshipCountryKey;
    label: string;
    catalogCount: number;
    savedCount: number;
  }[];
  missingDocumentsScope: 'saved' | 'catalog';
  missingDocumentsSummary: MissingDocumentTally[];
  applicationPipeline: {
    status: OpportunityApplicationStatus;
    label: string;
    count: number;
  }[];
  evaluationsById: Record<string, ScholarshipEligibilityEvaluation>;
}

const PIPELINE_STEPS: { status: OpportunityApplicationStatus; label: string }[] = [
  { status: 'discovered', label: 'Discovered' },
  { status: 'researching', label: 'Researching' },
  { status: 'planned', label: 'Planned' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'submitted', label: 'Submitted' },
  { status: 'outcome_recorded', label: 'Outcome Recorded' },
];

const ELIGIBILITY_ORDER: ScholarshipEligibilityState[] = [
  'eligible',
  'potentially_eligible',
  'unverified',
  'missing_information',
  'ineligible',
];

function tryParseDeadlineDate(raw: string): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 1. Direct YYYY-MM-DD match
  const isoMatch = trimmed.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) {
    const d = new Date(`${isoMatch[1]}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // 2. Explicit Month Day, Year match
  const fullDateMatch = trimmed.match(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:,\s*(20\d{2}))?/i
  );
  if (fullDateMatch) {
    const now = new Date();
    const year = fullDateMatch[3] ? Number(fullDateMatch[3]) : now.getFullYear();
    let candidate = new Date(`${fullDateMatch[1]} ${fullDateMatch[2]}, ${year}`);
    if (!Number.isNaN(candidate.getTime())) {
      if (!fullDateMatch[3] && candidate.getTime() < now.getTime() - 86400000 * 30) {
        candidate = new Date(`${fullDateMatch[1]} ${fullDateMatch[2]}, ${year + 1}`);
      }
      return candidate;
    }
  }

  return null;
}

export function computeScholarshipAnalytics(params: {
  catalog?: ResearchedScholarship[];
  opportunities: OpportunityRecord[];
  journals: JournalEntry[];
  activities: ActivityRecord[];
  essays: EssayEntry[];
  extracurriculars: ExtracurricularRecord[];
  profile: StudentAcademicProfile;
}): ScholarshipAnalyticsSummary {
  const catalog = params.catalog ?? RESEARCHED_SCHOLARSHIP_CATALOG;
  const { opportunities, journals, activities, essays, extracurriculars, profile } = params;

  const savedByCatalogId = new Map<string, OpportunityRecord>();
  opportunities.forEach((opp) => {
    if (opp.catalogScholarshipId) {
      savedByCatalogId.set(opp.catalogScholarshipId, opp);
    }
  });

  // Evaluate every catalog scholarship against actual profile & records
  const evaluationsById: Record<string, ScholarshipEligibilityEvaluation> = {};
  const catalogEligibilityCounts: Record<ScholarshipEligibilityState, number> = {
    eligible: 0,
    potentially_eligible: 0,
    missing_information: 0,
    ineligible: 0,
    unverified: 0,
  };

  const fundingTierCounts: Record<ScholarshipFundingTier, number> = {
    'Fully Funded': 0,
    'Partially Funded': 0,
    'Tuition-Only': 0,
    Stipend: 0,
    'Other Support': 0,
  };

  for (const sch of catalog) {
    const evalResult = evaluateScholarshipEligibility({
      scholarship: sch,
      profile,
      activities,
      essays,
      extracurriculars,
      savedOpportunity: savedByCatalogId.get(sch.id),
    });
    evaluationsById[sch.id] = evalResult;
    catalogEligibilityCounts[evalResult.eligibilityState] += 1;

    const meta = getScholarshipStructuredMeta(sch);
    fundingTierCounts[meta.fundingTier] += 1;
  }

  // Saved eligibility distribution (uses real evaluation when linked to catalog, else maps QualificationStatus honestly)
  const savedEligibilityCounts: Record<ScholarshipEligibilityState, number> = {
    eligible: 0,
    potentially_eligible: 0,
    missing_information: 0,
    ineligible: 0,
    unverified: 0,
  };

  for (const opp of opportunities) {
    if (opp.catalogScholarshipId && evaluationsById[opp.catalogScholarshipId]) {
      const state = evaluationsById[opp.catalogScholarshipId].eligibilityState;
      savedEligibilityCounts[state] += 1;
    } else if (opp.qualificationStatus === 'verified_eligible') {
      savedEligibilityCounts.eligible += 1;
    } else if (opp.qualificationStatus === 'likely_eligible_unverified') {
      savedEligibilityCounts.unverified += 1;
    } else if (opp.qualificationStatus === 'ineligible') {
      savedEligibilityCounts.ineligible += 1;
    } else {
      savedEligibilityCounts.missing_information += 1;
    }
  }

  // Opportunities researched: unique opportunities saved + scholarship research journal entries + calendar scholarship tasks
  const scholarshipJournals = journals.filter(
    (j) =>
      !j.isTrashed &&
      (j.journalCategory === 'scholarship_aid' || Boolean(j.relatedOpportunityId))
  );

  const researchedKeys = new Set<string>();
  opportunities.forEach((opp) => {
    researchedKeys.add(opp.catalogScholarshipId ?? `opp:${opp.id}`);
  });
  scholarshipJournals.forEach((j) => {
    researchedKeys.add(j.relatedOpportunityId ?? `journal:${j.id}`);
  });

  // Calendar milestones linked to scholarships
  const scholarshipCalendarActivities = activities.filter(
    (a) =>
      a.relatedEntityType === 'opportunity' ||
      a.calendarEventKind === 'scholarship_deadline' ||
      (a.dedupeKey && a.dedupeKey.startsWith('sch_deadline_')) ||
      a.categoryId === 'm10'
  );

  // Deadlines approaching (strictly from real scheduled calendar activities + saved tracked opportunities)
  const now = new Date();
  const approachingDeadlines: ApproachingDeadlineItem[] = [];

  for (const act of scholarshipCalendarActivities) {
    if (act.status === 'completed' || act.status === 'verified' || act.status === 'assessed') {
      continue;
    }
    const parsed = tryParseDeadlineDate(act.activityDate);
    const daysUntil = parsed
      ? Math.ceil((parsed.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      : null;
    if (daysUntil !== null && daysUntil >= -7 && daysUntil <= 180) {
      approachingDeadlines.push({
        id: `cal-${act.id}`,
        title: act.title,
        provider: act.relatedEntityLabel ?? 'Activity Calendar Milestone',
        dateDisplay: act.activityDate,
        daysUntil,
        source: 'calendar_milestone',
        statusLabel: act.status,
        officialUrl: act.sourceInfo.sourceUrl,
      });
    }
  }

  for (const opp of opportunities) {
    if (opp.applicationStatus === 'submitted' || opp.applicationStatus === 'outcome_recorded') {
      continue;
    }
    const deadlineText = opp.scholarshipDeadline || opp.deadline;
    const parsed = tryParseDeadlineDate(deadlineText);
    const daysUntil = parsed
      ? Math.ceil((parsed.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      : null;

    if (daysUntil !== null && daysUntil >= -7 && daysUntil <= 180) {
      approachingDeadlines.push({
        id: `opp-${opp.id}`,
        title: opp.title,
        provider: opp.provider,
        country: opp.country,
        dateDisplay: deadlineText,
        daysUntil,
        source: 'tracked_opportunity',
        statusLabel: opp.applicationStatus.replace('_', ' '),
        officialUrl: opp.officialUrl,
      });
    }
  }

  approachingDeadlines.sort((a, b) => {
    const da = a.daysUntil ?? 9999;
    const db = b.daysUntil ?? 9999;
    return da - db;
  });

  // Missing documents & requirements aggregation
  const savedCatalogScholars = catalog.filter((sch) => savedByCatalogId.has(sch.id));
  const missingScope: 'saved' | 'catalog' = savedCatalogScholars.length > 0 ? 'saved' : 'catalog';
  const targetScholars = missingScope === 'saved' ? savedCatalogScholars : catalog;

  const missingMap = new Map<string, MissingDocumentTally>();
  for (const sch of targetScholars) {
    const evalRes = evaluationsById[sch.id];
    for (const gap of evalRes.missingRequirements) {
      const existing = missingMap.get(gap.id);
      if (existing) {
        existing.affectedCount += 1;
      } else {
        missingMap.set(gap.id, {
          id: gap.id,
          label: gap.label,
          affectedCount: 1,
          actionLabel: gap.actionLabel,
          targetSection: gap.targetSection,
          targetDomain: gap.targetDomain,
          openCourse: gap.openCourse,
          radarTab: gap.radarTab,
        });
      }
    }
  }

  const missingDocumentsSummary = Array.from(missingMap.values()).sort(
    (a, b) => b.affectedCount - a.affectedCount
  );

  // Country coverage & saved breakdown
  const savedByCountry = SCHOLARSHIP_COUNTRIES.map((c) => ({
    country: c.key,
    label: c.label,
    catalogCount: catalog.filter((s) => s.country === c.key).length,
    savedCount: opportunities.filter((o) => o.country === c.key).length,
  }));

  // Application progress pipeline from actual saved opportunities
  const applicationPipeline = PIPELINE_STEPS.map((step) => ({
    status: step.status,
    label: step.label,
    count: opportunities.filter((o) => o.applicationStatus === step.status).length,
  }));

  return {
    catalogTotalCount: catalog.length,
    opportunitiesResearchedCount: researchedKeys.size,
    scholarshipJournalNotesCount: scholarshipJournals.length,
    opportunitiesSavedCount: opportunities.length,
    calendarMilestonesCount: scholarshipCalendarActivities.length,
    approachingDeadlines,
    eligibilityDistributionCatalog: ELIGIBILITY_ORDER.map((state) => ({
      state,
      label: SCHOLARSHIP_ELIGIBILITY_STATE_LABELS[state],
      count: catalogEligibilityCounts[state],
    })),
    eligibilityDistributionSaved: ELIGIBILITY_ORDER.map((state) => ({
      state,
      label: SCHOLARSHIP_ELIGIBILITY_STATE_LABELS[state],
      count: savedEligibilityCounts[state],
    })),
    fundingTierDistributionCatalog: SCHOLARSHIP_FUNDING_TIERS.map((tier) => ({
      tier,
      count: fundingTierCounts[tier],
    })),
    savedByCountry,
    missingDocumentsScope: missingScope,
    missingDocumentsSummary,
    applicationPipeline,
    evaluationsById,
  };
}
