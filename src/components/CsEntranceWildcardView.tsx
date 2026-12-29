import React, { useEffect, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Eye,
  Lightbulb,
  Loader2,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import { CS_WILDCARD_CHALLENGES } from '../data/csEntranceWildcards';
import { KhanMathText } from './KhanMathText';
import { safeFetchJson } from '../utils/safeApiClient';
import type {
  CsTeachingMode,
  WildcardCategory,
  WildcardChallenge,
} from '../types/csEntranceExam';

interface CsEntranceWildcardViewProps {
  solvedIds: string[];
  teachingMode: CsTeachingMode;
  onMarkAttempt: (challenge: WildcardChallenge, correct: boolean, submittedAnswer: string) => void;
}

const CATEGORY_META: Array<{ id: WildcardCategory; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }> = [
  {
    id: 'rapid_response',
    label: 'Rapid Response (15–30s)',
    desc: 'Short-answer speed intuition, CS fundamentals & mental traps.',
    icon: Zap,
  },
  {
    id: 'out_of_syllabus',
    label: 'Out-of-the-Syllabus',
    desc: 'Fermi estimation, invariants, game theory & algorithmic puzzles.',
    icon: Brain,
  },
  {
    id: 'think_mathematician',
    label: 'Think Like a Mathematician',
    desc: 'First-principles proofs, counterexamples & hidden assumptions.',
    icon: Sparkles,
  },
];

export const CsEntranceWildcardView: React.FC<CsEntranceWildcardViewProps> = ({
  solvedIds,
  teachingMode,
  onMarkAttempt,
}) => {
  const [activeCategory, setActiveCategory] = useState<WildcardCategory>('rapid_response');
  const [selectedId, setSelectedId] = useState<string>(CS_WILDCARD_CHALLENGES[0].id);
  const [answerText, setAnswerText] = useState('');
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [solutionRevealed, setSolutionRevealed] = useState(false);
  const [resultMessage, setResultMessage] = useState<{ correct: boolean; text: string } | null>(null);

  const [timerLeft, setTimerLeft] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);

  const [aiCoaching, setAiCoaching] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const list = CS_WILDCARD_CHALLENGES.filter((c) => c.category === activeCategory);
  const challenge = list.find((c) => c.id === selectedId) ?? list[0];

  const resetChallengeState = (next: WildcardChallenge) => {
    setSelectedId(next.id);
    setAnswerText('');
    setSelectedOpt(null);
    setShowHint(false);
    setSolutionRevealed(false);
    setResultMessage(null);
    setAiCoaching(null);
    setAiError(null);
    setTimerRunning(false);
    setTimerLeft(next.timeLimitSeconds ?? null);
  };

  useEffect(() => {
    if (!timerRunning || timerLeft === null) return;
    if (timerLeft <= 0) {
      setTimerRunning(false);
      return;
    }
    const id = setInterval(() => {
      setTimerLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerLeft]);

  const handleCheck = () => {
    setTimerRunning(false);
    if (challenge.inputKind === 'mcq') {
      if (selectedOpt === null) return;
      const correct = selectedOpt === challenge.correctIndex;
      setResultMessage({
        correct,
        text: correct
          ? 'Exact hit! Study the core principle below so you can reuse this pattern anywhere.'
          : 'Not quite — missed wildcards are saved to your Black Book so you can retest them later.',
      });
      setSolutionRevealed(true);
      onMarkAttempt(challenge, correct, challenge.options?.[selectedOpt] ?? '');
      return;
    }
    if (challenge.inputKind === 'short_answer') {
      const cleaned = answerText.trim().toLowerCase().replace(/\s+/g, '');
      if (!cleaned) return;
      const accepted = new Set((challenge.acceptedAnswers ?? []).map((a) => a.toLowerCase().replace(/\s+/g, '')));
      const correct = accepted.has(cleaned);
      setResultMessage({
        correct,
        text: correct
          ? 'Correct! Rapid intuition unlocked.'
          : `Expected "${challenge.correctAnswerDisplay}". Logged to your Black Book for retesting.`,
      });
      setSolutionRevealed(true);
      onMarkAttempt(challenge, correct, answerText.trim());
    }
  };

  const handleAskCoach = async () => {
    if (!answerText.trim()) return;
    setAiLoading(true);
    setAiError(null);
    const res = await safeFetchJson<{ reply?: string; error?: string }>(
      '/api/cs-entrance/tutor',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'coach_proof',
          mode: teachingMode,
          examLabel: 'Wildcard & Interview Reflex',
          lessonTitle: challenge.title,
          conceptTag: challenge.subtopic,
          question: challenge.prompt,
          studentAnswer: answerText.trim(),
          correctAnswer: challenge.correctAnswerDisplay,
        }),
      },
      { serviceLabel: 'Interview Coach', timeoutMs: 36_000 }
    );
    setAiLoading(false);
    if (!res.ok || !res.data?.reply) {
      setAiError(res.error || 'Could not evaluate reasoning right now.');
      return;
    }
    setAiCoaching(res.data.reply);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-serif-display text-xl font-semibold world-text">
          Wildcard &amp; Interview Reflex Mode
        </h2>
        <p className="text-xs world-text-muted mt-0.5">
          Train independent thinking on unfamiliar problems — solutions stay strictly hidden until you reason first or choose to reveal them.
        </p>
      </div>

      {/* Mode cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {CATEGORY_META.map((cat) => {
          const Icon = cat.icon;
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id);
                const first = CS_WILDCARD_CHALLENGES.find((c) => c.category === cat.id);
                if (first) resetChallengeState(first);
              }}
              className={`text-left rounded-xl border p-3.5 transition ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                  : 'border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--accent-primary)]/50'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold world-text">
                <Icon className="w-4 h-4 text-[var(--accent-primary)]" />
                {cat.label}
              </div>
              <p className="text-[11px] world-text-muted mt-1">{cat.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Challenge List */}
        <div className="space-y-2">
          {list.map((item) => {
            const solved = solvedIds.includes(item.id);
            const active = item.id === challenge.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => resetChallengeState(item)}
                className={`w-full text-left rounded-xl border p-3 transition ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--world-surface)] shadow-sm'
                    : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--accent-primary)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
                    {item.subtopic}
                  </span>
                  {solved && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)]" />}
                </div>
                <div className="text-xs font-semibold world-text mt-0.5">{item.title}</div>
                <div className="text-[11px] world-text-muted mt-0.5">
                  {item.difficulty}
                  {item.timeLimitSeconds ? ` · ${item.timeLimitSeconds}s target` : ''}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Challenge Panel */}
        <div className="lg:col-span-2 rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--accent-primary)]">
                {challenge.subtopic} · {challenge.difficulty}
              </div>
              <h3 className="font-serif-display text-lg font-semibold world-text">
                {challenge.title}
              </h3>
            </div>
            {challenge.timeLimitSeconds && (
              <button
                type="button"
                onClick={() => {
                  if (timerRunning) setTimerRunning(false);
                  else {
                    setTimerLeft(timerLeft && timerLeft > 0 ? timerLeft : challenge.timeLimitSeconds!);
                    setTimerRunning(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold ${
                  timerLeft === 0
                    ? 'border-rose-500 text-rose-500 bg-rose-500/10'
                    : timerRunning
                    ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                    : 'border-[var(--world-border)] world-text'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                {timerLeft ?? challenge.timeLimitSeconds}s {timerRunning ? '(Stop)' : '(Start Timer)'}
              </button>
            )}
          </div>

          <div className="text-sm leading-relaxed world-text">
            <KhanMathText text={challenge.prompt} />
          </div>

          {/* Input by kind */}
          {challenge.inputKind === 'mcq' && (
            <div className="grid grid-cols-1 gap-2">
              {(challenge.options ?? []).map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedOpt(idx)}
                  className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition ${
                    selectedOpt === idx
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 world-text font-medium'
                      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted hover:world-text'
                  }`}
                >
                  <KhanMathText text={opt} />
                </button>
              ))}
            </div>
          )}

          {challenge.inputKind === 'short_answer' && (
            <input
              type="text"
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCheck();
              }}
              placeholder="Type your concise answer (no calculator)..."
              className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3.5 py-2.5 text-sm world-text"
            />
          )}

          {challenge.inputKind === 'free_reasoning' && (
            <div className="space-y-2">
              <textarea
                rows={5}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Write your own proof, chain of assumptions, counterexample, or generalization FIRST before revealing the solution..."
                className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3.5 py-2.5 text-xs world-text"
              />
              <button
                type="button"
                disabled={aiLoading || answerText.trim().length < 15}
                onClick={handleAskCoach}
                className="px-3 py-1.5 rounded-lg border border-[var(--accent-primary)]/50 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/10 inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Ask AI Coach to Critique My Reasoning
              </button>
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-wrap gap-2 pt-1">
            {challenge.inputKind !== 'free_reasoning' && (
              <button
                type="button"
                onClick={handleCheck}
                className="world-btn-primary px-4 py-2 rounded-xl text-xs font-medium"
              >
                Check Answer
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="px-3.5 py-2 rounded-xl border border-[var(--world-border)] text-xs font-medium world-text inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)]"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
              {showHint ? 'Hide Hint' : 'Show Hint'}
            </button>
            <button
              type="button"
              onClick={() => setSolutionRevealed((v) => !v)}
              className="px-3.5 py-2 rounded-xl border border-[var(--world-border)] text-xs font-medium world-text inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)]"
            >
              <Eye className="w-3.5 h-3.5" />
              {solutionRevealed ? 'Hide Solution' : 'Reveal Teaching Solution'}
            </button>
          </div>

          {showHint && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs world-text">
              <strong>Hint:</strong> <KhanMathText text={challenge.hint} />
            </div>
          )}

          {resultMessage && (
            <div
              className={`rounded-xl border p-3 text-xs font-medium ${
                resultMessage.correct
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              }`}
            >
              {resultMessage.text}
            </div>
          )}

          {aiError && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs world-text">
              {aiError}
            </div>
          )}

          {aiCoaching && (
            <div className="rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--world-surface-soft)] p-3.5 text-xs world-text leading-relaxed whitespace-pre-line">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--accent-primary)] mb-1">
                AI Proof &amp; Reasoning Critique
              </div>
              <KhanMathText text={aiCoaching} />
            </div>
          )}

          {solutionRevealed && (
            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2.5 text-xs">
              <div className="font-semibold world-text">
                Key Idea: <KhanMathText text={challenge.correctAnswerDisplay} />
              </div>
              <ol className="list-decimal pl-5 space-y-1.5 world-text-muted">
                {challenge.solutionSteps.map((s, idx) => (
                  <li key={idx}>
                    <KhanMathText text={s} />
                  </li>
                ))}
              </ol>
              <div className="pt-2 border-t border-[var(--world-border)] space-y-1">
                <div>
                  <strong className="world-text">Core Principle:</strong>{' '}
                  <KhanMathText text={challenge.corePrinciple} />
                </div>
                <div className="world-text-muted">
                  <strong className="world-text">Push Further:</strong>{' '}
                  <KhanMathText text={challenge.followUpQuestion} />
                </div>
              </div>
              {challenge.inputKind === 'free_reasoning' && (
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onMarkAttempt(challenge, true, answerText || 'Self-verified reasoning')}
                    className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium text-[11px]"
                  >
                    Mark Reasoned &amp; Understood
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkAttempt(challenge, false, answerText || 'Needed solution reveal')}
                    className="px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 font-medium text-[11px]"
                  >
                    Save to Black Book to Retry
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
