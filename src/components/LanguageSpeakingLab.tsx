import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Timer,
  Volume2,
} from 'lucide-react';
import type {
  LangDashId,
  LangDashSpeakingPrompt,
  Wave6ShadowingPhrase,
} from '../types/languageDashboard';
import { speakText, stopBrowserSpeech } from '../utils/browserSpeech';
import { safeFetchJson } from '../utils/safeApiClient';
import { LanguageShadowingStudio } from './LanguageShadowingStudio';

interface LanguageSpeakingLabProps {
  langId?: LangDashId;
  speechLang: string;
  examLabel?: string;
  prompts: LangDashSpeakingPrompt[];
  completedIds: string[];
  onComplete: (prompt: LangDashSpeakingPrompt) => void;
  shadowingCompletedIds?: string[];
  shadowingWeakIds?: string[];
  shadowingSessionCount?: number;
  onCompleteShadowingPhrase?: (phraseId: string) => void;
  onToggleWeakShadowingPhrase?: (phrase: Wave6ShadowingPhrase) => void;
}

type TimerPhase = 'idle' | 'prep' | 'speak' | 'done';

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeakingAiFeedback {
  scoreEstimate: string;
  criteria: Array<{ name: string; score: string; note: string }>;
  strengths: string[];
  improvements: string[];
  upgradedSample: string;
  disclaimer: string;
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const LanguageSpeakingLab: React.FC<LanguageSpeakingLabProps> = ({
  langId,
  speechLang,
  examLabel = 'Speaking Practice',
  prompts,
  completedIds,
  onComplete,
  shadowingCompletedIds = [],
  shadowingWeakIds = [],
  shadowingSessionCount = 0,
  onCompleteShadowingPhrase,
  onToggleWeakShadowingPhrase,
}) => {
  const [labMode, setLabMode] = useState<'exam' | 'shadowing'>('exam');
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<TimerPhase>('idle');
  const [remaining, setRemaining] = useState(0);
  const [paused, setPaused] = useState(false);
  const [notes, setNotes] = useState('');
  const [checkedRubric, setCheckedRubric] = useState<Record<number, boolean>>({});
  const [showSample, setShowSample] = useState(false);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);

  // Real microphone recording & optional live browser speech recognition
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordedSeconds, setRecordedSeconds] = useState(0);
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<SpeakingAiFeedback | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recStartRef = useRef<number>(0);
  const recognitionRef = useRef<SpeechRecLike | null>(null);
  const discardRecordingRef = useRef<boolean>(false);

  const item = prompts[idx] ?? prompts[0];

  const stopAllRecording = (discardBlob = false) => {
    discardRecordingRef.current = discardBlob;
    try {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    } catch {
      // ignore stop errors
    }
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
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
    return () => {
      stopAllRecording(true);
      stopBrowserSpeech();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

  useEffect(() => {
    stopAllRecording(true);
    setIdx(0);
    setPhase('idle');
    setPaused(false);
    setRemaining(0);
    setNotes('');
    setCheckedRubric({});
    setShowSample(false);
    setRecordedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setRecordedSeconds(0);
    setTranscript('');
    setAiFeedback(null);
    setAiError(null);
    setMicStatus(null);
    stopBrowserSpeech();
    setIsSpeakingAudio(false);
  }, [prompts]);

  useEffect(() => {
    if (phase !== 'prep' && phase !== 'speak') return;
    if (paused || remaining <= 0) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, paused, remaining]);

  useEffect(() => {
    if (paused || remaining > 0) return;
    if (phase === 'prep' && item) {
      setPhase('speak');
      setRemaining(item.speakSeconds);
    } else if (phase === 'speak') {
      setPhase('done');
    }
  }, [phase, paused, remaining, item]);

  if (!item) return null;

  const isCompleted = completedIds.includes(item.id);
  const rubricDoneCount = Object.values(checkedRubric).filter(Boolean).length;

  const transcriptUnits = (() => {
    const trimmed = transcript.trim();
    if (!trimmed) return 0;
    if (speechLang.startsWith('zh')) return trimmed.replace(/\s+/g, '').length;
    return trimmed.split(/\s+/).filter(Boolean).length;
  })();

  const estimatedWpm =
    recordedSeconds >= 3 && transcriptUnits > 0
      ? Math.round((transcriptUnits / recordedSeconds) * 60)
      : null;

  const startRecording = async () => {
    setAiFeedback(null);
    setAiError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicStatus('Microphone recording is unavailable in this browser. Type your transcript or outline below to self-assess or request text feedback.');
      return;
    }

    try {
      discardRecordingRef.current = false;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      recStartRef.current = Date.now();

      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        if (discardRecordingRef.current) {
          chunksRef.current = [];
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
          }
          return;
        }
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setRecordedSeconds(Math.max(1, Math.round((Date.now() - recStartRef.current) / 1000)));
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
      };
      mr.start();
      setRecording(true);
      setRecordedSeconds(0);
      setMicStatus('Recording audio locally in your browser. Click Stop when finished.');

      // Optional live browser SpeechRecognition (honestly skipped if unsupported)
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecLike;
        webkitSpeechRecognition?: new () => SpeechRecLike;
      };
      const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = speechLang;
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (ev) => {
            const parts: string[] = [];
            for (let i = 0; i < ev.results.length; i += 1) {
              const t = ev.results[i]?.[0]?.transcript;
              if (t) parts.push(t);
            }
            const joined = speechLang.startsWith('zh') ? parts.join('') : parts.join(' ');
            setTranscript(joined.trim());
          };
          rec.onerror = () => {
            setMicStatus('Audio is recording; live browser transcription is unavailable in this session.');
          };
          rec.start();
          recognitionRef.current = rec;
        } catch {
          setMicStatus('Audio is recording; live browser transcription is unavailable — you can type your transcript below.');
        }
      }
    } catch {
      setMicStatus('Microphone permission was denied or no microphone was found. You can still type your spoken response below.');
    }
  };

  const evaluateTranscript = async () => {
    const text = (transcript.trim() || notes.trim());
    if (text.length < 10) {
      setAiError('Record speech with transcription or type at least 10 characters before requesting feedback.');
      return;
    }
    setEvaluating(true);
    setAiError(null);
    try {
      const res = await safeFetchJson<{ feedback?: SpeakingAiFeedback }>(
        '/api/language/evaluate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: examLabel,
            taskKind: 'speaking',
            levelLabel: item.taskType,
            prompt: item.prompt,
            responseText: text,
          }),
        },
        { timeoutMs: 28000, maxRetries: 0, serviceLabel: 'Speaking transcript evaluator' }
      );
      if (res.ok && res.data?.feedback) {
        setAiFeedback(res.data.feedback);
      } else {
        setAiError('AI evaluation service is currently unavailable. Use the rubric checklist and audio playback above to self-review honestly.');
      }
    } catch {
      setAiError('AI evaluation could not be reached. Playback and self-review remain available.');
    } finally {
      setEvaluating(false);
    }
  };

  const startPrepTimer = () => {
    setPhase('prep');
    setPaused(false);
    setRemaining(item.prepSeconds);
  };

  const startSpeakTimer = () => {
    setPhase('speak');
    setPaused(false);
    setRemaining(item.speakSeconds);
  };

  const resetTimer = () => {
    setPhase('idle');
    setPaused(false);
    setRemaining(0);
  };

  const handlePlaySample = (rate: 1.0 | 0.75) => {
    setIsSpeakingAudio(true);
    const ok = speakText(item.sampleAudioText, speechLang, rate, () => setIsSpeakingAudio(false));
    if (!ok) setIsSpeakingAudio(false);
  };

  const switchPrompt = (nextIdx: number) => {
    stopAllRecording(true);
    stopBrowserSpeech();
    setIsSpeakingAudio(false);
    setIdx(nextIdx);
    setPhase('idle');
    setPaused(false);
    setRemaining(0);
    setNotes('');
    setTranscript('');
    setAiFeedback(null);
    setAiError(null);
    setMicStatus(null);
    setRecordedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setRecordedSeconds(0);
    setCheckedRubric({});
    setShowSample(false);
  };

  const totalPhaseSeconds = phase === 'prep' ? item.prepSeconds : item.speakSeconds;
  const timerPct =
    phase === 'prep' || phase === 'speak'
      ? Math.round(((totalPhaseSeconds - remaining) / Math.max(1, totalPhaseSeconds)) * 100)
      : phase === 'done'
      ? 100
      : 0;

  const shadowingAvailable = Boolean(
    langId && onCompleteShadowingPhrase && onToggleWeakShadowingPhrase
  );

  return (
    <div className="space-y-4">
      {shadowingAvailable && (
        <div
          role="tablist"
          aria-label="Speaking studio mode"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={labMode === 'exam'}
            onClick={() => setLabMode('exam')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              labMode === 'exam'
                ? 'world-btn-primary'
                : 'text-[var(--world-text-muted)] hover:text-[var(--world-text)]'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            Timed Exam Tasks
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={labMode === 'shadowing'}
            onClick={() => {
              stopAllRecording(true);
              stopBrowserSpeech();
              setIsSpeakingAudio(false);
              setLabMode('shadowing');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              labMode === 'shadowing'
                ? 'world-btn-primary'
                : 'text-[var(--world-text-muted)] hover:text-[var(--world-text)]'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            Shadowing Studio
          </button>
        </div>
      )}

      {labMode === 'shadowing' && langId && onCompleteShadowingPhrase && onToggleWeakShadowingPhrase ? (
        <LanguageShadowingStudio
          langId={langId}
          speechLang={speechLang}
          completedIds={shadowingCompletedIds}
          weakIds={shadowingWeakIds}
          sessionCount={shadowingSessionCount}
          onCompletePhrase={onCompleteShadowingPhrase}
          onToggleWeakPhrase={onToggleWeakShadowingPhrase}
        />
      ) : (
        <section aria-label="Speaking and pronunciation lab" className="world-panel p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
            <div className="space-y-0.5">
              <div className="text-[11px] font-medium text-[var(--accent-brass)]">
                {item.taskType} · Prep {item.prepSeconds}s · Speak {item.speakSeconds}s
              </div>
              <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--world-text)]">
                {item.title}
              </h2>
            </div>
            {isCompleted && (
              <span className="text-xs font-medium text-[var(--accent-sage)] inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Completed
              </span>
            )}
          </div>

      {/* Prompt Switcher */}
      {prompts.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {prompts.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => switchPrompt(i)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                i === idx
                  ? 'bg-[var(--accent-brass-soft)] border-[var(--accent-brass)] text-[var(--accent-brass)]'
                  : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)]'
              }`}
            >
              Task {i + 1}
              {completedIds.includes(p.id) ? ' ✓' : ''}
            </button>
          ))}
        </div>
      )}

      {/* Prompt Text + Shadowing Audio */}
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3">
        <p className="text-sm text-[var(--world-text)] leading-relaxed">{item.prompt}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              isSpeakingAudio
                ? (stopBrowserSpeech(), setIsSpeakingAudio(false))
                : handlePlaySample(1.0)
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
          >
            {isSpeakingAudio ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            )}
            {isSpeakingAudio ? 'Stop Audio' : 'Listen & Shadow (1.0×)'}
          </button>
          <button
            type="button"
            onClick={() => handlePlaySample(0.75)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-medium text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)] cursor-pointer"
          >
            0.75× Slow
          </button>
          <span className="text-[11px] text-[var(--world-text-soft)] ml-auto">
            Browser speechSynthesis
          </span>
        </div>
      </div>

      {/* Timed Prep & Response Controls */}
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg flex items-center justify-center bg-[var(--accent-brass-soft)] text-[var(--accent-brass)] border border-[var(--world-border)]">
              <Timer className="w-4 h-4" />
            </span>
            <div>
              <div className="text-[11px] font-medium text-[var(--world-text-soft)]">
                {phase === 'idle'
                  ? 'Ready to practice'
                  : phase === 'prep'
                  ? 'Preparation Phase'
                  : phase === 'speak'
                  ? 'Speaking Phase — Answer Aloud'
                  : 'Time Complete — Review Recording & Rubric'}
              </div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--world-text)]">
                {phase === 'idle' ? formatTimer(item.prepSeconds) : formatTimer(remaining)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {phase === 'idle' && (
              <>
                <button
                  type="button"
                  onClick={startPrepTimer}
                  className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> Start Prep ({item.prepSeconds}s)
                </button>
                <button
                  type="button"
                  onClick={startSpeakTimer}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Speak Now ({item.speakSeconds}s)
                </button>
              </>
            )}
            {(phase === 'prep' || phase === 'speak') && (
              <>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {paused ? 'Resume' : 'Pause'}
                </button>
                {phase === 'prep' && (
                  <button
                    type="button"
                    onClick={startSpeakTimer}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    Skip to Speaking
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetTimer}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-medium text-[var(--world-text-muted)] hover:text-[var(--world-text)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </>
            )}
            {phase === 'done' && (
              <button
                type="button"
                onClick={resetTimer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Practice Again
              </button>
            )}
          </div>
        </div>

        <div className="h-1.5 rounded-full bg-[var(--world-surface)] border border-[var(--world-border)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${timerPct}%`,
              backgroundColor: phase === 'speak' ? 'var(--accent-primary)' : 'var(--accent-brass)',
            }}
          />
        </div>
      </div>

      {/* Real Microphone Recorder + Optional Live Transcript */}
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[var(--world-text)]">
              Voice Recording &amp; Transcript Review
            </div>
            <div className="text-[11px] text-[var(--world-text-soft)]">
              Recorded locally in your browser. Pronunciation pitch/tones are never guessed without raw audio analysis.
            </div>
          </div>
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-text)] cursor-pointer transition-colors"
            >
              <Mic className="w-3.5 h-3.5" /> Record Voice
            </button>
          ) : (
            <button
              type="button"
              onClick={() => stopAllRecording(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-xs font-semibold text-[var(--accent-rose)] cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" /> Stop Recording
            </button>
          )}
        </div>

        {micStatus && (
          <p className="text-[11px] text-[var(--world-text-muted)] flex items-center gap-1.5">
            {recording ? <Mic className="w-3.5 h-3.5 text-[var(--accent-rose)]" /> : <MicOff className="w-3.5 h-3.5 text-[var(--world-text-soft)]" />}
            {micStatus}
          </p>
        )}

        {recordedUrl && (
          <div className="space-y-1.5">
            <audio controls src={recordedUrl} className="w-full h-10" />
            <div className="flex flex-wrap gap-x-4 text-[11px] font-mono tabular-nums text-[var(--world-text-soft)]">
              <span>Duration: {recordedSeconds}s</span>
              {transcriptUnits > 0 && (
                <span>
                  Transcript length: {transcriptUnits} {speechLang.startsWith('zh') ? 'chars' : 'words'}
                </span>
              )}
              {estimatedWpm !== null && (
                <span>
                  Pace: ~{estimatedWpm} {speechLang.startsWith('zh') ? 'chars/min' : 'WPM'}
                </span>
              )}
            </div>
          </div>
        )}

        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={2}
          placeholder="Live transcript appears here when browser speech recognition is active — or paste/type what you said for text feedback…"
          className="world-input w-full px-3.5 py-2 text-xs rounded-xl resize-y"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={evaluating || (transcript.trim().length < 10 && notes.trim().length < 10)}
            onClick={evaluateTranscript}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-medium text-[var(--world-text)] hover:border-[var(--accent-secondary)] disabled:opacity-45 cursor-pointer"
          >
            {evaluating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Evaluating transcript…
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />{' '}
                {transcript.trim().length >= 10 ? 'Evaluate Transcript Feedback' : 'Evaluate Outline Notes'}
              </>
            )}
          </button>
          <span className="text-[11px] text-[var(--world-text-soft)]">
            Text-only evaluation (does not score accent or tones)
          </span>
        </div>

        {aiError && <p className="text-xs text-[var(--accent-brass)]">{aiError}</p>}

        {aiFeedback && (
          <div className="rounded-xl border border-[var(--accent-secondary)]/35 bg-[var(--world-surface)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--world-text)]">AI Speaking Transcript Review</span>
              <span className="font-mono text-[11px] font-semibold text-[var(--accent-primary)]">
                {aiFeedback.scoreEstimate}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {aiFeedback.criteria.map((c) => (
                <div key={c.name} className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5 space-y-0.5">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-[var(--world-text)]">{c.name}</span>
                    <span className="font-mono text-[var(--accent-secondary)]">{c.score}</span>
                  </div>
                  <p className="text-[11px] text-[var(--world-text-muted)]">{c.note}</p>
                </div>
              ))}
            </div>
            {aiFeedback.upgradedSample && (
              <p className="text-[var(--world-text)]">
                <strong className="text-[var(--accent-sage)]">Upgraded phrasing:</strong> {aiFeedback.upgradedSample}
              </p>
            )}
            <p className="text-[11px] text-[var(--world-text-soft)]">{aiFeedback.disclaimer}</p>
          </div>
        )}
      </div>

      {/* Clickable Key Academic Structures + Speaking Notes */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-[var(--world-text)]">
          Key Structures (tap to insert into your outline)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {item.keyStructures.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => setNotes((prev) => (prev ? `${prev} ${phrase}` : phrase))}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-xs text-[var(--world-text)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer transition-colors"
            >
              + {phrase}
            </button>
          ))}
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Jot down quick bullet notes or thesis keywords before speaking aloud…"
          className="world-input w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl resize-y"
        />
      </div>

      {/* Self-Check Rubric */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--world-text)]">Self-Assessment Rubric</span>
          <span className="font-mono text-[11px] tabular-nums text-[var(--world-text-soft)]">
            {rubricDoneCount}/{item.rubricChecklist.length} checked
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {item.rubricChecklist.map((point, i) => {
            const checked = !!checkedRubric[i];
            return (
              <button
                key={point}
                type="button"
                onClick={() => setCheckedRubric((prev) => ({ ...prev, [i]: !prev[i] }))}
                className={`px-3 py-2.5 rounded-xl border text-left text-xs flex items-start gap-2 cursor-pointer transition-colors ${
                  checked
                    ? 'border-[var(--accent-sage)]/55 bg-[var(--accent-sage-soft)] text-[var(--world-text)]'
                    : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)]'
                }`}
              >
                {checked ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-[var(--world-text-soft)] shrink-0 mt-0.5" />
                )}
                <span>{point}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions & Sample Outline */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--world-border)]">
        <button
          type="button"
          onClick={() => setShowSample((v) => !v)}
          className="text-xs font-medium text-[var(--accent-secondary)] hover:underline cursor-pointer"
        >
          {showSample ? 'Hide Sample Outline' : 'Reveal Sample High-Scoring Outline'}
        </button>

        <button
          type="button"
          disabled={isCompleted}
          onClick={() => onComplete(item)}
          className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-55 cursor-pointer"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {isCompleted ? 'Task Logged' : 'Mark Speaking Task Complete'}
        </button>
      </div>

          {showSample && (
            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 text-xs text-[var(--world-text-muted)] leading-relaxed">
              <strong className="text-[var(--world-text)] block mb-1">Sample Outline:</strong>
              {item.sampleOutline}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
