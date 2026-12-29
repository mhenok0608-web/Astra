import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  LangDashGrammarQuestion,
  LangDashListeningExercise,
} from '../types/languageDashboard';
import { speakText, stopBrowserSpeech } from '../utils/browserSpeech';

interface GrammarCardProps {
  questions: LangDashGrammarQuestion[];
  masteredIds: string[];
  onResult: (
    q: LangDashGrammarQuestion,
    isCorrect: boolean,
    submittedDisplay: string
  ) => void;
}

export const LanguageGrammarPracticeCard: React.FC<GrammarCardProps> = ({
  questions,
  masteredIds,
  onResult,
}) => {
  const [idx, setIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [orderedTokens, setOrderedTokens] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);

  const q = questions[idx] ?? questions[0];

  useEffect(() => {
    setIdx(0);
    setSelectedChoice(null);
    setOrderedTokens([]);
    setChecked(false);
    setHintLevel(0);
  }, [questions]);

  if (!q) return null;

  const isMastered = masteredIds.includes(q.id);
  const progressPct = Math.round(((idx + (checked ? 1 : 0)) / questions.length) * 100);

  const availableTokens =
    q.format === 'sentence_order' && q.orderTokens
      ? q.orderTokens.filter((tok, tIdx) => {
          const usedCount = orderedTokens.filter((u) => u === tok).length;
          const earlierCount = q.orderTokens!.slice(0, tIdx).filter((e) => e === tok).length;
          return earlierCount >= usedCount;
        })
      : [];

  const isCorrect = (() => {
    if (!checked) return false;
    if (q.format === 'sentence_order') {
      return (q.correctOrder || []).join(' ') === orderedTokens.join(' ');
    }
    return selectedChoice === q.correctIndex;
  })();

  const handleCheck = () => {
    if (checked) return;
    if (q.format === 'mcq' && selectedChoice === null) return;
    if (q.format === 'sentence_order' && orderedTokens.length < (q.correctOrder?.length ?? 1)) return;
    setChecked(true);

    const correct =
      q.format === 'sentence_order'
        ? (q.correctOrder || []).join(' ') === orderedTokens.join(' ')
        : selectedChoice === q.correctIndex;
    const submittedDisplay =
      q.format === 'sentence_order'
        ? orderedTokens.join(' ')
        : q.options?.[selectedChoice ?? 0] ?? '';
    onResult(q, correct, submittedDisplay);
  };

  const handleNext = () => {
    setIdx((prev) => (prev + 1) % questions.length);
    setSelectedChoice(null);
    setOrderedTokens([]);
    setChecked(false);
    setHintLevel(0);
  };

  const handleRetry = () => {
    setSelectedChoice(null);
    setOrderedTokens([]);
    setChecked(false);
    setHintLevel(0);
  };

  return (
    <section
      aria-label="Interactive grammar and exam practice"
      className="world-panel p-5 sm:p-6 space-y-4"
    >
      {/* Header & progress */}
      <div className="space-y-2 pb-3 border-b border-[var(--world-border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-[var(--accent-secondary)]">
              Question {idx + 1} of {questions.length} · {q.skillLabel}
            </div>
            <h2 className="font-serif-display text-lg font-semibold text-[var(--world-text)]">
              Interactive Grammar &amp; Exam Practice
            </h2>
          </div>
          {isMastered && (
            <span className="text-xs font-medium text-[var(--accent-sage)] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Mastered
            </span>
          )}
        </div>
        <div className="h-1.5 rounded-full bg-[var(--world-surface-soft)] border border-[var(--world-border)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent-secondary)] transition-all duration-500"
            style={{ width: `${Math.min(100, progressPct)}%` }}
          />
        </div>
        {questions.length > 1 && (
          <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Jump to question">
            {questions.map((item, qIdx) => {
              const isCurrent = qIdx === idx;
              const isDone = masteredIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setIdx(qIdx);
                    setSelectedChoice(null);
                    setOrderedTokens([]);
                    setChecked(false);
                    setHintLevel(0);
                  }}
                  aria-label={`Question ${qIdx + 1}${isDone ? ' (mastered)' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`min-w-[28px] h-7 px-1.5 rounded-md border font-mono text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                    isCurrent
                      ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)]'
                      : isDone
                      ? 'border-[var(--accent-sage)]/55 bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-secondary)] hover:text-[var(--world-text)]'
                  }`}
                >
                  {qIdx + 1}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Optional Passage */}
      {q.passage && (
        <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3.5 text-xs text-[var(--world-text-muted)] leading-relaxed">
          {q.passage}
        </div>
      )}

      {/* Question Prompt */}
      <p className="text-sm font-medium text-[var(--world-text)] leading-relaxed">
        {q.prompt}
      </p>

      {/* MCQ Options */}
      {q.format === 'mcq' && q.options && (
        <div className="grid grid-cols-1 gap-2">
          {q.options.map((opt, optIdx) => {
            const isPicked = selectedChoice === optIdx;
            const isRightOpt = checked && optIdx === q.correctIndex;
            const isWrongOpt = checked && isPicked && optIdx !== q.correctIndex;
            return (
              <button
                key={opt}
                type="button"
                disabled={checked}
                onClick={() => setSelectedChoice(optIdx)}
                className={`px-4 py-3 rounded-xl border text-left text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${
                  isRightOpt
                    ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--world-text)] font-medium'
                    : isWrongOpt
                    ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--world-text)]'
                    : isPicked
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--world-text)] font-medium'
                    : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)]'
                }`}
              >
                <span>
                  <span className="font-mono text-[var(--world-text-soft)] mr-2.5">
                    {String.fromCharCode(65 + optIdx)}.
                  </span>
                  {opt}
                </span>
                {isRightOpt && <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)] shrink-0" />}
                {isWrongOpt && <XCircle className="w-4 h-4 text-[var(--accent-rose)] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {/* Sentence Ordering Builder */}
      {q.format === 'sentence_order' && q.orderTokens && (
        <div className="space-y-3">
          <div className="min-h-[52px] rounded-xl border border-dashed border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] p-3 flex flex-wrap gap-2 items-center">
            {orderedTokens.length === 0 ? (
              <span className="text-xs text-[var(--world-text-soft)]">
                Tap the tiles below in order to build the sentence…
              </span>
            ) : (
              orderedTokens.map((tok, i) => (
                <button
                  key={`${tok}-${i}`}
                  type="button"
                  disabled={checked}
                  onClick={() => setOrderedTokens((prev) => prev.filter((_, idx2) => idx2 !== i))}
                  className="px-3 py-1.5 rounded-lg bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)] text-xs font-semibold text-[var(--world-text)] cursor-pointer disabled:cursor-default"
                >
                  {tok}
                </button>
              ))
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {availableTokens.map((tok, i) => (
              <button
                key={`${tok}-avail-${i}`}
                type="button"
                disabled={checked}
                onClick={() => setOrderedTokens((prev) => [...prev, tok])}
                className="px-3 py-1.5 rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)] text-xs font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer disabled:opacity-50"
              >
                {tok}
              </button>
            ))}
            {orderedTokens.length > 0 && !checked && (
              <button
                type="button"
                onClick={() => setOrderedTokens([])}
                className="px-2.5 py-1.5 text-xs text-[var(--world-text-soft)] hover:text-[var(--world-text)] cursor-pointer"
              >
                Reset tiles
              </button>
            )}
          </div>
        </div>
      )}

      {/* Progressive Hints */}
      {!checked && hintLevel > 0 && (
        <div className="rounded-xl bg-[var(--accent-brass-soft)] border border-[var(--accent-brass)]/35 p-3 space-y-1 text-xs text-[var(--world-text)]">
          {q.hints.slice(0, hintLevel).map((h, i) => (
            <div key={i}>
              <strong className="text-[var(--accent-brass)]">Hint {i + 1}:</strong> {h}
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          {!checked && hintLevel < q.hints.length && (
            <button
              type="button"
              onClick={() => setHintLevel((v) => Math.min(q.hints.length, v + 1))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-xs font-medium text-[var(--world-text-muted)] hover:border-[var(--accent-brass)] hover:text-[var(--world-text)] cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
              Hint ({hintLevel}/{q.hints.length})
            </button>
          )}
          {checked && (
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-xs font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Try Again
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!checked ? (
            <button
              type="button"
              onClick={handleCheck}
              disabled={
                q.format === 'mcq'
                  ? selectedChoice === null
                  : orderedTokens.length < (q.correctOrder?.length ?? 1)
              }
              className="world-btn-primary px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              Check Answer
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="world-btn-primary inline-flex items-center gap-1 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Next Question <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Detailed Explanation + Distractor Breakdown */}
      {checked && (
        <div
          className={`rounded-xl border p-4 space-y-2.5 text-xs ${
            isCorrect
              ? 'border-[var(--accent-sage)]/45 bg-[var(--accent-sage-soft)]'
              : 'border-[var(--accent-rose)]/45 bg-[var(--accent-rose-soft)]'
          }`}
        >
          <div className="font-semibold text-[var(--world-text)] flex items-center gap-1.5">
            {isCorrect ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)]" /> Correct! Grammar mastery updated.
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 text-[var(--accent-rose)]" /> Not quite — saved to your Weak Points Deck.
              </>
            )}
          </div>
          {q.format === 'sentence_order' && !isCorrect && (
            <div className="text-[var(--world-text)]">
              <strong>Correct order:</strong> {(q.correctOrder || []).join(' ')}
            </div>
          )}
          <p className="text-[var(--world-text-muted)] leading-relaxed">{q.explanation}</p>
          {q.format === 'mcq' && q.optionExplanations && (
            <div className="pt-2 border-t border-[var(--world-border)] space-y-1 text-[11px] text-[var(--world-text-muted)]">
              {q.optionExplanations.map((exp, i) => (
                <div key={i}>
                  <strong className={i === q.correctIndex ? 'text-[var(--accent-sage)]' : 'text-[var(--world-text)]'}>
                    {String.fromCharCode(65 + i)}:
                  </strong>{' '}
                  {exp}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

interface ListeningLabProps {
  speechLang: string;
  exercises: LangDashListeningExercise[];
  completedIds: string[];
  onResult: (
    ex: LangDashListeningExercise,
    qPrompt: string,
    isCorrect: boolean,
    selectedAnswer: string,
    correctAnswer: string
  ) => void;
}

export const LanguageListeningLabCard: React.FC<ListeningLabProps> = ({
  speechLang,
  exercises,
  completedIds,
  onResult,
}) => {
  const [exIdx, setExIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<1.0 | 0.75>(1.0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [showTranscript, setShowTranscript] = useState(false);
  const [transcriptNudge, setTranscriptNudge] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const ex = exercises[exIdx] ?? exercises[0];

  useEffect(() => {
    setExIdx(0);
    setAnswers({});
    setCheckedMap({});
    setShowTranscript(false);
    setTranscriptNudge(false);
    stopBrowserSpeech();
    setIsPlaying(false);
  }, [exercises]);

  useEffect(() => () => stopBrowserSpeech(), []);

  if (!ex) return null;

  const isCompleted = completedIds.includes(ex.id);
  const anyAnswered = ex.questions.some((q) => checkedMap[q.id]);

  const handlePlay = (rate: 1.0 | 0.75 = playbackRate) => {
    setPlaybackRate(rate);
    setIsPlaying(true);
    const ok = speakText(ex.audioScript, speechLang, rate, () => setIsPlaying(false));
    if (!ok) {
      setIsPlaying(false);
      setAudioNotice('Speech playback is unavailable in this browser — toggle transcript below to read.');
    } else {
      setAudioNotice(`Playing at ${rate === 0.75 ? '0.75× slow' : '1.0× normal'} via browser speechSynthesis.`);
    }
  };

  const handlePauseStop = () => {
    stopBrowserSpeech();
    setIsPlaying(false);
  };

  const handleCheck = (qId: string, prompt: string, opts: [string, string, string, string], correctIdx: number) => {
    const picked = answers[qId];
    if (picked === undefined || checkedMap[qId]) return;
    setCheckedMap((prev) => ({ ...prev, [qId]: true }));
    onResult(ex, prompt, picked === correctIdx, opts[picked], opts[correctIdx]);
  };

  return (
    <section aria-label="Listening practice lab" className="world-panel p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
        <div className="space-y-0.5">
          <div className="text-[11px] font-medium text-[var(--accent-sky)]">
            {ex.contextLabel} · {ex.durationHint}
          </div>
          <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--world-text)]">
            {ex.title}
          </h2>
        </div>
        {isCompleted && (
          <span className="text-xs font-medium text-[var(--accent-sage)] inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Completed
          </span>
        )}
      </div>

      {exercises.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {exercises.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                stopBrowserSpeech();
                setIsPlaying(false);
                setExIdx(i);
                setShowTranscript(false);
                setTranscriptNudge(false);
                setAnswers({});
                setCheckedMap({});
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                i === exIdx
                  ? 'bg-[var(--accent-sky-soft)] border-[var(--accent-sky)] text-[var(--accent-sky)]'
                  : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] text-[var(--world-text-muted)]'
              }`}
            >
              Track {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Audio Player Bar */}
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => (isPlaying ? handlePauseStop() : handlePlay(playbackRate))}
          className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {isPlaying ? 'Stop' : 'Play Audio'}
        </button>

        <button
          type="button"
          onClick={() => handlePlay(1.0)}
          className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
            playbackRate === 1.0
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
              : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)]'
          }`}
        >
          1.0× Normal
        </button>

        <button
          type="button"
          onClick={() => handlePlay(0.75)}
          className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
            playbackRate === 0.75
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
              : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)]'
          }`}
        >
          0.75× Slow
        </button>

        <button
          type="button"
          onClick={() => handlePlay(playbackRate)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium border border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Replay
        </button>

        <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-[var(--world-text-soft)]">
          <Volume2 className="w-3.5 h-3.5" /> Browser TTS
        </span>
      </div>

      {audioNotice && <p className="text-[11px] text-[var(--world-text-soft)]">{audioNotice}</p>}

      {/* Listening Questions */}
      <div className="space-y-4">
        {ex.questions.map((q, qIdx) => {
          const picked = answers[q.id];
          const isChecked = !!checkedMap[q.id];
          const correct = isChecked && picked === q.correctIndex;
          return (
            <div
              key={q.id}
              className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3"
            >
              <div className="text-sm font-medium text-[var(--world-text)]">
                Q{qIdx + 1}. {q.prompt}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, oIdx) => {
                  const isSel = picked === oIdx;
                  const isRight = isChecked && oIdx === q.correctIndex;
                  const isWrong = isChecked && isSel && oIdx !== q.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isChecked}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                      className={`px-3 py-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer disabled:cursor-default ${
                        isRight
                          ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--world-text)] font-medium'
                          : isWrong
                          ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--world-text)]'
                          : isSel
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--world-text)] font-medium'
                          : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {!isChecked ? (
                <button
                  type="button"
                  disabled={picked === undefined}
                  onClick={() => handleCheck(q.id, q.prompt, q.options, q.correctIndex)}
                  className="world-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-45 cursor-pointer"
                >
                  Check Answer
                </button>
              ) : (
                <p className="text-xs text-[var(--world-text-muted)]">
                  <strong className={correct ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-rose)]'}>
                    {correct ? 'Correct: ' : 'Review: '}
                  </strong>
                  {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Transcript & Translation Reveal (Attempt-first gate) */}
      <div className="pt-2 border-t border-[var(--world-border)] space-y-2.5">
        <button
          type="button"
          onClick={() => {
            if (showTranscript) {
              setShowTranscript(false);
              setTranscriptNudge(false);
              return;
            }
            if (!anyAnswered) {
              setTranscriptNudge(true);
              return;
            }
            setShowTranscript(true);
            setTranscriptNudge(false);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-secondary)] hover:underline cursor-pointer"
        >
          {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {showTranscript ? 'Hide Transcript & Translation' : 'Reveal Transcript & Translation'}
        </button>

        {!showTranscript && !anyAnswered && transcriptNudge && (
          <div className="rounded-xl border border-[var(--accent-brass)]/40 bg-[var(--accent-brass-soft)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--world-text)]">
              Try answering Q1 before reading the transcript.
            </span>
            <button
              type="button"
              onClick={() => {
                setShowTranscript(true);
                setTranscriptNudge(false);
              }}
              className="px-2.5 py-1 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-[11px] font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer shrink-0"
            >
              Show transcript anyway
            </button>
          </div>
        )}

        {showTranscript && (
          <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2 text-xs">
            <p className="text-[var(--world-text)] leading-relaxed">{ex.audioScript}</p>
            <p className="text-[var(--world-text-muted)] pt-2 border-t border-[var(--world-border)] leading-relaxed">
              <strong>Translation / Summary:</strong> {ex.translation}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
