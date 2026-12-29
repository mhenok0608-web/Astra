import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HelpCircle,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { LangDashId, LangDashVocabItem } from '../types/languageDashboard';
import { speakText } from '../utils/browserSpeech';

interface LanguageVocabCardProps {
  langId: LangDashId;
  speechLang: string;
  items: LangDashVocabItem[];
  learnedIds: string[];
  weakIds: string[];
  srsSchedule?: Record<string, { dueDate: string; intervalDays: number; reviews: number }>;
  focusVocabId?: string | null;
  immersionMode?: boolean;
  onFocusHandled?: () => void;
  onMarkLearned: (id: string) => void;
  onToggleWeak: (item: LangDashVocabItem) => void;
  onQuizMistake: (item: LangDashVocabItem, selectedAnswer: string) => void;
}

export const LanguageVocabCard: React.FC<LanguageVocabCardProps> = ({
  langId,
  speechLang,
  items,
  learnedIds,
  weakIds,
  srsSchedule,
  focusVocabId,
  immersionMode = false,
  onFocusHandled,
  onMarkLearned,
  onToggleWeak,
  onQuizMistake,
}) => {
  const [index, setIndex] = useState(0);
  const [quizOpen, setQuizOpen] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [audioMessage, setAudioMessage] = useState<string | null>(null);
  const [englishRevealed, setEnglishRevealed] = useState(false);

  useEffect(() => {
    setIndex(0);
    setQuizOpen(false);
    setSelectedChoice(null);
    setEnglishRevealed(false);
  }, [items, immersionMode]);

  useEffect(() => {
    if (!focusVocabId) return;
    const found = items.findIndex((it) => it.id === focusVocabId);
    if (found >= 0) {
      setIndex(found);
      setQuizOpen(false);
      setSelectedChoice(null);
      setAudioMessage(null);
      setEnglishRevealed(false);
      onFocusHandled?.();
    }
  }, [focusVocabId, items, onFocusHandled]);

  const item = items[index] ?? items[0];
  if (!item) return null;

  const isLearned = learnedIds.includes(item.id);
  const isWeak = weakIds.includes(item.id);
  const srs = srsSchedule?.[item.id];
  const todayStr = new Date().toISOString().slice(0, 10);
  const isDueToday = Boolean(srs && srs.dueDate <= todayStr);

  const handlePlay = (text: string, rate: number) => {
    const ok = speakText(text, speechLang, rate);
    setAudioMessage(
      ok
        ? `Playing via browser speech synthesis (${rate === 0.75 ? '0.75× slow' : '1.0× normal'})`
        : 'Browser speech synthesis is unavailable in this environment.'
    );
  };

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + items.length) % items.length);
    setQuizOpen(false);
    setSelectedChoice(null);
    setAudioMessage(null);
    setEnglishRevealed(false);
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % items.length);
    setQuizOpen(false);
    setSelectedChoice(null);
    setAudioMessage(null);
    setEnglishRevealed(false);
  };

  const handleSelectQuiz = (optIdx: number) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(optIdx);
    if (optIdx === item.quizCorrectIndex) {
      if (!isLearned || isDueToday) onMarkLearned(item.id);
    } else {
      onQuizMistake(item, item.quizOptions[optIdx]);
    }
  };

  return (
    <section
      aria-label="Vocabulary learning card"
      className="world-panel p-5 sm:p-6 space-y-5"
    >
      {/* Header row — clean unboxed metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
        <div className="space-y-0.5 min-w-0">
          <div className="text-[11px] font-medium text-[var(--world-text-soft)]">
            Vocabulary Studio · Card {index + 1} of {items.length}
          </div>
          <div className="text-xs font-medium text-[var(--accent-secondary)]">
            {item.frequencyLabel}
            {srs && (
              <span
                className={`ml-2 font-mono text-[11px] ${
                  isDueToday ? 'text-[var(--accent-brass)]' : 'text-[var(--accent-sage)]'
                }`}
              >
                · {isDueToday ? 'Due for review' : `Next: ${srs.dueDate} (${srs.intervalDays}d)`}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            disabled={items.length <= 1}
            className="p-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)] disabled:opacity-40 cursor-pointer transition-colors"
            aria-label="Previous word"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={items.length <= 1}
            className="p-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)] disabled:opacity-40 cursor-pointer transition-colors"
            aria-label="Next word"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main target word display */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div
              className={`font-serif-display font-semibold tracking-tight text-[var(--world-text)] leading-none ${
                langId === 'hsk' ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'
              }`}
            >
              {item.word}
            </div>
            <div className="font-mono text-sm text-[var(--accent-primary)]">
              {item.pronunciation}
            </div>
          </div>

          {/* Audio controls — normal & slow */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handlePlay(item.word, 1.0)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-[var(--world-border-strong)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-text)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Listen (1.0×)
            </button>
            <button
              type="button"
              onClick={() => handlePlay(item.word, 0.75)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              0.75× Slow
            </button>
          </div>
        </div>

        {immersionMode && !englishRevealed ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--accent-primary)]/45 bg-[var(--accent-primary-soft)]/35 px-3.5 py-2.5">
            <span className="text-xs text-[var(--world-text-muted)]">
              Immersion Mode active — infer meaning from context &amp; pronunciation first.
            </span>
            <button
              type="button"
              onClick={() => setEnglishRevealed(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--accent-primary)]/50 bg-[var(--world-surface)] text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-text)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              Reveal English
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-base font-medium text-[var(--world-text)]">
              {item.meaning}
            </p>
            {immersionMode && (
              <button
                type="button"
                onClick={() => setEnglishRevealed(false)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[11px] font-medium text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <EyeOff className="w-3 h-3" /> Hide English
              </button>
            )}
          </div>
        )}

        {audioMessage && (
          <p className="text-[11px] text-[var(--world-text-soft)]">
            {audioMessage}
          </p>
        )}

        {/* Language-specific grammar details */}
        {langId === 'german' && (item.gender || item.plural || item.caseNote) && (
          <div className="text-xs text-[var(--world-text-muted)] pt-2 border-t border-[var(--world-border)] space-y-1">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {item.gender && (
                <span>
                  <strong className="text-[var(--world-text)]">Gender / Type:</strong> {item.gender}
                </span>
              )}
              {item.plural && (
                <span>
                  <strong className="text-[var(--world-text)]">Plural / Forms:</strong>{' '}
                  <span className="font-mono">{item.plural}</span>
                </span>
              )}
            </div>
            {item.caseNote && (
              <div>
                <strong className="text-[var(--world-text)]">Cases:</strong> {item.caseNote}
              </div>
            )}
          </div>
        )}

        {langId === 'hsk' && (item.radical || item.structure) && (
          <div className="text-xs text-[var(--world-text-muted)] pt-2 border-t border-[var(--world-border)] flex flex-wrap gap-x-4 gap-y-1">
            {item.radical && (
              <span>
                <strong className="text-[var(--world-text)]">Radical:</strong> {item.radical}
              </span>
            )}
            {item.structure && (
              <span>
                <strong className="text-[var(--world-text)]">Structure:</strong> {item.structure}
              </span>
            )}
          </div>
        )}

        {(langId === 'det' || langId === 'toefl') && (item.synonyms || item.collocations) && (
          <div className="text-xs text-[var(--world-text-muted)] pt-2 border-t border-[var(--world-border)] space-y-1">
            {item.synonyms && (
              <div>
                <strong className="text-[var(--world-text)]">Synonyms:</strong> {item.synonyms.join(' · ')}
              </div>
            )}
            {item.collocations && (
              <div>
                <strong className="text-[var(--world-text)]">Collocations:</strong> {item.collocations.join(' · ')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Academic vs. Everyday examples */}
      <div className="grid grid-cols-1 gap-3 pt-1">
        <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[var(--accent-secondary)]">
              Formal Academic Example
            </span>
            <button
              type="button"
              onClick={() => handlePlay(item.academicExample, 1.0)}
              className="text-[11px] text-[var(--world-text-muted)] hover:text-[var(--accent-primary)] inline-flex items-center gap-1 cursor-pointer"
              aria-label="Play academic example"
            >
              <Volume2 className="w-3 h-3" /> Play
            </button>
          </div>
          <p className="text-sm text-[var(--world-text)] leading-relaxed">{item.academicExample}</p>
          {(!immersionMode || englishRevealed) && (
            <p className="text-xs text-[var(--world-text-muted)]">{item.academicTranslation}</p>
          )}
        </div>

        <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[var(--accent-sky)]">
              Everyday Conversational Example
            </span>
            <button
              type="button"
              onClick={() => handlePlay(item.everydayExample, 1.0)}
              className="text-[11px] text-[var(--world-text-muted)] hover:text-[var(--accent-primary)] inline-flex items-center gap-1 cursor-pointer"
              aria-label="Play everyday example"
            >
              <Volume2 className="w-3 h-3" /> Play
            </button>
          </div>
          <p className="text-sm text-[var(--world-text)] leading-relaxed">{item.everydayExample}</p>
          {(!immersionMode || englishRevealed) && (
            <p className="text-xs text-[var(--world-text-muted)]">{item.everydayTranslation}</p>
          )}
        </div>
      </div>

      {/* Usage explanation */}
      <p className="text-xs text-[var(--world-text-muted)] leading-relaxed">
        <strong className="text-[var(--world-text)]">Usage note:</strong> {item.usageNote}
      </p>

      {/* Inline 4-Option Meaning Quiz */}
      {quizOpen && (
        <div className="pt-3 border-t border-[var(--world-border)] space-y-2.5">
          <div className="text-xs font-semibold text-[var(--world-text)]">
            Quick check — What does <span className="text-[var(--accent-primary)]">{item.word}</span> mean?
          </div>
          <div className="grid grid-cols-1 gap-2">
            {item.quizOptions.map((opt, optIdx) => {
              const isSelected = selectedChoice === optIdx;
              const isRight = selectedChoice !== null && optIdx === item.quizCorrectIndex;
              const isWrong = isSelected && optIdx !== item.quizCorrectIndex;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectQuiz(optIdx)}
                  className={`px-3.5 py-2.5 rounded-xl border text-left text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    isRight
                      ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--world-text)] font-medium'
                      : isWrong
                      ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--world-text)]'
                      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)]'
                  }`}
                >
                  <span>
                    <span className="font-mono mr-2 text-[var(--world-text-soft)]">
                      {String.fromCharCode(65 + optIdx)}.
                    </span>
                    {opt}
                  </span>
                  {isRight && <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)] shrink-0" />}
                  {isWrong && <XCircle className="w-4 h-4 text-[var(--accent-rose)] shrink-0" />}
                </button>
              );
            })}
          </div>
          {selectedChoice !== null && (
            <p className="text-xs text-[var(--world-text-muted)]">
              {selectedChoice === item.quizCorrectIndex
                ? 'Correct — this word has been marked as learned.'
                : 'Saved to your Weak Points Deck so you can review it again soon.'}
            </p>
          )}
        </div>
      )}

      {/* Primary Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--world-border)]">
        <button
          type="button"
          disabled={isLearned && !isDueToday && Boolean(srs)}
          onClick={() => onMarkLearned(item.id)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap ${
            isLearned && isDueToday
              ? 'bg-[var(--accent-brass-soft)] text-[var(--accent-brass)] border border-[var(--accent-brass)]/45 hover:bg-[var(--accent-brass)] hover:text-[var(--accent-primary-text)]'
              : isLearned
              ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] border border-[var(--accent-sage)]/40'
              : 'world-btn-primary'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {isLearned && isDueToday
            ? 'Review Complete'
            : isLearned && srs
            ? `Scheduled (${srs.intervalDays}d)`
            : isLearned
            ? 'Learned'
            : 'Mark as Learned'}
        </button>

        <button
          type="button"
          onClick={() => onToggleWeak(item)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            isWeak
              ? 'bg-[var(--accent-brass-soft)] text-[var(--accent-brass)] border-[var(--accent-brass)]/40'
              : 'bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] border-[var(--world-border)] hover:border-[var(--accent-brass)] hover:text-[var(--world-text)]'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          {isWeak ? 'In Weak Points' : 'Save to Weak Points'}
        </button>

        <button
          type="button"
          onClick={() => {
            setQuizOpen((v) => !v);
            setSelectedChoice(null);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
          {quizOpen ? 'Hide Quiz' : 'Meaning Quiz'}
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="ml-auto inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] transition-colors cursor-pointer whitespace-nowrap"
        >
          Next Word <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-[11px] text-[var(--world-text-soft)]">
        Audio uses your browser’s built-in speechSynthesis voice rather than studio recordings.
      </p>
    </section>
  );
};
