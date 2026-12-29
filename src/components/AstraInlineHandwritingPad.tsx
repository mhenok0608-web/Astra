import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  PenTool,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type { AstraInlineWritingExercise } from '../types/astraMentor';
import type { HandwritingEvaluationResult, RecordedStroke, StrokePoint } from '../types/handwriting';
import {
  formatMetricPct,
  openHandwritingStudio,
  saveWritingSubmission,
} from '../utils/handwritingStore';
import {
  callDeepAiCritiqueWithBackoff,
  DEEP_AI_COOLDOWN_MS,
  exportCompressedJpeg256,
  gradeHandwritingLocally,
} from '../utils/localHandwritingGrader';

function readThemePalette() {
  if (typeof window === 'undefined') {
    return {
      paper: 'var(--world-surface)',
      grid: 'var(--world-border)',
      gridMajor: 'var(--world-border-strong)',
      ink: 'var(--world-text)',
      ghost: 'var(--world-text-soft)',
    };
  }
  const cs = window.getComputedStyle(document.documentElement);
  const pick = (k: string, fb: string) => cs.getPropertyValue(k).trim() || fb;
  return {
    paper: pick('--world-surface', '#fdfbf7'),
    grid: pick('--world-border', 'rgba(120,120,120,0.3)'),
    gridMajor: pick('--world-border-strong', 'rgba(120,120,120,0.5)'),
    ink: pick('--world-text', '#222222'),
    ghost: pick('--world-text-soft', 'rgba(120,120,120,0.4)'),
  };
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  pts: StrokePoint[],
  w: number,
  h: number,
  baseWidth: number,
  color: string
) {
  if (pts.length === 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x * w, pts[0].y * h, Math.max(2, baseWidth / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.lineWidth = baseWidth;
  ctx.beginPath();
  ctx.moveTo(pts[0].x * w, pts[0].y * h);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x * w, pts[i].y * h);
  }
  ctx.stroke();
  ctx.restore();
}

