import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  LangDashId,
  LangDashMistakeEntry,
  Wave6ImmersionItem,
  Wave6ReflexAttempt,
} from '../types/languageDashboard';
import { getWave6Content } from '../data/langWave6Content';
import { SCENE_IMAGE_MAP } from './languageSceneAssets';
import { speakText } from '../utils/browserSpeech';
import { safeFetchJson } from '../utils/safeApiClient';

interface LanguageImmersionReflexProps {
  langId: LangDashId;
  examLabel: string;
  speechLang: string;
  immersionEnabled: boolean;
  onToggleImmersion: () => void;
  immersionCompletedIds: string[];
  onCompleteImmersion: (item: Wave6ImmersionItem, correct: boolean, picked: string) => void;
  reflexAttempts: Wave6ReflexAttempt[];
  onLogReflexAttempt: (
    attempt: Wave6ReflexAttempt,
    mistake?: Omit<LangDashMistakeEntry, 'id' | 'repeatCount' | 'resolved' | 'recordedAt'>
  ) => void;
  levelId: string;
}

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const LanguageImmersionReflex: React.FC<LanguageImmersionReflexProps> = ({
  langId,
  examLabel,
  speechLang,
  immersionEnabled,
  onToggleImmersion,
  immersionCompletedIds,
  onCompleteImmersion,
  reflexAttempts,
  onLogReflexAttempt,
  levelId,
}) => {
  const content = useMemo(() => getWave6Content(langId), [langId]);

  // Immersion reading state
  const [imChoices, setImChoices] = useState<Record<string, number>>({});
  const [imChecked, setImChecked] = useState<Record<string, boolean>>({});
  const [revealTrans, setRevealTrans] = useState<Record<string, boolean>>({});

  // Rapid 10-Second Reflex game state
  const [rfIdx, setRfIdx] = useState(0);
  const activeReflex = content.reflexPrompts[rfIdx] ?? content.reflexPrompts[0];
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [response, setResponse] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<{
    scoreBand: string;
    grammarNote: string;
    vocabularyNote: string;
    relevanceNote: string;
    naturalnessNote: string;
    modelNativeResponse: string;
    disclaimer: string;
    source: 'ai' | 'local';
  } | null>(null);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecLike | null>(null);

  useEffect(() => {
    setRfIdx(0);
    setStarted(false);
    setSecondsLeft(10);
    setResponse('');
    setEvalResult(null);
    setRevealTrans({});
  }, [langId]);

  useEffect(() => {
    if (!started || secondsLeft <= 0 || evalResult) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, secondsLeft, evalResult]);

  useEffect(() => () => {
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
  }, []);

  const toggleMic = () => {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRec) return;
    try {
      const rec = new SpeechRec();
      rec.lang = speechLang;
      rec.continuous = false;
      rec.interimResults = true;
      rec.onresult = (ev) => {
        const parts: string[] = [];
        for (let i = 0; i < ev.results.length; i += 1) {
          const t = ev.results[i]?.[0]?.transcript;
          if (t) parts.push(t);
        }
        setResponse((speechLang.startsWith('zh') ? parts.join('') : parts.join(' ')).trim());
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
      recRef.current = rec;
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const handleEvaluateReflex = async () => {
    if (!activeReflex || response.trim().length < 2 || evaluating) return;
    setEvaluating(true);
    setStarted(false);
    const timeUsed = Math.max(1, 10 - secondsLeft);
    const trimmed = response.trim();

    try {
      const res = await safeFetchJson<{
        evaluation?: {
          scoreBand: string;
          grammarNote: string;
          vocabularyNote: string;
          relevanceNote: string;
          naturalnessNote: string;
          modelNativeResponse: string;
          errorCategory: string;
          shouldLogMistake: boolean;
          disclaimer: string;
        };
      }>(
        '/api/language/reflex',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: examLabel,
            difficulty: activeReflex.difficulty,
            scenarioPrompt: activeReflex.prompt,
            responseText: trimmed,
            timeUsedSeconds: timeUsed,
          }),
        },
        { timeoutMs: 28000, maxRetries: 0, serviceLabel: 'Rapid Reflex evaluator' }
      );

      if (res.ok && res.data?.evaluation) {
        const ev = res.data.evaluation;
        setEvalResult({ ...ev, source: 'ai' });
        const catMap: Record<string, LangDashMistakeEntry['category']> = {
          Vocabulary: 'Vocabulary',
          Grammar: 'Grammar',
          Syntax: 'Syntax',
          Speaking: 'Speaking',
        };
        onLogReflexAttempt(
          {
            id: `rf_${Date.now()}`,
            promptId: activeReflex.id,
            response: trimmed,
            at: new Date().toISOString(),
            timeUsedSeconds: timeUsed,
            scoreBand: ev.scoreBand,
            naturalnessNote: ev.naturalnessNote,
            source: 'ai',
          },
          ev.shouldLogMistake
            ? {
                levelId,
                category: catMap[ev.errorCategory] ?? 'Speaking',
                source: `10s Reflex · ${activeReflex.difficulty}`,
                prompt: activeReflex.prompt,
                userAnswer: trimmed,
                correctAnswer: ev.modelNativeResponse || activeReflex.modelNativeAnswer,
                explanation: `${ev.grammarNote} ${ev.naturalnessNote}`.trim(),
              }
            : undefined
        );
        setEvaluating(false);
        return;
      }
    } catch {
      // Honest local fallback below
    }

    const usedAnyTarget = activeReflex.targetExpressions.some((expr) =>
      trimmed.toLowerCase().includes(expr.split('…')[0].trim().toLowerCase())
    );
    const localBand = usedAnyTarget ? 'Usable Reflex (Local Check)' : 'Compare with Model (Local Check)';
    const fallback = {
      scoreBand: localBand,
      grammarNote: 'Server AI unavailable — check verb position, tense, and particles manually against the model below.',
      vocabularyNote: usedAnyTarget
        ? 'You naturally used at least one target expression!'
        : `Try weaving in: ${activeReflex.targetExpressions.join(' · ')}.`,
      relevanceNote: `Time used: ${timeUsed}s of 10s.`,
      naturalnessNote: 'Compare your phrasing rhythm against the native model sentence.',
      modelNativeResponse: activeReflex.modelNativeAnswer,
      disclaimer: 'Local offline check (server AI unreachable). Not an official exam score.',
      source: 'local' as const,
    };
    setEvalResult(fallback);
    onLogReflexAttempt({
      id: `rf_${Date.now()}`,
      promptId: activeReflex.id,
      response: trimmed,
      at: new Date().toISOString(),
      timeUsedSeconds: timeUsed,
      scoreBand: localBand,
      naturalnessNote: fallback.vocabularyNote,
      source: 'local',
    });
    setEvaluating(false);
  };

  return (
    <div className="space-y-6">
      {/* Immersion Mode Control Banner */}
      <section className="world-panel p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-medium text-[var(--accent-secondary)]">
            Stop Translating in Your Head · B1+ Recommended
          </div>
          <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--world-text)]">
            Immersion Mode &amp; Target-Language Thinking
          </h2>
          <p className="text-xs text-[var(--world-text-muted)] max-w-2xl">
            When Immersion Mode is ON, English translations are hidden by default across Vocabulary Studio and Immersion Readings so your brain links meaning directly to context and visuals.
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleImmersion}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
            immersionEnabled
              ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
              : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text)] hover:border-[var(--accent-primary)]'
          }`}
        >
          {immersionEnabled ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          Immersion Mode: {immersionEnabled ? 'ON' : 'OFF'}
        </button>
      </section>

      {/* Target-Language-Only Reading & Contextual Definition Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {content.immersionItems.map((item) => {
          const picked = imChoices[item.id];
          const isChecked = Boolean(imChecked[item.id]);
          const isRight = isChecked && picked === item.correctIndex;
          const showEng = Boolean(revealTrans[item.id]) || !immersionEnabled;
          const imgSrc = item.sceneKey ? SCENE_IMAGE_MAP[item.sceneKey] : undefined;
          const completed = immersionCompletedIds.includes(item.id);
          return (
            <article key={item.id} className="world-panel p-5 space-y-3.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-[var(--accent-primary)] flex items-center gap-1.5">
                    {item.title}
                    {completed && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)]" />}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(item.targetText, speechLang, 1.0)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[11px] text-[var(--world-text)] cursor-pointer"
                >
                  <Volume2 className="w-3 h-3 text-[var(--accent-primary)]" /> Listen
                </button>
              </div>

              {imgSrc && (
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-[var(--world-border)]">
                  <img src={imgSrc} alt={item.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </div>
              )}

              <p className="text-sm text-[var(--world-text)] leading-relaxed">{item.targetText}</p>
              <div className="rounded-lg border border-[var(--accent-secondary)]/35 bg-[var(--accent-secondary-soft)] p-2.5 text-[11px] text-[var(--world-text)]">
                <strong>Target-language clue:</strong> {item.targetDefinition}
              </div>

              <div className="font-semibold text-[var(--world-text)]">{item.contextQuestion}</div>
              <div className="grid grid-cols-1 gap-2">
                {item.options.map((opt, oIdx) => {
                  const sel = picked === oIdx;
                  const rightOpt = isChecked && oIdx === item.correctIndex;
                  const wrongOpt = isChecked && sel && oIdx !== item.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isChecked}
                      onClick={() => setImChoices((prev) => ({ ...prev, [item.id]: oIdx }))}
                      className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer disabled:cursor-default ${
                        rightOpt
                          ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--world-text)] font-medium'
                          : wrongOpt
                          ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--world-text)]'
                          : sel
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--world-text)] font-medium'
                          : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {!isChecked ? (
                  <button
                    type="button"
                    disabled={picked === undefined}
                    onClick={() => {
                      setImChecked((prev) => ({ ...prev, [item.id]: true }));
                      onCompleteImmersion(item, picked === item.correctIndex, item.options[picked] ?? '');
                    }}
                    className="world-btn-primary px-3.5 py-1.5 rounded-lg font-semibold disabled:opacity-45 cursor-pointer"
                  >
                    Check Meaning
                  </button>
                ) : (
                  <span className={`inline-flex items-center gap-1 font-semibold ${isRight ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-rose)]'}`}>
                    {isRight ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {isRight ? 'Understood in context!' : 'Review saved to Black Notebook'}
                  </span>
                )}
                {immersionEnabled && (
                  <button
                    type="button"
                    onClick={() => setRevealTrans((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                    className="text-[11px] font-medium text-[var(--accent-secondary)] hover:underline cursor-pointer"
                  >
                    {showEng ? 'Hide English Translation' : 'Reveal English Translation'}
                  </button>
                )}
              </div>

              {showEng && (
                <p className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5 text-[11px] text-[var(--world-text-muted)] leading-relaxed">
                  {item.englishTranslation}
                </p>
              )}
              <p className="text-[11px] text-[var(--world-text-soft)]">{item.contextNote}</p>
            </article>
          );
        })}
      </div>

      {/* Rapid 10-Second Reflex Game */}
      {activeReflex && (
        <section className="world-panel p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-brass)]">
                <Zap className="w-3.5 h-3.5" /> Rapid 10-Second Reflex Game · {reflexAttempts.length} logged
              </div>
              <h3 className="font-serif-display text-lg font-semibold text-[var(--world-text)]">
                {activeReflex.scenarioTitle} ({activeReflex.difficulty})
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {content.reflexPrompts.map((rp, i) => (
                <button
                  key={rp.id}
                  type="button"
                  onClick={() => {
                    setRfIdx(i);
                    setStarted(false);
                    setSecondsLeft(10);
                    setResponse('');
                    setEvalResult(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                    i === rfIdx
                      ? 'border-[var(--accent-brass)] bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]'
                      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)]'
                  }`}
                >
                  {rp.difficulty}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5 aspect-video rounded-xl overflow-hidden border border-[var(--world-border)]">
              <img
                src={SCENE_IMAGE_MAP[activeReflex.sceneKey]}
                alt={activeReflex.scenarioTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 space-y-3 text-xs">
              <p className="text-sm font-medium text-[var(--world-text)] leading-relaxed">
                {activeReflex.prompt}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-sm font-semibold tabular-nums ${
                    secondsLeft <= 3 && started
                      ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--accent-rose)]'
                      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text)]'
                  }`}
                >
                  <Timer className="w-4 h-4" /> 00:{String(secondsLeft).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStarted(true);
                    setSecondsLeft(10);
                    setEvalResult(null);
                  }}
                  className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> Start 10s Timer
                </button>
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg border cursor-pointer ${
                    listening
                      ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--accent-rose)]'
                      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)]'
                  }`}
                >
                  {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {listening ? 'Stop' : 'Dictate'}
                </button>
              </div>
              {!immersionEnabled && (
                <p className="text-[11px] text-[var(--world-text-soft)]">Hint: {activeReflex.englishHint}</p>
              )}
              <textarea
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                rows={2}
                placeholder="React immediately with one natural sentence…"
                className="world-input w-full px-3 py-2 rounded-xl resize-y"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={evaluating || response.trim().length < 2}
                  onClick={handleEvaluateReflex}
                  className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold disabled:opacity-45 cursor-pointer"
                >
                  {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                  Evaluate Reflex
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStarted(false);
                    setSecondsLeft(10);
                    setResponse('');
                    setEvalResult(null);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>
            </div>
          </div>

          {evalResult && (
            <div className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--world-surface-soft)] p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--world-text)]">Reflex Evaluation</span>
                <span className="font-mono font-semibold text-[var(--accent-primary)]">{evalResult.scoreBand}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[var(--world-text-muted)]">
                <div><strong className="text-[var(--world-text)]">Grammar:</strong> {evalResult.grammarNote}</div>
                <div><strong className="text-[var(--world-text)]">Vocabulary:</strong> {evalResult.vocabularyNote}</div>
                <div><strong className="text-[var(--world-text)]">Relevance:</strong> {evalResult.relevanceNote}</div>
                <div><strong className="text-[var(--world-text)]">Naturalness:</strong> {evalResult.naturalnessNote}</div>
              </div>
              <div className="rounded-lg border border-[var(--accent-sage)]/40 bg-[var(--accent-sage-soft)] p-2.5 text-[var(--world-text)]">
                <strong className="text-[var(--accent-sage)]">Model native response:</strong>{' '}
                {evalResult.modelNativeResponse}
              </div>
              <p className="text-[11px] text-[var(--world-text-soft)]">{evalResult.disclaimer}</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
