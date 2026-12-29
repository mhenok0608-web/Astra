import React, { useMemo, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { KhanVisualRenderer } from './KhanVisualRenderer';
import { KhanMathText } from './KhanMathText';
import type { CsCustomDiagramSpec, CsVisualItem } from '../types/csEntranceExam';

const InequalityNumberLineSvg: React.FC<
  Extract<CsCustomDiagramSpec, { kind: 'inequality_number_line' }>
> = ({ title, caption, min, max, intervals, points = [], animationHint }) => {
  const w = 560;
  const h = 155;
  const padX = 36;
  const lineY = 78;
  const toX = (val: number) => padX + ((val - min) / (max - min || 1)) * (w - 2 * padX);
  const ticks: number[] = [];
  for (let v = Math.ceil(min); v <= Math.floor(max); v++) ticks.push(v);

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[340px]" role="img" aria-label={title}>
          {/* Axis line */}
          <line x1={padX - 10} y1={lineY} x2={w - padX + 10} y2={lineY} stroke="var(--world-text-muted)" strokeWidth="2" />
          {/* Ticks */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={toX(t)} y1={lineY - 5} x2={toX(t)} y2={lineY + 5} stroke="var(--world-text-soft)" strokeWidth="1.2" />
              <text x={toX(t)} y={lineY + 22} textAnchor="middle" className="fill-[var(--world-text-soft)] text-[10px] font-mono">
                {t}
              </text>
            </g>
          ))}
          {/* Shaded solution intervals */}
          {intervals.map((iv, idx) => (
            <g key={idx}>
              <line
                x1={toX(iv.start)}
                y1={lineY}
                x2={toX(iv.end)}
                y2={lineY}
                stroke={iv.color || 'var(--accent-primary)'}
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.82"
              />
              {iv.label && (
                <text
                  x={(toX(iv.start) + toX(iv.end)) / 2}
                  y={lineY - 22}
                  textAnchor="middle"
                  className="fill-[var(--accent-primary)] text-[11px] font-mono font-semibold"
                >
                  {iv.label}
                </text>
              )}
            </g>
          ))}
          {/* Critical points */}
          {points.map((pt, idx) => (
            <g key={idx}>
              <circle
                cx={toX(pt.value)}
                cy={lineY}
                r="6.5"
                fill={pt.filled ? 'var(--accent-primary)' : 'var(--world-surface)'}
                stroke="var(--accent-primary)"
                strokeWidth="2.5"
              />
              <text
                x={toX(pt.value)}
                y={lineY + 42}
                textAnchor="middle"
                className="fill-[var(--world-text)] text-[10px] font-medium"
              >
                {pt.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <p className="text-[11px] world-text-muted leading-relaxed">
        {caption} {animationHint ? `· ${animationHint}` : ''}
      </p>
    </figure>
  );
};

const LogicVennSvg: React.FC<
  Extract<CsCustomDiagramSpec, { kind: 'logic_venn_implication' }>
> = ({ title, caption, innerLabel, outerLabel, examplePointInside, examplePointBetween, examplePointOutside }) => {
  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
      <div className="w-full overflow-x-auto">
        <svg viewBox="0 0 540 240" className="w-full h-auto min-w-[320px]" role="img" aria-label={title}>
          {/* Universe */}
          <rect x="20" y="16" width="500" height="208" rx="16" fill="var(--world-surface-soft)" stroke="var(--world-border)" strokeWidth="1.5" />
          <text x="36" y="38" className="fill-[var(--world-text-soft)] text-[10px] font-mono">
            ALL REAL NUMBERS (Universe)
          </text>
          {/* Outer Q circle */}
          <ellipse cx="260" cy="126" rx="165" ry="76" fill="var(--accent-sage)" fillOpacity="0.14" stroke="var(--accent-sage)" strokeWidth="2.2" />
          <text x="350" y="88" textAnchor="middle" className="fill-[var(--accent-sage)] text-[12px] font-semibold">
            {outerLabel}
          </text>
          {/* Inner P circle */}
          <ellipse cx="200" cy="132" rx="76" ry="44" fill="var(--accent-primary)" fillOpacity="0.20" stroke="var(--accent-primary)" strokeWidth="2.2" />
          <text x="200" y="124" textAnchor="middle" className="fill-[var(--accent-primary)] text-[12px] font-semibold">
            {innerLabel}
          </text>
          {examplePointInside && (
            <text x="200" y="144" textAnchor="middle" className="fill-[var(--world-text)] text-[10px] font-mono">
              • {examplePointInside}
            </text>
          )}
          {examplePointBetween && (
            <text x="350" y="138" textAnchor="middle" className="fill-[var(--world-text)] text-[10px] font-mono">
              • {examplePointBetween}
            </text>
          )}
          {examplePointOutside && (
            <text x="466" y="185" textAnchor="middle" className="fill-[var(--world-text-muted)] text-[10px] font-mono">
              • {examplePointOutside}
            </text>
          )}
        </svg>
      </div>
      <p className="text-[11px] world-text-muted leading-relaxed">{caption}</p>
    </figure>
  );
};

const ComplexPlaneRotationSvg: React.FC<
  Extract<CsCustomDiagramSpec, { kind: 'complex_plane_rotation' }>
> = ({ title, caption, radius, angleDeg, powerN, labelZ }) => {
  const [step, setStep] = useState<number>(powerN);
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = Math.pow(radius, Math.max(1, step));
  const scale = 96 / Math.max(2.5, maxR);

  const arrows = Array.from({ length: step }, (_, idx) => {
    const k = idx + 1;
    const r = Math.pow(radius, k) * scale;
    const rad = ((angleDeg * k) * Math.PI) / 180;
    return {
      k,
      x: cx + r * Math.cos(rad),
      y: cy - r * Math.sin(rad),
      deg: angleDeg * k,
      mag: Math.pow(radius, k).toFixed(2),
    };
  });

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="world-text-muted">Power n:</span>
          {[1, 2, 3, 4].map((nVal) => (
            <button
              key={nVal}
              type="button"
              onClick={() => setStep(nVal)}
              className={`px-2 py-0.5 rounded border font-mono ${
                step === nVal
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--world-border)] world-text-muted hover:world-text'
              }`}
            >
              z^{nVal}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-60 h-60 shrink-0" role="img" aria-label={title}>
          <line x1="16" y1={cy} x2={size - 16} y2={cy} stroke="var(--world-border)" strokeWidth="1.8" />
          <line x1={cx} y1="16" x2={cx} y2={size - 16} stroke="var(--world-border)" strokeWidth="1.8" />
          <text x={size - 14} y={cy - 6} textAnchor="end" className="fill-[var(--world-text-muted)] text-[10px] font-mono">Re</text>
          <text x={cx + 8} y="24" className="fill-[var(--world-text-muted)] text-[10px] font-mono">Im</text>
          {arrows.map((ar) => {
            const isLast = ar.k === step;
            return (
              <g key={ar.k}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={ar.x}
                  y2={ar.y}
                  stroke={isLast ? 'var(--accent-primary)' : 'var(--accent-sage)'}
                  strokeWidth={isLast ? '2.8' : '1.6'}
                  strokeDasharray={isLast ? undefined : '4 3'}
                />
                <circle cx={ar.x} cy={ar.y} r={isLast ? 5.5 : 3.5} fill={isLast ? 'var(--accent-primary)' : 'var(--accent-sage)'} />
                <text
                  x={ar.x + (ar.x >= cx ? 8 : -8)}
                  y={ar.y - 6}
                  textAnchor={ar.x >= cx ? 'start' : 'end'}
                  className="fill-[var(--world-text)] text-[10px] font-mono font-semibold"
                >
                  z^{ar.k} ({ar.deg}°)
                </text>
              </g>
            );
          })}
        </svg>
        <div className="text-xs world-text-muted space-y-1.5">
          <div className="font-semibold world-text">{labelZ}</div>
          <div>
            Modulus: <span className="font-mono">|z^{step}| = {Math.pow(radius, step).toFixed(2)}</span>
          </div>
          <div>
            Argument: <span className="font-mono">{angleDeg * step}°</span> counterclockwise
          </div>
          <p className="text-[11px] leading-relaxed">{caption}</p>
        </div>
      </div>
    </figure>
  );
};

const ConicEllipseFociSvg: React.FC<
  Extract<CsCustomDiagramSpec, { kind: 'conic_ellipse_foci' }>
> = ({ title, caption, a, b, showFoci = true }) => {
  const c = Math.sqrt(Math.max(0, a * a - b * b));
  const e = c / (a || 1);
  const w = 520;
  const h = 270;
  const cx = w / 2;
  const cy = h / 2;
  const scale = 34;

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
        <span className="text-[11px] font-mono world-text-muted">
          a={a} · b={b} · c={c.toFixed(2)} · e={e.toFixed(2)}
        </span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[320px]" role="img" aria-label={title}>
          <line x1="28" y1={cy} x2={w - 28} y2={cy} stroke="var(--world-border)" strokeWidth="1.5" />
          <line x1={cx} y1="16" x2={cx} y2={h - 16} stroke="var(--world-border)" strokeWidth="1.5" />
          <ellipse
            cx={cx}
            cy={cy}
            rx={a * scale}
            ry={b * scale}
            fill="var(--accent-primary)"
            fillOpacity="0.08"
            stroke="var(--accent-primary)"
            strokeWidth="2.5"
          />
          {showFoci && (
            <>
              <line x1={cx} y1={cy - b * scale} x2={cx + c * scale} y2={cy} stroke="var(--accent-sage)" strokeWidth="2" strokeDasharray="5 4" />
              <line x1={cx} y1={cy - b * scale} x2={cx - c * scale} y2={cy} stroke="var(--accent-sage)" strokeWidth="2" strokeDasharray="5 4" />
              <circle cx={cx - c * scale} cy={cy} r="5" fill="var(--accent-sage)" />
              <circle cx={cx + c * scale} cy={cy} r="5" fill="var(--accent-sage)" />
              <circle cx={cx} cy={cy - b * scale} r="4.5" fill="var(--accent-primary)" />
              <text x={cx - c * scale} y={cy + 18} textAnchor="middle" className="fill-[var(--accent-sage)] text-[10px] font-mono font-semibold">
                F₁(−{c.toFixed(0)}, 0)
              </text>
              <text x={cx + c * scale} y={cy + 18} textAnchor="middle" className="fill-[var(--accent-sage)] text-[10px] font-mono font-semibold">
                F₂({c.toFixed(0)}, 0)
              </text>
              <text x={cx + 8} y={cy - b * scale - 6} className="fill-[var(--accent-primary)] text-[10px] font-mono font-semibold">
                (0, b={b})
              </text>
              <text x={cx + (c * scale) / 2 + 12} y={cy - (b * scale) / 2 - 4} className="fill-[var(--accent-sage)] text-[10px] font-mono font-semibold">
                hyp = a = {a}
              </text>
            </>
          )}
          <text x={cx + a * scale + 8} y={cy + 4} className="fill-[var(--world-text)] text-[10px] font-mono">({a}, 0)</text>
          <text x={cx - a * scale - 8} y={cy + 4} textAnchor="end" className="fill-[var(--world-text)] text-[10px] font-mono">(−{a}, 0)</text>
        </svg>
      </div>
      <p className="text-[11px] world-text-muted leading-relaxed">{caption}</p>
    </figure>
  );
};

const AreaBetweenCurvesSvg: React.FC<
  Extract<CsCustomDiagramSpec, { kind: 'area_between_curves' }>
> = ({ title, caption, xMin, xMax, yMin, yMax, upperPoints, lowerPoints, upperLabel, lowerLabel, integralRange }) => {
  const w = 520;
  const h = 280;
  const pad = { top: 20, right: 24, bottom: 32, left: 40 };
  const toX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin || 1)) * (w - pad.left - pad.right);
  const toY = (y: number) => pad.top + (h - pad.top - pad.bottom) * (1 - (y - yMin) / (yMax - yMin || 1));

  const upperInRange = upperPoints.filter((p) => p.x >= integralRange[0] && p.x <= integralRange[1]);
  const lowerInRange = [...lowerPoints.filter((p) => p.x >= integralRange[0] && p.x <= integralRange[1])].reverse();
  const polyPoints = [...upperInRange, ...lowerInRange]
    .map((p) => `${toX(p.x).toFixed(1)},${toY(p.y).toFixed(1)}`)
    .join(' ');

  const toPath = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(1)} ${toY(p.y).toFixed(1)}`).join(' ');

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[320px]" role="img" aria-label={title}>
          <line x1={pad.left} y1={toY(0)} x2={w - pad.right} y2={toY(0)} stroke="var(--world-border)" strokeWidth="1.5" />
          <line x1={toX(0)} y1={pad.top} x2={toX(0)} y2={h - pad.bottom} stroke="var(--world-border)" strokeWidth="1.5" />
          {polyPoints && (
            <polygon points={polyPoints} fill="#2b6cb0" fillOpacity="0.18" stroke="none" />
          )}
          <path d={toPath(upperPoints)} fill="none" stroke="var(--accent-primary)" strokeWidth="2.4" />
          <path d={toPath(lowerPoints)} fill="none" stroke="var(--accent-sage)" strokeWidth="2.4" />
          <text x={w - pad.right - 4} y={pad.top + 16} textAnchor="end" className="fill-[var(--accent-primary)] text-[10px] font-mono font-semibold">
            {upperLabel}
          </text>
          <text x={w - pad.right - 4} y={pad.top + 32} textAnchor="end" className="fill-[var(--accent-sage)] text-[10px] font-mono font-semibold">
            {lowerLabel}
          </text>
          <text x={toX(integralRange[0])} y={h - 10} textAnchor="middle" className="fill-[var(--world-text-muted)] text-[10px] font-mono">
            a={integralRange[0]}
          </text>
          <text x={toX(integralRange[1])} y={h - 10} textAnchor="middle" className="fill-[var(--world-text-muted)] text-[10px] font-mono">
            b={integralRange[1]}
          </text>
        </svg>
      </div>
      <p className="text-[11px] world-text-muted leading-relaxed">{caption}</p>
    </figure>
  );
};

const VectorProjectionSvg: React.FC<
  Extract<CsCustomDiagramSpec, { kind: 'vector_projection' }>
> = ({ title, caption, vecA, vecB, labelA, labelB }) => {
  const w = 480;
  const h = 250;
  const ox = 70;
  const oy = 200;
  const scale = 38;
  const dot = vecA[0] * vecB[0] + vecA[1] * vecB[1];
  const bLenSq = vecB[0] * vecB[0] + vecB[1] * vecB[1] || 1;
  const t = dot / bLenSq;
  const proj: [number, number] = [t * vecB[0], t * vecB[1]];

  const px = (x: number) => ox + x * scale;
  const py = (y: number) => oy - y * scale;

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
        <span className="text-[11px] font-mono world-text-muted">
          a·b = {dot} · |proj| = {(Math.abs(dot) / Math.sqrt(bLenSq)).toFixed(2)}
        </span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[300px]" role="img" aria-label={title}>
          <line x1={ox - 20} y1={oy} x2={w - 30} y2={oy} stroke="var(--world-border)" strokeWidth="1.2" />
          <line x1={ox} y1={oy + 20} x2={ox} y2="20" stroke="var(--world-border)" strokeWidth="1.2" />
          {/* b vector */}
          <line x1={ox} y1={oy} x2={px(vecB[0])} y2={py(vecB[1])} stroke="var(--accent-sage)" strokeWidth="3" />
          <circle cx={px(vecB[0])} cy={py(vecB[1])} r="4.5" fill="var(--accent-sage)" />
          <text x={px(vecB[0]) + 8} y={py(vecB[1]) + 4} className="fill-[var(--accent-sage)] text-[11px] font-mono font-semibold">{labelB}</text>
          {/* a vector */}
          <line x1={ox} y1={oy} x2={px(vecA[0])} y2={py(vecA[1])} stroke="var(--accent-primary)" strokeWidth="3" />
          <circle cx={px(vecA[0])} cy={py(vecA[1])} r="4.5" fill="var(--accent-primary)" />
          <text x={px(vecA[0]) + 8} y={py(vecA[1]) - 6} className="fill-[var(--accent-primary)] text-[11px] font-mono font-semibold">{labelA}</text>
          {/* perpendicular drop */}
          <line x1={px(vecA[0])} y1={py(vecA[1])} x2={px(proj[0])} y2={py(proj[1])} stroke="var(--world-text-muted)" strokeWidth="1.8" strokeDasharray="5 4" />
          <circle cx={px(proj[0])} cy={py(proj[1])} r="4" fill="#2b6cb0" />
          <text x={px(proj[0])} y={py(proj[1]) + 18} textAnchor="middle" className="fill-[#2b6cb0] text-[10px] font-mono font-semibold">proj_b(a)</text>
        </svg>
      </div>
      <p className="text-[11px] world-text-muted leading-relaxed">{caption}</p>
    </figure>
  );
};

const GraphTransformExplorerSvg: React.FC<
  Extract<CsCustomDiagramSpec, { kind: 'graph_transform_explorer' }>
> = ({ title, caption, baseType, defaultA, defaultH, defaultK, transformDescription }) => {
  const [a, setA] = useState(defaultA);
  const [hShift, setHShift] = useState(defaultH);
  const [k, setK] = useState(defaultK);
  const [animating, setAnimating] = useState(false);

  React.useEffect(() => {
    if (!animating) return;
    let phase = 0;
    const id = setInterval(() => {
      phase += 0.25;
      setK(Number((Math.sin(phase) * 3).toFixed(1)));
    }, 120);
    return () => clearInterval(id);
  }, [animating]);

  const points = useMemo(() => {
    const out: Array<{ x: number; y: number }> = [];
    for (let x = -5; x <= 5; x += 0.12) {
      const u = x - hShift;
      let y = 0;
      if (baseType === 'quadratic') y = a * u * u + k;
      else if (baseType === 'abs') y = a * Math.abs(u) + k;
      else if (baseType === 'cubic') y = a * (u * u * u - 3 * u) + k;
      else y = a * Math.sin(u) + k;
      if (Number.isFinite(y) && Math.abs(y) < 30) out.push({ x, y });
    }
    return out;
  }, [a, hShift, k, baseType]);

  const w = 520;
  const height = 260;
  const pad = { top: 20, right: 24, bottom: 28, left: 36 };
  const toX = (x: number) => pad.left + ((x + 5) / 10) * (w - pad.left - pad.right);
  const toY = (y: number) => pad.top + ((6 - y) / 12) * (height - pad.top - pad.bottom);

  const d = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(1)} ${toY(p.y).toFixed(1)}`)
    .join(' ');

  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-xs font-semibold world-text">{title}</figcaption>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAnimating((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--world-border)] text-[11px] world-text hover:border-[var(--accent-primary)]"
          >
            {animating ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {animating ? 'Pause Shift' : 'Animate Shift'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAnimating(false);
              setA(defaultA);
              setHShift(defaultH);
              setK(defaultK);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--world-border)] text-[11px] world-text-muted hover:world-text"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-auto min-w-[320px]" role="img" aria-label={title}>
          <defs>
            <clipPath id="tx-clip">
              <rect x={pad.left} y={pad.top} width={w - pad.left - pad.right} height={height - pad.top - pad.bottom} />
            </clipPath>
          </defs>
          {[-4, -2, 0, 2, 4].map((x) => (
            <line key={`gx-${x}`} x1={toX(x)} y1={pad.top} x2={toX(x)} y2={height - pad.bottom} stroke="var(--world-border)" strokeWidth="1" />
          ))}
          {[-4, -2, 0, 2, 4].map((y) => (
            <line key={`gy-${y}`} x1={pad.left} y1={toY(y)} x2={w - pad.right} y2={toY(y)} stroke="var(--world-border)" strokeWidth="1" />
          ))}
          <line x1={pad.left} y1={toY(0)} x2={w - pad.right} y2={toY(0)} stroke="var(--world-text-muted)" strokeWidth="1.8" />
          <line x1={toX(0)} y1={pad.top} x2={toX(0)} y2={height - pad.bottom} stroke="var(--world-text-muted)" strokeWidth="1.8" />
          <g clipPath="url(#tx-clip)">
            <path d={d} fill="none" stroke="var(--accent-primary)" strokeWidth="2.6" strokeLinecap="round" />
            {(baseType === 'quadratic' || baseType === 'abs') && (
              <circle cx={toX(hShift)} cy={toY(k)} r="5.5" fill="var(--accent-sage)" stroke="var(--world-surface)" strokeWidth="2" />
            )}
          </g>
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
        <label className="space-y-1">
          <div className="flex justify-between font-mono world-text-muted">
            <span>Scale a</span>
            <span className="world-text font-semibold">{a.toFixed(1)}</span>
          </div>
          <input type="range" min="-2" max="2" step="0.2" value={a} onChange={(e) => setA(Number(e.target.value))} className="w-full accent-[var(--accent-primary)]" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between font-mono world-text-muted">
            <span>Shift h</span>
            <span className="world-text font-semibold">{hShift.toFixed(1)}</span>
          </div>
          <input type="range" min="-3" max="3" step="0.5" value={hShift} onChange={(e) => setHShift(Number(e.target.value))} className="w-full accent-[var(--accent-primary)]" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between font-mono world-text-muted">
            <span>Shift k</span>
            <span className="world-text font-semibold">{k.toFixed(1)}</span>
          </div>
          <input type="range" min="-4" max="4" step="0.5" value={k} onChange={(e) => setK(Number(e.target.value))} className="w-full accent-[var(--accent-primary)]" />
        </label>
      </div>

      <p className="text-[11px] world-text-muted leading-relaxed">
        {caption} — <span className="world-text">{transformDescription}</span>
      </p>
    </figure>
  );
};

export const CsEntranceSvgDiagram: React.FC<{ item: CsVisualItem }> = ({ item }) => {
  return (
    <div className="space-y-2">
      {item.source === 'khan' ? (
        <KhanVisualRenderer visual={item.spec} />
      ) : item.spec.kind === 'inequality_number_line' ? (
        <InequalityNumberLineSvg {...item.spec} />
      ) : item.spec.kind === 'logic_venn_implication' ? (
        <LogicVennSvg {...item.spec} />
      ) : item.spec.kind === 'complex_plane_rotation' ? (
        <ComplexPlaneRotationSvg {...item.spec} />
      ) : item.spec.kind === 'conic_ellipse_foci' ? (
        <ConicEllipseFociSvg {...item.spec} />
      ) : item.spec.kind === 'area_between_curves' ? (
        <AreaBetweenCurvesSvg {...item.spec} />
      ) : item.spec.kind === 'vector_projection' ? (
        <VectorProjectionSvg {...item.spec} />
      ) : (
        <GraphTransformExplorerSvg {...item.spec} />
      )}
      <div className="text-xs world-text-muted px-1">
        <span className="font-semibold world-text">What this proves: </span>
        <KhanMathText text={item.whatItShows} />
      </div>
    </div>
  );
};