export const AstraInlineHandwritingPad: React.FC<{
  exercise: AstraInlineWritingExercise;
}> = ({ exercise }) => {
  const [strokes, setStrokes] = useState<RecordedStroke[]>([]);
  const [showGuide, setShowGuide] = useState(true);
  const [penSize, setPenSize] = useState(6);
  const [error, setError] = useState<string | null>(null);
  const [localResult, setLocalResult] = useState<HandwritingEvaluationResult | null>(null);
  const [aiResult, setAiResult] = useState<HandwritingEvaluationResult | null>(null);
  const [aiChecking, setAiChecking] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [themeTick, setThemeTick] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef<RecordedStroke | null>(null);
  const aiBusyRef = useRef(false);
  const cooldownUntilRef = useRef(0);
  const isChinese = exercise.language === 'chinese';
  const boxW = isChinese ? 260 : 380;
  const boxH = isChinese ? 240 : 180;

  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return;
    const obs = new MutationObserver(() => setThemeTick((t) => t + 1));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((cooldownUntilRef.current - Date.now()) / 1000));
      setCooldownSec(rem);
    }, 250);
    return () => window.clearInterval(t);
  }, [cooldownSec]);

  const render = useCallback(
    (override?: RecordedStroke | null) => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
      if (c.width !== boxW * dpr || c.height !== boxH * dpr) {
        c.width = boxW * dpr;
        c.height = boxH * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pal = readThemePalette();
      void themeTick;

      ctx.fillStyle = pal.paper;
      ctx.fillRect(0, 0, boxW, boxH);

      if (isChinese) {
        const size = Math.min(boxW, boxH) - 24;
        const ox = (boxW - size) / 2;
        const oy = (boxH - size) / 2;
        ctx.save();
        ctx.strokeStyle = pal.gridMajor;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(ox, oy, size, size);
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 0.85;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ox + size / 2, oy);
        ctx.lineTo(ox + size / 2, oy + size);
        ctx.moveTo(ox, oy + size / 2);
        ctx.lineTo(ox + size, oy + size / 2);
        ctx.stroke();
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + size, oy + size);
        ctx.moveTo(ox + size, oy);
        ctx.lineTo(ox, oy + size);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        if (showGuide) {
          ctx.save();
          ctx.fillStyle = pal.ghost;
          ctx.globalAlpha = 0.24;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `400 ${Math.round(size * 0.72)}px "Noto Serif SC", "PingFang SC", serif`;
          ctx.fillText(exercise.target.slice(0, 1), boxW / 2, boxH / 2 + 4);
          ctx.restore();
        }
      } else {
        const baseY = boxH * 0.72;
        ctx.save();
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(16, boxH * 0.22);
        ctx.lineTo(boxW - 16, boxH * 0.22);
        ctx.stroke();
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(16, boxH * 0.46);
        ctx.lineTo(boxW - 16, boxH * 0.46);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = pal.gridMajor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(16, baseY);
        ctx.lineTo(boxW - 16, baseY);
        ctx.stroke();
        ctx.restore();

        if (showGuide) {
          ctx.save();
          ctx.fillStyle = pal.ghost;
          ctx.globalAlpha = 0.24;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'alphabetic';
          ctx.font = `500 ${exercise.target.length > 6 ? 40 : 62}px "Plus Jakarta Sans", system-ui, sans-serif`;
          ctx.fillText(exercise.target, boxW / 2, baseY - 2);
          ctx.restore();
        }
      }

      for (const s of strokes) drawStroke(ctx, s.points, boxW, boxH, penSize, pal.ink);
      if (override) drawStroke(ctx, override.points, boxW, boxH, penSize, pal.ink);
    },
    [boxH, boxW, exercise.target, isChinese, penSize, showGuide, strokes, themeTick]
  );

  useEffect(() => {
    render(activeRef.current);
  }, [render]);

  const toPt = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
      t: performance.now(),
      p: e.pressure > 0 ? e.pressure : undefined,
    };
  };

  /** 1. Instant local geometric check — ZERO Gemini API quota used! */
  const handleCheckStrokesLocally = () => {
    if (strokes.length === 0) {
      setError('Draw on the pad first before checking your strokes.');
      return;
    }
    setError(null);
    setAiError(null);

    const ev = gradeHandwritingLocally({
      language: exercise.language,
      mode: exercise.mode ?? (isChinese ? 'words' : 'basics'),
      target: exercise.target,
      strokes,
      requiredStrokeCount: exercise.requiredStrokeCount,
      cellCount: isChinese ? Math.max(1, Array.from(exercise.target).length) : 1,
    });
    setLocalResult(ev);

    saveWritingSubmission({
      id: `hw_chat_local_${Date.now()}`,
      language: exercise.language,
      mode: exercise.mode ?? (isChinese ? 'words' : 'basics'),
      targetId: `chat-${exercise.target}`,
      target: exercise.target,
      meaning: exercise.meaning ?? '',
      pinyin: exercise.pinyin,
      inputKind: 'canvas',
      traceGuideUsed: showGuide,
      drawnStrokeCount: strokes.length,
      requiredStrokeCount: exercise.requiredStrokeCount,
      evaluation: ev,
      characterCount: exercise.target.replace(/\s+/g, '').length,
      wordCount: exercise.target.split(/\s+/).filter(Boolean).length,
      createdAt: new Date().toISOString(),
    });
  };

  /** 2. Optional Deep AI Coach Critique — 256×256 JPEG q=0.7, 3s cooldown, 429 exponential backoff */
  const handleDeepAiCheck = async () => {
    if (strokes.length === 0) {
      setError('Draw on the pad first before requesting AI critique.');
      return;
    }
    if (aiBusyRef.current) return;
    const now = Date.now();
    if (now < cooldownUntilRef.current) {
      setCooldownSec(Math.ceil((cooldownUntilRef.current - now) / 1000));
      return;
    }

    // Ensure instant local evaluation always exists first so failure never leaves the student empty-handed
    if (!localResult) handleCheckStrokesLocally();

    aiBusyRef.current = true;
    cooldownUntilRef.current = now + DEEP_AI_COOLDOWN_MS;
    setCooldownSec(Math.ceil(DEEP_AI_COOLDOWN_MS / 1000));
    setAiChecking(true);
    setAiError(null);

    try {
      const jpegDataUrl = exportCompressedJpeg256(
        strokes,
        exercise.language,
        exercise.mode ?? (isChinese ? 'words' : 'basics'),
        isChinese ? Math.max(1, Array.from(exercise.target).length) : 1,
        penSize,
        boxW
      );
      const strokeSummary = isChinese
        ? strokes
            .slice(0, 30)
            .map((s, idx) => {
              const p0 = s.points[0];
              const p1 = s.points[s.points.length - 1];
              return `S${idx + 1}: (${Math.round(p0.x * 100)},${Math.round(p0.y * 100)})->(${Math.round(p1.x * 100)},${Math.round(p1.y * 100)})`;
            })
            .join('\n')
        : undefined;

      const { evaluation } = await callDeepAiCritiqueWithBackoff(
        {
          language: exercise.language,
          mode: exercise.mode ?? (isChinese ? 'words' : 'basics'),
          inputKind: 'canvas',
          target: exercise.target,
          targetPinyin: exercise.pinyin,
          targetMeaning: exercise.meaning,
          requiredStrokeCount: exercise.requiredStrokeCount,
          drawnStrokeCount: strokes.length,
          strokeSummary,
          imageDataUrl: jpegDataUrl,
          traceGuideUsed: showGuide,
        },
        {
          maxRetries: 2,
          onRetry: (attempt) =>
            setAiError(`Rate limit hit — retrying Deep AI critique (attempt ${attempt}/2)…`),
        }
      );

      setAiError(null);
      setAiResult(evaluation);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Deep AI critique is temporarily unavailable. Your instant local evaluation remains displayed above.'
      );
    } finally {
      aiBusyRef.current = false;
      setAiChecking(false);
    }
  };

  return (
    <div
      className="mt-3 rounded-2xl border p-4 space-y-3"
      style={{
        backgroundColor: 'var(--world-surface-soft)',
        borderColor: 'var(--accent-primary)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
            <PenTool className="w-3.5 h-3.5" />
            Interactive Practice Canvas
          </div>
          <div className="text-base font-bold world-text">
            {exercise.target}{' '}
            {exercise.pinyin ? (
              <span className="text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                ({exercise.pinyin})
              </span>
            ) : null}{' '}
            {exercise.meaning ? (
              <span className="text-xs font-normal world-text-muted">— {exercise.meaning}</span>
            ) : null}
          </div>
        </div>
        {isChinese && exercise.requiredStrokeCount ? (
          <div
            className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold"
            style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)', color: 'var(--world-text)' }}
          >
            Strokes: {strokes.length} / {exercise.requiredStrokeCount}
          </div>
        ) : null}
      </div>

      {exercise.promptNote ? <p className="text-xs world-text-muted">{exercise.promptNote}</p> : null}

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div
          className="rounded-xl border overflow-hidden shrink-0 select-none max-w-full"
          style={{ borderColor: 'var(--world-border-strong)', backgroundColor: 'var(--world-surface)' }}
        >
          <canvas
            ref={canvasRef}
            width={boxW}
            height={boxH}
            style={{ width: boxW, height: boxH, maxWidth: '100%', touchAction: 'none' }}
            className="block cursor-crosshair"
            aria-label={`Interactive drawing canvas for ${exercise.target}`}
            onPointerDown={(e) => {
              e.preventDefault();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {}
              activeRef.current = { id: `cs_${Date.now()}`, points: [toPt(e)], startedAt: performance.now(), endedAt: performance.now() };
              render(activeRef.current);
            }}
            onPointerMove={(e) => {
              if (!activeRef.current) return;
              e.preventDefault();
              activeRef.current.points.push(toPt(e));
              render(activeRef.current);
            }}
            onPointerUp={(e) => {
              if (!activeRef.current) return;
              e.preventDefault();
              const done = activeRef.current;
              activeRef.current = null;
              setStrokes((prev) => [...prev, done]);
            }}
            onPointerCancel={() => {
              if (!activeRef.current) return;
              const done = activeRef.current;
              activeRef.current = null;
              setStrokes((prev) => [...prev, done]);
            }}
          />
        </div>

        <div className="flex flex-col gap-2 w-full sm:w-auto flex-1">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setStrokes((s) => s.slice(0, -1));
                setLocalResult(null);
                setAiResult(null);
                setAiError(null);
              }}
              disabled={strokes.length === 0 || aiChecking}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)', color: 'var(--world-text)' }}
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={() => {
                setStrokes([]);
                setLocalResult(null);
                setAiResult(null);
                setAiError(null);
                setError(null);
              }}
              disabled={strokes.length === 0 || aiChecking}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)', color: 'var(--world-text)' }}
            >
              <Eraser className="w-3.5 h-3.5" /> Clear
            </button>
            <button
              type="button"
              onClick={() => setShowGuide((g) => !g)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: showGuide ? 'var(--accent-primary-soft)' : 'var(--world-surface)',
                borderColor: showGuide ? 'var(--accent-primary)' : 'var(--world-border)',
                color: showGuide ? 'var(--accent-primary)' : 'var(--world-text)',
              }}
            >
              {showGuide ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              Trace Guide
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-xs world-text-muted">
            <span>Pen Thickness</span>
            <input
              type="range"
              min={3}
              max={14}
              value={penSize}
              onChange={(e) => setPenSize(Number(e.target.value))}
              className="w-24 accent-[var(--accent-primary)]"
              aria-label="Pen thickness"
            />
          </label>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleCheckStrokesLocally}
              disabled={strokes.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-primary-text)' }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Check My Strokes
            </button>
            <button
              type="button"
              onClick={() => void handleDeepAiCheck()}
              disabled={aiChecking || cooldownSec > 0 || strokes.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--world-surface)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--accent-primary)',
              }}
            >
              {aiChecking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {aiChecking
                ? 'Checking AI…'
                : cooldownSec > 0
                ? `Wait ${cooldownSec}s…`
                : 'Get Deep AI Coach Critique'}
            </button>
            <button
              type="button"
              onClick={() =>
                openHandwritingStudio({
                  language: exercise.language,
                  mode: exercise.mode,
                  sourceLabel: 'Astra Chat',
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)', color: 'var(--world-text)' }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Studio
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="text-xs flex items-start gap-1.5" style={{ color: 'var(--accent-rose)' }}>
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Instant Local Geometric Result (always preserved!) */}
      {localResult && (
        <div
          className="rounded-xl border p-3 text-xs space-y-1.5"
          style={{
            backgroundColor: 'var(--world-surface)',
            borderColor: localResult.matchesTarget ? 'var(--accent-sage)' : 'var(--accent-brass)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold world-text">
              Instant Local Check · Legibility Est.: {formatMetricPct(localResult.legibilityScore)}
            </span>
            <span className="text-[10px] world-text-soft">Geometric Estimate (Zero API Quota)</span>
          </div>
          {localResult.chineseMetrics && (
            <div className="world-text-muted">
              Strokes: <strong className="world-text">{localResult.chineseMetrics.drawnStrokeCount} / {localResult.chineseMetrics.requiredStrokeCount ?? '—'}</strong>
              {localResult.chineseMetrics.strokeCountMatch === false
                ? ` (${(localResult.chineseMetrics.missingStrokes ?? 0) > 0 ? `-${localResult.chineseMetrics.missingStrokes} missing` : `+${localResult.chineseMetrics.extraStrokes} extra`})`
                : localResult.chineseMetrics.strokeCountMatch === true
                ? ' (Match)'
                : ''}
              {' · '}Order: {localResult.chineseMetrics.strokeOrderNote}
            </div>
          )}
          {localResult.issues[0] ? (
            <div style={{ color: 'var(--accent-rose)' }}>{localResult.issues[0]}</div>
          ) : null}
          {localResult.specificCorrections[0] ? (
            <div className="world-text">
              <strong>Tip:</strong> {localResult.specificCorrections[0]}
            </div>
          ) : null}
        </div>
      )}

      {aiError && (
        <div
          className="rounded-xl border px-3 py-2 text-xs flex items-start gap-2"
          style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--accent-brass)', color: 'var(--world-text)' }}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--accent-brass)' }} />
          <span>{aiError}</span>
        </div>
      )}

      {aiResult && (
        <div
          className="rounded-xl border p-3 text-xs space-y-1"
          style={{
            backgroundColor: 'var(--world-surface)',
            borderColor: 'var(--accent-primary)',
          }}
        >
          <div className="font-semibold world-text">
            Deep AI Vision Critique · Recognized: {aiResult.recognizedText} · Score: {formatMetricPct(aiResult.overallScore)}
          </div>
          {aiResult.issues[0] ? <div className="world-text-muted">{aiResult.issues[0]}</div> : null}
          {aiResult.specificCorrections[0] ? (
            <div className="world-text">
              <strong>AI Fix:</strong> {aiResult.specificCorrections[0]}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
