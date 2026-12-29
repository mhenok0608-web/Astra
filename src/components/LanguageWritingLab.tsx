import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
} from 'lucide-react';
import type { LangDashId, LangDashWritingPrompt } from '../types/languageDashboard';
import { SCENE_IMAGE_MAP } from './languageSceneAssets';
import { safeFetchJson } from '../utils/safeApiClient';

interface WritingFeedbackResult {
  source: 'ai' | 'local';
  scoreEstimate: string;
  criteria?: Array<{ name: string; score: string; note: string }>;
  grammarNotes: string[];
  vocabNotes: string[];
  structureNotes: string[];
  upgradedSample?: string;
  improvedTip: string;
  disclaimer: string;
}

interface LanguageWritingLabProps {
  langId: LangDashId;
  examLabel: string;
  levelLabel: string;
  countAsCharacters?: boolean;
  prompts: LangDashWritingPrompt[];
  onSubmitted: (prompt: LangDashWritingPrompt, text: string, wordCount: number) => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export const LanguageWritingLab: React.FC<LanguageWritingLabProps> = ({
  langId,
  examLabel,
  levelLabel,
  countAsCharacters,
  prompts,
  onSubmitted,
}) => {
  const [promptIdx, setPromptIdx] = useState(0);
  const [draft, setDraft] = useState('');
  const [timerOn, setTimerOn] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(prompts[0]?.targetTimeSeconds ?? 240);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<WritingFeedbackResult | null>(null);
  const [submittedText, setSubmittedText] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const prompt = prompts[promptIdx] ?? prompts[0];

  useEffect(() => {
    setPromptIdx(0);
    setDraft('');
    setFeedback(null);
    setSubmittedText('');
    setTimerOn(false);
    setImgFailed(false);
    setSecondsLeft(prompts[0]?.targetTimeSeconds ?? 240);
  }, [prompts]);

  useEffect(() => {
    if (!timerOn || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerOn, secondsLeft]);

  const unitCount = useMemo(() => {
    const trimmed = draft.trim();
    if (!trimmed) return 0;
    if (countAsCharacters) {
      return trimmed.replace(/\s+/g, '').length;
    }
    return trimmed.split(/\s+/).filter(Boolean).length;
  }, [draft, countAsCharacters]);

  if (!prompt) return null;

  const sceneImgSrc = SCENE_IMAGE_MAP[prompt.sceneKey];

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraft((prev) => (prev ? `${prev} ${snippet}` : snippet));
      return;
    }
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const before = draft.slice(0, start);
    const after = draft.slice(end);
    const sep = before && !before.endsWith(' ') && !countAsCharacters ? ' ' : '';
    const next = `${before}${sep}${snippet}${after}`;
    setDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + sep.length + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const buildLocalFeedback = (text: string): WritingFeedbackResult => {
    const lower = text.toLowerCase();
    const usedTerms = prompt.wordBank.filter((wb) => {
      const token = wb.term.split('…')[0].trim().toLowerCase();
      return token && lower.includes(token);
    });
    const sentences = text
      .split(/[.!?。！？]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const meetsLength = unitCount >= prompt.targetMinWords;

    const grammarNotes: string[] = [];
    if (sentences.length < 2) {
      grammarNotes.push('Aim for at least 2–3 distinct sentences to demonstrate varied sentence boundaries.');
    } else {
      grammarNotes.push(`Good sentence separation (${sentences.length} sentences detected).`);
    }
    if (langId === 'german') {
      grammarNotes.push('Check verb position: finite verb in Position 2 in main clauses, and verb-final after weil, dass, obwohl.');
    } else if (langId === 'hsk') {
      grammarNotes.push('Verify Mandarin order: Subject + Time + Place (在…) + Verb + Object, and watch 了 vs. 过 usage.');
    } else {
      grammarNotes.push('Check verb tense consistency (present continuous for photo scenes; past simple for historical chart years).');
    }

    const vocabNotes: string[] = [
      usedTerms.length > 0
        ? `Used ${usedTerms.length} of ${prompt.wordBank.length} Word Bank terms: ${usedTerms.map((t) => t.term).join(', ')}.`
        : 'Try integrating at least 2–3 Word Bank expressions for stronger lexical range.',
    ];
    if (usedTerms.length < 3) {
      const missing = prompt.wordBank.filter((t) => !usedTerms.includes(t)).slice(0, 2);
      if (missing.length > 0) {
        vocabNotes.push(`Consider adding: ${missing.map((m) => `${m.term} (${m.gloss})`).join(' · ')}.`);
      }
    }

    const structureNotes: string[] = [
      meetsLength
        ? `Length meets target (${unitCount} / ${prompt.targetMinWords} ${countAsCharacters ? 'characters' : 'words'}).`
        : `Currently ${unitCount} / ${prompt.targetMinWords} ${countAsCharacters ? 'characters' : 'words'} — expand with one specific visual detail or concluding takeaway.`,
    ];

    return {
      source: 'local',
      scoreEstimate: meetsLength && usedTerms.length >= 2 ? 'On Track (Local Check)' : 'Needs Expansion (Local Check)',
      grammarNotes,
      vocabNotes,
      structureNotes,
      improvedTip: prompt.improvementChecklist[0] || 'Compare your draft sentence-by-sentence against the high-level model answer below.',
      disclaimer: 'Automated local rubric check (no server AI response received). Compare carefully with the model answer below — this is not an official exam score.',
    };
  };

  const handleSubmit = async () => {
    const trimmed = draft.trim();
    if (trimmed.length < 6) return;
    setSubmitting(true);
    setSubmittedText(trimmed);
    setTimerOn(false);

    onSubmitted(prompt, trimmed, unitCount);

    try {
      const res = await safeFetchJson<{
        feedback?: {
          scoreEstimate?: string;
          criteria?: Array<{ name: string; score: string; note: string }>;
          strengths?: string[];
          improvements?: string[];
          upgradedSample?: string;
          disclaimer?: string;
        };
      }>(
        '/api/language/evaluate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: examLabel,
            taskKind: 'writing',
            levelLabel,
            prompt: prompt.instructions,
            responseText: trimmed,
          }),
        },
        { timeoutMs: 28000, maxRetries: 0, serviceLabel: 'Language writing evaluator' }
      );

      const fb = res.data?.feedback;
      if (res.ok && fb) {
        const criteriaList = fb.criteria || [];
        setFeedback({
          source: 'ai',
          scoreEstimate: fb.scoreEstimate || 'Practice Estimate',
          criteria: criteriaList,
          grammarNotes:
            criteriaList.length === 0
              ? []
              : criteriaList.slice(0, 2).map((c) => `${c.name} (${c.score}): ${c.note}`),
          vocabNotes: fb.strengths || [],
          structureNotes: fb.improvements || [],
          upgradedSample: fb.upgradedSample || undefined,
          improvedTip: fb.improvements?.[0] || prompt.improvementChecklist[0] || '',
          disclaimer: fb.disclaimer || 'Unofficial AI practice feedback — not an official exam score.',
        });
        setSubmitting(false);
        return;
      }
    } catch {
      // Fall back gracefully to honest local rubric check
    }

