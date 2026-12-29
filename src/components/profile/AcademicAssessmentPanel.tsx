import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileUp,
  FlaskConical,
  GraduationCap,
  TrendingUp,
  UserPen,
} from 'lucide-react';
import { ActivityRecord, StudentAcademicProfile } from '../../types/foundation';
import {
  buildPersonalAcademicAssessment,
  GPA_GRADING_SYSTEMS,
} from '../../engine/gpaEngine';
import { EvidenceTypeInlineLabel } from './GpaCalculatorPanel';

interface Props {
  profile: StudentAcademicProfile;
  activities: ActivityRecord[];
  onSwitchProfileTab: (tab: 'overview' | 'gpa' | 'tests_evidence') => void;
  onOpenLevel3Assessment: () => void;
}

export function AcademicAssessmentPanel({
  profile,
  activities,
  onSwitchProfileTab,
  onOpenLevel3Assessment,
}: Props) {
  const report = useMemo(
    () => buildPersonalAcademicAssessment(profile, activities),
    [profile, activities]
  );

  const [hoveredGpaIdx, setHoveredGpaIdx] = useState<number | null>(null);
  const [hoveredPracticeIdx, setHoveredPracticeIdx] = useState<number | null>(null);

  // Chart 1 geometry: GPA / Term Performance over time
  const gpaChartData = useMemo(() => {
    const pts = report.gpaTimelinePoints;
    if (pts.length === 0) return null;
    const primarySystem = pts[pts.length - 1].gradingSystem;
    const sameSystemPts = pts.filter((p) => p.gradingSystem === primarySystem);
    const scaleDef = GPA_GRADING_SYSTEMS[primarySystem];

    const width = 560;
    const height = 210;
    const padL = 44;
    const padR = 24;
    const padT = 20;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const minVal = scaleDef.lowerIsBetter ? 1.0 : 0;
    const maxVal = scaleDef.lowerIsBetter ? 5.0 : scaleDef.maxNumeric;

    const mapY = (val: number) => {
      if (scaleDef.lowerIsBetter) {
        // 1.0 at top (best), 5.0 at bottom
        const ratio = (val - 1.0) / 4.0;
        return padT + Math.max(0, Math.min(1, ratio)) * plotH;
      }
      const ratio = (val - minVal) / (maxVal - minVal || 1);
      return padT + (1 - Math.max(0, Math.min(1, ratio))) * plotH;
    };

    const coords = sameSystemPts.map((pt, i) => {
      const x =
        sameSystemPts.length === 1
          ? padL + plotW / 2
          : padL + (i / (sameSystemPts.length - 1)) * plotW;
      const y = mapY(pt.value);
      return { ...pt, x, y };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      coords.length >= 2
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';

    const yTicks = scaleDef.lowerIsBetter
      ? [1.0, 2.0, 3.0, 4.0, 5.0]
      : scaleDef.maxNumeric === 100
      ? [0, 25, 50, 75, 100]
      : scaleDef.maxNumeric === 7
      ? [1, 3, 5, 7]
      : scaleDef.maxNumeric === 6
      ? [0, 2, 4, 6]
      : [0, 1, 2, 3, 4];

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotH,
      scaleDef,
      coords,
      linePath,
      areaPath,
      yTicks,
      mapY,
    };
  }, [report.gpaTimelinePoints]);

  // Chart 2 geometry: Practice Assessment Trend Over Time (Strictly Non-Official)
  const practiceChartData = useMemo(() => {
    const pts = report.practiceTrendPoints.slice(-14);
    if (pts.length === 0) return null;
    const width = 560;
    const height = 210;
    const padL = 42;
    const padR = 24;
    const padT = 20;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const coords = pts.map((pt, i) => {
      const x =
        pts.length === 1 ? padL + plotW / 2 : padL + (i / (pts.length - 1)) * plotW;
      const y = padT + (1 - pt.scorePercent / 100) * plotH;
      return { ...pt, x, y };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    return { width, height, padL, padR, padT, padB, plotH, coords, linePath };
  }, [report.practiceTrendPoints]);

  const activeGpaPoint =
    gpaChartData && hoveredGpaIdx !== null
      ? gpaChartData.coords[hoveredGpaIdx] ?? null
      : gpaChartData
      ? gpaChartData.coords[gpaChartData.coords.length - 1]
      : null;

  const activePracticePoint =
    practiceChartData && hoveredPracticeIdx !== null
      ? practiceChartData.coords[hoveredPracticeIdx] ?? null
      : practiceChartData
      ? practiceChartData.coords[practiceChartData.coords.length - 1]
      : null;

  return (
    <div className="space-y-6">
      {/* 4-Tier Evidence Separation Inventory */}
      <section className="world-panel p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-xl font-semibold world-text">
              Academic Evidence &amp; Performance Assessment
            </h2>
            <p className="text-xs world-text-muted mt-0.5 max-w-2xl leading-relaxed">
              Every figure below comes strictly from your actual recorded courses, documents, test scores, and practice sessions. Practice grades are always separated from official academic transcripts.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLevel3Assessment}
            className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Open University Application Assessment
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="world-inset p-4 space-y-1">
            <div className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-sage)]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Officially Verified
            </div>
            <div className="text-2xl font-mono font-semibold tabular-nums world-text">
              {report.evidenceInventory.officially_verified}
            </div>
            <div className="text-[11px] world-text-soft">
              Confirmed school transcripts, official reports &amp; certificates
            </div>
          </div>

          <div className="world-inset p-4 space-y-1">
            <div className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-sky)]">
              <FileUp className="w-3.5 h-3.5 shrink-0" />
              Uploaded (Unverified)
            </div>
            <div className="text-2xl font-mono font-semibold tabular-nums world-text">
              {report.evidenceInventory.uploaded_unverified}
            </div>
            <div className="text-[11px] world-text-soft">
              Attached files awaiting official institutional confirmation
            </div>
          </div>

          <div className="world-inset p-4 space-y-1">
            <div className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-earth)]">
              <UserPen className="w-3.5 h-3.5 shrink-0" />
              Self-Entered
            </div>
            <div className="text-2xl font-mono font-semibold tabular-nums world-text">
              {report.evidenceInventory.self_entered}
            </div>
            <div className="text-[11px] world-text-soft">
              Manually typed grades, scores, or awards without files
            </div>
          </div>

          <div className="world-inset p-4 space-y-1">
            <div className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-secondary)]">
              <FlaskConical className="w-3.5 h-3.5 shrink-0" />
              Practice Assessments
            </div>
            <div className="text-2xl font-mono font-semibold tabular-nums world-text">
              {report.evidenceInventory.practice_assessment}
            </div>
            <div className="text-[11px] world-text-soft">
              Non-official mocks &amp; drills (never treated as transcripts)
            </div>
          </div>
        </div>
      </section>

      {/* Graphs Grid: GPA Timeline + Practice Assessment Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graph 1: Academic GPA / Term Performance Over Time */}
        <section className="world-panel p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-base font-semibold world-text inline-flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[var(--accent-primary)]" />
                GPA &amp; Term Trajectory Over Time
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                {gpaChartData
                  ? `Native scale: ${gpaChartData.scaleDef.name} (${gpaChartData.coords.length} recorded point${
                      gpaChartData.coords.length === 1 ? '' : 's'
                    })`
                  : 'Plots actual saved GPA snapshots or term averages on your native scale'}
              </p>
            </div>
            {activeGpaPoint && (
              <div className="text-right shrink-0">
                <div className="font-mono font-semibold text-sm tabular-nums world-text">
                  {activeGpaPoint.formatted}
                </div>
                <div className="text-[11px] world-text-soft truncate max-w-[140px]">
                  {activeGpaPoint.label}
                </div>
              </div>
            )}
          </div>

          {!gpaChartData ? (
            <div className="world-inset p-8 text-center space-y-3">
              <div className="text-sm font-medium world-text">
                No recorded GPA history or graded terms yet
              </div>
              <p className="text-xs world-text-muted max-w-sm mx-auto">
                Add courses in the GPA Calculator and save term snapshots to visualize your real academic trajectory here.
              </p>
              <button
                type="button"
                onClick={() => onSwitchProfileTab('gpa')}
                className="world-btn-soft px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                Open GPA Calculator
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <svg
                viewBox={`0 0 ${gpaChartData.width} ${gpaChartData.height}`}
                className="w-full h-52 overflow-visible"
                role="img"
                aria-label="Academic GPA over time chart"
              >
                {/* Y-axis gridlines */}
                {gpaChartData.yTicks.map((tick) => {
                  const y = gpaChartData.mapY(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={gpaChartData.padL}
                        x2={gpaChartData.width - gpaChartData.padR}
                        y1={y}
                        y2={y}
                        stroke="var(--world-border)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={gpaChartData.padL - 8}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-[var(--world-text-soft)] text-[10px] font-mono"
                      >
                        {gpaChartData.scaleDef.maxNumeric === 100
                          ? `${tick}%`
                          : tick.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {/* Area fill */}
                {gpaChartData.areaPath && (
                  <path
                    d={gpaChartData.areaPath}
                    fill="var(--accent-primary)"
                    fillOpacity="0.10"
                  />
                )}

                {/* Trend line */}
                {gpaChartData.coords.length >= 2 && (
                  <path
                    d={gpaChartData.linePath}
                    fill="none"
                    stroke="var(--accent-primary)"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Points */}
                {gpaChartData.coords.map((pt, idx) => {
                  const isActive =
                    hoveredGpaIdx === idx ||
                    (hoveredGpaIdx === null && idx === gpaChartData.coords.length - 1);
                  return (
                    <g
                      key={pt.id}
                      onMouseEnter={() => setHoveredGpaIdx(idx)}
                      onMouseLeave={() => setHoveredGpaIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 5.5 : 4}
                        fill="var(--world-surface)"
                        stroke="var(--accent-primary)"
                        strokeWidth={isActive ? 2.5 : 2}
                      />
                      <text
                        x={pt.x}
                        y={gpaChartData.height - 10}
                        textAnchor="middle"
                        className="fill-[var(--world-text-muted)] text-[10px]"
                      >
                        {pt.label.length > 12 ? `${pt.label.slice(0, 11)}…` : pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {activeGpaPoint && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] world-text-muted pt-2 border-t border-[var(--world-border)]">
                  <span>
                    {activeGpaPoint.label} · {activeGpaPoint.date}
                  </span>
                  <EvidenceTypeInlineLabel type={activeGpaPoint.evidenceType} />
                </div>
              )}
            </div>
          )}
        </section>

        {/* Graph 2: Practice Assessment Score Trend (Strictly Separate from Official Transcripts) */}
        <section className="world-panel p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-base font-semibold world-text inline-flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-[var(--accent-secondary)]" />
                Practice Assessment Scores Over Time
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Practice results only (SAT, Math, IELTS, DET, TOEFL) · Strictly separate from official transcripts
              </p>
            </div>
            {activePracticePoint && (
              <div className="text-right shrink-0">
                <div className="font-mono font-semibold text-sm tabular-nums text-[var(--accent-secondary)]">
                  {activePracticePoint.scorePercent}%
                </div>
                <div className="text-[11px] world-text-soft truncate max-w-[140px]">
                  {activePracticePoint.domain}
                </div>
              </div>
            )}
          </div>

          {!practiceChartData ? (
            <div className="world-inset p-8 text-center space-y-2">
              <div className="text-sm font-medium world-text">
                No scored practice assessments logged yet
              </div>
              <p className="text-xs world-text-muted max-w-sm mx-auto">
                Complete a scored Mathematics, SAT, IELTS, TOEFL, or DET practice set in Learning Academy to plot your practice score trajectory here.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <svg
                viewBox={`0 0 ${practiceChartData.width} ${practiceChartData.height}`}
                className="w-full h-52 overflow-visible"
                role="img"
                aria-label="Practice assessment score trend chart"
              >
                {[0, 25, 50, 75, 100].map((tick) => {
                  const y =
                    practiceChartData.padT + (1 - tick / 100) * practiceChartData.plotH;
                  return (
                    <g key={tick}>
                      <line
                        x1={practiceChartData.padL}
                        x2={practiceChartData.width - practiceChartData.padR}
                        y1={y}
                        y2={y}
                        stroke="var(--world-border)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={practiceChartData.padL - 8}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-[var(--world-text-soft)] text-[10px] font-mono"
                      >
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {practiceChartData.coords.length >= 2 && (
                  <path
                    d={practiceChartData.linePath}
                    fill="none"
                    stroke="var(--accent-secondary)"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {practiceChartData.coords.map((pt, idx) => {
                  const isActive =
                    hoveredPracticeIdx === idx ||
                    (hoveredPracticeIdx === null &&
                      idx === practiceChartData.coords.length - 1);
                  return (
                    <g
                      key={pt.id}
                      onMouseEnter={() => setHoveredPracticeIdx(idx)}
                      onMouseLeave={() => setHoveredPracticeIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 5.5 : 4}
                        fill="var(--world-surface)"
                        stroke="var(--accent-secondary)"
                        strokeWidth={isActive ? 2.5 : 2}
                      />
                      <text
                        x={pt.x}
                        y={practiceChartData.height - 10}
                        textAnchor="middle"
                        className="fill-[var(--world-text-muted)] text-[10px] font-mono"
                      >
                        {pt.date.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {activePracticePoint && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] world-text-muted pt-2 border-t border-[var(--world-border)]">
                  <span className="truncate">
                    {activePracticePoint.title} · {activePracticePoint.rawScoreDisplay}
                  </span>
                  <EvidenceTypeInlineLabel type="practice_assessment" />
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Subject Performance Horizontal Bar Graph */}
      <section className="world-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-display text-base font-semibold world-text inline-flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[var(--accent-sky)]" />
              Subject Performance Comparison (Recorded Coursework vs. Practice)
            </h3>
            <p className="text-xs world-text-muted mt-0.5">
              Relative visual index derived strictly from your recorded grades and practice results — native grades shown beside every bar.
            </p>
          </div>
        </div>

        {report.subjectCoursePerformance.length === 0 &&
        report.subjectPracticePerformance.length === 0 ? (
          <div className="world-inset p-6 text-xs world-text-muted">
            No subject grades or scored practice sets recorded yet. Add courses in the GPA Calculator or log scored practice assessments to see your subject-by-subject breakdown.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Coursework bars */}
            <div className="space-y-3">
              <div className="text-xs font-medium world-text">
                Recorded School &amp; University Coursework
              </div>
              {report.subjectCoursePerformance.length === 0 ? (
                <div className="world-inset p-4 text-xs world-text-muted">
                  No school or university courses recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {report.subjectCoursePerformance.map((item) => (
                    <div key={item.subjectArea} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium world-text truncate">
                          {item.subjectArea}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] world-text-muted shrink-0">
                          {item.nativeSummary} · {item.courseCount} course
                          {item.courseCount === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[var(--world-surface-soft)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(4, item.normalizedPct)}%`,
                            backgroundColor:
                              item.normalizedPct >= 85
                                ? 'var(--accent-sage)'
                                : item.normalizedPct >= 75
                                ? 'var(--accent-sky)'
                                : 'var(--accent-earth)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Practice bars */}
            <div className="space-y-3">
              <div className="text-xs font-medium world-text">
                Practice Assessment Domains (Non-Official)
              </div>
              {report.subjectPracticePerformance.length === 0 ? (
                <div className="world-inset p-4 text-xs world-text-muted">
                  No scored practice assessments recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {report.subjectPracticePerformance.map((item) => (
                    <div key={item.subjectArea} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium world-text truncate">
                          {item.subjectArea}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] world-text-muted shrink-0">
                          {item.nativeSummary}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[var(--world-surface-soft)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(4, item.normalizedPct)}%`,
                            backgroundColor: 'var(--accent-secondary)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Strengths, Weaker Subjects, and Missing Evidence Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 world-panel p-6 space-y-5">
          <div className="space-y-3">
            <h3 className="font-serif-display text-base font-semibold world-text">
              Academic Strengths
            </h3>
            {report.strengths.length === 0 ? (
              <p className="text-xs world-text-muted">
                No academic strengths classified yet. Record graded courses or scored practice assessments to identify verified strong subjects.
              </p>
            ) : (
              <div className="divide-y divide-[var(--world-border)]">
                {report.strengths.map((st, idx) => (
                  <div
                    key={`${st.subject}_${idx}`}
                    className="py-2.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-medium world-text">{st.subject}</div>
                      <div className="world-text-muted mt-0.5">{st.detail}</div>
                    </div>
                    <EvidenceTypeInlineLabel type={st.evidenceType} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[var(--world-border)] space-y-3">
            <h3 className="font-serif-display text-base font-semibold world-text">
              Weaker Subjects &amp; Priority Improvement Areas
            </h3>
            {report.weakerAreas.length === 0 ? (
              <p className="text-xs world-text-muted">
                No weaker subjects flagged from currently recorded coursework or practice sets.
              </p>
            ) : (
              <div className="divide-y divide-[var(--world-border)]">
                {report.weakerAreas.map((wk, idx) => (
                  <div
                    key={`${wk.subject}_${idx}`}
                    className="py-2.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-medium world-text">{wk.subject}</div>
                      <div className="world-text-muted mt-0.5">{wk.detail}</div>
                    </div>
                    <EvidenceTypeInlineLabel type={wk.evidenceType} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Honest Missing Information & Verification Gaps */}
        <section className="lg:col-span-6 world-panel p-6 space-y-4">
          <div>
            <h3 className="font-serif-display text-base font-semibold world-text">
              Missing Information &amp; Verification Needed
            </h3>
            <p className="text-xs world-text-muted mt-0.5">
              Factual checklist of blank or unverified items — no fabricated profile completion percentages.
            </p>
          </div>

          {report.missingItems.length === 0 ? (
            <div className="world-inset p-4 text-xs text-[var(--accent-sage)] inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Core academic profile fields and official transcript verification are recorded.
            </div>
          ) : (
            <div className="divide-y divide-[var(--world-border)]">
              {report.missingItems.map((item) => (
                <div key={item.key} className="py-3 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium world-text inline-flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-earth)] shrink-0" />
                      {item.label}
                    </span>
                    <span className="text-[11px] world-text-soft shrink-0">
                      {item.priority}
                    </span>
                  </div>
                  <p className="world-text-muted leading-relaxed pl-5">{item.detail}</p>
                  <div className="pl-5 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onSwitchProfileTab(
                          item.key === 'coursework_list'
                            ? 'gpa'
                            : item.key === 'sat_act' ||
                              item.key === 'english_proficiency' ||
                              item.key === 'gpa_verification'
                            ? 'tests_evidence'
                            : 'overview'
                        )
                      }
                      className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      Update in {item.section}
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
