import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bookmark,
  BookOpen,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  EVIDENCE_STATUS_LABELS,
  EVIDENCE_STATUS_ORDER,
  EvidenceStatus,
  ExtracurricularRecord,
  OpportunityApplicationStatus,
  OpportunityType,
  QualificationStatus,
  ScheduleDay,
  ScheduleSlot,
  ScholarshipCountryKey,
} from '../types/foundation';
import { createId } from '../db/indexedDb';
import {
  getScholarshipsByCountry,
  getScholarshipStructuredMeta,
  RESEARCHED_SCHOLARSHIP_CATALOG,
  ResearchedScholarship,
  SCHOLARSHIP_COUNTRIES,
  SCHOLARSHIP_FUNDING_TIERS,
  ScholarshipFundingTier,
} from '../data/scholarshipCatalog';
import {
  computeExtracurricularRadar,
  detectOpportunityRedFlags,
  evaluateScholarshipEligibility,
  isSubstantiatedCompletion,
  SCHOLARSHIP_ELIGIBILITY_STATE_LABELS,
  ScholarshipEligibilityState,
  ScholarshipRequirementGap,
} from '../engine/evidenceEngine';
import {
  computeScholarshipAnalytics,
  MissingDocumentTally,
} from '../engine/scholarshipAnalyticsEngine';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import { ScholarshipDirectoryCard } from './scholarship/ScholarshipDirectoryCard';
import { ScholarshipAnalyticsDashboard } from './scholarship/ScholarshipAnalyticsDashboard';

