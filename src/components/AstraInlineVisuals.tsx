import React from 'react';
import { VERIFIED_CHINESE_STROKES } from '../data/verifiedChineseStrokes';
import type { AstraInlineVisualSpec } from '../types/astraMentor';
import { ChineseStrokeOrderDiagram } from './ChineseStrokeOrderDiagram';

const CardShell: React.FC<{ title: string; caption?: string; children: React.ReactNode }> = ({
  title,
  caption,
  children,
}) => (
  <div
    className="rounded-2xl border p-4 space-y-3 my-2"
    style={{
      backgroundColor: 'var(--world-surface)',
      borderColor: 'var(--world-border-strong)',
    }}
  >
    <div className="space-y-0.5">
      <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
        Visual Explanation
      </div>
      <div className="text-sm font-semibold world-text">{title}</div>
    </div>
    {children}
    {caption ? <p className="text-[11px] world-text-muted leading-relaxed">{caption}</p> : null}
  </div>
);

const GermanCasesDiagram: React.FC = () => {
  const rows = [
    { name: 'Nominativ', role: 'Subject (Who?)', m: 'der', f: 'die', n: 'das', pl: 'die', accent: 'var(--accent-primary)' },
    { name: 'Akkusativ', role: 'Direct Object (Whom/What?)', m: 'den', f: 'die', n: 'das', pl: 'die', accent: 'var(--accent-rose)' },
    { name: 'Dativ', role: 'Indirect Object (To whom?)', m: 'dem', f: 'der', n: 'dem', pl: 'den (+n)', accent: 'var(--accent-brass)' },
    { name: 'Genitiv', role: 'Possession (Whose?)', m: 'des (+s)', f: 'der', n: 'des (+s)', pl: 'der', accent: 'var(--accent-sage)' },
  ];
  return (
    <div className="overflow-x-auto">
      <svg viewBox="0 0 640 205" className="w-full min-w-[440px] h-auto" role="img" aria-label="German four cases definite article chart">
        {/* Header */}
        <rect x="0" y="0" width="640" height="36" rx="8" fill="var(--world-surface-soft)" stroke="var(--world-border)" />
        <text x="16" y="22" fontSize="12" fontWeight="700" fill="var(--world-text)">Case &amp; Role</text>
        <text x="275" y="22" fontSize="12" fontWeight="700" fill="var(--world-text)" textAnchor="middle">Masc (der)</text>
        <text x="380" y="22" fontSize="12" fontWeight="700" fill="var(--world-text)" textAnchor="middle">Fem (die)</text>
        <text x="485" y="22" fontSize="12" fontWeight="700" fill="var(--world-text)" textAnchor="middle">Neut (das)</text>
        <text x="585" y="22" fontSize="12" fontWeight="700" fill="var(--world-text)" textAnchor="middle">Plural</text>
        {rows.map((r, idx) => {
          const y = 44 + idx * 40;
          return (
            <g key={r.name}>
              <rect x="0" y={y} width="640" height="34" rx="7" fill="var(--world-bg)" stroke="var(--world-border)" />
              <rect x="0" y={y} width="5" height="34" rx="2" fill={r.accent} />
              <text x="16" y={y + 15} fontSize="12" fontWeight="700" fill="var(--world-text)">{r.name}</text>
              <text x="16" y={y + 28} fontSize="10" fill="var(--world-text-muted)">{r.role}</text>
              <text x="275" y={y + 21} fontSize="13" fontWeight={idx === 1 || idx === 2 ? '700' : '500'} fill={idx === 1 ? 'var(--accent-rose)' : idx === 2 ? 'var(--accent-brass)' : 'var(--world-text)'} textAnchor="middle">{r.m}</text>
              <text x="380" y={y + 21} fontSize="13" fontWeight="500" fill="var(--world-text)" textAnchor="middle">{r.f}</text>
              <text x="485" y={y + 21} fontSize="13" fontWeight="500" fill="var(--world-text)" textAnchor="middle">{r.n}</text>
              <text x="585" y={y + 21} fontSize="13" fontWeight="500" fill="var(--world-text)" textAnchor="middle">{r.pl}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const GermanWordOrderDiagram: React.FC<{ clauseLead?: string; verbFinal?: string }> = ({
  clauseLead = 'weil',
  verbFinal = 'lerne',
}) => (
  <svg viewBox="0 0 640 165" className="w-full h-auto" role="img" aria-label="German main clause verb second versus subordinate clause verb final">
    {/* Row 1: Main clause V2 */}
    <text x="8" y="18" fontSize="11" fontWeight="700" fill="var(--world-text-muted)">MAIN CLAUSE — Verb always sits in Position 2 (V2)</text>
    {[
      { x: 8, w: 120, label: 'Pos 1 · Topic', word: 'Heute', hi: false },
      { x: 138, w: 145, label: 'Pos 2 · VERB', word: verbFinal, hi: true },
      { x: 293, w: 130, label: 'Subject', word: 'ich', hi: false },
      { x: 433, w: 195, label: 'Rest of sentence', word: 'für TestDaF Deutsch.', hi: false },
    ].map((b) => (
      <g key={b.label}>
        <rect
          x={b.x}
          y="26"
          width={b.w}
          height="46"
          rx="9"
          fill={b.hi ? 'color-mix(in srgb, var(--accent-primary) 16%, var(--world-surface))' : 'var(--world-surface-soft)'}
          stroke={b.hi ? 'var(--accent-primary)' : 'var(--world-border)'}
          strokeWidth={b.hi ? 1.8 : 1}
        />
        <text x={b.x + 12} y="42" fontSize="9.5" fontWeight="700" fill={b.hi ? 'var(--accent-primary)' : 'var(--world-text-soft)'}>{b.label}</text>
        <text x={b.x + 12} y="61" fontSize="13" fontWeight="600" fill="var(--world-text)">{b.word}</text>
      </g>
    ))}

    {/* Row 2: Subordinate clause verb-final */}
    <text x="8" y="102" fontSize="11" fontWeight="700" fill="var(--world-text-muted)">SUBORDINATE CLAUSE (Nebensatz) — Verb kicked to the VERY END</text>
    {[
      { x: 8, w: 115, label: 'Connector', word: clauseLead, hi: true, accent: 'var(--accent-brass)' },
      { x: 133, w: 115, label: 'Subject', word: 'ich', hi: false, accent: '' },
      { x: 258, w: 210, label: 'Middle field', word: 'jeden Tag Deutsch', hi: false, accent: '' },
      { x: 478, w: 150, label: 'END · VERB', word: `${verbFinal}.`, hi: true, accent: 'var(--accent-rose)' },
    ].map((b) => (
      <g key={b.label}>
        <rect
          x={b.x}
          y="110"
          width={b.w}
          height="46"
          rx="9"
          fill={b.hi ? `color-mix(in srgb, ${b.accent} 14%, var(--world-surface))` : 'var(--world-surface-soft)'}
          stroke={b.hi ? b.accent : 'var(--world-border)'}
          strokeWidth={b.hi ? 1.8 : 1}
        />
        <text x={b.x + 12} y="126" fontSize="9.5" fontWeight="700" fill={b.hi ? b.accent : 'var(--world-text-soft)'}>{b.label}</text>
        <text x={b.x + 12} y="145" fontSize="13" fontWeight="600" fill="var(--world-text)">{b.word}</text>
      </g>
    ))}
  </svg>
);

const GermanSeparableVerbDiagram: React.FC<{ infinitive?: string; prefix?: string; stem?: string }> = ({
  infinitive = 'aufstehen',
  prefix = 'auf',
  stem = 'stehe',
}) => (
  <svg viewBox="0 0 640 120" className="w-full h-auto" role="img" aria-label="German separable verb bracket diagram">
    <rect x="8" y="8" width="180" height="36" rx="8" fill="var(--world-surface-soft)" stroke="var(--world-border)" />
    <text x="98" y="30" fontSize="13" fontWeight="700" fill="var(--world-text)" textAnchor="middle">
      Infinitive: {prefix} · {infinitive.slice(prefix.length)}
    </text>
    <path d="M 196 26 L 236 26" stroke="var(--accent-primary)" strokeWidth="2" />
    <polygon points="236,21 246,26 236,31" fill="var(--accent-primary)" />
    <text x="256" y="30" fontSize="11.5" fontWeight="600" fill="var(--world-text-muted)">Splits into sentence bracket (Satzklammer):</text>

    {[
      { x: 8, w: 96, word: 'Ich', label: 'Subject', color: 'var(--world-border)' },
      { x: 114, w: 135, word: stem, label: 'Pos 2 · STEM', color: 'var(--accent-primary)' },
      { x: 259, w: 225, word: 'um 7 Uhr morgens', label: 'Middle field', color: 'var(--world-border)' },
      { x: 494, w: 138, word: `${prefix}.`, label: 'END · PREFIX', color: 'var(--accent-rose)' },
    ].map((b) => (
      <g key={b.label}>
        <rect x={b.x} y="62" width={b.w} height="48" rx="9" fill="var(--world-bg)" stroke={b.color} strokeWidth={b.color === 'var(--world-border)' ? 1 : 2} />
        <text x={b.x + 12} y="78" fontSize="9.5" fontWeight="700" fill="var(--world-text-soft)">{b.label}</text>
        <text x={b.x + 12} y="98" fontSize="14" fontWeight="700" fill="var(--world-text)">{b.word}</text>
      </g>
    ))}
  </svg>
);

const GermanUmlautEszettDiagram: React.FC = () => (
  <svg viewBox="0 0 640 112" className="w-full h-auto" role="img" aria-label="German umlauts and Eszett height and placement comparison">
    {[
      { sym: 'ä / Ä', tip: '2 crisp dots centered above', ex: 'Universität' },
      { sym: 'ö / Ö', tip: 'Closed oval + twin dots', ex: 'Lösung' },
      { sym: 'ü / Ü', tip: 'Clear right stem + dots', ex: 'Übung' },
      { sym: 'ß', tip: 'Tall ascender · NOT "B"', ex: 'Straße · groß' },
    ].map((item, idx) => {
      const x = 8 + idx * 158;
      return (
        <g key={item.sym}>
          <rect x={x} y="8" width="148" height="96" rx="12" fill="var(--world-surface-soft)" stroke="var(--world-border)" />
          <line x1={x + 16} y1="62" x2={x + 132} y2="62" stroke="var(--world-border-strong)" strokeWidth="1" strokeDasharray="3 3" />
          <text x={x + 74} y="56" fontSize="28" fontWeight="700" fill="var(--accent-primary)" textAnchor="middle">{item.sym}</text>
          <text x={x + 74} y="79" fontSize="10" fill="var(--world-text-muted)" textAnchor="middle">{item.tip}</text>
          <text x={x + 74} y="94" fontSize="11" fontWeight="600" fill="var(--world-text)" textAnchor="middle">{item.ex}</text>
        </g>
      );
    })}
  </svg>
);

const MathFunctionPlot: React.FC<{
  plot: NonNullable<AstraInlineVisualSpec['mathPlot']>;
}> = ({ plot }) => {
  const xMin = plot.xMin ?? -5;
  const xMax = plot.xMax ?? 5;
  const a = plot.a ?? 1;
  const b = plot.b ?? 0;
  const c = plot.c ?? 0;

  const evalFn = (x: number): number => {
    if (plot.fnType === 'linear') return a * x + b;
    if (plot.fnType === 'exponential') return Math.pow(2, x * 0.6) * a + c;
    if (plot.fnType === 'sine') return Math.sin(x) * a * 2 + c;
    return a * x * x + b * x + c;
  };

  const samples: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= 80; i++) {
    const x = xMin + ((xMax - xMin) * i) / 80;
    const y = evalFn(x);
    if (Number.isFinite(y)) samples.push({ x, y });
  }
  const ys = samples.map((s) => s.y);
  const yMin = Math.min(-2, ...ys);
  const yMax = Math.max(2, ...ys);
  const spanY = Math.max(1, yMax - yMin);

  const sx = (x: number) => 40 + ((x - xMin) / Math.max(0.1, xMax - xMin)) * 560;
  const sy = (y: number) => 185 - ((y - yMin) / spanY) * 155;
  const pathD = samples
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.x).toFixed(1)} ${sy(pt.y).toFixed(1)}`)
    .join(' ');
  const axisX = sy(0);
  const axisY = sx(0);

  return (
    <svg viewBox="0 0 640 215" className="w-full h-auto" role="img" aria-label={`Graph of ${plot.formulaLabel}`}>
      <rect x="0" y="0" width="640" height="215" rx="12" fill="var(--world-surface-soft)" stroke="var(--world-border)" />
      {axisX >= 25 && axisX <= 190 && (
        <line x1="35" y1={axisX} x2="605" y2={axisX} stroke="var(--world-border-strong)" strokeWidth="1.2" />
      )}
      {axisY >= 35 && axisY <= 605 && (
        <line x1={axisY} y1="22" x2={axisY} y2="195" stroke="var(--world-border-strong)" strokeWidth="1.2" />
      )}
      <path d={pathD} fill="none" stroke="var(--accent-primary)" strokeWidth="2.8" strokeLinecap="round" />
      {plot.highlightPoint && (
        <g>
          <circle
            cx={sx(plot.highlightPoint.x)}
            cy={sy(plot.highlightPoint.y)}
            r="5"
            fill="var(--accent-rose)"
            stroke="var(--world-surface)"
            strokeWidth="1.5"
          />
          <text
            x={sx(plot.highlightPoint.x) + 8}
            y={sy(plot.highlightPoint.y) - 6}
            fontSize="11"
            fontWeight="700"
            fill="var(--world-text)"
          >
            {plot.highlightPoint.label}
          </text>
        </g>
      )}
      <text x="52" y="24" fontSize="12" fontWeight="700" fill="var(--world-text)">
        {plot.formulaLabel}
      </text>
    </svg>
  );
};

const CsFlowchartSvg: React.FC<{
  steps: NonNullable<AstraInlineVisualSpec['flowSteps']>;
}> = ({ steps }) => (
  <div className="flex flex-wrap items-center gap-2">
    {steps.map((st, idx) => (
      <React.Fragment key={idx}>
        <div
          className="rounded-xl border px-3 py-2 text-xs min-w-[110px]"
          style={{
            backgroundColor:
              st.kind === 'decision'
                ? 'color-mix(in srgb, var(--accent-brass) 14%, var(--world-surface))'
                : st.kind === 'start' || st.kind === 'end'
                ? 'color-mix(in srgb, var(--accent-primary) 14%, var(--world-surface))'
                : 'var(--world-surface-soft)',
            borderColor:
              st.kind === 'decision' ? 'var(--accent-brass)' : 'var(--world-border-strong)',
          }}
        >
          <div className="font-semibold world-text">{st.label}</div>
          {st.detail ? <div className="text-[11px] world-text-muted mt-0.5">{st.detail}</div> : null}
        </div>
        {idx < steps.length - 1 && (
          <span className="text-sm font-bold" style={{ color: 'var(--accent-primary)' }} aria-hidden="true">
            →
          </span>
        )}
      </React.Fragment>
    ))}
  </div>
);

const ReadinessGapSvg: React.FC<{
  bars: NonNullable<AstraInlineVisualSpec['readinessBars']>;
}> = ({ bars }) => (
  <div className="space-y-2.5">
    {bars.map((bar) => {
      const hasScore = typeof bar.actualPct === 'number' && Number.isFinite(bar.actualPct);
      const actual = hasScore ? Math.max(0, Math.min(100, Math.round(bar.actualPct!))) : 0;
      const target = Math.max(10, Math.min(100, Math.round(bar.targetPct || 80)));
      const gap = hasScore ? Math.max(0, target - actual) : null;
      return (
        <div key={bar.label} className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium world-text">{bar.label}</span>
            <span className="tabular-nums world-text-muted">
              {hasScore ? (
                <>
                  <strong className="world-text">{actual}%</strong> / {target}% target
                  {gap! > 0 ? (
                    <span style={{ color: 'var(--accent-rose)' }}> · -{gap}% gap</span>
                  ) : (
                    <span style={{ color: 'var(--accent-sage)' }}> · Target met</span>
                  )}
                </>
              ) : (
                <span className="font-medium" style={{ color: 'var(--accent-brass)' }}>
                  Unassessed{bar.statusNote && bar.statusNote !== 'Unassessed' ? ` (${bar.statusNote})` : ''}
                </span>
              )}
            </span>
          </div>
          <div
            className="relative h-3 rounded-full overflow-hidden border"
            style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
          >
            {hasScore && (
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${actual}%`,
                  backgroundColor: actual >= target ? 'var(--accent-sage)' : 'var(--accent-primary)',
                }}
              />
            )}
            <div
              className="absolute top-0 bottom-0 w-0.5"
              style={{ left: `${target}%`, backgroundColor: 'var(--accent-rose)' }}
              title={`Target: ${target}%`}
            />
          </div>
        </div>
      );
    })}
  </div>
);

