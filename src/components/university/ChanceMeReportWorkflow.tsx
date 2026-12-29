import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookMarked,
  Check,
  FileCheck2,
  FolderOpen,
  History,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Sparkles,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import {
  ActivityRecord,
  ApplicationRouteType,
  ChanceMeActionTarget,
  EssayEntry,
  ExtracurricularRecord,
  OpportunityRecord,
  ReadinessReportType,
  SavedUniversityEntry,
  SavedUniversityReadinessReport,
  StudentAcademicProfile,
  UniversityPersonalAssessment,
  UniversityProfile,
  UniversityResearchNote,
} from '../../types/foundation';
import {
  APPLICATION_ROUTE_META,
  buildUniversityReadinessReport,
} from '../../engine/chanceMeReportEngine';
import {
  ChanceMeStatusBadge,
  ReadinessReportVisuals,
} from './ReadinessReportVisuals';

type WorkflowStep = 1 | 2 | 3 | 4 | 5;
type StudioMode = 'workflow' | 'saved_reports' | 'compare_reports';

const ROUTE_KEYS: ApplicationRouteType[] = [
  'first_year_international',
  'transfer_international',
  'first_year_domestic',
  'transfer_domestic',
];

const STEP_LABELS: { step: WorkflowStep; short: string; title: string }[] = [
  { step: 1, short: '1. University', title: 'Choose University' },
  { step: 2, short: '2. Route', title: 'Application Route' },
  { step: 3, short: '3. Report Type', title: 'Report Depth' },
  { step: 4, short: '4. Review', title: 'Published vs. Evidence' },
  { step: 5, short: '5. Report', title: 'Readiness Report' },
];

interface Props {
  universities: UniversityProfile[];
  selectedUniversity: UniversityProfile;
  savedUniversities: SavedUniversityEntry[];
  savedReports: SavedUniversityReadinessReport[];
  legacyAssessment: UniversityPersonalAssessment;
  studentProfile: StudentAcademicProfile;
  activities: ActivityRecord[];
  essays: EssayEntry[];
  extracurriculars: ExtracurricularRecord[];
  universityNotes: UniversityResearchNote[];
  opportunities: OpportunityRecord[];
  onSelectUniversity: (uniId: string) => void;
  onSaveReport: (report: SavedUniversityReadinessReport) => Promise<SavedUniversityReadinessReport>;
  onDeleteReport: (reportId: string) => Promise<void>;
  onTriggerAction: (target: ChanceMeActionTarget, uni: UniversityProfile) => void;
  onOpenFullProfile: () => void;
  onToggleQuickProfileDrawer: () => void;
  onSaveAssessmentToJournal: (
    uni: UniversityProfile,
    assessment: UniversityPersonalAssessment
  ) => Promise<void>;
  onSaveRecommendationNote: (
    uni: UniversityProfile,
    assessment: UniversityPersonalAssessment,
    comparedUnis: UniversityProfile[]
  ) => Promise<void>;
  onAskAstraAboutUniversity: (
    uni: UniversityProfile,
    focusedReq?: string,
    focusedReqKey?: string
  ) => void;
}

