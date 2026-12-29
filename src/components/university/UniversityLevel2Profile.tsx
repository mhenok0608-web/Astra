import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookMarked,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GraduationCap,
  Info,
  Plus,
  Radar,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PREP_CHEAT_SHEETS, PrepCheatSheetSpec } from '../../data/prepCheatSheets';
import { APPLICATION_STATUS_OPTIONS } from './UniversityLevel1CountryDirectory';
import {
  CdsImportance,
  SavedUniversityEntry,
  SourceAttributionType,
  UniversityApplicationStatus,
  UniversityPrepCheatSheetKey,
  UniversityProfile,
  UniversityResearchNote,
  UniversityScholarship,
  VerifiedFact,
} from '../../types/foundation';

interface Props {
  universities: UniversityProfile[];
  selectedUniversity: UniversityProfile;
  uniNotes: UniversityResearchNote[];
  savedEntry?: SavedUniversityEntry;
  isComparing?: boolean;
  focusSection?: string | null;
  onSelectUniversity: (uniId: string) => void;
  onToggleSaveUniversity: (uniId: string, uniName?: string) => Promise<boolean>;
  onUpdateSavedUniversity: (
    uniId: string,
    patch: Partial<Pick<SavedUniversityEntry, 'applicationStatus' | 'targetIntake' | 'personalNote'>>,
    uniName?: string
  ) => Promise<void>;
  onToggleCompareUniversity: (uniId: string) => void;
  onSaveNote: (input: {
    title: string;
    category: UniversityResearchNote['category'];
    content: string;
    sourceName: string;
    sourceUrl?: string;
    sourceType: SourceAttributionType;
  }) => Promise<void>;
  onDeleteNote: (note: UniversityResearchNote) => Promise<void>;
  onLaunchPrepShortcut: (spec: PrepCheatSheetSpec, uni: UniversityProfile) => void;
  onAddDeadlineToCalendar: (deadline: VerifiedFact, uni: UniversityProfile) => Promise<void>;
  onSaveScholarshipToRadar: (sch: UniversityScholarship, uni: UniversityProfile) => Promise<void>;
  onCopySummaryToJournal: (uni: UniversityProfile) => Promise<void>;
  onOpenLevel3: (uniId: string) => void;
  onAskAstraAboutUniversity: (
    uni: UniversityProfile,
    focusedReq?: string,
    focusedReqKey?: string
  ) => void;
}

function PriorityLabel({ rating }: { rating: CdsImportance }) {
  const color =
    rating === 'Very Important'
      ? 'var(--accent-primary)'
      : rating === 'Important'
      ? 'var(--accent-secondary)'
      : rating === 'Considered'
      ? 'var(--accent-sky)'
      : 'var(--world-text-soft)';
  return (
    <span className="font-semibold" style={{ color }}>
      {rating}
    </span>
  );
}

function ExpandableCard({
  id,
  numberLabel,
  title,
  subtitle,
  isOpen,
  onToggle,
  children,
}: {
  id: string;
  numberLabel: string;
  title: string;
  subtitle?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section id={`level2-card-${id}`} className="world-panel overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`sec-${id}`}
        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--world-surface-soft)] transition-colors cursor-pointer"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] world-text-soft">{numberLabel}</span>
            <h3 className="font-serif-display text-sm sm:text-base font-semibold world-text truncate">
              {title}
            </h3>
          </div>
          {subtitle && (
            <div className="text-[11px] world-text-muted mt-0.5 truncate">{subtitle}</div>
          )}
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 world-text-soft shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 world-text-soft shrink-0" />
        )}
      </button>
      {isOpen && (
        <div
          id={`sec-${id}`}
          className="px-5 pb-5 pt-2 border-t border-[var(--world-border)] text-xs leading-relaxed space-y-3"
        >
          {children}
        </div>
      )}
    </section>
  );
}

const ALL_12_SECTIONS = [
  'priorities',
  'rigor_subjects',
  'grades_trends',
  'testing_policy',
  'language_reqs',
  'leadership_ec',
  'first_year_route',
  'transfer_route',
  'financial_aid',
  'supporting_docs',
  'deadlines_timeline',
  'sources_verification',
];

const DEFAULT_OPEN_SECTIONS = new Set([
  'priorities',
  'rigor_subjects',
  'grades_trends',
  'testing_policy',
  'language_reqs',
  'financial_aid',
  'supporting_docs',
  'deadlines_timeline',
]);

