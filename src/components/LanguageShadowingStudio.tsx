import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Circle,
  Mic,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import type { LangDashId, Wave6ShadowingPhrase } from '../types/languageDashboard';
import { getWave6Content } from '../data/langWave6Content';
import { speakText, stopBrowserSpeech } from '../utils/browserSpeech';

interface LanguageShadowingStudioProps {
  langId: LangDashId;
  speechLang: string;
  completedIds: string[];
  weakIds: string[];
  sessionCount: number;
  onCompletePhrase: (phraseId: string) => void;
  onToggleWeakPhrase: (phrase: Wave6ShadowingPhrase) => void;
}

const SELF_EVAL_ITEMS = [
  'Pronunciation accuracy (clear vowels, consonants, umlauts, or tones)',
  'Natural rhythm & chunking (no robotic word-by-word stops)',
  'Clarity & steady volume',
  'Stress & intonation contour matching the reference',
];

export const LanguageShadowingStudio: React.FC<LanguageShadowingStudioProps> = ({
  langId,
  speechLang,
  completedIds,
  weakIds,
  sessionCount,
  onCompletePhrase,
  onToggleWeakPhrase,
}) => {
  const content = useMemo(() => getWave6Content(langId), [langId]);
  const [diffFilter, setDiffFilter] = useState<'All' | Wave6ShadowingPhrase['difficulty']>('All');
  const phrases = useMemo(
    () =>
      diffFilter === 'All'
        ? content.shadowingPhrases
        : content.shadowingPhrases.filter((p) => p.difficulty === diffFilter),
    [content.shadowingPhrases, diffFilter]
  );

  const [idx, setIdx] = useState(0);
  const phrase = phrases[idx] ?? phrases[0];
  const [speed, setSpeed] = useState<0.75 | 1.0 | 1.15>(1.0);
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [micMessage, setMicMessage] = useState<string | null>(null);
  const [selfChecks, setSelfChecks] = useState<Record<number, boolean>>({});
  const [compareStatus, setCompareStatus] = useState<string | null>(null);

  const mrRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const discardRef = useRef(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const stopRecording = (discard = false) => {
    discardRef.current = discard;
    try {
      if (mrRef.current && mrRef.current.state !== 'inactive') mrRef.current.stop();
    } catch {
      // ignore stop errors
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
  };

  useEffect(() => {
    setIdx(0);
    setSelfChecks({});
    stopRecording(true);
    setRecordedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setCompareStatus(null);
  }, [langId, diffFilter]);

  useEffect(() => {
    return () => {
      stopRecording(true);
      stopBrowserSpeech();
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!phrase) return null;

  const isCompleted = completedIds.includes(phrase.id);
  const isWeak = weakIds.includes(phrase.id);

  const handleStartRecord = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicMessage('Microphone recording is unavailable in this browser. Read aloud while matching the reference chunks.');
      return;
    }
    try {
      discardRef.current = false;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mrRef.current = mr;
      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        if (discardRef.current) {
          chunksRef.current = [];
          return;
        }
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
      };
      mr.start();
      setRecording(true);
      setMicMessage('Recording your echo locally… repeat the phrase naturally, then tap Stop.');
    } catch {
      setMicMessage('Microphone permission denied or unavailable. Listen & shadow aloud manually.');
    }
  };

  const handleBackToBackPlayback = () => {
    if (!recordedUrl) return;
    setCompareStatus('Playing reference first…');
    const ok = speakText(phrase.text, speechLang, speed, () => {
      setCompareStatus('Now playing your recording…');
      audioElRef.current?.play().catch(() => setCompareStatus('Tap play on your recording below to listen.'));
    });
    if (!ok) {
      audioElRef.current?.play().catch(() => {});
      setCompareStatus('Reference TTS unavailable — playing your recording.');
    }
  };

  return (
    <section aria-label="Shadowing & Accent Mimicry Studio" className="world-panel p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
        <div className="space-y-0.5">
          <div className="text-[11px] font-medium text-[var(--accent-primary)]">
            Shadowing &amp; Accent Mimicry Studio · {sessionCount} session{sessionCount === 1 ? '' : 's'} logged
          </div>
          <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--world-text)]">
            Listen → Echo &amp; Record → Speed Challenge
          </h2>
          <p className="text-xs text-[var(--world-text-muted)]">
            {langId === 'german'
              ? 'Focus: word stress, long vs. short vowels, rounded umlauts (ä/ö/ü), and V2/verb-end rhythm.'
              : langId === 'hsk'
              ? 'Focus: four tones, light neutral tone, tone sandhi (你好 / 一 / 不), and natural phrasing.'
              : 'Focus: word stress, connected speech linking, schwa reductions, and academic intonation.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Core', 'Conversational', 'Academic Fast'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setDiffFilter(tier)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                diffFilter === tier
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)]'
              }`}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      {/* Phrase selector */}
      <div className="flex flex-wrap gap-1.5">
        {phrases.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              stopRecording(true);
              setIdx(i);
              setSelfChecks({});
              setRecordedUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return null;
              });
              setCompareStatus(null);
            }}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono cursor-pointer ${
              i === idx
                ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] font-semibold'
                : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)]'
            }`}
          >
            #{i + 1} {completedIds.includes(p.id) ? '✓' : ''}
          </button>
        ))}
      </div>

      {/* 1. Listen & Visual Stress/Chunk Guide */}
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--accent-primary)]">
            Step 1 — Listen ({phrase.difficulty})
          </span>
          <div className="flex items-center gap-1.5">
            {([0.75, 1.0, 1.15] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSpeed(r)}
                className={`px-2 py-1 rounded border font-mono text-[11px] cursor-pointer ${
                  speed === r
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                    : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)]'
                }`}
              >
                {r}×{r === 1.15 ? ' Fast' : ''}
              </button>
            ))}
            <button
              type="button"
              onClick={() => speakText(phrase.text, speechLang, speed)}
              className="world-btn-primary inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" /> Play Reference
            </button>
          </div>
        </div>

        <p className="font-serif-display text-base sm:text-lg font-semibold text-[var(--world-text)] leading-relaxed">
          {phrase.text}
        </p>
        <p className="text-xs text-[var(--world-text-muted)]">{phrase.translation}</p>

        {/* Pronunciation Chunks */}
        <div className="flex flex-wrap gap-2 pt-1">
          {phrase.chunks.map((chunk, cIdx) => (
            <button
              key={`${chunk}-${cIdx}`}
              type="button"
              onClick={() => speakText(chunk.replace(/[A-Z]{2,}/g, (m) => m.toLowerCase()), speechLang, speed)}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--accent-secondary)]/45 bg-[var(--world-surface)] text-xs font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              {cIdx + 1}. {chunk}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-[var(--world-text-muted)]">
          <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2.5">
            <strong className="text-[var(--world-text)]">Stress / Tone guide:</strong> {phrase.stressOrToneGuide}
          </div>
          <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2.5">
            <strong className="text-[var(--world-text)]">Intonation &amp; tip:</strong> {phrase.intonationCue} {phrase.languageTip}
          </div>
        </div>
      </div>

      {/* 2. Echo & Record */}
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold text-[var(--world-text)]">Step 2 — Echo &amp; Record</div>
            <div className="text-[11px] text-[var(--world-text-soft)]">
              Local MediaRecorder only — no guessed accent or tone scores are ever generated.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!recording ? (
              <button
                type="button"
                onClick={handleStartRecord}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] font-semibold text-[var(--accent-primary)] cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" /> Record Echo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => stopRecording(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] font-semibold text-[var(--accent-rose)] cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" /> Stop
              </button>
            )}
            {recordedUrl && (
              <button
                type="button"
                onClick={handleBackToBackPlayback}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] font-semibold text-[var(--accent-sage)] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" /> Back-to-Back Compare
              </button>
            )}
          </div>
        </div>

        {micMessage && <p className="text-[11px] text-[var(--world-text-muted)]">{micMessage}</p>}
        {compareStatus && <p className="text-[11px] font-medium text-[var(--accent-secondary)]">{compareStatus}</p>}
        {recordedUrl && (
          <audio
            ref={audioElRef}
            controls
            src={recordedUrl}
            onEnded={() => setCompareStatus('Comparison playback finished — score your self-check below.')}
            className="w-full h-10"
          />
        )}
      </div>

      {/* 3. Self-Evaluation Checklist */}
      <div className="space-y-2 text-xs">
        <div className="font-semibold text-[var(--world-text)]">
          Step 3 — Honest Self-Evaluation Checklist
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SELF_EVAL_ITEMS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setSelfChecks((prev) => ({ ...prev, [i]: !prev[i] }))}
              className={`p-2.5 rounded-lg border text-left flex items-start gap-2 cursor-pointer ${
                selfChecks[i]
                  ? 'border-[var(--accent-sage)]/55 bg-[var(--accent-sage-soft)] text-[var(--world-text)]'
                  : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)]'
              }`}
            >
              {selfChecks[i] ? (
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)] shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-4 h-4 text-[var(--world-text-soft)] shrink-0 mt-0.5" />
              )}
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--world-border)]">
        <button
          type="button"
          onClick={() => onToggleWeakPhrase(phrase)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
            isWeak
              ? 'border-[var(--accent-brass)]/50 bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]'
              : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-brass)]'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          {isWeak ? 'Saved to Weak Points' : 'Save Difficult Phrase'}
        </button>

        <button
          type="button"
          onClick={() => onCompletePhrase(phrase.id)}
          className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {isCompleted ? 'Log Another Practice Session' : 'Complete Shadowing Session'}
        </button>
      </div>
    </section>
  );
};