export function ChanceMeReportWorkflow({
  universities,
  selectedUniversity,
  savedUniversities,
  savedReports,
  legacyAssessment,
  studentProfile,
  activities,
  essays,
  extracurriculars,
  universityNotes,
  opportunities,
  onSelectUniversity,
  onSaveReport,
  onDeleteReport,
  onTriggerAction,
  onOpenFullProfile,
  onToggleQuickProfileDrawer,
  onSaveAssessmentToJournal,
  onSaveRecommendationNote,
  onAskAstraAboutUniversity,
}: Props) {
  const defaultRoute: ApplicationRouteType =
    studentProfile.currentAcademicStatus === 'Current University Undergraduate' ||
    studentProfile.currentAcademicStatus === 'Transfer Applicant'
      ? 'transfer_international'
      : 'first_year_international';

  const [studioMode, setStudioMode] = useState<StudioMode>('workflow');
  const [step, setStep] = useState<WorkflowStep>(1);
  const [uniSearch, setUniSearch] = useState('');
  const [uniFilter, setUniFilter] = useState<
    'ALL' | 'SAVED' | 'USA' | 'Canada' | 'Germany' | 'China' | 'Ethiopia' | 'Global'
  >('ALL');
  const [route, setRoute] = useState<ApplicationRouteType>(defaultRoute);
  const [reportType, setReportType] = useState<ReadinessReportType>('full_detailed');
  const [activeReport, setActiveReport] = useState<SavedUniversityReadinessReport | null>(null);
  const [activeSavedReportId, setActiveSavedReportId] = useState<string | null>(null);
  const [compareReportIds, setCompareReportIds] = useState<string[]>([]);
  const [savingReport, setSavingReport] = useState(false);

  const savedUniIdSet = useMemo(
    () => new Set(savedUniversities.map((s) => s.universityId)),
    [savedUniversities]
  );

  const filteredUniversities = useMemo(() => {
    const q = uniSearch.trim().toLowerCase();
    return universities
      .filter((u) => {
        if (uniFilter === 'SAVED' && !savedUniIdSet.has(u.id)) return false;
        if (uniFilter === 'Ethiopia' && (u.specificCountry ?? '').toLowerCase() !== 'ethiopia') {
          return false;
        }
        if (
          uniFilter !== 'ALL' &&
          uniFilter !== 'SAVED' &&
          uniFilter !== 'Ethiopia' &&
          u.country !== uniFilter
        ) {
          return false;
        }
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q) ||
          (u.specificCountry ?? u.country).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [universities, uniSearch, uniFilter, savedUniIdSet]);

  // Live preview report for Step 4 & live recalculation comparison
  const livePreviewReport = useMemo(
    () =>
      buildUniversityReadinessReport({
        university: selectedUniversity,
        route,
        reportType,
        profile: studentProfile,
        activities,
        essays,
        extracurriculars,
        notes: universityNotes,
        opportunities,
      }),
    [
      selectedUniversity,
      route,
      reportType,
      studentProfile,
      activities,
      essays,
      extracurriculars,
      universityNotes,
      opportunities,
    ]
  );

  const displayedReport =
    activeReport && activeReport.universityId === selectedUniversity.id
      ? activeReport
      : livePreviewReport;

  // Check if a reopened saved report is stale relative to live profile/evidence
  const reopenedLiveDiff = useMemo(() => {
    if (!activeSavedReportId || !activeReport) return null;
    const targetUni =
      universities.find((u) => u.id === activeReport.universityId) ?? selectedUniversity;
    const fresh = buildUniversityReadinessReport({
      university: targetUni,
      route: activeReport.route,
      reportType: activeReport.reportType,
      profile: studentProfile,
      activities,
      essays,
      extracurriculars,
      notes: universityNotes,
      opportunities,
      existingReportId: activeReport.id,
      existingGeneratedAt: activeReport.generatedAt,
    });
    const verifiedChanged = fresh.readinessVerifiedCount !== activeReport.readinessVerifiedCount;
    const missingChanged = fresh.statusCounts.Missing !== activeReport.statusCounts.Missing;
    const gpaChanged =
      fresh.profileSnapshotSummary.gpa !== activeReport.profileSnapshotSummary.gpa ||
      fresh.profileSnapshotSummary.gpaVerified !== activeReport.profileSnapshotSummary.gpaVerified;
    const coursesChanged =
      fresh.profileSnapshotSummary.coursesCount !== activeReport.profileSnapshotSummary.coursesCount;
    const testsChanged =
      fresh.profileSnapshotSummary.satScore !== activeReport.profileSnapshotSummary.satScore ||
      fresh.profileSnapshotSummary.ieltsScore !== activeReport.profileSnapshotSummary.ieltsScore ||
      fresh.profileSnapshotSummary.detScore !== activeReport.profileSnapshotSummary.detScore;

    const hasChanges =
      verifiedChanged || missingChanged || gpaChanged || coursesChanged || testsChanged;
    return { hasChanges, fresh };
  }, [
    activeSavedReportId,
    activeReport,
    universities,
    selectedUniversity,
    studentProfile,
    activities,
    essays,
    extracurriculars,
    universityNotes,
    opportunities,
  ]);

  const savedReportsForCurrentUni = useMemo(
    () => savedReports.filter((r) => r.universityId === displayedReport.universityId),
    [savedReports, displayedReport.universityId]
  );

  const comparedReports = useMemo(
    () =>
      compareReportIds
        .map((id) => savedReports.find((r) => r.id === id))
        .filter((r): r is SavedUniversityReadinessReport => Boolean(r)),
    [compareReportIds, savedReports]
  );

  const handleGenerateReport = () => {
    const generated = buildUniversityReadinessReport({
      university: selectedUniversity,
      route,
      reportType,
      profile: studentProfile,
      activities,
      essays,
      extracurriculars,
      notes: universityNotes,
      opportunities,
    });
    setActiveReport(generated);
    setActiveSavedReportId(null);
    setStep(5);
  };

  const handleSaveCurrentReport = async () => {
    setSavingReport(true);
    try {
      const reportToSave: SavedUniversityReadinessReport = {
        ...displayedReport,
        reportType,
        updatedAt: new Date().toISOString(),
      };
      const saved = await onSaveReport(reportToSave);
      setActiveReport(saved);
      setActiveSavedReportId(saved.id);
    } finally {
      setSavingReport(false);
    }
  };

  const handleReopenSavedReport = (saved: SavedUniversityReadinessReport) => {
    onSelectUniversity(saved.universityId);
    setRoute(saved.route);
    setReportType(saved.reportType);
    setActiveReport(saved);
    setActiveSavedReportId(saved.id);
    setStudioMode('workflow');
    setStep(5);
  };

  const handleUpdateSavedReportLive = async (saved: SavedUniversityReadinessReport) => {
    const targetUni = universities.find((u) => u.id === saved.universityId);
    if (!targetUni) return;
    const refreshed = buildUniversityReadinessReport({
      university: targetUni,
      route: saved.route,
      reportType: saved.reportType,
      profile: studentProfile,
      activities,
      essays,
      extracurriculars,
      notes: universityNotes,
      opportunities,
      existingReportId: saved.id,
      existingGeneratedAt: saved.generatedAt,
    });
    const persisted = await onSaveReport(refreshed);
    if (activeSavedReportId === saved.id) {
      setActiveReport(persisted);
    }
  };

  const handleToggleCompareReport = (reportId: string) => {
    setCompareReportIds((prev) => {
      if (prev.includes(reportId)) return prev.filter((id) => id !== reportId);
      if (prev.length >= 3) return [...prev.slice(1), reportId];
      return [...prev, reportId];
    });
  };

  const currentUniForReport =
    universities.find((u) => u.id === displayedReport.universityId) ?? selectedUniversity;

  return (
    <div className="space-y-5">
      {/* Studio Header & Top Mode Switcher */}
      <section className="world-panel p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-xl font-semibold world-text">
              University-Specific Chance Me &amp; Application Readiness Report
            </h2>
            <p className="text-xs world-text-muted mt-0.5 max-w-3xl leading-relaxed">
              Transparent 5-step readiness assessment comparing published institutional criteria against your real profile and verified evidence. No invented acceptance percentages or fabricated odds.
            </p>
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] shrink-0"
            role="tablist"
            aria-label="Readiness Report Studio Modes"
          >
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'workflow'}
              onClick={() => setStudioMode('workflow')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                studioMode === 'workflow'
                  ? 'bg-[var(--world-surface)] world-text shadow-xs border border-[var(--world-border-strong)]'
                  : 'world-text-muted hover:world-text'
              }`}
            >
              5-Step Assessment
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'saved_reports'}
              onClick={() => setStudioMode('saved_reports')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                studioMode === 'saved_reports'
                  ? 'bg-[var(--world-surface)] world-text shadow-xs border border-[var(--world-border-strong)]'
                  : 'world-text-muted hover:world-text'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Saved Reports ({savedReports.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'compare_reports'}
              onClick={() => setStudioMode('compare_reports')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                studioMode === 'compare_reports'
                  ? 'bg-[var(--world-surface)] world-text shadow-xs border border-[var(--world-border-strong)]'
                  : 'world-text-muted hover:world-text'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              Compare ({compareReportIds.length}/3)
            </button>
          </div>
        </div>

        {/* 5-Step Progress Navigation Bar */}
        {studioMode === 'workflow' && (
          <nav
            aria-label="Assessment workflow steps"
            className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-[var(--world-border)]"
          >
            {STEP_LABELS.map((item) => {
              const isCurrent = step === item.step;
              const isPast = step > item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => {
                    if (item.step === 5 && !activeReport) {
                      handleGenerateReport();
                    } else {
                      setStep(item.step);
                    }
                  }}
                  className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] world-text'
                      : isPast
                      ? 'bg-[var(--world-surface-soft)] border-[var(--world-border-strong)] world-text'
                      : 'bg-[var(--world-surface)] border-[var(--world-border)] world-text-muted hover:world-text'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[11px] font-medium">
                    <span className="truncate">{item.short}</span>
                    {isPast && <Check className="w-3 h-3 text-[var(--accent-sage)] shrink-0" />}
                  </div>
                  <div className="text-[10px] world-text-soft truncate mt-0.5">
                    {item.step === 1
                      ? selectedUniversity.name
                      : item.step === 2
                      ? APPLICATION_ROUTE_META[route].shortLabel
                      : item.step === 3
                      ? reportType === 'full_detailed'
                        ? 'Detailed (10 sections)'
                        : 'Concise'
                      : item.title}
                  </div>
                </button>
              );
            })}
          </nav>
        )}
      </section>

      {/* ====================================================================
       * WORKFLOW MODE: STEPS 1 TO 5
       * ================================================================== */}
      {studioMode === 'workflow' && (
        <>
          {/* STEP 1: CHOOSE UNIVERSITY FROM GLOBAL DIRECTORY */}
          {step === 1 && (
            <section className="world-panel p-6 space-y-5 motion-tab-enter">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif-display text-lg font-semibold world-text">
                    Step 1. Choose a University from Your Global Directory
                  </h3>
                  <p className="text-xs world-text-muted mt-0.5">
                    Currently selected: <strong className="world-text">{selectedUniversity.name}</strong> ({selectedUniversity.specificCountry ?? selectedUniversity.country} · {selectedUniversity.city})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Continue to Step 2: Application Route
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 world-text-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={uniSearch}
                    onChange={(e) => setUniSearch(e.target.value)}
                    placeholder="Search all universities by name, country, or city (e.g., MIT, Addis Ababa, Toronto, TUM, Tsinghua)..."
                    className="world-input w-full pl-9 pr-3 py-2 text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
                  {(
                    ['ALL', 'SAVED', 'USA', 'Canada', 'Germany', 'China', 'Ethiopia', 'Global'] as const
                  ).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setUniFilter(f)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                        uniFilter === f
                          ? 'bg-[var(--world-surface)] world-text shadow-xs'
                          : 'world-text-muted hover:world-text'
                      }`}
                    >
                      {f === 'SAVED' ? `Saved (${savedUniversities.length})` : f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {filteredUniversities.map((u) => {
                  const isSelected = u.id === selectedUniversity.id;
                  const isSaved = savedUniIdSet.has(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        onSelectUniversity(u.id);
                        setActiveReport(null);
                        setActiveSavedReportId(null);
                      }}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                        isSelected
                          ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                          : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-medium text-xs world-text leading-snug">
                          {u.name}
                        </div>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                        )}
                      </div>
                      <div className="text-[11px] world-text-muted">
                        {u.specificCountry ?? u.country} · {u.city} · {u.teachingLanguage ?? 'English'}
                      </div>
                      <div className="text-[10px] world-text-soft">
                        {u.testingCategory ?? 'Verify testing'}
                        {isSaved ? ' · Saved in My College List' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
              {filteredUniversities.length === 0 && (
                <div className="world-inset p-6 text-center text-xs world-text-muted">
                  No universities matched your search filter. Clear search or switch back to ALL.
                </div>
              )}
            </section>
          )}

          {/* STEP 2: SELECT APPLICATION ROUTE */}
          {step === 2 && (
            <section className="world-panel p-6 space-y-5 motion-tab-enter">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif-display text-lg font-semibold world-text">
                    Step 2. Select Your Application Route for {selectedUniversity.name}
                  </h3>
                  <p className="text-xs world-text-muted mt-0.5">
                    Route choice controls which published prerequisites, language rules, transfer policies, and financial-aid guidelines are evaluated.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="world-btn-soft inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    Continue to Step 3: Report Type
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {ROUTE_KEYS.map((rKey) => {
                  const meta = APPLICATION_ROUTE_META[rKey];
                  const active = route === rKey;
                  return (
                    <button
                      key={rKey}
                      type="button"
                      onClick={() => {
                        setRoute(rKey);
                        setActiveReport(null);
                      }}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                        active
                          ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                          : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold world-text">{meta.label}</span>
                        {active && <Check className="w-4 h-4 text-[var(--accent-primary)]" />}
                      </div>
                      <p className="text-xs world-text-muted leading-relaxed">{meta.description}</p>
                    </button>
                  );
                })}
              </div>

              <div className="world-inset p-4 text-xs space-y-2">
                <div className="font-semibold world-text">
                  Published Route Context · {selectedUniversity.name}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 world-text-muted">
                  <div>
                    <div className="text-[11px] font-medium world-text">First-Year Pathway</div>
                    <p className="mt-0.5 leading-relaxed">{selectedUniversity.firstYearRoute}</p>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium world-text">Transfer Pathway</div>
                    <p className="mt-0.5 leading-relaxed">{selectedUniversity.transferRoute}</p>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium world-text">International Rules</div>
                    <p className="mt-0.5 leading-relaxed">{selectedUniversity.internationalRoutes}</p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* STEP 3: SELECT REPORT TYPE */}
          {step === 3 && (
            <section className="world-panel p-6 space-y-5 motion-tab-enter">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif-display text-lg font-semibold world-text">
                    Step 3. Select Report Format
                  </h3>
                  <p className="text-xs world-text-muted mt-0.5">
                    Choose between a concise executive summary or the complete 10-section readiness dossier. You can switch views anytime after generating.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="world-btn-soft inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    Continue to Step 4: Review Evidence
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setReportType('concise')}
                  className={`p-5 rounded-xl border text-left space-y-2 cursor-pointer transition-colors ${
                    reportType === 'concise'
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif-display text-base font-semibold world-text">
                      Concise Assessment
                    </span>
                    {reportType === 'concise' && (
                      <Check className="w-4 h-4 text-[var(--accent-primary)]" />
                    )}
                  </div>
                  <p className="text-xs world-text-muted leading-relaxed">
                    Fast, scannable executive readout: 4-pillar honesty summary (Eligibility, Readiness, Competitiveness Context, Uncertainty), visual charts, status overview across all 10 criteria, and top missing-requirement actions.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setReportType('full_detailed')}
                  className={`p-5 rounded-xl border text-left space-y-2 cursor-pointer transition-colors ${
                    reportType === 'full_detailed'
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif-display text-base font-semibold world-text">
                      Detailed Full Report (All 10 Sections)
                    </span>
                    {reportType === 'full_detailed' && (
                      <Check className="w-4 h-4 text-[var(--accent-primary)]" />
                    )}
                  </div>
                  <p className="text-xs world-text-muted leading-relaxed">
                    Complete structured application audit with separate sections for Academic Preparation, GPA &amp; Course Rigor, Testing, Language, Extracurriculars &amp; Leadership, Awards/Projects/Research, Essays, Recommendations &amp; Documents, Financial Aid, and Next Actions.
                  </p>
                </button>
              </div>
            </section>
          )}

          {/* STEP 4: REVIEW PUBLISHED REQUIREMENTS VS. ACTUAL PROFILE & EVIDENCE */}
          {step === 4 && (
            <section className="world-panel p-6 space-y-5 motion-tab-enter">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif-display text-lg font-semibold world-text">
                    Step 4. Review Published Requirements vs. Your Actual Profile &amp; Evidence
                  </h3>
                  <p className="text-xs world-text-muted mt-0.5">
                    Inspect every input before generating your report for <strong className="world-text">{selectedUniversity.name}</strong> ({APPLICATION_ROUTE_META[route].label}).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleQuickProfileDrawer}
                    className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <UserCircle2 className="w-3.5 h-3.5" />
                    Quick-Edit Profile
                  </button>
                  <button
                    type="button"
                    onClick={onOpenFullProfile}
                    className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    Full Profile &amp; GPA
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="world-btn-soft inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateReport}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    Step 5: Generate Readiness Report
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--world-border)] world-text-muted">
                      <th className="py-2.5 pr-3 font-medium">Assessment Area</th>
                      <th className="py-2.5 px-3 font-medium">Published University Requirement</th>
                      <th className="py-2.5 px-3 font-medium">Your Recorded Profile &amp; Evidence</th>
                      <th className="py-2.5 pl-3 font-medium text-right">Preliminary Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--world-border)]">
                    {livePreviewReport.sections.slice(0, 9).map((sec) => (
                      <tr key={sec.key} className="align-top">
                        <td className="py-3 pr-3 font-medium world-text whitespace-nowrap">
                          {String(sec.index).padStart(2, '0')}. {sec.title}
                        </td>
                        <td className="py-3 px-3 world-text-muted leading-relaxed max-w-sm">
                          {sec.publishedRequirement}
                        </td>
                        <td className="py-3 px-3 world-text leading-relaxed max-w-sm">
                          {sec.actualEvidenceSummary}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <ChanceMeStatusBadge status={sec.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* STEP 5: GENERATED APPLICATION READINESS REPORT */}
          {step === 5 && (
            <div className="space-y-6 motion-tab-enter">
              {/* Stale Reopened Report Update Banner */}
              {reopenedLiveDiff?.hasChanges && activeReport && (
                <div className="world-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[var(--accent-earth)]/50 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-semibold world-text">
                      Your profile or evidence changed since this report was saved (
                      {activeReport.updatedAt.slice(0, 10)})
                    </div>
                    <div className="world-text-muted font-mono tabular-nums">
                      Verified Satisfied: {activeReport.readinessVerifiedCount}/
                      {activeReport.readinessApplicableCount} →{' '}
                      {reopenedLiveDiff.fresh.readinessVerifiedCount}/
                      {reopenedLiveDiff.fresh.readinessApplicableCount} · Missing:{' '}
                      {activeReport.statusCounts.Missing} →{' '}
                      {reopenedLiveDiff.fresh.statusCounts.Missing}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpdateSavedReportLive(activeReport)}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Update Report with Latest Evidence
                  </button>
                </div>
              )}

              {/* Report Header + Action Bar */}
              <section className="world-panel p-6 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-[var(--world-border)]">
                  <div className="space-y-1">
                    <div className="text-xs world-text-muted">
                      {APPLICATION_ROUTE_META[displayedReport.route].label} ·{' '}
                      {displayedReport.universityCountry} · Generated{' '}
                      <span className="font-mono tabular-nums">
                        {displayedReport.updatedAt.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                    <h3 className="font-serif-display text-2xl font-semibold world-text">
                      {displayedReport.universityName} — Application Readiness Report
                    </h3>
                    <div className="text-xs world-text-soft font-mono tabular-nums">
                      Snapshot: GPA {displayedReport.profileSnapshotSummary.gpa}
                      {displayedReport.profileSnapshotSummary.gpaVerified ? ' (Verified)' : ''} ·{' '}
                      {displayedReport.profileSnapshotSummary.coursesCount} courses ·{' '}
                      {displayedReport.profileSnapshotSummary.extracurricularsCount} activities ·{' '}
                      {displayedReport.profileSnapshotSummary.completedEssaysCount} completed essays
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* Toggle Concise vs Full inline */}
                    <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
                      <button
                        type="button"
                        onClick={() => setReportType('concise')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                          reportType === 'concise'
                            ? 'bg-[var(--world-surface)] world-text shadow-xs'
                            : 'world-text-muted hover:world-text'
                        }`}
                      >
                        Concise
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportType('full_detailed')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                          reportType === 'full_detailed'
                            ? 'bg-[var(--world-surface)] world-text shadow-xs'
                            : 'world-text-muted hover:world-text'
                        }`}
                      >
                        Full 10 Sections
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveCurrentReport}
                      disabled={savingReport}
                      className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5" />
                      {activeSavedReportId ? 'Save Updated Snapshot' : 'Save Report'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSaveAssessmentToJournal(currentUniForReport, legacyAssessment)
                      }
                      className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      <BookMarked className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                      Save to Journal
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSaveRecommendationNote(currentUniForReport, legacyAssessment, [
                          currentUniForReport,
                        ])
                      }
                      className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                      Save Rec Note
                    </button>

                    <button
                      type="button"
                      onClick={() => onAskAstraAboutUniversity(currentUniForReport)}
                      className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      Ask Astra
                    </button>
                  </div>
                </div>

                {/* 4 STRICTLY SEPARATED HONEST ASSESSMENT PILLARS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="world-inset p-4 space-y-1.5">
                    <div className="text-[11px] font-medium world-text-soft">
                      1. Eligibility (Published Route &amp; Minimum Rules)
                    </div>
                    <div className="text-sm font-semibold world-text">
                      {displayedReport.eligibilityHeadline}
                    </div>
                    <p className="world-text-muted leading-relaxed">
                      {displayedReport.eligibilityDetail}
                    </p>
                  </div>

                  <div className="world-inset p-4 space-y-1.5">
                    <div className="text-[11px] font-medium world-text-soft">
                      2. Readiness (Verified Evidence Only)
                    </div>
                    <div className="text-sm font-semibold font-mono tabular-nums world-text">
                      {displayedReport.readinessHeadline}
                    </div>
                    <p className="world-text-muted leading-relaxed">
                      Counts only officially verified &ldquo;Satisfied&rdquo; sections divided by applicable published requirements. Unverified, partial, and practice items are shown separately.
                    </p>
                  </div>

                  <div className="world-inset p-4 space-y-1.5">
                    <div className="text-[11px] font-medium world-text-soft">
                      3. Competitiveness Context (No Acceptance % Fabricated)
                    </div>
                    <p className="world-text-muted leading-relaxed">
                      {displayedReport.competitivenessContext}
                    </p>
                  </div>

                  <div className="world-inset p-4 space-y-1.5">
                    <div className="text-[11px] font-medium world-text-soft inline-flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-earth)] shrink-0" />
                      4. Uncertainty &amp; Limits of This Assessment
                    </div>
                    <ul className="space-y-1 world-text-muted list-disc pl-4 leading-relaxed">
                      {displayedReport.uncertaintyLimits.map((lim, idx) => (
                        <li key={idx}>{lim}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* VISUAL REPORT GRAPHS */}
                <ReadinessReportVisuals
                  report={displayedReport}
                  savedReportsForUniversity={savedReportsForCurrentUni}
                  studentProfile={studentProfile}
                  activities={activities}
                  onTriggerAction={(target) => onTriggerAction(target, currentUniForReport)}
                />
              </section>

              {/* CONCISE OVERVIEW TABLE OR FULL 10-SECTION STRUCTURED REPORT */}
              {reportType === 'concise' ? (
                <section className="world-panel p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-serif-display text-lg font-semibold world-text">
                        Concise 10-Area Status Summary &amp; Next Actions
                      </h4>
                      <p className="text-xs world-text-muted mt-0.5">
                        Switch to Detailed Full Report to inspect full published rules and evidence logs for every section.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReportType('full_detailed')}
                      className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      Expand Full 10-Section Report
                    </button>
                  </div>

                  <div className="divide-y divide-[var(--world-border)] text-xs">
                    {displayedReport.sections.map((sec) => (
                      <div
                        key={sec.key}
                        className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-semibold world-text">
                              {String(sec.index).padStart(2, '0')}. {sec.title}
                            </span>
                            <ChanceMeStatusBadge status={sec.status} />
                          </div>
                          <p className="world-text-muted leading-relaxed">{sec.gapOrNextStep}</p>
                        </div>
                        {sec.actionTarget && (
                          <button
                            type="button"
                            onClick={() =>
                              onTriggerAction(sec.actionTarget!, currentUniForReport)
                            }
                            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {sec.actionTarget.label}
                            <ArrowRight className="w-3 h-3 text-[var(--accent-primary)]" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              ) : (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <h4 className="font-serif-display text-lg font-semibold world-text">
                      Detailed 10-Section Application Readiness Report
                    </h4>
                    <span className="text-xs world-text-muted">
                      Every missing or weak requirement links directly to its existing Cosmos Legacy pathway
                    </span>
                  </div>

                  <div className="space-y-4">
                    {displayedReport.sections.map((sec) => (
                      <article
                        key={sec.key}
                        className="world-panel p-5 space-y-3 text-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                          <div className="flex flex-wrap items-center gap-3">
                            <h5 className="font-serif-display text-base font-semibold world-text">
                              {String(sec.index).padStart(2, '0')}. {sec.title}
                            </h5>
                            <ChanceMeStatusBadge status={sec.status} />
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onAskAstraAboutUniversity(
                                  currentUniForReport,
                                  sec.title,
                                  sec.key
                                )
                              }
                              className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3 text-[var(--accent-primary)]" />
                              Ask Astra
                            </button>
                            {sec.actionTarget && (
                              <button
                                type="button"
                                onClick={() =>
                                  onTriggerAction(sec.actionTarget!, currentUniForReport)
                                }
                                className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer"
                              >
                                {sec.actionTarget.label}
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-1">
                            <div className="text-[11px] font-medium world-text-soft">
                              Published University Standard
                            </div>
                            <p className="world-text-muted leading-relaxed">
                              {sec.publishedRequirement}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[11px] font-medium world-text-soft">
                              Your Recorded Evidence
                            </div>
                            <p className="world-text leading-relaxed">
                              {sec.actualEvidenceSummary}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[11px] font-medium world-text-soft">
                              Assessment &amp; Next Action
                            </div>
                            <p className="world-text-muted leading-relaxed">
                              {sec.gapOrNextStep}
                            </p>
                          </div>
                        </div>

                        {sec.evidenceDetails.length > 0 && (
                          <ul className="pt-2 border-t border-[var(--world-border)] space-y-1 pl-4 list-disc text-[11px] world-text-soft">
                            {sec.evidenceDetails.map((detail, i) => (
                              <li key={i}>{detail}</li>
                            ))}
                          </ul>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}

      {/* ====================================================================
       * SAVED REPORTS LIBRARY (REOPEN, UPDATE LIVE, COMPARE, DELETE)
       * ================================================================== */}
      {studioMode === 'saved_reports' && (
        <section className="world-panel p-6 space-y-4 motion-tab-enter">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-lg font-semibold world-text inline-flex items-center gap-2">
                <History className="w-4 h-4 text-[var(--accent-secondary)]" />
                Saved Application Readiness Reports ({savedReports.length})
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Reopen historical reports, refresh any report against your latest profile and evidence, or select up to 3 reports to compare side by side.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStudioMode('workflow');
                setStep(1);
              }}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Assessment
            </button>
          </div>

          {savedReports.length === 0 ? (
            <div className="world-inset p-8 text-center space-y-2 text-xs">
              <div className="text-sm font-medium world-text">No readiness reports saved yet</div>
              <p className="world-text-muted max-w-md mx-auto">
                Complete the 5-step workflow for any university and click Save Report to preserve snapshots and track your progress as you verify documents and complete requirements.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--world-border)] text-xs">
              {savedReports.map((rep) => {
                const isCompared = compareReportIds.includes(rep.id);
                return (
                  <div
                    key={rep.id}
                    className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="font-semibold text-sm world-text">
                        {rep.universityName}{' '}
                        <span className="text-xs font-normal world-text-muted">
                          · {rep.universityCountry} · {APPLICATION_ROUTE_META[rep.route].shortLabel}
                        </span>
                      </div>
                      <div className="text-[11px] world-text-muted font-mono tabular-nums">
                        Verified Readiness: {rep.readinessVerifiedCount}/
                        {rep.readinessApplicableCount} ({rep.readinessVerifiedPct}%) · Missing:{' '}
                        {rep.statusCounts.Missing} · Unverified: {rep.statusCounts.Unverified} ·
                        Updated {rep.updatedAt.slice(0, 16).replace('T', ' ')}
                      </div>
                      <div className="text-[11px] world-text-soft">
                        Eligibility: {rep.eligibilityHeadline} · GPA Snapshot:{' '}
                        {rep.profileSnapshotSummary.gpa}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleReopenSavedReport(rep)}
                        className="world-btn-primary px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer"
                      >
                        Reopen Report
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateSavedReportLive(rep)}
                        className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Update Live
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCompareReport(rep.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border whitespace-nowrap cursor-pointer ${
                          isCompared
                            ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] world-text'
                            : 'world-btn-soft'
                        }`}
                      >
                        <Scale className="w-3 h-3" />
                        {isCompared ? 'Comparing' : 'Compare'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCompareReportIds((prev) => prev.filter((id) => id !== rep.id));
                          onDeleteReport(rep.id);
                        }}
                        className="p-1.5 rounded-lg world-text-muted hover:text-[var(--accent-primary)] cursor-pointer"
                        aria-label={`Delete saved report for ${rep.universityName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ====================================================================
       * SIDE-BY-SIDE REPORT COMPARISON (UP TO 3 SAVED REPORTS)
       * ================================================================== */}
      {studioMode === 'compare_reports' && (
        <section className="world-panel p-6 space-y-4 motion-tab-enter">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-lg font-semibold world-text">
                Compare Saved Application Readiness Reports ({comparedReports.length}/3)
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Compare different universities side by side, or compare older vs. updated reports for the same university.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStudioMode('saved_reports')}
              className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              Select Reports to Compare
            </button>
          </div>

          {comparedReports.length < 2 ? (
            <div className="world-inset p-8 text-center space-y-2 text-xs">
              <div className="text-sm font-medium world-text">
                Select at least 2 saved reports to compare
              </div>
              <p className="world-text-muted max-w-md mx-auto">
                Save readiness reports for two or more universities (or save snapshots on different dates) and click Compare on each report inside the Saved Reports tab.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--world-border)]">
                    <th className="py-2.5 pr-3 font-semibold world-text-muted">Dimension</th>
                    {comparedReports.map((rep) => (
                      <th
                        key={rep.id}
                        className="py-2.5 px-3 font-semibold world-text min-w-[200px]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div>{rep.universityName}</div>
                            <div className="text-[10px] font-normal world-text-soft font-mono">
                              {APPLICATION_ROUTE_META[rep.route].shortLabel} ·{' '}
                              {rep.updatedAt.slice(0, 10)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleCompareReport(rep.id)}
                            className="world-text-soft hover:text-[var(--accent-primary)] cursor-pointer"
                            aria-label={`Remove ${rep.universityName} from comparison`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--world-border)]">
                  <tr>
                    <td className="py-2.5 pr-3 font-medium world-text-muted">
                      Verified Readiness
                    </td>
                    {comparedReports.map((rep) => (
                      <td
                        key={rep.id}
                        className="py-2.5 px-3 font-mono font-semibold tabular-nums world-text"
                      >
                        {rep.readinessVerifiedCount}/{rep.readinessApplicableCount} (
                        {rep.readinessVerifiedPct}%)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium world-text-muted">Eligibility</td>
                    {comparedReports.map((rep) => (
                      <td key={rep.id} className="py-2.5 px-3 world-text">
                        {rep.eligibilityHeadline}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium world-text-muted">
                      Profile Snapshot
                    </td>
                    {comparedReports.map((rep) => (
                      <td
                        key={rep.id}
                        className="py-2.5 px-3 font-mono text-[11px] world-text-muted"
                      >
                        GPA {rep.profileSnapshotSummary.gpa} ·{' '}
                        {rep.profileSnapshotSummary.coursesCount} courses
                      </td>
                    ))}
                  </tr>
                  {comparedReports[0].sections.slice(0, 9).map((secTemplate, idx) => (
                    <tr key={secTemplate.key}>
                      <td className="py-2.5 pr-3 font-medium world-text-muted">
                        {String(secTemplate.index).padStart(2, '0')}. {secTemplate.title}
                      </td>
                      {comparedReports.map((rep) => {
                        const sec = rep.sections[idx];
                        return (
                          <td key={rep.id} className="py-2.5 px-3">
                            {sec ? <ChanceMeStatusBadge status={sec.status} /> : '—'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
