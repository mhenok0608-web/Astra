import React, { useState } from 'react';
import { ConceptDiagramRenderer } from './ConceptDiagramRenderer';
import { KhanMathText } from './KhanMathText';
import type { KhanVisualSpec } from '../types/khanMastery';

interface KhanVisualRendererProps {
  visual: KhanVisualSpec;
}

const SERIES_COLORS = [
  'var(--accent-primary)',
  'var(--accent-sage)',
  'var(--accent-sky)',
  'var(--accent-brass)',
];

const CoordinateGraphSvg: React.FC<Extract<KhanVisualSpec, { kind: 'coordinate_graph' }>> = ({
  title,
  caption,
  xMin,
  xMax,
  yMin,
  yMax,
  xLabel = 'x',
  yLabel = 'y',
  series,
  keyPoints = [],
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const w = 540;
  const h = 300;
  const pad = { top: 24, right: 28, bottom: 38, left: 46 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const toX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin || 1)) * plotW;
  const toY = (y: number) => pad.top + plotH - ((y - yMin) / (yMax - yMin || 1)) * plotH;

  const xTicks: number[] = [];
  const xStep = (xMax - xMin) / 6;
  for (let i = 0; i <= 6; i++) {
    const val = Math.round((xMin + i * xStep) * 10) / 10;
    xTicks.push(val);
  }
  const yTicks: number[] = [];
  const yStep = (yMax - yMin) / 6;
  for (let i = 0; i <= 6; i++) {
    const val = Math.round((yMin + i * yStep) * 10) / 10;
    yTicks.push(val);
  }

  const zeroX = xMin <= 0 && xMax >= 0 ? toX(0) : null;
  const zeroY = yMin <= 0 && yMax >= 0 ? toY(0) : null;

  const activePoint = hoveredIdx !== null ? keyPoints[hoveredIdx] : null;

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
        {activePoint && (
          <span className="text-[11px] font-mono tabular-nums world-text-muted">
            ({activePoint.x}, {activePoint.y}){activePoint.label ? ` · ${activePoint.label}` : ''}
          </span>
        )}
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[340px]" role="img" aria-label={title}>
          {/* Grid */}
          {xTicks.map((t, i) => (
            <g key={`xg-${i}`}>
              <line
                x1={toX(t)}
                y1={pad.top}
                x2={toX(t)}
                y2={h - pad.bottom}
                stroke="var(--world-border)"
                strokeWidth="1"
              />
              <text
                x={toX(t)}
                y={h - pad.bottom + 16}
                textAnchor="middle"
                className="fill-[var(--world-text-soft)] text-[10px] font-mono"
              >
                {t}
              </text>
            </g>
          ))}
          {yTicks.map((t, i) => (
            <g key={`yg-${i}`}>
              <line
                x1={pad.left}
                y1={toY(t)}
                x2={w - pad.right}
                y2={toY(t)}
                stroke="var(--world-border)"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={toY(t) + 3}
                textAnchor="end"
                className="fill-[var(--world-text-soft)] text-[10px] font-mono"
              >
                {t}
              </text>
            </g>
          ))}

          {/* Main axes */}
          {zeroX !== null && (
            <line
              x1={zeroX}
              y1={pad.top}
              x2={zeroX}
              y2={h - pad.bottom}
              stroke="var(--world-text-muted)"
              strokeWidth="1.6"
            />
          )}
          {zeroY !== null && (
            <line
              x1={pad.left}
              y1={zeroY}
              x2={w - pad.right}
              y2={zeroY}
              stroke="var(--world-text-muted)"
              strokeWidth="1.6"
            />
          )}

          {/* Axis labels */}
          <text
            x={w - pad.right + 12}
            y={(zeroY ?? h - pad.bottom) + 4}
            className="fill-[var(--world-text)] text-[11px] font-mono font-semibold"
          >
            {xLabel}
          </text>
          <text
            x={(zeroX ?? pad.left) - 4}
            y={pad.top - 8}
            textAnchor="middle"
            className="fill-[var(--world-text)] text-[11px] font-mono font-semibold"
          >
            {yLabel}
          </text>

          {/* Clipped series curves */}
          <defs>
            <clipPath id={`plot-clip-${title.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`}>
              <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
            </clipPath>
          </defs>
          <g clipPath={`url(#plot-clip-${title.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)})`}>
            {series.map((s, sIdx) => {
              const color = s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length];
              const d = s.points
                .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
                .map((p, pIdx) => `${pIdx === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(2)} ${toY(p.y).toFixed(2)}`)
                .join(' ');
              if (!d) return null;
              return (
                <path
                  key={`${s.label}-${sIdx}`}
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth="2.5"
                  strokeDasharray={s.dashed ? '6 5' : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}
          </g>

          {/* Key interactive points */}
          {keyPoints.map((pt, idx) => (
            <g
              key={`kp-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={toX(pt.x)}
                cy={toY(pt.y)}
                r={hoveredIdx === idx ? 7 : 5}
                fill={pt.color || 'var(--accent-primary)'}
                stroke="var(--world-surface)"
                strokeWidth="2"
              />
              {pt.label && (
                <text
                  x={toX(pt.x) + 8}
                  y={toY(pt.y) - 8}
                  className="fill-[var(--world-text)] text-[10px] font-medium"
                >
                  {pt.label}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] world-text-muted pt-1">
        {series.map((s, idx) => (
          <span key={idx} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-4 h-0.5 rounded"
              style={{
                backgroundColor: s.color || SERIES_COLORS[idx % SERIES_COLORS.length],
              }}
            />
            <KhanMathText text={s.label} />
          </span>
        ))}
      </div>
      {caption && (
        <p className="text-xs world-text-muted leading-relaxed">
          <KhanMathText text={caption} />
        </p>
      )}
    </figure>
  );
};

const GeometryTriangleSvg: React.FC<Extract<KhanVisualSpec, { kind: 'geometry_triangle' }>> = ({
  title,
  caption,
  sideA,
  sideB,
  hypotenuse,
  angleLabel = 'θ',
  rightAngle = true,
  highlight = 'none',
}) => {
  const ax = 90;
  const ay = 190;
  const bx = 370;
  const by = 190;
  const cx = 370;
  const cy = 50;

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
      <div className="w-full overflow-x-auto">
        <svg viewBox="0 0 460 230" className="w-full h-auto max-w-lg mx-auto" role="img" aria-label={title}>
          <polygon
            points={`${ax},${ay} ${bx},${by} ${cx},${cy}`}
            fill="color-mix(in srgb, var(--accent-primary) 8%, transparent)"
            stroke="var(--world-text-muted)"
            strokeWidth="1.5"
          />
          {/* Base (adjacent) */}
          <line
            x1={ax}
            y1={ay}
            x2={bx}
            y2={by}
            stroke={highlight === 'b' ? 'var(--accent-primary)' : 'var(--world-text)'}
            strokeWidth={highlight === 'b' ? 3.5 : 2}
          />
          {/* Height (opposite) */}
          <line
            x1={bx}
            y1={by}
            x2={cx}
            y2={cy}
            stroke={highlight === 'a' ? 'var(--accent-primary)' : 'var(--world-text)'}
            strokeWidth={highlight === 'a' ? 3.5 : 2}
          />
          {/* Hypotenuse */}
          <line
            x1={ax}
            y1={ay}
            x2={cx}
            y2={cy}
            stroke={highlight === 'c' ? 'var(--accent-primary)' : 'var(--accent-sage)'}
            strokeWidth={highlight === 'c' ? 3.5 : 2.5}
          />
          {/* Right angle square */}
          {rightAngle && (
            <polyline
              points={`${bx - 18},${by} ${bx - 18},${by - 18} ${bx},${by - 18}`}
              fill="none"
              stroke="var(--world-text-muted)"
              strokeWidth="1.5"
            />
          )}
          {/* Angle arc at A */}
          <path
            d={`M ${ax + 42} ${ay} A 42 42 0 0 0 ${ax + 37} ${ay - 19}`}
            fill="none"
            stroke={highlight === 'angle' ? 'var(--accent-primary)' : 'var(--accent-sage)'}
            strokeWidth="2"
          />
          <text x={ax + 50} y={ay - 8} className="fill-[var(--world-text)] text-xs font-mono font-semibold">
            {angleLabel}
          </text>
          {/* Side labels */}
          <text x={(ax + bx) / 2} y={ay + 22} textAnchor="middle" className="fill-[var(--world-text)] text-xs font-mono font-semibold">
            {sideB}
          </text>
          <text x={bx + 12} y={(by + cy) / 2 + 4} textAnchor="start" className="fill-[var(--world-text)] text-xs font-mono font-semibold">
            {sideA}
          </text>
          <text
            x={(ax + cx) / 2 - 12}
            y={(ay + cy) / 2 - 10}
            textAnchor="end"
            className="fill-[var(--accent-sage)] text-xs font-mono font-semibold"
          >
            {hypotenuse}
          </text>
        </svg>
      </div>
      {caption && (
        <p className="text-xs world-text-muted leading-relaxed">
          <KhanMathText text={caption} />
        </p>
      )}
    </figure>
  );
};

const UnitCircleSvg: React.FC<Extract<KhanVisualSpec, { kind: 'unit_circle' }>> = ({
  title,
  caption,
  angleDeg,
  label,
  cosLabel,
  sinLabel,
}) => {
  const cx = 180;
  const cy = 135;
  const r = 92;
  const rad = (angleDeg * Math.PI) / 180;
  const px = cx + r * Math.cos(rad);
  const py = cy - r * Math.sin(rad);

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
      <div className="w-full overflow-x-auto">
        <svg viewBox="0 0 360 270" className="w-full h-auto max-w-sm mx-auto" role="img" aria-label={title}>
          {/* Axes */}
          <line x1="40" y1={cy} x2="320" y2={cy} stroke="var(--world-border-strong)" strokeWidth="1.5" />
          <line x1={cx} y1="20" x2={cx} y2="250" stroke="var(--world-border-strong)" strokeWidth="1.5" />
          {/* Circle */}
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--world-text-muted)" strokeWidth="1.8" />
          {/* cos projection */}
          <line x1={cx} y1={cy} x2={px} y2={cy} stroke="var(--accent-sage)" strokeWidth="3" />
          {/* sin projection */}
          <line x1={px} y1={cy} x2={px} y2={py} stroke="var(--accent-primary)" strokeWidth="3" />
          {/* radius */}
          <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--world-text)" strokeWidth="2.2" />
          <circle cx={px} cy={py} r="5.5" fill="var(--accent-primary)" stroke="var(--world-surface)" strokeWidth="2" />
          <text x={px + (px >= cx ? 10 : -10)} y={py - 10} textAnchor={px >= cx ? 'start' : 'end'} className="fill-[var(--world-text)] text-[11px] font-mono font-semibold">
            {label}
          </text>
          <text x={(cx + px) / 2} y={cy + (py <= cy ? 16 : -8)} textAnchor="middle" className="fill-[var(--accent-sage)] text-[10px] font-mono font-semibold">
            cos = {cosLabel}
          </text>
          <text x={px + (px >= cx ? 8 : -8)} y={(cy + py) / 2 + 4} textAnchor={px >= cx ? 'start' : 'end'} className="fill-[var(--accent-primary)] text-[10px] font-mono font-semibold">
            sin = {sinLabel}
          </text>
          <text x={cx + r + 8} y={cy + 4} className="fill-[var(--world-text-soft)] text-[10px] font-mono">(1,0)</text>
          <text x={cx} y={cy - r - 8} textAnchor="middle" className="fill-[var(--world-text-soft)] text-[10px] font-mono">(0,1)</text>
        </svg>
      </div>
      {caption && (
        <p className="text-xs world-text-muted leading-relaxed">
          <KhanMathText text={caption} />
        </p>
      )}
    </figure>
  );
};

const DataTableBlock: React.FC<Extract<KhanVisualSpec, { kind: 'data_table' }>> = ({
  title,
  caption,
  headers,
  rows,
  highlightColumn,
  footnote,
}) => (
  <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2.5">
    <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
    <div className="overflow-x-auto">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="border-b border-[var(--world-border-strong)]">
            {headers.map((h, i) => (
              <th
                key={i}
                className={`py-2 px-3 text-left font-semibold whitespace-nowrap ${
                  highlightColumn === i ? 'text-[var(--accent-primary)]' : 'world-text'
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--world-border)]">
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-[var(--world-surface-soft)]/50 transition-colors">
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className={`py-2 px-3 font-mono tabular-nums whitespace-nowrap ${
                    highlightColumn === cIdx
                      ? 'font-semibold world-text bg-[var(--accent-primary-soft)]/35'
                      : 'world-text-muted'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {footnote && <div className="text-[11px] world-text-soft">{footnote}</div>}
    {caption && (
      <p className="text-xs world-text-muted leading-relaxed">
        <KhanMathText text={caption} />
      </p>
    )}
  </figure>
);

const BarChartSvg: React.FC<Extract<KhanVisualSpec, { kind: 'bar_chart' }>> = ({
  title,
  caption,
  yLabel,
  unit = '',
  yMax,
  bars,
  seriesLabels,
}) => {
  const maxVal =
    yMax ??
    Math.max(
      1,
      ...bars.flatMap((b) => [b.value, b.secondaryValue ?? 0])
    ) * 1.15;

  const w = 540;
  const h = 250;
  const pad = { top: 24, right: 20, bottom: 42, left: 48 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;
  const hasSecondary = bars.some((b) => typeof b.secondaryValue === 'number');
  const groupW = plotW / Math.max(1, bars.length);
  const barW = hasSecondary ? Math.min(28, groupW * 0.34) : Math.min(44, groupW * 0.54);

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
        {seriesLabels && hasSecondary && (
          <div className="flex items-center gap-3 text-[11px] world-text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: 'var(--accent-primary)' }} />
              {seriesLabels[0]}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: 'var(--accent-sage)' }} />
              {seriesLabels[1]}
            </span>
          </div>
        )}
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[340px]" role="img" aria-label={title}>
          {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
            const val = Math.round(maxVal * frac);
            const y = pad.top + plotH - frac * plotH;
            return (
              <g key={idx}>
                <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke="var(--world-border)" strokeWidth="1" />
                <text x={pad.left - 8} y={y + 3} textAnchor="end" className="fill-[var(--world-text-soft)] text-[10px] font-mono">
                  {val}{unit}
                </text>
              </g>
            );
          })}
          {yLabel && (
            <text x={14} y={pad.top + plotH / 2} textAnchor="middle" transform={`rotate(-90 14 ${pad.top + plotH / 2})`} className="fill-[var(--world-text-soft)] text-[10px] font-medium">
              {yLabel}
            </text>
          )}
          {bars.map((b, idx) => {
            const cx = pad.left + idx * groupW + groupW / 2;
            const h1 = (b.value / maxVal) * plotH;
            const y1 = pad.top + plotH - h1;
            const x1 = hasSecondary ? cx - barW - 2 : cx - barW / 2;
            return (
              <g key={idx}>
                <rect x={x1} y={y1} width={barW} height={h1} rx="3" fill="var(--accent-primary)" />
                <text x={x1 + barW / 2} y={y1 - 4} textAnchor="middle" className="fill-[var(--world-text)] text-[10px] font-mono">
                  {b.value}
                </text>
                {hasSecondary && typeof b.secondaryValue === 'number' && (() => {
                  const h2 = (b.secondaryValue / maxVal) * plotH;
                  const y2 = pad.top + plotH - h2;
                  const x2 = cx + 2;
                  return (
                    <>
                      <rect x={x2} y={y2} width={barW} height={h2} rx="3" fill="var(--accent-sage)" />
                      <text x={x2 + barW / 2} y={y2 - 4} textAnchor="middle" className="fill-[var(--world-text)] text-[10px] font-mono">
                        {b.secondaryValue}
                      </text>
                    </>
                  );
                })()}
                <text x={cx} y={h - pad.bottom + 16} textAnchor="middle" className="fill-[var(--world-text-muted)] text-[10px]">
                  {b.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {caption && (
        <p className="text-xs world-text-muted leading-relaxed">
          <KhanMathText text={caption} />
        </p>
      )}
    </figure>
  );
};

const LineChartSvg: React.FC<Extract<KhanVisualSpec, { kind: 'line_chart' }>> = ({
  title,
  caption,
  yLabel,
  labels,
  series,
}) => {
  const allVals = series.flatMap((s) => s.values);
  const minVal = Math.min(0, ...allVals);
  const maxVal = Math.max(1, ...allVals) * 1.12;
  const w = 540;
  const h = 250;
  const pad = { top: 24, right: 24, bottom: 38, left: 48 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const toX = (idx: number) => pad.left + (labels.length > 1 ? (idx / (labels.length - 1)) * plotW : plotW / 2);
  const toY = (val: number) => pad.top + plotH - ((val - minVal) / (maxVal - minVal || 1)) * plotH;

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
        <div className="flex flex-wrap items-center gap-3 text-[11px] world-text-muted">
          {series.map((s, i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 rounded" style={{ backgroundColor: s.color || SERIES_COLORS[i % SERIES_COLORS.length] }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[340px]" role="img" aria-label={title}>
          {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
            const val = Math.round(minVal + (maxVal - minVal) * frac);
            const y = pad.top + plotH - frac * plotH;
            return (
              <g key={idx}>
                <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke="var(--world-border)" strokeWidth="1" />
                <text x={pad.left - 8} y={y + 3} textAnchor="end" className="fill-[var(--world-text-soft)] text-[10px] font-mono">
                  {val}
                </text>
              </g>
            );
          })}
          {yLabel && (
            <text x={14} y={pad.top + plotH / 2} textAnchor="middle" transform={`rotate(-90 14 ${pad.top + plotH / 2})`} className="fill-[var(--world-text-soft)] text-[10px] font-medium">
              {yLabel}
            </text>
          )}
          {labels.map((lbl, idx) => (
            <text key={idx} x={toX(idx)} y={h - pad.bottom + 16} textAnchor="middle" className="fill-[var(--world-text-muted)] text-[10px] font-mono">
              {lbl}
            </text>
          ))}
          {series.map((s, sIdx) => {
            const color = s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length];
            const d = s.values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(v)}`).join(' ');
            return (
              <g key={sIdx}>
                <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {s.values.map((v, i) => (
                  <circle key={i} cx={toX(i)} cy={toY(v)} r="3.5" fill={color} />
                ))}
              </g>
            );
          })}
        </svg>
      </div>
      {caption && (
        <p className="text-xs world-text-muted leading-relaxed">
          <KhanMathText text={caption} />
        </p>
      )}
    </figure>
  );
};

export const KhanVisualRenderer: React.FC<KhanVisualRendererProps> = ({ visual }) => {
  switch (visual.kind) {
    case 'coordinate_graph':
      return <CoordinateGraphSvg {...visual} />;
    case 'geometry_triangle':
      return <GeometryTriangleSvg {...visual} />;
    case 'unit_circle':
      return <UnitCircleSvg {...visual} />;
    case 'data_table':
      return <DataTableBlock {...visual} />;
    case 'bar_chart':
      return <BarChartSvg {...visual} />;
    case 'line_chart':
      return <LineChartSvg {...visual} />;
    case 'concept_diagram':
      return (
        <div className="space-y-2">
          <ConceptDiagramRenderer diagram={visual.diagram} />
          {visual.caption && (
            <p className="text-xs world-text-muted leading-relaxed px-1">
              <KhanMathText text={visual.caption} />
            </p>
          )}
        </div>
      );
    default:
      return null;
  }
};
