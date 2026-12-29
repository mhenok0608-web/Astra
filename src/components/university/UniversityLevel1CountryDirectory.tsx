import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  ExternalLink,
  Filter,
  Globe2,
  Plus,
  Radar,
  RotateCcw,
  Scale,
  Search,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { UsaDatasetImporterModal } from './UsaDatasetImporterModal';
import {
  ALL_COUNTRY_OVERVIEWS,
  CountryOverviewReference,
  EXPANDED_COUNTRY_OVERVIEWS,
  PRIMARY_COUNTRY_OVERVIEWS,
} from '../../data/countryCatalog';
import {
  classifyUniversityResearchFit,
  evaluateUniversityPersonalAssessment,
} from '../../engine/evidenceEngine';
import {
  ActivityRecord,
  EssayEntry,
  ExtracurricularRecord,
  OpportunityRecord,
  ResearchFitTier,
  SavedUniversityEntry,
  StudentAcademicProfile,
  UniversityApplicationStatus,
  UniversityCountryFilter,
  UniversityProfile,
  UniversityProgramTrack,
  UniversityResearchNote,
} from '../../types/foundation';

const DATABASE_CARDS: {
  key: UniversityCountryFilter;
  label: string;
  code: string;
  tagline: string;
}[] = [
  { key: 'USA', label: 'USA', code: 'US', tagline: 'U.S. colleges & importer' },
  { key: 'China', label: 'China', code: 'CN', tagline: '985 / 211 / Double First-Class' },
  { key: 'Germany', label: 'Germany', code: 'DE', tagline: 'TU9 / U15 / Public & HAW' },
  { key: 'Canada', label: 'Canada', code: 'CA', tagline: 'U15 / Public & Polytechnics' },
  { key: 'ALL', label: 'Global', code: 'GLB', tagline: 'Combined deduplicated view' },
];

const PROGRAM_TRACKS: UniversityProgramTrack[] = [
  'Computer Science',
  'Artificial Intelligence',
  'Software Engineering',
  'Computer Engineering',
  'Data Science',
  'Cybersecurity',
  'Robotics',
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const APPLICATION_STATUS_OPTIONS: {
  value: UniversityApplicationStatus;
  label: string;
}[] = [
  { value: 'researching', label: 'Researching' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'applying', label: 'Applying' },
  { value: 'applied', label: 'Applied' },
  { value: 'decision_received', label: 'Decision Received' },
  { value: 'not_applying', label: 'Not Applying' },
];

type DirectoryMode = 'directory' | 'saved' | 'compare';
type DirectorySort =
  | 'alpha_asc'
  | 'alpha_desc'
  | 'country_asc'
  | 'research_fit'
  | 'tuition_asc'
  | 'saved_first';

const PAGE_SIZE = 18;

function getSortLetter(name: string): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
  const ch = normalized.charAt(0);
  return ch >= 'A' && ch <= 'Z' ? ch : '#';
}

function getTuitionRank(tier?: UniversityProfile['tuitionTier']): number {
  switch (tier) {
    case 'No / Low (<$5k/yr)':
      return 1;
    case 'Moderate ($5k–$25k/yr)':
      return 2;
    case 'High ($25k+/yr)':
      return 3;
    default:
      return 4;
  }
}

function hasPublishedScholarships(uni: UniversityProfile): boolean {
  return (
    uni.scholarships.some((s) => s.internationalEligible) ||
    uni.aidTier === 'Need-Blind / Full Need' ||
    uni.aidTier === 'Full-Ride Merit / Gov Scholarships' ||
    uni.aidTier === 'Partial Merit / Tuition Waivers'
  );
}

interface Props {
  universities: UniversityProfile[];
  universityNotes: UniversityResearchNote[];
  studentProfile: StudentAcademicProfile;
  activities: ActivityRecord[];
  essays: EssayEntry[];
  extracurriculars: ExtracurricularRecord[];
  opportunities: OpportunityRecord[];
  savedUniversities: SavedUniversityEntry[];
  compareUniIds: string[];
  selectedCountry: UniversityCountryFilter;
  selectedSpecificCountry: string | null;
  onSelectCountry: (country: UniversityCountryFilter) => void;
  onSelectSpecificCountry: (specificCountry: string | null) => void;
  onInspectProfile: (uniId: string) => void;
  onOpenPersonalCheck: (uniId: string) => void;
  onOpenOpportunityRadar: () => void;
  onToggleSaveUniversity: (uniId: string, uniName?: string) => Promise<boolean>;
  onUpdateSavedUniversity: (
    uniId: string,
    patch: Partial<Pick<SavedUniversityEntry, 'applicationStatus' | 'targetIntake' | 'personalNote'>>,
    uniName?: string
  ) => Promise<void>;
  onToggleCompareUniversity: (uniId: string) => void;
  onClearCompare: () => void;
  onImportUsaUniversities: (
    unis: UniversityProfile[]
  ) => Promise<{ added: number; skipped: number; total: number }>;
}

function VerificationStatusText({ status }: { status?: string }) {
  if (!status || status === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-sage)]">
        <CheckCircle2 className="w-3 h-3 shrink-0" />
        Verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-earth)]">
      <AlertCircle className="w-3 h-3 shrink-0" />
      {status}
    </span>
  );
}

