import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  HelpCircle,
  MinusCircle,
  ShieldAlert,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  ActivityRecord,
  ChanceMeActionTarget,
  ChanceMeSectionStatus,
  SavedUniversityReadinessReport,
  StudentAcademicProfile,
} from '../../types/foundation';
import { CHANCE_ME_STATUS_META } from '../../engine/chanceMeReportEngine';
import { buildPersonalAcademicAssessment } from '../../engine/gpaEngine';
import { EvidenceTypeInlineLabel } from '../profile/GpaCalculatorPanel';

export function ChanceMeStatusBadge({ status }: { status: ChanceMeSectionStatus }) {
  const meta = CHANCE_ME_STATUS_META[status];
  const Icon =
    status === 'Satisfied'
      ? CheckCircle2
      : status === 'Unverified'
      ? ShieldAlert
      : status === 'Partially satisfied'
      ? Clock
      : status === 'Missing'
      ? XCircle
      : status === 'Not applicable'
      ? MinusCircle
      : HelpCircle;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${meta.toneClass}`}
      title={meta.description}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {status}
    </span>
  );
}

const STATUS_ORDER: ChanceMeSectionStatus[] = [
  'Satisfied',
  'Unverified',
  'Partially satisfied',
  'Missing',
  'Not applicable',
  'Not published by the university',
];

interface Props {
  report: SavedUniversityReadinessReport;
  savedReportsForUniversity: SavedUniversityReadinessReport[];
  studentProfile: StudentAcademicProfile;
  activities: ActivityRecord[];
  onTriggerAction: (target: ChanceMeActionTarget) => void;
}

export function ReadinessReportVisuals({
  report,
  savedReportsForUniversity,
  studentProfile,
  activities,
  onTriggerAction,
}: Props) {
  const [hoveredRadarKey, setHoveredRadarKey] = useState<string | null>(null);

  const totalCoreSections = 9;
  const maxEvidenceCount = Math.max(
    1,
    report.evidenceCounts.officially_verified,
    report.evidenceCounts.uploaded_unverified,
    report.evidenceCounts.self_entered,
    report.evidenceCounts.practice_assessment
  );

  // Historical performance series: prefer saved reports for this university (>=2), else comparable practice assessments (>=2)
  const academicEval = useMemo(
    () => buildPersonalAcademicAssessment(studentProfile, activities),
    [studentProfile, activities]
  );

  const historicalSeries = useMemo(() => {
    const uniSnapshots = [...savedReportsForUniversity].sort((a, b) =>
      a.updatedAt.localeCompare(b.updatedAt)
    );
    if (uniSnapshots.length >= 2) {
      return {
        mode: 'saved_reports' as const,
        caption: `Measures verified requirement completion (%) across ${uniSnapshots.length} saved readiness reports for ${report.universityName} over time.`,
        points: uniSnapshots.map((r) => ({
          id: r.id,
          label: r.updatedAt.slice(5, 10),
          detail: `${r.readinessVerifiedCount}/${r.readinessApplicableCount} verified (${r.readinessVerifiedPct}%)`,
          pct: r.readinessVerifiedPct,
        })),
      };
    }

    // Check if there are >= 2 comparable practice records in the same assessment domain
    const byDomain = new Map<string, typeof academicEval.practiceTrendPoints>();
    for (const pt of academicEval.practiceTrendPoints) {
      const list = byDomain.get(pt.domain) ?? [];
      list.push(pt);
      byDomain.set(pt.domain, list);
    }
    let bestDomain: string | null = null;
    let bestPoints: typeof academicEval.practiceTrendPoints = [];
    for (const [dom, list] of byDomain.entries()) {
      if (list.length >= 2 && list.length > bestPoints.length) {
        bestDomain = dom;
        bestPoints = list;
      }
    }
    if (bestDomain && bestPoints.length >= 2) {
      return {
        mode: 'comparable_practice' as const,
        caption: `Measures comparable ${bestDomain} practice assessment percentages across ${bestPoints.length} logged sessions (non-official practice trend).`,
        points: bestPoints.slice(-10).map((p) => ({
          id: p.id,
          label: p.date.slice(5),
          detail: `${p.title}: ${p.rawScoreDisplay}`,
          pct: p.scorePercent,
        })),
      };
    }

    return null;
  }, [savedReportsForUniversity, report.universityName, academicEval.practiceTrendPoints]);

  // Conditional Radar Geometry (ONLY rendered when >= 3 categories have actual recorded data)
  const canRenderRadar = report.radarDataCategoryCount >= 3;
  const radarSize = 240;
  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const maxR = 82;

  const radarGeometry = useMemo(() => {
    const pts = report.radarPoints;
    const count = pts.length;
    const getPoint = (idx: number, pct: number) => {
      const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
      const r = (Math.max(0, Math.min(100, pct)) / 100) * maxR;
      return {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      };
    };

    const rings = [25, 50, 75, 100].map((level) =>
      pts
        .map((_, idx) => {
          const p = getPoint(idx, level);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ')
    );

    const verifiedPoly = pts
      .map((pt, idx) => {
        const p = getPoint(idx, pt.verifiedPct);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

    const recordedPoly = pts
      .map((pt, idx) => {
        const p = getPoint(idx, pt.recordedPct);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

    const axes = pts.map((pt, idx) => {
      const outer = getPoint(idx, 100);
      const labelPos = getPoint(idx, 122);
      const verifiedDot = getPoint(idx, pt.verifiedPct);
      return { pt, outer, labelPos, verifiedDot };
    });

    return { rings, verifiedPoly, recordedPoly, axes };
  }, [report.radarPoints]);

  const activeRadarAxis = hoveredRadarKey
    ? report.radarPoints.find((p) => p.key === hoveredRadarKey) ?? null
    : null;

  return (
    <div className="space-y-5">
      {/* Row 1: Requirement Completion Breakdown + 4-Tier Evidence Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Requirement Completion & 6-State Distribution */}
        <div className="world-inset p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold world-text inline-flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[var(--accent-sage)]" />
                Requirement Completion (Verified Evidence Only)
              </h4>
              <p className="text-[11px] world-text-muted mt-0.5 leading-relaxed">
                What this chart measures: Distribution of the 9 core university requirements across all 6 status labels. Verified completion counts only officially satisfied items.
              </p>
            </div>
            <div className="text-right font-mono tabular-nums shrink-0">
              <div className="text-lg font-semibold world-text">
                {report.readinessVerifiedPct}%
              </div>
              <div className="text-[10px] world-text-soft">
                {report.readinessVerifiedCount}/{report.readinessApplicableCount} verified
              </div>
            </div>
          </div>

          {/* Stacked proportional bar */}
          <div
            className="h-3.5 w-full rounded-full overflow-hidden flex bg-[var(--world-surface)] border border-[var(--world-border)]"
            role="img"
            aria-label="Distribution of university requirement statuses"
          >
            {STATUS_ORDER.map((status) => {
              const count = report.statusCounts[status];
              if (count <= 0) return null;
              const widthPct = (count / totalCoreSections) * 100;
              return (
                <div
                  key={status}
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: CHANCE_ME_STATUS_META[status].barColor,
                  }}
                  title={`${status}: ${count}`}
                />
              );
            })}
          </div>

          {/* Exact 6-state legend counts */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
            {STATUS_ORDER.map((status) => (
              <div
                key={status}
                className="flex items-center justify-between gap-2 border-b border-[var(--world-border)] pb-1.5"
              >
                <span className={`text-[11px] truncate ${CHANCE_ME_STATUS_META[status].toneClass}`}>
                  {status}
                </span>
                <span className="font-mono font-semibold tabular-nums world-text">
                  {report.statusCounts[status]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 2: 4-Tier Evidence Coverage */}
        <div className="world-inset p-5 space-y-4">
          <div>
            <h4 className="text-sm font-semibold world-text">
              Evidence Coverage by Verification Tier
            </h4>
            <p className="text-[11px] world-text-muted mt-0.5 leading-relaxed">
              What this chart measures: Total profile, document, coursework, award, and practice records currently backing this assessment, separated strictly by verification tier.
            </p>
          </div>

          <div className="space-y-3 text-xs">
            {(
              [
                {
                  key: 'officially_verified',
                  label: 'Officially Verified',
                  count: report.evidenceCounts.officially_verified,
                  color: 'var(--accent-sage)',
                },
                {
                  key: 'uploaded_unverified',
                  label: 'Uploaded (Unverified)',
                  count: report.evidenceCounts.uploaded_unverified,
                  color: 'var(--accent-sky)',
                },
                {
                  key: 'self_entered',
                  label: 'Self-Entered Records',
                  count: report.evidenceCounts.self_entered,
                  color: 'var(--accent-earth)',
                },
                {
                  key: 'practice_assessment',
                  label: 'Practice Results (Non-Official)',
                  count: report.evidenceCounts.practice_assessment,
                  color: 'var(--accent-secondary)',
                },
              ] as const
            ).map((row) => (
              <div key={row.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="world-text font-medium">{row.label}</span>
                  <span className="font-mono tabular-nums world-text-muted">
                    {row.count} record{row.count === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--world-surface)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${row.count > 0 ? Math.max(6, (row.count / maxEvidenceCount) * 100) : 0}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Conditional Radar Chart + Historical Performance Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 3: Conditional Radar Chart (ONLY when >= 3 categories have real assessment data) */}
        <div className="world-inset p-5 space-y-3">
          <div>
            <h4 className="text-sm font-semibold world-text">
              Multi-Category Evidence Profile (Conditional Radar)
            </h4>
            <p className="text-[11px] world-text-muted mt-0.5 leading-relaxed">
              What this chart measures: Verified evidence coverage (solid) vs. recorded unverified/partial progress (dashed) across 6 dimensions. Rendered only when at least 3 categories contain actual data.
            </p>
          </div>

          {!canRenderRadar ? (
            <div className="p-4 rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] text-xs space-y-2">
              <div className="font-medium world-text inline-flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-earth)] shrink-0" />
                Radar chart withheld ({report.radarDataCategoryCount}/6 categories have actual data)
              </div>
              <p className="world-text-muted leading-relaxed">
                To prevent misleading visuals, this radar chart activates only once you record actual data in at least 3 assessment categories (GPA/Courses, Testing, Language, Activities/Awards, Essays, or Documents).
              </p>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <svg
                viewBox={`0 0 ${radarSize} ${radarSize}`}
                className="w-56 h-56 shrink-0 overflow-visible"
                role="img"
                aria-label="Multi-category evidence coverage radar chart"
              >
                {radarGeometry.rings.map((pts, i) => (
                  <polygon
                    key={i}
                    points={pts}
                    fill="none"
                    stroke="var(--world-border)"
                    strokeWidth="1"
                  />
                ))}
                {radarGeometry.axes.map(({ pt, outer, labelPos }) => (
                  <g key={pt.key}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={outer.x}
                      y2={outer.y}
                      stroke="var(--world-border)"
                      strokeWidth="1"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-[var(--world-text-muted)] text-[9.5px] font-medium"
                    >
                      {pt.label}
                    </text>
                  </g>
                ))}
                <polygon
                  points={radarGeometry.recordedPoly}
                  fill="var(--accent-sky)"
                  fillOpacity="0.12"
                  stroke="var(--accent-sky)"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                <polygon
                  points={radarGeometry.verifiedPoly}
                  fill="var(--accent-sage)"
                  fillOpacity="0.22"
                  stroke="var(--accent-sage)"
                  strokeWidth="2"
                />
                {radarGeometry.axes.map(({ pt, verifiedDot }) => (
                  <circle
                    key={pt.key}
                    cx={verifiedDot.x}
                    cy={verifiedDot.y}
                    r={hoveredRadarKey === pt.key ? 5 : 3.5}
                    fill="var(--world-surface)"
                    stroke="var(--accent-sage)"
                    strokeWidth="2"
                    onMouseEnter={() => setHoveredRadarKey(pt.key)}
                    onMouseLeave={() => setHoveredRadarKey(null)}
                    className="cursor-pointer"
                  />
                ))}
              </svg>
              <div className="flex-1 space-y-2 text-[11px] w-full">
                <div className="flex items-center gap-3 world-text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-[var(--accent-sage)] inline-block" />
                    Verified
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 border-t border-dashed border-[var(--accent-sky)] inline-block" />
                    Recorded / Partial
                  </span>
                </div>
                {activeRadarAxis ? (
                  <div className="p-2.5 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] space-y-1">
                    <div className="font-medium world-text">{activeRadarAxis.label}</div>
                    <div className="font-mono tabular-nums world-text-muted">
                      Verified: {activeRadarAxis.verifiedPct}% · Recorded: {activeRadarAxis.recordedPct}%
                    </div>
                    <div className="world-text-soft">{activeRadarAxis.explanation}</div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {report.radarPoints.map((pt) => (
                      <div
                        key={pt.key}
                        className="flex items-center justify-between gap-2 world-text-muted"
                      >
                        <span>{pt.label}</span>
                        <span className="font-mono tabular-nums">
                          {pt.hasActualData
                            ? `${pt.verifiedPct}% ver / ${pt.recordedPct}% rec`
                            : 'No data'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Chart 4: Historical Performance Trend (Only when comparable records exist) */}
        <div className="world-inset p-5 space-y-3">
          <div>
            <h4 className="text-sm font-semibold world-text inline-flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[var(--accent-primary)]" />
              Historical Performance Trend
            </h4>
            <p className="text-[11px] world-text-muted mt-0.5 leading-relaxed">
              {historicalSeries
                ? `What this chart measures: ${historicalSeries.caption}`
                : 'What this chart measures: Chronological progress across saved readiness reports for this university or comparable practice assessments.'}
            </p>
          </div>

          {!historicalSeries ? (
            <div className="p-4 rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] text-xs world-text-muted leading-relaxed">
              No comparable historical series recorded yet. Save readiness reports as you verify documents, or log at least 2 practice assessments in the same domain to track real change over time.
            </div>
          ) : (
            <div className="space-y-2">
              <svg
                viewBox="0 0 420 155"
                className="w-full h-40 overflow-visible"
                role="img"
                aria-label="Historical readiness or comparable score trend"
              >
                {[0, 50, 100].map((tick) => {
                  const y = 16 + (1 - tick / 100) * 105;
                  return (
                    <g key={tick}>
                      <line
                        x1={36}
                        x2={402}
                        y1={y}
                        y2={y}
                        stroke="var(--world-border)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={30}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-[var(--world-text-soft)] text-[9.5px] font-mono"
                      >
                        {tick}%
                      </text>
                    </g>
                  );
                })}
                <path
                  d={historicalSeries.points
                    .map((pt, i) => {
                      const x =
                        36 +
                        (i / Math.max(1, historicalSeries.points.length - 1)) * 366;
                      const y = 16 + (1 - pt.pct / 100) * 105;
                      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {historicalSeries.points.map((pt, i) => {
                  const x =
                    36 + (i / Math.max(1, historicalSeries.points.length - 1)) * 366;
                  const y = 16 + (1 - pt.pct / 100) * 105;
                  return (
                    <g key={pt.id}>
                      <circle
                        cx={x}
                        cy={y}
                        r={4}
                        fill="var(--world-surface)"
                        stroke="var(--accent-primary)"
                        strokeWidth="2"
                      >
                        <title>{pt.detail}</title>
                      </circle>
                      <text
                        x={x}
                        y={142}
                        textAnchor="middle"
                        className="fill-[var(--world-text-muted)] text-[9.5px] font-mono"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="text-[11px] world-text-soft font-mono tabular-nums">
                Latest: {historicalSeries.points[historicalSeries.points.length - 1]?.detail}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Academic Strengths & Weaknesses + Priority Improvement Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="world-inset p-5 space-y-3">
          <div>
            <h4 className="text-sm font-semibold world-text">
              Academic Strengths &amp; Weaknesses (Recorded Data)
            </h4>
            <p className="text-[11px] world-text-muted mt-0.5">
              Derived strictly from your recorded courses and practice assessments — never inferred from missing data.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-[var(--accent-sage)] mb-1">
                Strengths ({report.strengths.length})
              </div>
              {report.strengths.length === 0 ? (
                <div className="world-text-soft">No academic strengths classified yet.</div>
              ) : (
                <div className="space-y-1.5">
                  {report.strengths.slice(0, 4).map((s, i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                      <span className="world-text">
                        <strong>{s.label}:</strong> {s.detail}
                      </span>
                      <EvidenceTypeInlineLabel type={s.evidenceType} />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="pt-2.5 border-t border-[var(--world-border)]">
              <div className="text-[11px] font-semibold text-[var(--accent-earth)] mb-1">
                Weaker Subjects ({report.weaknesses.length})
              </div>
              {report.weaknesses.length === 0 ? (
                <div className="world-text-soft">No weaker subjects flagged from recorded grades yet.</div>
              ) : (
                <div className="space-y-1.5">
                  {report.weaknesses.slice(0, 4).map((w, i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                      <span className="world-text">
                        <strong>{w.label}:</strong> {w.detail}
                      </span>
                      <EvidenceTypeInlineLabel type={w.evidenceType} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="world-inset p-5 space-y-3">
          <div>
            <h4 className="text-sm font-semibold world-text">
              Areas Needing Improvement ({report.improvementAreas.length})
            </h4>
            <p className="text-[11px] world-text-muted mt-0.5">
              Missing, partially satisfied, and unverified report sections linked directly to existing study and verification pathways.
            </p>
          </div>
          {report.improvementAreas.length === 0 ? (
            <div className="world-text-muted">
              No remaining improvement gaps detected across tracked requirements.
            </div>
          ) : (
            <div className="divide-y divide-[var(--world-border)]">
              {report.improvementAreas.slice(0, 5).map((area, idx) => (
                <div
                  key={`${area.sectionTitle}_${idx}`}
                  className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium world-text">{area.sectionTitle}</span>
                      <ChanceMeStatusBadge status={area.status} />
                    </div>
                    <p className="text-[11px] world-text-muted mt-0.5 line-clamp-2">
                      {area.reason}
                    </p>
                  </div>
                  {area.actionTarget && (
                    <button
                      type="button"
                      onClick={() => onTriggerAction(area.actionTarget!)}
                      className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {area.actionTarget.label}
                      <ArrowRight className="w-3 h-3 text-[var(--accent-primary)]" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