    setFeedback(buildLocalFeedback(trimmed));
    setSubmitting(false);
  };

  return (
    <section aria-label="Visual Writing Lab" className="world-panel overflow-hidden">
      {/* Header */}
      <div className="px-5 sm:px-6 pt-5 pb-3 border-b border-[var(--world-border)] flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="text-[11px] font-medium text-[var(--accent-primary)]">
            {prompt.taskType}
          </div>
          <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--world-text)]">
            Visual Writing Lab — Write About the Scene
          </h2>
          <p className="text-xs text-[var(--world-text-muted)]">{prompt.title}</p>
        </div>

        {/* Optional countdown timer */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-xs font-semibold tabular-nums text-[var(--world-text)] px-2.5 py-1.5 rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)] inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
            {formatClock(secondsLeft)}
          </span>
          <button
            type="button"
            onClick={() => setTimerOn((v) => !v)}
            className="p-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
            aria-label={timerOn ? 'Pause timer' : 'Start timer'}
          >
            {timerOn ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerOn(false);
              setSecondsLeft(prompt.targetTimeSeconds);
            }}
            className="p-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
            aria-label="Reset timer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Prompt switcher if multiple at this level */}
      {prompts.length > 1 && (
        <div className="px-5 sm:px-6 pt-3 flex flex-wrap gap-1.5">
          {prompts.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPromptIdx(i);
                setDraft('');
                setFeedback(null);
                setTimerOn(false);
                setImgFailed(false);
                setSecondsLeft(p.targetTimeSeconds);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                i === promptIdx
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                  : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] text-[var(--world-text-muted)] hover:text-[var(--world-text)]'
              }`}
            >
              Scene {i + 1}
            </button>
          ))}
        </div>
      )}

      <div className="p-5 sm:p-6 space-y-5">
        {/* Scene Illustration OR Pure-Theme Grafikbeschreibung SVG Chart */}
        {prompt.chartSpec ? (
          <figure className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <figcaption className="text-sm font-semibold text-[var(--world-text)]">
                {prompt.chartSpec.title}
              </figcaption>
              <span className="text-[11px] text-[var(--world-text-soft)]">
                {prompt.chartSpec.subtitle}
              </span>
            </div>
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 560 220"
                className="w-full h-auto min-w-[340px]"
                role="img"
                aria-label={prompt.chartSpec.title}
              >
                {(() => {
                  const maxVal = Math.max(
                    10,
                    ...prompt.chartSpec.bars.flatMap((b) => [b.seriesA, b.seriesB])
                  );
                  const pad = { top: 24, right: 20, bottom: 42, left: 46 };
                  const plotW = 560 - pad.left - pad.right;
                  const plotH = 220 - pad.top - pad.bottom;
                  const groupW = plotW / prompt.chartSpec.bars.length;
                  return (
                    <>
                      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                        const y = pad.top + plotH * (1 - t);
                        return (
                          <g key={t}>
                            <line
                              x1={pad.left}
                              y1={y}
                              x2={560 - pad.right}
                              y2={y}
                              stroke="var(--world-border)"
                              strokeWidth="1"
                            />
                            <text
                              x={pad.left - 8}
                              y={y + 4}
                              textAnchor="end"
                              fill="var(--world-text-soft)"
                              fontSize="10"
                              fontFamily="var(--font-mono)"
                            >
                              {Math.round(maxVal * t)}
                            </text>
                          </g>
                        );
                      })}
                      {prompt.chartSpec.bars.map((bar, i) => {
                        const gx = pad.left + i * groupW + groupW * 0.2;
                        const bw = groupW * 0.27;
                        const hA = (bar.seriesA / maxVal) * plotH;
                        const hB = (bar.seriesB / maxVal) * plotH;
                        return (
                          <g key={bar.label}>
                            <rect
                              x={gx}
                              y={pad.top + plotH - hA}
                              width={bw}
                              height={hA}
                              rx="4"
                              fill="var(--accent-sky)"
                            />
                            <text
                              x={gx + bw / 2}
                              y={pad.top + plotH - hA - 6}
                              textAnchor="middle"
                              fill="var(--world-text)"
                              fontSize="10"
                              fontFamily="var(--font-mono)"
                            >
                              {bar.seriesA}
                              {prompt.chartSpec!.unit}
                            </text>
                            <rect
                              x={gx + bw + 8}
                              y={pad.top + plotH - hB}
                              width={bw}
                              height={hB}
                              rx="4"
                              fill="var(--accent-primary)"
                            />
                            <text
                              x={gx + bw + 8 + bw / 2}
                              y={pad.top + plotH - hB - 6}
                              textAnchor="middle"
                              fill="var(--world-text)"
                              fontSize="10"
                              fontFamily="var(--font-mono)"
                            >
                              {bar.seriesB}
                              {prompt.chartSpec!.unit}
                            </text>
                            <text
                              x={gx + bw + 4}
                              y={220 - 16}
                              textAnchor="middle"
                              fill="var(--world-text-muted)"
                              fontSize="11"
                            >
                              {bar.label}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--world-text-muted)]">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[var(--accent-sky)]" />
                  {prompt.chartSpec.seriesALabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[var(--accent-primary)]" />
                  {prompt.chartSpec.seriesBLabel}
                </span>
              </div>
              <span>{prompt.chartSpec.sourceNote}</span>
            </div>
          </figure>
        ) : (
          <figure className="relative rounded-xl overflow-hidden border border-[var(--world-border)] bg-[var(--world-surface-soft)]">
            {sceneImgSrc && !imgFailed ? (
              <div>
                <div className="aspect-video w-full overflow-hidden">
                  <img
                    src={sceneImgSrc}
                    alt={prompt.sceneCaption}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="px-4 py-2.5 text-xs text-[var(--world-text-muted)] border-t border-[var(--world-border)] bg-[var(--world-surface-soft)]">
                  {prompt.sceneCaption}
                </figcaption>
              </div>
            ) : (
              <div className="aspect-video w-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-[var(--world-surface-soft)]">
                <ImageIcon className="w-8 h-8 text-[var(--accent-primary)]" />
                <figcaption className="text-xs text-[var(--world-text-muted)] max-w-md">
                  {prompt.sceneCaption}
                </figcaption>
              </div>
            )}
          </figure>
        )}

        {/* Step 1 — Word Bank */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[var(--world-text)]">
            Step 1 — Word Bank <span className="font-normal text-[var(--world-text-soft)]">· Click any term to insert it</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {prompt.wordBank.map((wb) => (
              <button
                key={wb.term}
                type="button"
                onClick={() => insertSnippet(wb.term)}
                className="px-3 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] transition-colors text-left cursor-pointer"
              >
                <span className="text-xs font-semibold text-[var(--world-text)]">{wb.term}</span>
                <span className="text-[11px] text-[var(--world-text-soft)] ml-1.5">{wb.gloss}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2 — Sentence Starters */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[var(--world-text)]">
            Step 2 — Sentence Starters <span className="font-normal text-[var(--world-text-soft)]">· Click to begin your draft</span>
          </div>
          <div className="space-y-1.5">
            {prompt.sentenceStarters.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => insertSnippet(starter.replace(/…$/, ''))}
                className="w-full text-left px-3 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-xs text-[var(--world-text-muted)] hover:border-[var(--accent-secondary)] hover:text-[var(--world-text)] transition-colors cursor-pointer"
              >
                “{starter}”
              </button>
            ))}
          </div>
        </div>

        {/* Step 3 — Writing Workspace */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`writing-box-${prompt.id}`} className="text-xs font-semibold text-[var(--world-text)]">
              Step 3 — Writing Workspace
            </label>
            <span className="text-[11px] font-mono tabular-nums text-[var(--world-text-muted)]">
              {unitCount} / {prompt.targetMinWords}+ {countAsCharacters ? 'characters' : 'words'}
            </span>
          </div>
          <p className="text-xs text-[var(--world-text-muted)]">{prompt.instructions}</p>
          <textarea
            id={`writing-box-${prompt.id}`}
            ref={textareaRef}
            rows={5}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              langId === 'hsk'
                ? '在这里写你的句子或段落……'
                : langId === 'german'
                ? 'Schreibe hier deine Beschreibung oder Analyse…'
                : 'Write your response describing the scene or data here…'
            }
            className="world-input w-full px-3.5 py-3 text-sm leading-relaxed resize-y"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft('');
                setFeedback(null);
              }}
              className="text-xs text-[var(--world-text-soft)] hover:text-[var(--world-text)] cursor-pointer"
            >
              Clear Draft
            </button>
            <button
              type="button"
              disabled={submitting || draft.trim().length < 6}
              onClick={handleSubmit}
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Evaluating…
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" /> Submit and Check
                </>
              )}
            </button>
          </div>
        </div>

        {/* Step 4 — Writing Feedback */}
        {feedback && (
          <div className="pt-4 border-t border-[var(--world-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[var(--world-text)] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)]" />
                Step 4 — Writing Feedback
              </div>
              <span className="text-xs font-mono font-semibold text-[var(--accent-primary)]">
                {feedback.scoreEstimate}
              </span>
            </div>

            <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-[var(--world-text-soft)]">Your original writing</div>
              <p className="text-xs text-[var(--world-text)] leading-relaxed whitespace-pre-wrap">{submittedText}</p>
            </div>

            {feedback.source === 'ai' && feedback.criteria && feedback.criteria.length > 0 ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {feedback.criteria.map((c) => (
                    <div
                      key={c.name}
                      className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-1"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-[var(--world-text)]">{c.name}</span>
                        <span className="font-mono text-[11px] font-semibold text-[var(--accent-primary)] shrink-0">
                          {c.score}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--world-text-muted)] leading-relaxed">{c.note}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3 space-y-1">
                    <div className="font-semibold text-[var(--accent-sage)]">Concrete Strengths</div>
                    {(feedback.vocabNotes.length > 0 ? feedback.vocabNotes : ['No strengths quoted.']).map((n, i) => (
                      <p key={i} className="text-[var(--world-text-muted)] leading-relaxed">• {n}</p>
                    ))}
                  </div>
                  <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3 space-y-1">
                    <div className="font-semibold text-[var(--accent-secondary)]">Prioritized Improvements</div>
                    {(feedback.structureNotes.length > 0 ? feedback.structureNotes : ['Compare carefully with the model answer below.']).map((n, i) => (
                      <p key={i} className="text-[var(--world-text-muted)] leading-relaxed">• {n}</p>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3 space-y-1">
                  <div className="font-semibold text-[var(--accent-primary)]">Grammar &amp; Accuracy</div>
                  {feedback.grammarNotes.map((n, i) => (
                    <p key={i} className="text-[var(--world-text-muted)] leading-relaxed">{n}</p>
                  ))}
                </div>
                <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3 space-y-1">
                  <div className="font-semibold text-[var(--accent-sage)]">Vocabulary</div>
                  {feedback.vocabNotes.map((n, i) => (
                    <p key={i} className="text-[var(--world-text-muted)] leading-relaxed">{n}</p>
                  ))}
                </div>
                <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3 space-y-1">
                  <div className="font-semibold text-[var(--accent-secondary)]">Structure &amp; Flow</div>
                  {feedback.structureNotes.map((n, i) => (
                    <p key={i} className="text-[var(--world-text-muted)] leading-relaxed">{n}</p>
                  ))}
                </div>
              </div>
            )}

            {feedback.upgradedSample && (
              <div className="rounded-xl bg-[var(--accent-sage-soft)] border border-[var(--accent-sage)]/35 p-3.5 space-y-1">
                <div className="text-[11px] font-semibold text-[var(--accent-sage)]">
                  Upgraded version preserving your meaning
                </div>
                <p className="text-xs text-[var(--world-text)] leading-relaxed whitespace-pre-wrap">
                  {feedback.upgradedSample}
                </p>
              </div>
            )}

            <div className="rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 p-3.5 space-y-2">
              <div className="text-[11px] font-semibold text-[var(--accent-primary)]">
                High-level model answer
              </div>
              <p className="text-xs text-[var(--world-text)] leading-relaxed">{prompt.modelAnswer}</p>
              <div className="text-[11px] text-[var(--world-text-muted)] space-y-0.5 pt-1">
                {prompt.modelHighlights.map((h, i) => (
                  <div key={i}>• {h}</div>
                ))}
              </div>
            </div>

            {feedback.improvedTip && (
              <p className="text-xs text-[var(--world-text-muted)]">
                <strong className="text-[var(--world-text)]">How to improve next time:</strong> {feedback.improvedTip}
              </p>
            )}

            <p className="text-[11px] text-[var(--world-text-soft)]">{feedback.disclaimer}</p>
          </div>
        )}
      </div>
    </section>
  );
};
