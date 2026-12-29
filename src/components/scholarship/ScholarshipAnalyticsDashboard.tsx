import React, { useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileWarning,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import {
  MissingDocumentTally,
  ScholarshipAnalyticsSummary,
} from '../../engine/scholarshipAnalyticsEngine';
import { ScholarshipEligibilityState } from '../../engine/evidenceEngine';
import { ScholarshipFundingTier } from '../../data/scholarshipCatalog';

interface ScholarshipAnalyticsDashboardProps {
  analytics: ScholarshipAnalyticsSummary;
  onNavigateCalendar: () => void;
  onNavigateProfile: () => void;
  onNavigateMissingAction: (item: MissingDocumentTally) => void;
  onFilterByEligibility: (state: ScholarshipEligibilityState) => void;
  onFilterByFundingTier: (tier: ScholarshipFundingTier) => void;
}

const ELIGIBILITY_BAR_COLORS: Record<ScholarshipEligibilityState, string> = {
  eligible: 'bg-[#4E7A61]',
  potentially_eligible: 'bg-[#46779B]',
  unverified: 'bg-[#B07E35]',
  missing_information: 'bg-[#8B7D6B]',
  ineligible: 'bg-[#B04B3A]',
};

const TIER_BAR_COLORS: Record<ScholarshipFundingTier, string> = {
  'Fully Funded': 'bg-[#4E7A61]',
  'Partially Funded': 'bg-[#B07E35]',
  'Tuition-Only': 'bg-[#46779B]',
  Stipend: 'bg-[#7A579F]',
  'Other Support': 'bg-[#8B7D6B]',
};

export function ScholarshipAnalyticsDashboard({
  analytics,
  onNavigateCalendar,
  onNavigateProfile,
  onNavigateMissingAction,
  onFilterByEligibility,
  onFilterByFundingTier,
}: ScholarshipAnalyticsDashboardProps) {
  const [eligibilityScope, setEligibilityScope] = useState<'catalog' | 'saved'>(
    analytics.opportunitiesSavedCount > 0 ? 'saved' : 'catalog'
  );

  const activeEligRows =
    eligibilityScope === 'saved' && analytics.opportunitiesSavedCount > 0
      ? analytics.eligibilityDistributionSaved
      : analytics.eligibilityDistributionCatalog;

  const activeEligTotal = Math.max(
    1,
    activeEligRows.reduce((sum, r) => sum + r.count, 0)
  );

  const pipelineTotal = Math.max(
    1,
    analytics.applicationPipeline.reduce((sum, s) => sum + s.count, 0)
  );

  return (
    <div className="space-y-6">
      {/* Grounding transparency notice */}
      <div className="world-inset p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="world-text-muted leading-relaxed">
          <strong className="world-text">Evidence-Based Scholarship Analytics:</strong> Every figure below is calculated directly from your saved Opportunity Radar records, scholarship research notes, Activity Calendar milestones, and Academic Profile — zero assumed applications.
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNavigateProfile}
            className="world-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
          >
            Update Profile Evidence
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onNavigateCalendar}
            className="world-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
          >
            Open Calendar
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Top 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="world-panel p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs world-text-soft">
            <span>Opportunities Researched</span>
            <Globe className="w-4 h-4 text-[var(--accent-sky)]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums world-text">
            {analytics.opportunitiesResearchedCount}
          </div>
          <div className="text-[11px] world-text-muted">
            {analytics.scholarshipJournalNotesCount} research note(s) · {analytics.catalogTotalCount} verified in directory
          </div>
        </div>

        <div className="world-panel p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs world-text-soft">
            <span>Opportunities Saved</span>
            <Bookmark className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums world-text">
            {analytics.opportunitiesSavedCount}
          </div>
          <div className="text-[11px] world-text-muted">
            Tracked on your personal Opportunity Radar
          </div>
        </div>

        <div className="world-panel p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs world-text-soft">
            <span>Deadlines Approaching</span>
            <Clock className="w-4 h-4 text-[#B07E35]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums world-text">
            {analytics.approachingDeadlines.length}
          </div>
          <div className="text-[11px] world-text-muted">
            {analytics.calendarMilestonesCount} deadline milestone(s) scheduled
          </div>
        </div>

        <div className="world-panel p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs world-text-soft">
            <span>Applications Submitted</span>
            <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums world-text">
            {analytics.applicationPipeline
              .filter((p) => p.status === 'submitted' || p.status === 'outcome_recorded')
              .reduce((sum, p) => sum + p.count, 0)}
          </div>
          <div className="text-[11px] world-text-muted">
            {analytics.applicationPipeline.find((p) => p.status === 'in_progress')?.count ?? 0} currently in progress
          </div>
        </div>
      </div>

      {/* Row 2: 5-State Eligibility Evidence Breakdown + Funding Tier & Country Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 world-panel p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-lg font-semibold world-text flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--accent-sage)]" />
                Eligibility Evidence Breakdown
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Click any state to filter the scholarship directory. Unverified credentials are kept separate from verified eligibility.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setEligibilityScope('catalog')}
                className={`px-2.5 py-1 rounded-lg border whitespace-nowrap cursor-pointer ${
                  eligibilityScope === 'catalog'
                    ? 'world-btn-primary'
                    : 'world-btn-secondary'
                }`}
              >
                All Catalog ({analytics.catalogTotalCount})
              </button>
              <button
                type="button"
                onClick={() => setEligibilityScope('saved')}
                disabled={analytics.opportunitiesSavedCount === 0}
                className={`px-2.5 py-1 rounded-lg border whitespace-nowrap cursor-pointer ${
                  eligibilityScope === 'saved' && analytics.opportunitiesSavedCount > 0
                    ? 'world-btn-primary'
                    : 'world-btn-secondary disabled:opacity-50'
                }`}
              >
                Saved Only ({analytics.opportunitiesSavedCount})
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {activeEligRows.map((row) => {
              const pct = Math.round((row.count / activeEligTotal) * 100);
              return (
                <button
                  key={row.state}
                  type="button"
                  onClick={() => onFilterByEligibility(row.state)}
                  className="w-full text-left group space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium world-text group-hover:text-[var(--accent-sky)] transition-colors">
                      {row.label}
                    </span>
                    <span className="font-mono tabular-nums world-text-muted">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[var(--world-surface-inset)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${ELIGIBILITY_BAR_COLORS[row.state]}`}
                      style={{ width: `${row.count > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 world-panel p-6 space-y-4">
          <div>
            <h3 className="font-serif-display text-lg font-semibold world-text">
              Published Funding Coverage Tiers
            </h3>
            <p className="text-xs world-text-muted mt-0.5">
              Actual published coverage across the directory — partial and tuition-only awards are never auto-labeled Fully Funded.
            </p>
          </div>

          <div className="space-y-3">
            {analytics.fundingTierDistributionCatalog.map((row) => {
              const pct = Math.round(
                (row.count / Math.max(1, analytics.catalogTotalCount)) * 100
              );
              return (
                <button
                  key={row.tier}
                  type="button"
                  onClick={() => onFilterByFundingTier(row.tier)}
                  className="w-full text-left group space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium world-text group-hover:text-[var(--accent-sky)] transition-colors">
                      {row.tier}
                    </span>
                    <span className="font-mono tabular-nums world-text-muted">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--world-surface-inset)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${TIER_BAR_COLORS[row.tier]}`}
                      style={{ width: `${row.count > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Saved vs Directory by Region */}
          <div className="pt-3 border-t border-[var(--world-border)] space-y-2">
            <div className="text-xs font-semibold world-text">Saved Coverage by Region</div>
            <div className="grid grid-cols-5 gap-2 text-center">
              {analytics.savedByCountry.map((c) => (
                <div key={c.country} className="world-inset p-2 space-y-0.5">
                  <div className="text-[11px] font-medium world-text truncate">{c.label}</div>
                  <div className="text-sm font-bold font-mono tabular-nums world-text">
                    {c.savedCount}
                  </div>
                  <div className="text-[10px] font-mono tabular-nums world-text-soft">
                    of {c.catalogCount}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: Missing Documents Summary + Approaching Deadlines + Application Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 world-panel p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-lg font-semibold world-text flex items-center gap-2">
                <FileWarning className="w-4 h-4 text-[#B07E35]" />
                Missing Documents &amp; Evidence
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                {analytics.missingDocumentsScope === 'saved'
                  ? 'Most frequent missing items across your saved catalog scholarships.'
                  : 'Most frequent missing items across the full directory (save scholarships to narrow this list).'}
              </p>
            </div>
          </div>

          {analytics.missingDocumentsSummary.length === 0 ? (
            <div className="world-inset p-4 text-xs world-text-muted">
              No missing document gaps detected for the evaluated scholarships.
            </div>
          ) : (
            <div className="space-y-2.5">
              {analytics.missingDocumentsSummary.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="world-inset p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-medium world-text">{item.label}</div>
                    <div className="text-[11px] font-mono tabular-nums world-text-soft">
                      Affects {item.affectedCount} scholarship{item.affectedCount === 1 ? '' : 's'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateMissingAction(item)}
                    className="world-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {item.actionLabel}
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 world-panel p-6 space-y-4">
          <div>
            <h3 className="font-serif-display text-lg font-semibold world-text flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--accent-sky)]" />
              Approaching Deadlines &amp; Application Progress
            </h3>
            <p className="text-xs world-text-muted mt-0.5">
              Tracked deadlines within the next 180 days plus live application progress from your Opportunity Radar.
            </p>
          </div>

          {/* Application Progress Pipeline */}
          <div className="space-y-2">
            <div className="text-xs font-semibold world-text">
              Application Progress Pipeline ({analytics.opportunitiesSavedCount} Tracked)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {analytics.applicationPipeline.map((stage) => {
                const pct =
                  analytics.opportunitiesSavedCount > 0
                    ? Math.round((stage.count / pipelineTotal) * 100)
                    : 0;
                return (
                  <div key={stage.status} className="world-inset p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="world-text-muted">{stage.label}</span>
                      <span className="font-mono tabular-nums font-semibold world-text">
                        {stage.count}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--world-surface)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-sky)]"
                        style={{ width: `${stage.count > 0 ? Math.max(8, pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Approaching Deadlines List */}
          <div className="pt-2 border-t border-[var(--world-border)] space-y-2">
            <div className="text-xs font-semibold world-text">
              Upcoming Deadlines ({analytics.approachingDeadlines.length})
            </div>
            {analytics.approachingDeadlines.length === 0 ? (
              <div className="world-inset p-4 text-xs world-text-muted space-y-2">
                <p>
                  No upcoming scholarship deadlines recorded yet. Click{' '}
                  <strong className="world-text">Add Deadline</strong> on any scholarship card or save a scholarship with a target date to track deadlines here and on your Calendar.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {analytics.approachingDeadlines.slice(0, 8).map((dl) => (
                  <div
                    key={dl.id}
                    className="world-inset p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="font-medium world-text truncate">{dl.title}</div>
                      <div className="text-[11px] world-text-muted truncate">
                        {dl.provider}
                        {dl.country ? ` · ${dl.country}` : ''} · {dl.dateDisplay}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono tabular-nums font-semibold text-[11px] ${
                          dl.daysUntil !== null && dl.daysUntil <= 30
                            ? 'text-[#8F3526] dark:text-[#F39C8E]'
                            : 'world-text-muted'
                        }`}
                      >
                        {dl.daysUntil === null
                          ? 'Verify date'
                          : dl.daysUntil < 0
                          ? `${Math.abs(dl.daysUntil)}d past`
                          : dl.daysUntil === 0
                          ? 'Due today'
                          : `${dl.daysUntil}d left`}
                      </span>
                      {dl.officialUrl && (
                        <a
                          href={dl.officialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--accent-sky)] hover:underline"
                          aria-label={`Official website for ${dl.title}`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
