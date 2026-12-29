import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  CircleDashed,
  Clock,
  Flame,
  Info,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Timer,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  ChallengeAuditBucket,
  computeQuestsAndChallengesAudit,
  computeReflectionStreaksAudit,
  computeStudyTimeSummary,
  isSubstantiatedCompletion,
  ReflectionRadarAxis,
} from '../engine/evidenceEngine';
import { EVIDENCE_STATUS_LABELS, EvidenceStatus } from '../types/foundation';
import { createId } from '../db/indexedDb';
import {
  ActivityHeatmapCard,
  SubjectFocusDonutCard,
  WeeklyActivityBarsCard,
} from './AnalyticsVisualizations';
import { ActivityTileDetailDrawer } from './ActivityTile';
import { EmptySanctuary } from './DesignSystem';

function fmtDuration(minutes: number): string {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/* ============================================================================
 * TASTEFUL ASTRONOMICAL & SCHOLARLY DOODLE ORNAMENTS (Small, subtle, clean)
 * ========================================================================== */
function HourglassOrbitDoodle({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle
        cx="18"
        cy="18"
        r="15"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="2.5 3.5"
        opacity="0.55"
      />
      <path
        d="M12.5 10.5H23.5M12.5 25.5H23.5M14 10.5C14 14.5 18 16.5 18 18C18 19.5 14 21.5 14 25.5M22 10.5C22 14.5 18 16.5 18 18C18 19.5 22 21.5 22 25.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="29" cy="9" r="1.6" fill="currentColor" opacity="0.75" />
    </svg>
  );
}

function QuillConstellationDoodle({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M7 26L14 19L20 22L28 11"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="2 3"
        opacity="0.55"
      />
      <circle cx="7" cy="26" r="1.8" fill="currentColor" opacity="0.7" />
      <circle cx="14" cy="19" r="2" fill="currentColor" opacity="0.85" />
      <circle cx="20" cy="22" r="1.6" fill="currentColor" opacity="0.7" />
      <path
        d="M28 7L29.1 10.2L32.3 11.3L29.1 12.4L28 15.6L26.9 12.4L23.7 11.3L26.9 10.2L28 7Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CompassShieldDoodle({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <polygon
        points="18,4 30,11 30,25 18,32 6,25 6,11"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="3 3"
        opacity="0.55"
      />
      <polygon
        points="18,9.5 20.4,15.6 26.5,18 20.4,20.4 18,26.5 15.6,20.4 9.5,18 15.6,15.6"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="18" r="2" fill="currentColor" />
    </svg>
  );
}

/* ============================================================================
 * REUSABLE EVIDENCE-HONEST 6-AXIS INTERACTIVE RADAR SVG
 * ========================================================================== */
export function InteractiveEvidenceRadarSvg({
  axes,
  accentColor,
  hasAnyData,
  selectedAxisId,
  hoveredAxisId,
  onSelectAxis,
  onHoverAxis,
  ariaLabel,
}: {
  axes: ReflectionRadarAxis[];
  accentColor: string;
  hasAnyData: boolean;
  selectedAxisId: string | null;
  hoveredAxisId: string | null;
  onSelectAxis: (id: string) => void;
  onHoverAxis: (id: string | null) => void;
  ariaLabel: string;
}) {
  const cx = 160;
  const cy = 150;
  const maxR = 92;
  const count = axes.length;

  const pointAt = (index: number, ratio: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const polygonPoints = axes
    .map((axis, idx) => {
      const ratio = axis.hasData ? Math.max(0.08, axis.score0to100 / 100) : 0;
      const pt = pointAt(idx, ratio);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const hoveredAxis = hoveredAxisId ? axes.find((a) => a.id === hoveredAxisId) ?? null : null;

  return (
    <div className="flex flex-col items-center justify-center w-full">
      <svg
        viewBox="0 0 320 300"
        className="w-full max-w-[350px] h-auto"
        role="img"
        aria-label={ariaLabel}
      >
        {[0.25, 0.5, 0.75, 1].map((ring) => {
          const pts = axes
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
              opacity={ring === 1 ? 0.75 : 0.45}
            />
          );
        })}

        {axes.map((axis, idx) => {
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

        {hasAnyData && (
          <polygon
            points={polygonPoints}
            fill={accentColor}
            fillOpacity="0.22"
            stroke={accentColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
            className="transition-all duration-300"
          />
        )}

        {axes.map((axis, idx) => {
          const ratio = axis.hasData ? Math.max(0.08, axis.score0to100 / 100) : 0;
          const vertex = pointAt(idx, ratio);
          const labelPos = pointAt(idx, 1.25);
          const isSelected = selectedAxisId === axis.id;
          const isHovered = hoveredAxisId === axis.id;

          return (
            <g
              key={axis.id}
              onClick={() => onSelectAxis(axis.id)}
              onMouseEnter={() => onHoverAxis(axis.id)}
              onMouseLeave={() => onHoverAxis(null)}
              className="cursor-pointer"
            >
              <circle
                cx={vertex.x}
                cy={vertex.y}
                r={isSelected || isHovered ? 6.5 : 4.2}
                fill={axis.hasData ? accentColor : 'var(--world-surface)'}
                stroke={isSelected || isHovered ? 'var(--world-text)' : accentColor}
                strokeWidth={isSelected || isHovered ? 2 : 1.5}
              >
                <title>{`${axis.label}: ${axis.hasData ? `${axis.score0to100}/100 (${axis.rawValueLabel})` : 'No data yet'}`}</title>
              </circle>
              <text
                x={labelPos.x}
                y={labelPos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="text-[10px] font-medium"
                fill={isSelected || isHovered ? 'var(--world-text)' : 'var(--world-text-muted)'}
              >
                {axis.shortLabel}
              </text>
            </g>
          );
        })}

        {!hasAnyData && (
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

      {/* Live Hover Tooltip Strip */}
      <div className="mt-1 min-h-[22px] text-[11px] text-center world-text-muted">
        {hoveredAxis ? (
          <span>
            <strong className="world-text">{hoveredAxis.label}:</strong>{' '}
            <span className="font-mono tabular-nums">
              {hoveredAxis.hasData
                ? `${hoveredAxis.score0to100}/100 · ${hoveredAxis.rawValueLabel}`
                : 'No data yet'}
            </span>
          </span>
        ) : hasAnyData ? (
          <span>Hover or click any vertex to inspect formula &amp; underlying records</span>
        ) : (
          <span>Starts cleanly at 0 until genuine verified records exist</span>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * A. HOME HUB — MY 12 LEARNING HOURS INTERACTIVE VISUAL ANALYTICS SUITE
 * ========================================================================== */
export function HomeLearningHoursDashboard() {
  const {
    data,
    navigateTo,
    saveActivity,
    updateActivityStatus,
    updateMatrixCategory,
    notify,
  } = useFoundation();

  const summary = useMemo(
    () => computeStudyTimeSummary(data.activities, data.settings.matrixCategories),
    [data.activities, data.settings.matrixCategories]
  );

  // Current month vs prior month comparison from 6-month history
  const currentMonthPoint = summary.monthlyHistory[summary.monthlyHistory.length - 1];
  const priorMonthPoint = summary.monthlyHistory[summary.monthlyHistory.length - 2];
  const monthDeltaMins =
    (currentMonthPoint?.completedMinutes ?? 0) - (priorMonthPoint?.completedMinutes ?? 0);
  const maxMonthMins = Math.max(60, ...summary.monthlyHistory.map((m) => m.completedMinutes));

  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const [inspectedMonthKey, setInspectedMonthKey] = useState<string | null>(null);
  const [hoveredMonthKey, setHoveredMonthKey] = useState<string | null>(null);
  const [inspectedSubjectId, setInspectedSubjectId] = useState<string | null>(null);

  // Quick Genuine Study Session Recorder directly on Home Hub
  const [showQuickLog, setShowQuickLog] = useState(false);
  const [logCategoryId, setLogCategoryId] = useState('m02'); // Mathematics Mastery default
  const [logTitle, setLogTitle] = useState('');
  const [logMinutes, setLogMinutes] = useState(30);
  const [logStatus, setLogStatus] = useState<EvidenceStatus>('completed');
  const [logDate, setLogDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [logNote, setLogNote] = useState('');

  const handleQuickLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = data.settings.matrixCategories.find((c) => c.id === logCategoryId);
    const safeMinutes = Math.max(0, Math.min(720, Math.round(Number(logMinutes) || 0)));
    if (isSubstantiatedCompletion(logStatus) && safeMinutes <= 0) {
      notify({
        kind: 'warning',
        title: 'Enter study duration',
        detail: 'Completed sessions require at least 1 genuine minute.',
      });
      return;
    }
    const nowIso = new Date().toISOString();
    await saveActivity(
      {
        categoryId: logCategoryId,
        module: 'focus',
        recordType: 'study_session',
        title: logTitle.trim() || `${cat?.label ?? 'Study'} Session`,
        description:
          logNote.trim() ||
          `${safeMinutes} min ${EVIDENCE_STATUS_LABELS[logStatus].toLowerCase()} study session.`,
        learningOutcome: logNote.trim() || undefined,
        status: logStatus,
        activityDate: logDate,
        durationMinutes: safeMinutes > 0 ? safeMinutes : null,
        subject: cat?.shortLabel,
        evidence: logNote.trim()
          ? [{ id: createId('ev'), type: 'note', summary: logNote.trim(), createdAt: nowIso }]
          : [],
        sourceInfo: { originModule: 'analytics', sourceType: 'user_recorded' },
      },
      `Logged ${safeMinutes}m ${logStatus} session for ${cat?.label ?? logCategoryId} from Home Hub.`
    );
    setLogTitle('');
    setLogNote('');
    setShowQuickLog(false);
  };

  const inspectedMonth = inspectedMonthKey
    ? summary.monthlyHistory.find((m) => m.monthKey === inspectedMonthKey) ?? null
    : null;
  const hoveredMonth = hoveredMonthKey
    ? summary.monthlyHistory.find((m) => m.monthKey === hoveredMonthKey) ?? null
    : null;
  const inspectedMonthRecords = useMemo(() => {
    if (!inspectedMonth) return [];
    const set = new Set(inspectedMonth.recordIds);
    return data.activities.filter((a) => set.has(a.id));
  }, [inspectedMonth, data.activities]);

  const inspectedSubject = inspectedSubjectId
    ? summary.subjectBreakdown.find((s) => s.categoryId === inspectedSubjectId) ?? null
    : null;
  const inspectedSubjectRecords = useMemo(() => {
    if (!inspectedSubject) return [];
    return data.activities.filter((a) => a.categoryId === inspectedSubject.categoryId);
  }, [inspectedSubject, data.activities]);

  const visibleSubjects = useMemo(() => {
    if (showAllSubjects) return summary.subjectBreakdown;
    const withData = summary.subjectBreakdown.filter(
      (s) => s.completedMinutes > 0 || s.plannedCount > 0 || s.inProgressCount > 0
    );
    return withData.length > 0 ? withData : summary.subjectBreakdown.slice(0, 8);
  }, [summary.subjectBreakdown, showAllSubjects]);

  return (
    <section className="space-y-6" aria-label="My 12 Learning Hours Visual Analytics">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--world-border)] flex items-center justify-center shrink-0 mt-0.5"
            style={{ color: 'var(--accent-primary)' }}
          >
            <HourglassOrbitDoodle className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
              Visual Study Analytics · Live Shared Records
            </div>
            <h2 className="font-serif-display text-2xl font-semibold world-text tracking-tight">
              My 12 Learning Hours
            </h2>
            <p className="text-xs world-text-muted mt-0.5 max-w-2xl">
              Interactive subject distribution, W1–W5 weekly bars, 7-day &amp; monthly heatmaps,
              historical comparisons, and user-selectable subject colors synchronized across every
              module.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowQuickLog((prev) => !prev)}
            className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {showQuickLog ? 'Close Session Logger' : 'Log Study Session'}
          </button>
          <button
            type="button"
            onClick={() => navigateTo('learning_hours')}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
          >
            Full Study History <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Quick Study Session Logger */}
      {showQuickLog && (
        <form
          onSubmit={handleQuickLogSubmit}
          className="world-panel p-5 space-y-4 border-[var(--accent-primary)]"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-base font-semibold world-text">
                Record Genuine Study Session
              </h3>
              <p className="text-xs world-text-muted">
                Completed sessions immediately update the Donut, W1–W5 Bars, Heatmap, Subject
                Shares, XP Audit, and 19-Item Matrix. Planned/Started sessions record 0 studied
                minutes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowQuickLog(false)}
              className="p-1.5 rounded-lg world-text-muted hover:text-[var(--world-text)] cursor-pointer"
              aria-label="Close quick logger"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-4 space-y-1">
              <label className="text-[11px] font-medium world-text-muted block">Subject</label>
              <select
                value={logCategoryId}
                onChange={(e) => setLogCategoryId(e.target.value)}
                className="world-input w-full px-3 py-2 text-xs"
              >
                {data.settings.matrixCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {String(c.order).padStart(2, '0')}. {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-3 space-y-1">
              <label className="text-[11px] font-medium world-text-muted block">Session Title</label>
              <input
                type="text"
                value={logTitle}
                onChange={(e) => setLogTitle(e.target.value)}
                placeholder="e.g., Calculus Problem Set"
                className="world-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="lg:col-span-2 space-y-1">
              <label className="text-[11px] font-medium world-text-muted block">Minutes</label>
              <input
                type="number"
                min={0}
                max={720}
                value={logMinutes}
                onChange={(e) => setLogMinutes(Number(e.target.value))}
                className="world-input w-full px-3 py-2 text-xs font-mono tabular-nums"
              />
            </div>
            <div className="lg:col-span-3 space-y-1">
              <label className="text-[11px] font-medium world-text-muted block">Status</label>
              <select
                value={logStatus}
                onChange={(e) => setLogStatus(e.target.value as EvidenceStatus)}
                className="world-input w-full px-3 py-2 text-xs"
              >
                <option value="completed">Completed (Counts time)</option>
                <option value="verified">Verified (Counts + proof)</option>
                <option value="started">Started (0m counted)</option>
                <option value="planned">Planned (0m counted)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] font-medium world-text-muted block">Date</label>
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="world-input w-full px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="sm:col-span-6 space-y-1">
              <label className="text-[11px] font-medium world-text-muted block">
                Evidence / What You Accomplished
              </label>
              <input
                type="text"
                value={logNote}
                onChange={(e) => setLogNote(e.target.value)}
                placeholder="e.g., Solved 12 integration exercises with error review"
                className="world-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end gap-2">
              <button
                type="submit"
                className="world-btn-primary w-full px-4 py-2 text-xs font-medium rounded-xl cursor-pointer"
              >
                Save to Charts
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 5-Metric Summary Bar: Total Hours, Avg/Day, Weekly Comparison, Monthly Comparison, Today 12h Scale */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="world-panel p-4 space-y-1">
          <div className="text-[11px] font-medium world-text-muted">Total Recorded Hours</div>
          <div className="text-xl font-mono font-semibold tabular-nums world-text">
            {summary.hasData ? `${summary.totalCompletedHours} hrs` : '0.0 hrs'}
          </div>
          <div className="text-[11px] world-text-soft font-mono tabular-nums">
            {summary.hasData
              ? `${fmtDuration(summary.totalCompletedMinutes)} · ${summary.completedSessionCount} session(s)`
              : 'No completed sessions yet'}
          </div>
        </div>

        <div className="world-panel p-4 space-y-1">
          <div className="text-[11px] font-medium world-text-muted">Average Time / Day</div>
          <div
            className="text-xl font-mono font-semibold tabular-nums"
            style={{ color: 'var(--accent-secondary)' }}
          >
            {summary.avgMinutesPerActiveDay !== null
              ? fmtDuration(Math.round(summary.avgMinutesPerActiveDay))
              : 'No data yet'}
          </div>
          <div className="text-[11px] world-text-soft font-mono tabular-nums">
            {summary.avgMinutesPerDayLast7 !== null
              ? `7d avg: ${summary.avgMinutesPerDayLast7}m/d · ${summary.activeDayCount} active day(s)`
              : 'Per active verified study day'}
          </div>
        </div>

        <div className="world-panel p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-medium world-text-muted">
            <span>Weekly Comparison</span>
            {summary.weekComparison.deltaMinutes !== 0 &&
              (summary.weekComparison.deltaMinutes > 0 ? (
                <TrendingUp className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
              ))}
          </div>
          <div className="text-xl font-mono font-semibold tabular-nums world-text">
            {summary.weekComparison.currentWeekMinutes > 0
              ? fmtDuration(summary.weekComparison.currentWeekMinutes)
              : '0m'}
          </div>
          <div className="text-[11px] world-text-soft font-mono tabular-nums">
            Prior 7d: {fmtDuration(summary.weekComparison.previousWeekMinutes)}
            {summary.weekComparison.deltaMinutes !== 0
              ? ` (${summary.weekComparison.deltaMinutes > 0 ? '+' : ''}${summary.weekComparison.deltaMinutes}m)`
              : ''}
          </div>
        </div>

        <div className="world-panel p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-medium world-text-muted">
            <span>Monthly Comparison</span>
            {monthDeltaMins !== 0 &&
              (monthDeltaMins > 0 ? (
                <TrendingUp className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
              ))}
          </div>
          <div className="text-xl font-mono font-semibold tabular-nums world-text">
            {currentMonthPoint && currentMonthPoint.completedMinutes > 0
              ? `${currentMonthPoint.completedHours}h`
              : '0.0h'}
          </div>
          <div className="text-[11px] world-text-soft font-mono tabular-nums">
            {priorMonthPoint?.shortLabel ?? 'Prior'}: {priorMonthPoint?.completedHours ?? 0}h
            {monthDeltaMins !== 0 ? ` (${monthDeltaMins > 0 ? '+' : ''}${monthDeltaMins}m)` : ''}
          </div>
        </div>

        <div className="world-panel p-4 space-y-1.5 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-[11px] font-medium world-text-muted">
            <span>Today · 12h Scale</span>
            <span className="font-mono tabular-nums">{summary.todayTargetPct}%</span>
          </div>
          <div
            className="text-xl font-mono font-semibold tabular-nums"
            style={{ color: 'var(--accent-primary)' }}
          >
            {fmtDuration(summary.todayCompletedMinutes)} / 12h
          </div>
          <div className="h-1.5 w-full rounded-full bg-[var(--world-surface-soft)] overflow-hidden border border-[var(--world-border)]">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{
                width: `${summary.todayTargetPct}%`,
                backgroundColor: 'var(--accent-primary)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Primary Charts Row: Subject Distribution Donut + Weekly W1–W5 Segmented Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5">
          <SubjectFocusDonutCard
            defaultTimeframe="monthly"
            onOpenFocus={() => navigateTo('focus_matrix', { focusAnchor: 'timer' })}
            allowInlineColorEdit
          />
        </div>
        <div className="lg:col-span-7">
          <WeeklyActivityBarsCard />
        </div>
      </div>

      {/* Secondary Charts Row: 7-Day & Monthly Calendar Heatmap + 6-Month Historical Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7">
          <ActivityHeatmapCard defaultMode="month" />
        </div>

        <div className="lg:col-span-5 world-panel p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif-display text-lg font-semibold world-text">
                6-Month Historical Comparison
              </h3>
              <span className="text-[11px] font-mono tabular-nums world-text-soft">
                30d avg:{' '}
                {summary.avgMinutesPerDayLast30 !== null
                  ? `${summary.avgMinutesPerDayLast30}m/d`
                  : 'No data'}
              </span>
            </div>
            <p className="text-xs world-text-muted">
              Verified study hours across the last 6 calendar months · Hover or click any month
            </p>
          </div>

          {/* Live Hover Tooltip Bar */}
          <div className="min-h-[30px] px-3 py-1.5 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] flex items-center justify-between gap-2 text-xs">
            {hoveredMonth ? (
              <>
                <span className="font-medium world-text">{hoveredMonth.label}</span>
                <span className="font-mono tabular-nums world-text-muted text-[11px]">
                  {fmtDuration(hoveredMonth.completedMinutes)} ({hoveredMonth.completedHours}h) ·{' '}
                  {hoveredMonth.sessionCount} completed
                  {hoveredMonth.plannedCount > 0 ? ` · ${hoveredMonth.plannedCount} planned` : ''}
                </span>
              </>
            ) : (
              <span className="text-[11px] world-text-muted">
                No historical data is invented — empty months stay cleanly at 0h.
              </span>
            )}
          </div>

          <div className="grid grid-cols-6 gap-2 items-end pt-2 min-h-[190px]">
            {summary.monthlyHistory.map((m) => {
              const barPct =
                m.completedMinutes > 0
                  ? Math.max(10, Math.round((m.completedMinutes / maxMonthMins) * 100))
                  : 0;
              const isSelected = inspectedMonthKey === m.monthKey;
              return (
                <button
                  key={m.monthKey}
                  type="button"
                  onMouseEnter={() => setHoveredMonthKey(m.monthKey)}
                  onMouseLeave={() => setHoveredMonthKey(null)}
                  onClick={() => setInspectedMonthKey(isSelected ? null : m.monthKey)}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  <span className="text-[11px] font-mono tabular-nums world-text font-medium">
                    {m.completedMinutes > 0 ? `${m.completedHours}h` : '0h'}
                  </span>
                  <div className="w-full h-24 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] flex items-end overflow-hidden p-1">
                    {barPct > 0 && (
                      <div
                        className="w-full rounded-md transition-[height] duration-500"
                        style={{
                          height: `${barPct}%`,
                          backgroundColor: 'var(--accent-primary)',
                        }}
                      />
                    )}
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-medium world-text">{m.shortLabel}</div>
                    <div className="text-[10px] font-mono world-text-soft">{m.sessionCount}✓</div>
                  </div>
                </button>
              );
            })}
          </div>

          {inspectedMonth && (
            <ActivityTileDetailDrawer
              heading={`${inspectedMonth.label} — Verified Study Sessions`}
              subtitle={`${fmtDuration(inspectedMonth.completedMinutes)} across ${inspectedMonth.sessionCount} completed record(s)`}
              records={inspectedMonthRecords}
              categories={data.settings.matrixCategories}
              onClose={() => setInspectedMonthKey(null)}
              onStatusChange={(id, status) => updateActivityStatus(id, status)}
            />
          )}
        </div>
      </div>

      {/* Subject-Specific Hours, Percentages & User-Selectable Subject Colors */}
      <div className="world-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-lg font-semibold world-text">
              Subject Hours, Percentages &amp; Color Selector
            </h3>
            <p className="text-xs world-text-muted mt-0.5">
              Pick a custom color for Mathematics, English, SAT, IELTS/DET, Essays, Textbooks,
              Universities, Scholarships, Business, Projects, Observatory, or Lab — every chart
              updates live.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllSubjects((prev) => !prev)}
            className="world-btn-soft px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
          >
            {showAllSubjects
              ? 'Show Compact View'
              : `Show All ${summary.subjectBreakdown.length} Subjects`}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {visibleSubjects.map((row) => (
            <div
              key={row.categoryId}
              className="world-inset p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <label
                    className="shrink-0 cursor-pointer flex items-center"
                    title={`Select custom color for ${row.label}`}
                  >
                    <input
                      type="color"
                      aria-label={`Color selector for ${row.label}`}
                      value={row.color}
                      onChange={(e) => {
                        const cat = data.settings.matrixCategories.find(
                          (c) => c.id === row.categoryId
                        );
                        if (cat) updateMatrixCategory({ ...cat, color: e.target.value });
                      }}
                      className="w-5 h-5 rounded border border-[var(--world-border)] cursor-pointer bg-transparent p-0"
                    />
                  </label>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold world-text truncate">{row.label}</div>
                    <div className="text-[10px] world-text-soft">
                      {row.domain} · {row.sessionCount} done
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-xs font-semibold world-text">
                    {row.completedMinutes > 0 ? `${row.completedHours}h` : '0.0h'}
                  </div>
                  <div className="text-[10px] world-text-soft">{row.pctOfTotal}%</div>
                </div>
              </div>

              <div className="h-1.5 w-full rounded-full bg-[var(--world-surface)] overflow-hidden border border-[var(--world-border)]">
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${row.pctOfTotal > 0 ? Math.max(4, row.pctOfTotal) : 0}%`,
                    backgroundColor: row.color,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setInspectedSubjectId(
                      inspectedSubjectId === row.categoryId ? null : row.categoryId
                    )
                  }
                  className="world-text-muted hover:text-[var(--world-text)] cursor-pointer"
                >
                  Records
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setLogCategoryId(row.categoryId);
                      setShowQuickLog(true);
                    }}
                    className="world-text-muted hover:text-[var(--world-text)] cursor-pointer"
                  >
                    + Log
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo('focus_matrix', {
                        focusAnchor: 'timer',
                        focusCategoryId: row.categoryId,
                      })
                    }
                    className="inline-flex items-center gap-1 font-medium cursor-pointer"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <Timer className="w-3 h-3" /> Focus
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {inspectedSubject && (
          <ActivityTileDetailDrawer
            heading={`${inspectedSubject.label} — Recorded Sessions`}
            subtitle={`${fmtDuration(inspectedSubject.completedMinutes)} (${inspectedSubject.pctOfTotal}% of total study time)`}
            records={inspectedSubjectRecords}
            categories={data.settings.matrixCategories}
            onClose={() => setInspectedSubjectId(null)}
            onStatusChange={(id, status) => updateActivityStatus(id, status)}
          />
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * B. HOME HUB — PERSONAL REFLECTION STREAKS & XP AUDIT DASHBOARD
 * ========================================================================== */
export function ReflectionStreaksXpDashboard() {
  const { data, navigateTo } = useFoundation();
  const [selectedAxisId, setSelectedAxisId] = useState<string | null>(null);
  const [hoveredAxisId, setHoveredAxisId] = useState<string | null>(null);
  const [hoveredWeekIdx, setHoveredWeekIdx] = useState<number | null>(null);

  const audit = useMemo(
    () =>
      computeReflectionStreaksAudit({
        activities: data.activities,
        journals: data.journals,
      }),
    [data.activities, data.journals]
  );

  const selectedAxis =
    audit.radarAxes.find((a) => a.id === selectedAxisId) ?? audit.radarAxes[0] ?? null;

  const refTotal = audit.reflectionCounts.total;
  const refCompPct =
    refTotal > 0 ? Math.round((audit.reflectionCounts.completed / refTotal) * 100) : 0;
  const refProgPct =
    refTotal > 0 ? Math.round((audit.reflectionCounts.inProgress / refTotal) * 100) : 0;
  const refPlanPct = refTotal > 0 ? Math.max(0, 100 - refCompPct - refProgPct) : 0;

  return (
    <section className="world-panel p-6 space-y-6" aria-label="Personal Reflection Streaks and XP Audit">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl bg-[var(--accent-sage-soft)] border border-[var(--world-border)] flex items-center justify-center shrink-0 mt-0.5"
            style={{ color: 'var(--accent-sage)' }}
          >
            <QuillConstellationDoodle className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium" style={{ color: 'var(--accent-sage)' }}>
              Honest Self-Audit · Rule-Based XP &amp; Consistency
            </div>
            <h2 className="font-serif-display text-2xl font-semibold world-text tracking-tight">
              Personal Reflection, Streaks &amp; XP Audit
            </h2>
            <p className="text-xs world-text-muted mt-0.5 max-w-2xl">
              Radar of reflection &amp; consistency dimensions, transparent XP earned toward your
              next level, daily &amp; weekly rhythm, and completed vs. incomplete reflection
              history.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('journals_library', { journalSection: 'student_personal' })}
          className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Write Reflection
        </button>
      </div>

      {/* Main Grid: Radar Chart (Left) + XP Level & Consistency Visuals (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 6-Axis Reflection & Learning Radar */}
        <div className="lg:col-span-5 world-inset p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold world-text">Reflection &amp; Consistency Radar</span>
            <span className="font-mono tabular-nums world-text-soft">
              {audit.activeAxesCount}/6 active
            </span>
          </div>

          <InteractiveEvidenceRadarSvg
            axes={audit.radarAxes}
            accentColor="var(--accent-sage)"
            hasAnyData={audit.radarAxes.some((a) => a.hasData)}
            selectedAxisId={selectedAxis?.id ?? null}
            hoveredAxisId={hoveredAxisId}
            onSelectAxis={setSelectedAxisId}
            onHoverAxis={setHoveredAxisId}
            ariaLabel="Personal reflection and learning consistency radar chart"
          />

          {selectedAxis && (
            <div className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold world-text flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                  {selectedAxis.label}
                </span>
                <span className="font-mono tabular-nums font-semibold world-text">
                  {selectedAxis.hasData ? `${selectedAxis.score0to100}/100` : 'No data yet'}
                </span>
              </div>
              <div className="text-[11px] world-text-muted">{selectedAxis.rawValueLabel}</div>
              <div className="text-[10px] font-mono world-text-soft">
                Formula: {selectedAxis.formula} · Window: {selectedAxis.dateRange}
              </div>
            </div>
          )}
        </div>

        {/* Right: XP & Level Audit + Daily/Weekly Consistency + Completed vs Incomplete Reflections */}
        <div className="lg:col-span-7 space-y-5">
          {/* Actual XP, Level & XP Required for Next Level */}
          <div className="world-inset p-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-xs world-text-muted">Actual Verified XP &amp; Level</div>
                <div className="flex items-baseline gap-2.5 mt-0.5">
                  <span
                    className="text-2xl font-mono font-semibold tabular-nums"
                    style={{ color: 'var(--accent-earth)' }}
                  >
                    {audit.levelInfo.totalXp} XP
                  </span>
                  <span className="text-sm font-medium world-text">
                    {audit.levelInfo.levelLabel}
                  </span>
                </div>
              </div>
              <div className="text-right text-xs font-mono tabular-nums">
                <div className="world-text font-medium">
                  {audit.levelInfo.xpToNextLevel} XP needed for {audit.levelInfo.nextLevelLabel}
                </div>
                <div className="text-[11px] world-text-soft">
                  Streak: {audit.currentStreakDays}d active · Best: {audit.longestStreakDays}d
                </div>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[var(--world-surface)] border border-[var(--world-border)] overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-out"
                style={{
                  width: `${audit.levelInfo.progressPct}%`,
                  background:
                    'linear-gradient(90deg, var(--accent-earth) 0%, var(--accent-primary) 55%, var(--accent-sage) 100%)',
                }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums pt-1">
              <div className="p-2 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)]">
                <div className="world-text-soft font-sans">Timed Study</div>
                <div className="font-semibold world-text mt-0.5">
                  +{audit.xpBreakdown.timedStudyXp} XP
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)]">
                <div className="world-text-soft font-sans">Deliverables</div>
                <div className="font-semibold world-text mt-0.5">
                  +{audit.xpBreakdown.deliverableXp} XP
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)]">
                <div className="world-text-soft font-sans">Verified Bonus</div>
                <div className="font-semibold text-[var(--accent-sage)] mt-0.5">
                  +{audit.xpBreakdown.verificationBonusXp} XP
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)]">
                <div className="world-text-soft font-sans">Unfinished (0 XP)</div>
                <div className="font-semibold world-text-muted mt-0.5">
                  {audit.xpBreakdown.zeroXpUnfinishedCount} item(s)
                </div>
              </div>
            </div>
          </div>

          {/* Daily (7d) & Weekly (4w) Consistency Visuals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="world-inset p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold world-text flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
                  Daily Consistency (7 Days)
                </span>
                <span className="font-mono tabular-nums text-[11px] world-text-soft">
                  {audit.dailyConsistency7d.filter((d) => d.hasCompletedStudy).length}/7 active
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {audit.dailyConsistency7d.map((day) => (
                  <div
                    key={day.date}
                    title={`${day.date} (${day.weekday}): ${
                      day.completedMinutes > 0
                        ? fmtDuration(day.completedMinutes)
                        : day.hasCompletedStudy
                        ? 'Completed activity'
                        : 'No completed activity'
                    }${day.hasCompletedReflection ? ' · Reflection logged' : ''} · +${day.xpEarned} XP`}
                    className="flex flex-col items-center gap-1"
                  >
                    <div
                      className={`w-full aspect-square rounded-lg border flex items-center justify-center text-[10px] font-mono transition-colors ${
                        day.hasCompletedReflection
                          ? 'border-[var(--accent-sage)] text-[var(--accent-primary-text)]'
                          : day.hasCompletedStudy
                          ? 'border-[var(--accent-primary)] text-[var(--world-text)]'
                          : 'border-dashed border-[var(--world-border)] bg-[var(--world-surface)] world-text-soft'
                      }`}
                      style={{
                        backgroundColor: day.hasCompletedReflection
                          ? 'var(--accent-sage)'
                          : day.hasCompletedStudy
                          ? 'var(--accent-primary-soft)'
                          : undefined,
                      }}
                    >
                      {day.hasCompletedReflection ? (
                        <Check className="w-3 h-3" />
                      ) : day.hasCompletedStudy ? (
                        '✓'
                      ) : (
                        '·'
                      )}
                    </div>
                    <span className="text-[10px] world-text-soft">{day.weekday.slice(0, 2)}</span>
                  </div>
                ))}
              </div>
              <div className="text-[10px] world-text-soft">
                Solid green = reflection + study · Tinted = verified study · Dashed = rest day
              </div>
            </div>

            <div className="world-inset p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold world-text">Weekly Consistency (4 Weeks)</span>
                <span className="font-mono tabular-nums text-[11px] world-text-soft">
                  {hoveredWeekIdx !== null
                    ? `${audit.weeklyConsistency4w[hoveredWeekIdx].activeStudyDays}/7d · +${audit.weeklyConsistency4w[hoveredWeekIdx].xpEarned} XP`
                    : 'Active days / 7'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 items-end h-20 pt-1">
                {audit.weeklyConsistency4w.map((wk, idx) => {
                  const pct = Math.round((wk.activeStudyDays / 7) * 100);
                  return (
                    <div
                      key={wk.label}
                      onMouseEnter={() => setHoveredWeekIdx(idx)}
                      onMouseLeave={() => setHoveredWeekIdx(null)}
                      title={`${wk.startDate} to ${wk.endDate}: ${wk.activeStudyDays}/7 active days, ${wk.reflectionCount} reflection(s), ${fmtDuration(wk.completedMinutes)}, +${wk.xpEarned} XP`}
                      className="flex flex-col items-center gap-1 h-full justify-end"
                    >
                      <span className="text-[10px] font-mono tabular-nums world-text-muted">
                        {wk.activeStudyDays}/7
                      </span>
                      <div className="w-full h-12 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] flex items-end p-0.5 overflow-hidden">
                        {pct > 0 && (
                          <div
                            className="w-full rounded-sm transition-[height] duration-500"
                            style={{
                              height: `${Math.max(14, pct)}%`,
                              backgroundColor: 'var(--accent-sage)',
                            }}
                          />
                        )}
                      </div>
                      <span className="text-[10px] world-text-soft whitespace-nowrap">
                        {wk.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Completed vs Incomplete Reflections */}
          <div className="world-inset p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold world-text">
                Completed vs. Incomplete Reflections
              </span>
              <span className="font-mono tabular-nums world-text-muted">
                {audit.reflectionCounts.completionRatePct !== null
                  ? `${audit.reflectionCounts.completionRatePct}% completed (${audit.reflectionCounts.completed}/${refTotal})`
                  : 'No reflections logged yet'}
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[var(--world-surface)] border border-[var(--world-border)] overflow-hidden flex">
              {refCompPct > 0 && (
                <div
                  style={{ width: `${refCompPct}%`, backgroundColor: 'var(--accent-sage)' }}
                  className="h-full transition-[width] duration-500"
                />
              )}
              {refProgPct > 0 && (
                <div
                  style={{ width: `${refProgPct}%`, backgroundColor: 'var(--accent-earth)' }}
                  className="h-full transition-[width] duration-500"
                />
              )}
              {refPlanPct > 0 && (
                <div
                  style={{ width: `${refPlanPct}%`, backgroundColor: 'var(--accent-secondary-soft)' }}
                  className="h-full transition-[width] duration-500"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] world-text-muted font-mono tabular-nums">
              <span>
                Completed:{' '}
                <strong className="world-text">{audit.reflectionCounts.completed}</strong>
              </span>
              <span>
                In Progress / Attempted:{' '}
                <strong className="world-text">{audit.reflectionCounts.inProgress}</strong>
              </span>
              <span>
                Planned (Incomplete):{' '}
                <strong className="world-text">{audit.reflectionCounts.planned}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Reflection History Feed */}
      <div className="space-y-3 pt-2 border-t border-[var(--world-border)]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold world-text">Reflection History</h3>
          <button
            type="button"
            onClick={() => navigateTo('journals_library', { journalSection: 'student_personal' })}
            className="text-xs font-medium hover:underline cursor-pointer inline-flex items-center gap-1"
            style={{ color: 'var(--accent-sage)' }}
          >
            Open Personal Journal <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {audit.history.length === 0 ? (
          <EmptySanctuary
            title="No personal reflections recorded yet"
            description="Write your first honest daily reflection or missed-task audit in your Student Personal Journal to activate your Reflection Radar and consistency history."
            actionLabel="Write First Reflection"
            onAction={() => navigateTo('journals_library', { journalSection: 'student_personal' })}
          />
        ) : (
          <div className="divide-y divide-[var(--world-border)]">
            {audit.history.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold world-text">{item.title}</span>
                    <span aria-hidden="true" className="world-text-soft">·</span>
                    <span className="font-mono tabular-nums world-text-soft">{item.date}</span>
                    <span aria-hidden="true" className="world-text-soft">·</span>
                    <span
                      className="font-medium"
                      style={{
                        color: item.isCompleted ? 'var(--accent-sage)' : 'var(--accent-earth)',
                      }}
                    >
                      {EVIDENCE_STATUS_LABELS[item.status]}
                    </span>
                  </div>
                  <p className="world-text-muted line-clamp-2">{item.summary}</p>
                  {item.keyLearning && (
                    <div className="text-[11px] world-text-soft">
                      Key learning: {item.keyLearning}
                    </div>
                  )}
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div style={{ color: 'var(--accent-earth)' }}>
                    {item.xpAwarded > 0 ? `+${item.xpAwarded} XP` : '0 XP'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * C. HOME HUB — COMPLETED QUESTS & VERIFIED CHALLENGES DASHBOARD
 * ========================================================================== */
const CHALLENGE_FILTERS: { key: 'all' | ChallengeAuditBucket; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'completed_verified', label: 'Verified' },
  { key: 'completed_unverified', label: 'Unverified' },
  { key: 'attempted', label: 'Attempted' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'planned', label: 'Planned' },
];

export function QuestsVerifiedChallengesDashboard() {
  const { data, navigateTo } = useFoundation();
  const [selectedAxisId, setSelectedAxisId] = useState<string | null>(null);
  const [hoveredAxisId, setHoveredAxisId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | ChallengeAuditBucket>('all');
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null);
  const [hoveredHistIdx, setHoveredHistIdx] = useState<number | null>(null);

  const report = useMemo(
    () =>
      computeQuestsAndChallengesAudit({
        activities: data.activities,
        categories: data.settings.matrixCategories,
        essays: data.essays,
        journals: data.journals,
        extracurriculars: data.extracurriculars,
        universityNotes: data.universityNotes,
      }),
    [
      data.activities,
      data.settings.matrixCategories,
      data.essays,
      data.journals,
      data.extracurriculars,
      data.universityNotes,
    ]
  );

  const selectedAxis =
    report.radarAxes.find((a) => a.id === selectedAxisId) ?? report.radarAxes[0] ?? null;

  const filteredRecords = useMemo(() => {
    if (statusFilter === 'all') return report.records;
    return report.records.filter((r) => r.bucket === statusFilter);
  }, [report.records, statusFilter]);

  const maxHistVerified = Math.max(
    1,
    ...report.historicalPerformance.map((p) => p.verifiedCount)
  );
  const hoveredHistPoint =
    hoveredHistIdx !== null ? report.historicalPerformance[hoveredHistIdx] ?? null : null;

  const bucketMeta = (bucket: ChallengeAuditBucket) => {
    switch (bucket) {
      case 'completed_verified':
        return { label: 'Verified Completion', color: 'var(--accent-sage)', Icon: ShieldCheck };
      case 'completed_unverified':
        return { label: 'Completed (Unverified)', color: 'var(--accent-earth)', Icon: ShieldAlert };
      case 'attempted':
        return { label: 'Attempted', color: 'var(--accent-secondary)', Icon: Clock };
      case 'in_progress':
        return { label: 'In Progress', color: 'var(--accent-sky)', Icon: Clock };
      case 'planned':
        return { label: 'Planned', color: 'var(--world-text-soft)', Icon: CircleDashed };
    }
  };

  return (
    <section className="world-panel p-6 space-y-6" aria-label="Completed Quests and Verified Challenges">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--world-border)] flex items-center justify-center shrink-0 mt-0.5"
            style={{ color: 'var(--accent-secondary)' }}
          >
            <CompassShieldDoodle className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-medium" style={{ color: 'var(--accent-secondary)' }}>
              Demonstrated Skills · Proof-Backed Achievements
            </div>
            <h2 className="font-serif-display text-2xl font-semibold world-text tracking-tight">
              Completed Quests &amp; Verified Challenges
            </h2>
            <p className="text-xs world-text-muted mt-0.5 max-w-2xl">
              Radar of demonstrated skills, honest split across verified, unverified, attempted,
              and in-progress challenges, historical performance trend, and supporting evidence for
              every completion.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('journals_library', { journalSection: 'completion_records' })}
          className="world-btn-soft inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer shrink-0"
        >
          <Award className="w-3.5 h-3.5" />
          Completion Archive
        </button>
      </div>

      {/* Main Grid: Demonstrated Skills Radar (Left) + Status Distribution & Historical Trend (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 world-inset p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold world-text">Demonstrated Skills Radar</span>
            <span className="font-mono tabular-nums world-text-soft">
              {report.activeAxesCount}/6 evidenced
            </span>
          </div>

          <InteractiveEvidenceRadarSvg
            axes={report.radarAxes}
            accentColor="var(--accent-secondary)"
            hasAnyData={report.radarAxes.some((a) => a.hasData)}
            selectedAxisId={selectedAxis?.id ?? null}
            hoveredAxisId={hoveredAxisId}
            onSelectAxis={setSelectedAxisId}
            onHoverAxis={setHoveredAxisId}
            ariaLabel="Demonstrated skills and completed challenges radar chart"
          />

          {selectedAxis && (
            <div className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold world-text flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                  {selectedAxis.label}
                </span>
                <span className="font-mono tabular-nums font-semibold world-text">
                  {selectedAxis.hasData ? `${selectedAxis.score0to100}/100` : 'No data yet'}
                </span>
              </div>
              <div className="text-[11px] world-text-muted">{selectedAxis.rawValueLabel}</div>
              <div className="text-[10px] font-mono world-text-soft">
                Formula: {selectedAxis.formula}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-5">
          {/* Status Distribution Counters (Clickable to filter) */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {(
              [
                {
                  key: 'completed_verified',
                  label: 'Verified',
                  count: report.counts.completedVerified,
                  color: 'var(--accent-sage)',
                },
                {
                  key: 'completed_unverified',
                  label: 'Unverified',
                  count: report.counts.completedUnverified,
                  color: 'var(--accent-earth)',
                },
                {
                  key: 'attempted',
                  label: 'Attempted',
                  count: report.counts.attempted,
                  color: 'var(--accent-secondary)',
                },
                {
                  key: 'in_progress',
                  label: 'In Progress',
                  count: report.counts.inProgress,
                  color: 'var(--accent-sky)',
                },
                {
                  key: 'planned',
                  label: 'Planned',
                  count: report.counts.planned,
                  color: 'var(--world-text-soft)',
                },
              ] as { key: ChallengeAuditBucket; label: string; count: number; color: string }[]
            ).map((item) => {
              const active = statusFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setStatusFilter(active ? 'all' : item.key)}
                  className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  <div className="text-[11px] world-text-muted truncate">{item.label}</div>
                  <div
                    className="mt-1 text-xl font-mono font-semibold tabular-nums"
                    style={{ color: item.color }}
                  >
                    {item.count}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Historical Performance Visualization */}
          <div className="world-inset p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold world-text">Historical Performance Over Time</span>
              <span className="font-mono tabular-nums text-[11px] world-text-muted">
                {hoveredHistPoint
                  ? `${hoveredHistPoint.date}: ${hoveredHistPoint.verifiedCount} verified · ${
                      hoveredHistPoint.avgAccuracyPct !== null
                        ? `${hoveredHistPoint.avgAccuracyPct}% accuracy`
                        : `+${hoveredHistPoint.xpEarned} XP`
                    }`
                  : report.historicalPerformance.length > 0
                  ? `${report.historicalPerformance.length} active performance date(s)`
                  : 'No historical performance yet'}
              </span>
            </div>

            {report.historicalPerformance.length === 0 ? (
              <div className="py-6 px-4 text-center rounded-xl border border-dashed border-[var(--world-border)] bg-[var(--world-surface)]">
                <div className="text-xs font-medium world-text">No performance history yet</div>
                <p className="text-[11px] world-text-muted mt-1">
                  Complete a scored assessment, focus quest, or verified challenge to chart real
                  historical performance.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div
                  className="grid gap-2 items-end h-28 pt-2"
                  style={{
                    gridTemplateColumns: `repeat(${report.historicalPerformance.length}, minmax(0, 1fr))`,
                  }}
                >
                  {report.historicalPerformance.map((pt, idx) => {
                    const barHeightPct = Math.max(
                      16,
                      Math.round((pt.verifiedCount / maxHistVerified) * 100)
                    );
                    return (
                      <div
                        key={pt.date}
                        onMouseEnter={() => setHoveredHistIdx(idx)}
                        onMouseLeave={() => setHoveredHistIdx(null)}
                        title={`${pt.date}: ${pt.verifiedCount} verified completion(s), +${pt.xpEarned} XP${
                          pt.avgAccuracyPct !== null ? `, ${pt.avgAccuracyPct}% assessment avg` : ''
                        }`}
                        className="flex flex-col items-center gap-1 h-full justify-end"
                      >
                        <span className="text-[10px] font-mono tabular-nums world-text-muted">
                          {pt.avgAccuracyPct !== null ? `${pt.avgAccuracyPct}%` : `${pt.verifiedCount}✓`}
                        </span>
                        <div className="w-full max-w-[36px] h-16 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] flex items-end p-0.5 overflow-hidden">
                          <div
                            className="w-full rounded-sm transition-[height] duration-500"
                            style={{
                              height: `${barHeightPct}%`,
                              backgroundColor:
                                pt.avgAccuracyPct !== null
                                  ? 'var(--accent-secondary)'
                                  : 'var(--accent-sage)',
                            }}
                          />
                        </div>
                        <span className="text-[10px] font-mono world-text-soft">{pt.label}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="text-[10px] world-text-soft">
                  Purple bars include scored assessment accuracy · Green bars show verified quest &amp; milestone completions
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Evidence Supporting Every Completion — Filterable Challenge Ledger */}
      <div className="space-y-3 pt-2 border-t border-[var(--world-border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold world-text">
              Supporting Evidence &amp; Challenge Audit ({filteredRecords.length})
            </h3>
            <p className="text-[11px] world-text-muted">
              Click any item to inspect exact proof attached (timer logs, assessment scores, notes,
              or links)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-0.5 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
            {CHALLENGE_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatusFilter(f.key)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === f.key
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                    : 'world-text-muted hover:text-[var(--world-text)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <EmptySanctuary
            title="No challenges or completions match this view yet"
            description="Complete a Learning Academy quiz, timed Focus session, Essay revision, Observatory log, or Completion Record to populate evidence-backed challenges."
            actionLabel="Open Learning Academy"
            onAction={() => navigateTo('learning_intelligence')}
          />
        ) : (
          <div className="divide-y divide-[var(--world-border)]">
            {filteredRecords.slice(0, 8).map((rec) => {
              const meta = bucketMeta(rec.bucket);
              const Icon = meta.Icon;
              const isExpanded = expandedRecordId === rec.id;
              return (
                <div key={rec.id} className="py-3 space-y-2 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedRecordId(isExpanded ? null : rec.id)}
                      className="text-left flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0 mt-1"
                        style={{ backgroundColor: rec.categoryColor }}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold world-text truncate">{rec.title}</div>
                        <div className="text-[11px] world-text-muted flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span>{rec.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{rec.date}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className="inline-flex items-center gap-1 font-medium"
                            style={{ color: meta.color }}
                          >
                            <Icon className="w-3 h-3" />
                            {meta.label}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {rec.evidenceItems.length} evidence item
                            {rec.evidenceItems.length === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-3 font-mono tabular-nums shrink-0 pl-5 sm:pl-0">
                      {rec.scorePct !== null && (
                        <span className="font-semibold" style={{ color: 'var(--accent-secondary)' }}>
                          {rec.scorePct}%
                        </span>
                      )}
                      <span className="world-text-soft">
                        {rec.durationMinutes ? fmtDuration(rec.durationMinutes) : '—'}
                      </span>
                      <span style={{ color: 'var(--accent-earth)' }}>
                        {rec.xpAwarded > 0 ? `+${rec.xpAwarded} XP` : '0 XP'}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigateTo(rec.targetSection)}
                        className="font-sans text-[11px] font-medium hover:underline cursor-pointer"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        Open →
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="ml-5 p-3 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] space-y-1.5 text-[11px]">
                      <div className="font-medium world-text">
                        Supporting Evidence ({rec.evidenceItems.length}) · Status:{' '}
                        {EVIDENCE_STATUS_LABELS[rec.status]}
                      </div>
                      {rec.evidenceItems.length === 0 ? (
                        <div className="world-text-muted">
                          No evidence note, timer log, link, or assessment score attached yet. Open
                          the linked workspace to attach supporting proof.
                        </div>
                      ) : (
                        <ul className="space-y-1">
                          {rec.evidenceItems.map((ev, idx) => (
                            <li key={idx} className="flex items-start gap-1.5 world-text-muted">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0 mt-0.5" />
                              <span>
                                <strong className="world-text capitalize">
                                  {ev.type.replace(/_/g, ' ')}:
                                </strong>{' '}
                                {ev.summary}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