export function UniversityLevel2Profile({
  universities,
  selectedUniversity,
  uniNotes,
  savedEntry,
  isComparing,
  focusSection,
  onSelectUniversity,
  onToggleSaveUniversity,
  onUpdateSavedUniversity,
  onToggleCompareUniversity,
  onSaveNote,
  onDeleteNote,
  onLaunchPrepShortcut,
  onAddDeadlineToCalendar,
  onSaveScholarshipToRadar,
  onCopySummaryToJournal,
  onOpenLevel3,
  onAskAstraAboutUniversity,
}: Props) {
  // Country selector synced to selected university's specificCountry (or ALL)
  const [selectorCountry, setSelectorCountry] = useState<string>(
    selectedUniversity.specificCountry ?? selectedUniversity.country
  );
  const [openSections, setOpenSections] = useState<Set<string>>(
    () => new Set(DEFAULT_OPEN_SECTIONS)
  );
  const [activeCheatKey, setActiveCheatKey] = useState<UniversityPrepCheatSheetKey | null>(null);

  // Sync country selector when user jumps to a different university externally (e.g., Level 1 or Level 3)
  useEffect(() => {
    setSelectorCountry((prev) => {
      if (prev === 'ALL') return 'ALL';
      return selectedUniversity.specificCountry ?? selectedUniversity.country;
    });
    setActiveCheatKey(null);
  }, [selectedUniversity.id, selectedUniversity.specificCountry, selectedUniversity.country]);

  // Expand and scroll cleanly when deep-linking into a specific Level 2 card (e.g., Supporting Documents #10)
  useEffect(() => {
    if (!focusSection) return;
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.add(focusSection);
      return next;
    });
    const el = document.getElementById(`level2-card-${focusSection}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusSection, selectedUniversity.id]);

  // Research Note form state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCat, setNoteCat] =
    useState<UniversityResearchNote['category']>('Admissions Priorities');
  const [noteContent, setNoteContent] = useState('');
  const [noteSourceName, setNoteSourceName] = useState('');
  const [noteSourceUrl, setNoteSourceUrl] = useState('');
  const [noteSourceType, setNoteSourceType] = useState<SourceAttributionType>('official');

  // Available specific countries with counts
  const countryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const u of universities) {
      const c = u.specificCountry ?? u.country;
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [universities]);

  const effectiveCountry = useMemo(() => {
    if (selectorCountry === 'ALL') return 'ALL';
    const currentUniCountry = selectedUniversity.specificCountry ?? selectedUniversity.country;
    const hasMatches = universities.some(
      (u) => (u.specificCountry ?? u.country) === selectorCountry
    );
    return hasMatches ? selectorCountry : currentUniCountry;
  }, [selectorCountry, selectedUniversity, universities]);

  const universitiesInSelectedCountry = useMemo(() => {
    if (effectiveCountry === 'ALL') return universities;
    const filtered = universities.filter(
      (u) => (u.specificCountry ?? u.country) === effectiveCountry
    );
    if (!filtered.some((u) => u.id === selectedUniversity.id)) {
      return [selectedUniversity, ...filtered];
    }
    return filtered;
  }, [universities, effectiveCountry, selectedUniversity]);

  const toggleSection = (key: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const expandAll = () => setOpenSections(new Set(ALL_12_SECTIONS));
  const collapseAll = () => setOpenSections(new Set(['priorities']));

  const relevantCheatSheets = useMemo(() => {
    const keys = selectedUniversity.prepCheatSheets ?? [];
    return keys
      .map((k) => PREP_CHEAT_SHEETS[k])
      .filter((spec): spec is PrepCheatSheetSpec => Boolean(spec));
  }, [selectedUniversity.prepCheatSheets]);

  const activeCheatSpec = activeCheatKey ? PREP_CHEAT_SHEETS[activeCheatKey] : null;

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    await onSaveNote({
      title: noteTitle.trim(),
      category: noteCat,
      content: noteContent.trim(),
      sourceName: noteSourceName.trim() || 'Manual Research Entry',
      sourceUrl: noteSourceUrl.trim() || undefined,
      sourceType: noteSourceType,
    });
    setNoteTitle('');
    setNoteContent('');
    setNoteSourceName('');
    setNoteSourceUrl('');
  };

  return (
    <div className="space-y-6 motion-tab-enter">
      {/* TOP TWO SELECTORS (COUNTRY + SPECIFIC UNIVERSITY) — SWITCHING NEVER LOSES SAVED NOTES */}
      <section className="world-panel p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-medium world-text-muted mb-1">
              1. Choose a Country
            </label>
            <select
              value={effectiveCountry}
              onChange={(e) => {
                const nextCountry = e.target.value;
                setSelectorCountry(nextCountry);
                setActiveCheatKey(null);
                if (nextCountry !== 'ALL') {
                  const firstInCountry = universities.find(
                    (u) => (u.specificCountry ?? u.country) === nextCountry
                  );
                  if (firstInCountry) {
                    onSelectUniversity(firstInCountry.id);
                  }
                }
              }}
              className="world-input w-full px-3 py-2 text-xs font-medium"
            >
              <option value="ALL">All Countries ({universities.length} universities)</option>
              {countryOptions.map(([countryName, count]) => (
                <option key={countryName} value={countryName}>
                  {countryName} ({count})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="block text-[11px] font-medium world-text-muted mb-1">
              2. Choose a University from Directory
            </label>
            <select
              value={selectedUniversity.id}
              onChange={(e) => {
                setActiveCheatKey(null);
                onSelectUniversity(e.target.value);
              }}
              className="world-input w-full px-3 py-2 text-xs font-medium"
            >
              {universitiesInSelectedCountry.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.city})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onOpenLevel3(selectedUniversity.id)}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Personal Readiness
            </button>
            <button
              type="button"
              onClick={() => onAskAstraAboutUniversity(selectedUniversity)}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Ask Astra
            </button>
          </div>
        </div>

        {/* Institution Identity & Degree Summary Header */}
        <div className="pt-4 border-t border-[var(--world-border)] space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs world-text-muted">
                <span>{selectedUniversity.specificCountry ?? selectedUniversity.country}</span>
                <span>·</span>
                <span>{selectedUniversity.city}</span>
                <span>·</span>
                <span>{selectedUniversity.institutionType ?? 'Institution'}</span>
                <span>·</span>
                <span>Instruction: {selectedUniversity.teachingLanguage ?? 'English'}</span>
                <span>·</span>
                <span className="font-mono">
                  Cycle {selectedUniversity.applicationCycle ?? '2025–2026'} · Verified{' '}
                  {selectedUniversity.lastVerifiedDate ?? '2026-02-20'}
                </span>
              </div>
              <h2 className="font-serif-display text-xl sm:text-2xl font-semibold world-text mt-1">
                {selectedUniversity.name}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
              <button
                type="button"
                onClick={() =>
                  onToggleSaveUniversity(selectedUniversity.id, selectedUniversity.name)
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  savedEntry
                    ? 'bg-[var(--accent-sage-soft)] border-[var(--accent-sage)] text-[var(--accent-sage)]'
                    : 'world-btn-soft'
                }`}
              >
                {savedEntry ? (
                  <BookmarkCheck className="w-3.5 h-3.5" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5" />
                )}
                {savedEntry ? 'Saved' : 'Save College'}
              </button>
              {savedEntry && (
                <select
                  value={savedEntry.applicationStatus}
                  onChange={(e) =>
                    onUpdateSavedUniversity(
                      selectedUniversity.id,
                      {
                        applicationStatus: e.target.value as UniversityApplicationStatus,
                      },
                      selectedUniversity.name
                    )
                  }
                  aria-label="Application status"
                  className="world-input px-2.5 py-1.5 text-xs font-medium"
                >
                  {APPLICATION_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => onToggleCompareUniversity(selectedUniversity.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  isComparing
                    ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'world-btn-soft'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                {isComparing ? 'In Compare' : 'Compare'}
              </button>
              <button
                type="button"
                onClick={() => onCopySummaryToJournal(selectedUniversity)}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap"
              >
                <BookMarked className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                Save to Journal
              </button>
              {selectedUniversity.websiteUrl && (
                <a
                  href={selectedUniversity.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap"
                >
                  Official Website <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <a
                href={selectedUniversity.officialAdmissionsUrl}
                target="_blank"
                rel="noreferrer"
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium text-[var(--accent-sky)] whitespace-nowrap"
              >
                Official Admissions <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {selectedUniversity.applicationPortalUrl && (
                <a
                  href={selectedUniversity.applicationPortalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap"
                >
                  {selectedUniversity.applicationPortalName ?? 'Application Portal'}{' '}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {selectedUniversity.overviewSummary && (
            <p className="text-xs world-text-muted leading-relaxed">
              {selectedUniversity.overviewSummary}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs world-inset p-3.5">
            <div>
              <span className="font-semibold world-text">CS &amp; Related Programs: </span>
              <span className="world-text-muted">{selectedUniversity.programs.join(' · ')}</span>
            </div>
            <div>
              <span className="font-semibold world-text">Degree Route &amp; Intake: </span>
              <span className="world-text-muted">
                {selectedUniversity.degreeStructure ??
                  'Unknown / Not published — verify official faculty handbook.'}{' '}
                ({selectedUniversity.intakePeriods ?? 'Annual intake'})
              </span>
            </div>
            <div>
              <span className="font-semibold world-text">International Applicant Eligibility: </span>
              <span className="world-text-muted">
                {selectedUniversity.internationalEligibilityNote ??
                  (selectedUniversity.internationalEligible === false
                    ? 'Restricted — verify official eligibility rules.'
                    : 'Open to international applicants — verify credential equivalency on official portal.')}
              </span>
            </div>
          </div>

          {(selectedUniversity.sourceNumber ||
            selectedUniversity.networkLabel ||
            selectedUniversity.acceptanceRateNote ||
            selectedUniversity.studentPopulationNote ||
            selectedUniversity.csProgramStatus ||
            selectedUniversity.recordCompleteness ||
            (selectedUniversity.dataIntegrityFlags &&
              selectedUniversity.dataIntegrityFlags.length > 0)) && (
            <div className="world-inset p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium world-text">
                  {selectedUniversity.sourceNumber && (
                    <span className="font-mono">
                      Dataset #{selectedUniversity.sourceNumber}
                    </span>
                  )}
                  {selectedUniversity.networkLabel && (
                    <span>{selectedUniversity.networkLabel}</span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    {selectedUniversity.recordCompleteness === 'Incomplete' ||
                    selectedUniversity.recordCompleteness === 'Needs verification' ||
                    selectedUniversity.costVerificationStatus === 'Needs verification' ? (
                      <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                    )}
                    <span className="world-text-muted">
                      Status:{' '}
                      <strong className="world-text">
                        {selectedUniversity.recordCompleteness ??
                          selectedUniversity.costVerificationStatus ??
                          'Verified'}
                      </strong>
                    </span>
                  </span>
                </div>
                {selectedUniversity.csProgramStatus && (
                  <span className="text-[11px] world-text-muted">
                    Undergrad CS:{' '}
                    <strong className="world-text">
                      {selectedUniversity.csProgramStatus}
                    </strong>
                  </span>
                )}
              </div>

              {(selectedUniversity.acceptanceRateNote ||
                selectedUniversity.studentPopulationNote) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1.5 border-t border-[var(--world-border)] text-[11px]">
                  {selectedUniversity.acceptanceRateNote && (
                    <div>
                      <strong className="world-text">Acceptance Rate: </strong>
                      <span className="world-text-muted">
                        {selectedUniversity.acceptanceRateNote}
                      </span>
                    </div>
                  )}
                  {selectedUniversity.studentPopulationNote && (
                    <div>
                      <strong className="world-text">Student Population: </strong>
                      <span className="world-text-muted">
                        {selectedUniversity.studentPopulationNote}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {selectedUniversity.dataIntegrityFlags &&
                selectedUniversity.dataIntegrityFlags.length > 0 && (
                  <div className="pt-1.5 border-t border-[var(--world-border)] space-y-0.5 text-[11px] world-text-muted">
                    <div className="font-semibold world-text flex items-center gap-1">
                      <Info className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
                      Verification Notices
                    </div>
                    <ul className="list-disc pl-5 space-y-0.5">
                      {selectedUniversity.dataIntegrityFlags.map((flag, i) => (
                        <li key={i}>{flag}</li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          )}
        </div>

        {/* STAGE 5.1/5.2 — UNIVERSITY-SPECIFIC PREPARATION SHORTCUTS (SHARED ACADEMY) */}
        {relevantCheatSheets.length > 0 && (
          <div className="pt-4 border-t border-[var(--world-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold world-text">
                University-Specific Preparation Shortcuts ({relevantCheatSheets.length})
              </div>
              <span className="text-[11px] world-text-soft">
                Opens your shared Step-by-Step Course in Learning Academy or Essay Studio — zero duplicate courses
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {relevantCheatSheets.map((spec) => {
                const selected = activeCheatKey === spec.key;
                return (
                  <button
                    key={spec.key}
                    type="button"
                    onClick={() => setActiveCheatKey(selected ? null : spec.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      selected ? 'world-btn-primary border-transparent' : 'world-btn-soft'
                    }`}
                  >
                    {spec.shortLabel}
                  </button>
                );
              })}
            </div>

            {activeCheatSpec && (
              <div className="world-inset p-4 space-y-2.5 text-xs motion-tab-enter">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold world-text">
                    {activeCheatSpec.label} — {selectedUniversity.name}
                  </div>
                  <a
                    href={activeCheatSpec.officialOrgUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1"
                  >
                    {activeCheatSpec.officialOrgName} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="world-text-muted leading-relaxed">{activeCheatSpec.summary}</p>
                <ul className="space-y-1 pl-4 list-disc world-text-muted">
                  {activeCheatSpec.checklist.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLaunchPrepShortcut(activeCheatSpec, selectedUniversity)}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium"
                  >
                    <span>
                      Open {activeCheatSpec.shortLabel} Step-by-Step Course
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAskAstraAboutUniversity(selectedUniversity, activeCheatSpec.label)
                    }
                    className="world-btn-soft px-3 py-2 rounded-xl text-xs font-medium"
                  >
                    Ask Astra About {activeCheatSpec.shortLabel}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* MAIN TWO-COLUMN BODY: 12 DISTINCT EXPANDABLE CARDS (LEFT) + PERSONAL RESEARCH NOTES (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-1 text-xs">
            <span className="font-semibold world-text">
              Detailed University Profile (12 Structured Dimensions)
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={expandAll}
                className="text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                Expand all 12
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="world-text-muted hover:text-[var(--world-text)] cursor-pointer"
              >
                Collapse
              </button>
            </div>
          </div>

          {/* 01. Published Admissions Priorities */}
          <ExpandableCard
            id="priorities"
            numberLabel="01"
            title="Published Admissions Priorities"
            subtitle={
              selectedUniversity.cdsC7
                ? `US Common Data Set Section C7 (${selectedUniversity.cdsC7.applicationCycle ?? 'Official'})`
                : 'Official Non-US Institutional Criteria (CDS C7 Not Applicable)'
            }
            isOpen={openSections.has('priorities')}
            onToggle={() => toggleSection('priorities')}
          >
            <div className="text-[11px] world-text-soft">
              Distinguishes <strong className="world-text">Very Important</strong>,{' '}
              <strong className="world-text">Important</strong>,{' '}
              <strong className="world-text">Considered</strong>,{' '}
              <strong className="world-text">Not Considered</strong>,{' '}
              <strong className="world-text">Not Published</strong>, and{' '}
              <strong className="world-text">Not Applicable</strong>. Unpublished information is never converted into an official requirement.
            </div>
            {selectedUniversity.cdsC7 ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="world-text-muted">Official CDS Section C7 relative weights:</span>
                  <a
                    href={selectedUniversity.cdsC7.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1"
                  >
                    {selectedUniversity.cdsC7.sourceName} ({selectedUniversity.cdsC7.verifiedDate}){' '}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ['Academic Rigor', selectedUniversity.cdsC7.academicRigor],
                      ['Academic GPA', selectedUniversity.cdsC7.academicGpa],
                      ['Standardized Tests', selectedUniversity.cdsC7.standardizedTests],
                      ['Application Essay', selectedUniversity.cdsC7.applicationEssay],
                      ['Recommendations', selectedUniversity.cdsC7.recommendations],
                      ['Extracurriculars', selectedUniversity.cdsC7.extracurricularActivities],
                      ['Talent / Ability', selectedUniversity.cdsC7.talentAbility],
                      ['Character / Qualities', selectedUniversity.cdsC7.characterPersonalQualities],
                      ['Class Rank', selectedUniversity.cdsC7.classRank],
                      ['First Generation', selectedUniversity.cdsC7.firstGeneration],
                    ] as [string, CdsImportance][]
                  ).map(([label, rating]) => (
                    <div key={label} className="world-inset p-2.5">
                      <div className="text-[11px] world-text-soft">{label}</div>
                      <div className="mt-0.5 text-xs">
                        <PriorityLabel rating={rating} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="world-inset p-3 flex items-start gap-2 text-[11px] world-text-muted">
                  <Info className="w-4 h-4 text-[var(--accent-sky)] shrink-0 mt-0.5" />
                  <div>
                    <strong className="world-text">CDS Section C7 Status: Not Applicable.</strong>{' '}
                    {selectedUniversity.nonUsCdsExplanation ??
                      'Common Data Set Section C7 is a US-specific reporting standard and does not apply to this institution. The criteria below reflect official published admissions rules.'}
                  </div>
                </div>
                {selectedUniversity.nonUsAdmissionsCriteria &&
                selectedUniversity.nonUsAdmissionsCriteria.length > 0 ? (
                  <div className="divide-y divide-[var(--world-border)]">
                    {selectedUniversity.nonUsAdmissionsCriteria.map((item) => (
                      <div
                        key={item.factor}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                      >
                        <div className="space-y-0.5">
                          <div className="font-medium world-text">{item.factor}</div>
                          <div className="world-text-muted text-[11px]">{item.note}</div>
                        </div>
                        <div className="text-[11px] shrink-0">
                          <PriorityLabel rating={item.importance} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="world-text-muted">
                    Published priority breakdown: <strong>Not Published</strong> — verify directly on the official admissions portal.
                  </p>
                )}
              </div>
            )}

            {selectedUniversity.independentAnalysisNote && (
              <div className="p-3 rounded-xl border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] text-[11px] world-text-muted">
                <strong className="world-text">Independent Analysis (Separate from Official Source):</strong>{' '}
                {selectedUniversity.independentAnalysisNote}
              </div>
            )}
          </ExpandableCard>

          {/* 02. Course Rigor and Required Subjects */}
          <ExpandableCard
            id="rigor_subjects"
            numberLabel="02"
            title="Course Rigor & Required Subjects"
            subtitle="Secondary curriculum credentials and mandatory CS/Mathematics prerequisites"
            isOpen={openSections.has('rigor_subjects')}
            onToggle={() => toggleSection('rigor_subjects')}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="font-semibold world-text">Course Rigor &amp; Required Subjects</div>
                <p className="world-text-muted mt-0.5">
                  {selectedUniversity.courseRigorExpectation}
                </p>
              </div>
              <div>
                <div className="font-semibold world-text">Secondary Curriculum Equivalency</div>
                <p className="world-text-muted mt-0.5">
                  {selectedUniversity.curriculumRequirements ??
                    'Not Published as a single global formula — verify national diploma equivalency on official admissions page.'}
                </p>
              </div>
            </div>
          </ExpandableCard>

          {/* 03. Academic Grade Expectations and Grade Trends */}
          <ExpandableCard
            id="grades_trends"
            numberLabel="03"
            title="Academic Grade Expectations & Grade Trends"
            subtitle={selectedUniversity.minimumGpaNote}
            isOpen={openSections.has('grades_trends')}
            onToggle={() => toggleSection('grades_trends')}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="font-semibold world-text">Minimum / Benchmark GPA Expectation</div>
                <p className="world-text-muted mt-0.5">{selectedUniversity.minimumGpaNote}</p>
              </div>
              <div>
                <div className="font-semibold world-text">Grade Trends &amp; Trajectory Context</div>
                <p className="world-text-muted mt-0.5">{selectedUniversity.gradeTrendNotes}</p>
              </div>
            </div>
          </ExpandableCard>

          {/* 04. Standardized Testing Policy */}
          <ExpandableCard
            id="testing_policy"
            numberLabel="04"
            title="Standardized Testing Policy"
            subtitle={`${selectedUniversity.testingCategory ?? 'See official policy'}${
              selectedUniversity.entranceExamName ? ` · ${selectedUniversity.entranceExamName}` : ''
            }`}
            isOpen={openSections.has('testing_policy')}
            onToggle={() => toggleSection('testing_policy')}
          >
            <p className="world-text-muted">{selectedUniversity.testingPolicy}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="world-inset p-3">
                <div className="text-[11px] world-text-soft">SAT / Context</div>
                <div className="world-text mt-0.5">{selectedUniversity.satExpectedRangeNote}</div>
              </div>
              <div className="world-inset p-3">
                <div className="text-[11px] world-text-soft">ACT / Entrance Assessment</div>
                <div className="world-text mt-0.5">
                  {selectedUniversity.actExpectedNote ??
                    (selectedUniversity.entranceExamName
                      ? `Entrance Exam: ${selectedUniversity.entranceExamName}`
                      : 'Not Published / verify official testing page.')}
                </div>
              </div>
            </div>
          </ExpandableCard>

          {/* 05. English or Other Language Requirements */}
          <ExpandableCard
            id="language_reqs"
            numberLabel="05"
            title="English or Other Language Requirements"
            subtitle={`Instruction Language: ${selectedUniversity.teachingLanguage ?? 'English'}`}
            isOpen={openSections.has('language_reqs')}
            onToggle={() => toggleSection('language_reqs')}
          >
            {selectedUniversity.teachingLanguageDetails && (
              <p className="world-text-soft">{selectedUniversity.teachingLanguageDetails}</p>
            )}
            <p className="world-text-muted">{selectedUniversity.languageRequirements}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono world-text-soft pt-2 border-t border-[var(--world-border)]">
              {selectedUniversity.ieltsMinScore && (
                <span>IELTS ≥ {selectedUniversity.ieltsMinScore}</span>
              )}
              {selectedUniversity.toeflMinScore && (
                <span>TOEFL iBT ≥ {selectedUniversity.toeflMinScore}</span>
              )}
              {selectedUniversity.detMinScore && (
                <span>DET ≥ {selectedUniversity.detMinScore}</span>
              )}
              {selectedUniversity.germanRequiredLevel && (
                <span>German: {selectedUniversity.germanRequiredLevel}</span>
              )}
              {selectedUniversity.hskRequiredLevel && (
                <span>HSK: {selectedUniversity.hskRequiredLevel}</span>
              )}
            </div>
          </ExpandableCard>

          {/* 06. Leadership, Extracurricular Activities and Demonstrated Impact */}
          <ExpandableCard
            id="leadership_ec"
            numberLabel="06"
            title="Leadership, Extracurricular Activities & Demonstrated Impact"
            subtitle="How technical projects, initiative, competitions, and authentic impact are reviewed"
            isOpen={openSections.has('leadership_ec')}
            onToggle={() => toggleSection('leadership_ec')}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="font-semibold world-text">Extracurricular &amp; Technical Projects</div>
                <p className="world-text-muted mt-0.5">
                  {selectedUniversity.extracurricularExpectations}
                </p>
              </div>
              <div>
                <div className="font-semibold world-text">Leadership &amp; Initiative</div>
                <p className="world-text-muted mt-0.5">
                  {selectedUniversity.leadershipExpectations}
                </p>
              </div>
            </div>
          </ExpandableCard>

          {/* 07. First-Year International Route */}
          <ExpandableCard
            id="first_year_route"
            numberLabel="07"
            title="First-Year International Route"
            subtitle="Direct undergraduate application pathway for international secondary graduates"
            isOpen={openSections.has('first_year_route')}
            onToggle={() => toggleSection('first_year_route')}
          >
            <div className="space-y-2.5">
              <div>
                <div className="font-semibold world-text">International Entry Overview</div>
                <p className="world-text-muted mt-0.5">{selectedUniversity.internationalRoutes}</p>
              </div>
              <div className="pt-2 border-t border-[var(--world-border)]">
                <div className="font-semibold world-text">First-Year International Pathway</div>
                <p className="world-text-muted mt-0.5">{selectedUniversity.firstYearRoute}</p>
              </div>
            </div>
          </ExpandableCard>

          {/* 08. Transfer Route and Credit-Transfer Policy */}
          <ExpandableCard
            id="transfer_route"
            numberLabel="08"
            title="Transfer Route & Credit-Transfer Policy"
            subtitle={
              selectedUniversity.transferAvailable
                ? 'Transfer route documented — check departmental credit limits'
                : 'Restricted / uncommon transfer entry — verify official faculty rules'
            }
            isOpen={openSections.has('transfer_route')}
            onToggle={() => toggleSection('transfer_route')}
          >
            <p className="world-text-muted">{selectedUniversity.transferRoute}</p>
          </ExpandableCard>

          {/* 09. Financial Aid and Scholarships */}
          <ExpandableCard
            id="financial_aid"
            numberLabel="09"
            title="Financial Aid & Scholarships"
            subtitle={`${selectedUniversity.tuitionTier ?? 'Costs'} · ${selectedUniversity.aidTier ?? 'Aid policy'}`}
            isOpen={openSections.has('financial_aid')}
            onToggle={() => toggleSection('financial_aid')}
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="world-inset p-3">
                <div className="text-[11px] world-text-soft">Annual Tuition</div>
                <div className="world-text font-medium mt-1">
                  {selectedUniversity.tuitionAnnualNote ??
                    'Unknown / Not published — verify official fee schedule'}
                </div>
              </div>
              <div className="world-inset p-3">
                <div className="text-[11px] world-text-soft">Estimated Living Costs</div>
                <div className="world-text font-medium mt-1">
                  {selectedUniversity.livingCostAnnualNote ??
                    'Unknown / Not published — verify campus housing & living estimate'}
                </div>
              </div>
              <div className="world-inset p-3">
                <div className="text-[11px] world-text-soft">Application Fee</div>
                <div className="world-text font-medium mt-1">
                  {selectedUniversity.applicationFeeNote ??
                    'Unknown / Not published — verify portal fee'}
                </div>
              </div>
            </div>
            {selectedUniversity.costVerificationStatus && (
              <div className="text-[11px] world-text-soft flex items-center gap-1.5">
                {selectedUniversity.costVerificationStatus === 'Verified' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
                )}
                <span>
                  Cost &amp; fee schedule status:{' '}
                  <strong>{selectedUniversity.costVerificationStatus}</strong>
                </span>
              </div>
            )}

            <div className="pt-2 border-t border-[var(--world-border)] space-y-1.5">
              <div className="font-semibold world-text">International Financial Aid Policy</div>
              <p className="world-text-muted">{selectedUniversity.financialAidPolicy}</p>
            </div>

            {selectedUniversity.scholarships.length > 0 ? (
              <div className="space-y-2 pt-2">
                <div className="font-semibold world-text">
                  Published Scholarships ({selectedUniversity.scholarships.length})
                </div>
                {selectedUniversity.scholarships.map((sch) => (
                  <div
                    key={sch.id}
                    className="world-inset p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="font-semibold world-text">{sch.name}</div>
                      <div className="world-text-muted">{sch.coverage}</div>
                      <div className="text-[11px] world-text-soft">
                        Eligibility: {sch.eligibilitySummary}
                      </div>
                      <div className="text-[11px] font-mono world-text-soft">
                        Deadline: {sch.deadline} · Verified {sch.verifiedDate}
                        {sch.verificationStatus ? ` · ${sch.verificationStatus}` : ''}
                      </div>
                    </div>
                    <div className="flex sm:flex-col items-end gap-2 shrink-0">
                      <a
                        href={sch.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        Official Rules <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onSaveScholarshipToRadar(sch, selectedUniversity)}
                        className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap"
                      >
                        <Radar className="w-3 h-3 text-[var(--accent-primary)]" />
                        Save to Radar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] world-text-soft">
                No dedicated institutional international scholarships listed — check external government/national scholarships in Level 1 Country Overview or Opportunity Radar.
              </p>
            )}
          </ExpandableCard>

          {/* 10. Supporting Documents */}
          <ExpandableCard
            id="supporting_docs"
            numberLabel="10"
            title="Supporting Documents"
            subtitle={`${selectedUniversity.supportingDocuments.length} document items · ${selectedUniversity.requiredEssaysCount} essay(s) · ${selectedUniversity.requiredRecommendationsCount} rec(s)`}
            isOpen={openSections.has('supporting_docs')}
            onToggle={() => toggleSection('supporting_docs')}
          >
            <div>
              <div className="font-semibold world-text mb-1">Required Supporting Documents Checklist</div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 pl-4 list-disc world-text-muted">
                {selectedUniversity.supportingDocuments.map((doc) => (
                  <li key={doc}>{doc}</li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--world-border)]">
              <div>
                <div className="font-semibold world-text">
                  Essays ({selectedUniversity.requiredEssaysCount} expected)
                </div>
                <p className="world-text-muted mt-0.5">{selectedUniversity.essayRequirements}</p>
              </div>
              <div>
                <div className="font-semibold world-text">
                  Recommendations ({selectedUniversity.requiredRecommendationsCount} expected)
                </div>
                <p className="world-text-muted mt-0.5">
                  {selectedUniversity.recommendationRequirements}
                </p>
              </div>
            </div>
          </ExpandableCard>

          {/* 11. Deadlines and Application Timeline */}
          <ExpandableCard
            id="deadlines_timeline"
            numberLabel="11"
            title="Deadlines & Application Timeline"
            subtitle={`${selectedUniversity.deadlines.length} published deadline(s) · ${selectedUniversity.deadlineWindow ?? 'Annual cycle'}`}
            isOpen={openSections.has('deadlines_timeline')}
            onToggle={() => toggleSection('deadlines_timeline')}
          >
            <div className="space-y-2">
              {selectedUniversity.deadlines.map((dl) => (
                <div
                  key={dl.id}
                  className="world-inset p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="world-text">
                      <strong>{dl.label}:</strong> {dl.value}
                    </div>
                    <div className="text-[11px] font-mono world-text-soft mt-0.5">
                      <a
                        href={dl.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--accent-sky)] hover:underline"
                      >
                        [{dl.sourceType}] {dl.sourceName}
                      </a>{' '}
                      · Cycle {dl.applicationCycle ?? selectedUniversity.applicationCycle} · Verified{' '}
                      {dl.verifiedDate}
                      {dl.verificationStatus ? ` · ${dl.verificationStatus}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddDeadlineToCalendar(dl, selectedUniversity)}
                    className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    Add to Calendar
                  </button>
                </div>
              ))}
            </div>
          </ExpandableCard>

          {/* 12. Official Sources and Verification Status */}
          <ExpandableCard
            id="sources_verification"
            numberLabel="12"
            title="Official Sources & Verification Status"
            subtitle={`${selectedUniversity.facts.length} cited source fact(s) · Last checked ${selectedUniversity.lastVerifiedDate ?? '2026-02-20'}`}
            isOpen={openSections.has('sources_verification')}
            onToggle={() => toggleSection('sources_verification')}
          >
            <div className="world-inset p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="world-text-muted">
                Primary Admissions Source:{' '}
                <a
                  href={selectedUniversity.officialAdmissionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--accent-sky)] hover:underline font-medium"
                >
                  {selectedUniversity.officialAdmissionsUrl}
                </a>
              </span>
              <span className="font-mono world-text-soft">
                Cycle {selectedUniversity.applicationCycle ?? '2025–2026'}
              </span>
            </div>
            <div className="space-y-2.5">
              {selectedUniversity.facts.map((fact) => (
                <div key={fact.id} className="world-inset p-3 space-y-1">
                  <div className="font-semibold world-text">{fact.label}</div>
                  <p className="world-text-muted">{fact.value}</p>
                  <div className="text-[11px] font-mono world-text-soft flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={fact.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1"
                    >
                      [{fact.sourceType}] {fact.sourceName} <ExternalLink className="w-3 h-3" />
                    </a>
                    <span>
                      Checked {fact.verifiedDate} · {fact.verificationStatus ?? 'Verified'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </ExpandableCard>
        </div>

        {/* RIGHT COLUMN: MY VERIFIED RESEARCH NOTES (PERSISTED PER UNIVERSITY) */}
        <section className="lg:col-span-5 world-panel p-6 space-y-5 lg:sticky lg:top-4">
          <div>
            <h3 className="font-serif-display text-base font-semibold world-text">
              My Verified Research Notes — {selectedUniversity.name.split(' ')[0]} ({uniNotes.length})
            </h3>
            <p className="text-xs world-text-muted mt-0.5">
              Switching universities never deletes your notes. Distinguish official institutional facts from expert advice, student perspectives, or estimates. Saving a note updates Level 3 Evidence and Activity History automatically.
            </p>
          </div>

          <form onSubmit={handleNoteSubmit} className="space-y-3">
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Research finding title..."
              className="world-input w-full px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={noteCat}
                onChange={(e) =>
                  setNoteCat(e.target.value as UniversityResearchNote['category'])
                }
                className="world-input px-2.5 py-2 text-xs"
              >
                <option value="Admissions Priorities">Admissions Priorities</option>
                <option value="Program & Curriculum">Program &amp; Curriculum</option>
                <option value="Essays & Recommendations">Essays &amp; Recs</option>
                <option value="Financial Aid & Scholarships">Financial Aid</option>
                <option value="Deadlines & Documents">Deadlines &amp; Docs</option>
                <option value="Independent Advice / Student Perspective">
                  Expert / Student Advice
                </option>
              </select>
              <select
                value={noteSourceType}
                onChange={(e) => setNoteSourceType(e.target.value as SourceAttributionType)}
                className="world-input px-2.5 py-2 text-xs"
              >
                <option value="official">Official Source</option>
                <option value="cds">Common Data Set</option>
                <option value="expert_advice">Expert Advice</option>
                <option value="student_experience">Student Experience</option>
                <option value="estimate">Estimate / Unverified</option>
              </select>
            </div>
            <textarea
              rows={3}
              required
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Document verified requirements, scholarship nuances, curriculum details, or professor labs..."
              className="world-input w-full p-2.5 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={noteSourceName}
                onChange={(e) => setNoteSourceName(e.target.value)}
                placeholder="Source name (e.g., Official CDS)"
                className="world-input px-2.5 py-2 text-xs"
              />
              <input
                type="url"
                value={noteSourceUrl}
                onChange={(e) => setNoteSourceUrl(e.target.value)}
                placeholder="Source URL (optional)"
                className="world-input px-2.5 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Research Note
            </button>
          </form>

          <div className="divide-y divide-[var(--world-border)] pt-2">
            {uniNotes.length === 0 ? (
              <div className="py-6 text-center text-xs world-text-soft">
                No personal notes saved for {selectedUniversity.name} yet. Viewing this profile does not count as completed research until you save a finding.
              </div>
            ) : (
              uniNotes.map((n) => (
                <div key={n.id} className="py-3 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-semibold world-text">{n.title}</div>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(n)}
                      className="world-text-soft hover:text-[var(--accent-primary)] p-1 rounded-md cursor-pointer"
                      aria-label={`Delete research note ${n.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-[11px] world-text-soft">{n.category}</div>
                  <p className="text-xs world-text-muted leading-relaxed">{n.content}</p>
                  <div className="text-[11px] font-mono world-text-soft">
                    Source: {n.sourceName} ({n.sourceType}) · Verified {n.verifiedDate}
                    {n.sourceUrl && (
                      <>
                        {' '}
                        ·{' '}
                        <a
                          href={n.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--accent-sky)] hover:underline"
                        >
                          Link
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
