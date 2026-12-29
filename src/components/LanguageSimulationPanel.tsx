import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  LangDashPack,
  LangDashSimAttempt,
  LangDashSimItem,
  LangDashTab,
} from '../types/languageDashboard';
import { SCENE_IMAGE_MAP } from './languageSceneAssets';
import { speakText, stopBrowserSpeech } from '../utils/browserSpeech';

interface LanguageSimulationPanelProps {
  pack: LangDashPack;
  levelId: string;
  history: LangDashSimAttempt[];
  onComplete: (
    attempt: LangDashSimAttempt,
    missedItems: Array<{
      item: LangDashSimItem;
      userAnswer: string;
      correctAnswer: string;
    }>
  ) => void;
  onNavigateToTab?: (tab: LangDashTab) => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export const LanguageSimulationPanel: React.FC<LanguageSimulationPanelProps> = ({
  pack,
  levelId,
  history,
  onComplete,
  onNavigateToTab,
}) => {
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(pack.simulationDurationMinutes * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const [selectedExamVersion, setSelectedExamVersion] = useState<string>(
    pack.examFormatTags?.[0] ?? pack.examLabel
  );
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [orderMap, setOrderMap] = useState<Record<string, string[]>>({});
  const [lastResult, setLastResult] = useState<LangDashSimAttempt | null>(null);
  const [prevResultPct, setPrevResultPct] = useState<number | undefined>(undefined);
  const autoSubmitFiredRef = useRef(false);
  const submitFnRef = useRef<((wasAuto: boolean) => void) | null>(null);

  const items = pack.simulationItems;
  const totalDurationSeconds = pack.simulationDurationMinutes * 60;

  useEffect(() => {
    setStarted(false);
    setFinished(false);
    setRunning(false);
    setSecondsLeft(totalDurationSeconds);
    setElapsedSeconds(0);
    setAutoSubmitted(false);
    autoSubmitFiredRef.current = false;
    setSelectedExamVersion(pack.examFormatTags?.[0] ?? pack.examLabel);
    setAnswers({});
    setOrderMap({});
    setLastResult(null);
    setPrevResultPct(undefined);
    stopBrowserSpeech();
  }, [pack.id, pack.examLabel, pack.examFormatTags, totalDurationSeconds]);

  useEffect(() => {
    if (!started || !running || finished || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, running, finished, secondsLeft]);

  useEffect(() => {
    if (started && running && !finished && secondsLeft === 0 && !autoSubmitFiredRef.current) {
      autoSubmitFiredRef.current = true;
      submitFnRef.current?.(true);
    }
  }, [started, running, finished, secondsLeft]);

  useEffect(() => () => stopBrowserSpeech(), []);

  const handleStart = () => {
    setStarted(true);
    setFinished(false);
    setRunning(true);
    setAutoSubmitted(false);
    autoSubmitFiredRef.current = false;
    setAnswers({});
    setOrderMap({});
    setLastResult(null);
    setPrevResultPct(history[0]?.scorePct);
    setSecondsLeft(totalDurationSeconds);
    setElapsedSeconds(0);
  };

  const evaluateItem = (item: LangDashSimItem): { ok: boolean; userDisp: string; correctDisp: string } => {
    if (item.format === 'mcq' || item.format === 'listening_mcq') {
      const picked = typeof answers[item.id] === 'number' ? (answers[item.id] as number) : -1;
      const cIdx = item.correctIndex ?? 0;
      return {
        ok: picked === cIdx,
        userDisp: picked >= 0 && item.options ? item.options[picked] : '(unanswered)',
        correctDisp: item.options ? item.options[cIdx] : '',
      };
    }
    if (item.format === 'fill_blank') {
      const raw = String(answers[item.id] ?? '').trim();
      const norm = raw.toLowerCase().replace(/\s+/g, '');
      const accepted = (item.acceptedAnswers || []).map((a) => a.toLowerCase().replace(/\s+/g, ''));
      return {
        ok: norm.length > 0 && accepted.includes(norm),
        userDisp: raw || '(blank)',
        correctDisp: (item.acceptedAnswers || [])[0] || '',
      };
    }
    if (item.format === 'sentence_order') {
      const arr = orderMap[item.id] || [];
      return {
        ok: arr.join(' ') === (item.correctOrder || []).join(' '),
        userDisp: arr.join(' ') || '(empty)',
        correctDisp: (item.correctOrder || []).join(' '),
      };
    }
    // Writing / Speaking — credit length completion against minimum requirement
    const text = String(answers[item.id] ?? '').trim();
    const count = pack.countAsCharacters
      ? text.replace(/\s+/g, '').length
      : text.split(/\s+/).filter(Boolean).length;
    const minReq = item.minWords ?? 20;
    return {
      ok: count >= minReq,
      userDisp: `${count} ${pack.countAsCharacters ? 'chars' : 'words'}`,
      correctDisp: `${minReq}+ ${pack.countAsCharacters ? 'chars' : 'words'} written`,
    };
  };

  const handleSubmit = (wasAuto = false) => {
    stopBrowserSpeech();
    setRunning(false);
    setFinished(true);
    setAutoSubmitted(wasAuto);
    let correct = 0;
    const byCategory: Record<string, { correct: number; total: number }> = {};
    const missedItems: Array<{ item: LangDashSimItem; userAnswer: string; correctAnswer: string }> = [];

    for (const item of items) {
      const ev = evaluateItem(item);
      if (!byCategory[item.errorCategory]) {
        byCategory[item.errorCategory] = { correct: 0, total: 0 };
      }
      byCategory[item.errorCategory].total += 1;
      if (ev.ok) {
        correct += 1;
        byCategory[item.errorCategory].correct += 1;
      } else {
        missedItems.push({ item, userAnswer: ev.userDisp, correctAnswer: ev.correctDisp });
      }
    }

    const usedSeconds = Math.min(totalDurationSeconds, Math.max(wasAuto ? totalDurationSeconds : 1, elapsedSeconds));
    const attempt: LangDashSimAttempt = {
      id: `sim_${Date.now()}`,
      at: new Date().toISOString(),
      levelId,
      title: pack.simulationTitle,
      examVersion: selectedExamVersion,
      timeUsedSeconds: usedSeconds,
      correct,
      total: items.length,
      scorePct: Math.round((correct / Math.max(1, items.length)) * 100),
      byCategory,
    };
    setLastResult(attempt);
    onComplete(attempt, missedItems);
  };

  submitFnRef.current = handleSubmit;

  const diagnostic = useMemo(() => {
    if (!lastResult) return null;
    const entries = Object.entries(lastResult.byCategory).map(([cat, stats]) => ({
      cat,
      correct: stats.correct,
      total: stats.total,
      pct: Math.round((stats.correct / Math.max(1, stats.total)) * 100),
    }));
    const sorted = [...entries].sort((a, b) => b.pct - a.pct);
    const strongest = sorted[0];
    const weakest = sorted[sorted.length - 1];
    const delta = prevResultPct !== undefined ? lastResult.scorePct - prevResultPct : undefined;
    const recommendation =
      weakest && weakest.pct < 100
        ? `Review ${weakest.cat} drills first (${weakest.correct}/${weakest.total} credited) and retest missed prompts in the Black Notebook.`
        : 'All simulation sections credited — try a higher level or focus on deeper speaking & writing precision.';
    return { entries, strongest, weakest, delta, recommendation };
  }, [lastResult, prevResultPct]);

  return (
    <div className="space-y-6">
      <section className="world-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-[var(--accent-primary)]">
                Timed Exam Simulation · {pack.examLabel}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--accent-brass)]/45 bg-[var(--accent-brass-soft)] text-[10px] font-semibold text-[var(--accent-brass)]">
                <Info className="w-3 h-3" /> Practice Estimate — Not an Official Exam Score
              </span>
            </div>
            <h2 className="font-serif-display text-xl font-semibold text-[var(--world-text)]">
              {pack.simulationTitle}
            </h2>
            <p className="text-xs text-[var(--world-text-muted)] max-w-2xl">{pack.simulationNote}</p>
          </div>

          {started && !finished && (
            <div className="flex items-center gap-2">
              <span
                className={`font-mono text-sm font-semibold tabular-nums px-3 py-1.5 rounded-lg bg-[var(--world-surface-soft)] border inline-flex items-center gap-1.5 ${
                  secondsLeft <= 60
                    ? 'border-[var(--accent-rose)] text-[var(--accent-rose)]'
                    : 'border-[var(--world-border)] text-[var(--world-text)]'
                }`}
              >
                <Clock className="w-4 h-4 text-[var(--accent-brass)]" />
                {formatClock(secondsLeft)}
              </span>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="p-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text)] cursor-pointer"
                aria-label={running ? 'Pause simulation timer' : 'Resume simulation timer'}
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
            </div>
          )}
        </div>

        {/* Exam Format Version Selector & Integrity Note */}
        {(pack.examFormatTags?.length || pack.examVersionNote) && (
          <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-2 text-xs">
            {pack.examFormatTags && pack.examFormatTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-[var(--world-text-soft)]">
                  Target Format:
                </span>
                {pack.examFormatTags.map((tag) => {
                  const active = selectedExamVersion === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      disabled={started && !finished}
                      onClick={() => setSelectedExamVersion(tag)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-65 disabled:cursor-default ${
                        active
                          ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                          : 'bg-[var(--world-surface)] border-[var(--world-border)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}
            {pack.examVersionNote && (
              <p className="text-[11px] text-[var(--world-text-muted)] leading-relaxed">
                {pack.examVersionNote}
              </p>
            )}
          </div>
        )}

        {autoSubmitted && finished && (
          <div className="rounded-xl border border-[var(--accent-brass)]/50 bg-[var(--accent-brass-soft)] px-4 py-2.5 flex items-center gap-2 text-xs text-[var(--world-text)]">
            <AlertTriangle className="w-4 h-4 text-[var(--accent-brass)] shrink-0" />
            <span>Time expired — simulation auto-submitted. Review your breakdown below.</span>
          </div>
        )}

        {!started && (
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleStart}
              className="world-btn-primary px-5 py-2.5 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Play className="w-4 h-4" />
              Start Timed Simulation ({items.length} Tasks · {pack.simulationDurationMinutes} min)
            </button>
            <span className="text-xs text-[var(--world-text-soft)]">
              Auto-submits at 00:00. Missed objective items are saved to your Black Notebook.
            </span>
          </div>
        )}

        {started && (
          <div className="space-y-4 pt-3 border-t border-[var(--world-border)]">
            {items.map((item, idx) => {
              const ev = finished ? evaluateItem(item) : null;
              const imgSrc = item.sceneKey ? SCENE_IMAGE_MAP[item.sceneKey] : undefined;
              const pickedOrder = orderMap[item.id] || [];
              const availOrder = (item.orderTokens || []).filter((tok, tIdx) => {
                const usedCount = pickedOrder.filter((u) => u === tok).length;
                const earlierCount = (item.orderTokens || []).slice(0, tIdx).filter((e) => e === tok).length;
                return earlierCount >= usedCount;
              });

              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--accent-secondary)]">
                      Task {idx + 1} · {item.sectionLabel}
                    </span>
                    {ev && (
                      <span
                        className={`text-xs font-semibold inline-flex items-center gap-1 ${
                          ev.ok ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-rose)]'
                        }`}
                      >
                        {ev.ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        {ev.ok ? 'Credited' : 'Needs Review'}
                      </span>
                    )}
                  </div>

                  {item.passage && (
                    <p className="text-xs text-[var(--world-text-muted)] leading-relaxed p-3 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)]">
                      {item.passage}
                    </p>
                  )}

                  {imgSrc && (
                    <div className="rounded-lg overflow-hidden border border-[var(--world-border)] max-w-md aspect-video">
                      <img src={imgSrc} alt={item.sectionLabel} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </div>
                  )}

                  {item.audioScript && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakText(item.audioScript!, pack.speechLang, 1.0)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--accent-sky)]/40 bg-[var(--accent-sky-soft)] text-xs font-medium text-[var(--accent-sky)] cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Play Audio (1.0×)
                      </button>
                      <button
                        type="button"
                        onClick={() => speakText(item.audioScript!, pack.speechLang, 0.75)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs text-[var(--world-text-muted)] cursor-pointer"
                      >
                        0.75× Slow
                      </button>
                    </div>
                  )}

                  <p className="text-sm font-medium text-[var(--world-text)]">{item.prompt}</p>

                  {(item.format === 'mcq' || item.format === 'listening_mcq') && item.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {item.options.map((opt, oIdx) => {
                        const sel = answers[item.id] === oIdx;
                        const right = finished && oIdx === item.correctIndex;
                        const wrong = finished && sel && oIdx !== item.correctIndex;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={finished}
                            onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: oIdx }))}
                            className={`px-3 py-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer disabled:cursor-default ${
                              right
                                ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--world-text)] font-medium'
                                : wrong
                                ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--world-text)]'
                                : sel
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--world-text)] font-medium'
                                : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {item.format === 'fill_blank' && (
                    <input
                      type="text"
                      disabled={finished}
                      value={String(answers[item.id] ?? '')}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="Type your exact answer…"
                      className="world-input w-full sm:max-w-sm px-3 py-2 text-sm"
                    />
                  )}

                  {item.format === 'sentence_order' && (
                    <div className="space-y-2">
                      <div className="min-h-[44px] rounded-lg border border-dashed border-[var(--world-border-strong)] bg-[var(--world-surface)] p-2.5 flex flex-wrap gap-1.5">
                        {pickedOrder.map((tok, i) => (
                          <button
                            key={`${tok}-${i}`}
                            type="button"
                            disabled={finished}
                            onClick={() =>
                              setOrderMap((prev) => ({
                                ...prev,
                                [item.id]: (prev[item.id] || []).filter((_, i2) => i2 !== i),
                              }))
                            }
                            className="px-2.5 py-1 rounded bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)] text-xs font-medium text-[var(--world-text)] cursor-pointer"
                          >
                            {tok}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {availOrder.map((tok, i) => (
                          <button
                            key={`${tok}-a-${i}`}
                            type="button"
                            disabled={finished}
                            onClick={() =>
                              setOrderMap((prev) => ({
                                ...prev,
                                [item.id]: [...(prev[item.id] || []), tok],
                              }))
                            }
                            className="px-2.5 py-1 rounded bg-[var(--world-surface)] border border-[var(--world-border)] text-xs text-[var(--world-text)] cursor-pointer"
                          >
                            {tok}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(item.format === 'writing' || item.format === 'speaking') && (
                    <textarea
                      rows={4}
                      disabled={finished}
                      value={String(answers[item.id] ?? '')}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder={
                        item.format === 'speaking'
                          ? 'Outline or transcribe your spoken answer here…'
                          : 'Write your response here…'
                      }
                      className="world-input w-full px-3 py-2.5 text-sm resize-y"
                    />
                  )}

                  {finished && (
                    <div className="pt-2 border-t border-[var(--world-border)] text-xs text-[var(--world-text-muted)] space-y-1">
                      {!ev?.ok && ev && (
                        <div>
                          <strong className="text-[var(--world-text)]">Expected:</strong> {ev.correctDisp}
                        </div>
                      )}
                      <div>{item.explanation}</div>
                      {item.sampleAnswer && (
                        <div className="pt-1 text-[var(--world-text)]">
                          <strong>Model answer:</strong> {item.sampleAnswer}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {!finished ? (
                <button
                  type="button"
                  onClick={() => handleSubmit(false)}
                  className="world-btn-primary px-5 py-2.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Submit &amp; Score Simulation
                </button>
              ) : (
                <div className="w-full space-y-4">
                  {/* Post-Exam Diagnostic Summary Card */}
                  {lastResult && diagnostic && (
                    <div className="rounded-xl border border-[var(--accent-primary)]/45 bg-[var(--world-surface-soft)] p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--world-border)]">
                        <div>
                          <div className="text-[11px] font-medium text-[var(--accent-primary)]">
                            Diagnostic Report · {lastResult.examVersion ?? selectedExamVersion}
                          </div>
                          <h3 className="font-serif-display text-base font-semibold text-[var(--world-text)]">
                            Unofficial Practice Result Summary
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={handleStart}
                          className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Retake Simulation
                        </button>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-0.5">
                          <div className="text-[11px] text-[var(--world-text-soft)]">Total Score</div>
                          <div className="font-mono text-lg font-semibold tabular-nums text-[var(--world-text)]">
                            {lastResult.correct}/{lastResult.total} ({lastResult.scorePct}%)
                          </div>
                          {diagnostic.delta !== undefined && (
                            <div
                              className="font-mono text-[11px] font-semibold tabular-nums"
                              style={{
                                color:
                                  diagnostic.delta >= 0
                                    ? 'var(--accent-sage)'
                                    : 'var(--accent-rose)',
                              }}
                            >
                              {diagnostic.delta >= 0 ? '+' : ''}
                              {diagnostic.delta}% vs previous
                            </div>
                          )}
                        </div>
                        <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-0.5">
                          <div className="text-[11px] text-[var(--world-text-soft)]">Time Used</div>
                          <div className="font-mono text-lg font-semibold tabular-nums text-[var(--world-text)]">
                            {formatClock(lastResult.timeUsedSeconds ?? elapsedSeconds)}
                          </div>
                          <div className="text-[11px] text-[var(--world-text-muted)]">
                            of {pack.simulationDurationMinutes}:00 limit
                          </div>
                        </div>
                        <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-0.5">
                          <div className="text-[11px] text-[var(--world-text-soft)]">Strongest Skill</div>
                          <div className="text-sm font-semibold text-[var(--accent-sage)]">
                            {diagnostic.strongest?.cat ?? '—'}
                          </div>
                          <div className="font-mono text-[11px] text-[var(--world-text-muted)] tabular-nums">
                            {diagnostic.strongest
                              ? `${diagnostic.strongest.correct}/${diagnostic.strongest.total} (${diagnostic.strongest.pct}%)`
                              : 'No data'}
                          </div>
                        </div>
                        <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-0.5">
                          <div className="text-[11px] text-[var(--world-text-soft)]">Weakest Skill</div>
                          <div className="text-sm font-semibold text-[var(--accent-rose)]">
                            {diagnostic.weakest?.cat ?? '—'}
                          </div>
                          <div className="font-mono text-[11px] text-[var(--world-text-muted)] tabular-nums">
                            {diagnostic.weakest
                              ? `${diagnostic.weakest.correct}/${diagnostic.weakest.total} (${diagnostic.weakest.pct}%)`
                              : 'No data'}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <div className="text-[11px] font-semibold text-[var(--world-text-soft)]">
                          Section Breakdown
                        </div>
                        {diagnostic.entries.map((sec) => (
                          <div key={sec.cat} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[var(--world-text)]">{sec.cat}</span>
                              <span className="font-mono tabular-nums text-[var(--world-text-muted)]">
                                {sec.correct}/{sec.total} ({sec.pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[var(--world-surface)] border border-[var(--world-border)] overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${sec.pct}%`,
                                  backgroundColor:
                                    sec.pct >= 80
                                      ? 'var(--accent-sage)'
                                      : sec.pct >= 50
                                      ? 'var(--accent-brass)'
                                      : 'var(--accent-rose)',
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--world-text-muted)] leading-relaxed">
                        <div className="min-w-0 flex-1">
                          <strong className="text-[var(--world-text)]">Recommended Revision:</strong>{' '}
                          {diagnostic.recommendation} Writing/speaking items are checked against length completion only — use the Writing Lab &amp; Speaking Lab for detailed rubric feedback.
                        </div>
                        {onNavigateToTab && diagnostic.weakest && diagnostic.weakest.pct < 100 && (
                          <button
                            type="button"
                            onClick={() => {
                              const cat = diagnostic.weakest!.cat;
                              if (cat === 'Listening') onNavigateToTab('listening');
                              else if (cat === 'Speaking' && (pack.speakingPrompts?.length ?? 0) > 0) onNavigateToTab('speaking');
                              else if (cat === 'Writing' || cat === 'Vocabulary') onNavigateToTab('dashboard');
                              else if (cat === 'Grammar' || cat === 'Reading') onNavigateToTab('grammar');
                              else onNavigateToTab('mistakes');
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Practice {diagnostic.weakest.cat}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Persistent Simulation History */}
      <section className="world-panel p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-serif-display text-base font-semibold text-[var(--world-text)]">
            Simulation History
          </h3>
          <span className="text-[11px] text-[var(--world-text-soft)]">
            Unofficial practice attempts stored locally
          </span>
        </div>
        {history.length === 0 ? (
          <p className="text-xs text-[var(--world-text-muted)]">
            No completed simulations recorded yet. Start a timed simulation above to build real accuracy history.
          </p>
        ) : (
          <div className="divide-y divide-[var(--world-border)]">
            {history.slice(0, 8).map((h) => (
              <div key={h.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div>
                    <span className="font-medium text-[var(--world-text)]">{h.title}</span>
                    {h.examVersion && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-[var(--world-surface-soft)] border border-[var(--world-border)] text-[10px] text-[var(--world-text-soft)]">
                        {h.examVersion}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--world-text-soft)]">
                    {new Date(h.at).toLocaleDateString()}
                    {h.timeUsedSeconds !== undefined ? ` · ${formatClock(h.timeUsedSeconds)} used` : ''}
                  </div>
                </div>
                <span className="font-mono font-semibold tabular-nums text-[var(--accent-primary)]">
                  {h.correct}/{h.total} ({h.scorePct}%)
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