function CountryOverviewPanel({
  overview,
  uniCount,
  onOpenOpportunityRadar,
  onClearSpecificCountry,
}: {
  overview: CountryOverviewReference;
  uniCount: number;
  onOpenOpportunityRadar: () => void;
  onClearSpecificCountry?: () => void;
}) {
  const [showSources, setShowSources] = useState(false);

  return (
    <section className="world-panel p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[var(--world-border)]">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-mono text-xs font-semibold shrink-0 border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] world-text"
            aria-hidden="true"
          >
            {overview.isoCode}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs world-text-muted">
              <span>{overview.regionLabel}</span>
              <span>·</span>
              <span className="font-mono tabular-nums">
                {uniCount} researched universit{uniCount === 1 ? 'y' : 'ies'}
              </span>
              <span>·</span>
              <span>Cycle {overview.applicationCycle}</span>
              <span>·</span>
              <span>Verified {overview.verifiedDate}</span>
            </div>
            <h2 className="font-serif-display text-xl font-semibold world-text mt-0.5">
              {overview.specificCountry} — Undergraduate CS &amp; International Admissions
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onClearSpecificCountry && (
            <button
              type="button"
              onClick={onClearSpecificCountry}
              className="world-btn-soft px-2.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap"
            >
              Clear {overview.specificCountry} Focus
            </button>
          )}
          <a
            href={overview.officialPortalUrl}
            target="_blank"
            rel="noreferrer"
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap text-[var(--accent-sky)]"
          >
            Official Portal <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <p className="text-sm world-text leading-relaxed">{overview.summary}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs leading-relaxed">
        <div className="space-y-1">
          <div className="font-semibold world-text">CS, AI &amp; Software Programs</div>
          <p className="world-text-muted">{overview.csProgramsOverview}</p>
          <p className="world-text-soft mt-1">{overview.csUndergraduateStructure}</p>
        </div>
        <div className="space-y-1">
          <div className="font-semibold world-text">Language &amp; Entrance Credentials</div>
          <p className="world-text-muted">{overview.languageRequirements}</p>
          <p className="world-text-soft mt-1">{overview.entranceRequirements}</p>
        </div>
        <div className="space-y-1">
          <div className="font-semibold world-text">Standardized Tests &amp; Exams</div>
          <p className="world-text-muted">{overview.standardizedTestsSummary}</p>
        </div>
        <div className="space-y-1">
          <div className="font-semibold world-text">First-Year &amp; Transfer Routes</div>
          <p className="world-text-muted">{overview.internationalRoutes}</p>
          <p className="world-text-soft mt-1">{overview.firstYearAndTransferRoutes}</p>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold world-text">Tuition, Living &amp; Fees</span>
            <VerificationStatusText status={overview.costsOverview.verificationStatus} />
          </div>
          <p className="world-text-muted">
            <strong className="world-text">Tuition:</strong> {overview.costsOverview.tuitionRange}
          </p>
          <p className="world-text-muted">
            <strong className="world-text">Living:</strong> {overview.costsOverview.livingCostEstimate}
          </p>
          <p className="world-text-soft">
            <strong className="world-text">Fees / Other:</strong> {overview.costsOverview.applicationFees} ·{' '}
            {overview.costsOverview.otherSignificantExpenses}
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-semibold world-text">Deadlines &amp; Intake Periods</div>
          <p className="world-text-muted">
            <strong className="world-text">Applications:</strong>{' '}
            {overview.deadlinesAndIntakes.applicationDeadlines}
          </p>
          <p className="world-text-muted">
            <strong className="world-text">Scholarships:</strong>{' '}
            {overview.deadlinesAndIntakes.scholarshipDeadlines}
          </p>
          <p className="world-text-soft">
            <strong className="world-text">Intakes:</strong>{' '}
            {overview.deadlinesAndIntakes.intakePeriods}
          </p>
        </div>
      </div>

      {/* Scholarships & Official Channels */}
      <div className="pt-4 border-t border-[var(--world-border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold world-text">
            Scholarships &amp; International Financial Aid Channels
          </div>
          <button
            type="button"
            onClick={onOpenOpportunityRadar}
            className="world-btn-soft inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap"
          >
            <Radar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            Track in Opportunity Radar
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {overview.scholarshipChannels.map((ch) => (
            <div key={ch.name} className="world-inset p-3 flex flex-col justify-between gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium world-text">{ch.name}</span>
                <VerificationStatusText status={ch.verificationStatus} />
              </div>
              <p className="world-text-muted">{ch.coverage}</p>
              <div className="flex items-center justify-between gap-2 text-[11px] world-text-soft pt-1">
                <span>Deadline: {ch.deadline}</span>
                <a
                  href={ch.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                  Official Source <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Collapsible Official Sources & Verification Metadata */}
      <div className="pt-3 border-t border-[var(--world-border)]">
        <button
          type="button"
          onClick={() => setShowSources((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium world-text-muted hover:text-[var(--world-text)] cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Official Sources &amp; Verification Record ({overview.officialSources.length})</span>
          {showSources ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
        {showSources && (
          <div className="mt-3 space-y-2 text-xs">
            {overview.officialSources.map((src) => (
              <div
                key={src.url}
                className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-[var(--world-border)] last:border-b-0"
              >
                <div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1"
                  >
                    {src.title}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <div className="text-[11px] font-mono world-text-soft">
                    Type: {src.sourceType} · Cycle: {src.applicationCycle} · Checked {src.verifiedDate}
                  </div>
                </div>
                <VerificationStatusText status={src.verificationStatus} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function UniversityLevel1CountryDirectory({
  universities,
  universityNotes,
  studentProfile,
  activities,
  essays,
  extracurriculars,
  opportunities,
  savedUniversities,
  compareUniIds,
  selectedCountry,
  selectedSpecificCountry,
  onSelectCountry,
  onSelectSpecificCountry,
  onInspectProfile,
  onOpenPersonalCheck,
  onOpenOpportunityRadar,
  onToggleSaveUniversity,
  onUpdateSavedUniversity,
  onToggleCompareUniversity,
  onClearCompare,
  onImportUsaUniversities,
}: Props) {
  const [directoryMode, setDirectoryMode] = useState<DirectoryMode>('directory');
  const [showCountryGuide, setShowCountryGuide] = useState(false);
  const [expandedDirOpen, setExpandedDirOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showUsaImporter, setShowUsaImporter] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<DirectorySort>('alpha_asc');
  const [showAllOnPage, setShowAllOnPage] = useState(false);
  const [savedStatusFilter, setSavedStatusFilter] = useState<UniversityApplicationStatus | 'ALL'>('ALL');
  const [comparePickerId, setComparePickerId] = useState('');

  // Multi-criteria filters
  const [filterSpecificCountry, setFilterSpecificCountry] = useState<string>('ALL');
  const [filterInstType, setFilterInstType] = useState<string>('ALL');
  const [filterTrack, setFilterTrack] = useState<string>('ALL');
  const [filterLanguage, setFilterLanguage] = useState<string>('ALL');
  const [filterTuition, setFilterTuition] = useState<string>('ALL');
  const [filterAid, setFilterAid] = useState<string>('ALL');
  const [filterEligibility, setFilterEligibility] = useState<string>('ALL');
  const [filterDeadline, setFilterDeadline] = useState<string>('ALL');
  const [filterTesting, setFilterTesting] = useState<string>('ALL');
  const [filterVerification, setFilterVerification] = useState<string>('ALL');
  const [filterFitTier, setFilterFitTier] = useState<ResearchFitTier | 'ALL'>('ALL');
  const [page, setPage] = useState(1);

  const savedById = useMemo(() => {
    const map = new Map<string, SavedUniversityEntry>();
    for (const entry of savedUniversities) {
      map.set(entry.universityId, entry);
    }
    return map;
  }, [savedUniversities]);

  const notesCountByUniId = useMemo(() => {
    const map = new Map<string, number>();
    for (const note of universityNotes) {
      map.set(note.universityId, (map.get(note.universityId) ?? 0) + 1);
    }
    return map;
  }, [universityNotes]);

  // Dynamically computed country counts & verification breakdowns (never hardcoded)
  const countByPrimaryTab = useMemo(() => {
    const counts: Record<UniversityCountryFilter, number> = {
      USA: 0,
      Canada: 0,
      Germany: 0,
      China: 0,
      Global: 0,
      ALL: universities.length,
    };
    for (const u of universities) {
      counts[u.country] = (counts[u.country] ?? 0) + 1;
    }
    return counts;
  }, [universities]);

  const verificationBreakdownByTab = useMemo(() => {
    const init = () => ({ verified: 0, needsVerification: 0, incomplete: 0 });
    const map: Record<UniversityCountryFilter, { verified: number; needsVerification: number; incomplete: number }> = {
      USA: init(),
      Canada: init(),
      Germany: init(),
      China: init(),
      Global: init(),
      ALL: init(),
    };
    for (const u of universities) {
      const bucket =
        u.recordCompleteness === 'Incomplete'
          ? 'incomplete'
          : u.recordCompleteness === 'Needs verification' ||
            u.costVerificationStatus === 'Needs verification'
          ? 'needsVerification'
          : 'verified';
      map[u.country][bucket] += 1;
      map.ALL[bucket] += 1;
    }
    return map;
  }, [universities]);

  const countBySpecificCountry = useMemo(() => {
    const map = new Map<string, number>();
    for (const u of universities) {
      const key = u.specificCountry ?? u.country;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [universities]);

  const ethiopiaCount = countBySpecificCountry.get('Ethiopia') ?? 0;

  const specificCountriesInScope = useMemo(() => {
    const set = new Set<string>();
    for (const u of universities) {
      if (selectedCountry === 'ALL' || u.country === selectedCountry) {
        set.add(u.specificCountry ?? u.country);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [universities, selectedCountry]);

  const activeSingleOverview = useMemo(() => {
    if (selectedSpecificCountry) {
      return (
        ALL_COUNTRY_OVERVIEWS.find((c) => c.specificCountry === selectedSpecificCountry) ?? null
      );
    }
    if (selectedCountry !== 'ALL') {
      return PRIMARY_COUNTRY_OVERVIEWS.find((c) => c.country === selectedCountry) ?? null;
    }
    return null;
  }, [selectedCountry, selectedSpecificCountry]);

  const activeFilterCount = [
    filterSpecificCountry,
    filterInstType,
    filterTrack,
    filterLanguage,
    filterTuition,
    filterAid,
    filterEligibility,
    filterDeadline,
    filterTesting,
    filterVerification,
  ].filter((v) => v !== 'ALL').length;

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedLetter('ALL');
    setFilterSpecificCountry('ALL');
    setFilterInstType('ALL');
    setFilterTrack('ALL');
    setFilterLanguage('ALL');
    setFilterTuition('ALL');
    setFilterAid('ALL');
    setFilterEligibility('ALL');
    setFilterDeadline('ALL');
    setFilterTesting('ALL');
    setFilterVerification('ALL');
    setFilterFitTier('ALL');
    setPage(1);
  };

  // Precompute research-fit classification for every university in the catalog
  const fitMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof classifyUniversityResearchFit>>();
    for (const u of universities) {
      map.set(u.id, classifyUniversityResearchFit({ university: u, profile: studentProfile }));
    }
    return map;
  }, [universities, studentProfile]);

  // Step 1: Scope + Search + Multi-criteria filters (BEFORE alphabet jump so A-Z bar reflects live availability)
  const filteredBeforeLetter = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return universities.filter((u) => {
      if (selectedSpecificCountry) {
        if ((u.specificCountry ?? u.country) !== selectedSpecificCountry) return false;
      } else if (selectedCountry !== 'ALL' && u.country !== selectedCountry) {
        return false;
      }

      if (
        filterSpecificCountry !== 'ALL' &&
        (u.specificCountry ?? u.country) !== filterSpecificCountry
      ) {
        return false;
      }
      if (filterInstType !== 'ALL' && u.institutionType !== filterInstType) return false;
      if (filterTrack !== 'ALL') {
        if (filterTrack === 'UNDERGRAD_CS') {
          if (u.undergraduateStudy === false) return false;
        } else if (!(u.programTracks ?? []).includes(filterTrack as UniversityProgramTrack)) {
          return false;
        }
      }
      if (filterLanguage !== 'ALL') {
        if (filterLanguage === 'English-taught') {
          if (u.teachingLanguage !== 'English' && u.teachingLanguage !== 'Bilingual') return false;
        } else if (filterLanguage === 'Other-language') {
          if (u.teachingLanguage === 'English') return false;
        } else if (u.teachingLanguage !== filterLanguage) {
          return false;
        }
      }
      if (filterTuition !== 'ALL' && u.tuitionTier !== filterTuition) return false;
      if (filterAid !== 'ALL') {
        if (filterAid === 'HAS_SCHOLARSHIPS') {
          if (!hasPublishedScholarships(u)) return false;
        } else if (u.aidTier !== filterAid) {
          return false;
        }
      }
      if (filterEligibility !== 'ALL') {
        if (filterEligibility === 'INTERNATIONAL_OPEN' && u.internationalEligible === false) {
          return false;
        }
        if (filterEligibility === 'INTL_SCHOLARSHIPS' && !hasPublishedScholarships(u)) {
          return false;
        }
        if (filterEligibility === 'TRANSFER_AVAILABLE' && !u.transferAvailable) {
          return false;
        }
      }
      if (filterDeadline !== 'ALL' && u.deadlineWindow !== filterDeadline) return false;
      if (filterTesting !== 'ALL' && u.testingCategory !== filterTesting) return false;
      if (filterVerification !== 'ALL') {
        const isIncomplete = u.recordCompleteness === 'Incomplete';
        const isNeedsVerify =
          u.recordCompleteness === 'Needs verification' ||
          u.costVerificationStatus === 'Needs verification';
        if (filterVerification === 'VERIFIED' && (isIncomplete || isNeedsVerify)) return false;
        if (filterVerification === 'NEEDS_VERIFICATION' && !isNeedsVerify) return false;
        if (filterVerification === 'INCOMPLETE' && !isIncomplete) return false;
        if (filterVerification === 'CS_NEEDS_VERIFICATION' && u.csProgramStatus !== 'Needs verification') {
          return false;
        }
      }
      if (filterFitTier !== 'ALL' && fitMap.get(u.id)?.tier !== filterFitTier) return false;

      if (q) {
        const hay = [
          u.name,
          u.city,
          u.country,
          u.specificCountry ?? '',
          u.teachingLanguage ?? '',
          u.networkLabel ?? '',
          u.sourceNumber ? `#${u.sourceNumber}` : '',
          u.overviewSummary ?? '',
          u.internationalEligibilityNote ?? '',
          ...u.programs,
          ...(u.programTracks ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    universities,
    selectedCountry,
    selectedSpecificCountry,
    filterSpecificCountry,
    filterInstType,
    filterTrack,
    filterLanguage,
    filterTuition,
    filterAid,
    filterEligibility,
    filterDeadline,
    filterTesting,
    filterVerification,
    filterFitTier,
    fitMap,
    searchQuery,
  ]);

  // Live letter counts for A-Z navigation strip
  const letterCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const u of filteredBeforeLetter) {
      const letter = getSortLetter(u.name);
      counts.set(letter, (counts.get(letter) ?? 0) + 1);
    }
    return counts;
  }, [filteredBeforeLetter]);

  // Step 2: Apply A-Z letter filter + chosen Sort order
  const orderedFiltered = useMemo(() => {
    const list =
      selectedLetter === 'ALL'
        ? filteredBeforeLetter
        : filteredBeforeLetter.filter((u) => getSortLetter(u.name) === selectedLetter);

    const tierOrder: Record<ResearchFitTier, number> = {
      stronger_fit: 1,
      possible_conditional: 2,
      major_gaps: 3,
    };

    return [...list].sort((a, b) => {
      if (sortBy === 'alpha_desc') return b.name.localeCompare(a.name);
      if (sortBy === 'country_asc') {
        const ca = a.specificCountry ?? a.country;
        const cb = b.specificCountry ?? b.country;
        if (ca !== cb) return ca.localeCompare(cb);
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'research_fit') {
        const ta = tierOrder[fitMap.get(a.id)?.tier ?? 'possible_conditional'];
        const tb = tierOrder[fitMap.get(b.id)?.tier ?? 'possible_conditional'];
        if (ta !== tb) return ta - tb;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'tuition_asc') {
        const ra = getTuitionRank(a.tuitionTier);
        const rb = getTuitionRank(b.tuitionTier);
        if (ra !== rb) return ra - rb;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'saved_first') {
        const sa = savedById.has(a.id) ? 0 : 1;
        const sb = savedById.has(b.id) ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
  }, [filteredBeforeLetter, selectedLetter, sortBy, fitMap, savedById]);

  const effectivePageSize = showAllOnPage ? Math.max(orderedFiltered.length, 1) : PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(orderedFiltered.length / effectivePageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedUniversities = useMemo(
    () =>
      orderedFiltered.slice((safePage - 1) * effectivePageSize, safePage * effectivePageSize),
    [orderedFiltered, safePage, effectivePageSize]
  );

  // Clean section groupings depending on active sort (A-Z letters, Country, or 3 Research-Fit Tiers)
  const groupedPageSections = useMemo(() => {
    if (sortBy === 'research_fit') {
      const groups: {
        key: string;
        title: string;
        subtitle: string;
        items: UniversityProfile[];
      }[] = [
        {
          key: 'stronger_fit',
          title: '1. Stronger Apparent Eligibility Fit',
          subtitle:
            'Recorded profile satisfies core published language, curriculum, and testing prerequisites.',
          items: [],
        },
        {
          key: 'possible_conditional',
          title: '2. Possible or Conditional Eligibility Fit',
          subtitle:
            'Missing profile fields, optional/entrance exam steps, or conditional requirements to verify.',
          items: [],
        },
        {
          key: 'major_gaps',
          title: '3. Major Eligibility Gaps or Currently Unsuitable Routes',
          subtitle:
            'Published language, mandatory test, or aid constraints not currently met (still visible for research).',
          items: [],
        },
      ];
      for (const u of paginatedUniversities) {
        const tier = fitMap.get(u.id)?.tier ?? 'possible_conditional';
        const target = groups.find((g) => g.key === tier);
        if (target) target.items.push(u);
      }
      return groups.filter((g) => g.items.length > 0);
    }

    if (sortBy === 'country_asc') {
      const byCountry = new Map<string, UniversityProfile[]>();
      for (const u of paginatedUniversities) {
        const key = u.specificCountry ?? u.country;
        const arr = byCountry.get(key) ?? [];
        arr.push(u);
        byCountry.set(key, arr);
      }
      return Array.from(byCountry.entries()).map(([countryName, items]) => ({
        key: countryName,
        title: countryName,
        subtitle: `${items.length} institution${items.length === 1 ? '' : 's'} shown`,
        items,
      }));
    }

    if (sortBy === 'alpha_asc' || sortBy === 'alpha_desc') {
      const byLetter = new Map<string, UniversityProfile[]>();
      for (const u of paginatedUniversities) {
        const letter = getSortLetter(u.name);
        const arr = byLetter.get(letter) ?? [];
        arr.push(u);
        byLetter.set(letter, arr);
      }
      return Array.from(byLetter.entries()).map(([letter, items]) => ({
        key: `letter-${letter}`,
        title: letter,
        subtitle: `${items.length} universit${items.length === 1 ? 'y' : 'ies'}`,
        items,
      }));
    }

    return [
      {
        key: 'all',
        title:
          sortBy === 'tuition_asc'
            ? 'Sorted by Tuition Tier (Lowest Published Cost First)'
            : 'Sorted with Saved Colleges First',
        subtitle: `${paginatedUniversities.length} displayed`,
        items: paginatedUniversities,
      },
    ];
  }, [paginatedUniversities, sortBy, fitMap]);

  const distinctCountriesCount = useMemo(
    () => new Set(universities.map((u) => u.specificCountry ?? u.country)).size,
    [universities]
  );

  // Saved list entries joined with university profiles
  const savedListItems = useMemo(() => {
    const joined = savedUniversities
      .map((entry) => {
        const uni = universities.find((u) => u.id === entry.universityId);
        return uni ? { entry, uni } : null;
      })
      .filter((x): x is { entry: SavedUniversityEntry; uni: UniversityProfile } => Boolean(x));

    const filtered =
      savedStatusFilter === 'ALL'
        ? joined
        : joined.filter((item) => item.entry.applicationStatus === savedStatusFilter);

    return filtered.sort((a, b) => a.uni.name.localeCompare(b.uni.name));
  }, [savedUniversities, universities, savedStatusFilter]);

  const savedStatusCounts = useMemo(() => {
    const counts: Record<UniversityApplicationStatus, number> = {
      researching: 0,
      shortlisted: 0,
      applying: 0,
      applied: 0,
      decision_received: 0,
      not_applying: 0,
    };
    for (const entry of savedUniversities) {
      if (universities.some((u) => u.id === entry.universityId)) {
        counts[entry.applicationStatus] = (counts[entry.applicationStatus] ?? 0) + 1;
      }
    }
    return counts;
  }, [savedUniversities, universities]);

  // Comparison entries with live Level 3 readiness calculation
  const compareEntries = useMemo(() => {
    return compareUniIds
      .map((id) => universities.find((u) => u.id === id))
      .filter((u): u is UniversityProfile => Boolean(u))
      .map((uni) => ({
        uni,
        savedEntry: savedById.get(uni.id),
        notesCount: notesCountByUniId.get(uni.id) ?? 0,
        assessment: evaluateUniversityPersonalAssessment({
          university: uni,
          profile: studentProfile,
          activities,
          essays,
          extracurriculars,
          notes: universityNotes,
          opportunities,
        }),
      }));
  }, [
    compareUniIds,
    universities,
    savedById,
    notesCountByUniId,
    studentProfile,
    activities,
    essays,
    extracurriculars,
    universityNotes,
    opportunities,
  ]);

  const tierCounts = useMemo(() => {
    const counts: Record<ResearchFitTier, number> = {
      stronger_fit: 0,
      possible_conditional: 0,
      major_gaps: 0,
    };
    for (const u of universities) {
      if (selectedSpecificCountry) {
        if ((u.specificCountry ?? u.country) !== selectedSpecificCountry) continue;
      } else if (selectedCountry !== 'ALL' && u.country !== selectedCountry) {
        continue;
      }
      const fit = fitMap.get(u.id);
      if (fit) counts[fit.tier] += 1;
    }
    return counts;
  }, [universities, selectedCountry, selectedSpecificCountry, fitMap]);

  return (
    <div className="space-y-6 motion-tab-enter">
      {/* 5 INDEPENDENT COUNTRY DATABASE NAVIGATION CARDS */}
      <section className="space-y-3" aria-label="Country Database Navigation">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" role="tablist">
          {DATABASE_CARDS.map((card) => {
            const isSelected = !selectedSpecificCountry && selectedCountry === card.key;
            const total = countByPrimaryTab[card.key];
            const breakdown = verificationBreakdownByTab[card.key];
            return (
              <button
                key={card.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  onSelectSpecificCountry(null);
                  onSelectCountry(card.key);
                  setFilterSpecificCountry('ALL');
                  setSelectedLetter('ALL');
                  setPage(1);
                }}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] shadow-sm'
                    : 'world-panel hover:border-[var(--world-border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold world-text-soft">
                    {card.code}
                  </span>
                  <span className="font-mono text-lg font-semibold tabular-nums world-text">
                    {total}
                  </span>
                </div>
                <div>
                  <div className="font-serif-display text-base font-semibold world-text leading-tight">
                    {card.label}
                  </div>
                  <div className="text-[11px] world-text-muted mt-0.5 truncate">
                    {card.tagline}
                  </div>
                </div>
                <div className="pt-2 border-t border-[var(--world-border)] flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums world-text-soft">
                  <span className="text-[var(--accent-sage)]">{breakdown.verified} verified</span>
                  <span>
                    {breakdown.needsVerification + breakdown.incomplete} to verify
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Secondary Explorer Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSelectCountry('Global');
                onSelectSpecificCountry('Ethiopia');
                setFilterSpecificCountry('ALL');
                setSelectedLetter('ALL');
                setPage(1);
                setShowCountryGuide(true);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                selectedSpecificCountry === 'Ethiopia'
                  ? 'world-btn-primary border-transparent'
                  : 'world-btn-soft'
              }`}
            >
              <span className="font-mono text-[10px] opacity-80">ET</span>
              <span>Ethiopia</span>
              <span className="font-mono tabular-nums text-[11px] opacity-80">
                ({ethiopiaCount})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowUsaImporter(true)}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Import USA Dataset</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowCountryGuide((v) => !v)}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{showCountryGuide ? 'Hide Country Guide' : 'Country Guide'}</span>
            </button>
            <button
              type="button"
              onClick={() => setExpandedDirOpen((v) => !v)}
              aria-expanded={expandedDirOpen}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              <Globe2 className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
              <span>All Countries ({EXPANDED_COUNTRY_OVERVIEWS.length})</span>
              {expandedDirOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* EXPANDABLE DIRECTORY OF CREDIBLE INTERNATIONAL DESTINATIONS */}
      {expandedDirOpen && (
        <section className="world-panel p-5 space-y-3 motion-tab-enter">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-base font-semibold world-text">
                International CS Destinations ({EXPANDED_COUNTRY_OVERVIEWS.length} Countries + USA,
                Canada, Germany, China)
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Choose any destination to view its official country admissions guide and filter its
                researched universities below.
              </p>
            </div>
            {selectedSpecificCountry && (
              <button
                type="button"
                onClick={() => {
                  onSelectSpecificCountry(null);
                  onSelectCountry('ALL');
                  setPage(1);
                }}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                Clear country focus
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {[...EXPANDED_COUNTRY_OVERVIEWS]
              .sort((a, b) => a.specificCountry.localeCompare(b.specificCountry))
              .map((dest) => {
                const uniCount = countBySpecificCountry.get(dest.specificCountry) ?? 0;
                const active = selectedSpecificCountry === dest.specificCountry;
                return (
                  <button
                    key={dest.specificCountry}
                    type="button"
                    onClick={() => {
                      onSelectCountry(dest.country);
                      onSelectSpecificCountry(dest.specificCountry);
                      setFilterSpecificCountry('ALL');
                      setSelectedLetter('ALL');
                      setPage(1);
                      setShowCountryGuide(true);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                        : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] font-mono world-text-soft">
                      <span>{dest.isoCode}</span>
                      <span className="tabular-nums">
                        {uniCount} uni{uniCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="text-xs font-medium world-text mt-0.5 truncate">
                      {dest.specificCountry}
                    </div>
                    <div className="text-[10px] world-text-soft truncate">{dest.regionLabel}</div>
                  </button>
                );
              })}
          </div>
        </section>
      )}

      {/* COUNTRY OVERVIEW PANEL (ALWAYS AVAILABLE WHEN SELECTED OR TOGGLED) */}
      {showCountryGuide &&
        (activeSingleOverview ? (
          <CountryOverviewPanel
            overview={activeSingleOverview}
            uniCount={
              selectedSpecificCountry
                ? countBySpecificCountry.get(selectedSpecificCountry) ?? 0
                : countByPrimaryTab[activeSingleOverview.country]
            }
            onOpenOpportunityRadar={onOpenOpportunityRadar}
            onClearSpecificCountry={
              selectedSpecificCountry
                ? () => {
                    onSelectSpecificCountry(null);
                    onSelectCountry('ALL');
                    setPage(1);
                  }
                : undefined
            }
          />
        ) : (
          <section className="world-panel p-6 space-y-5 motion-tab-enter">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[var(--world-border)]">
              <div>
                <div className="text-xs world-text-muted font-mono tabular-nums">
                  Combined Global Overview · {universities.length} Verified Institutions across{' '}
                  {distinctCountriesCount} Countries
                </div>
                <h2 className="font-serif-display text-xl font-semibold world-text mt-0.5">
                  Major Destination Systems Overview
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenOpportunityRadar}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap"
              >
                <Radar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Opportunity &amp; Scholarship Radar
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PRIMARY_COUNTRY_OVERVIEWS.map((ov) => (
                <div
                  key={ov.country}
                  className="world-inset p-4 flex flex-col justify-between gap-3 text-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif-display text-sm font-semibold world-text">
                        {ov.country} ({ov.isoCode})
                      </span>
                      <span className="font-mono text-[11px] world-text-soft tabular-nums">
                        {countByPrimaryTab[ov.country]} universities
                      </span>
                    </div>
                    <p className="world-text-muted leading-relaxed">{ov.summary}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--world-border)]">
                    <span className="text-[10px] font-mono world-text-soft">
                      Verified {ov.verifiedDate}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCountry(ov.country);
                        onSelectSpecificCountry(null);
                        setPage(1);
                      }}
                      className="font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      Open {ov.country} Guide →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

      {/* APPYBARA-INSPIRED WORKSPACE SWITCHER + HONEST DATABASE COVERAGE STRIP */}
      <section className="world-panel p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDirectoryMode('directory')}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors inline-flex items-center gap-2 cursor-pointer ${
                directoryMode === 'directory'
                  ? 'world-btn-primary border-transparent'
                  : 'world-btn-soft'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span>Global A–Z Directory</span>
              <span className="font-mono tabular-nums opacity-80">({universities.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setDirectoryMode('saved')}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors inline-flex items-center gap-2 cursor-pointer ${
                directoryMode === 'saved'
                  ? 'world-btn-primary border-transparent'
                  : 'world-btn-soft'
              }`}
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>My Saved College List</span>
              <span className="font-mono tabular-nums opacity-80">({savedUniversities.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setDirectoryMode('compare')}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors inline-flex items-center gap-2 cursor-pointer ${
                directoryMode === 'compare'
                  ? 'world-btn-primary border-transparent'
                  : 'world-btn-soft'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Compare Selected</span>
              <span className="font-mono tabular-nums opacity-80">({compareUniIds.length}/4)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenOpportunityRadar}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap self-start md:self-auto"
          >
            <Radar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            Scholarships &amp; Aid Radar
          </button>
        </div>

        {/* Transparent Database Coverage Notice */}
        <div className="world-inset px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] world-text-muted">
          <div className="leading-relaxed">
            <strong className="world-text">Independent Databases &amp; Data Integrity:</strong>{' '}
            <span className="font-mono tabular-nums world-text font-medium">
              {universities.length}
            </span>{' '}
            deduplicated real institutions across{' '}
            <span className="font-mono tabular-nums world-text font-medium">
              {distinctCountriesCount}
            </span>{' '}
            countries — USA ({countByPrimaryTab.USA}), China ({countByPrimaryTab.China}), Germany (
            {countByPrimaryTab.Germany}), Canada ({countByPrimaryTab.Canada}), plus Global
            destinations ({countByPrimaryTab.Global}). Missing tuition, SAT, acceptance rates, or
            CS availability are explicitly flagged <em>Needs verification</em> — never fabricated or
            treated as zero. Use <strong>Import USA Dataset</strong> to load your full U.S. list
            losslessly into IndexedDB.
          </div>
          <span className="font-mono text-[10px] world-text-soft shrink-0">
            Zero invented data
          </span>
        </div>
      </section>

      {/* ====================================================================
       * VIEW 1: GLOBAL A–Z SEARCHABLE UNIVERSITY DIRECTORY
       * ================================================================== */}
      {directoryMode === 'directory' && (
        <section className="space-y-4">
          {/* Search + Sort + Filter Controls */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-lg font-semibold world-text">
                {selectedSpecificCountry ??
                  (selectedCountry === 'ALL' ? 'Global University Directory' : `${selectedCountry} Directory`)}{' '}
                <span className="font-mono text-sm world-text-muted tabular-nums">
                  ({orderedFiltered.length} of {universities.length})
                </span>
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Organized alphabetically from A to Z with country, city, CS programs, aid policies,
                and one-click saving into your personal college list.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px] sm:w-64">
                <Search className="w-3.5 h-3.5 world-text-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search university, city, country, CS..."
                  className="world-input w-full pl-8 pr-3 py-2 text-xs"
                  aria-label="Search global university directory"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as DirectorySort);
                  setPage(1);
                }}
                aria-label="Sort universities"
                className="world-input px-3 py-2 text-xs font-medium"
              >
                <option value="alpha_asc">Sort: A → Z</option>
                <option value="alpha_desc">Sort: Z → A</option>
                <option value="country_asc">Sort: Country (A → Z)</option>
                <option value="tuition_asc">Sort: Tuition (Lowest First)</option>
                <option value="saved_first">Sort: Saved First</option>
                <option value="research_fit">Sort: Eligibility Fit Tiers</option>
              </select>

              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                  showFilters || activeFilterCount > 0
                    ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] world-text'
                    : 'world-btn-soft'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
              </button>

              {(activeFilterCount > 0 ||
                searchQuery.trim() ||
                selectedLetter !== 'ALL' ||
                filterFitTier !== 'ALL') && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* A–Z ALPHABET JUMP BAR */}
          <div
            className="world-panel px-3 py-2.5 flex flex-wrap items-center gap-1"
            role="navigation"
            aria-label="Alphabetical university filter"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedLetter('ALL');
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                selectedLetter === 'ALL'
                  ? 'world-btn-primary'
                  : 'world-text-muted hover:bg-[var(--world-surface-soft)]'
              }`}
            >
              A–Z ({filteredBeforeLetter.length})
            </button>
            {ALPHABET.map((letter) => {
              const count = letterCounts.get(letter) ?? 0;
              const isSelected = selectedLetter === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={count === 0}
                  onClick={() => {
                    setSelectedLetter(letter);
                    setPage(1);
                  }}
                  title={
                    count > 0
                      ? `${count} universit${count === 1 ? 'y' : 'ies'} starting with ${letter}`
                      : `No matching universities starting with ${letter}`
                  }
                  className={`w-7 h-7 rounded-lg text-[11px] font-mono font-medium transition-colors flex items-center justify-center ${
                    isSelected
                      ? 'world-btn-primary'
                      : count > 0
                      ? 'world-text hover:bg-[var(--world-surface-soft)] cursor-pointer'
                      : 'world-text-soft opacity-35 cursor-not-allowed'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>

          {/* MULTI-CRITERIA FILTER PANEL */}
          {showFilters && (
            <div className="world-panel p-5 space-y-3 motion-tab-enter">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold world-text">
                  <Filter className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Global Discovery Filters
                </div>
                <span className="text-[11px] world-text-soft">
                  Combine country, undergraduate CS track, scholarships, tuition, language &amp;
                  international eligibility
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block world-text-muted mb-1">1. Country / Location</label>
                  <select
                    value={filterSpecificCountry}
                    onChange={(e) => {
                      setFilterSpecificCountry(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">
                      All locations in scope ({specificCountriesInScope.length})
                    </option>
                    {specificCountriesInScope.map((c) => (
                      <option key={c} value={c}>
                        {c} ({countBySpecificCountry.get(c) ?? 0})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">
                    2. Undergraduate Study &amp; CS Track
                  </label>
                  <select
                    value={filterTrack}
                    onChange={(e) => {
                      setFilterTrack(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">All undergraduate CS &amp; related tracks</option>
                    <option value="UNDERGRAD_CS">Undergraduate Study Verified</option>
                    {PROGRAM_TRACKS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">
                    3. Scholarships &amp; Financial Aid
                  </label>
                  <select
                    value={filterAid}
                    onChange={(e) => {
                      setFilterAid(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">All aid policies</option>
                    <option value="HAS_SCHOLARSHIPS">
                      Has International Scholarships / Aid Listed
                    </option>
                    <option value="Need-Blind / Full Need">Need-Blind / Full Need</option>
                    <option value="Full-Ride Merit / Gov Scholarships">
                      Full-Ride Merit / Gov Scholarships
                    </option>
                    <option value="Partial Merit / Tuition Waivers">
                      Partial Merit / Tuition Waivers
                    </option>
                    <option value="Limited International Aid">Limited International Aid</option>
                  </select>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">4. Tuition Cost Tier</label>
                  <select
                    value={filterTuition}
                    onChange={(e) => {
                      setFilterTuition(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">All tuition tiers</option>
                    <option value="No / Low (<$5k/yr)">No / Low (&lt;$5k/yr)</option>
                    <option value="Moderate ($5k–$25k/yr)">Moderate ($5k–$25k/yr)</option>
                    <option value="High ($25k+/yr)">High ($25k+/yr)</option>
                    <option value="Needs verification">Unknown / Needs verification</option>
                  </select>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">5. Teaching Language</label>
                  <select
                    value={filterLanguage}
                    onChange={(e) => {
                      setFilterLanguage(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">All languages</option>
                    <option value="English-taught">English-taught (English or Bilingual)</option>
                    <option value="Other-language">Non-English / Local language tracks</option>
                    <option value="English">English only</option>
                    <option value="German">German</option>
                    <option value="Chinese">Chinese</option>
                    <option value="French">French</option>
                    <option value="Italian">Italian</option>
                    <option value="Bilingual">Bilingual</option>
                  </select>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">
                    6. International Eligibility &amp; Routes
                  </label>
                  <select
                    value={filterEligibility}
                    onChange={(e) => {
                      setFilterEligibility(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">All international pathways</option>
                    <option value="INTERNATIONAL_OPEN">Open to International Applicants</option>
                    <option value="INTL_SCHOLARSHIPS">
                      International Aid / Scholarships Available
                    </option>
                    <option value="TRANSFER_AVAILABLE">Transfer Route Documented</option>
                  </select>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">7. Public / Private</label>
                  <select
                    value={filterInstType}
                    onChange={(e) => {
                      setFilterInstType(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">All institution types</option>
                    <option value="Public">Public</option>
                    <option value="Private">Private</option>
                  </select>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">
                    8. Application Deadline Window
                  </label>
                  <select
                    value={filterDeadline}
                    onChange={(e) => {
                      setFilterDeadline(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">All deadline windows</option>
                    <option value="Early (Oct–Nov)">Early (Oct–Nov)</option>
                    <option value="Winter (Dec–Feb)">Winter (Dec–Feb)</option>
                    <option value="Spring–Summer (Mar–Jul)">Spring–Summer (Mar–Jul)</option>
                    <option value="Rolling / Multiple">Rolling / Multiple</option>
                  </select>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">
                    9. Standardized Testing Policy
                  </label>
                  <select
                    value={filterTesting}
                    onChange={(e) => {
                      setFilterTesting(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">All testing policies</option>
                    <option value="SAT/ACT Required">SAT/ACT Required</option>
                    <option value="Test-Optional / Flexible">Test-Optional / Flexible</option>
                    <option value="Entrance Exam / National Credential">
                      Entrance Exam / National Credential
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">
                    10. Data Verification Status
                  </label>
                  <select
                    value={filterVerification}
                    onChange={(e) => {
                      setFilterVerification(e.target.value);
                      setPage(1);
                    }}
                    className="world-input w-full px-2.5 py-2"
                  >
                    <option value="ALL">All verification levels</option>
                    <option value="VERIFIED">Verified profile</option>
                    <option value="NEEDS_VERIFICATION">Needs verification</option>
                    <option value="INCOMPLETE">Incomplete imported entry</option>
                    <option value="CS_NEEDS_VERIFICATION">CS availability needs verification</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* OPTIONAL RESEARCH-FIT FILTER STRIP WHEN SORTED BY FIT */}
          {sortBy === 'research_fit' && (
            <div className="world-inset p-4 space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    ['ALL', 'All Eligibility Fit Tiers'],
                    ['stronger_fit', `1. Stronger Fit (${tierCounts.stronger_fit})`],
                    ['possible_conditional', `2. Conditional (${tierCounts.possible_conditional})`],
                    ['major_gaps', `3. Major Gaps (${tierCounts.major_gaps})`],
                  ] as const
                ).map(([tierKey, label]) => (
                  <button
                    key={tierKey}
                    type="button"
                    onClick={() => {
                      setFilterFitTier(tierKey);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      filterFitTier === tierKey
                        ? 'world-btn-primary border-transparent'
                        : 'world-btn-soft'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] world-text-muted">
                Compares your recorded Student Academic Profile against published prerequisites
                only — never admission probabilities or guarantees.
              </p>
            </div>
          )}

          {/* UNIVERSITY CARDS LIST */}
          {orderedFiltered.length === 0 ? (
            <div className="world-panel p-8 text-center space-y-3">
              <Compass className="w-7 h-7 mx-auto world-text-soft" />
              <div className="font-serif-display text-base font-semibold world-text">
                No universities match your current search or filters
              </div>
              <p className="text-xs world-text-muted max-w-md mx-auto">
                Try clearing a filter, selecting A–Z to show all letters, or switching to the ALL
                tab.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="world-btn-primary px-4 py-2 text-xs font-medium rounded-xl"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {groupedPageSections.map((group) => (
                <div key={group.key} className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-[var(--world-border)]">
                    <h4 className="font-serif-display text-base font-semibold world-text">
                      {group.title}
                    </h4>
                    <span className="text-xs world-text-soft font-mono tabular-nums">
                      {group.subtitle}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {group.items.map((uni) => {
                      const savedEntry = savedById.get(uni.id);
                      const isSaved = Boolean(savedEntry);
                      const isComparing = compareUniIds.includes(uni.id);
                      const savedNotesCount = notesCountByUniId.get(uni.id) ?? 0;
                      const websiteHref = uni.websiteUrl ?? uni.officialAdmissionsUrl;

                      return (
                        <article
                          key={uni.id}
                          className="world-panel world-panel-interactive p-5 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            {/* Location + Save / Compare quick buttons */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[11px] font-medium world-text-muted truncate">
                                  {uni.specificCountry ?? uni.country} · {uni.city}
                                </div>
                                <div className="text-[11px] font-mono world-text-soft mt-0.5">
                                  {uni.institutionType ?? 'Institution'} ·{' '}
                                  {uni.teachingLanguage ?? 'English'}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onToggleCompareUniversity(uni.id)}
                                  title={
                                    isComparing
                                      ? 'Remove from side-by-side comparison'
                                      : 'Add to side-by-side comparison (up to 4)'
                                  }
                                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                    isComparing
                                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                                      : 'border-[var(--world-border)] world-text-soft hover:text-[var(--world-text)]'
                                  }`}
                                  aria-label={`Compare ${uni.name}`}
                                >
                                  <Scale className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleSaveUniversity(uni.id, uni.name)}
                                  title={
                                    isSaved
                                      ? 'Remove from My Saved College List'
                                      : 'Save to My Saved College List'
                                  }
                                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                    isSaved
                                      ? 'bg-[var(--accent-sage-soft)] border-[var(--accent-sage)] text-[var(--accent-sage)]'
                                      : 'border-[var(--world-border)] world-text-soft hover:text-[var(--world-text)]'
                                  }`}
                                  aria-label={isSaved ? `Unsave ${uni.name}` : `Save ${uni.name}`}
                                >
                                  {isSaved ? (
                                    <BookmarkCheck className="w-3.5 h-3.5" />
                                  ) : (
                                    <Bookmark className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* University Name */}
                            <button
                              type="button"
                              onClick={() => onInspectProfile(uni.id)}
                              className="text-left group cursor-pointer block"
                            >
                              <h5 className="font-serif-display text-base font-semibold world-text group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                                {uni.name}
                              </h5>
                            </button>

                            {uni.overviewSummary && (
                              <p className="text-xs world-text-muted leading-relaxed line-clamp-2">
                                {uni.overviewSummary}
                              </p>
                            )}

                            {/* Clean Structured Facts (Zero Pill Clutter) */}
                            <div className="pt-2.5 border-t border-[var(--world-border)] space-y-1.5 text-[11px] world-text-soft">
                              {(uni.sourceNumber || uni.networkLabel) && (
                                <div className="truncate font-mono text-[10px] world-text-muted">
                                  {uni.sourceNumber ? `#${uni.sourceNumber}` : ''}
                                  {uni.sourceNumber && uni.networkLabel ? ' · ' : ''}
                                  {uni.networkLabel ?? ''}
                                </div>
                              )}
                              <div className="truncate">
                                <strong className="world-text">CS Programs:</strong>{' '}
                                {uni.csProgramStatus === 'Needs verification'
                                  ? 'Needs verification'
                                  : `${uni.programs.slice(0, 2).join(' · ')}${
                                      uni.programs.length > 2 ? ` +${uni.programs.length - 2}` : ''
                                    }`}
                              </div>
                              <div>
                                <strong className="world-text">Tuition / Aid:</strong>{' '}
                                {uni.tuitionTier ?? 'Needs verification'} ·{' '}
                                {uni.costVerificationStatus === 'Needs verification'
                                  ? 'Verify policy'
                                  : uni.aidTier ?? 'Verify policy'}
                              </div>
                              {(uni.acceptanceRateNote || uni.studentPopulationNote) && (
                                <div className="truncate">
                                  <strong className="world-text">Admit / Size:</strong>{' '}
                                  {uni.acceptanceRateNote?.startsWith('Not provided')
                                    ? 'Missing'
                                    : uni.acceptanceRateNote ?? '—'}{' '}
                                  ·{' '}
                                  {uni.studentPopulationNote?.startsWith('Not provided')
                                    ? 'Missing'
                                    : uni.studentPopulationNote ?? '—'}
                                </div>
                              )}
                              <div className="flex items-center justify-between gap-2">
                                <VerificationStatusText
                                  status={
                                    uni.recordCompleteness ??
                                    uni.costVerificationStatus ??
                                    'Verified'
                                  }
                                />
                                <span className="font-mono text-[10px] shrink-0">
                                  Checked {uni.lastVerifiedDate ?? '2026-02-20'}
                                </span>
                              </div>
                            </div>

                            {/* Inline Application Status Selector when Saved */}
                            {savedEntry && (
                              <div className="pt-2 border-t border-[var(--world-border)] flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-medium text-[var(--accent-sage)]">
                                  Status
                                </span>
                                <select
                                  value={savedEntry.applicationStatus}
                                  onChange={(e) =>
                                    onUpdateSavedUniversity(
                                      uni.id,
                                      {
                                        applicationStatus: e.target
                                          .value as UniversityApplicationStatus,
                                      },
                                      uni.name
                                    )
                                  }
                                  className="world-input px-2 py-1 text-[11px] font-medium"
                                  aria-label={`Application status for ${uni.name}`}
                                >
                                  {APPLICATION_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>

                          {/* Card Footer Actions */}
                          <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--world-border)] text-xs">
                            <div className="flex items-center gap-2.5 text-[11px] world-text-soft">
                              <a
                                href={websiteHref}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[var(--accent-sky)] hover:underline inline-flex items-center gap-0.5"
                              >
                                Website <ExternalLink className="w-3 h-3" />
                              </a>
                              <span>·</span>
                              <span className="font-mono tabular-nums">
                                {savedNotesCount} note{savedNotesCount === 1 ? '' : 's'}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <button
                                type="button"
                                onClick={() => onInspectProfile(uni.id)}
                                className="font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                              >
                                Open Profile
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenPersonalCheck(uni.id)}
                                className="font-medium text-[var(--accent-sage)] hover:underline cursor-pointer"
                              >
                                Readiness
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* PAGINATION & SHOW ALL CONTROLS */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--world-border)] text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="world-text-muted font-mono tabular-nums">
                    Showing {(safePage - 1) * effectivePageSize + 1}–
                    {Math.min(safePage * effectivePageSize, orderedFiltered.length)} of{' '}
                    {orderedFiltered.length} universities
                  </span>
                  {orderedFiltered.length > PAGE_SIZE && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllOnPage((v) => !v);
                        setPage(1);
                      }}
                      className="text-[var(--accent-primary)] hover:underline font-medium cursor-pointer"
                    >
                      {showAllOnPage ? `Paginate (${PAGE_SIZE} per page)` : `Show all ${orderedFiltered.length}`}
                    </button>
                  )}
                </div>

                {totalPages > 1 && !showAllOnPage && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg disabled:opacity-45"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        className={`px-2.5 py-1.5 rounded-lg font-mono text-xs border transition-colors cursor-pointer ${
                          num === safePage
                            ? 'world-btn-primary border-transparent'
                            : 'world-btn-soft'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg disabled:opacity-45"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ====================================================================
       * VIEW 2: MY SAVED COLLEGE LIST & APPLICATION STATUS TRACKER
       * ================================================================== */}
      {directoryMode === 'saved' && (
        <section className="space-y-4 motion-tab-enter">
          <div className="world-panel p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-serif-display text-lg font-semibold world-text">
                  My Saved College List ({savedUniversities.length})
                </h3>
                <p className="text-xs world-text-muted mt-0.5">
                  Track your shortlisted universities, application status, target intake, and saved
                  research notes in one persistent IndexedDB list.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDirectoryMode('directory')}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Add from A–Z Directory
              </button>
            </div>

            {/* Status Filter Strip */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setSavedStatusFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                  savedStatusFilter === 'ALL'
                    ? 'world-btn-primary border-transparent'
                    : 'world-btn-soft'
                }`}
              >
                All ({savedUniversities.length})
              </button>
              {APPLICATION_STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSavedStatusFilter(opt.value)}
                  className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                    savedStatusFilter === opt.value
                      ? 'world-btn-primary border-transparent'
                      : 'world-btn-soft'
                  }`}
                >
                  {opt.label}{' '}
                  <span className="font-mono tabular-nums opacity-80">
                    ({savedStatusCounts[opt.value]})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {savedListItems.length === 0 ? (
            <div className="world-panel p-10 text-center space-y-3">
              <Bookmark className="w-8 h-8 mx-auto world-text-soft" />
              <div className="font-serif-display text-base font-semibold world-text">
                {savedUniversities.length === 0
                  ? 'Your Saved College List is empty'
                  : 'No saved universities with this application status'}
              </div>
              <p className="text-xs world-text-muted max-w-md mx-auto">
                {savedUniversities.length === 0
                  ? 'Click the bookmark icon on any university in the Global A–Z Directory or inside a Level 2 Profile to build your personal list.'
                  : 'Select another status filter above or update a university’s status.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSavedStatusFilter('ALL');
                  setDirectoryMode('directory');
                }}
                className="world-btn-primary px-4 py-2 text-xs font-medium rounded-xl"
              >
                Browse Global A–Z Directory
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedListItems.map(({ entry, uni }) => {
                const notesCount = notesCountByUniId.get(uni.id) ?? 0;
                const isComparing = compareUniIds.includes(uni.id);
                return (
                  <article key={uni.id} className="world-panel p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[11px] world-text-muted">
                          {uni.specificCountry ?? uni.country} · {uni.city} ·{' '}
                          {uni.teachingLanguage ?? 'English'}
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectProfile(uni.id)}
                          className="text-left group cursor-pointer"
                        >
                          <h4 className="font-serif-display text-base font-semibold world-text group-hover:text-[var(--accent-primary)] mt-0.5">
                            {uni.name}
                          </h4>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSaveUniversity(uni.id, uni.name)}
                        className="world-text-soft hover:text-[var(--accent-primary)] p-1 cursor-pointer"
                        title="Remove from Saved College List"
                        aria-label={`Remove ${uni.name} from saved list`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[11px] world-text-soft mb-1">
                          Application Status
                        </label>
                        <select
                          value={entry.applicationStatus}
                          onChange={(e) =>
                            onUpdateSavedUniversity(
                              uni.id,
                              {
                                applicationStatus: e.target
                                  .value as UniversityApplicationStatus,
                              },
                              uni.name
                            )
                          }
                          className="world-input w-full px-2.5 py-1.5 text-xs font-medium"
                        >
                          {APPLICATION_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] world-text-soft mb-1">
                          Target Intake (Optional)
                        </label>
                        <input
                          type="text"
                          value={entry.targetIntake ?? ''}
                          onChange={(e) =>
                            onUpdateSavedUniversity(
                              uni.id,
                              { targetIntake: e.target.value },
                              uni.name
                            )
                          }
                          placeholder="e.g., Fall 2027"
                          className="world-input w-full px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="text-[11px] world-text-soft space-y-1 pt-2 border-t border-[var(--world-border)]">
                      <div>
                        <strong className="world-text">Deadline Window:</strong>{' '}
                        {uni.deadlineWindow ?? 'Annual'} ·{' '}
                        <strong className="world-text">Tuition:</strong>{' '}
                        {uni.tuitionTier ?? 'Needs verification'}
                      </div>
                      <div>
                        <strong className="world-text">Aid Policy:</strong>{' '}
                        {uni.aidTier ?? 'Verify official website'} ·{' '}
                        <strong className="world-text">Research Notes:</strong>{' '}
                        <span className="font-mono tabular-nums">{notesCount}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--world-border)] text-xs">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onInspectProfile(uni.id)}
                          className="font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Open Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPersonalCheck(uni.id)}
                          className="font-medium text-[var(--accent-sage)] hover:underline cursor-pointer"
                        >
                          Readiness Check
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleCompareUniversity(uni.id)}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
                          isComparing ? 'text-[var(--accent-primary)]' : 'world-text-muted hover:text-[var(--world-text)]'
                        }`}
                      >
                        <Scale className="w-3.5 h-3.5" />
                        {isComparing ? 'In Compare' : 'Compare'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ====================================================================
       * VIEW 3: CLEAN SIDE-BY-SIDE UNIVERSITY COMPARISON (UP TO 4 CARDS)
       * ================================================================== */}
      {directoryMode === 'compare' && (
        <section className="space-y-4 motion-tab-enter">
          <div className="world-panel p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-lg font-semibold world-text">
                Side-by-Side University Comparison ({compareEntries.length}/4)
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Compare up to 4 universities cleanly across location, CS programs, tuition &amp;
                living costs, international eligibility, scholarships, deadlines, and your live
                readiness ratio.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {compareEntries.length < 4 && (
                <>
                  <select
                    value={comparePickerId}
                    onChange={(e) => setComparePickerId(e.target.value)}
                    className="world-input px-2.5 py-2 text-xs max-w-[230px]"
                    aria-label="Add university to compare"
                  >
                    <option value="">Add university to compare...</option>
                    {universities
                      .filter((u) => !compareUniIds.includes(u.id))
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.specificCountry ?? u.country})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={!comparePickerId}
                    onClick={() => {
                      if (!comparePickerId) return;
                      onToggleCompareUniversity(comparePickerId);
                      setComparePickerId('');
                    }}
                    className="world-btn-primary inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium disabled:opacity-45"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </>
              )}
              {compareEntries.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCompare}
                  className="world-btn-soft px-3 py-2 rounded-xl text-xs font-medium"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {compareEntries.length === 0 ? (
            <div className="world-panel p-10 text-center space-y-3">
              <Scale className="w-8 h-8 mx-auto world-text-soft" />
              <div className="font-serif-display text-base font-semibold world-text">
                Select 2 to 4 universities to compare side-by-side
              </div>
              <p className="text-xs world-text-muted max-w-md mx-auto">
                Use the dropdown above or click the scale icon on any university card in the Global
                A–Z Directory.
              </p>
              <button
                type="button"
                onClick={() => setDirectoryMode('directory')}
                className="world-btn-primary px-4 py-2 text-xs font-medium rounded-xl"
              >
                Browse Global A–Z Directory
              </button>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-4 ${
                compareEntries.length === 1
                  ? 'md:grid-cols-1 max-w-xl'
                  : compareEntries.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 xl:grid-cols-4'
              }`}
            >
              {compareEntries.map(({ uni, savedEntry, notesCount, assessment }) => (
                <article
                  key={uni.id}
                  className="world-panel p-5 flex flex-col justify-between gap-4 text-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                      <div>
                        <div className="text-[11px] world-text-muted">
                          {uni.specificCountry ?? uni.country} · {uni.city}
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectProfile(uni.id)}
                          className="text-left group cursor-pointer"
                        >
                          <h4 className="font-serif-display text-base font-semibold world-text group-hover:text-[var(--accent-primary)] mt-0.5">
                            {uni.name}
                          </h4>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleCompareUniversity(uni.id)}
                        className="world-text-soft hover:text-[var(--accent-primary)] p-1 cursor-pointer"
                        aria-label={`Remove ${uni.name} from comparison`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2.5 divide-y divide-[var(--world-border)]">
                      <div className="pt-0">
                        <div className="text-[10px] uppercase tracking-wide world-text-soft">
                          CS &amp; Related Programs
                        </div>
                        <div className="world-text mt-0.5">{uni.programs.join(' · ')}</div>
                      </div>
                      <div className="pt-2">
                        <div className="text-[10px] uppercase tracking-wide world-text-soft">
                          International Eligibility &amp; Language
                        </div>
                        <div className="world-text mt-0.5">
                          {uni.internationalEligible === false
                            ? 'Restricted — verify official policy'
                            : 'Open to international applicants'}{' '}
                          · {uni.teachingLanguage ?? 'English'}
                        </div>
                      </div>
                      <div className="pt-2">
                        <div className="text-[10px] uppercase tracking-wide world-text-soft">
                          Annual Tuition ({uni.costVerificationStatus ?? 'Verify'})
                        </div>
                        <div className="world-text-muted mt-0.5">
                          {uni.tuitionAnnualNote ??
                            'Unknown / Not published — verify on official website'}
                        </div>
                      </div>
                      <div className="pt-2">
                        <div className="text-[10px] uppercase tracking-wide world-text-soft">
                          Living Costs
                        </div>
                        <div className="world-text-muted mt-0.5">
                          {uni.livingCostAnnualNote ??
                            'Unknown / Not published — verify on official website'}
                        </div>
                      </div>
                      <div className="pt-2">
                        <div className="text-[10px] uppercase tracking-wide world-text-soft">
                          Financial Aid &amp; Scholarships
                        </div>
                        <div className="world-text-muted mt-0.5">
                          <strong className="world-text">{uni.aidTier ?? 'Verify policy'}</strong> ·{' '}
                          {uni.scholarships.length} published award
                          {uni.scholarships.length === 1 ? '' : 's'}
                        </div>
                      </div>
                      <div className="pt-2">
                        <div className="text-[10px] uppercase tracking-wide world-text-soft">
                          Testing &amp; Language Requirements
                        </div>
                        <div className="world-text-muted mt-0.5">
                          {uni.testingCategory ?? 'See profile'}
                          {uni.ieltsMinScore ? ` · IELTS ≥ ${uni.ieltsMinScore}` : ''}
                          {uni.toeflMinScore ? ` · TOEFL ≥ ${uni.toeflMinScore}` : ''}
                          {uni.germanRequiredLevel ? ` · German ${uni.germanRequiredLevel}` : ''}
                          {uni.hskRequiredLevel ? ` · ${uni.hskRequiredLevel}` : ''}
                        </div>
                      </div>
                      <div className="pt-2">
                        <div className="text-[10px] uppercase tracking-wide world-text-soft">
                          First-Year &amp; Transfer Routes
                        </div>
                        <div className="world-text-muted mt-0.5">
                          First-year: {uni.deadlineWindow ?? 'Annual'} · Transfer:{' '}
                          {uni.transferAvailable ? 'Documented' : 'Restricted / Verify'}
                        </div>
                      </div>
                      <div className="pt-2">
                        <div className="text-[10px] uppercase tracking-wide world-text-soft">
                          Your Live Readiness &amp; Status
                        </div>
                        <div className="world-text mt-0.5 font-mono tabular-nums">
                          {assessment.readinessCompletedCount}/{assessment.readinessApplicableCount}{' '}
                          ready · {notesCount} note{notesCount === 1 ? '' : 's'}
                          {savedEntry ? ` · ${savedEntry.applicationStatus.replace('_', ' ')}` : ''}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--world-border)]">
                    <a
                      href={uni.officialAdmissionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1"
                    >
                      Official Site <ExternalLink className="w-3 h-3" />
                    </a>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onInspectProfile(uni.id)}
                        className="font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPersonalCheck(uni.id)}
                        className="font-medium text-[var(--accent-sage)] hover:underline cursor-pointer"
                      >
                        Readiness
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <UsaDatasetImporterModal
        isOpen={showUsaImporter}
        existingCount={countByPrimaryTab.USA}
        onClose={() => setShowUsaImporter(false)}
        onImport={onImportUsaUniversities}
      />
    </div>
  );
}
