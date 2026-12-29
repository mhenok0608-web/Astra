import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  Eraser,
  Eye,
  EyeOff,
  Keyboard,
  Loader2,
  PenTool,
  Send,
  Sparkles,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import { getHandwritingTargets } from '../data/handwritingCurriculum';
import {
  VERIFIED_CHINESE_CHAR_LIST,
  VERIFIED_CHINESE_STROKES,
  type VerifiedChineseCharData,
} from '../data/verifiedChineseStrokes';
import type {
  ChineseCharBreakdown,
  GermanScriptStyle,
  HandwritingEvaluationResult,
  HandwritingLanguage,
  HandwritingMode,
  HandwritingSubmissionRecord,
  HandwritingTargetItem,
  RecordedStroke,
  SentencePracticeKind,
  StrokePoint,
} from '../types/handwriting';
import { speakText, stopBrowserSpeech } from '../utils/browserSpeech';
import {
  computeWritingSkillSummary,
  formatMetricPct,
  markSubmissionLogged,
  saveWritingSubmission,
} from '../utils/handwritingStore';
import {
  callDeepAiCritiqueWithBackoff,
  DEEP_AI_COOLDOWN_MS,
  exportCompressedJpeg256,
  gradeHandwritingLocally,
} from '../utils/localHandwritingGrader';
import { ChineseStrokeOrderDiagram } from './ChineseStrokeOrderDiagram';

const GERMAN_QUICK_CHARS = ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'] as const;

interface HandwritingScriptStudioProps {
  initialLanguage?: HandwritingLanguage;
  initialMode?: HandwritingMode;
  initialTargetId?: string;
  isModal?: boolean;
  onClose?: () => void;
  sourceLabel?: string;
}

interface ResolvedThemePalette {
  paper: string;
  paperSoft: string;
  grid: string;
  gridMajor: string;
  ink: string;
  ghost: string;
}

function readThemePalette(): ResolvedThemePalette {
  if (typeof window === 'undefined') {
    return {
      paper: 'var(--world-surface)',
      paperSoft: 'var(--world-surface-soft)',
      grid: 'var(--world-border)',
      gridMajor: 'var(--world-border-strong)',
      ink: 'var(--world-text)',
      ghost: 'var(--world-text-soft)',
    };
  }
  const cs = window.getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    paper: pick('--world-surface', '#fdfbf7'),
    paperSoft: pick('--world-surface-soft', '#f5f0e8'),
    grid: pick('--world-border', 'rgba(120,120,120,0.28)'),
    gridMajor: pick('--world-border-strong', 'rgba(120,120,120,0.48)'),
    ink: pick('--world-text', '#242424'),
    ghost: pick('--world-text-soft', 'rgba(120,120,120,0.42)'),
  };
}

function summarizeStrokesForVision(strokes: RecordedStroke[], cellCount: number): string {
  const cols = Math.max(1, Math.min(cellCount, 6));
  return strokes
    .slice(0, 40)
    .map((s, idx) => {
      if (s.points.length === 0) return `S${idx + 1}: empty`;
      const p0 = s.points[0];
      const pMid = s.points[Math.floor(s.points.length / 2)];
      const p1 = s.points[s.points.length - 1];
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const dir =
        Math.abs(dx) < 0.03 && Math.abs(dy) < 0.03
          ? 'dot'
          : Math.abs(dx) > Math.abs(dy) * 1.4
          ? dx > 0
            ? 'L->R'
            : 'R->L'
          : Math.abs(dy) > Math.abs(dx) * 1.4
          ? dy > 0
            ? 'T->B'
            : 'B->T'
          : dx > 0 && dy > 0
          ? 'TL->BR'
          : dx < 0 && dy > 0
          ? 'TR->BL'
          : dx > 0 && dy < 0
          ? 'BL->TR'
          : 'BR->TL';
      const fx = (v: number) => Math.round(v * cols * 100);
      const fy = (v: number) => Math.round(v * 100);
      return `S${idx + 1}: (${fx(p0.x)},${fy(p0.y)}) -> mid(${fx(pMid.x)},${fy(pMid.y)}) -> (${fx(p1.x)},${fy(p1.y)}) [${dir}]`;
    })
    .join('\n');
}

