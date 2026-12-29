import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  CircleDashed,
  Clock,
  Compass,
  FileCheck2,
  FolderOpen,
  Search,
  Target,
  Timer,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  AnalyticsTimeframe,
  computeMatrixBreakdown,
  computeMatrixCardsMetadata,
  MatrixCategoryCardMeta,
} from '../engine/evidenceEngine';
import { getMatrixCategoryRoute } from '../data/matrixRoutes';
import { ActivityTileDetailDrawer } from './ActivityTile';
import { SubjectDoodleIcon } from './DesignSystem';

const TIMEFRAMES: { key: AnalyticsTimeframe; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'all', label: 'All Time' },
];

function formatMins(minutes: number): string {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function statusToneColor(tone: MatrixCategoryCardMeta['statusTone']): string {
  switch (tone) {
    case 'primary':
      return 'var(--accent-primary)';
    case 'sage':
      return 'var(--accent-sage)';
    case 'earth':
      return 'var(--accent-earth)';
    case 'secondary':
      return 'var(--accent-secondary)';
    default:
      return 'var(--world-text-soft)';
  }
}

/**
 * PART 3, STAGE 5.4 & STAGE 5.4.1 — CLICKABLE 19-ITEM CORE ACTIVITY MATRIX
 * Preserves all 19 core items (m01..m19) in their established order (plus custom categories).
 * Clicking any card opens its actual corresponding workspace/page directly.
 * Each card transparently displays:
 *  1. Current activity status
 *  2. Actual progress
 *  3. Last activity date
 *  4. Recorded evidence
 *  5. Outstanding work
 *  6. Relevant deadlines (real records only, never invented)
 *  7. Direct actions to continue, launch Focus World timer, inspect records, or customize subject color.
 */
export function ActivityMatrixDashboard({
  onSelectForFocus,
}: {
  onSelectForFocus?: (categoryId: string) => void;
}) {
  const {
    data,
    navigateTo,
    updateActivityStatus,
    updateMatrixCategory,
    setThemeModalOpen,
  } = useFoundation();
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('weekly');
  const [domainFilter, setDomainFilter] = useState<
    'all' | 'Global Scholar' | 'Cosmos Legacy' | 'Cross-Domain'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedCategoryId, setInspectedCategoryId] = useState<string | null>(null);

  const summary = useMemo(
    () => computeMatrixBreakdown(data.activities, data.settings.matrixCategories, timeframe),
    [data.activities, data.settings.matrixCategories, timeframe]
  );

  const cardsMeta = useMemo(
    () =>
      computeMatrixCardsMetadata({
        activities: data.activities,
        categories: data.settings.matrixCategories,
        essays: data.essays,
        journals: data.journals,
        universityNotes: data.universityNotes,
        extracurriculars: data.extracurriculars,
        opportunities: data.opportunities,
        timeframe,
      }),
    [
      data.activities,
      data.settings.matrixCategories,
      data.essays,
      data.journals,
      data.universityNotes,
      data.extracurriculars,
      data.opportunities,
      timeframe,
    ]
  );

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return summary.items.filter((i) => {
      if (domainFilter !== 'all' && i.category.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        i.category.label.toLowerCase().includes(q) ||
        i.category.shortLabel.toLowerCase().includes(q) ||
        i.category.description.toLowerCase().includes(q) ||
        i.category.domain.toLowerCase().includes(q)
      );
    });
  }, [summary.items, domainFilter, searchQuery]);

  const inspectedItem = inspectedCategoryId
    ? summary.items.find((i) => i.category.id === inspectedCategoryId) ?? null
    : null;

  const inspectedRoute = inspectedItem ? getMatrixCategoryRoute(inspectedItem.category) : null;
  const inspectedMeta = inspectedItem ? cardsMeta[inspectedItem.category.id] : null;

  return (
    <section className="world-panel p-6 space-y-5" id="core-activity-matrix">
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium world-text-soft">
            <span>Core Activity Command</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{summary.items.length} Connected Workspaces</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{summary.dateRangeLabel}</span>
          </div>
          <h2 className="font-serif-display text-xl font-semibold world-text mt-0.5">
            19-Item Core Activity Matrix
          </h2>
          <p className="text-xs world-text-muted mt-0.5">
            Click any card to open its connected workspace directly. Progress, evidence, outstanding items, and deadlines update live from your saved vault.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-0.5 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]"
            role="group"
            aria-label="Matrix timeframe filter"
          >
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.key}
                type="button"
                onClick={() => setTimeframe(tf.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  timeframe === tf.key
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-xs'
                    : 'world-text-muted hover:text-[var(--world-text)]'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 world-text-soft absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter 19 items..."
              aria-label="Filter core activity matrix items"
              className="world-input pl-8 pr-3 py-1.5 text-xs w-40 sm:w-44"
            />
          </div>

          <select
            aria-label="Filter matrix by domain"
            value={domainFilter}
            onChange={(e) =>
              setDomainFilter(
                e.target.value as 'all' | 'Global Scholar' | 'Cosmos Legacy' | 'Cross-Domain'
              )
            }
            className="world-input px-3 py-1.5 text-xs"
          >
            <option value="all">All Realms ({summary.items.length})</option>
            <option value="Global Scholar">Global Scholar</option>
            <option value="Cosmos Legacy">Cosmos Legacy</option>
            <option value="Cross-Domain">Cross-Domain</option>
          </select>

          <button
            type="button"
            onClick={() => setThemeModalOpen(true)}
            className="world-btn-soft px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
          >
            Customize Colors
          </button>
        </div>
      </div>

      {/* Honest Matrix Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="world-inset p-3.5">
          <div className="text-[11px] world-text-muted flex items-center gap-1.5">
            <CircleDashed className="w-3.5 h-3.5 text-[var(--accent-secondary)]" /> Planned (0% counted)
          </div>
          <div className="mt-1.5 text-xl font-mono font-semibold tabular-nums world-text">
            {summary.totals.planned}
          </div>
        </div>
        <div className="world-inset p-3.5">
          <div className="text-[11px] world-text-muted flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-earth)]" /> Started / Attempted
          </div>
          <div className="mt-1.5 text-xl font-mono font-semibold tabular-nums world-text">
            {summary.totals.startedOrAttempted}
          </div>
        </div>
        <div className="world-inset p-3.5">
          <div className="text-[11px] world-text-muted flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[var(--accent-sage)]" /> Completed &amp; Verified
          </div>
          <div className="mt-1.5 text-xl font-mono font-semibold tabular-nums world-text">
            {summary.totals.completed}
          </div>
        </div>
        <div className="world-inset p-3.5">
          <div className="text-[11px] world-text-muted flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Genuine Time Spent
          </div>
          <div className="mt-1.5 text-xl font-mono font-semibold tabular-nums world-text">
            {summary.totals.verifiedMinutes > 0
              ? formatMins(summary.totals.verifiedMinutes)
              : 'No data yet'}
          </div>
        </div>
        <div className="world-inset p-3.5 col-span-2 sm:col-span-1">
          <div className="text-[11px] world-text-muted flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[var(--accent-sky)]" /> Remaining Unfinished
          </div>
          <div className="mt-1.5 text-xl font-mono font-semibold tabular-nums world-text">
            {summary.totals.unfinished}
          </div>
        </div>
      </div>

      {/* Deterministic Next-Focus Recommendation Strip */}
      <div className="world-inset px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-xs">
        <div className="font-medium world-text shrink-0">Recommended next actions:</div>
        {summary.recommendedNextFocus.length === 0 ? (
          <div className="world-text-muted flex-1">
            No unfinished planned or started records in this timeframe. Click any activity card below to open its workspace, start a Focus World timer, or inspect saved records.
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 flex-1">
            {summary.recommendedNextFocus.map((rec) => {
              const catObj = data.settings.matrixCategories.find((c) => c.id === rec.categoryId);
              const recRoute = catObj ? getMatrixCategoryRoute(catObj) : null;
              return (
                <button
                  key={rec.categoryId}
                  type="button"
                  onClick={() =>
                    recRoute
                      ? navigateTo(recRoute.targetSection, recRoute.intent)
                      : setInspectedCategoryId(rec.categoryId)
                  }
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] hover:border-[var(--accent-primary)] transition-colors text-left cursor-pointer"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: rec.color }}
                  />
                  <span className="font-medium world-text">{rec.label}</span>
                  <span className="world-text-muted">· {rec.reason}</span>
                  <ArrowRight className="w-3 h-3 world-text-soft shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 19-Item Interactive Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {visibleItems.map((item) => {
          const { category } = item;
          const route = getMatrixCategoryRoute(category);
          const meta: MatrixCategoryCardMeta = cardsMeta[category.id] ?? {
            categoryId: category.id,
            currentStatusLabel: 'No activity yet',
            statusTone: 'neutral',
            lastActivityDate: null,
            evidenceCount: 0,
            evidenceSummary: 'No evidence yet',
            outstandingCount: 0,
            outstandingSummary: 'None',
            nextDeadline: null,
            progressPct: 0,
            actualProgressLabel: 'No data yet',
          };
          const isInspected = inspectedCategoryId === category.id;
          const statusColor = statusToneColor(meta.statusTone);

          return (
            <article
              key={category.id}
              className={`rounded-2xl border transition-all duration-150 flex flex-col justify-between gap-3 p-4 hover:-translate-y-0.5 ${
                isInspected
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] shadow-sm'
                  : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
              }`}
            >
              {/* Top Row: Inline Subject Color Picker + Order + Domain + Current Status */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <label
                    className="relative inline-flex items-center justify-center shrink-0 cursor-pointer"
                    title={`Customize color for ${category.label}`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-[5px] block border border-black/10 activity-tile-cube"
                      style={{ backgroundColor: category.color }}
                    />
                    <input
                      type="color"
                      aria-label={`Change color for ${category.label}`}
                      value={category.color}
                      onChange={(e) =>
                        updateMatrixCategory({ ...category, color: e.target.value })
                      }
                      className="sr-only"
                    />
                  </label>
                  <span className="text-[11px] font-mono tabular-nums world-text-soft">
                    {String(category.order).padStart(2, '0')}
                  </span>
                  <span className="text-[11px] world-text-soft truncate">{category.domain}</span>
                </div>

                {/* Current Activity Status */}
                <span
                  className="text-[11px] font-medium shrink-0"
                  style={{ color: statusColor }}
                >
                  {meta.currentStatusLabel}
                </span>
              </div>

              {/* Primary Clickable Card Body — Navigates Directly to the Corresponding Workspace */}
              <button
                type="button"
                onClick={() => navigateTo(route.targetSection, route.intent)}
                title={`Open ${route.workspaceLabel}: ${route.workspaceSummary}`}
                className="text-left space-y-3 w-full group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-lg"
              >
                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className="w-8 h-8 rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105"
                        style={{ color: category.color }}
                      >
                        <SubjectDoodleIcon subjectId={category.id} className="w-4 h-4" />
                      </span>
                      <h3 className="text-sm font-semibold world-text group-hover:text-[var(--accent-primary)] transition-colors leading-snug pt-0.5">
                        {category.label}
                      </h3>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 world-text-soft group-hover:text-[var(--accent-primary)] shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>

                  {/* Actual Progress Line + Track */}
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                    <span className="world-text font-medium">{meta.actualProgressLabel}</span>
                    <span className="world-text-soft">{meta.progressPct}%</span>
                  </div>
                  <div className="mt-1 w-full h-1.5 rounded-full bg-[var(--world-surface)] overflow-hidden border border-[var(--world-border)]">
                    <div
                      className="h-full rounded-full transition-[width] duration-500 ease-out"
                      style={{
                        width: `${meta.progressPct}%`,
                        backgroundColor: category.color,
                      }}
                    />
                  </div>
                </div>

                {/* Structured 2x2 Truthful Metadata Grid: Last Activity, Evidence, Outstanding, Deadlines */}
                <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-[var(--world-border)] text-[11px]">
                  <div className="min-w-0">
                    <dt className="world-text-soft text-[10px]">Last Activity</dt>
                    <dd className="font-mono tabular-nums world-text truncate">
                      {meta.lastActivityDate ?? 'None yet'}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="world-text-soft text-[10px] flex items-center gap-1">
                      <FileCheck2 className="w-2.5 h-2.5 shrink-0" />
                      Evidence
                    </dt>
                    <dd className="font-mono tabular-nums world-text truncate">
                      {meta.evidenceSummary}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="world-text-soft text-[10px]">Outstanding</dt>
                    <dd
                      className="font-mono tabular-nums truncate"
                      style={{
                        color:
                          meta.outstandingCount > 0
                            ? 'var(--accent-earth)'
                            : 'var(--world-text-muted)',
                      }}
                    >
                      {meta.outstandingSummary}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="world-text-soft text-[10px] flex items-center gap-1">
                      <CalendarClock className="w-2.5 h-2.5 shrink-0" />
                      Deadline
                    </dt>
                    <dd
                      className="font-mono tabular-nums truncate"
                      style={{
                        color: meta.nextDeadline
                          ? 'var(--accent-primary)'
                          : 'var(--world-text-soft)',
                      }}
                      title={
                        meta.nextDeadline
                          ? `${meta.nextDeadline.label} (${meta.nextDeadline.date})`
                          : 'No scheduled deadline in vault'
                      }
                    >
                      {meta.nextDeadline ? meta.nextDeadline.date : 'No deadline set'}
                    </dd>
                  </div>
                </dl>
              </button>

              {/* Direct Action Footer: Continue → | Focus Timer | Inspect Records */}
              <div className="pt-2 border-t border-[var(--world-border)] flex items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => navigateTo(route.targetSection, route.intent)}
                  className="inline-flex items-center gap-1 font-semibold hover:underline truncate cursor-pointer"
                  style={{ color: 'var(--accent-primary)' }}
                  title={route.workspaceSummary}
                >
                  <span className="truncate">Continue: {route.workspaceLabel}</span>
                  <ArrowRight className="w-3 h-3 shrink-0" />
                </button>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectForFocus
                        ? onSelectForFocus(category.id)
                        : navigateTo('focus_matrix', {
                            focusAnchor: 'timer',
                            focusCategoryId: category.id,
                          })
                    }
                    className="inline-flex items-center gap-1 world-text-muted hover:text-[var(--world-text)] cursor-pointer"
                    title={`Start Focus World session for ${category.label}`}
                  >
                    <Timer className="w-3 h-3" />
                    <span>Focus</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setInspectedCategoryId(isInspected ? null : category.id)
                    }
                    aria-expanded={isInspected}
                    className={`inline-flex items-center gap-1 cursor-pointer ${
                      isInspected
                        ? 'font-semibold world-text'
                        : 'world-text-muted hover:text-[var(--world-text)]'
                    }`}
                    title={`Inspect saved records for ${category.label}`}
                  >
                    <FolderOpen className="w-3 h-3" />
                    <span>{isInspected ? 'Hide' : 'Records'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {visibleItems.length === 0 && (
        <div className="world-inset p-6 text-center text-xs world-text-muted">
          No core activity matrix items match &ldquo;{searchQuery}&rdquo; in the selected realm.
        </div>
      )}

      {/* Selected Category Underlying Records, Workspace Launcher & Color Customizer */}
      {inspectedItem && inspectedRoute && inspectedMeta && (
        <ActivityTileDetailDrawer
          heading={`${String(inspectedItem.category.order).padStart(2, '0')}. ${inspectedItem.category.label}`}
          subtitle={`${inspectedItem.category.domain} · ${summary.dateRangeLabel} · ${inspectedItem.records.length} activity record(s) · ${inspectedMeta.evidenceSummary}`}
          records={inspectedItem.records}
          categories={data.settings.matrixCategories}
          onClose={() => setInspectedCategoryId(null)}
          onStatusChange={(id, status) => updateActivityStatus(id, status)}
          extraContent={
            <div className="space-y-3 text-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <p className="world-text-muted">{inspectedItem.category.description}</p>
                  <p className="text-[11px] world-text-soft">
                    Connected workspace:{' '}
                    <strong className="world-text">{inspectedRoute.workspaceLabel}</strong> —{' '}
                    {inspectedRoute.workspaceSummary}
                  </p>
                  {inspectedMeta.nextDeadline && (
                    <p className="text-[11px]" style={{ color: 'var(--accent-primary)' }}>
                      Next recorded deadline: {inspectedMeta.nextDeadline.date} —{' '}
                      {inspectedMeta.nextDeadline.label}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] cursor-pointer">
                    <span className="text-[11px] world-text-muted">Color</span>
                    <input
                      type="color"
                      aria-label={`Customize color for ${inspectedItem.category.label}`}
                      value={inspectedItem.category.color}
                      onChange={(e) =>
                        updateMatrixCategory({ ...inspectedItem.category, color: e.target.value })
                      }
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => navigateTo(inspectedRoute.targetSection, inspectedRoute.intent)}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
                  >
                    <span>Open {inspectedRoute.workspaceLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectForFocus
                        ? onSelectForFocus(inspectedItem.category.id)
                        : navigateTo('focus_matrix', {
                            focusAnchor: 'timer',
                            focusCategoryId: inspectedItem.category.id,
                          })
                    }
                    className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    <span>Start Focus Session</span>
                  </button>
                </div>
              </div>
            </div>
          }
        />
      )}
    </section>
  );
}