export const AstraInlineVisuals: React.FC<{ visuals: AstraInlineVisualSpec[] }> = ({ visuals }) => {
  if (!visuals || visuals.length === 0) return null;

  return (
    <div className="space-y-3 mt-3">
      {visuals.map((v, idx) => {
        if (v.kind === 'chinese_tianzige') {
          const validChars = (v.chineseChars ?? [])
            .map((ch) => String(ch).trim())
            .filter((ch) => ch.length > 0 && (Boolean(VERIFIED_CHINESE_STROKES[ch]) || /^\p{Script=Han}$/u.test(ch)));
          if (validChars.length === 0) return null;
          return (
            <CardShell key={idx} title={v.title} caption={v.caption}>
              <ChineseStrokeOrderDiagram charList={validChars} />
            </CardShell>
          );
        }
        if (v.kind === 'german_cases') {
          return (
            <CardShell key={idx} title={v.title} caption={v.caption}>
              <GermanCasesDiagram />
            </CardShell>
          );
        }
        if (v.kind === 'german_word_order') {
          return (
            <CardShell key={idx} title={v.title} caption={v.caption}>
              <GermanWordOrderDiagram
                clauseLead={v.germanExample?.clauseLead}
                verbFinal={v.germanExample?.verbFinal}
              />
            </CardShell>
          );
        }
        if (v.kind === 'german_separable_verb') {
          return (
            <CardShell key={idx} title={v.title} caption={v.caption}>
              <GermanSeparableVerbDiagram
                infinitive={v.germanExample?.infinitive}
                prefix={v.germanExample?.prefix}
                stem={v.germanExample?.stem}
              />
            </CardShell>
          );
        }
        if (v.kind === 'german_umlaut_eszett') {
          return (
            <CardShell key={idx} title={v.title} caption={v.caption}>
              <GermanUmlautEszettDiagram />
            </CardShell>
          );
        }
        if (v.kind === 'math_function' && v.mathPlot) {
          return (
            <CardShell key={idx} title={v.title} caption={v.caption}>
              <MathFunctionPlot plot={v.mathPlot} />
            </CardShell>
          );
        }
        if (v.kind === 'cs_flowchart' && v.flowSteps && v.flowSteps.length > 0) {
          return (
            <CardShell key={idx} title={v.title} caption={v.caption}>
              <CsFlowchartSvg steps={v.flowSteps} />
            </CardShell>
          );
        }
        if (v.kind === 'readiness_gap' && v.readinessBars && v.readinessBars.length > 0) {
          return (
            <CardShell key={idx} title={v.title} caption={v.caption}>
              <ReadinessGapSvg bars={v.readinessBars} />
            </CardShell>
          );
        }
        return null;
      })}
    </div>
  );
};
