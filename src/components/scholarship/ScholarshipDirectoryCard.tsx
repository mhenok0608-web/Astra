import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  getScholarshipStructuredMeta,
  ResearchedScholarship,
  SCHOLARSHIP_WARNING_LABELS,
  ScholarshipFundingTier,
} from '../../data/scholarshipCatalog';
import {
  ScholarshipEligibilityEvaluation,
  ScholarshipEligibilityState,
  ScholarshipRequirementGap,
} from '../../engine/evidenceEngine';

interface ScholarshipDirectoryCardProps {
  scholarship: ResearchedScholarship;
  evaluation: ScholarshipEligibilityEvaluation;
  isSaved: boolean;
  isCalendarScheduled: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSaveToRadar: () => void;
  onAddDeadlineToCalendar: () => void;
  onSaveJournalNote: () => void;
  onOpenUniversityProfile: (universityId: string) => void;
  onOpenUniversityReadiness: (universityId: string) => void;
  onOpenRequirementGap: (gap: ScholarshipRequirementGap) => void;
  onAskAstra: () => void;
}

const FUNDING_TIER_STYLES: Record<
  ScholarshipFundingTier,
  { text: string; bg: string; border: string }
> = {
  'Fully Funded': {
    text: 'text-[#2D5E45] dark:text-[#86E0B1]',
    bg: 'bg-[#4E7A61]/12',
    border: 'border-[#4E7A61]/30',
  },
  'Partially Funded': {
    text: 'text-[#7A511A] dark:text-[#F0CA82]',
    bg: 'bg-[#B07E35]/12',
    border: 'border-[#B07E35]/30',
  },
  'Tuition-Only': {
    text: 'text-[#2B587A] dark:text-[#96CEFA]',
    bg: 'bg-[#46779B]/12',
    border: 'border-[#46779B]/30',
  },
  Stipend: {
    text: 'text-[#6A4A8A] dark:text-[#D1B4F4]',
    bg: 'bg-[#7A579F]/12',
    border: 'border-[#7A579F]/30',
  },
  'Other Support': {
    text: 'world-text-muted',
    bg: 'bg-[var(--world-surface-inset)]',
    border: 'border-[var(--world-border)]',
  },
};

const ELIGIBILITY_STATE_STYLES: Record<
  ScholarshipEligibilityState,
  { dot: string; text: string; bg: string; border: string }
> = {
  eligible: {
    dot: 'bg-[#4E7A61]',
    text: 'text-[#2D5E45] dark:text-[#86E0B1]',
    bg: 'bg-[#4E7A61]/10',
    border: 'border-[#4E7A61]/30',
  },
  potentially_eligible: {
    dot: 'bg-[#46779B]',
    text: 'text-[#2B587A] dark:text-[#96CEFA]',
    bg: 'bg-[#46779B]/10',
    border: 'border-[#46779B]/30',
  },
  unverified: {
    dot: 'bg-[#B07E35]',
    text: 'text-[#7A511A] dark:text-[#F0CA82]',
    bg: 'bg-[#B07E35]/10',
    border: 'border-[#B07E35]/30',
  },
  missing_information: {
    dot: 'bg-[#8B7D6B]',
    text: 'world-text-muted',
    bg: 'bg-[var(--world-surface-inset)]',
    border: 'border-[var(--world-border)]',
  },
  ineligible: {
    dot: 'bg-[#B04B3A]',
    text: 'text-[#8F3526] dark:text-[#F39C8E]',
    bg: 'bg-[#B04B3A]/10',
    border: 'border-[#B04B3A]/30',
  },
};