function drawSmoothStroke(
  ctx: CanvasRenderingContext2D,
  points: StrokePoint[],
  widthPx: number,
  heightPx: number,
  basePenWidth: number,
  color: string
) {
  if (points.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  if (points.length === 1) {
    const p = points[0];
    const r = Math.max(1.8, (basePenWidth * (0.65 + (p.p ?? 0.5) * 0.7)) / 2);
    ctx.beginPath();
    ctx.arc(p.x * widthPx, p.y * heightPx, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const x0 = prev.x * widthPx;
    const y0 = prev.y * heightPx;
    const x1 = curr.x * widthPx;
    const y1 = curr.y * heightPx;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const dt = Math.max(1, curr.t - prev.t);
    const velocity = dist / dt; // px per ms
    const pressureFactor =
      typeof curr.p === 'number' && curr.p > 0 && curr.p !== 0.5
        ? 0.55 + curr.p * 0.9
        : Math.max(0.62, Math.min(1.18, 1.12 - velocity * 0.25));

    ctx.lineWidth = Math.max(1.6, basePenWidth * pressureFactor);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    if (i < points.length - 1) {
      const next = points[i + 1];
      const cx = curr.x * widthPx;
      const cy = curr.y * heightPx;
      const mx = (cx + next.x * widthPx) / 2;
      const my = (cy + next.y * heightPx) / 2;
      ctx.quadraticCurveTo(cx, cy, mx, my);
    } else {
      ctx.lineTo(x1, y1);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export const HandwritingScriptStudio: React.FC<HandwritingScriptStudioProps> = ({
  initialLanguage = 'chinese',
  initialMode = 'basics',
  initialTargetId,
  isModal = false,
  onClose,
  sourceLabel,
}) => {
  const [language, setLanguage] = useState<HandwritingLanguage>(initialLanguage);
  const [mode, setMode] = useState<HandwritingMode>(initialMode);
  const [selectedTargetId, setSelectedTargetId] = useState<string>(initialTargetId || '');
  const [sentencePracticeKind, setSentencePracticeKind] = useState<SentencePracticeKind>('copy');
  const [germanScriptStyle, setGermanScriptStyle] = useState<GermanScriptStyle>('print');
  const [showTraceGuide, setShowTraceGuide] = useState(true);
  const [penSize, setPenSize] = useState(6);
  const [strokeSpeed, setStrokeSpeed] = useState(1);
  const [strokes, setStrokes] = useState<RecordedStroke[]>([]);
  const [typedGerman, setTypedGerman] = useState('');
  const [germanInputTab, setGermanInputTab] = useState<'canvas' | 'typed'>('canvas');
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [result, setResult] = useState<HandwritingEvaluationResult | null>(null);
  const [deepAiResult, setDeepAiResult] = useState<HandwritingEvaluationResult | null>(null);
  const [deepAiBusy, setDeepAiBusy] = useState(false);
  const [deepAiError, setDeepAiError] = useState<string | null>(null);
  const [deepAiCooldownSec, setDeepAiCooldownSec] = useState(0);
  const [libraryFilter, setLibraryFilter] = useState<'all' | 'stroke' | 'radical' | 'hsk'>('all');
  const [customLookupInput, setCustomLookupInput] = useState('');
  const [customLookupError, setCustomLookupError] = useState<string | null>(null);
  const [customLookupBusy, setCustomLookupBusy] = useState(false);
  const [customChineseTarget, setCustomChineseTarget] = useState<HandwritingTargetItem | null>(null);
  const [dynamicChars, setDynamicChars] = useState<VerifiedChineseCharData[]>([]);
  const [loggedNote, setLoggedNote] = useState<{ weakPoints: boolean; blackNotebook: boolean } | null>(
    null
  );
  const [summaryRefresh, setSummaryRefresh] = useState(0);
  const [paletteTick, setPaletteTick] = useState(0);

  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<RecordedStroke | null>(null);
  const typedInputRef = useRef<HTMLTextAreaElement | null>(null);
  const canvasSizeRef = useRef<{ w: number; h: number }>({ w: 600, h: 280 });
  const deepAiBusyRef = useRef(false);
  const deepAiCooldownUntilRef = useRef(0);

  // Listen to theme mutations so canvas ink & paper repaint immediately when user changes theme
  useEffect(() => {
    if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') return;
    const obs = new MutationObserver(() => setPaletteTick((t) => t + 1));
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class', 'style'],
    });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (deepAiCooldownSec <= 0) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((deepAiCooldownUntilRef.current - Date.now()) / 1000));
      setDeepAiCooldownSec(rem);
    }, 250);
    return () => window.clearInterval(id);
  }, [deepAiCooldownSec]);

  useEffect(() => {
    setLanguage(initialLanguage);
    setMode(initialMode);
    if (initialTargetId) setSelectedTargetId(initialTargetId);
  }, [initialLanguage, initialMode, initialTargetId]);

  useEffect(() => {
    const onHist = () => setSummaryRefresh((x) => x + 1);
    window.addEventListener('handwriting-history:updated', onHist);
    return () => window.removeEventListener('handwriting-history:updated', onHist);
  }, []);

  useEffect(() => () => stopBrowserSpeech(), []);

  const targets = useMemo(() => getHandwritingTargets(language, mode), [language, mode]);

  const activeTarget: HandwritingTargetItem = useMemo(() => {
    if (language === 'chinese' && customChineseTarget) return customChineseTarget;
    const found = targets.find((t) => t.id === selectedTargetId);
    return found ?? targets[0];
  }, [language, customChineseTarget, targets, selectedTargetId]);

  useEffect(() => {
    if (!customChineseTarget && activeTarget && activeTarget.id !== selectedTargetId) {
      setSelectedTargetId(activeTarget.id);
    }
  }, [customChineseTarget, activeTarget, selectedTargetId]);

  // Reset canvas when switching target/mode/language
  const resetPracticeCanvas = useCallback(() => {
    setStrokes([]);
    activeStrokeRef.current = null;
    setResult(null);
    setDeepAiResult(null);
    setDeepAiError(null);
    setEvalError(null);
    setLoggedNote(null);
    setTypedGerman('');
  }, []);

  useEffect(() => {
    resetPracticeCanvas();
  }, [activeTarget?.id, language, mode, resetPracticeCanvas]);

  const verifiedToBreakdown = useCallback((v: VerifiedChineseCharData): ChineseCharBreakdown => ({
    char: v.char,
    pinyin: v.pinyin,
    meaning: v.meaning,
    strokeCount: v.strokeCount,
    radical: v.radical,
    verifiedSource: v.verifiedSource,
    coordSize: 256,
    strokes: v.strokes.map((s) => ({
      number: s.number,
      name: s.name,
      direction: s.direction,
      shortDir: s.shortDir,
      path: s.path,
      startX: s.startX,
      startY: s.startY,
      endX: s.endX,
      endY: s.endY,
      labelX: s.labelX,
      labelY: s.labelY,
      isRadical: s.isRadical,
      durationMs: s.durationMs,
    })),
  }), []);

  const selectVerifiedChineseChar = useCallback((v: VerifiedChineseCharData) => {
    setLanguage('chinese');
    setCustomLookupError(null);
    setCustomChineseTarget({
      id: `zh-verified-${v.char}`,
      language: 'chinese',
      mode: v.category === 'stroke' ? 'basics' : 'words',
      target: v.char,
      label: v.char,
      pinyin: v.pinyin || undefined,
      meaning: v.meaning || 'Verified Chinese character',
      requiredStrokeCount: v.strokeCount,
      cellCount: 1,
      chineseChars: [verifiedToBreakdown(v)],
      howToDraw: [
        `Click "Play Order" to animate all ${v.strokeCount} verified PRC strokes in exact sequence.`,
        'Follow the moving brush-tip arrow from start to finish for each stroke.',
        'Check proportions against the centered 田字格 crosshairs.',
      ],
      commonMistakes: [
        `Drawing fewer or more than ${v.strokeCount} ${v.strokeCount === 1 ? 'stroke' : 'strokes'}.`,
        'Reversing horizontal (Left → Right) or vertical (Top → Bottom) directions.',
      ],
    });
  }, [verifiedToBreakdown]);

  const handleDynamicLookup = async () => {
    const ch = Array.from(customLookupInput.trim())[0] || '';
    if (!ch || !/^\p{Script=Han}$/u.test(ch)) {
      setCustomLookupError('Enter a single Simplified Chinese character (e.g. 爱, 书, 水).');
      return;
    }
    setCustomLookupError(null);
    if (VERIFIED_CHINESE_STROKES[ch]) {
      selectVerifiedChineseChar(VERIFIED_CHINESE_STROKES[ch]);
      setCustomLookupInput('');
      return;
    }
    setCustomLookupBusy(true);
    try {
      const resp = await fetch(`/api/handwriting/stroke-data/${encodeURIComponent(ch)}`);
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || !json?.data) {
        setCustomLookupError(
          json?.error || `Verified stroke-order data is unavailable for "${ch}".`
        );
        return;
      }
      const data = json.data as VerifiedChineseCharData;
      setDynamicChars((prev) => (prev.some((x) => x.char === data.char) ? prev : [...prev, data]));
      selectVerifiedChineseChar(data);
      setCustomLookupInput('');
    } catch {
      setCustomLookupError('Could not load stroke data right now. Please retry.');
    } finally {
      setCustomLookupBusy(false);
    }
  };

  const filteredLibraryChars = useMemo(() => {
    return VERIFIED_CHINESE_CHAR_LIST.filter((ch) => {
      if (libraryFilter === 'all') return true;
      return VERIFIED_CHINESE_STROKES[ch]?.category === libraryFilter;
    });
  }, [libraryFilter]);

  // In memory/dictation mode default trace guide OFF
  useEffect(() => {
    if (mode === 'sentences' && (sentencePracticeKind === 'memory' || sentencePracticeKind === 'dictation')) {
      setShowTraceGuide(false);
    }
  }, [mode, sentencePracticeKind]);

  const summary = useMemo(() => {
    void summaryRefresh;
    return computeWritingSkillSummary(language);
  }, [language, summaryRefresh]);

  const cellCount = useMemo(() => {
    if (language === 'chinese') {
      if (customChineseTarget) return 1;
      if (mode === 'basics') return 1;
      return Math.min(8, Math.max(1, activeTarget.cellCount ?? Array.from(activeTarget.target).length));
    }
    return 1;
  }, [language, customChineseTarget, mode, activeTarget]);

  const renderCanvas = useCallback(
    (overrideStroke?: RecordedStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
      const { w, h } = canvasSizeRef.current;
      if (w <= 0 || h <= 0) return;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pal = readThemePalette();
      void paletteTick;

      // Subtle paper fill
      ctx.fillStyle = pal.paper;
      ctx.fillRect(0, 0, w, h);

      // Language-specific paper guide lines
      if (language === 'chinese') {
        const pad = 16;
        const availW = w - pad * 2;
        const availH = h - pad * 2;
        const cols = cellCount;
        const rows = mode === 'sentences' && activeTarget.target.length > cols ? 2 : 1;
        const boxSize = Math.min(availW / cols, availH / rows, 240);
        const totalW = boxSize * cols;
        const totalH = boxSize * rows;
        const ox = (w - totalW) / 2;
        const oy = (h - totalH) / 2;

        const chars = Array.from(activeTarget.target);
        const effectiveGuide =
          showTraceGuide &&
          !(mode === 'sentences' && (sentencePracticeKind === 'memory' || sentencePracticeKind === 'dictation'));

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const bx = ox + c * boxSize;
            const by = oy + r * boxSize;
            ctx.save();
            ctx.strokeStyle = pal.gridMajor;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(bx, by, boxSize, boxSize);

            // Inner Tianzige crosshairs + diagonals
            ctx.strokeStyle = pal.grid;
            ctx.lineWidth = 0.85;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(bx + boxSize / 2, by);
            ctx.lineTo(bx + boxSize / 2, by + boxSize);
            ctx.moveTo(bx, by + boxSize / 2);
            ctx.lineTo(bx + boxSize, by + boxSize / 2);
            ctx.stroke();

            ctx.globalAlpha = 0.45;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + boxSize, by + boxSize);
            ctx.moveTo(bx + boxSize, by);
            ctx.lineTo(bx, by + boxSize);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();

            // Faint ghost Hanzi inside Tianzige
            const ch = chars[r * cols + c];
            if (effectiveGuide && ch) {
              ctx.save();
              ctx.fillStyle = pal.ghost;
              ctx.globalAlpha = 0.24;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.font = `400 ${Math.round(boxSize * 0.72)}px "Noto Serif SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", serif`;
              ctx.fillText(ch, bx + boxSize / 2, by + boxSize / 2 + boxSize * 0.03);
              ctx.restore();
            }
          }
        }
      } else {
        // German lined handwriting paper (ascender / midline dashed / baseline strong / descender)
        const rows = mode === 'sentences' ? 2 : 1;
        const padX = 22;
        const padY = 20;
        const rowH = (h - padY * 2) / rows;

        for (let r = 0; r < rows; r++) {
          const top = padY + r * rowH;
          const ascY = top + rowH * 0.2;
          const midY = top + rowH * 0.45;
          const baseY = top + rowH * 0.76;
          const descY = top + rowH * 0.93;

          ctx.save();
          // Ascender
          ctx.strokeStyle = pal.grid;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(padX, ascY);
          ctx.lineTo(w - padX, ascY);
          ctx.stroke();

          // Midline (dashed)
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = pal.grid;
          ctx.beginPath();
          ctx.moveTo(padX, midY);
          ctx.lineTo(w - padX, midY);
          ctx.stroke();
          ctx.setLineDash([]);

          // Baseline (stronger)
          ctx.strokeStyle = pal.gridMajor;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(padX, baseY);
          ctx.lineTo(w - padX, baseY);
          ctx.stroke();

          // Descender
          ctx.strokeStyle = pal.grid;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(padX, descY);
          ctx.lineTo(w - padX, descY);
          ctx.stroke();
          ctx.restore();
        }

        // German ghost text guide (print vs cursive)
        const effectiveGuide =
          showTraceGuide &&
          !(mode === 'sentences' && (sentencePracticeKind === 'memory' || sentencePracticeKind === 'dictation'));

        if (effectiveGuide) {
          ctx.save();
          ctx.fillStyle = pal.ghost;
          ctx.globalAlpha = 0.24;
          const isCursive = germanScriptStyle === 'cursive';
          const fontFamily = isCursive
            ? '"Segoe Script", "Snell Roundhand", "Bradley Hand", Georgia, serif'
            : '"Plus Jakarta Sans", "Inter", system-ui, sans-serif';
          const fontStyle = isCursive ? 'italic' : 'normal';

          if (mode === 'sentences') {
            const words = activeTarget.target.split(' ');
            const midIdx = Math.ceil(words.length / 2);
            const line1 = words.slice(0, midIdx).join(' ');
            const line2 = words.slice(midIdx).join(' ');
            const fontSize = Math.max(22, Math.min(38, Math.floor((w - 60) / Math.max(line1.length, 12) * 1.65)));
            ctx.font = `${fontStyle} 500 ${fontSize}px ${fontFamily}`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText(line1, 32, padY + rowH * 0.76 - 2);
            if (line2) ctx.fillText(line2, 32, padY + rowH + rowH * 0.76 - 2);
          } else {
            const fontSize =
              mode === 'basics'
                ? Math.min(132, Math.round((h - padY * 2) * 0.6))
                : Math.max(36, Math.min(82, Math.floor((w - 80) / Math.max(activeTarget.target.length, 4) * 1.38)));
            ctx.font = `${fontStyle} 500 ${fontSize}px ${fontFamily}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText(activeTarget.target, w / 2, padY + rowH * 0.76 - 2);
          }
          ctx.restore();
        }
      }

      // Draw all committed strokes + active stroke
      for (const s of strokes) {
        drawSmoothStroke(ctx, s.points, w, h, penSize, pal.ink);
      }
      if (overrideStroke) {
        drawSmoothStroke(ctx, overrideStroke.points, w, h, penSize, pal.ink);
      }
    },
    [
      activeTarget.target,
      cellCount,
      germanScriptStyle,
      language,
      mode,
      paletteTick,
      penSize,
      sentencePracticeKind,
      showTraceGuide,
      strokes,
    ]
  );

  // ResizeObserver keeps canvas sharp and preserves all strokes on resize!
  useEffect(() => {
    const wrap = canvasWrapRef.current;
    if (!wrap) return;
    const desiredH =
      mode === 'sentences' ? 250 : language === 'chinese' && mode === 'basics' ? 280 : 240;

    const update = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0) return;
      canvasSizeRef.current = { w: Math.round(rect.width), h: desiredH };
      if (canvasRef.current) {
        canvasRef.current.style.width = `${rect.width}px`;
        canvasRef.current.style.height = `${desiredH}px`;
      }
      renderCanvas(activeStrokeRef.current);
    };

    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const ro = new ResizeObserver(update);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [language, mode, renderCanvas]);

  useEffect(() => {
    renderCanvas(activeStrokeRef.current);
  }, [renderCanvas]);

  const toNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const startedAt = activeStrokeRef.current?.startedAt ?? performance.now();
    return {
      x,
      y,
      t: Math.max(0, performance.now() - startedAt),
      p: e.pointerType === 'pen' || e.pressure > 0 ? e.pressure : undefined,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on older touch environments
    }
    const now = performance.now();
    const pt = toNormalizedPoint(e);
    activeStrokeRef.current = {
      id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      points: [{ ...pt, t: 0 }],
      startedAt: now,
      endedAt: now,
    };
    renderCanvas(activeStrokeRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    const pt = toNormalizedPoint(e);
    const prev = activeStrokeRef.current.points[activeStrokeRef.current.points.length - 1];
    // Filter micro-jitter while preserving smooth curves
    if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.0025) return;
    activeStrokeRef.current.points.push(pt);
    activeStrokeRef.current.endedAt = performance.now();
    renderCanvas(activeStrokeRef.current);
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    const done = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (done.points.length > 0) {
      setStrokes((prev) => [...prev, done]);
    }
  };

  const handleUndo = () => {
    setStrokes((prev) => prev.slice(0, -1));
    setResult(null);
    setDeepAiResult(null);
    setDeepAiError(null);
    setEvalError(null);
  };

  const handleClear = () => {
    setStrokes([]);
    activeStrokeRef.current = null;
    setResult(null);
    setDeepAiResult(null);
    setDeepAiError(null);
    setEvalError(null);
    setLoggedNote(null);
  };

  const handleInsertGermanChar = (ch: string) => {
    const el = typedInputRef.current;
    if (!el) {
      setTypedGerman((prev) => prev + ch);
      return;
    }
    const start = el.selectionStart ?? typedGerman.length;
    const end = el.selectionEnd ?? typedGerman.length;
    const next = typedGerman.slice(0, start) + ch + typedGerman.slice(end);
    setTypedGerman(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  /**
   * Renders ONLY the student's actual drawn strokes (zero trace guide!) onto a crisp
   * high-contrast offscreen PNG so Gemini Vision evaluates genuine handwriting accurately.
   */
  const exportCleanStrokesPng = (): string => {
    const { w, h } = canvasSizeRef.current;
    const exportW = Math.max(480, Math.min(960, w));
    const exportH = Math.max(220, Math.round((h / Math.max(1, w)) * exportW));
    const off = document.createElement('canvas');
    off.width = exportW;
    off.height = exportH;
    const ctx = off.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, exportW, exportH);

    // Subtle baseline/grid so vision sees alignment & capitalization height without cheating trace guide
    ctx.strokeStyle = 'rgba(180,180,180,0.45)';
    ctx.lineWidth = 1;
    if (language === 'chinese') {
      const pad = 16;
      const boxSize = Math.min((exportW - pad * 2) / cellCount, exportH - pad * 2, 240);
      const totalW = boxSize * cellCount;
      const ox = (exportW - totalW) / 2;
      const oy = (exportH - boxSize) / 2;
      for (let c = 0; c < cellCount; c++) {
        ctx.strokeRect(ox + c * boxSize, oy, boxSize, boxSize);
      }
    } else {
      const rows = mode === 'sentences' ? 2 : 1;
      const padY = 20;
      const rowH = (exportH - padY * 2) / rows;
      for (let r = 0; r < rows; r++) {
        const baseY = padY + r * rowH + rowH * 0.76;
        ctx.beginPath();
        ctx.moveTo(22, baseY);
        ctx.lineTo(exportW - 22, baseY);
        ctx.stroke();
      }
    }

    const scaledPen = Math.max(4, Math.round(penSize * (exportW / Math.max(1, w))));
    for (const s of strokes) {
      drawSmoothStroke(ctx, s.points, exportW, exportH, scaledPen, '#111111');
    }
    return off.toDataURL('image/png');
  };

  const logMistakeToSystems = async (
    record: HandwritingSubmissionRecord,
    ev: HandwritingEvaluationResult
  ) => {
    const ms = ev.mistakeSummary;
    if (!ms?.shouldLog) return;

    const subjectLabel =
      language === 'chinese' ? 'Chinese HSK Handwriting' : 'German TestDaF Handwriting';

    // 1. Dispatch to LanguageDashboardWorkspace Weak Points Deck & Reviewing Mistakes of the Day
    window.dispatchEvent(
      new CustomEvent('handwriting-mistake:logged', {
        detail: {
          language,
          mistake: {
            category: 'Writing',
            prompt: `[Handwriting · ${activeTarget.mode}] ${ms.practiceQuestion.prompt}`,
            wrongAnswer: ev.inputKind === 'typed_german' ? ev.typedText || '(blank)' : ev.recognizedText || '(unclear)',
            correctAnswer: ms.practiceQuestion.options[ms.practiceQuestion.correctIndex] || activeTarget.target,
            explanation: `${ms.exactMistake} ${ms.whyItHappened} Fix: ${ms.simpleCorrection}`,
            options: ms.practiceQuestion.options,
            correctIndex: ms.practiceQuestion.correctIndex,
          },
        },
      })
    );
    let loggedWeak = true;
    let loggedBlack = false;

    // 2. Persist into Astra server-side Black Notebook (auto-deduplicated by conceptTag + subject)
    try {
      const resp = await fetch('/api/astra/black-notebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptTag: ms.conceptTag,
          subject: subjectLabel,
          exactMistake: ms.exactMistake,
          whyItHappened: ms.whyItHappened,
          simpleCorrection: ms.simpleCorrection,
          correctRule: ms.correctRule,
          newExample: ms.newExample,
          practiceQuestion: ms.practiceQuestion,
          sourceContext: `Handwriting & Script Studio (${activeTarget.mode}: ${activeTarget.target})`,
        }),
      });
      if (resp.ok) {
        loggedBlack = true;
        window.dispatchEvent(new CustomEvent('astra-black-notebook:updated'));
      }
    } catch {
      loggedBlack = false;
    }

    markSubmissionLogged(language, record.id, {
      loggedToWeakPoints: loggedWeak,
      loggedToBlackNotebook: loggedBlack,
    });
    setLoggedNote({ weakPoints: loggedWeak, blackNotebook: loggedBlack });
  };

  const persistSubmission = async (
    ev: HandwritingEvaluationResult,
    isTypedGerman: boolean
  ) => {
    const charCount =
      language === 'chinese'
        ? Array.from(activeTarget.target.replace(/[，。！？、\s]/g, '')).length
        : (isTypedGerman ? typedGerman.trim() : activeTarget.target).replace(/\s+/g, '').length;
    const wordCount =
      language === 'chinese'
        ? mode === 'sentences'
          ? Math.max(1, Math.round(charCount / 2))
          : mode === 'words'
          ? 1
          : 0
        : (isTypedGerman ? typedGerman.trim() : activeTarget.target)
            .split(/\s+/)
            .filter(Boolean).length;

    const record: HandwritingSubmissionRecord = {
      id: `hw_rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      language,
      mode,
      targetId: activeTarget.id,
      target: activeTarget.target,
      meaning: activeTarget.meaning,
      pinyin: activeTarget.pinyin,
      inputKind: isTypedGerman ? 'typed_german' : 'canvas',
      sentencePracticeKind: mode === 'sentences' ? sentencePracticeKind : undefined,
      germanScriptStyle: language === 'german' ? germanScriptStyle : undefined,
      traceGuideUsed:
        showTraceGuide &&
        !(mode === 'sentences' && (sentencePracticeKind === 'memory' || sentencePracticeKind === 'dictation')),
      drawnStrokeCount: strokes.length,
      requiredStrokeCount: activeTarget.requiredStrokeCount,
      typedText: isTypedGerman ? typedGerman.trim() : undefined,
      evaluation: ev,
      characterCount: charCount,
      wordCount,
      createdAt: new Date().toISOString(),
    };

    saveWritingSubmission(record);

    if (ev.mistakeSummary?.shouldLog) {
      await logMistakeToSystems(record, ev);
    }
  };

  /**
   * PRIMARY EVALUATION — Instant Zero-Quota Local Geometric Grading!
   * Works 100% independently of Gemini API availability or rate limits.
   */
  const handleSubmitEvaluation = async () => {
    setEvalError(null);
    setDeepAiError(null);
    setLoggedNote(null);

    const isTypedGerman = language === 'german' && mode === 'sentences' && germanInputTab === 'typed';
    if (isTypedGerman && typedGerman.trim().length === 0) {
      setEvalError('Type the German sentence before checking.');
      return;
    }
    if (!isTypedGerman && strokes.length === 0) {
      setEvalError('Draw on the paper canvas first before checking your writing.');
      return;
    }

    setEvaluating(true);
    try {
      const ev = gradeHandwritingLocally({
        language,
        mode,
        target: activeTarget.target,
        strokes,
        requiredStrokeCount: activeTarget.requiredStrokeCount,
        germanScriptStyle: language === 'german' ? germanScriptStyle : undefined,
        typedText: isTypedGerman ? typedGerman.trim() : undefined,
        inputKind: isTypedGerman ? 'typed_german' : 'canvas',
        cellCount,
        dynamicChars,
      });

      setResult(ev);
      await persistSubmission(ev, isTypedGerman);
    } finally {
      setEvaluating(false);
    }
  };

  /**
   * OPTIONAL DEEP AI COACH CRITIQUE — ONLY called on explicit button click!
   * Exports compressed 256×256 JPEG (q=0.7), enforces 3s cooldown, prevents duplicate requests,
   * uses exponential backoff on HTTP 429, and NEVER erases or hides the completed local evaluation.
   */
  const handleDeepAiCritique = async () => {
    const isTypedGerman = language === 'german' && mode === 'sentences' && germanInputTab === 'typed';
    if (isTypedGerman && typedGerman.trim().length === 0) {
      setDeepAiError('Type the German sentence first before requesting AI critique.');
      return;
    }
    if (!isTypedGerman && strokes.length === 0) {
      setDeepAiError('Draw on the canvas first before requesting Deep AI Coach Critique.');
      return;
    }
    if (deepAiBusyRef.current) return;
    const now = Date.now();
    if (now < deepAiCooldownUntilRef.current) {
      setDeepAiCooldownSec(Math.ceil((deepAiCooldownUntilRef.current - now) / 1000));
      return;
    }

    // Always guarantee instant local evaluation is present BEFORE attempting Gemini!
    if (!result) {
      await handleSubmitEvaluation();
    }

    deepAiBusyRef.current = true;
    deepAiCooldownUntilRef.current = now + DEEP_AI_COOLDOWN_MS;
    setDeepAiCooldownSec(Math.ceil(DEEP_AI_COOLDOWN_MS / 1000));
    setDeepAiBusy(true);
    setDeepAiError(null);

    try {
      const imageDataUrl = isTypedGerman
        ? undefined
        : exportCompressedJpeg256(
            strokes,
            language,
            mode,
            cellCount,
            penSize,
            canvasSizeRef.current.w
          );
      const strokeSummary =
        !isTypedGerman && language === 'chinese'
          ? summarizeStrokesForVision(strokes, cellCount)
          : undefined;

      const { evaluation } = await callDeepAiCritiqueWithBackoff(
        {
          language,
          mode,
          inputKind: isTypedGerman ? 'typed_german' : 'canvas',
          target: activeTarget.target,
          targetPinyin: activeTarget.pinyin,
          targetMeaning: activeTarget.meaning,
          requiredStrokeCount: activeTarget.requiredStrokeCount,
          drawnStrokeCount: strokes.length,
          strokeSummary,
          imageDataUrl,
          typedText: isTypedGerman ? typedGerman.trim() : undefined,
          germanScriptStyle: language === 'german' ? germanScriptStyle : undefined,
          sentencePracticeKind: mode === 'sentences' ? sentencePracticeKind : undefined,
          traceGuideUsed:
            showTraceGuide &&
            !(mode === 'sentences' && (sentencePracticeKind === 'memory' || sentencePracticeKind === 'dictation')),
        },
        {
          maxRetries: 2,
          onRetry: (attempt) =>
            setDeepAiError(
              `Temporary rate limit — retrying Deep AI critique (attempt ${attempt}/2). Your local score stays intact above.`
            ),
        }
      );

      setDeepAiError(null);
      setDeepAiResult(evaluation);
      if (evaluation.mistakeSummary?.shouldLog) {
        await persistSubmission(evaluation, isTypedGerman);
      }
    } catch (err) {
      setDeepAiError(
        err instanceof Error
          ? err.message
          : 'Deep AI Vision is temporarily unavailable. Your completed local evaluation remains safe above.'
      );
    } finally {
      deepAiBusyRef.current = false;
      setDeepAiBusy(false);
    }
  };

  const handlePlayDictation = (slow = false) => {
    const text = activeTarget.dictationText || activeTarget.target;
    speakText(text, language === 'chinese' ? 'zh-CN' : 'de-DE', slow ? 0.72 : 0.96);
  };

  const hideTargetPrompt =
    mode === 'sentences' && (sentencePracticeKind === 'memory' || sentencePracticeKind === 'dictation');

  return (
    <div
      className={
        isModal
          ? 'w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-3xl border shadow-2xl p-4 sm:p-6 space-y-5'
          : 'w-full rounded-3xl border p-4 sm:p-6 space-y-5'
      }
      style={{
        backgroundColor: 'var(--world-bg)',
        borderColor: 'var(--world-border-strong)',
        color: 'var(--world-text)',
      }}
    >
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--world-border)' }}>
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
            <PenTool className="w-4 h-4" />
            Interactive Handwriting &amp; Script Studio
            {sourceLabel ? <span className="world-text-soft">· {sourceLabel}</span> : null}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold world-text">
            {language === 'chinese' ? 'Chinese HSK Writing Practice (汉字练习)' : 'German TestDaF / DSH Script Practice'}
          </h2>
          <p className="text-xs sm:text-sm world-text-muted">
            Mouse, touch &amp; stylus supported · Honest AI vision evaluation · Separate Chinese &amp; German skill history
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <div
            className="inline-flex rounded-xl border p-0.5"
            style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)' }}
            role="tablist"
            aria-label="Handwriting studio language"
          >
            {(['chinese', 'german'] as HandwritingLanguage[]).map((lang) => {
              const active = language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setLanguage(lang);
                    setGermanInputTab('canvas');
                    setCustomChineseTarget(null);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                    color: active ? 'var(--accent-primary-text)' : 'var(--world-text-muted)',
                  }}
                >
                  {lang === 'chinese' ? 'Chinese · HSK' : 'German · TestDaF'}
                </button>
              );
            })}
          </div>

          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Handwriting Studio"
              className="p-2 rounded-xl border cursor-pointer hover:opacity-80"
              style={{
                backgroundColor: 'var(--world-surface)',
                borderColor: 'var(--world-border)',
                color: 'var(--world-text)',
              }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Live Saved Metrics Strip (real data only — unassessed shows "Not Assessed") */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 rounded-2xl border p-3"
        style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
      >
        <MetricCell label="Submissions" value={String(summary.submissionCount)} />
        <MetricCell label="Chars Written" value={String(summary.totalCharactersWritten)} />
        <MetricCell label="Legibility" value={formatMetricPct(summary.averageLegibilityPct)} />
        {language === 'chinese' ? (
          <>
            <MetricCell label="Char Accuracy" value={formatMetricPct(summary.chinese?.characterAccuracyPct)} />
            <MetricCell label="Stroke Count" value={formatMetricPct(summary.chinese?.strokeCountAccuracyPct)} />
            <MetricCell label="Stroke Order" value={formatMetricPct(summary.chinese?.strokeOrderAccuracyPct)} />
          </>
        ) : (
          <>
            <MetricCell label="Umlaut Acc." value={formatMetricPct(summary.german?.umlautAccuracyPct)} />
            <MetricCell label="Eszett (ß)" value={formatMetricPct(summary.german?.eszettAccuracyPct)} />
            <MetricCell label="Capitalization" value={formatMetricPct(summary.german?.capitalizationAccuracyPct)} />
          </>
        )}
      </div>

      {/* Three Progressive Modes */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              id: 'basics' as HandwritingMode,
              label:
                language === 'chinese'
                  ? 'Mode 1 · Basic Strokes & Radicals'
                  : 'Mode 1 · Umlauts & Eszett',
            },
            {
              id: 'words' as HandwritingMode,
              label:
                language === 'chinese'
                  ? 'Mode 2 · Whole Characters & Words'
                  : 'Mode 2 · German Words',
            },
            { id: 'sentences' as HandwritingMode, label: 'Mode 3 · Full Sentences' },
          ] as const
        ).map((m) => {
          const active = mode === m.id && !customChineseTarget;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setCustomChineseTarget(null);
                setMode(m.id);
                if (m.id !== 'sentences') setGermanInputTab('canvas');
              }}
              className="px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? 'var(--accent-primary-soft)' : 'var(--world-surface)',
                borderColor: active ? 'var(--accent-primary)' : 'var(--world-border)',
                color: active ? 'var(--accent-primary)' : 'var(--world-text)',
              }}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Target selector strip */}
      <div className="flex flex-wrap gap-2">
        {targets.map((t) => {
          const selected = !customChineseTarget && t.id === activeTarget.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setCustomChineseTarget(null);
                setSelectedTargetId(t.id);
              }}
              className="px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: selected ? 'var(--accent-primary)' : 'var(--world-surface)',
                borderColor: selected ? 'var(--accent-primary)' : 'var(--world-border)',
                color: selected ? 'var(--accent-primary-text)' : 'var(--world-text)',
              }}
            >
              {mode === 'sentences' ? t.label : t.target}
              {language === 'chinese' && t.requiredStrokeCount ? (
                <span className="ml-1.5 opacity-80 text-[11px]">{t.requiredStrokeCount}s</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Verified 34-Character Animated Chinese Library + Dynamic Lookup (9,500+ Hanzi) */}
      {language === 'chinese' && (
        <div
          className="rounded-2xl border p-3 space-y-2.5"
          style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider world-text-soft mr-1">
                Verified Library ({VERIFIED_CHINESE_CHAR_LIST.length})
              </span>
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'stroke', label: 'Strokes' },
                  { id: 'radical', label: 'Radicals' },
                  { id: 'hsk', label: 'HSK' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLibraryFilter(f.id)}
                  className="px-2 py-0.5 rounded-md border text-[11px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: libraryFilter === f.id ? 'var(--accent-primary-soft)' : 'var(--world-surface)',
                    borderColor: libraryFilter === f.id ? 'var(--accent-primary)' : 'var(--world-border)',
                    color: libraryFilter === f.id ? 'var(--accent-primary)' : 'var(--world-text-muted)',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={2}
                value={customLookupInput}
                onChange={(e) => setCustomLookupInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleDynamicLookup();
                }}
                placeholder="Any Hanzi (e.g. 爱)"
                aria-label="Lookup any Simplified Chinese character"
                className="w-36 px-2.5 py-1 rounded-lg border text-xs focus:outline-none"
                style={{
                  backgroundColor: 'var(--world-surface)',
                  borderColor: 'var(--world-border-strong)',
                  color: 'var(--world-text)',
                }}
              />
              <button
                type="button"
                onClick={() => void handleDynamicLookup()}
                disabled={customLookupBusy}
                className="px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-text)',
                }}
              >
                {customLookupBusy ? 'Loading…' : 'Load'}
              </button>
            </div>
          </div>

          {customLookupError && (
            <div className="text-[11px]" style={{ color: 'var(--accent-rose)' }}>
              {customLookupError}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {filteredLibraryChars.map((ch) => {
              const info = VERIFIED_CHINESE_STROKES[ch];
              const isSelected = customChineseTarget?.target === ch;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => selectVerifiedChineseChar(info)}
                  title={`${info.char} (${info.pinyin}) — ${info.meaning} · ${info.strokeCount} strokes`}
                  className="px-2 py-1 rounded-lg border text-sm font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isSelected ? 'var(--accent-primary)' : 'var(--world-surface)',
                    borderColor: isSelected ? 'var(--accent-primary)' : 'var(--world-border)',
                    color: isSelected ? 'var(--accent-primary-text)' : 'var(--world-text)',
                  }}
                >
                  {ch}
                  <span className="ml-1 text-[10px] opacity-70">{info.strokeCount}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode 3 Practice Sub-mode Bar */}
      {mode === 'sentences' && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3"
          style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)' }}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'copy' as SentencePracticeKind, label: 'Copy Model' },
                { id: 'memory' as SentencePracticeKind, label: 'From Memory' },
                { id: 'dictation' as SentencePracticeKind, label: 'From Dictation' },
              ] as const
            ).map((k) => {
              const active = sentencePracticeKind === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSentencePracticeKind(k.id)}
                  className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary-soft)' : 'var(--world-surface-soft)',
                    borderColor: active ? 'var(--accent-primary)' : 'var(--world-border)',
                    color: active ? 'var(--accent-primary)' : 'var(--world-text-muted)',
                  }}
                >
                  {k.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handlePlayDictation(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--world-surface-soft)',
                borderColor: 'var(--world-border)',
                color: 'var(--world-text)',
              }}
            >
              <Volume2 className="w-3.5 h-3.5" /> Listen
            </button>
            <button
              type="button"
              onClick={() => handlePlayDictation(true)}
              className="px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--world-surface-soft)',
                borderColor: 'var(--world-border)',
                color: 'var(--world-text-muted)',
              }}
            >
              0.75× Slow
            </button>
          </div>

          {language === 'german' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setGermanInputTab('canvas')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: germanInputTab === 'canvas' ? 'var(--accent-primary)' : 'transparent',
                  borderColor: 'var(--world-border)',
                  color: germanInputTab === 'canvas' ? 'var(--accent-primary-text)' : 'var(--world-text-muted)',
                }}
              >
                <PenTool className="w-3.5 h-3.5" /> Handwrite
              </button>
              <button
                type="button"
                onClick={() => setGermanInputTab('typed')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: germanInputTab === 'typed' ? 'var(--accent-primary)' : 'transparent',
                  borderColor: 'var(--world-border)',
                  color: germanInputTab === 'typed' ? 'var(--accent-primary-text)' : 'var(--world-text-muted)',
                }}
              >
                <Keyboard className="w-3.5 h-3.5" /> Type Sentence
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Split Workspace: Canvas left + Guide/Stroke Order right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-3">
          {/* Prompt Display Card */}
          <div
            className="rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-2"
            style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)' }}
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                {hideTargetPrompt ? `Hidden Target (${sentencePracticeKind})` : 'Target to Write'}
              </div>
              {hideTargetPrompt ? (
                <div className="text-sm world-text-muted mt-0.5">
                  {sentencePracticeKind === 'dictation'
                    ? 'Listen to the audio above and write what you hear without peeking.'
                    : `Meaning: "${activeTarget.meaning}" — write from memory, then check evaluation!`}
                </div>
              ) : (
                <div className="flex flex-wrap items-baseline gap-2.5 mt-0.5">
                  <span
                    className="font-bold world-text"
                    style={{
                      fontSize: mode === 'sentences' ? '1.15rem' : '2rem',
                      fontStyle: language === 'german' && germanScriptStyle === 'cursive' ? 'italic' : 'normal',
                    }}
                  >
                    {activeTarget.target}
                  </span>
                  {activeTarget.pinyin && (
                    <span className="text-sm font-medium" style={{ color: 'var(--accent-primary)' }}>
                      {activeTarget.pinyin}
                    </span>
                  )}
                  <span className="text-xs world-text-muted">{activeTarget.meaning}</span>
                </div>
              )}
            </div>

            {language === 'chinese' && activeTarget.requiredStrokeCount ? (
              <div
                className="px-3 py-1.5 rounded-xl border text-xs font-semibold shrink-0"
                style={{
                  backgroundColor:
                    strokes.length === 0
                      ? 'var(--world-surface-soft)'
                      : strokes.length === activeTarget.requiredStrokeCount
                      ? 'var(--accent-sage)'
                      : 'var(--accent-brass)',
                  borderColor: 'var(--world-border)',
                  color: strokes.length === 0 ? 'var(--world-text)' : 'var(--accent-primary-text)',
                }}
              >
                Strokes: {strokes.length} / {activeTarget.requiredStrokeCount}
              </div>
            ) : language === 'german' && germanInputTab === 'canvas' ? (
              <div className="flex items-center gap-1 rounded-xl border p-0.5" style={{ borderColor: 'var(--world-border)' }}>
                {(['print', 'cursive'] as GermanScriptStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setGermanScriptStyle(style)}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer capitalize"
                    style={{
                      backgroundColor:
                        germanScriptStyle === style ? 'var(--accent-primary-soft)' : 'transparent',
                      color:
                        germanScriptStyle === style ? 'var(--accent-primary)' : 'var(--world-text-muted)',
                    }}
                  >
                    {style}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Canvas OR Typed German Sentence Area */}
          {language === 'german' && mode === 'sentences' && germanInputTab === 'typed' ? (
            <div
              className="rounded-2xl border p-4 space-y-3"
              style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold world-text">Quick-Insert German Characters</span>
                <div className="flex flex-wrap gap-1.5">
                  {GERMAN_QUICK_CHARS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => handleInsertGermanChar(ch)}
                      className="w-8 h-8 rounded-lg border text-sm font-bold cursor-pointer hover:opacity-85 transition-opacity"
                      style={{
                        backgroundColor: 'var(--world-surface-soft)',
                        borderColor: 'var(--world-border-strong)',
                        color: 'var(--world-text)',
                      }}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                ref={typedInputRef}
                value={typedGerman}
                onChange={(e) => setTypedGerman(e.target.value)}
                rows={4}
                placeholder="Type the German sentence with exact umlauts (ä, ö, ü), Eszett (ß), and noun capitalization…"
                className="w-full rounded-xl border p-3 text-base focus:outline-none"
                style={{
                  backgroundColor: 'var(--world-bg)',
                  borderColor: 'var(--world-border-strong)',
                  color: 'var(--world-text)',
                }}
              />
            </div>
          ) : (
            <div className="space-y-2.5">
              <div
                ref={canvasWrapRef}
                className="w-full rounded-2xl border overflow-hidden shadow-sm select-none"
                style={{ borderColor: 'var(--world-border-strong)', backgroundColor: 'var(--world-surface)' }}
              >
                <canvas
                  ref={canvasRef}
                  aria-label={`${language === 'chinese' ? 'Chinese' : 'German'} handwriting canvas for ${activeTarget.target}`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishStroke}
                  onPointerCancel={finishStroke}
                  onPointerLeave={finishStroke}
                  className="block w-full cursor-crosshair"
                  style={{ touchAction: 'none' }}
                />
              </div>

              {/* Canvas Controls Bar */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-2.5"
                style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)' }}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={strokes.length === 0 || evaluating}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-40"
                    style={{
                      backgroundColor: 'var(--world-surface-soft)',
                      borderColor: 'var(--world-border)',
                      color: 'var(--world-text)',
                    }}
                  >
                    <Undo2 className="w-3.5 h-3.5" /> Undo Stroke
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={strokes.length === 0 || evaluating}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-40"
                    style={{
                      backgroundColor: 'var(--world-surface-soft)',
                      borderColor: 'var(--world-border)',
                      color: 'var(--world-text)',
                    }}
                  >
                    <Eraser className="w-3.5 h-3.5" /> Clear Canvas
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTraceGuide((v) => !v)}
                    disabled={hideTargetPrompt}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-40"
                    style={{
                      backgroundColor: showTraceGuide && !hideTargetPrompt
                        ? 'var(--accent-primary-soft)'
                        : 'var(--world-surface-soft)',
                      borderColor: showTraceGuide && !hideTargetPrompt
                        ? 'var(--accent-primary)'
                        : 'var(--world-border)',
                      color: showTraceGuide && !hideTargetPrompt
                        ? 'var(--accent-primary)'
                        : 'var(--world-text)',
                    }}
                  >
                    {showTraceGuide && !hideTargetPrompt ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    Trace Guide
                  </button>
                </div>

                {/* Pen thickness + stroke animation speed */}
                <div className="flex flex-wrap items-center gap-3 text-xs world-text-muted">
                  <label className="inline-flex items-center gap-1.5">
                    <span>Pen</span>
                    <input
                      type="range"
                      min={3}
                      max={14}
                      value={penSize}
                      onChange={(e) => setPenSize(Number(e.target.value))}
                      className="w-16 accent-[var(--accent-primary)]"
                      aria-label="Pen thickness"
                    />
                  </label>
                  {language === 'chinese' && (
                    <label className="inline-flex items-center gap-1.5">
                      <span>Speed</span>
                      <select
                        value={strokeSpeed}
                        onChange={(e) => setStrokeSpeed(Number(e.target.value))}
                        aria-label="Stroke guide animation speed"
                        className="rounded-md border px-1.5 py-0.5 text-xs"
                        style={{
                          backgroundColor: 'var(--world-surface-soft)',
                          borderColor: 'var(--world-border)',
                          color: 'var(--world-text)',
                        }}
                      >
                        <option value={0.6}>Slow</option>
                        <option value={1}>Normal</option>
                        <option value={1.6}>Fast</option>
                      </select>
                    </label>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons: Instant Local Grading (Zero API Quota) + Optional Deep AI Coach Critique */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="text-[11px] world-text-soft">
              Instant local grading uses zero AI quota. Use Deep AI Coach Critique only when you want vision OCR feedback.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSubmitEvaluation()}
                disabled={evaluating}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-text)',
                }}
              >
                {evaluating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {evaluating ? 'Checking…' : 'Check Writing (Instant Local)'}
              </button>
              <button
                type="button"
                onClick={() => void handleDeepAiCritique()}
                disabled={deepAiBusy || deepAiCooldownSec > 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--world-surface)',
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary)',
                }}
              >
                {deepAiBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {deepAiBusy
                  ? 'Analyzing…'
                  : deepAiCooldownSec > 0
                  ? `Wait ${deepAiCooldownSec}s…`
                  : 'Get Deep AI Coach Critique'}
              </button>
            </div>
          </div>

          {/* Local Validation Banner */}
          {evalError && (
            <div
              role="alert"
              className="rounded-2xl border p-3.5 text-xs sm:text-sm flex items-start gap-2.5"
              style={{
                backgroundColor: 'var(--world-surface)',
                borderColor: 'var(--accent-rose)',
                color: 'var(--world-text)',
              }}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-rose)' }} />
              <div className="world-text-muted">{evalError}</div>
            </div>
          )}

          {/* INSTANT LOCAL GEOMETRIC EVALUATION CARD (Zero API Quota — Always Preserved!) */}
          {result && (
            <div
              className="rounded-2xl border p-4 space-y-3"
              style={{
                backgroundColor: 'var(--world-surface)',
                borderColor: result.unreadableFlag
                  ? 'var(--accent-rose)'
                  : result.matchesTarget
                  ? 'var(--accent-sage)'
                  : 'var(--accent-brass)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {result.matchesTarget && !result.unreadableFlag ? (
                    <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--accent-sage)' }} />
                  ) : (
                    <AlertTriangle className="w-5 h-5" style={{ color: 'var(--accent-brass)' }} />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold world-text">
                        {result.unreadableFlag
                          ? 'Canvas Needs Clearer Strokes'
                          : result.matchesTarget
                          ? 'Solid Geometric Alignment'
                          : 'Needs Adjustment — Review Below'}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-md border text-[10px] font-semibold"
                        style={{
                          backgroundColor: 'var(--world-surface-soft)',
                          borderColor: 'var(--world-border-strong)',
                          color: 'var(--world-text-muted)',
                        }}
                      >
                        {result.evaluationSource === 'local_deterministic'
                          ? 'Exact Local Check · Zero API Quota'
                          : 'Local Geometric Estimate · Zero API Quota'}
                      </span>
                    </div>
                    <div className="text-xs world-text-muted mt-0.5">
                      Target: <strong className="world-text">{result.target}</strong>
                      {result.evaluationSource === 'local_geometric'
                        ? ' · Geometric comparison only (click Deep AI Coach Critique for OCR recognition)'
                        : ''}
                    </div>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className="world-text-soft">
                    {result.evaluationSource === 'local_deterministic' ? 'Accuracy' : 'Legibility Est.'}
                  </div>
                  <div className="text-lg font-bold world-text">
                    {formatMetricPct(result.overallScore)}
                  </div>
                </div>
              </div>

              {/* Three Primary Local Cards: Stroke Count / Direction & Angle / Bounding-Box Legibility */}
              {result.chineseMetrics && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div
                    className="rounded-xl border p-2.5 space-y-0.5"
                    style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wide world-text-soft">
                      1 · Stroke Count Check
                    </div>
                    <div className="text-sm font-bold world-text">
                      {result.chineseMetrics.drawnStrokeCount} / {result.chineseMetrics.requiredStrokeCount ?? '—'}
                    </div>
                    <div className="text-[11px] world-text-muted">
                      {result.chineseMetrics.strokeCountMatch === true
                        ? 'Exact match'
                        : result.chineseMetrics.strokeCountMatch === false
                        ? (result.chineseMetrics.missingStrokes ?? 0) > 0
                          ? `Missing ${result.chineseMetrics.missingStrokes} stroke(s)`
                          : `${result.chineseMetrics.extraStrokes} extra stroke(s)`
                        : 'No reference count'}
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-2.5 space-y-0.5"
                    style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wide world-text-soft">
                      2 · Direction &amp; Order Est.
                    </div>
                    <div className="text-sm font-bold world-text capitalize">
                      {result.chineseMetrics.strokeOrderStatus.replace('_', ' ')}
                    </div>
                    <div className="text-[11px] world-text-muted">
                      {result.directionFeedback?.length
                        ? `${result.directionFeedback.filter((d) => d.status === 'good').length}/${result.directionFeedback.length} vectors aligned`
                        : 'See note below'}
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-2.5 space-y-0.5"
                    style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wide world-text-soft">
                      3 · Legibility &amp; Balance
                    </div>
                    <div className="text-sm font-bold world-text">
                      {formatMetricPct(result.legibilityScore)}
                    </div>
                    <div className="text-[11px] world-text-muted">
                      {result.bboxFeedback
                        ? `${result.bboxFeedback.fillPct}% fill · ${result.bboxFeedback.centered ? 'Centered' : 'Off-center'}`
                        : 'Geometric estimate'}
                    </div>
                  </div>
                </div>
              )}

              {/* Per-Stroke Direction & Angle Feedback Table */}
              {result.directionFeedback && result.directionFeedback.length > 0 && (
                <div
                  className="rounded-xl border p-2.5 space-y-1.5 text-xs"
                  style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider world-text-soft">
                    Per-Stroke Vector Feedback (Local Geometric)
                  </div>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {result.directionFeedback.map((df) => (
                      <div
                        key={df.strokeNumber}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5"
                        style={{
                          backgroundColor: 'var(--world-surface)',
                          borderColor:
                            df.status === 'wrong'
                              ? 'var(--accent-rose)'
                              : df.status === 'warn'
                              ? 'var(--accent-brass)'
                              : 'var(--world-border)',
                        }}
                      >
                        <div className="font-medium world-text">
                          S{df.strokeNumber} ({df.strokeName}):{' '}
                          <span className="world-text-muted font-normal">
                            drew {df.drawnDir} vs {df.expectedDir} ({df.angleDiffDeg}° off)
                          </span>
                        </div>
                        <span
                          className="text-[10px] font-semibold uppercase"
                          style={{
                            color:
                              df.status === 'wrong'
                                ? 'var(--accent-rose)'
                                : df.status === 'warn'
                                ? 'var(--accent-brass)'
                                : 'var(--accent-sage)',
                          }}
                        >
                          {df.status === 'good' ? 'Aligned' : df.status === 'warn' ? 'Tilt' : 'Mismatch'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.germanMetrics && (
                <div
                  className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-xl border p-2.5 text-xs"
                  style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
                >
                  <MetricCell label="Umlaut" value={formatMetricPct(result.germanMetrics.umlautAccuracy)} />
                  <MetricCell label="Eszett (ß)" value={formatMetricPct(result.germanMetrics.eszettAccuracy)} />
                  <MetricCell label="Capitals" value={formatMetricPct(result.germanMetrics.capitalizationAccuracy)} />
                  <MetricCell label="Spelling" value={formatMetricPct(result.germanMetrics.spellingAccuracy)} />
                  <MetricCell label="Grammar" value={formatMetricPct(result.germanMetrics.grammarScore)} />
                </div>
              )}

              {result.correctPoints.length > 0 && (
                <div className="text-xs space-y-1">
                  <div className="font-semibold" style={{ color: 'var(--accent-sage)' }}>
                    What You Did Right
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 world-text-muted">
                    {result.correctPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.issues.length > 0 && (
                <div className="text-xs space-y-1">
                  <div className="font-semibold" style={{ color: 'var(--accent-rose)' }}>
                    What Needs Work
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 world-text-muted">
                    {result.issues.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.specificCorrections.length > 0 && (
                <div className="text-xs space-y-1">
                  <div className="font-semibold world-text">Specific Corrections</div>
                  <ul className="list-disc pl-4 space-y-0.5 world-text-muted">
                    {result.specificCorrections.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {loggedNote && (
                <div
                  className="rounded-xl border px-3 py-2 text-xs flex flex-wrap items-center gap-2"
                  style={{
                    backgroundColor: 'var(--accent-primary-soft)',
                    borderColor: 'var(--accent-primary)',
                    color: 'var(--world-text)',
                  }}
                >
                  <BookOpenCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <span>
                    Saved to{' '}
                    <strong>
                      {loggedNote.weakPoints ? 'Weak Points Deck & Reviewing Mistakes of the Day' : ''}
                      {loggedNote.weakPoints && loggedNote.blackNotebook ? ' + ' : ''}
                      {loggedNote.blackNotebook ? 'Black Notebook' : ''}
                    </strong>{' '}
                    for targeted revision.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Optional Deep AI Error Banner (never replaces local result!) */}
          {deepAiError && (
            <div
              role="alert"
              className="rounded-2xl border p-3.5 text-xs flex items-start gap-2.5"
              style={{
                backgroundColor: 'var(--world-surface)',
                borderColor: 'var(--accent-brass)',
                color: 'var(--world-text)',
              }}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-brass)' }} />
              <div className="space-y-0.5">
                <div className="font-semibold">Deep AI Coach Critique Unavailable</div>
                <div className="world-text-muted">{deepAiError}</div>
              </div>
            </div>
          )}

          {/* OPTIONAL DEEP AI VISION CRITIQUE CARD (Separate from Local Geometric Estimate) */}
          {deepAiResult && (
            <div
              className="rounded-2xl border p-4 space-y-2.5"
              style={{
                backgroundColor: 'var(--world-surface)',
                borderColor: 'var(--accent-primary)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                  <div>
                    <div className="text-sm font-bold world-text">Deep AI Coach Critique (Vision OCR)</div>
                    <div className="text-xs world-text-muted">
                      Recognized: <strong className="world-text">{deepAiResult.recognizedText}</strong> · Confidence:{' '}
                      <span className="capitalize">{deepAiResult.confidence}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className="world-text-soft">AI Score</div>
                  <div className="text-lg font-bold world-text">{formatMetricPct(deepAiResult.overallScore)}</div>
                </div>
              </div>
              {deepAiResult.correctPoints.length > 0 && (
                <ul className="list-disc pl-4 space-y-0.5 text-xs world-text-muted">
                  {deepAiResult.correctPoints.map((pt, i) => <li key={i}>{pt}</li>)}
                </ul>
              )}
              {deepAiResult.issues.length > 0 && (
                <ul className="list-disc pl-4 space-y-0.5 text-xs" style={{ color: 'var(--accent-rose)' }}>
                  {deepAiResult.issues.map((pt, i) => <li key={i}>{pt}</li>)}
                </ul>
              )}
              {deepAiResult.specificCorrections.length > 0 && (
                <div className="text-xs world-text">
                  <strong>Coach Fix:</strong> {deepAiResult.specificCorrections.join(' ')}
                </div>
              )}
              <div className="text-xs world-text-muted">
                <strong>Next Exercise:</strong> {deepAiResult.nextExercise}
              </div>
            </div>
          )}
        </div>

        {/* Right Side Guide Panel */}
        <div className="lg:col-span-5 space-y-3">
          {language === 'chinese' && (
            activeTarget.chineseChars && activeTarget.chineseChars.length > 0 ? (
              <ChineseStrokeOrderDiagram
                characters={activeTarget.chineseChars}
                speedMultiplier={strokeSpeed}
                onDynamicCharLoaded={(data) =>
                  setDynamicChars((prev) => (prev.some((x) => x.char === data.char) ? prev : [...prev, data]))
                }
              />
            ) : (
              <ChineseStrokeOrderDiagram
                charList={Array.from(activeTarget.target.replace(/[，。！？、\s]/g, '')).slice(0, 6)}
                speedMultiplier={strokeSpeed}
                onDynamicCharLoaded={(data) =>
                  setDynamicChars((prev) => (prev.some((x) => x.char === data.char) ? prev : [...prev, data]))
                }
              />
            )
          )}

          {/* How to Draw / Formation Guide */}
          <div
            className="rounded-2xl border p-3.5 space-y-2.5"
            style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)' }}
          >
            <div className="text-xs font-semibold uppercase tracking-wider world-text-soft">
              How to Write It
            </div>
            <ol className="list-decimal pl-4 space-y-1 text-xs world-text-muted">
              {activeTarget.howToDraw.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>

            {language === 'german' && activeTarget.cursiveTip && (
              <div
                className="rounded-xl border p-2.5 text-xs"
                style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
              >
                <strong className="world-text">Cursive tip:</strong>{' '}
                <span className="world-text-muted">{activeTarget.cursiveTip}</span>
              </div>
            )}

            {activeTarget.grammarNote && (
              <div
                className="rounded-xl border p-2.5 text-xs"
                style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
              >
                <strong className="world-text">Language note:</strong>{' '}
                <span className="world-text-muted">{activeTarget.grammarNote}</span>
              </div>
            )}
          </div>

          {/* Common Mistakes */}
          <div
            className="rounded-2xl border p-3.5 space-y-2"
            style={{ backgroundColor: 'var(--world-surface)', borderColor: 'var(--world-border)' }}
          >
            <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-brass)' }}>
              Common Mistakes to Avoid
            </div>
            <ul className="list-disc pl-4 space-y-1 text-xs world-text-muted">
              {activeTarget.commonMistakes.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>

          {/* Weakest Items from Real Saved History */}
          <div
            className="rounded-2xl border p-3.5 space-y-2"
            style={{ backgroundColor: 'var(--world-surface-soft)', borderColor: 'var(--world-border)' }}
          >
            <div className="text-xs font-semibold uppercase tracking-wider world-text-soft">
              Your {language === 'chinese' ? 'Chinese' : 'German'} Weak Spots
            </div>
            {summary.submissionCount === 0 ? (
              <div className="text-xs world-text-muted">
                No {language === 'chinese' ? 'Chinese' : 'German'} writing submissions recorded yet. Submit your first attempt to build real analytics!
              </div>
            ) : language === 'chinese' ? (
              summary.chinese?.weakestCharacters.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {summary.chinese.weakestCharacters.map((item) => (
                    <span
                      key={item.target}
                      className="px-2.5 py-1 rounded-lg border text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--world-surface)',
                        borderColor: item.misses > 0 ? 'var(--accent-brass)' : 'var(--world-border)',
                        color: 'var(--world-text)',
                      }}
                    >
                      {item.target} · {item.avgScore !== null ? `${item.avgScore}%` : 'Not Assessed'}
                      {item.misses > 0 ? ` (${item.misses} miss)` : ''}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-xs world-text-muted">All practiced characters look solid so far.</div>
              )
            ) : summary.german?.weakestWords.length ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap gap-1.5">
                  {summary.german.weakestWords.map((item) => (
                    <span
                      key={item.target}
                      className="px-2.5 py-1 rounded-lg border text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--world-surface)',
                        borderColor: item.misses > 0 ? 'var(--accent-brass)' : 'var(--world-border)',
                        color: 'var(--world-text)',
                      }}
                    >
                      {item.target} · {item.avgScore !== null ? `${item.avgScore}%` : 'Not Assessed'}
                    </span>
                  ))}
                </div>
                {summary.german.weakPatterns.length > 0 && (
                  <div className="text-[11px] world-text-muted">
                    Recurring patterns: {summary.german.weakPatterns.join(', ')}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs world-text-muted">Keep practicing words and sentences to surface patterns.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const MetricCell: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="min-w-0">
    <div className="text-[10px] font-semibold uppercase tracking-wide world-text-soft truncate">
      {label}
    </div>
    <div className="text-xs sm:text-sm font-bold world-text truncate">{value}</div>
  </div>
);
