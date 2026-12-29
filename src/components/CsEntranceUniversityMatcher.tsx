import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  ExternalLink,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import { REFERENCE_UNIVERSITIES } from '../data/universityCatalog';
import {
  EXAM_REQ_LABELS,
  VERIFIED_UNIVERSITY_EXAM_MATRIX,
} from '../data/csEntranceUniversityMatcher';
import type {
  CsExamId,
  ExamRequirementStatus,
  UniversityExamMatrixEntry,
} from '../types/csEntranceExam';

interface CsEntranceUniversityMatcherProps {
  highPriorityUniIds: string[];
  onToggleHighPriority: (uniId: string) => void;
  onJumpToAcademy: (examId: CsExamId) => void;
  examMasteryById: Record<CsExamId, number>;
}

function StatusBadge({ status }: { status: ExamRequirementStatus }) {
  const meta = EXAM_REQ_LABELS[status];
  const cls =
    meta.tone === 'required'
      ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]'
      : meta.tone === 'warn'
      ? 'border-amber-500/45 bg-amber-500/10 text-amber-600 dark:text-amber-400'
      : meta.tone === 'optional'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted';
  return (
    <span className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-semibold ${cls}`}>
      {meta.label}
    </span>
  );
}

export const CsEntranceUniversityMatcher: React.FC<CsEntranceUniversityMatcherProps> = ({
  highPriorityUniIds,
  onToggleHighPriority,
  onJumpToAcademy,
  examMasteryById,
}) => {
  const { data } = useFoundation();
  const [filterMode, setFilterMode] = useState<'all' | 'high_priority' | 'high_readiness' | 'exam_required'>('all');
  const [search, setSearch] = useState('');

  const savedIds = useMemo(
    () => new Set((data.settings.savedUniversities ?? []).map((u) => u.universityId)),
    [data.settings.savedUniversities]
  );

  // Merge verified exam matrix with any additional universities saved in the user's database
  const mergedEntries = useMemo(() => {
    const byId = new Map<string, UniversityExamMatrixEntry>();
    for (const entry of VERIFIED_UNIVERSITY_EXAM_MATRIX) {
      byId.set(entry.universityId, entry);
    }

    const catalog = data.universities.length > 0 ? data.universities : REFERENCE_UNIVERSITIES;
    for (const saved of data.settings.savedUniversities ?? []) {
      if (byId.has(saved.universityId)) continue;
      const uni = catalog.find((u) => u.id === saved.universityId);
      if (!uni) continue;
      byId.set(uni.id, {
        universityId: uni.id,
        fallbackName: uni.name,
        fallbackCountry: uni.specificCountry || uni.country,
        fallbackCity: uni.city,
        priorityTier: 'Strong Target',
        deadlineSummary: uni.deadlines?.[0]?.value || 'Verify exact deadline on official portal',
        deadlineSortOrder: 5,
        exams: {
          tmua: 'verify_officially',
          mat: 'verify_officially',
          eju: 'verify_officially',
          csca: 'verify_officially',
          satAct: uni.testingCategory === 'SAT/ACT Required' ? 'required' : 'verify_officially',
          otherExams: uni.entranceExamName || uni.testingPolicy,
        },
        requirementNotes:
          'Imported from your saved universities list. This institution has not yet been individually pre-audited for TMUA/MAT/EJU/CSCA — always verify directly on the official international admissions page.',
        eligibilityVsCompetitiveness:
          'Acceptance rate describes overall selectivity, never your personal probability. Check exact major-specific testing and English requirements officially.',
        officialUrl: uni.officialAdmissionsUrl || uni.websiteUrl || '',
        verificationDate: uni.lastVerifiedDate || 'Needs verification',
        relevantAcademies: uni.country === 'China' ? ['csca'] : uni.specificCountry === 'Japan' ? ['eju'] : ['tmua'],
        readinessChecks: {
          needsStrongMath: true,
          needsProofReasoning: false,
          needsSatOrAct: uni.testingCategory === 'SAT/ACT Required',
          needsEnglishProof: true,
        },
      });
    }

    return Array.from(byId.values()).map((entry) => {
      const uniRecord = catalog.find((u) => u.id === entry.universityId);
      const isHighPriority = highPriorityUniIds.includes(entry.universityId) || savedIds.has(entry.universityId);
      const hasRequiredExam =
        entry.exams.tmua === 'required' ||
        entry.exams.eju === 'required' ||
        entry.exams.csca === 'required' ||
        entry.exams.satAct === 'required';

      // Honest readiness signal derived ONLY from student's actual local exam progress & profile
      const relevantScores = entry.relevantAcademies.map((id) => examMasteryById[id] ?? 0);
      const avgRelevantMastery =
        relevantScores.length > 0
          ? Math.round(relevantScores.reduce((a, b) => a + b, 0) / relevantScores.length)
          : 0;
      const highReadiness = avgRelevantMastery >= 50;

      // Exam relevance indicator
      const relevanceLabel = hasRequiredExam
        ? 'High — Mandatory Test'
        : entry.exams.eju === 'conditional_route' || entry.exams.satAct === 'conditional_route'
        ? 'Medium — Route-Dependent'
        : 'Low / Holistic Only';

      return {
        entry,
        name: uniRecord?.name || entry.fallbackName,
        city: uniRecord?.city || entry.fallbackCity,
        country: uniRecord?.specificCountry || uniRecord?.country || entry.fallbackCountry,
        acceptanceRateNote: uniRecord?.acceptanceRateNote || null,
        isSavedInExplorer: savedIds.has(entry.universityId),
        isHighPriority,
        hasRequiredExam,
        avgRelevantMastery,
        highReadiness,
        relevanceLabel,
      };
    });
  }, [data.universities, data.settings.savedUniversities, highPriorityUniIds, savedIds, examMasteryById]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedEntries.filter((row) => {
      if (filterMode === 'high_priority' && !row.isHighPriority) return false;
      if (filterMode === 'high_readiness' && !row.highReadiness) return false;
      if (filterMode === 'exam_required' && !row.hasRequiredExam) return false;
      if (q && !`${row.name} ${row.country} ${row.city}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mergedEntries, filterMode, search]);

  const upcomingDeadlines = useMemo(
    () =>
      [...mergedEntries]
        .filter((r) => r.isHighPriority || r.hasRequiredExam)
        .sort((a, b) => a.entry.deadlineSortOrder - b.entry.deadlineSortOrder)
        .slice(0, 6),
    [mergedEntries]
  );

  return (
    <div className="space-y-5">
      {/* Critical Oxford MAT → TMUA & Integrity Banner */}
      <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
        <div className="text-xs world-text space-y-1 leading-relaxed">
          <div className="font-semibold">
            Verified Admissions Update (Dec 2026): Oxford Replaced MAT with TMUA
          </div>
          <p className="world-text-muted">
            University of Oxford discontinued the MAT after October 2025. Starting with 2026 entry, Oxford Math &amp; CS applicants sit the <strong>TMUA</strong> (joining Cambridge CS, Imperial, and Warwick). Meanwhile, <strong>SJTU</strong> requires <strong>CSCA</strong> (SAT/ACT cannot replace it), <strong>Vanderbilt &amp; Duke</strong> do not use TMUA/MAT/EJU/CSCA, and <strong>UTokyo PEAK</strong> does not use EJU. Always verify exact current-year deadlines on the official link for each school.
          </p>
        </div>
      </div>

      {/* Upcoming Deadlines Strip */}
      <div className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold world-text">
          <CalendarClock className="w-4 h-4 text-[var(--accent-primary)]" />
          Upcoming Deadlines &amp; Test Windows (Prioritized Schools)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {upcomingDeadlines.map((row) => (
            <div
              key={row.entry.universityId}
              className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-1"
            >
              <div className="text-xs font-semibold world-text truncate">{row.name}</div>
              <div className="text-[11px] world-text-muted">{row.entry.deadlineSummary}</div>
              <div className="text-[10px] font-semibold text-[var(--accent-primary)]">
                {row.relevanceLabel}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: `All (${mergedEntries.length})` },
            {
              id: 'high_priority',
              label: `High Priority Universities (${mergedEntries.filter((r) => r.isHighPriority).length})`,
            },
            {
              id: 'high_readiness',
              label: `High Admission Readiness (${mergedEntries.filter((r) => r.highReadiness).length})`,
            },
            {
              id: 'exam_required',
              label: `Entrance Exam Required (${mergedEntries.filter((r) => r.hasRequiredExam).length})`,
            },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilterMode(btn.id as typeof filterMode)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
                filterMode === btn.id
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted hover:world-text'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search university or country..."
          className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-1.5 text-xs world-text w-56"
        />
      </div>

      {filterMode === 'high_readiness' && filtered.length === 0 && (
        <div className="rounded-xl border border-dashed border-[var(--world-border)] p-6 text-center text-xs world-text-muted">
          No universities hit the ≥50% exam mastery threshold yet — this indicator strictly tracks your real completed lessons &amp; quiz scores inside the academies (never fabricated readiness!).
        </div>
      )}

      {/* University Cards */}
      <div className="space-y-3">
        {filtered.map((row) => (
          <div
            key={row.entry.universityId}
            className="rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleHighPriority(row.entry.universityId)}
                    className="p-0.5 hover:scale-110 transition"
                    title={row.isHighPriority ? 'Remove from High Priority' : 'Mark as High Priority'}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        row.isHighPriority
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-[var(--world-text-soft)]'
                      }`}
                    />
                  </button>
                  <h3 className="text-sm font-semibold world-text">{row.name}</h3>
                  {row.isSavedInExplorer && (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[var(--world-surface-soft)] border border-[var(--world-border)] world-text-muted">
                      Saved in Explorer
                    </span>
                  )}
                </div>
                <div className="text-[11px] world-text-muted">
                  {row.city}, {row.country} · Verified: {row.entry.verificationDate}
                  {row.acceptanceRateNote ? ` · Published Selectivity: ${row.acceptanceRateNote}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-semibold text-[var(--accent-primary)]">{row.relevanceLabel}</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted font-mono">
                  <ShieldCheck className="w-3 h-3 text-[var(--accent-sage)]" />
                  Prep: {row.avgRelevantMastery}%
                </span>
              </div>
            </div>

            {/* Matrix row */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
              {[
                { label: 'TMUA', status: row.entry.exams.tmua },
                { label: 'Oxford MAT', status: row.entry.exams.mat },
                { label: 'Japan EJU', status: row.entry.exams.eju },
                { label: 'China CSCA', status: row.entry.exams.csca },
                { label: 'SAT / ACT', status: row.entry.exams.satAct },
              ].map((col) => (
                <div
                  key={col.label}
                  className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2 space-y-1"
                >
                  <div className="text-[10px] uppercase tracking-wider world-text-muted font-semibold">
                    {col.label}
                  </div>
                  <StatusBadge status={col.status} />
                </div>
              ))}
            </div>

            <div className="text-xs world-text-muted space-y-1 leading-relaxed">
              <p>
                <strong className="world-text">Official policy:</strong> {row.entry.requirementNotes}
              </p>
              <p>
                <strong className="world-text">Eligibility vs. Readiness vs. Competitiveness:</strong>{' '}
                {row.entry.eligibilityVsCompetitiveness}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--world-border)]">
              <div className="flex flex-wrap gap-2">
                {row.entry.relevantAcademies.map((exId) => (
                  <button
                    key={exId}
                    type="button"
                    onClick={() => onJumpToAcademy(exId)}
                    className="world-btn-primary px-3 py-1 rounded-lg text-[11px] font-medium inline-flex items-center gap-1"
                  >
                    Open {exId.toUpperCase()} Academy <ArrowRight className="w-3 h-3" />
                  </button>
                ))}
              </div>
              {row.entry.officialUrl && (
                <a
                  href={row.entry.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                >
                  Official Admissions Source <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