export function ScholarshipDirectoryCard({
  scholarship,
  evaluation,
  isSaved,
  isCalendarScheduled,
  isExpanded,
  onToggleExpand,
  onSaveToRadar,
  onAddDeadlineToCalendar,
  onSaveJournalNote,
  onOpenUniversityProfile,
  onOpenUniversityReadiness,
  onOpenRequirementGap,
  onAskAstra,
}: ScholarshipDirectoryCardProps) {
  const meta = getScholarshipStructuredMeta(scholarship);
  const tierStyle = FUNDING_TIER_STYLES[meta.fundingTier];
  const eligStyle = ELIGIBILITY_STATE_STYLES[evaluation.eligibilityState];

  return (
    <article className="world-inset p-5 md:p-6 space-y-4 transition-colors duration-200 hover:border-[var(--world-border-strong)]">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap ${tierStyle.bg} ${tierStyle.border} ${tierStyle.text}`}
            >
              {meta.fundingTier}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border font-medium whitespace-nowrap ${eligStyle.bg} ${eligStyle.border} ${eligStyle.text}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${eligStyle.dot}`} />
              {evaluation.eligibilityStateLabel}
            </span>
            <span className="world-text-soft">
              {scholarship.country} · {scholarship.specificRegion}
            </span>
          </div>

          <h3 className="font-serif-display text-lg font-semibold world-text leading-snug">
            {scholarship.name}
          </h3>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs world-text-muted">
            <span className="font-medium world-text">{scholarship.universityOrProvider}</span>
            <span aria-hidden="true">·</span>
            <a
              href={scholarship.officialSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[var(--accent-sky)] hover:underline font-medium"
            >
              Official Source <ExternalLink className="w-3 h-3" />
            </a>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums world-text-soft">
              Cycle {scholarship.applicationCycle} · Verified {scholarship.verificationDate}
            </span>
          </div>
        </div>

        {/* Primary Action Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSaveToRadar}
            disabled={isSaved}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isSaved
                ? 'world-btn-secondary opacity-75 cursor-default'
                : 'world-btn-primary'
            }`}
          >
            {isSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            {isSaved ? 'Saved on Radar' : 'Save Scholarship'}
          </button>

          <button
            type="button"
            onClick={onAddDeadlineToCalendar}
            className="world-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            {isCalendarScheduled ? 'On Calendar' : 'Add Deadline'}
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            className="world-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExpanded ? 'Less' : 'Full Details'}
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Published Coverage Breakdown (Tuition / Living / Travel & Other) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide world-text-soft">
            Tuition Coverage
          </div>
          <p className="text-xs world-text leading-relaxed">{meta.tuitionCoverageDetail}</p>
        </div>
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide world-text-soft">
            Living Allowance
          </div>
          <p className="text-xs world-text leading-relaxed">{meta.livingAllowanceDetail}</p>
        </div>
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide world-text-soft">
            Travel &amp; Other Support
          </div>
          <p className="text-xs world-text leading-relaxed">{meta.travelAndOtherSupport}</p>
        </div>
      </div>

      {/* Core Eligibility & Deadlines Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="space-y-1">
          <div className="font-semibold world-text flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 world-text-soft" />
            Eligible Countries &amp; Applicants
          </div>
          <p className="world-text-muted leading-relaxed">{meta.eligibleCountries}</p>
          <p className="text-[11px] world-text-soft">
            Route:{' '}
            {scholarship.firstYearEligible && scholarship.transferEligible
              ? 'First-Year & Transfer'
              : scholarship.firstYearEligible
              ? 'First-Year Only'
              : 'Check Official Route'}
            {scholarship.nominationRequired ? ' · Nomination Required' : ' · Direct Application'}
            {scholarship.postEnrollmentOnly ? ' · Post-Enrollment Only' : ''}
          </p>
        </div>

        <div className="space-y-1">
          <div className="font-semibold world-text flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 world-text-soft" />
            Degree Level &amp; Subjects
          </div>
          <p className="world-text-muted leading-relaxed">
            <span className="world-text font-medium">{meta.degreeLevel}</span> — {meta.eligibleSubjects}
          </p>
          <p className="text-[11px] world-text-soft">
            Language: {scholarship.languageRequirements}
          </p>
        </div>

        <div className="space-y-1">
          <div className="font-semibold world-text flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 world-text-soft" />
            Deadlines &amp; Process
          </div>
          <p className="world-text-muted leading-relaxed">
            <span className="world-text font-medium">Scholarship:</span> {scholarship.scholarshipDeadline}
          </p>
          <p className="text-[11px] world-text-soft">
            Admission: {scholarship.applicationDeadline}
          </p>
        </div>
      </div>

      {/* Personal Eligibility Comparison Strip */}
      <div className={`rounded-xl border p-3.5 space-y-2 text-xs ${eligStyle.bg} ${eligStyle.border}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className={`font-semibold flex items-center gap-1.5 ${eligStyle.text}`}>
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            Personal Eligibility Check: {evaluation.eligibilityStateLabel}
          </div>
          <div className="text-[11px] font-mono tabular-nums world-text-muted">
            {evaluation.satisfiedItems.length} met · {evaluation.unverifiedItems.length} unverified ·{' '}
            {evaluation.missingRequirements.length} gap(s)
            {evaluation.disqualifiers.length > 0
              ? ` · ${evaluation.disqualifiers.length} restriction(s)`
              : ''}
          </div>
        </div>
        <p className="world-text-muted leading-relaxed">{evaluation.eligibilityReason}</p>
        {!isExpanded && evaluation.missingRequirements.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
            {evaluation.missingRequirements.slice(0, 3).map((gap) => (
              <button
                key={gap.id}
                type="button"
                onClick={() => onOpenRequirementGap(gap)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-sky)] hover:underline cursor-pointer"
              >
                {gap.label} → {gap.actionLabel}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Explicit Exclusions / Caution Note */}
      <div className="rounded-xl border border-[#B07E35]/30 bg-[#B07E35]/8 px-3.5 py-2.5 text-xs text-[#7A511A] dark:text-[#F0CA82] flex items-start gap-2">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-semibold">Coverage &amp; Verification Caution:</span>{' '}
          {scholarship.honestCautionNote}
        </div>
      </div>

      {/* Expanded Deep-Dive Section */}
      {isExpanded && (
        <div className="pt-3 border-t border-[var(--world-border)] space-y-4 text-xs">
          {/* Detailed Eligibility, Process, Documents, Obligations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2.5">
              <div className="font-semibold world-text">Published Eligibility Requirements</div>
              <p className="world-text-muted leading-relaxed">
                <strong className="world-text">Academic:</strong> {scholarship.academicRequirements}
              </p>
              <p className="world-text-muted leading-relaxed">
                <strong className="world-text">Language:</strong> {scholarship.languageRequirements}
              </p>
              <p className="world-text-muted leading-relaxed">
                <strong className="world-text">Entry Route:</strong> {scholarship.entryRouteSummary}
              </p>
              <p className="world-text-muted leading-relaxed">
                <strong className="world-text">Exclusions:</strong> {scholarship.fundingCoverage.explicitExclusions}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2.5">
              <div className="font-semibold world-text">
                Application Process, Documents &amp; Obligations
              </div>
              <p className="world-text-muted leading-relaxed">
                <strong className="world-text">Process:</strong> {meta.applicationProcessSummary}
              </p>
              <p className="world-text-muted leading-relaxed">
                <strong className="world-text">Separate Deadlines:</strong> {scholarship.separateDeadlineNote}
              </p>
              <div>
                <strong className="world-text">Required Documents:</strong>
                <ul className="mt-1 space-y-1 list-disc list-inside world-text-muted">
                  {scholarship.requiredDocuments.map((doc, idx) => (
                    <li key={idx}>{doc}</li>
                  ))}
                </ul>
              </div>
              <p className="world-text-muted leading-relaxed">
                <strong className="world-text">Renewal &amp; Obligations:</strong> {meta.obligationsSummary}
              </p>
            </div>
          </div>

          {/* Warning Flags */}
          {scholarship.warningCodes.length > 0 && (
            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
              <div className="font-semibold world-text">Key Risk &amp; Policy Notices</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {scholarship.warningCodes.map((code) => {
                  const info = SCHOLARSHIP_WARNING_LABELS[code];
                  return (
                    <div key={code} className="space-y-0.5">
                      <div className="font-medium text-[#7A511A] dark:text-[#F0CA82]">
                        {info.title}
                      </div>
                      <p className="text-[11px] world-text-muted">{info.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full Personal Profile Comparison Breakdown */}
          <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3">
            <div className="font-semibold world-text">
              Detailed Profile Evidence Comparison ({evaluation.eligibilityStateLabel})
            </div>

            {evaluation.disqualifiers.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8F3526] dark:text-[#F39C8E]">
                  Published Restrictions / Disqualifiers
                </div>
                {evaluation.disqualifiers.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-1.5 text-[#8F3526] dark:text-[#F39C8E]"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}

            {evaluation.satisfiedItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#2D5E45] dark:text-[#86E0B1]">
                  Recorded Evidence Matching Criteria
                </div>
                {evaluation.satisfiedItems.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 world-text-muted">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}

            {evaluation.unverifiedItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7A511A] dark:text-[#F0CA82]">
                  Unverified Credentials (Need Official Transcript / Score Confirmation)
                </div>
                {evaluation.unverifiedItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-1.5 text-[#7A511A] dark:text-[#F0CA82]"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}

            {evaluation.missingRequirements.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide world-text-soft">
                  Missing Information &amp; Actionable Next Steps
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {evaluation.missingRequirements.map((gap) => (
                    <div
                      key={gap.id}
                      className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-inset)] p-2.5 space-y-1.5"
                    >
                      <div className="font-medium world-text">{gap.label}</div>
                      <p className="text-[11px] world-text-muted">{gap.detail}</p>
                      <button
                        type="button"
                        onClick={() => onOpenRequirementGap(gap)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-sky)] hover:underline cursor-pointer"
                      >
                        {gap.actionLabel}
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cross-Module Connected Actions Footer */}
      <div className="pt-2.5 border-t border-[var(--world-border)] flex flex-wrap items-center gap-2 text-xs">
        {scholarship.relatedUniversityId && (
          <>
            <button
              type="button"
              onClick={() => onOpenUniversityProfile(scholarship.relatedUniversityId!)}
              className="world-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              University Profile
            </button>
            <button
              type="button"
              onClick={() => onOpenUniversityReadiness(scholarship.relatedUniversityId!)}
              className="world-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Chance Me Readiness
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onSaveJournalNote}
          className="world-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Save Research Note
        </button>

        <button
          type="button"
          onClick={onAskAstra}
          className="world-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          Ask Astra
        </button>
      </div>
    </article>
  );
}
