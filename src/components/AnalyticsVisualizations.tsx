import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleDashed, Clock, Info } from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  AnalyticsTimeframe,
  computeCalendarMonthHeatmap,
  computeMultidimensionalRadar,
  computeRichActivityHeatmap,
  computeSubjectFocusDonutFiltered,
  computeTaskPerformance,
  computeWeeklySegmentedBars,
  RadarDomainKey,
} from '../engine/evidenceEngine';
import { ActivityTile, ActivityTileDetailDrawer } from './ActivityTile';
import { EmptySanctuary } from './DesignSystem';

const TIMEFRAME_OPTIONS: { key: AnalyticsTimeframe; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'all', label: 'All' },
];

function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/* ============================================================================
 * PART 4A — SUBJECT FOCUS DONUT CHART
 * Displays Subject Name, Recorded Time, % of Total, Date Range, and Avg/Day
 * ========================================================================== */
export function SubjectFocusDonutCard({
  defaultTimeframe = 'monthly',
  onOpenFocus,
  allowInlineColorEdit = true,
}: {
  defaultTimeframe?: AnalyticsTimeframe;
  onOpenFocus?: () => void;
  allowInlineColorEdit?: boolean;
}) {
  const { data, updateActivityStatus, updateMatrixCategory } = useFoundation();
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>(defaultTimeframe);
  const [selectedSliceId, setSelectedSliceId] = useState<string | null>(null);
  const [hoveredSliceId, setHoveredSliceId] = useState<string | null>(null);

  const report = useMemo(
    () =>
      computeSubjectFocusDonutFiltered(
        data.activities,
        data.settings.matrixCategories,
        timeframe
      ),
    [data.activities, data.settings.matrixCategories, timeframe]
  );

  const selectedSlice = selectedSliceId
    ? report.slices.find((s) => s.categoryId === selectedSliceId) ?? null
    : null;

  const hoveredSlice = hoveredSliceId
    ? report.slices.find((s) => s.categoryId === hoveredSliceId) ?? null
    : null;

  const selectedRecords = useMemo(() => {
    if (!selectedSlice) return [];
    const idSet = new Set(selectedSlice.recordIds);
    return data.activities.filter((a) => idSet.has(a.id));
  }, [selectedSlice, data.activities]);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <div className="world-panel p-6 flex flex-col justify-between gap-5 h-full">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif-display text-lg font-semibold world-text">
            Subject Focus Distribution
          </h3>
          <p className="text-xs world-text-muted mt-0.5">
            Actual recorded study hours &amp; shares · Hover slices or click color dots to customize
          </p>
        </div>
        <div
          className="flex items-center gap-0.5 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]"
          role="group"
          aria-label="Donut timeframe filter"
        >
          {TIMEFRAME_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setTimeframe(opt.key);
                setSelectedSliceId(null);
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                timeframe === opt.key
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-xs'
                  : 'world-text-muted hover:text-[var(--world-text)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {report.slices.length === 0 ? (
        <EmptySanctuary
          title="No recorded study hours for this period"
          description="Only completed, assessed, verified, or mastered sessions populate this chart. Opening a lesson or planning a future block never creates fake progress."
          actionLabel={onOpenFocus ? 'Open Focus Timer' : undefined}
          onAction={onOpenFocus}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 148 148" className="w-full h-full -rotate-90" role="img" aria-label="Subject focus distribution donut chart">
                <circle
                  cx="74"
                  cy="74"
                  r={radius}
                  fill="none"
                  stroke="var(--world-surface-soft)"
                  strokeWidth="18"
                />
                {report.slices.map((slice) => {
                  const segLen = (slice.percentage / 100) * circumference;
                  const strokeDasharray = `${Math.max(2, segLen - 1.2)} ${circumference}`;
                  const strokeDashoffset = -((cumulativePct / 100) * circumference);
                  cumulativePct += slice.percentage;
                  const isSel = selectedSliceId === slice.categoryId;
                  const isHov = hoveredSliceId === slice.categoryId;
                  return (
                    <circle
                      key={slice.categoryId}
                      cx="74"
                      cy="74"
                      r={radius}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={isSel || isHov ? 21 : 18}
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      opacity={hoveredSliceId && !isHov ? 0.55 : 1}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => setHoveredSliceId(slice.categoryId)}
                      onMouseLeave={() => setHoveredSliceId(null)}
                      onClick={() =>
                        setSelectedSliceId(isSel ? null : slice.categoryId)
                      }
                    >
                      <title>{`${slice.fullLabel}: ${slice.minutes > 0 ? formatDuration(slice.minutes) : `${slice.count} done`} (${slice.percentage}%)`}</title>
                    </circle>
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-5">
                {hoveredSlice ? (
                  <>
                    <div className="text-[11px] font-medium world-text truncate max-w-[92px]">
                      {hoveredSlice.label}
                    </div>
                    <div className="text-base font-mono font-semibold tabular-nums world-text">
                      {hoveredSlice.percentage}%
                    </div>
                    <div className="text-[10px] font-mono tabular-nums world-text-soft">
                      {hoveredSlice.minutes > 0
                        ? formatDuration(hoveredSlice.minutes)
                        : `${hoveredSlice.count} done`}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-lg font-mono font-semibold tabular-nums world-text">
                      {report.totalMinutes > 0
                        ? formatDuration(report.totalMinutes)
                        : `${report.totalCompletedCount}✓`}
                    </div>
                    <div className="text-[10px] world-text-soft">
                      {report.activeDaysCount} active day{report.activeDaysCount === 1 ? '' : 's'}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex-1 w-full space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {report.slices.map((slice) => {
                const isSel = selectedSliceId === slice.categoryId;
                const isHov = hoveredSliceId === slice.categoryId;
                const fullCategory = data.settings.matrixCategories.find(
                  (c) => c.id === slice.categoryId
                );
                return (
                  <div
                    key={slice.categoryId}
                    onMouseEnter={() => setHoveredSliceId(slice.categoryId)}
                    onMouseLeave={() => setHoveredSliceId(null)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                      isSel || isHov
                        ? 'bg-[var(--accent-primary-soft)] border border-[var(--world-border-strong)]'
                        : 'hover:bg-[var(--world-surface-soft)] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {allowInlineColorEdit && fullCategory ? (
                        <label
                          className="shrink-0 cursor-pointer flex items-center"
                          title={`Customize color for ${slice.fullLabel}`}
                        >
                          <input
                            type="color"
                            aria-label={`Color for ${slice.fullLabel}`}
                            value={fullCategory.color}
                            onChange={(e) =>
                              updateMatrixCategory({ ...fullCategory, color: e.target.value })
                            }
                            className="w-3.5 h-3.5 rounded-xs border border-[var(--world-border)] cursor-pointer bg-transparent p-0"
                          />
                        </label>
                      ) : (
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedSliceId(isSel ? null : slice.categoryId)}
                        className="font-medium world-text truncate text-left flex-1 cursor-pointer"
                      >
                        {slice.label}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSliceId(isSel ? null : slice.categoryId)}
                      className="font-mono tabular-nums world-text-muted shrink-0 cursor-pointer"
                    >
                      {slice.minutes > 0 ? formatDuration(slice.minutes) : `${slice.count} done`} ·{' '}
                      <strong className="world-text">{slice.percentage}%</strong>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--world-border)] flex flex-wrap items-center justify-between gap-2 text-xs world-text-muted">
            <div>
              Range:{' '}
              <span className="font-mono tabular-nums world-text">
                {report.dateRange ?? 'No data yet'}
              </span>
            </div>
            <div>
              Avg / active day:{' '}
              <span className="font-mono tabular-nums world-text font-medium">
                {report.avgMinutesPerActiveDay !== null
                  ? formatDuration(report.avgMinutesPerActiveDay)
                  : 'Insufficient timed data'}
              </span>
            </div>
          </div>

          {selectedSlice && (
            <ActivityTileDetailDrawer
              heading={selectedSlice.fullLabel}
              subtitle={`${selectedSlice.percentage}% of period total · ${selectedSlice.count} verified record(s)`}
              records={selectedRecords}
              categories={data.settings.matrixCategories}
              onClose={() => setSelectedSliceId(null)}
              onStatusChange={(id, status) => updateActivityStatus(id, status)}
            />
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * STAGE 5.4 (PART E) — EVIDENCE-BACKED MULTIDIMENSIONAL RADAR CHART
 * Transparent hexagonal radar across Academic Skills, Global Scholar & Extracurriculars,
 * and Scientific Discovery & Personal Reflection. Every axis exposes its formula,
 * date range, raw count, and underlying records on click. Never invents data.
 * ========================================================================== */
const RADAR_TABS: { key: RadarDomainKey; label: string }[] = [
  { key: 'academic', label: 'Academic Skills' },
  { key: 'scholar_extracurricular', label: 'Scholar & Extracurricular' },
  { key: 'cosmos_reflection', label: 'Discovery & Reflection' },
];

export function MultidimensionalRadarCard() {
  const { data, navigateTo, updateActivityStatus } = useFoundation();
  const [domain, setDomain] = useState<RadarDomainKey>('academic');
  const [selectedAxisId, setSelectedAxisId] = useState<string | null>(null);

  const radarReports = useMemo(
    () =>
      computeMultidimensionalRadar({
        activities: data.activities,
        essays: data.essays,
        journals: data.journals,
        universityNotes: data.universityNotes,
        extracurriculars: data.extracurriculars,
        opportunities: data.opportunities,
        studentProfile: data.studentProfile,
      }),
    [
      data.activities,
      data.essays,
      data.journals,
      data.universityNotes,
      data.extracurriculars,
      data.opportunities,
      data.studentProfile,
    ]
  );

  const report = radarReports[domain];
  const selectedAxis =
    report.axes.find((a) => a.id === selectedAxisId) ?? report.axes[0] ?? null;

  const selectedRecords = useMemo(() => {
    if (!selectedAxis || selectedAxis.recordIds.length === 0) return [];
    const idSet = new Set(selectedAxis.recordIds);
    return data.activities.filter((a) => idSet.has(a.id));
  }, [selectedAxis, data.activities]);

  // SVG Geometry (centered at 160, 150, radius 96)
  const cx = 160;
  const cy = 150;
  const maxR = 96;
  const axisCount = report.axes.length;

  const pointAt = (index: number, ratio: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / axisCount;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const polygonPoints = report.axes
    .map((axis, idx) => {
      const ratio = axis.hasData ? Math.max(0.06, axis.score0to100 / 100) : 0;
      const pt = pointAt(idx, ratio);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <section className="world-panel p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-lg font-semibold world-text">
            Multidimensional Evidence Radar
          </h2>
          <p className="text-xs world-text-muted mt-0.5">
            {report.subtitle} · Click any axis to inspect exact formula and supporting records.
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-0.5 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]"
          role="tablist"
          aria-label="Radar analytics domain"
        >
          {RADAR_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={domain === tab.key}
              onClick={() => {
                setDomain(tab.key);
                setSelectedAxisId(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                domain === tab.key
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-xs'
                  : 'world-text-muted hover:text-[var(--world-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: SVG Radar Diagram */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center world-inset p-4">
          <svg
            viewBox="0 0 320 300"
            className="w-full max-w-[320px] h-auto"
            role="img"
            aria-label={`${report.title} radar chart with ${report.activeAxesCount} of ${report.axes.length} axes supported by evidence`}
          >
            {/* Reference Concentric Hexagons */}
            {[0.25, 0.5, 0.75, 1].map((ring) => {
              const pts = report.axes
                .map((_, idx) => {
                  const pt = pointAt(idx, ring);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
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

            {/* Axis Spokes */}
            {report.axes.map((axis, idx) => {
              const outer = pointAt(idx, 1);
              return (
                <line
                  key={`spoke-${axis.id}`}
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

            {/* Data Polygon (only filled when genuine evidence exists) */}
            {report.hasAnyData && (
              <polygon
                points={polygonPoints}
                fill={report.accentColor}
                fillOpacity="0.22"
                stroke={report.accentColor}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            )}

            {/* Axis Vertices & Labels */}
            {report.axes.map((axis, idx) => {
              const ratio = axis.hasData ? Math.max(0.06, axis.score0to100 / 100) : 0;
              const vertex = pointAt(idx, ratio);
              const labelPos = pointAt(idx, 1.24);
              const isSelected = selectedAxis?.id === axis.id;

              return (
                <g
                  key={axis.id}
                  onClick={() => setSelectedAxisId(axis.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={vertex.x}
                    cy={vertex.y}
                    r={isSelected ? 6 : 4.2}
                    fill={axis.hasData ? report.accentColor : 'var(--world-surface)'}
                    stroke={isSelected ? 'var(--world-text)' : report.accentColor}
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
                    {axis.shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Center Honest State Label when empty */}
            {!report.hasAnyData && (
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

          <div className="mt-1 text-[11px] world-text-soft text-center">
            {report.hasAnyData
              ? `${report.activeAxesCount} of ${report.axes.length} dimensions backed by recorded evidence`
              : 'All 6 axes start at 0 until genuine records are logged — zero invented scores'}
          </div>
        </div>

        {/* Right: Clickable Axis Breakdown + Transparent Formula & Inspector */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {report.axes.map((axis) => {
              const isSelected = selectedAxis?.id === axis.id;
              return (
                <button
                  key={axis.id}
                  type="button"
                  onClick={() => setSelectedAxisId(axis.id)}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold world-text truncate">{axis.label}</span>
                    <span className="text-xs font-mono tabular-nums font-semibold world-text shrink-0">
                      {axis.hasData ? `${axis.score0to100}/100` : 'No data yet'}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] world-text-muted truncate">
                    {axis.rawValueLabel}
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--world-surface)] overflow-hidden border border-[var(--world-border)]">
                    <div
                      className="h-full rounded-full transition-[width] duration-500"
                      style={{
                        width: `${axis.hasData ? axis.score0to100 : 0}%`,
                        backgroundColor: report.accentColor,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Transparent Axis Definition, Formula & Action */}
          {selectedAxis && (
            <div className="world-inset p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold world-text">
                  <Info className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>{selectedAxis.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo(selectedAxis.targetSection)}
                  className="inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Open Workspace <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="world-text-muted">{selectedAxis.definition}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] world-text-soft font-mono">
                <span>Formula: {selectedAxis.formula}</span>
                <span aria-hidden="true">·</span>
                <span>Window: {selectedAxis.dateRange}</span>
                <span aria-hidden="true">·</span>
                <span>Evidence items: {selectedAxis.recordCount}</span>
              </div>
            </div>
          )}

          {/* Supporting Activity Records Drawer if applicable */}
          {selectedAxis && selectedRecords.length > 0 && (
            <ActivityTileDetailDrawer
              heading={`Supporting Records — ${selectedAxis.label}`}
              subtitle={`${selectedRecords.length} verified record(s) · ${selectedAxis.dateRange}`}
              records={selectedRecords}
              categories={data.settings.matrixCategories}
              onClose={() => setSelectedAxisId(null)}
              onStatusChange={(id, status) => updateActivityStatus(id, status)}
            />
          )}
        </div>
      </div>
    </section>
  );
}


/* ============================================================================
 * PART 4B — WEEKLY ACTIVITY SEGMENTED VERTICAL BARS (W1, W2, W3, W4, W5)
 * ========================================================================== */
export function WeeklyActivityBarsCard() {
  const { data, updateActivityStatus } = useFoundation();
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedWeekKey, setSelectedWeekKey] = useState<string | null>(null);
  const [hoveredWeekKey, setHoveredWeekKey] = useState<string | null>(null);

  const year = monthCursor.getFullYear();
  const monthIdx = monthCursor.getMonth();
  const monthLabel = monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const weeks = useMemo(
    () =>
      computeWeeklySegmentedBars(
        data.activities,
        data.settings.matrixCategories,
        year,
        monthIdx
      ),
    [data.activities, data.settings.matrixCategories, year, monthIdx]
  );

  // Prior month total for honest month-over-month comparison
  const priorMonthDate = useMemo(() => new Date(year, monthIdx - 1, 1), [year, monthIdx]);
  const priorMonthWeeks = useMemo(
    () =>
      computeWeeklySegmentedBars(
        data.activities,
        data.settings.matrixCategories,
        priorMonthDate.getFullYear(),
        priorMonthDate.getMonth()
      ),
    [data.activities, data.settings.matrixCategories, priorMonthDate]
  );

  const monthTotalMinutes = weeks.reduce((s, w) => s + w.totalMinutes, 0);
  const monthCompletedCount = weeks.reduce((s, w) => s + w.completedCount, 0);
  const priorMonthMinutes = priorMonthWeeks.reduce((s, w) => s + w.totalMinutes, 0);
  const monthDeltaMinutes = monthTotalMinutes - priorMonthMinutes;

  const hasAnyMonthData = weeks.some((w) => w.totalMinutes > 0 || w.completedCount > 0);
  const maxWeekMinutes = Math.max(60, ...weeks.map((w) => w.totalMinutes));
  const maxWeekCount = Math.max(2, ...weeks.map((w) => w.completedCount));
  const useMinutesScale = weeks.some((w) => w.totalMinutes > 0);

  const selectedWeek = selectedWeekKey
    ? weeks.find((w) => w.weekKey === selectedWeekKey) ?? null
    : null;
  const hoveredWeek = hoveredWeekKey
    ? weeks.find((w) => w.weekKey === hoveredWeekKey) ?? null
    : null;

  const shiftMonth = (delta: number) => {
    setMonthCursor(new Date(year, monthIdx + delta, 1));
    setSelectedWeekKey(null);
    setHoveredWeekKey(null);
  };

  return (
    <div className="world-panel p-6 flex flex-col justify-between gap-4 h-full">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif-display text-lg font-semibold world-text">
            Weekly Activity Distribution (W1–{weeks[weeks.length - 1]?.weekKey ?? 'W5'})
          </h3>
          <p className="text-xs world-text-muted mt-0.5">
            Segmented bars colored by subject · Hover for breakdown or click any week to inspect
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="world-btn-soft p-1.5 rounded-lg cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-medium world-text min-w-[116px] text-center whitespace-nowrap">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="world-btn-soft p-1.5 rounded-lg cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Hover Tooltip Bar or Month-over-Month Summary Strip */}
      <div className="min-h-[34px] px-3 py-1.5 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
        {hoveredWeek ? (
          <>
            <span className="font-medium world-text">
              {hoveredWeek.weekKey} ({hoveredWeek.dateRangeLabel}):{' '}
              <span className="font-mono tabular-nums">
                {hoveredWeek.totalMinutes > 0
                  ? formatDuration(hoveredWeek.totalMinutes)
                  : `${hoveredWeek.completedCount} completed`}
              </span>
            </span>
            <div className="flex flex-wrap items-center gap-2 text-[11px] world-text-muted">
              {hoveredWeek.segments.length > 0 ? (
                hoveredWeek.segments.slice(0, 4).map((seg) => (
                  <span key={seg.categoryId} className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span>{seg.label}</span>
                    <span className="font-mono tabular-nums">
                      ({seg.minutes > 0 ? formatDuration(seg.minutes) : `${seg.count}✓`})
                    </span>
                  </span>
                ))
              ) : (
                <span>
                  {hoveredWeek.plannedCount > 0
                    ? `${hoveredWeek.plannedCount} planned (0m counted)`
                    : 'No completed activity in this week'}
                </span>
              )}
            </div>
          </>
        ) : (
          <>
            <span className="world-text-muted">
              {monthLabel} total:{' '}
              <strong className="font-mono tabular-nums world-text">
                {monthTotalMinutes > 0
                  ? formatDuration(monthTotalMinutes)
                  : monthCompletedCount > 0
                  ? `${monthCompletedCount} completed`
                  : '0m'}
              </strong>
            </span>
            <span className="text-[11px] font-mono tabular-nums world-text-soft">
              vs. prior month ({formatDuration(priorMonthMinutes)}):{' '}
              <span
                style={{
                  color:
                    monthDeltaMinutes > 0
                      ? 'var(--accent-sage)'
                      : monthDeltaMinutes < 0
                      ? 'var(--accent-earth)'
                      : 'var(--world-text-soft)',
                }}
              >
                {monthDeltaMinutes > 0 ? '+' : ''}
                {monthDeltaMinutes}m
              </span>
            </span>
          </>
        )}
      </div>

      {!hasAnyMonthData ? (
        <div className="space-y-4">
          <div
            className="grid gap-3 items-end h-40 pt-2 px-2"
            style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
          >
            {weeks.map((w) => (
              <button
                key={w.weekKey}
                type="button"
                onMouseEnter={() => setHoveredWeekKey(w.weekKey)}
                onMouseLeave={() => setHoveredWeekKey(null)}
                onClick={() => setSelectedWeekKey(selectedWeekKey === w.weekKey ? null : w.weekKey)}
                className="flex flex-col items-center h-full justify-end gap-2 group cursor-pointer"
              >
                <span className="text-[11px] font-mono tabular-nums world-text-soft">0m</span>
                <div className="w-full max-w-[48px] h-24 rounded-xl bg-[var(--world-surface-soft)] border border-dashed border-[var(--world-border)] flex items-end justify-center p-1 group-hover:border-[var(--accent-primary)] transition-colors" />
                <div className="text-center">
                  <div className="text-xs font-semibold world-text">{w.weekKey}</div>
                  <div className="text-[10px] font-mono world-text-soft">
                    {w.plannedCount > 0 ? `${w.plannedCount} plan` : w.dateRangeLabel}
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div className="text-xs world-text-muted text-center">
            No completed activity recorded in {monthLabel} yet. Select a week above to inspect
            planned items if scheduled.
          </div>
        </div>
      ) : (
        <div
          className="grid gap-3 items-end h-48 pt-2 px-2"
          style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
        >
          {weeks.map((w) => {
            const metricValue = useMinutesScale ? w.totalMinutes : w.completedCount;
            const maxVal = useMinutesScale ? maxWeekMinutes : maxWeekCount;
            const totalHeightPct =
              metricValue > 0 ? Math.max(12, Math.round((metricValue / maxVal) * 100)) : 0;
            const isSel = selectedWeekKey === w.weekKey;

            return (
              <button
                key={w.weekKey}
                type="button"
                onMouseEnter={() => setHoveredWeekKey(w.weekKey)}
                onMouseLeave={() => setHoveredWeekKey(null)}
                onClick={() => setSelectedWeekKey(isSel ? null : w.weekKey)}
                className="flex flex-col items-center h-full justify-end gap-2 group focus-visible:outline-none cursor-pointer"
                aria-pressed={isSel}
              >
                <span className="text-[11px] font-mono tabular-nums world-text-muted">
                  {w.totalMinutes > 0
                    ? formatDuration(w.totalMinutes)
                    : w.completedCount > 0
                    ? `${w.completedCount}✓`
                    : '0m'}
                </span>

                <div
                  className={`w-full max-w-[48px] h-32 rounded-xl bg-[var(--world-surface-soft)] border p-1 flex flex-col justify-end transition-all ${
                    isSel
                      ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary-soft)]'
                      : 'border-[var(--world-border)] group-hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  {totalHeightPct > 0 && (
                    <div
                      className="w-full flex flex-col-reverse gap-0.5 overflow-hidden rounded-lg transition-[height] duration-500 ease-out"
                      style={{ height: `${totalHeightPct}%` }}
                    >
                      {w.segments.map((seg) => {
                        const segWeight = useMinutesScale
                          ? seg.minutes / Math.max(1, w.totalMinutes)
                          : seg.count / Math.max(1, w.completedCount);
                        return (
                          <div
                            key={seg.categoryId}
                            title={`${seg.label}: ${seg.minutes > 0 ? `${seg.minutes}m` : `${seg.count} done`}`}
                            style={{
                              height: `${Math.max(10, Math.round(segWeight * 100))}%`,
                              backgroundColor: seg.color,
                            }}
                            className="w-full rounded-[3px] min-h-[5px]"
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="text-center">
                  <div
                    className={`text-xs font-semibold ${
                      isSel ? 'text-[var(--accent-primary)]' : 'world-text'
                    }`}
                  >
                    {w.weekKey}
                  </div>
                  <div className="text-[10px] font-mono world-text-soft">
                    {w.plannedCount > 0 ? `${w.plannedCount} plan` : w.dateRangeLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selectedWeek && (
        <ActivityTileDetailDrawer
          heading={`${selectedWeek.weekKey} · ${selectedWeek.startDate} to ${selectedWeek.endDate}`}
          subtitle={`${monthLabel} weekly breakdown`}
          records={selectedWeek.records}
          categories={data.settings.matrixCategories}
          onClose={() => setSelectedWeekKey(null)}
          onStatusChange={(id, status) => updateActivityStatus(id, status)}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * PART 4C & PART 5 — INTERACTIVE CUBIC ACTIVITY HEATMAP
 * Square cubic boxes colored by active theme or category color + click inspection
 * ========================================================================== */
type HeatmapViewMode = '7d' | 'month' | '42d' | '84d';

export function ActivityHeatmapCard({
  defaultDays = 42,
  defaultMode,
}: {
  defaultDays?: 7 | 28 | 42 | 84;
  defaultMode?: HeatmapViewMode;
}) {
  const { data, activePersonalTheme, previewPersonalTheme, updateActivityStatus, navigateTo } =
    useFoundation();
  const initialMode: HeatmapViewMode =
    defaultMode ?? (defaultDays === 7 ? '7d' : defaultDays === 28 ? 'month' : defaultDays === 84 ? '84d' : '42d');

  const [viewMode, setViewMode] = useState<HeatmapViewMode>(initialMode);
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const effectiveTheme = previewPersonalTheme ?? activePersonalTheme;
  const year = monthCursor.getFullYear();
  const monthIdx = monthCursor.getMonth();
  const monthLabel = monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const rollingCells = useMemo(() => {
    const span = viewMode === '7d' ? 7 : viewMode === '84d' ? 84 : 42;
    return computeRichActivityHeatmap(
      data.activities,
      data.settings.matrixCategories,
      span,
      categoryFilter
    );
  }, [data.activities, data.settings.matrixCategories, viewMode, categoryFilter]);

  const monthCells = useMemo(
    () =>
      computeCalendarMonthHeatmap(
        data.activities,
        data.settings.matrixCategories,
        year,
        monthIdx,
        categoryFilter
      ),
    [data.activities, data.settings.matrixCategories, year, monthIdx, categoryFilter]
  );

  const activeCells = viewMode === 'month' ? monthCells : rollingCells;
  const selectedCell = selectedDate ? activeCells.find((c) => c.date === selectedDate) ?? null : null;
  const hoveredCell = hoveredDate ? activeCells.find((c) => c.date === hoveredDate) ?? null : null;

  const activeVerifiedDays =
    viewMode === 'month'
      ? monthCells.filter((c) => c.inCurrentMonth && c.completedCount > 0).length
      : rollingCells.filter((c) => c.completedCount > 0).length;
  const totalSpanDays =
    viewMode === 'month'
      ? monthCells.filter((c) => c.inCurrentMonth).length
      : rollingCells.length;

  const filteredCategory =
    categoryFilter === 'all'
      ? null
      : data.settings.matrixCategories.find((c) => c.id === categoryFilter) ?? null;

  const baseThemeAccent = filteredCategory?.color ?? effectiveTheme.colors.accentPrimary;

  const shiftMonth = (delta: number) => {
    setMonthCursor(new Date(year, monthIdx + delta, 1));
    setSelectedDate(null);
    setHoveredDate(null);
  };

  return (
    <div className="world-panel p-6 space-y-4 h-full flex flex-col justify-between">
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-lg font-semibold world-text">
              Activity Heatmap &amp; Historical Calendar
            </h3>
            <p className="text-xs world-text-muted mt-0.5">
              Switch between 7-day calendar, historical monthly calendar, or rolling spans · Click any day to inspect
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter heatmap by activity category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setSelectedDate(null);
              }}
              className="world-input px-2.5 py-1.5 text-xs"
            >
              <option value="all">All 19+ Subjects</option>
              {data.settings.matrixCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {String(c.order).padStart(2, '0')}. {c.shortLabel}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-0.5 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
              {(
                [
                  { key: '7d', label: '7-Day' },
                  { key: 'month', label: 'Monthly' },
                  { key: '42d', label: '42d' },
                  { key: '84d', label: '84d' },
                ] as { key: HeatmapViewMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setViewMode(opt.key);
                    setSelectedDate(null);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === opt.key
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                      : 'world-text-muted hover:text-[var(--world-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Historical Month Switcher (visible in Monthly Calendar mode) */}
        {viewMode === 'month' && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg cursor-pointer"
              aria-label="Previous calendar month"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev Month
            </button>
            <div className="text-xs font-semibold world-text">{monthLabel}</div>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg cursor-pointer"
              aria-label="Next calendar month"
            >
              Next Month <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Live Hover Tooltip Line */}
        <div className="min-h-[30px] px-3 py-1.5 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
          {hoveredCell ? (
            <>
              <span className="font-medium world-text">
                {hoveredCell.date} ({hoveredCell.weekdayShort})
              </span>
              <span className="font-mono tabular-nums world-text-muted text-[11px]">
                {hoveredCell.completedMinutes > 0
                  ? `${formatDuration(hoveredCell.completedMinutes)} completed`
                  : hoveredCell.completedCount > 0
                  ? `${hoveredCell.completedCount} completed`
                  : '0m completed'}
                {hoveredCell.dominantCategoryLabel ? ` · Top: ${hoveredCell.dominantCategoryLabel}` : ''}
                {hoveredCell.inProgressCount > 0 ? ` · ${hoveredCell.inProgressCount} active` : ''}
                {hoveredCell.plannedCount > 0 ? ` · ${hoveredCell.plannedCount} planned` : ''}
              </span>
            </>
          ) : (
            <span className="text-[11px] world-text-muted">
              Hover any day tile for instant totals or click to inspect and update underlying records.
            </span>
          )}
        </div>

        {/* Weekday Headers for 7-Day and Historical Monthly Calendar */}
        {viewMode === '7d' && (
          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-medium world-text-soft">
            {rollingCells.map((cell) => (
              <div key={`hdr-${cell.date}`}>
                {cell.weekdayShort}
                <span className="block font-mono text-[10px] opacity-75">{cell.date.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
        {viewMode === 'month' && (
          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-medium world-text-soft">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
        )}

        <div
          className={`grid gap-1.5 sm:gap-2 ${
            viewMode === '84d' ? 'grid-cols-7 sm:grid-cols-12' : 'grid-cols-7'
          }`}
        >
          {activeCells.map((cell) => {
            const outOfMonth = 'inCurrentMonth' in cell && !cell.inCurrentMonth;
            const tileState =
              cell.completedCount > 0
                ? 'completed'
                : cell.inProgressCount > 0
                ? 'in_progress'
                : cell.plannedCount > 0
                ? 'planned'
                : 'empty';

            const tileColor =
              cell.dominantColor ??
              (cell.records[0]
                ? data.settings.matrixCategories.find((c) => c.id === cell.records[0].categoryId)
                    ?.color
                : null) ??
              baseThemeAccent;

            const bottomLabel =
              cell.completedMinutes > 0
                ? `${cell.completedMinutes}m`
                : cell.completedCount > 0
                ? `${cell.completedCount}✓`
                : cell.plannedCount > 0
                ? `${cell.plannedCount}p`
                : undefined;

            return (
              <div
                key={cell.date}
                className={outOfMonth ? 'opacity-35' : ''}
                onMouseEnter={() => setHoveredDate(cell.date)}
                onMouseLeave={() => setHoveredDate(null)}
              >
                <ActivityTile
                  size={viewMode === '84d' ? 'sm' : viewMode === '7d' ? 'lg' : 'md'}
                  color={tileColor}
                  state={tileState}
                  intensity={cell.intensity}
                  topLabel={String(cell.dayOfMonth)}
                  bottomLabel={viewMode === '84d' ? undefined : bottomLabel}
                  selected={selectedDate === cell.date}
                  ariaLabel={`${cell.date} (${cell.weekdayShort}): ${cell.completedCount} completed (${cell.completedMinutes} min), ${cell.inProgressCount} in progress, ${cell.plannedCount} planned${
                    cell.dominantCategoryLabel ? `, top category ${cell.dominantCategoryLabel}` : ''
                  }`}
                  onClick={() => setSelectedDate(selectedDate === cell.date ? null : cell.date)}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Accessible Legend & Summary */}
      <div className="space-y-4">
        <div className="pt-3 border-t border-[var(--world-border)] flex flex-wrap items-center justify-between gap-3 text-[11px] world-text-muted">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Active verified days:{' '}
              <strong className="font-mono tabular-nums world-text">{activeVerifiedDays}</strong> /{' '}
              {totalSpanDays}
            </span>
            <span className="inline-flex items-center gap-1">
              <Check className="w-3 h-3 text-[var(--accent-sage)]" /> Completed
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-[var(--accent-earth)]" /> Started/Attempted
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleDashed className="w-3 h-3 text-[var(--accent-secondary)]" /> Planned Only
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span>Intensity:</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                title={
                  lvl === 0
                    ? 'No completed activity'
                    : lvl === 1
                    ? '1–29 min / 1 completed'
                    : lvl === 2
                    ? '30–89 min / 2 completed'
                    : lvl === 3
                    ? '90–179 min / 3 completed'
                    : '180+ min / 4+ completed'
                }
                className="w-3.5 h-3.5 rounded-[4px] border border-[var(--world-border)] inline-block"
                style={{
                  backgroundColor: lvl === 0 ? 'var(--world-surface-soft)' : baseThemeAccent,
                  opacity: lvl === 0 ? 1 : 0.3 + lvl * 0.175,
                }}
              />
            ))}
          </div>
        </div>

        {selectedCell && (
          <ActivityTileDetailDrawer
            heading={`${selectedCell.date} (${selectedCell.weekdayShort})`}
            subtitle={
              selectedCell.categoriesInvolved.length > 0
                ? `Subjects: ${selectedCell.categoriesInvolved.map((c) => c.label).join(', ')}`
                : 'No completed categories on this date'
            }
            records={selectedCell.records}
            categories={data.settings.matrixCategories}
            onClose={() => setSelectedDate(null)}
            onStatusChange={(id, status) => updateActivityStatus(id, status)}
            extraContent={
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap gap-2">
                  {selectedCell.categoriesInvolved.map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] world-text"
                    >
                      <span
                        className="w-2 h-2 rounded-xs"
                        style={{ backgroundColor: c.color }}
                      />
                      <span>{c.label}</span>
                      <span className="font-mono tabular-nums world-text-muted">
                        {c.minutes > 0 ? `${c.minutes}m` : `${c.count}✓`}
                      </span>
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('calendar', { calendarDate: selectedCell.date })}
                  className="inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Open {selectedCell.date} in Calendar <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            }
          />
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * PART 6 — FOCUSMATE-INSPIRED TASK PERFORMANCE VISUALIZATION
 * ========================================================================== */
export function TaskPerformanceCard({ defaultTimeframe = 'weekly' }: { defaultTimeframe?: AnalyticsTimeframe }) {
  const { data } = useFoundation();
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>(defaultTimeframe);

  const perf = useMemo(
    () => computeTaskPerformance(data.activities, timeframe),
    [data.activities, timeframe]
  );

  const compPct =
    perf.totalCount > 0 ? Math.round((perf.completedCount / perf.totalCount) * 100) : 0;
  const progPct =
    perf.totalCount > 0 ? Math.round((perf.inProgressCount / perf.totalCount) * 100) : 0;
  const planPct =
    perf.totalCount > 0 ? Math.max(0, 100 - compPct - progPct) : 0;

  return (
    <div className="world-panel p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-base font-semibold world-text">
            Task Performance
          </h3>
          <p className="text-xs world-text-muted">
            Verified completions vs. unfinished plans
          </p>
        </div>
        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
          {(['daily', 'weekly', 'monthly'] as AnalyticsTimeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md capitalize transition-colors ${
                timeframe === tf
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                  : 'world-text-muted'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {perf.totalCount === 0 ? (
        <div className="py-5 px-4 text-center rounded-xl border border-dashed border-[var(--world-border)] bg-[var(--world-surface-soft)]">
          <div className="text-sm font-medium world-text">No data yet</div>
          <p className="text-xs world-text-muted mt-1">
            Add tasks or complete a focus session to track real completion ratios.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-mono font-semibold tabular-nums world-text">
              {perf.completionRatePct !== null ? `${perf.completionRatePct}%` : 'No data yet'}
            </div>
            <div className="text-xs font-mono tabular-nums world-text-muted">
              {perf.completedCount} / {perf.totalCount} verified ·{' '}
              {formatDuration(perf.verifiedMinutes)}
            </div>
          </div>

          {/* Segmented Horizontal Performance Bar */}
          <div
            className="h-3 w-full rounded-full overflow-hidden flex bg-[var(--world-surface-soft)] border border-[var(--world-border)]"
            role="img"
            aria-label={`Task performance: ${perf.completedCount} completed, ${perf.inProgressCount} in progress, ${perf.plannedCount} planned`}
          >
            {compPct > 0 && (
              <div
                style={{ width: `${compPct}%`, backgroundColor: 'var(--accent-sage)' }}
                className="h-full transition-[width] duration-500 ease-out progress-sheen-bar"
              />
            )}
            {progPct > 0 && (
              <div
                style={{ width: `${progPct}%`, backgroundColor: 'var(--accent-earth)' }}
                className="h-full transition-[width] duration-500 ease-out"
              />
            )}
            {planPct > 0 && (
              <div
                style={{ width: `${planPct}%`, backgroundColor: 'var(--accent-secondary-soft)' }}
                className="h-full transition-[width] duration-500 ease-out"
              />
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="world-inset p-2.5">
              <div className="flex items-center gap-1 text-[11px] world-text-muted">
                <Check className="w-3 h-3 text-[var(--accent-sage)]" /> Completed
              </div>
              <div className="mt-1 font-mono font-semibold tabular-nums world-text">
                {perf.completedCount}
              </div>
            </div>
            <div className="world-inset p-2.5">
              <div className="flex items-center gap-1 text-[11px] world-text-muted">
                <Clock className="w-3 h-3 text-[var(--accent-earth)]" /> Started
              </div>
              <div className="mt-1 font-mono font-semibold tabular-nums world-text">
                {perf.inProgressCount}
              </div>
            </div>
            <div className="world-inset p-2.5">
              <div className="flex items-center gap-1 text-[11px] world-text-muted">
                <CircleDashed className="w-3 h-3 text-[var(--accent-secondary)]" /> Planned
              </div>
              <div className="mt-1 font-mono font-semibold tabular-nums world-text">
                {perf.plannedCount}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
