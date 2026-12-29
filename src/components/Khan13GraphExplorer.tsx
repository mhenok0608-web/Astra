import React, { useMemo, useState } from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { compileMathExpression } from '../utils/safeMathParser';

interface Khan13GraphExplorerProps {
  initialExpressions?: string[];
  compact?: boolean;
}

const LINE_COLORS = ['var(--accent-sky)', 'var(--accent-earth)', 'var(--accent-sage)'];

export const Khan13GraphExplorer: React.FC<Khan13GraphExplorerProps> = ({
  initialExpressions = ['x^2 - 4', '2*x - 1'],
  compact = false,
}) => {
  const [exprs, setExprs] = useState<string[]>([
    initialExpressions[0] ?? 'x^2 - 4',
    initialExpressions[1] ?? '2*x - 1',
    initialExpressions[2] ?? '',
  ]);
  const [paramA, setParamA] = useState(1);
  const [paramB, setParamB] = useState(0);
  const [paramC, setParamC] = useState(0);
  const [range, setRange] = useState(8);
  const [hoverX, setHoverX] = useState<number | null>(null);

  const width = 460;
  const height = compact ? 240 : 280;
  const pad = 28;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  const toSvgX = (x: number) => pad + ((x + range) / (2 * range)) * innerW;
  const toSvgY = (y: number) => pad + ((range - y) / (2 * range)) * innerH;

  const compiled = useMemo(() => exprs.map((e) => compileMathExpression(e)), [exprs]);

  const usesParam = (key: 'a' | 'b' | 'c') =>
    exprs.some((e) => new RegExp(`\\b${key}\\b`, 'i').test(e));

  const gridTicks = useMemo(() => {
    const step = range <= 5 ? 1 : range <= 12 ? 2 : 4;
    const ticks: number[] = [];
    for (let v = -Math.floor(range / step) * step; v <= range; v += step) {
      ticks.push(v);
    }
    return ticks;
  }, [range]);

  const paths = useMemo(() => {
    const samples = 240;
    return compiled.map((fn) => {
      if (!fn) return '';
      const segs: string[] = [];
      let penDown = false;
      for (let i = 0; i <= samples; i++) {
        const x = -range + (i / samples) * (2 * range);
        const y = fn({ x, a: paramA, b: paramB, c: paramC });
        if (!Number.isFinite(y) || Math.abs(y) > range * 3.5) {
          penDown = false;
          continue;
        }
        const sx = toSvgX(x);
        const sy = Math.max(pad - 12, Math.min(height - pad + 12, toSvgY(y)));
        segs.push(`${penDown ? 'L' : 'M'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
        penDown = true;
      }
      return segs.join(' ');
    });
  }, [compiled, range, paramA, paramB, paramC, height]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const xVal = ((relX - pad) / innerW) * (2 * range) - range;
    if (xVal >= -range && xVal <= range) {
      setHoverX(Number(xVal.toFixed(2)));
    }
  };

  return (
    <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold world-text">
          Desmos-Style Interactive Grapher
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setRange((r) => Math.max(2, Math.round(r * 0.7)))}
            className="rounded-lg border border-[var(--world-border)] p-1 world-text-muted hover:text-[var(--world-text)]"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setRange((r) => Math.min(24, Math.round(r * 1.4)))}
            className="rounded-lg border border-[var(--world-border)] p-1 world-text-muted hover:text-[var(--world-text)]"
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setRange(8);
              setParamA(1);
              setParamB(0);
              setParamC(0);
            }}
            className="rounded-lg border border-[var(--world-border)] p-1 world-text-muted hover:text-[var(--world-text)]"
            title="Reset window"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expression inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {['f(x)', 'g(x)', 'h(x)'].map((label, idx) => (
          <div key={label} className="flex items-center gap-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-2 py-1">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: LINE_COLORS[idx] }}
            />
            <span className="text-[11px] font-semibold world-text-muted">{label}=</span>
            <input
              type="text"
              value={exprs[idx]}
              onChange={(e) => {
                const next = [...exprs];
                next[idx] = e.target.value;
                setExprs(next);
              }}
              placeholder={idx === 2 ? 'e.g. a*(x-b)^2+c' : 'expression'}
              className="w-full bg-transparent text-xs world-text focus:outline-none font-mono"
            />
          </div>
        ))}
      </div>

      {/* Parameter sliders when a, b, or c appears */}
      {(usesParam('a') || usesParam('b') || usesParam('c')) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-2.5 text-[11px]">
          {usesParam('a') && (
            <label className="space-y-0.5 world-text-muted">
              <div className="flex justify-between"><span>a</span><strong className="world-text">{paramA.toFixed(1)}</strong></div>
              <input type="range" min={-5} max={5} step={0.1} value={paramA} onChange={(e) => setParamA(Number(e.target.value))} className="w-full" />
            </label>
          )}
          {usesParam('b') && (
            <label className="space-y-0.5 world-text-muted">
              <div className="flex justify-between"><span>b</span><strong className="world-text">{paramB.toFixed(1)}</strong></div>
              <input type="range" min={-6} max={6} step={0.1} value={paramB} onChange={(e) => setParamB(Number(e.target.value))} className="w-full" />
            </label>
          )}
          {usesParam('c') && (
            <label className="space-y-0.5 world-text-muted">
              <div className="flex justify-between"><span>c</span><strong className="world-text">{paramC.toFixed(1)}</strong></div>
              <input type="range" min={-6} max={6} step={0.1} value={paramC} onChange={(e) => setParamC(Number(e.target.value))} className="w-full" />
            </label>
          )}
        </div>
      )}

      {/* SVG Plot */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] cursor-crosshair select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverX(null)}
      >
        <defs>
          <clipPath id="khan13-plot-clip">
            <rect x={pad} y={pad} width={innerW} height={innerH} />
          </clipPath>
        </defs>

        {/* Grid lines */}
        {gridTicks.map((t) => (
          <g key={`g-${t}`}>
            <line
              x1={toSvgX(t)} y1={pad} x2={toSvgX(t)} y2={height - pad}
              stroke="var(--world-border)" strokeWidth={t === 0 ? 1.5 : 0.75}
              opacity={t === 0 ? 1 : 0.65}
            />
            <line
              x1={pad} y1={toSvgY(t)} x2={width - pad} y2={toSvgY(t)}
              stroke="var(--world-border)" strokeWidth={t === 0 ? 1.5 : 0.75}
              opacity={t === 0 ? 1 : 0.65}
            />
            {t !== 0 && (
              <>
                <text x={toSvgX(t)} y={height - pad + 14} textAnchor="middle" fontSize="9" fill="var(--world-text-muted)">
                  {t}
                </text>
                <text x={pad - 6} y={toSvgY(t) + 3} textAnchor="end" fontSize="9" fill="var(--world-text-muted)">
                  {t}
                </text>
              </>
            )}
          </g>
        ))}

        {/* Plotted Curves */}
        <g clipPath="url(#khan13-plot-clip)">
          {paths.map((d, idx) =>
            d ? (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke={LINE_COLORS[idx]}
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null
          )}

          {/* Hover vertical trace & intersection dots */}
          {hoverX !== null && (
            <>
              <line
                x1={toSvgX(hoverX)} y1={pad} x2={toSvgX(hoverX)} y2={height - pad}
                stroke="var(--world-text-muted)" strokeWidth="1" strokeDasharray="3 3"
              />
              {compiled.map((fn, idx) => {
                if (!fn) return null;
                const y = fn({ x: hoverX, a: paramA, b: paramB, c: paramC });
                if (!Number.isFinite(y) || Math.abs(y) > range) return null;
                return (
                  <circle
                    key={`dot-${idx}`}
                    cx={toSvgX(hoverX)}
                    cy={toSvgY(y)}
                    r="4"
                    fill={LINE_COLORS[idx]}
                    stroke="var(--world-surface)"
                    strokeWidth="1.5"
                  />
                );
              })}
            </>
          )}
        </g>
      </svg>

      {/* Live readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] world-text-muted">
        <span>Hover graph to trace coordinates. Supports +, −, *, /, ^, sin, cos, tan, sqrt, abs, ln, log, exp, pi, e, and sliders a/b/c.</span>
        {hoverX !== null && (
          <div className="flex flex-wrap gap-2 font-mono font-semibold world-text">
            <span>x={hoverX.toFixed(2)}</span>
            {compiled.map((fn, idx) => {
              if (!fn || !exprs[idx].trim()) return null;
              const y = fn({ x: hoverX, a: paramA, b: paramB, c: paramC });
              return (
                <span key={idx} style={{ color: LINE_COLORS[idx] }}>
                  {['f', 'g', 'h'][idx]}={Number.isFinite(y) ? y.toFixed(2) : 'undef'}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
