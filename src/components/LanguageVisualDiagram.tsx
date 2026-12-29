import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { LanguageDiagramSpec } from '../types/languageAcademy';

interface LanguageVisualDiagramProps {
  spec: LanguageDiagramSpec;
  onSpeak?: (text: string, lang?: string) => void;
}

export const LanguageVisualDiagram: React.FC<LanguageVisualDiagramProps> = ({ spec, onSpeak }) => {
  const [selectedCharIdx, setSelectedCharIdx] = useState(0);

  if (spec.kind === 'chinese_tones') {
    const tones = [
      { num: '1st', mark: 'mā (5–5)', meaning: 'High & flat', path: 'M 14 24 L 86 24', color: 'var(--accent-primary)', sample: '妈' },
      { num: '2nd', mark: 'má (3–5)', meaning: 'Rising', path: 'M 14 58 L 86 22', color: '#2b6cb0', sample: '麻' },
      { num: '3rd', mark: 'mǎ (2–1–4)', meaning: 'Low dipping', path: 'M 14 66 Q 46 92 86 38', color: 'var(--accent-sage)', sample: '马' },
      { num: '4th', mark: 'mà (5–1)', meaning: 'Sharp falling', path: 'M 14 20 L 86 82', color: '#b7791f', sample: '骂' },
      { num: 'Neutral', mark: 'ma', meaning: 'Light & short', path: 'M 42 54 L 58 54', color: 'var(--world-text-muted)', sample: '吗' },
    ];
    return (
      <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2.5">
        <figcaption className="text-xs font-semibold world-text">{spec.title}</figcaption>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {tones.map((t) => (
            <button
              key={t.num}
              type="button"
              onClick={() => onSpeak?.(t.sample, 'zh-CN')}
              className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2 text-center hover:border-[var(--accent-primary)] transition space-y-1"
            >
              <div className="text-[10px] font-semibold world-text-muted flex items-center justify-center gap-1">
                {t.num} {onSpeak && <Volume2 className="w-3 h-3 text-[var(--accent-primary)]" />}
              </div>
              <svg viewBox="0 0 100 96" className="w-full h-14">
                {[20, 38, 56, 74].map((y) => (
                  <line key={y} x1="8" y1={y} x2="92" y2={y} stroke="var(--world-border)" strokeWidth="1" strokeDasharray="3 3" />
                ))}
                <path d={t.path} fill="none" stroke={t.color} strokeWidth="5" strokeLinecap="round" />
              </svg>
              <div className="text-xs font-semibold world-text">{t.mark}</div>
              <div className="text-[10px] world-text-muted">{t.meaning}</div>
            </button>
          ))}
        </div>
        <p className="text-[11px] world-text-muted">{spec.caption} (Tap a tone card to hear browser speech synthesis.)</p>
      </figure>
    );
  }

  if (spec.kind === 'hanzi_grid') {
    const active = spec.characters[selectedCharIdx] ?? spec.characters[0];
    return (
      <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3">
        <figcaption className="text-xs font-semibold world-text">{spec.title}</figcaption>
        <div className="flex flex-wrap gap-2">
          {spec.characters.map((ch, idx) => (
            <button
              key={ch.char}
              type="button"
              onClick={() => setSelectedCharIdx(idx)}
              className={`px-3 py-1.5 rounded-lg border text-sm font-medium ${
                idx === selectedCharIdx
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 world-text'
                  : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted'
              }`}
            >
              {ch.char} <span className="text-[10px] ml-1">{ch.pinyin}</span>
            </button>
          ))}
        </div>
        {active && (
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="relative w-32 h-32 shrink-0 rounded-lg border-2 border-rose-500/45 bg-[var(--world-surface-soft)] flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
                <line x1="50" y1="0" x2="50" y2="100" stroke="#e53e3e" strokeOpacity="0.28" strokeDasharray="4 4" />
                <line x1="0" y1="50" x2="100" y2="50" stroke="#e53e3e" strokeOpacity="0.28" strokeDasharray="4 4" />
                <line x1="0" y1="0" x2="100" y2="100" stroke="#e53e3e" strokeOpacity="0.14" strokeDasharray="4 4" />
                <line x1="100" y1="0" x2="0" y2="100" stroke="#e53e3e" strokeOpacity="0.14" strokeDasharray="4 4" />
              </svg>
              <span className="relative text-6xl font-serif world-text select-none">{active.char}</span>
            </div>
            <div className="text-xs space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold world-text">{active.char}</span>
                <span className="font-mono text-[var(--accent-primary)]">{active.pinyin}</span>
                {onSpeak && (
                  <button
                    type="button"
                    onClick={() => onSpeak(active.char, 'zh-CN')}
                    className="p-1 rounded border border-[var(--world-border)] hover:border-[var(--accent-primary)]"
                    title="Hear pronunciation"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  </button>
                )}
              </div>
              <div className="world-text"><strong>Meaning:</strong> {active.meaning}</div>
              <div className="world-text-muted">
                <strong>Structure:</strong> {active.structure} · <strong>Radical:</strong> {active.radical} · <strong>Strokes:</strong> {active.strokeCount}
              </div>
              <div className="text-[11px] world-text-muted">
                <strong>Stroke Order:</strong>{' '}
                {active.strokeOrderSteps.join(' → ')}
              </div>
            </div>
          </div>
        )}
        <p className="text-[11px] world-text-muted">{spec.caption}</p>
      </figure>
    );
  }

  if (spec.kind === 'german_cases') {
    const rows = [
      { c: 'Nom', q: 'Wer? / Was? (Subject)', m: 'der / ein', f: 'die / eine', n: 'das / ein', pl: 'die / —' },
      { c: 'Akk', q: 'Wen? / Was? (Direct obj.)', m: 'den / einen', f: 'die / eine', n: 'das / ein', pl: 'die / —' },
      { c: 'Dat', q: 'Wem? (Indirect obj.)', m: 'dem / einem', f: 'der / einer', n: 'dem / einem', pl: 'den / — (+n)' },
      { c: 'Gen', q: 'Wessen? (Possession)', m: 'des / eines (+s)', f: 'der / einer', n: 'des / eines (+s)', pl: 'der / —' },
    ];
    return (
      <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2.5 overflow-x-auto">
        <figcaption className="text-xs font-semibold world-text">{spec.title}</figcaption>
        <table className="w-full text-[11px] border-collapse min-w-[440px]">
          <thead>
            <tr className="border-b border-[var(--world-border)] text-left world-text-muted">
              <th className="py-1.5 pr-2">Case</th>
              <th className="py-1.5 pr-2">Question</th>
              <th className="py-1.5 pr-2">Masc (der)</th>
              <th className="py-1.5 pr-2">Fem (die)</th>
              <th className="py-1.5 pr-2">Neut (das)</th>
              <th className="py-1.5">Plural</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.c}
                className={`border-b border-[var(--world-border)]/60 ${
                  spec.highlightCase === r.c ? 'bg-[var(--accent-primary)]/10 font-semibold world-text' : 'world-text-muted'
                }`}
              >
                <td className="py-2 pr-2 font-mono text-[var(--accent-primary)] font-semibold">{r.c}</td>
                <td className="py-2 pr-2">{r.q}</td>
                <td className="py-2 pr-2 font-mono">{r.m}</td>
                <td className="py-2 pr-2 font-mono">{r.f}</td>
                <td className="py-2 pr-2 font-mono">{r.n}</td>
                <td className="py-2 font-mono">{r.pl}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] world-text-muted">{spec.caption}</p>
      </figure>
    );
  }

  if (spec.kind === 'german_word_order') {
    return (
      <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3">
        <figcaption className="text-xs font-semibold world-text">{spec.title}</figcaption>
        <div className="space-y-2.5">
          {spec.examples.map((ex, idx) => (
            <div key={idx} className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-1.5">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
                {ex.clauseType}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ex.slots.map((s, sIdx) => (
                  <div
                    key={sIdx}
                    className={`rounded-md border px-2 py-1 text-center ${
                      s.highlight
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15'
                        : 'border-[var(--world-border)] bg-[var(--world-surface)]'
                    }`}
                  >
                    <div className="text-[9px] uppercase tracking-wider world-text-muted">{s.role}</div>
                    <div className="text-xs font-semibold world-text">{s.text}</div>
                  </div>
                ))}
              </div>
              <div className="text-[11px] world-text-muted italic">{ex.translation}</div>
            </div>
          ))}
        </div>
        <p className="text-[11px] world-text-muted">{spec.caption}</p>
      </figure>
    );
  }

  if (spec.kind === 'english_syntax') {
    return (
      <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3">
        <figcaption className="text-xs font-semibold world-text">{spec.title}</figcaption>
        <div className="space-y-2.5">
          {spec.sentences.map((sen, idx) => (
            <div key={idx} className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-1.5">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
                {sen.label}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sen.chunks.map((c, cIdx) => (
                  <div
                    key={cIdx}
                    className={`rounded-md border px-2 py-1 ${
                      c.accent
                        ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)]/15'
                        : 'border-[var(--world-border)] bg-[var(--world-surface)]'
                    }`}
                  >
                    <div className="text-[9px] uppercase world-text-muted">{c.role}</div>
                    <div className="text-xs font-medium world-text">{c.text}</div>
                  </div>
                ))}
              </div>
              <div className="text-[11px] world-text-muted">{sen.note}</div>
            </div>
          ))}
        </div>
        <p className="text-[11px] world-text-muted">{spec.caption}</p>
      </figure>
    );
  }

  if (spec.kind === 'grafik_chart') {
    const maxVal = Math.max(10, ...spec.bars.flatMap((b) => [b.value2020, b.value2025]));
    const w = 540;
    const h = 230;
    const pad = { top: 24, right: 20, bottom: 44, left: 42 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;
    const groupW = plotW / spec.bars.length;

    return (
      <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
        <div>
          <figcaption className="text-xs font-semibold world-text">{spec.title}</figcaption>
          <div className="text-[11px] world-text-muted">{spec.subtitle} · {spec.unitLabel}</div>
        </div>
        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto min-w-[340px]" role="img" aria-label={spec.title}>
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = pad.top + plotH * (1 - t);
              return (
                <g key={t}>
                  <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke="var(--world-border)" strokeWidth="1" />
                  <text x={pad.left - 6} y={y + 3} textAnchor="end" className="fill-[var(--world-text-soft)] text-[10px] font-mono">
                    {Math.round(maxVal * t)}
                  </text>
                </g>
              );
            })}
            {spec.bars.map((b, i) => {
              const gx = pad.left + i * groupW + groupW * 0.18;
              const bw = groupW * 0.28;
              const h1 = (b.value2020 / maxVal) * plotH;
              const h2 = (b.value2025 / maxVal) * plotH;
              return (
                <g key={b.label}>
                  <rect x={gx} y={pad.top + plotH - h1} width={bw} height={h1} rx="3" fill="#4f7cac" />
                  <text x={gx + bw / 2} y={pad.top + plotH - h1 - 4} textAnchor="middle" className="fill-[var(--world-text)] text-[9px] font-mono">
                    {b.value2020}
                  </text>
                  <rect x={gx + bw + 6} y={pad.top + plotH - h2} width={bw} height={h2} rx="3" fill="var(--accent-primary)" />
                  <text x={gx + bw + 6 + bw / 2} y={pad.top + plotH - h2 - 4} textAnchor="middle" className="fill-[var(--world-text)] text-[9px] font-mono">
                    {b.value2025}
                  </text>
                  <text x={gx + bw + 3} y={h - 22} textAnchor="middle" className="fill-[var(--world-text-muted)] text-[10px]">
                    {b.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] world-text-muted">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#4f7cac]" /> 2020</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[var(--accent-primary)]" /> 2025</span>
          </div>
          <span>Source: {spec.sourceLabel}</span>
        </div>
      </figure>
    );
  }

  // Inline editorial SVG scene for DET Write About the Photo / HSK picture writing
  return (
    <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-2">
      <figcaption className="text-xs font-semibold world-text">{spec.title}</figcaption>
      <svg viewBox="0 0 540 210" className="w-full h-auto rounded-lg border border-[var(--world-border)]" role="img" aria-label={spec.title}>
        <rect width="540" height="210" fill={spec.sceneId === 'campus_cafe' ? '#f5efe6' : '#edf2f7'} />
        {/* Window / Sun */}
        <rect x="30" y="20" width="170" height="100" rx="6" fill="#cfe2f3" stroke="#718096" strokeWidth="2" />
        <line x1="115" y1="20" x2="115" y2="120" stroke="#718096" strokeWidth="2" />
        <circle cx="72" cy="56" r="16" fill="#f6e05e" opacity="0.85" />
        {/* Bookshelves */}
        <rect x="340" y="24" width="170" height="130" rx="4" fill="#8b6f4e" />
        {[46, 78, 110].map((ry) => (
          <g key={ry}>
            <rect x="348" y={ry} width="154" height="24" fill="#f7fafc" opacity="0.9" />
            {[356, 376, 396, 424, 452, 476].map((bx, i) => (
              <rect
                key={bx}
                x={bx}
                y={ry + 3}
                width="14"
                height="21"
                rx="1"
                fill={['#4a5568', '#c53030', '#2b6cb0', '#2f855a', '#b7791f', '#6b46c1'][i % 6]}
              />
            ))}
          </g>
        ))}
        {/* Study table */}
        <rect x="70" y="138" width="290" height="14" rx="4" fill="#6b4f3a" />
        <rect x="88" y="152" width="10" height="52" fill="#4a3728" />
        <rect x="332" y="152" width="10" height="52" fill="#4a3728" />
        {/* Laptop & Open notebook & Lamp */}
        <polygon points="150,138 225,138 215,104 160,104" fill="#2d3748" />
        <rect x="140" y="135" width="96" height="5" rx="2" fill="#4a5568" />
        <rect x="255" y="128" width="44" height="10" rx="2" fill="#fefcbf" stroke="#b7791f" strokeWidth="1" />
        <line x1="108" y1="138" x2="108" y2="96" stroke="#2d3748" strokeWidth="3" />
        <polygon points="94,96 122,96 116,80 100,80" fill="#ed8936" />
        {/* Two stylized students */}
        <circle cx="190" cy="84" r="14" fill="#e2b49a" />
        <path d="M 168 134 Q 190 98 212 134 Z" fill="#2b6cb0" />
        <circle cx="290" cy="88" r="13" fill="#c68642" />
        <path d="M 270 136 Q 290 104 310 136 Z" fill="#2f855a" />
      </svg>
      <p className="text-[11px] world-text-muted">{spec.caption}</p>
    </figure>
  );
};