const DAYS: ScheduleDay[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SLOTS: ScheduleSlot[] = ['Early Morning', 'Morning', 'Afternoon', 'Evening', 'Late Evening'];

type ScholarshipSortKey =
  | 'name_az'
  | 'eligibility'
  | 'funding_tier'
  | 'deadline_cycle'
  | 'verified_date';

const ELIGIBILITY_RANK: Record<ScholarshipEligibilityState, number> = {
  eligible: 0,
  potentially_eligible: 1,
  unverified: 2,
  missing_information: 3,
  ineligible: 4,
};

const FUNDING_TIER_RANK: Record<ScholarshipFundingTier, number> = {
  'Fully Funded': 0,
  'Partially Funded': 1,
  'Tuition-Only': 2,
  Stipend: 3,
  'Other Support': 4,
};

function computeUpcomingCycleIsoDate(cycleMonth: number): string {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const year = cycleMonth < currentMonth ? now.getFullYear() + 1 : now.getFullYear();
  const mm = String(Math.max(1, Math.min(12, cycleMonth))).padStart(2, '0');
  return `${year}-${mm}-15`;
}

export function ExtracurricularAndRadarView() {
  const {
    data,
    progress,
    extracurricularWarnings,
    saveExtracurricular,
    deleteExtracurricular,
    saveOpportunity,
    deleteOpportunity,
    saveActivity,
    saveJournalEntry,
    navigationIntent,
    clearNavigationIntent,
    navigateTo,
    requestConfirm,
    setActiveMentorContext,
    setAvatarBubbleOpen,
    notify,
  } = useFoundation();

  const [tab, setTab] = useState<'extracurriculars' | 'radar'>('extracurriculars');
  const [radarSubView, setRadarSubView] = useState<'directory' | 'analytics' | 'tracker'>('directory');
  const [selectedCountry, setSelectedCountry] = useState<'All' | ScholarshipCountryKey>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [fundingTierFilter, setFundingTierFilter] = useState<'All' | ScholarshipFundingTier>('All');
  const [eligibilityFilter, setEligibilityFilter] = useState<'All' | ScholarshipEligibilityState>('All');
  const [routeFilter, setRouteFilter] = useState<'All' | 'first_year' | 'transfer'>('All');
  const [processFilter, setProcessFilter] = useState<'All' | 'direct' | 'nomination' | 'saved_only'>('All');
  const [sortBy, setSortBy] = useState<ScholarshipSortKey>('name_az');
  const [expandedScholarshipId, setExpandedScholarshipId] = useState<string | null>(null);
  const [selectedRadarDimId, setSelectedRadarDimId] = useState<string | null>('ec-leadership');
  const [showAdmissionsGuidance, setShowAdmissionsGuidance] = useState(false);

  const [milestoneTargetId, setMilestoneTargetId] = useState<string | null>(null);
  const [milestoneTitleInput, setMilestoneTitleInput] = useState('');
  const [milestoneEvidenceInput, setMilestoneEvidenceInput] = useState('');

  useEffect(() => {
    if (navigationIntent?.radarTab || navigationIntent?.scholarshipCountry) {
      if (navigationIntent.radarTab) {
        setTab(navigationIntent.radarTab);
      }
      if (navigationIntent.scholarshipCountry) {
        setTab('radar');
        setRadarSubView('directory');
        setSelectedCountry(navigationIntent.scholarshipCountry);
      }
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  // Keep Astra aware of the active scholarship country when on the radar tab
  useEffect(() => {
    if (tab !== 'radar') return;
    const countryMeta =
      selectedCountry === 'All'
        ? undefined
        : SCHOLARSHIP_COUNTRIES.find((c) => c.key === selectedCountry);
    setActiveMentorContext({
      scholarshipCountry: selectedCountry === 'All' ? 'Global' : selectedCountry,
      scholarshipCaution:
        countryMeta?.keyWarning ??
        'Always verify official funding coverage vs. exclusions, separate deadlines, and nomination rules directly on official university/government portals.',
    });
  }, [tab, selectedCountry, setActiveMentorContext]);

  const [ecTitle, setEcTitle] = useState('');
  const [ecOrg, setEcOrg] = useState('');
  const [ecRole, setEcRole] = useState('');
  const [ecCat, setEcCat] = useState<ExtracurricularRecord['category']>('Engineering / CS Project');
  const [ecStatus, setEcStatus] = useState<EvidenceStatus>('started');
  const [ecHours, setEcHours] = useState('4');
  const [ecWeeks, setEcWeeks] = useState('36');
  const [ecDays, setEcDays] = useState<ScheduleDay[]>(['Sat']);
  const [ecSlot, setEcSlot] = useState<ScheduleSlot>('Afternoon');
  const [ecOngoing, setEcOngoing] = useState(true);
  const [ecResp, setEcResp] = useState('');
  const [ecProblem, setEcProblem] = useState('');
  const [ecActions, setEcActions] = useState('');
  const [ecImpact, setEcImpact] = useState('');
  const [ecUniRelevance, setEcUniRelevance] = useState('');
  const [ecEvidenceNote, setEcEvidenceNote] = useState('');
  const [ecEvidenceUrl, setEcEvidenceUrl] = useState('');

  const [oppTitle, setOppTitle] = useState('');
  const [oppProvider, setOppProvider] = useState('');
  const [oppCountry, setOppCountry] = useState<ScholarshipCountryKey>('Global');
  const [oppType, setOppType] = useState<OpportunityType>('scholarship');
  const [oppUrl, setOppUrl] = useState('');
  const [oppDeadline, setOppDeadline] = useState('');
  const [oppEligibility, setOppEligibility] = useState('');
  const [oppNationality, setOppNationality] = useState('');
  const [oppFunding, setOppFunding] = useState('');
  const [oppExclusions, setOppExclusions] = useState('');
  const [oppQual, setOppQual] = useState<QualificationStatus>('not_checked');
  const [oppNotes, setOppNotes] = useState('');

  const toggleDay = (day: ScheduleDay) => {
    setEcDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const handleCreateEc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ecTitle.trim()) return;
    const now = new Date().toISOString();
    const hasEvidence = Boolean(ecEvidenceNote.trim() || ecEvidenceUrl.trim());
    // Never let an activity claim Verified or Mastered without attached evidence
    const honestStatus: EvidenceStatus =
      (ecStatus === 'verified' || ecStatus === 'mastered') && !hasEvidence
        ? 'started'
        : hasEvidence && ecStatus === 'started'
        ? 'verified'
        : ecStatus;

    await saveExtracurricular({
      id: createId('ec'),
      title: ecTitle.trim(),
      organization: ecOrg.trim() || 'Independent Initiative',
      role: ecRole.trim() || 'Contributor',
      category: ecCat,
      startDate: now.slice(0, 10),
      isOngoing: ecOngoing,
      weeklyHours: Math.max(0, Number(ecHours) || 0),
      weeksPerYear: Math.max(1, Number(ecWeeks) || 1),
      scheduleDays: ecDays,
      scheduleSlot: ecSlot,
      leadershipDescription: ecRole.trim(),
      initiativeDescription: ecProblem.trim(),
      responsibilities: ecResp.trim(),
      problemAddressed: ecProblem.trim(),
      actionsTaken: ecActions.trim(),
      measurableImpact: ecImpact.trim(),
      universityRelevance: ecUniRelevance.trim() || undefined,
      evidence: hasEvidence
        ? [
            {
              id: createId('ev'),
              type: ecEvidenceUrl.trim() ? 'link' : 'note',
              summary: ecEvidenceNote.trim() || 'Supporting external artifact',
              sourceUrl: ecEvidenceUrl.trim() || undefined,
              createdAt: now,
            },
          ]
        : [],
      milestones: [],
      status: honestStatus,
      createdAt: now,
      updatedAt: now,
      history: [],
    });

    if ((ecStatus === 'verified' || ecStatus === 'mastered') && !hasEvidence) {
      notify({
        kind: 'warning',
        title: 'Saved as Started (evidence required for Verified/Mastered)',
        detail: 'Attach a link, artifact, or outcome note to substantiate Verified or Mastered status.',
      });
    }

    setEcTitle('');
    setEcOrg('');
    setEcRole('');
    setEcStatus('started');
    setEcResp('');
    setEcProblem('');
    setEcActions('');
    setEcImpact('');
    setEcUniRelevance('');
    setEcEvidenceNote('');
    setEcEvidenceUrl('');
  };

  const handleSaveMilestone = async (e: React.FormEvent, ec: ExtracurricularRecord) => {
    e.preventDefault();
    if (!milestoneTitleInput.trim()) return;
    await saveExtracurricular({
      ...ec,
      milestones: [
        ...ec.milestones,
        {
          id: createId('ms'),
          title: milestoneTitleInput.trim(),
          date: new Date().toISOString().slice(0, 10),
          status: milestoneEvidenceInput.trim() ? 'verified' : 'completed',
          evidenceNote: milestoneEvidenceInput.trim() || undefined,
        },
      ],
    });
    setMilestoneTargetId(null);
    setMilestoneTitleInput('');
    setMilestoneEvidenceInput('');
  };

  const handleCreateOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppTitle.trim()) return;
    const now = new Date().toISOString();
    const draft = {
      title: oppTitle.trim(),
      provider: oppProvider.trim() || 'Unspecified Organization',
      officialUrl: oppUrl.trim(),
      fundingInfo: oppFunding.trim() || 'Not specified',
      eligibilityCriteria: oppEligibility.trim() || 'Not yet verified',
      notes: oppNotes.trim(),
    };
    const detectedFlags = detectOpportunityRedFlags(draft);

    await saveOpportunity({
      id: createId('opp'),
      title: draft.title,
      provider: draft.provider,
      type: oppType,
      country: oppCountry,
      officialUrl: draft.officialUrl,
      deadline: oppDeadline.trim() || 'Check official source',
      eligibilityCriteria: draft.eligibilityCriteria,
      nationalityRestrictions: oppNationality.trim() || 'Check nationality rules',
      fundingInfo: draft.fundingInfo,
      fundingExclusions: oppExclusions.trim() || undefined,
      cautionFlags: detectedFlags.map((f) => f.message),
      verificationDate: now.slice(0, 10),
      sourceType: oppUrl.trim() ? 'official' : 'user_recorded',
      qualificationStatus: oppQual,
      applicationStatus: 'discovered',
      notes: draft.notes,
      createdAt: now,
      updatedAt: now,
      history: [],
    });

    setOppTitle('');
    setOppProvider('');
    setOppUrl('');
    setOppDeadline('');
    setOppEligibility('');
    setOppNationality('');
    setOppFunding('');
    setOppExclusions('');
    setOppQual('not_checked');
    setOppNotes('');
  };

  const handleSaveCatalogScholarshipToRadar = async (sch: ResearchedScholarship) => {
    const alreadyTracked = data.opportunities.find(
      (o) => o.catalogScholarshipId === sch.id || o.title === sch.name
    );
    if (alreadyTracked) {
      notify({
        kind: 'info',
        title: 'Already tracked on your Opportunity Radar',
        detail: `${sch.name} is already saved below — update its qualification or application status there.`,
      });
      return;
    }
    const now = new Date().toISOString();
    await saveOpportunity({
      id: createId('opp'),
      catalogScholarshipId: sch.id,
      title: sch.name,
      provider: sch.universityOrProvider,
      universityName: sch.universityOrProvider,
      country: sch.country,
      type: 'scholarship',
      applicantType: sch.applicantType,
      entryRoute: sch.postEnrollmentOnly
        ? 'Post-Enrollment Only'
        : sch.firstYearEligible && sch.transferEligible
        ? 'First-Year & Transfer'
        : sch.firstYearEligible
        ? 'First-Year Only'
        : 'Check Official Rules',
      academicRequirements: sch.academicRequirements,
      languageRequirements: sch.languageRequirements,
      officialUrl: sch.officialSourceUrl,
      deadline: sch.applicationDeadline,
      scholarshipDeadline: sch.scholarshipDeadline,
      eligibilityCriteria: `${sch.applicantType}. ${sch.academicRequirements}`,
      nationalityRestrictions: sch.specificRegion,
      fundingInfo: sch.fundingCoverage.coverageLabel,
      fundingExclusions: sch.fundingCoverage.explicitExclusions,
      requiredDocuments: sch.requiredDocuments.join('; '),
      renewalConditions: sch.renewalConditions,
      nominationRequired: sch.nominationRequired,
      postEnrollmentOnly: sch.postEnrollmentOnly,
      cautionFlags: [sch.honestCautionNote],
      verificationDate: sch.verificationDate,
      sourceType: sch.sourceType,
      qualificationStatus: 'not_checked',
      applicationStatus: 'researching',
      notes: sch.honestCautionNote,
      createdAt: now,
      updatedAt: now,
      history: [],
    });
  };

  const handleSaveScholarshipJournalNote = async (sch: ResearchedScholarship) => {
    const now = new Date().toISOString();
    const savedOpp = data.opportunities.find(
      (o) => o.catalogScholarshipId === sch.id || o.title === sch.name
    );
    const evalResult = evaluateScholarshipEligibility({
      scholarship: sch,
      profile: data.studentProfile,
      activities: data.activities,
      essays: data.essays,
      extracurriculars: data.extracurriculars,
      savedOpportunity: savedOpp,
    });
    const meta = getScholarshipStructuredMeta(sch);
    await saveJournalEntry(
      {
        id: createId('jrn'),
        section: 'custom_workspace',
        journalCategory: 'scholarship_aid',
        collectionName: 'Scholarship & Financial Aid Research',
        title: `Scholarship Research: ${sch.name}`,
        topic: `${sch.country} · ${meta.fundingTier}`,
        date: now.slice(0, 10),
        status: 'completed',
        relatedUniversityId: sch.relatedUniversityId,
        relatedUniversityName: sch.universityOrProvider,
        relatedOpportunityId: sch.id,
        relatedOpportunityTitle: sch.name,
        sourceName: sch.officialSourceName,
        sourceUrl: sch.officialSourceUrl,
        sourceType: sch.sourceType,
        verificationDate: sch.verificationDate,
        keyFindings: `${meta.fundingTier} — ${sch.fundingCoverage.coverageLabel}. Exclusions: ${sch.fundingCoverage.explicitExclusions}`,
        personalNotes: `${sch.honestCautionNote} Deadlines: ${sch.scholarshipDeadline}.`,
        nextActions: evalResult.missingRequirements.map((m) => m.label),
        body: `Country: ${sch.country} (${sch.specificRegion})\nFunding Tier: ${meta.fundingTier}\nTuition: ${meta.tuitionCoverageDetail}\nLiving: ${meta.livingAllowanceDetail}\nTravel/Other: ${meta.travelAndOtherSupport}\nExclusions: ${sch.fundingCoverage.explicitExclusions}\nPersonal Eligibility: ${evalResult.eligibilityStateLabel} — ${evalResult.eligibilityReason}`,
        createdAt: now,
        updatedAt: now,
        history: [],
      },
      true
    );
  };

  const handleAddScholarshipDeadlineToCalendar = async (sch: ResearchedScholarship) => {
    const meta = getScholarshipStructuredMeta(sch);
    const targetDate = computeUpcomingCycleIsoDate(meta.deadlineCycleMonth);
    const dedupeKey = `sch_deadline_${sch.id}`;
    const existing = data.activities.find((a) => a.dedupeKey === dedupeKey);
    if (existing) {
      notify({
        kind: 'info',
        title: 'Deadline already on your Calendar',
        detail: `Scheduled on ${existing.activityDate}. Open Calendar to adjust the exact official deadline date.`,
      });
      return;
    }

    await saveActivity(
      {
        dedupeKey,
        categoryId: 'm10',
        module: 'opportunity',
        recordType: 'scholarship_research',
        calendarEventKind: 'scholarship_deadline',
        title: `Scholarship Deadline: ${sch.name}`,
        description: `${sch.universityOrProvider} (${sch.country}) — ${sch.scholarshipDeadline}. Verify exact annual closing date on official portal before submission.`,
        status: 'planned',
        activityDate: targetDate,
        durationMinutes: null,
        subject: 'Scholarships & Financial Aid',
        relatedEntityId: sch.id,
        relatedEntityLabel: sch.universityOrProvider,
        relatedEntityType: 'opportunity',
        evidence: [],
        sourceInfo: {
          originModule: 'opportunity',
          sourceType: sch.sourceType,
          sourceUrl: sch.officialSourceUrl,
          verificationDate: sch.verificationDate,
        },
      },
      `Scheduled scholarship deadline reminder for ${sch.name}`
    );

    notify({
      kind: 'success',
      title: 'Added to Activity Calendar',
      detail: `Target cycle reminder placed on ${targetDate} (0 XP until completed). Confirm exact annual portal closing date.`,
    });
  };

  const handleNavigateRequirementGap = (
    gap: Pick<
      ScholarshipRequirementGap | MissingDocumentTally,
      'targetSection' | 'targetDomain' | 'openCourse' | 'radarTab'
    >
  ) => {
    if (gap.targetSection === 'extracurricular_radar') {
      if (gap.radarTab) setTab(gap.radarTab);
      return;
    }
    navigateTo(gap.targetSection, {
      prepDomain: gap.targetDomain,
      openCourse: gap.openCourse,
      journalCategory: gap.targetSection === 'journals_library' ? 'scholarship_aid' : undefined,
    });
  };

  // Real-record Scholarship Analytics & live 5-state evaluations for all catalog scholarships
  const scholarshipAnalytics = useMemo(
    () =>
      computeScholarshipAnalytics({
        catalog: RESEARCHED_SCHOLARSHIP_CATALOG,
        opportunities: data.opportunities,
        journals: data.journals,
        activities: data.activities,
        essays: data.essays,
        extracurriculars: data.extracurriculars,
        profile: data.studentProfile,
      }),
    [
      data.opportunities,
      data.journals,
      data.activities,
      data.essays,
      data.extracurriculars,
      data.studentProfile,
    ]
  );

  const savedCatalogIds = useMemo(() => {
    const set = new Set<string>();
    data.opportunities.forEach((o) => {
      if (o.catalogScholarshipId) set.add(o.catalogScholarshipId);
    });
    return set;
  }, [data.opportunities]);

  const scheduledScholarshipIds = useMemo(() => {
    const set = new Set<string>();
    data.activities.forEach((a) => {
      if (a.dedupeKey?.startsWith('sch_deadline_')) {
        set.add(a.dedupeKey.replace('sch_deadline_', ''));
      } else if (a.relatedEntityType === 'opportunity' && a.relatedEntityId) {
        set.add(a.relatedEntityId);
      }
    });
    return set;
  }, [data.activities]);

  // Active country metadata & filtered/sorted global scholarship list
  const activeCountryMeta =
    selectedCountry === 'All'
      ? null
      : SCHOLARSHIP_COUNTRIES.find((c) => c.key === selectedCountry) ?? null;

  const filteredScholarships = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = RESEARCHED_SCHOLARSHIP_CATALOG.filter((sch) => {
      if (selectedCountry !== 'All' && sch.country !== selectedCountry) {
        return false;
      }

      const meta = getScholarshipStructuredMeta(sch);
      const evalRes = scholarshipAnalytics.evaluationsById[sch.id];

      if (fundingTierFilter !== 'All' && meta.fundingTier !== fundingTierFilter) {
        return false;
      }
      if (eligibilityFilter !== 'All' && evalRes?.eligibilityState !== eligibilityFilter) {
        return false;
      }
      if (routeFilter === 'first_year' && !sch.firstYearEligible) {
        return false;
      }
      if (routeFilter === 'transfer' && !sch.transferEligible) {
        return false;
      }
      if (processFilter === 'direct' && sch.nominationRequired) {
        return false;
      }
      if (processFilter === 'nomination' && !sch.nominationRequired) {
        return false;
      }
      if (
        processFilter === 'saved_only' &&
        !savedCatalogIds.has(sch.id) &&
        !data.opportunities.some((o) => o.title === sch.name)
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          sch.name,
          sch.universityOrProvider,
          sch.country,
          sch.specificRegion,
          sch.applicantType,
          sch.academicRequirements,
          sch.languageRequirements,
          sch.fundingCoverage.coverageLabel,
          meta.fundingTier,
          meta.eligibleCountries,
          meta.degreeLevel,
          meta.eligibleSubjects,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const metaA = getScholarshipStructuredMeta(a);
      const metaB = getScholarshipStructuredMeta(b);
      const evalA = scholarshipAnalytics.evaluationsById[a.id];
      const evalB = scholarshipAnalytics.evaluationsById[b.id];

      if (sortBy === 'eligibility') {
        const diff =
          (ELIGIBILITY_RANK[evalA?.eligibilityState ?? 'missing_information'] ?? 9) -
          (ELIGIBILITY_RANK[evalB?.eligibilityState ?? 'missing_information'] ?? 9);
        if (diff !== 0) return diff;
      } else if (sortBy === 'funding_tier') {
        const diff = FUNDING_TIER_RANK[metaA.fundingTier] - FUNDING_TIER_RANK[metaB.fundingTier];
        if (diff !== 0) return diff;
      } else if (sortBy === 'deadline_cycle') {
        const diff = metaA.deadlineCycleMonth - metaB.deadlineCycleMonth;
        if (diff !== 0) return diff;
      } else if (sortBy === 'verified_date') {
        const diff = b.verificationDate.localeCompare(a.verificationDate);
        if (diff !== 0) return diff;
      }
      return a.name.localeCompare(b.name);
    });
  }, [
    selectedCountry,
    searchQuery,
    fundingTierFilter,
    eligibilityFilter,
    routeFilter,
    processFilter,
    sortBy,
    scholarshipAnalytics.evaluationsById,
    savedCatalogIds,
    data.opportunities,
  ]);

  const hasActiveScholarshipFilters =
    selectedCountry !== 'All' ||
    searchQuery.trim().length > 0 ||
    fundingTierFilter !== 'All' ||
    eligibilityFilter !== 'All' ||
    routeFilter !== 'All' ||
    processFilter !== 'All';

  const resetScholarshipFilters = () => {
    setSelectedCountry('All');
    setSearchQuery('');
    setFundingTierFilter('All');
    setEligibilityFilter('All');
    setRouteFilter('All');
    setProcessFilter('All');
  };

  // Extracurricular & Leadership Radar + 9-pillar summary metrics
  const ecRadar = useMemo(
    () =>
      computeExtracurricularRadar({
        extracurriculars: data.extracurriculars,
        activities: data.activities,
        journals: data.journals,
      }),
    [data.extracurriculars, data.activities, data.journals]
  );

  const selectedRadarDim =
    ecRadar.dimensions.find((d) => d.id === selectedRadarDimId) ?? ecRadar.dimensions[0];

  const ongoingHoursTotal = data.extracurriculars
    .filter((e) => e.isOngoing)
    .reduce((s, e) => s + (Number(e.weeklyHours) || 0), 0);

  const completedQuestsCount = data.activities.filter(
    (a) => a.categoryId === 'm18' && isSubstantiatedCompletion(a.status)
  ).length;
  const personalReflectionsCount = data.journals.filter(
    (j) => j.section === 'student_personal' && isSubstantiatedCompletion(j.status)
  ).length;
  const totalAttachedEvidence = data.extracurriculars.reduce(
    (sum, ec) =>
      sum + ec.evidence.length + ec.milestones.filter((m) => Boolean(m.evidenceNote?.trim())).length,
    0
  );
  const statusAuditCounts = useMemo(() => {
    const counts: Record<EvidenceStatus, number> = {
      planned: 0,
      started: 0,
      attempted: 0,
      completed: 0,
      assessed: 0,
      verified: 0,
      mastered: 0,
    };
    for (const a of data.activities) {
      counts[a.status] = (counts[a.status] ?? 0) + 1;
    }
    return counts;
  }, [data.activities]);

  // SVG Radar Geometry (6 axes)
  const cx = 135;
  const cy = 128;
  const radius = 84;
  const pointAt = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / ecRadar.dimensions.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };
  const radarPolygonPoints = ecRadar.dimensions
    .map((dim, idx) => {
      const ratio = dim.hasData ? Math.max(0.08, dim.score0to100 / 100) : 0;
      const pt = pointAt(idx, ratio);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="scholar"
        compact
        kicker="Global Scholar Academy · Leadership, Funding & Integrity"
        title="Extracurriculars, Leadership & Scholarship Research"
        description="Evidence-backed leadership development with radar diagnostics alongside researched scholarship & financial aid intelligence across Canada, Germany, China, USA, and Global pathways."
        actions={
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0C1022]/65 border border-[#EBD09B]/28 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setTab('extracurriculars')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'extracurriculars'
                  ? 'bg-[#E2B463] text-[#171222]'
                  : 'text-[#E3DCEB] hover:text-white'
              }`}
            >
              Extracurriculars &amp; Leadership ({data.extracurriculars.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('radar')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'radar'
                  ? 'bg-[#E2B463] text-[#171222]'
                  : 'text-[#E3DCEB] hover:text-white'
              }`}
            >
              Scholarship &amp; Aid Research ({RESEARCHED_SCHOLARSHIP_CATALOG.length + data.opportunities.length})
            </button>
          </div>
        }
      />

      {/* ====================================================================
          TAB 1 — EXTRACURRICULAR & LEADERSHIP DEVELOPMENT (PART B)
         ==================================================================== */}
      {tab === 'extracurriculars' && (
        <div className="space-y-6 motion-tab-enter">
          {extracurricularWarnings.length > 0 && (
            <section className="p-4 rounded-2xl bg-[#B07E35]/12 border border-[#B07E35]/35 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#8A5D1F] dark:text-[#F0CA82]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Schedule &amp; Evidence Integrity Alerts ({extracurricularWarnings.length})
              </div>
              <ul className="space-y-1 text-xs text-[#6B4A1B] dark:text-[#E5CFA2]">
                {extracurricularWarnings.map((w, i) => (
                  <li key={i}>
                    • [{w.code}] {w.message}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Connected 9-Area Extracurricular, Leadership, Quests, Reflections & XP Audit Strip */}
          <section className="world-panel p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  Connected Leadership, Evidence &amp; Progression Audit
                </h2>
                <p className="text-xs world-text-muted mt-0.5">
                  Live totals across your activities, quests, reflections, and rule-based XP — creating an empty or planned record earns 0 XP.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateTo('journals_library', { journalSection: 'completion_records' })}
                  className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  Completed Quests ({completedQuestsCount})
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('journals_library', { journalSection: 'student_personal' })}
                  className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  Reflections ({personalReflectionsCount})
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('xp_audit')}
                  className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  XP &amp; Challenges Audit
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="world-inset p-3.5">
                <div className="world-text-soft">Activities &amp; Projects</div>
                <div className="mt-1 text-lg font-mono font-semibold tabular-nums world-text">
                  {data.extracurriculars.length > 0 ? data.extracurriculars.length : 'No data yet'}
                </div>
                <div className="text-[11px] world-text-muted mt-0.5 tabular-nums">
                  Ongoing: {ongoingHoursTotal.toFixed(1)} hrs/wk
                </div>
              </div>
              <div className="world-inset p-3.5">
                <div className="world-text-soft">Evidence &amp; Artifacts</div>
                <div className="mt-1 text-lg font-mono font-semibold tabular-nums world-text">
                  {totalAttachedEvidence > 0 ? totalAttachedEvidence : 'No data yet'}
                </div>
                <div className="text-[11px] world-text-muted mt-0.5">
                  Links, notes &amp; milestone proof
                </div>
              </div>
              <div className="world-inset p-3.5">
                <div className="world-text-soft">Quests &amp; Reflections</div>
                <div className="mt-1 text-lg font-mono font-semibold tabular-nums world-text">
                  {completedQuestsCount + personalReflectionsCount > 0
                    ? `${completedQuestsCount}q · ${personalReflectionsCount}r`
                    : 'No data yet'}
                </div>
                <div className="text-[11px] world-text-muted mt-0.5">
                  Connected to m18 &amp; m19
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('xp_audit')}
                className="world-inset p-3.5 text-left hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <div className="world-text-soft flex items-center justify-between gap-1">
                  <span>Verified XP Audit</span>
                  <ArrowUpRight className="w-3 h-3 text-[var(--accent-primary)]" />
                </div>
                <div className="mt-1 text-lg font-mono font-semibold tabular-nums world-text">
                  {progress.totalXp > 0 ? `${progress.totalXp} XP` : '0 XP'}
                </div>
                <div className="text-[11px] world-text-muted mt-0.5">
                  {progress.levelLabel}
                </div>
              </button>
            </div>

            {/* Transparent 7-State Breakdown */}
            <div className="pt-2 border-t border-[var(--world-border)] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] world-text-muted font-mono tabular-nums">
              <span className="font-sans font-medium world-text">7-State Progress Audit:</span>
              {EVIDENCE_STATUS_ORDER.map((st) => (
                <span key={st}>
                  {EVIDENCE_STATUS_LABELS[st]}: {statusAuditCounts[st]}
                </span>
              ))}
            </div>
          </section>

          {/* Evidence-Backed Extracurricular & Leadership Radar Chart */}
          <section className="world-panel p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  Evidence-Backed Extracurricular &amp; Leadership Radar
                </h2>
                <p className="text-xs world-text-muted mt-0.5">
                  Renders strictly from substantiated activities, milestones, attached artifacts, quests, and reflections — clicking any dimension inspects exact underlying records.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums world-text-soft">
                {ecRadar.hasAnyData
                  ? `${ecRadar.activeDimensionsCount}/${ecRadar.dimensions.length} dimensions backed by evidence`
                  : 'No data yet'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 flex flex-col items-center">
                <svg
                  viewBox="0 0 270 256"
                  className="w-full max-w-[290px] h-auto overflow-visible"
                  role="img"
                  aria-label="Evidence-backed Extracurricular and Leadership Radar Chart"
                >
                  {[0.25, 0.5, 0.75, 1].map((ring) => {
                    const pts = ecRadar.dimensions
                      .map((_, i) => {
                        const p = pointAt(i, ring);
                        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                      })
                      .join(' ');
                    return (
                      <polygon
                        key={ring}
                        points={pts}
                        fill="none"
                        stroke="var(--world-border-strong)"
                        strokeWidth={ring === 1 ? '1.2' : '0.8'}
                        strokeDasharray={ring < 1 ? '3 3' : undefined}
                        opacity={ring === 1 ? 0.7 : 0.45}
                      />
                    );
                  })}

                  {ecRadar.dimensions.map((dim, idx) => {
                    const outer = pointAt(idx, 1);
                    return (
                      <line
                        key={`spoke-${dim.id}`}
                        x1={cx}
                        y1={cy}
                        x2={outer.x}
                        y2={outer.y}
                        stroke="var(--world-border-strong)"
                        strokeWidth="0.9"
                        opacity="0.55"
                      />
                    );
                  })}

                  {ecRadar.hasAnyData && (
                    <polygon
                      points={radarPolygonPoints}
                      fill="var(--accent-primary)"
                      fillOpacity="0.22"
                      stroke="var(--accent-primary)"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                  )}

                  {ecRadar.dimensions.map((dim, idx) => {
                    const ratio = dim.hasData ? Math.max(0.08, dim.score0to100 / 100) : 0;
                    const vertex = pointAt(idx, ratio);
                    const labelPos = pointAt(idx, 1.24);
                    const isSelected = selectedRadarDim?.id === dim.id;
                    return (
                      <g
                        key={dim.id}
                        onClick={() => setSelectedRadarDimId(dim.id)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={vertex.x}
                          cy={vertex.y}
                          r={isSelected ? 6 : 4.2}
                          fill={dim.hasData ? 'var(--accent-primary)' : 'var(--world-surface)'}
                          stroke={isSelected ? 'var(--world-text)' : 'var(--accent-primary)'}
                          strokeWidth={isSelected ? 2 : 1.5}
                        />
                        <text
                          x={labelPos.x}
                          y={labelPos.y}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          className="text-[10px] font-medium"
                          fill={isSelected ? 'var(--world-text)' : 'var(--world-text-muted)'}
                        >
                          {dim.shortLabel}
                        </text>
                      </g>
                    );
                  })}

                  {!ecRadar.hasAnyData && (
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="text-[11px] font-medium"
                      fill="var(--world-text-muted)"
                    >
                      No data yet
                    </text>
                  )}
                </svg>
              </div>

              <div className="lg:col-span-7 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ecRadar.dimensions.map((dim) => {
                    const isSelected = selectedRadarDim?.id === dim.id;
                    return (
                      <button
                        key={dim.id}
                        type="button"
                        onClick={() => setSelectedRadarDimId(dim.id)}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                            : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold world-text truncate">{dim.label}</span>
                          <span className="text-xs font-mono tabular-nums font-semibold world-text shrink-0">
                            {dim.hasData ? `${dim.score0to100}/100` : 'No data yet'}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] world-text-muted truncate">{dim.rawSummary}</div>
                      </button>
                    );
                  })}
                </div>

                {selectedRadarDim && (
                  <div className="world-inset p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold world-text">{selectedRadarDim.label} — Underlying Evidence</span>
                      <span className="font-mono text-[11px] world-text-soft">
                        {selectedRadarDim.recordCount} record(s) · {selectedRadarDim.evidenceCount} proof item(s)
                      </span>
                    </div>
                    <div className="text-[11px] font-mono world-text-soft">
                      Formula: {selectedRadarDim.formula}
                    </div>
                    {selectedRadarDim.underlyingItems.length === 0 ? (
                      <p className="world-text-muted">
                        No substantiated records yet for {selectedRadarDim.label}. Log a completed activity with real artifacts or milestones below to populate this dimension.
                      </p>
                    ) : (
                      <ul className="space-y-1.5 pt-1">
                        {selectedRadarDim.underlyingItems.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2 py-1 border-t border-[var(--world-border)]"
                          >
                            <div className="min-w-0">
                              <div className="font-medium world-text truncate">{item.title}</div>
                              <div className="text-[11px] world-text-muted truncate">{item.subtitle}</div>
                            </div>
                            <span className="text-[11px] font-mono world-text-soft shrink-0">
                              {EVIDENCE_STATUS_LABELS[item.status]}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Practical Admissions Guidance: Official Criteria vs. Independent Recommendations */}
          <section className="world-panel p-5 space-y-3">
            <button
              type="button"
              onClick={() => setShowAdmissionsGuidance((v) => !v)}
              className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
              aria-expanded={showAdmissionsGuidance}
            >
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <div>
                  <div className="text-sm font-semibold world-text">
                    What Universities &amp; Scholarships Actually Evaluate (Official Criteria vs. Independent Advice)
                  </div>
                  <div className="text-xs world-text-muted">
                    Clear separation between published admissions/scholarship rules and independent guidance
                  </div>
                </div>
              </div>
              {showAdmissionsGuidance ? (
                <ChevronUp className="w-4 h-4 world-text-soft shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 world-text-soft shrink-0" />
              )}
            </button>

            {showAdmissionsGuidance && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--world-border)] text-xs motion-tab-enter">
                <div className="world-inset p-4 space-y-2">
                  <div className="font-semibold world-text">
                    Official Published University &amp; Scholarship Criteria
                  </div>
                  <ul className="space-y-1.5 pl-4 list-disc world-text-muted">
                    <li>
                      <strong className="world-text">US Common Data Set (Section C7):</strong> Most selective US universities publish Extracurricular Activities, Talent/Ability, and Character/Personal Qualities as &ldquo;Important&rdquo; or &ldquo;Very Important&rdquo; alongside Academic Rigor and GPA.
                    </li>
                    <li>
                      <strong className="world-text">Scholarship Rubrics (e.g., Lester B. Pearson, UBC International Scholars):</strong> Explicitly evaluate school-verified leadership, community contribution, and intellectual initiative — not mere club membership lists.
                    </li>
                    <li>
                      <strong className="world-text">European / Asian Direct Academic Routes (Germany / UK / China):</strong> Primary selection weighs verified subject mastery, national credentials, and entrance exams first; extracurriculars matter mainly where tied to your intended CS/STEM field (e.g., UK super-curriculars).
                    </li>
                  </ul>
                </div>
                <div className="world-inset p-4 space-y-2">
                  <div className="font-semibold world-text">
                    Independent Admissions Recommendations (Not Official Policy)
                  </div>
                  <ul className="space-y-1.5 pl-4 list-disc world-text-muted">
                    <li>
                      <strong className="world-text">Depth over inflated titles:</strong> 2–3 sustained commitments with measurable outcomes and public artifacts (GitHub repos, research drafts, documented community events) carry more credibility than 10 passive clubs.
                    </li>
                    <li>
                      <strong className="world-text">Hour plausibility:</strong> Keep total weekly ongoing commitments realistic alongside full-time schooling; contradictions or overlapping slots weaken trust.
                    </li>
                    <li>
                      <strong className="world-text">Build an evidence trail early:</strong> Record dates, milestones, and supporting links as you go rather than reconstructing claims at application time.
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </section>

          {/* Existing Preserved Creation Form & Commitments List */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 world-panel p-6">
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Record Authentic Activity or Project
              </h2>
              <p className="text-xs world-text-muted mt-0.5 mb-4">
                Creating a record alone earns 0 XP and never proves impact. Attach real artifacts, milestones, or measurable outcomes.
              </p>

              <form onSubmit={handleCreateEc} className="space-y-3 text-xs">
                <input
                  type="text"
                  required
                  value={ecTitle}
                  onChange={(e) => setEcTitle(e.target.value)}
                  placeholder="Activity or Project Title *"
                  className="world-input w-full px-3 py-2"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={ecOrg}
                    onChange={(e) => setEcOrg(e.target.value)}
                    placeholder="Organization / Independent"
                    className="world-input px-3 py-2"
                  />
                  <input
                    type="text"
                    value={ecRole}
                    onChange={(e) => setEcRole(e.target.value)}
                    placeholder="Actual Role / Leadership"
                    className="world-input px-3 py-2"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={ecCat}
                    onChange={(e) => setEcCat(e.target.value as ExtracurricularRecord['category'])}
                    className="world-input px-2.5 py-2"
                  >
                    <option value="Engineering / CS Project">CS / Engineering Project</option>
                    <option value="Research">Research &amp; Innovation</option>
                    <option value="Leadership">Leadership &amp; Initiative</option>
                    <option value="Community Service">Community Contribution</option>
                    <option value="Competition">Competition &amp; Challenge</option>
                    <option value="Entrepreneurship">Entrepreneurship</option>
                    <option value="Arts / Athletics">Arts / Athletics</option>
                    <option value="Other">Other</option>
                  </select>
                  <select
                    value={ecStatus}
                    onChange={(e) => setEcStatus(e.target.value as EvidenceStatus)}
                    className="world-input px-2.5 py-2"
                    aria-label="Activity progress state"
                  >
                    {EVIDENCE_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        State: {EVIDENCE_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    max={80}
                    step="0.5"
                    value={ecHours}
                    onChange={(e) => setEcHours(e.target.value)}
                    placeholder="Hrs/wk"
                    className="world-input px-2.5 py-2 font-mono"
                  />
                  <input
                    type="number"
                    min={1}
                    max={52}
                    value={ecWeeks}
                    onChange={(e) => setEcWeeks(e.target.value)}
                    placeholder="Wks/yr"
                    className="world-input px-2.5 py-2 font-mono"
                  />
                </div>

                <div>
                  <div className="world-text-muted mb-1.5">
                    Schedule Days &amp; Time Slot (overlap check)
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {DAYS.map((day) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`px-2 py-1 rounded-lg border text-[11px] font-mono transition-colors cursor-pointer ${
                          ecDays.includes(day)
                            ? 'bg-[var(--accent-secondary)] text-white border-[var(--accent-secondary)]'
                            : 'border-[var(--world-border)] world-text-muted'
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <select
                      value={ecSlot}
                      onChange={(e) => setEcSlot(e.target.value as ScheduleSlot)}
                      className="world-input px-2.5 py-1.5"
                    >
                      {SLOTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1.5 world-text-muted">
                      <input
                        type="checkbox"
                        checked={ecOngoing}
                        onChange={(e) => setEcOngoing(e.target.checked)}
                      />
                      Currently Ongoing
                    </label>
                  </div>
                </div>

                <input
                  type="text"
                  value={ecResp}
                  onChange={(e) => setEcResp(e.target.value)}
                  placeholder="Actual responsibilities"
                  className="world-input w-full px-3 py-2"
                />
                <input
                  type="text"
                  value={ecProblem}
                  onChange={(e) => setEcProblem(e.target.value)}
                  placeholder="Problem addressed & initiative taken"
                  className="world-input w-full px-3 py-2"
                />
                <input
                  type="text"
                  value={ecActions}
                  onChange={(e) => setEcActions(e.target.value)}
                  placeholder="Concrete actions taken"
                  className="world-input w-full px-3 py-2"
                />
                <input
                  type="text"
                  value={ecImpact}
                  onChange={(e) => setEcImpact(e.target.value)}
                  placeholder="Measurable impact (leave blank if none yet)"
                  className="world-input w-full px-3 py-2"
                />
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={ecUniRelevance}
                    onChange={(e) => setEcUniRelevance(e.target.value)}
                    placeholder="University-specific relevance (e.g., MIT CS maker initiative, UofT Pearson leadership)"
                    className="world-input w-full px-3 py-2"
                  />
                  {data.universities.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                      <span className="world-text-soft">Tag target:</span>
                      {data.universities.slice(0, 4).map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() =>
                            setEcUniRelevance((prev) =>
                              prev.includes(u.name)
                                ? prev
                                : prev.trim()
                                ? `${prev.trim()}; ${u.name}`
                                : `${u.name} — `
                            )
                          }
                          className="px-2 py-0.5 rounded-md border border-[var(--world-border)] world-text-muted hover:text-[var(--world-text)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                        >
                          + {u.name.split('(')[0].trim().slice(0, 22)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={ecEvidenceNote}
                    onChange={(e) => setEcEvidenceNote(e.target.value)}
                    placeholder="Supporting evidence summary"
                    className="world-input px-2.5 py-2"
                  />
                  <input
                    type="url"
                    value={ecEvidenceUrl}
                    onChange={(e) => setEcEvidenceUrl(e.target.value)}
                    placeholder="Artifact / repo URL"
                    className="world-input px-2.5 py-2"
                  />
                </div>

                <button
                  type="submit"
                  className="world-btn-primary w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Save Extracurricular Record
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 world-panel p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  Recorded Commitments &amp; Project Milestones
                </h2>
                <span className="text-xs font-mono tabular-nums world-text-muted">
                  Ongoing load: {ongoingHoursTotal.toFixed(1)} hrs/wk
                </span>
              </div>

              {data.extracurriculars.length === 0 ? (
                <EmptySanctuary
                  title="No extracurricular or project records logged yet"
                  description="Add genuine commitments with real weekly hours, schedules, and verifiable evidence on the left."
                />
              ) : (
                <div className="space-y-4">
                  {data.extracurriculars.map((ec) => (
                    <div key={ec.id} className="world-inset p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold world-text">{ec.title}</div>
                          <div className="text-xs world-text-muted">
                            {ec.role} · {ec.organization} · {ec.category} · {EVIDENCE_STATUS_LABELS[ec.status]}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-mono tabular-nums world-text-muted">
                            {ec.weeklyHours}h/wk · {ec.weeksPerYear}w/yr
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await requestConfirm({
                                title: 'Delete extracurricular record?',
                                message: `Remove "${ec.title}" and its ${ec.milestones.length} recorded milestone(s)?`,
                                confirmLabel: 'Delete Record',
                                tone: 'danger',
                              });
                              if (ok) {
                                await deleteExtracurricular(ec.id);
                              }
                            }}
                            className="p-1 world-text-soft hover:text-[var(--accent-primary)] rounded-md cursor-pointer"
                            aria-label={`Delete ${ec.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs world-text-muted space-y-1">
                        <div>
                          Schedule: <span className="font-mono">{ec.scheduleDays.join(', ')}</span> ({ec.scheduleSlot}) ·{' '}
                          {ec.isOngoing ? 'Ongoing' : 'Completed'}
                        </div>
                        {ec.problemAddressed && <div>Problem: {ec.problemAddressed}</div>}
                        {ec.measurableImpact && (
                          <div>
                            Impact: {ec.measurableImpact}{' '}
                            <span className="world-text-soft">
                              (
                              {ec.evidence.length > 0
                                ? `${ec.evidence.length} evidence item(s)`
                                : 'Unverified — needs evidence'}
                              )
                            </span>
                          </div>
                        )}
                        {ec.universityRelevance && (
                          <div className="text-[var(--accent-sky)]">
                            University Relevance: <span className="world-text">{ec.universityRelevance}</span>
                          </div>
                        )}
                        {ec.evidence.length > 0 && (
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] pt-0.5">
                            {ec.evidence.map((ev) => (
                              <span key={ev.id} className="inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-[var(--accent-sage)]" />
                                {ev.sourceUrl ? (
                                  <a
                                    href={ev.sourceUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[var(--accent-sky)] hover:underline inline-flex items-center gap-0.5"
                                  >
                                    {ev.summary} <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                ) : (
                                  <span>{ev.summary}</span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {ec.milestones.length > 0 && (
                        <ul className="space-y-1 pt-2 border-t border-[var(--world-border)] text-[11px] world-text-muted">
                          {ec.milestones.map((ms) => (
                            <li key={ms.id} className="flex items-start justify-between gap-2">
                              <span>
                                • <strong className="world-text">{ms.title}</strong>
                                {ms.evidenceNote ? ` — ${ms.evidenceNote}` : ''}
                              </span>
                              <span className="font-mono shrink-0">{ms.date}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="pt-2 border-t border-[var(--world-border)] space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="world-text-muted">
                              Milestones: <span className="font-mono">{ec.milestones.length}</span>
                            </span>
                            <span aria-hidden="true" className="world-text-soft">·</span>
                            <select
                              value={ec.status}
                              onChange={(e) => {
                                const nextSt = e.target.value as EvidenceStatus;
                                if ((nextSt === 'verified' || nextSt === 'mastered') && ec.evidence.length === 0) {
                                  notify({
                                    kind: 'warning',
                                    title: 'Evidence required for Verified or Mastered',
                                    detail: 'Log a milestone with an evidence note or attach an artifact before setting Verified/Mastered.',
                                  });
                                  return;
                                }
                                saveExtracurricular({ ...ec, status: nextSt });
                              }}
                              className="world-input px-2 py-0.5 text-[11px]"
                              aria-label={`Change status for ${ec.title}`}
                            >
                              {EVIDENCE_STATUS_ORDER.map((st) => (
                                <option key={st} value={st}>
                                  {EVIDENCE_STATUS_LABELS[st]}
                                </option>
                              ))}
                            </select>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (milestoneTargetId === ec.id) {
                                setMilestoneTargetId(null);
                              } else {
                                setMilestoneTargetId(ec.id);
                                setMilestoneTitleInput('');
                                setMilestoneEvidenceInput('');
                              }
                            }}
                            className="text-[var(--accent-primary)] font-medium hover:underline cursor-pointer"
                          >
                            {milestoneTargetId === ec.id ? 'Close Milestone Form' : '+ Log Completed Milestone'}
                          </button>
                        </div>

                        {milestoneTargetId === ec.id && (
                          <form
                            onSubmit={(e) => handleSaveMilestone(e, ec)}
                            className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-2"
                          >
                            <input
                              type="text"
                              required
                              value={milestoneTitleInput}
                              onChange={(e) => setMilestoneTitleInput(e.target.value)}
                              placeholder="Completed milestone title *"
                              className="world-input w-full px-2.5 py-1.5 text-xs"
                            />
                            <input
                              type="text"
                              value={milestoneEvidenceInput}
                              onChange={(e) => setMilestoneEvidenceInput(e.target.value)}
                              placeholder="Evidence or measurable outcome note (optional)"
                              className="world-input w-full px-2.5 py-1.5 text-xs"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setMilestoneTargetId(null)}
                                className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="world-btn-primary inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                Save Milestone
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2 — SCHOLARSHIP & FINANCIAL AID DISCOVERY SYSTEM
         ==================================================================== */}
      {tab === 'radar' && (
        <div className="space-y-6 motion-tab-enter">
          {/* Sub-Navigation Bar: Directory | Analytics | Saved Tracker & Custom Logger */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]"
              role="tablist"
              aria-label="Scholarship workspace views"
            >
              <button
                type="button"
                role="tab"
                aria-selected={radarSubView === 'directory'}
                onClick={() => setRadarSubView('directory')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  radarSubView === 'directory'
                    ? 'world-btn-primary'
                    : 'world-text-muted hover:text-[var(--world-text)]'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Scholarship Directory ({RESEARCHED_SCHOLARSHIP_CATALOG.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={radarSubView === 'analytics'}
                onClick={() => setRadarSubView('analytics')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  radarSubView === 'analytics'
                    ? 'world-btn-primary'
                    : 'world-text-muted hover:text-[var(--world-text)]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Scholarship Analytics
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={radarSubView === 'tracker'}
                onClick={() => setRadarSubView('tracker')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  radarSubView === 'tracker'
                    ? 'world-btn-primary'
                    : 'world-text-muted hover:text-[var(--world-text)]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                Saved Tracker &amp; Custom Logger ({data.opportunities.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums world-text-muted">
              <span>{scholarshipAnalytics.opportunitiesSavedCount} saved</span>
              <span aria-hidden="true">·</span>
              <span>{scholarshipAnalytics.approachingDeadlines.length} approaching deadlines</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigateTo('calendar')}
                className="font-sans text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                View Calendar <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* SUB-VIEW 1: SCHOLARSHIP DIRECTORY & DISCOVERY */}
          {radarSubView === 'directory' && (
            <section className="world-panel p-6 space-y-5">
              {/* Header + Country Tabs (All + USA, Canada, Germany, China, Global) */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif-display text-lg font-semibold world-text">
                    Global Scholarship &amp; Financial Aid Directory
                  </h2>
                  <p className="text-xs world-text-muted mt-0.5">
                    Verifiable official scholarships organized by region, real funding coverage tier, and live 5-state personal eligibility against your academic profile.
                  </p>
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]"
                  role="tablist"
                  aria-label="Scholarship country selector"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedCountry === 'All'}
                    onClick={() => {
                      setSelectedCountry('All');
                      setExpandedScholarshipId(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCountry === 'All'
                        ? 'world-btn-primary'
                        : 'world-text-muted hover:text-[var(--world-text)]'
                    }`}
                  >
                    All ({RESEARCHED_SCHOLARSHIP_CATALOG.length})
                  </button>
                  {(['USA', 'Canada', 'Germany', 'China', 'Global'] as ScholarshipCountryKey[]).map(
                    (key) => {
                      const c = SCHOLARSHIP_COUNTRIES.find((item) => item.key === key)!;
                      const active = selectedCountry === c.key;
                      const count = getScholarshipsByCountry(c.key).length;
                      return (
                        <button
                          key={c.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setSelectedCountry(c.key);
                            setExpandedScholarshipId(null);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'world-btn-primary'
                              : 'world-text-muted hover:text-[var(--world-text)]'
                          }`}
                        >
                          {c.label} ({count})
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Search, Filters & Sort Controls */}
              <div className="world-inset p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                  <div className="md:col-span-5 relative">
                    <Search className="w-3.5 h-3.5 world-text-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search scholarship, university, subject, country, or keyword..."
                      className="world-input w-full pl-8 pr-8 py-2"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 world-text-soft hover:world-text cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <select
                      aria-label="Filter by funding tier"
                      value={fundingTierFilter}
                      onChange={(e) =>
                        setFundingTierFilter(e.target.value as 'All' | ScholarshipFundingTier)
                      }
                      className="world-input w-full px-2.5 py-2"
                    >
                      <option value="All">All Funding Tiers</option>
                      {SCHOLARSHIP_FUNDING_TIERS.map((tier) => (
                        <option key={tier} value={tier}>
                          {tier}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <select
                      aria-label="Filter by personal eligibility"
                      value={eligibilityFilter}
                      onChange={(e) =>
                        setEligibilityFilter(
                          e.target.value as 'All' | ScholarshipEligibilityState
                        )
                      }
                      className="world-input w-full px-2.5 py-2"
                    >
                      <option value="All">All Eligibility States</option>
                      {(
                        [
                          'eligible',
                          'potentially_eligible',
                          'unverified',
                          'missing_information',
                          'ineligible',
                        ] as ScholarshipEligibilityState[]
                      ).map((st) => (
                        <option key={st} value={st}>
                          {SCHOLARSHIP_ELIGIBILITY_STATE_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <select
                      aria-label="Sort scholarships"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as ScholarshipSortKey)}
                      className="world-input w-full px-2.5 py-2"
                    >
                      <option value="name_az">Sort: A–Z Name</option>
                      <option value="eligibility">Sort: Eligibility</option>
                      <option value="funding_tier">Sort: Coverage Tier</option>
                      <option value="deadline_cycle">Sort: Deadline Cycle</option>
                      <option value="verified_date">Sort: Recently Verified</option>
                    </select>
                  </div>
                </div>

                {/* Secondary compact filters row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 world-text-soft">
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Refine:
                    </span>
                    <select
                      aria-label="Filter by entry route"
                      value={routeFilter}
                      onChange={(e) =>
                        setRouteFilter(e.target.value as 'All' | 'first_year' | 'transfer')
                      }
                      className="world-input px-2.5 py-1 text-xs"
                    >
                      <option value="All">All Entry Routes</option>
                      <option value="first_year">First-Year Eligible</option>
                      <option value="transfer">Transfer Eligible</option>
                    </select>

                    <select
                      aria-label="Filter by process or saved status"
                      value={processFilter}
                      onChange={(e) =>
                        setProcessFilter(
                          e.target.value as 'All' | 'direct' | 'nomination' | 'saved_only'
                        )
                      }
                      className="world-input px-2.5 py-1 text-xs"
                    >
                      <option value="All">All Processes</option>
                      <option value="direct">Direct Application (No Nomination)</option>
                      <option value="nomination">Nomination Required</option>
                      <option value="saved_only">Saved on Radar Only</option>
                    </select>

                    {hasActiveScholarshipFilters && (
                      <button
                        type="button"
                        onClick={resetScholarshipFilters}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-sky)] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset Filters
                      </button>
                    )}
                  </div>

                  <div className="font-mono tabular-nums world-text-muted">
                    Showing <strong className="world-text">{filteredScholarships.length}</strong> of{' '}
                    {RESEARCHED_SCHOLARSHIP_CATALOG.length} verified scholarships
                  </div>
                </div>
              </div>

              {/* Active Country Reality Check & Funding Caution */}
              {activeCountryMeta && (
                <div className="world-inset p-4 space-y-2 text-xs">
                  <div className="font-semibold world-text">
                    {activeCountryMeta.label} Financial Aid Landscape
                  </div>
                  <p className="world-text-muted leading-relaxed">{activeCountryMeta.summary}</p>
                  <div className="flex items-start gap-2 pt-1.5 border-t border-[var(--world-border)] text-[#8A5D1F] dark:text-[#F0CA82]">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      <strong>Funding Warning:</strong> {activeCountryMeta.keyWarning}
                    </span>
                  </div>
                </div>
              )}

              {/* Global Cross-Country Comparison Table (shown when Global or All is active with no narrow search) */}
              {(selectedCountry === 'Global' || selectedCountry === 'All') &&
                !searchQuery.trim() && (
                  <div className="overflow-x-auto border border-[var(--world-border)] rounded-xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[var(--world-surface-soft)] border-b border-[var(--world-border)] world-text-muted">
                          <th className="py-2.5 px-3 font-medium">Region</th>
                          <th className="py-2.5 px-3 font-medium">Tuition Reality</th>
                          <th className="py-2.5 px-3 font-medium">Living Cost Coverage</th>
                          <th className="py-2.5 px-3 font-medium">Transfer Eligibility</th>
                          <th className="py-2.5 px-3 font-medium">Main Catch / Condition</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--world-border)] world-text-muted">
                        <tr>
                          <td className="py-2.5 px-3 font-semibold world-text">USA</td>
                          <td className="py-2.5 px-3">High sticker; few need-blind schools</td>
                          <td className="py-2.5 px-3">100% need at select privates only</td>
                          <td className="py-2.5 px-3">Very limited (MIT/Harvard/Yale/Princeton)</td>
                          <td className="py-2.5 px-3">Need-aware &amp; CSS Profile tax verification</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-semibold world-text">Canada</td>
                          <td className="py-2.5 px-3">High int’l tuition unless nominated</td>
                          <td className="py-2.5 px-3">Only full awards (Pearson / UBC Scholars)</td>
                          <td className="py-2.5 px-3">Mostly excluded</td>
                          <td className="py-2.5 px-3">High school nomination &amp; early Nov deadline</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-semibold world-text">Germany</td>
                          <td className="py-2.5 px-3">€0 public (excl. TUM &amp; Baden-Württemberg)</td>
                          <td className="py-2.5 px-3">Self-funded (~€11,904/yr visa)</td>
                          <td className="py-2.5 px-3">Possible (module match)</td>
                          <td className="py-2.5 px-3">Blocked account + post-enrollment partial aid</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-semibold world-text">China</td>
                          <td className="py-2.5 px-3">Waivers common (CSC / USTC / Beijing)</td>
                          <td className="py-2.5 px-3">Full CSC Type A / USTC Level A only</td>
                          <td className="py-2.5 px-3">Rare / excluded</td>
                          <td className="py-2.5 px-3">Embassy Type A vs. partial tuition-only</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-semibold world-text">Global (KR/JP/HU/SG/UK)</td>
                          <td className="py-2.5 px-3">KAIST / MEXT / Stipendium Hungaricum / HKUST</td>
                          <td className="py-2.5 px-3">Varies from modest stipend to full</td>
                          <td className="py-2.5 px-3">Excluded</td>
                          <td className="py-2.5 px-3">GPA renewal, Sending Partner nomination, or work bond</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

              {/* Organized Scholarship Cards */}
              {filteredScholarships.length === 0 ? (
                <EmptySanctuary
                  title="No scholarships match your current filters"
                  description="Try clearing your search term or relaxing the funding tier, eligibility state, or entry route filter."
                  actionLabel="Reset All Filters"
                  onAction={resetScholarshipFilters}
                />
              ) : (
                <div className="space-y-4">
                  {filteredScholarships.map((sch) => {
                    const evaluation = scholarshipAnalytics.evaluationsById[sch.id];
                    const isSaved =
                      savedCatalogIds.has(sch.id) ||
                      data.opportunities.some((o) => o.title === sch.name);
                    const isCalendarScheduled = scheduledScholarshipIds.has(sch.id);

                    return (
                      <ScholarshipDirectoryCard
                        key={sch.id}
                        scholarship={sch}
                        evaluation={evaluation}
                        isSaved={isSaved}
                        isCalendarScheduled={isCalendarScheduled}
                        isExpanded={expandedScholarshipId === sch.id}
                        onToggleExpand={() =>
                          setExpandedScholarshipId((prev) => (prev === sch.id ? null : sch.id))
                        }
                        onSaveToRadar={() => handleSaveCatalogScholarshipToRadar(sch)}
                        onAddDeadlineToCalendar={() => handleAddScholarshipDeadlineToCalendar(sch)}
                        onSaveJournalNote={() => handleSaveScholarshipJournalNote(sch)}
                        onOpenUniversityProfile={(uniId) =>
                          navigateTo('university_explorer', {
                            universityTab: 'level2',
                            universityId: uniId,
                            fromModuleLabel: 'Scholarship Directory',
                            fromSection: 'extracurricular_radar',
                          })
                        }
                        onOpenUniversityReadiness={(uniId) =>
                          navigateTo('university_explorer', {
                            universityTab: 'level3',
                            universityId: uniId,
                            fromModuleLabel: 'Scholarship Directory',
                            fromSection: 'extracurricular_radar',
                          })
                        }
                        onOpenRequirementGap={(gap) => handleNavigateRequirementGap(gap)}
                        onAskAstra={() => {
                          setActiveMentorContext({
                            scholarshipCountry: sch.country,
                            scholarshipId: sch.id,
                            scholarshipName: sch.name,
                            scholarshipCaution: sch.honestCautionNote,
                          });
                          setAvatarBubbleOpen(true);
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* SUB-VIEW 2: EVIDENCE-BASED SCHOLARSHIP ANALYTICS */}
          {radarSubView === 'analytics' && (
            <ScholarshipAnalyticsDashboard
              analytics={scholarshipAnalytics}
              onNavigateCalendar={() => navigateTo('calendar')}
              onNavigateProfile={() => navigateTo('profile')}
              onNavigateMissingAction={(item) => handleNavigateRequirementGap(item)}
              onFilterByEligibility={(state) => {
                setEligibilityFilter(state);
                setRadarSubView('directory');
              }}
              onFilterByFundingTier={(tier) => {
                setFundingTierFilter(tier);
                setRadarSubView('directory');
              }}
            />
          )}

          {/* SUB-VIEW 3: PRESERVED PERSONAL OPPORTUNITY RADAR + CUSTOM LOGGER */}
          {radarSubView === 'tracker' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 world-panel p-6">
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Log Custom Opportunity to Radar
              </h2>
              <p className="text-xs world-text-muted mt-0.5 mb-4">
                Store official links, exclusions, nationality rules, and deadlines. Discovering an opportunity defaults Qualification Status to &ldquo;Not Checked&rdquo; and runs automatic red-flag checks.
              </p>

              <form onSubmit={handleCreateOpp} className="space-y-3 text-xs">
                <input
                  type="text"
                  required
                  value={oppTitle}
                  onChange={(e) => setOppTitle(e.target.value)}
                  placeholder="Opportunity / Scholarship Name *"
                  className="world-input w-full px-3 py-2"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={oppProvider}
                    onChange={(e) => setOppProvider(e.target.value)}
                    placeholder="Provider / Institution"
                    className="world-input px-3 py-2"
                  />
                  <select
                    value={oppCountry}
                    onChange={(e) => setOppCountry(e.target.value as ScholarshipCountryKey)}
                    className="world-input px-2.5 py-2"
                  >
                    {SCHOLARSHIP_COUNTRIES.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={oppType}
                    onChange={(e) => setOppType(e.target.value as OpportunityType)}
                    className="world-input px-2.5 py-2"
                  >
                    <option value="scholarship">Scholarship</option>
                    <option value="competition">Competition</option>
                    <option value="internship">Internship</option>
                    <option value="research">Research Program</option>
                    <option value="free_course">Free Course</option>
                    <option value="certificate">Certificate</option>
                    <option value="summer_program">Summer Program</option>
                  </select>
                  <input
                    type="text"
                    value={oppDeadline}
                    onChange={(e) => setOppDeadline(e.target.value)}
                    placeholder="Deadline (e.g., 2027-01-15)"
                    className="world-input px-3 py-2 font-mono"
                  />
                </div>
                <input
                  type="url"
                  value={oppUrl}
                  onChange={(e) => setOppUrl(e.target.value)}
                  placeholder="Official Source URL (.edu / .gov / university portal)"
                  className="world-input w-full px-3 py-2"
                />
                <input
                  type="text"
                  value={oppEligibility}
                  onChange={(e) => setOppEligibility(e.target.value)}
                  placeholder="Eligibility requirements (age, grade, GPA, first-year/transfer)"
                  className="world-input w-full px-3 py-2"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={oppNationality}
                    onChange={(e) => setOppNationality(e.target.value)}
                    placeholder="Nationality restrictions"
                    className="world-input px-3 py-2"
                  />
                  <input
                    type="text"
                    value={oppFunding}
                    onChange={(e) => setOppFunding(e.target.value)}
                    placeholder="What funding actually covers"
                    className="world-input px-3 py-2"
                  />
                </div>
                <input
                  type="text"
                  value={oppExclusions}
                  onChange={(e) => setOppExclusions(e.target.value)}
                  placeholder="Funding exclusions (living costs, flights, fees, work bond)"
                  className="world-input w-full px-3 py-2"
                />
                <div>
                  <label className="block world-text-muted mb-1">Qualification Verification Status</label>
                  <select
                    value={oppQual}
                    onChange={(e) => setOppQual(e.target.value as QualificationStatus)}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="not_checked">Not Checked (Default)</option>
                    <option value="likely_eligible_unverified">Likely Eligible (Unverified)</option>
                    <option value="verified_eligible">Verified Eligible</option>
                    <option value="ineligible">Ineligible</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={oppNotes}
                  onChange={(e) => setOppNotes(e.target.value)}
                  placeholder="Research notes, nomination requirements, or fee warnings..."
                  className="world-input w-full p-2.5"
                />
                <button
                  type="submit"
                  className="world-btn-primary w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Save to Opportunity Radar
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 world-panel p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  My Tracked Opportunities ({data.opportunities.length})
                </h2>
                <span className="text-xs world-text-soft">
                  Automated agency, fee &amp; coverage red-flag screening active
                </span>
              </div>

              {data.opportunities.length === 0 ? (
                <EmptySanctuary
                  title="No opportunities stored on your personal radar yet"
                  description="Save any researched scholarship from the 5 country tabs above or log a custom scholarship/program on the left."
                />
              ) : (
                <div className="space-y-3">
                  {data.opportunities.map((opp) => {
                    const redFlags = detectOpportunityRedFlags(opp);
                    return (
                      <div key={opp.id} className="world-inset p-4 space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold world-text">{opp.title}</div>
                            <div className="world-text-muted">
                              {opp.provider}
                              {opp.country ? ` · ${opp.country}` : ''} · {opp.type.replace('_', ' ')} · Deadline:{' '}
                              <span className="font-mono">{opp.deadline}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {opp.officialUrl && (
                              <a
                                href={opp.officialUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1"
                              >
                                Source <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await requestConfirm({
                                  title: 'Remove opportunity from radar?',
                                  message: `Delete "${opp.title}" (${opp.provider}) from your Opportunity Radar?`,
                                  confirmLabel: 'Remove',
                                  tone: 'danger',
                                });
                                if (ok) {
                                  await deleteOpportunity(opp.id);
                                }
                              }}
                              className="world-text-soft hover:text-[var(--accent-primary)] p-1 rounded-md cursor-pointer"
                              aria-label={`Delete ${opp.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="world-text-muted space-y-0.5">
                          <div>
                            <strong className="world-text">Eligibility:</strong> {opp.eligibilityCriteria} ·{' '}
                            <strong className="world-text">Nationality:</strong> {opp.nationalityRestrictions}
                          </div>
                          <div>
                            <strong className="world-text">Funding:</strong> {opp.fundingInfo}
                            {opp.fundingExclusions ? ` · Exclusions: ${opp.fundingExclusions}` : ''}
                          </div>
                        </div>

                        {redFlags.length > 0 && (
                          <div className="p-2.5 rounded-lg bg-[#B07E35]/12 border border-[#B07E35]/35 space-y-1 text-[11px] text-[#7A511A] dark:text-[#F0CA82]">
                            {redFlags.map((flag, idx) => (
                              <div key={idx} className="flex items-start gap-1.5">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                <span>{flag.message}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="pt-2 border-t border-[var(--world-border)] flex flex-wrap items-center gap-3">
                          <label className="flex items-center gap-1.5 world-text-muted">
                            Qualification:
                            <select
                              value={opp.qualificationStatus}
                              onChange={(e) =>
                                saveOpportunity({
                                  ...opp,
                                  qualificationStatus: e.target.value as QualificationStatus,
                                })
                              }
                              className="world-input px-2 py-1"
                            >
                              <option value="not_checked">Not Checked</option>
                              <option value="likely_eligible_unverified">
                                Likely Eligible (Unverified)
                              </option>
                              <option value="verified_eligible">Verified Eligible</option>
                              <option value="ineligible">Ineligible</option>
                            </select>
                          </label>
                          <label className="flex items-center gap-1.5 world-text-muted">
                            Status:
                            <select
                              value={opp.applicationStatus}
                              onChange={(e) =>
                                saveOpportunity({
                                  ...opp,
                                  applicationStatus: e.target.value as OpportunityApplicationStatus,
                                })
                              }
                              className="world-input px-2 py-1"
                            >
                              <option value="discovered">Discovered</option>
                              <option value="researching">Researching</option>
                              <option value="planned">Planned</option>
                              <option value="in_progress">In Progress</option>
                              <option value="submitted">Submitted</option>
                              <option value="outcome_recorded">Outcome Recorded</option>
                            </select>
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
          )}
        </div>
      )}
    </div>
  );
}
