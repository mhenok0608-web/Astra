import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Pause, Play, RotateCcw } from 'lucide-react';
import { VERIFIED_CHINESE_STROKES, type VerifiedChineseCharData } from '../data/verifiedChineseStrokes';
import type { ChineseCharBreakdown } from '../types/handwriting';
import { refineStrokeLabel } from '../utils/localHandwritingGrader';

type AnimState = 'idle' | 'playing' | 'pausing' | 'paused' | 'completed';

interface ChineseStrokeOrderDiagramProps {
  characters?: ChineseCharBreakdown[];
  /** Optional raw Hanzi list — automatically pulls verified vectors or fetches /api/handwriting/stroke-data/:char */
  charList?: string[];
  speedMultiplier?: number; // 0.6 = slow, 1 = normal, 1.6 = fast
  /** Optional callback when dynamic lookup resolves so local grader can reuse exact vectors */
  onDynamicCharLoaded?: (charData: VerifiedChineseCharData) => void;
}

function toBreakdown(v: VerifiedChineseCharData): ChineseCharBreakdown {
  return {
    char: v.char,
    pinyin: v.pinyin,
    meaning: v.meaning,
    strokeCount: v.strokeCount,
    radical: v.radical,
    verifiedSource: v.verifiedSource,
    coordSize: 256,
    strokes: v.strokes.map((st) => {
      const refined = refineStrokeLabel(
        st.name,
        st.direction,
        st.startX,
        st.startY,
        st.endX,
        st.endY,
        (st.path.match(/Q /g) ?? []).length
      );
      return {
        number: st.number,
        name: refined.name,
        direction: refined.direction,
        shortDir: st.shortDir,
        path: st.path,
        startX: st.startX,
        startY: st.startY,
        endX: st.endX,
        endY: st.endY,
        labelX: st.labelX,
        labelY: st.labelY,
        isRadical: st.isRadical,
        durationMs: st.durationMs || 600,
      };
    }),
  };
}

export const ChineseStrokeOrderDiagram: React.FC<ChineseStrokeOrderDiagramProps> = ({
  characters,
  charList,
  speedMultiplier = 1,
  onDynamicCharLoaded,
}) => {
  const [selectedCharIdx, setSelectedCharIdx] = useState(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [animState, setAnimState] = useState<AnimState>('idle');
  const [strokeProgress, setStrokeProgress] = useState(1); // 1 = full visible when idle/paused
  const [completedCount, setCompletedCount] = useState(0);
  const [tipPos, setTipPos] = useState<{ x: number; y: number } | null>(null);
  const [dynamicMap, setDynamicMap] = useState<Record<string, ChineseCharBreakdown | 'missing' | 'loading'>>({});

  const rafRef = useRef<number | null>(null);
  const pauseTimerRef = useRef<number | null>(null);
  const pathRefs = useRef<Record<number, SVGPathElement | null>>({});
  const pathLenCacheRef = useRef<Record<number, number>>({});
  const strokeStartTimeRef = useRef<number>(0);
  const resumeProgressRef = useRef<number>(0);
  const runTokenRef = useRef<number>(0);
  const markerId = useMemo(() => `arrow-${Math.random().toString(36).slice(2, 8)}`, []);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Resolve final ordered list of characters (preferring verified 256px hanzi-writer-data vectors!)
  const resolvedChars: Array<{ key: string; data: ChineseCharBreakdown | null; status: 'ready' | 'loading' | 'missing' }> = useMemo(() => {
    if (characters && characters.length > 0) {
      return characters.map((c, idx) => {
        const verified = VERIFIED_CHINESE_STROKES[c.char];
        if (verified) {
          const vb = toBreakdown(verified);
          return {
            key: `${c.char}-${idx}`,
            status: 'ready',
            data: {
              ...vb,
              pinyin: c.pinyin || vb.pinyin,
              meaning: c.meaning || vb.meaning,
              radical: c.radical || vb.radical,
            },
          };
        }
        return { key: `${c.char}-${idx}`, status: 'ready', data: c };
      });
    }
    const list = charList ?? [];
    return list.map((ch, idx) => {
      const verified = VERIFIED_CHINESE_STROKES[ch];
      if (verified) {
        return { key: `${ch}-${idx}`, status: 'ready', data: toBreakdown(verified) };
      }
      const dyn = dynamicMap[ch];
      if (dyn === 'loading' || dyn === undefined) {
        return { key: `${ch}-${idx}`, status: 'loading', data: null };
      }
      if (dyn === 'missing') {
        return { key: `${ch}-${idx}`, status: 'missing', data: null };
      }
      return { key: `${ch}-${idx}`, status: 'ready', data: dyn };
    });
  }, [characters, charList, dynamicMap]);

  // Fetch any non-preloaded Hanzi characters dynamically via Express endpoint
  useEffect(() => {
    if (!charList || charList.length === 0) return;
    const toFetch = charList.filter((ch) => !VERIFIED_CHINESE_STROKES[ch] && !dynamicMap[ch]);
    if (toFetch.length === 0) return;

    let cancelled = false;
    toFetch.forEach((ch) => {
      setDynamicMap((prev) => ({ ...prev, [ch]: 'loading' }));
      fetch(`/api/handwriting/stroke-data/${encodeURIComponent(ch)}`)
        .then(async (resp) => {
          if (!resp.ok) throw new Error('missing');
          const json = (await resp.json()) as { data?: VerifiedChineseCharData };
          if (!json?.data || !Array.isArray(json.data.strokes)) throw new Error('missing');
          if (cancelled) return;
          setDynamicMap((prev) => ({ ...prev, [ch]: toBreakdown(json.data!) }));
          onDynamicCharLoaded?.(json.data);
        })
        .catch(() => {
          if (cancelled) return;
          setDynamicMap((prev) => ({ ...prev, [ch]: 'missing' }));
        });
    });

    return () => {
      cancelled = true;
    };
  }, [charList, dynamicMap, onDynamicCharLoaded]);

  const stopAllTimers = useCallback(() => {
    runTokenRef.current += 1;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopAllTimers(), [stopAllTimers]);

  const safeCharIdx = selectedCharIdx < resolvedChars.length ? selectedCharIdx : 0;
  const activeEntry = resolvedChars[safeCharIdx];
  const activeChar = activeEntry?.data ?? null;
  const viewSize = activeChar?.coordSize ?? 100;
  const strokeWidthScale = viewSize / 100;

  // Reset cleanly whenever target list changes
  const charIdentity = useMemo(
    () => (characters ? characters.map((c) => c.char).join('') : (charList ?? []).join('')),
    [characters, charList]
  );

  useEffect(() => {
    stopAllTimers();
    setSelectedCharIdx(0);
    setActiveStepIdx(0);
    setCompletedCount(0);
    setStrokeProgress(1);
    setTipPos(null);
    setAnimState('idle');
    pathLenCacheRef.current = {};
    pathRefs.current = {};
  }, [charIdentity, stopAllTimers]);

  // Measure path length safely via DOM SVGPathElement
  const getPathLength = useCallback((strokeIdx: number): number => {
    if (pathLenCacheRef.current[strokeIdx]) return pathLenCacheRef.current[strokeIdx];
    const el = pathRefs.current[strokeIdx];
    if (!el || typeof el.getTotalLength !== 'function') return 0;
    try {
      const len = el.getTotalLength();
      if (len > 0) pathLenCacheRef.current[strokeIdx] = len;
      return len;
    } catch {
      return 0;
    }
  }, []);

  // Launch smooth requestAnimationFrame draw for a specific stroke index
  const animateSingleStroke = useCallback(
    (strokeIdx: number, initialProgress = 0) => {
      if (!activeChar || strokeIdx >= activeChar.strokes.length) {
        setAnimState('completed');
        setCompletedCount(activeChar?.strokes.length ?? 0);
        setTipPos(null);
        return;
      }

      stopAllTimers();
      const myToken = runTokenRef.current;
      const stroke = activeChar.strokes[strokeIdx];
      const baseMs = stroke.durationMs ?? 600;
      const drawDurationMs = prefersReducedMotion
        ? 80
        : Math.max(240, Math.round(baseMs / Math.max(0.4, speedMultiplier)));
      const pauseDurationMs = prefersReducedMotion
        ? 180
        : Math.max(150, Math.round(300 / Math.max(0.4, speedMultiplier)));

      setActiveStepIdx(strokeIdx);
      setCompletedCount(strokeIdx);
      setAnimState('playing');
      resumeProgressRef.current = initialProgress;
      strokeStartTimeRef.current = performance.now() - initialProgress * drawDurationMs;

      const tick = (now: number) => {
        if (runTokenRef.current !== myToken) return;
        const elapsed = now - strokeStartTimeRef.current;
        const rawT = Math.max(0, Math.min(1, elapsed / drawDurationMs));
        // Gentle ease-in-out mimicking natural brush velocity
        const eased = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
        setStrokeProgress(eased);
        resumeProgressRef.current = rawT;

        const el = pathRefs.current[strokeIdx];
        const len = getPathLength(strokeIdx);
        if (el && len > 0 && typeof el.getPointAtLength === 'function') {
          try {
            const pt = el.getPointAtLength(Math.max(0, Math.min(len, eased * len)));
            setTipPos({ x: pt.x, y: pt.y });
          } catch {
            // Ignore detached element edge cases
          }
        }

        if (rawT < 1) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          // Stroke finished drawing
          const nextIdx = strokeIdx + 1;
          setCompletedCount(nextIdx);
          if (nextIdx >= activeChar.strokes.length) {
            setAnimState('completed');
            setTipPos(null);
            rafRef.current = null;
          } else {
            setAnimState('pausing');
            setTipPos(null);
            pauseTimerRef.current = window.setTimeout(() => {
              if (runTokenRef.current !== myToken) return;
              animateSingleStroke(nextIdx, 0);
            }, pauseDurationMs);
          }
        }
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [activeChar, getPathLength, prefersReducedMotion, speedMultiplier, stopAllTimers]
  );

  const handlePlayOrPause = () => {
    if (!activeChar) return;
    if (animState === 'playing' || animState === 'pausing') {
      stopAllTimers();
      setAnimState('paused');
      return;
    }
    if (animState === 'paused' && activeStepIdx < activeChar.strokes.length) {
      animateSingleStroke(activeStepIdx, resumeProgressRef.current >= 0.99 ? 0 : resumeProgressRef.current);
      return;
    }
    // Start fresh from stroke 1 (reset all strokes hidden!)
    setStrokeProgress(0);
    setCompletedCount(0);
    setActiveStepIdx(0);
    setTipPos(null);
    window.requestAnimationFrame(() => animateSingleStroke(0, 0));
  };

  const handleReplay = () => {
    if (!activeChar) return;
    stopAllTimers();
    setStrokeProgress(0);
    setCompletedCount(0);
    setActiveStepIdx(0);
    setTipPos(null);
    window.requestAnimationFrame(() => animateSingleStroke(0, 0));
  };

  const handleSelectChar = (idx: number) => {
    stopAllTimers();
    setSelectedCharIdx(idx);
    setActiveStepIdx(0);
    setCompletedCount(0);
    setStrokeProgress(1);
    setTipPos(null);
    setAnimState('idle');
    pathLenCacheRef.current = {};
    pathRefs.current = {};
  };

  const handleSelectStep = (idx: number) => {
    stopAllTimers();
    setActiveStepIdx(idx);
    setCompletedCount(idx);
    setStrokeProgress(1);
    setTipPos(null);
    setAnimState('paused');
    resumeProgressRef.current = 0;
  };

  if (resolvedChars.length === 0) return null;

  if (activeEntry?.status === 'loading') {
    return (
      <div
        className="rounded-2xl border p-4 flex items-center gap-2 text-xs world-text-muted"
        style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
      >
        <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent-primary)' }} />
        Loading verified PRC stroke-order vectors…
      </div>
    );
  }

  if (activeEntry?.status === 'missing' || !activeChar) {
    return (
      <div
        className="rounded-2xl border p-4 text-xs space-y-1"
        style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
      >
        <div className="font-semibold world-text">Verified Stroke-Order Data Unavailable</div>
        <p className="world-text-muted">
          No verified vector animation exists for this character in our dataset. We never invent fake stroke animations.
        </p>
      </div>
    );
  }

  const currentStep = activeChar.strokes[Math.min(activeStepIdx, activeChar.strokes.length - 1)];
  const hasRadicals = activeChar.strokes.some((s) => s.isRadical);
  const isAnimating = animState === 'playing' || animState === 'pausing';

  return (
    <div
      className="rounded-2xl border p-3.5 space-y-3"
      style={{
        backgroundColor: 'var(--world-surface-soft)',
        borderColor: 'var(--world-border)',
      }}
    >
      {/* Header + Character Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
            Animated Stroke Order · 笔顺
          </div>
          <div className="text-sm font-semibold world-text">
            {activeChar.char}{' '}
            <span className="font-normal world-text-muted">
              {activeChar.pinyin ? `(${activeChar.pinyin}) · ` : ''}
              {activeChar.strokeCount} {activeChar.strokeCount === 1 ? 'stroke' : 'strokes'}
            </span>
          </div>
          <div className="text-[11px] world-text-soft">
            Radical: {activeChar.radical} · {activeChar.meaning}
          </div>
        </div>
        {resolvedChars.length > 1 && (
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Choose character">
            {resolvedChars.map((entry, idx) => {
              const selected = idx === safeCharIdx;
              const ch = entry.data?.char ?? (charList?.[idx] ?? '?');
              return (
                <button
                  key={entry.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectChar(idx)}
                  className="px-2.5 py-1 rounded-lg text-sm font-semibold border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selected ? 'var(--accent-primary)' : 'var(--world-surface)',
                    color: selected ? 'var(--accent-primary-text)' : 'var(--world-text)',
                    borderColor: selected ? 'var(--accent-primary)' : 'var(--world-border)',
                  }}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tianzige Animated SVG Canvas */}
      <div className="flex flex-col sm:flex-row items-center gap-3.5">
        <div
          className="relative w-44 h-44 shrink-0 rounded-xl border overflow-hidden"
          style={{
            backgroundColor: 'var(--world-surface)',
            borderColor: 'var(--world-border-strong)',
          }}
        >
          <svg
            viewBox={`0 0 ${viewSize} ${viewSize}`}
            className="w-full h-full"
            role="img"
            aria-label={`Animated stroke order for ${activeChar.char}, step ${currentStep.number} of ${activeChar.strokeCount}`}
          >
            <defs>
              <marker
                id={markerId}
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="3.8"
                markerHeight="3.8"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--accent-brass)" />
              </marker>
            </defs>

            {/* Tianzige crosshairs & diagonals */}
            <line
              x1={viewSize / 2}
              y1="0"
              x2={viewSize / 2}
              y2={viewSize}
              stroke="var(--world-border-strong)"
              strokeWidth={0.6 * strokeWidthScale}
              strokeDasharray={`${3 * strokeWidthScale} ${3 * strokeWidthScale}`}
              opacity="0.6"
            />
            <line
              x1="0"
              y1={viewSize / 2}
              x2={viewSize}
              y2={viewSize / 2}
              stroke="var(--world-border-strong)"
              strokeWidth={0.6 * strokeWidthScale}
              strokeDasharray={`${3 * strokeWidthScale} ${3 * strokeWidthScale}`}
              opacity="0.6"
            />
            <line
              x1="0"
              y1="0"
              x2={viewSize}
              y2={viewSize}
              stroke="var(--world-border)"
              strokeWidth={0.45 * strokeWidthScale}
              strokeDasharray={`${2 * strokeWidthScale} ${4 * strokeWidthScale}`}
              opacity="0.4"
            />
            <line
              x1={viewSize}
              y1="0"
              x2="0"
              y2={viewSize}
              stroke="var(--world-border)"
              strokeWidth={0.45 * strokeWidthScale}
              strokeDasharray={`${2 * strokeWidthScale} ${4 * strokeWidthScale}`}
              opacity="0.4"
            />

            {/* Layer 1: Faint ghost guide of the full character */}
            {activeChar.strokes.map((st) => (
              <path
                key={`ghost-${st.number}`}
                d={st.path}
                fill="none"
                stroke="var(--world-border-strong)"
                strokeWidth={5.2 * strokeWidthScale}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.28"
              />
            ))}

            {/* Layer 2: Real animated stroke paths via strokeDasharray / strokeDashoffset */}
            {activeChar.strokes.map((st, idx) => {
              const isCompleted =
                animState === 'completed' ||
                (animState === 'idle' && idx < activeStepIdx) ||
                (animState !== 'idle' && idx < completedCount);
              const isActive =
                animState === 'idle'
                  ? idx === activeStepIdx
                  : animState === 'completed'
                  ? false
                  : idx === activeStepIdx && idx >= completedCount;
              const isHiddenFuture = !isCompleted && !isActive;
              const measuredLen = pathLenCacheRef.current[idx] || 1000;
              const drawPct = isCompleted ? 1 : isActive ? strokeProgress : 0;
              const strokeColor = isActive
                ? 'var(--accent-primary)'
                : st.isRadical
                ? 'var(--accent-rose)'
                : 'var(--world-text)';

              return (
                <path
                  key={`draw-${st.number}`}
                  ref={(el) => {
                    pathRefs.current[idx] = el;
                    if (el && !pathLenCacheRef.current[idx] && typeof el.getTotalLength === 'function') {
                      try {
                        const l = el.getTotalLength();
                        if (l > 0) pathLenCacheRef.current[idx] = l;
                      } catch {
                        // Ignore
                      }
                    }
                  }}
                  d={st.path}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={(isActive ? 6.6 : 5.4) * strokeWidthScale}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={measuredLen}
                  strokeDashoffset={isHiddenFuture ? measuredLen : measuredLen * (1 - drawPct)}
                  markerEnd={isActive && drawPct > 0.12 ? `url(#${markerId})` : undefined}
                  opacity={isHiddenFuture ? 0 : isActive ? 1 : 0.9}
                />
              );
            })}

            {/* Layer 3: Glowing moving brush-tip circle tracing getPointAtLength() */}
            {tipPos && animState === 'playing' && (
              <g pointerEvents="none">
                <circle
                  cx={tipPos.x}
                  cy={tipPos.y}
                  r={7.5 * strokeWidthScale}
                  fill="var(--accent-primary)"
                  opacity="0.28"
                />
                <circle
                  cx={tipPos.x}
                  cy={tipPos.y}
                  r={3.6 * strokeWidthScale}
                  fill="var(--accent-brass)"
                  stroke="var(--world-surface)"
                  strokeWidth={1.1 * strokeWidthScale}
                />
              </g>
            )}

            {/* Layer 4: Static numbered anchor badge for active stroke start */}
            {animState !== 'completed' && currentStep && (
              <g
                transform={`translate(${Math.max(10 * strokeWidthScale, Math.min(viewSize - 10 * strokeWidthScale, currentStep.labelX))}, ${Math.max(10 * strokeWidthScale, Math.min(viewSize - 10 * strokeWidthScale, currentStep.labelY))})`}
              >
                <circle
                  r={5.8 * strokeWidthScale}
                  fill="var(--accent-primary)"
                  stroke="var(--world-surface)"
                  strokeWidth={1 * strokeWidthScale}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={6.5 * strokeWidthScale}
                  fontWeight="700"
                  fill="var(--accent-primary-text)"
                >
                  {currentStep.number}
                </text>
              </g>
            )}
          </svg>
        </div>

        <div className="flex-1 min-w-0 w-full space-y-2.5">
          {/* Play / Pause / Replay Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handlePlayOrPause}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-text)',
              }}
            >
              {isAnimating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isAnimating ? 'Pause' : animState === 'paused' ? 'Resume' : 'Play Order'}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer"
              style={{
                backgroundColor: 'var(--world-surface)',
                borderColor: 'var(--world-border)',
                color: 'var(--world-text)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay
            </button>
          </div>

          {/* Completion or Active Step Readout */}
          {animState === 'completed' ? (
            <div
              className="rounded-xl border px-3 py-2 text-xs flex items-center gap-2"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--accent-sage) 14%, var(--world-surface))',
                borderColor: 'var(--accent-sage)',
                color: 'var(--world-text)',
              }}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-sage)' }} />
              <span>
                <strong>Animation Complete:</strong> All {activeChar.strokeCount}{' '}
                {activeChar.strokeCount === 1 ? 'stroke' : 'strokes'} animated in verified order.
              </span>
            </div>
          ) : (
            <div
              className="rounded-xl border px-3 py-2 text-xs space-y-0.5"
              style={{
                backgroundColor: 'var(--world-surface)',
                borderColor: 'var(--world-border)',
              }}
            >
              <div className="font-semibold world-text">
                Step {currentStep.number} of {activeChar.strokeCount}: {currentStep.name}
                {animState === 'pausing' ? ' (next…)' : ''}
              </div>
              <div className="world-text-muted">{currentStep.direction}</div>
            </div>
          )}

          {/* Clickable numbered stroke chips */}
          <div className="flex flex-wrap gap-1">
            {activeChar.strokes.map((st, idx) => {
              const selected = idx === activeStepIdx && animState !== 'completed';
              const done = animState === 'completed' || idx < completedCount;
              return (
                <button
                  key={st.number}
                  type="button"
                  onClick={() => handleSelectStep(idx)}
                  aria-label={`Show stroke ${st.number}: ${st.name}`}
                  className="w-7 h-7 rounded-lg text-xs font-semibold border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selected
                      ? 'var(--accent-primary-soft)'
                      : done
                      ? 'color-mix(in srgb, var(--accent-sage) 15%, var(--world-surface))'
                      : 'var(--world-surface)',
                    borderColor: selected
                      ? 'var(--accent-primary)'
                      : st.isRadical
                      ? 'var(--accent-rose)'
                      : 'var(--world-border)',
                    color: selected ? 'var(--accent-primary)' : 'var(--world-text-muted)',
                  }}
                >
                  {st.number}
                </button>
              );
            })}
          </div>

          {/* Radical & source note */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] world-text-soft">
            {hasRadicals && (
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--accent-rose)' }} />
                Radical strokes
              </span>
            )}
            {activeChar.verifiedSource && <span>Verified: MakeMeAHanzi PRC stroke data</span>}
          </div>
        </div>
      </div>
    </div>
  );
};
