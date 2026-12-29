import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { safeFetchJson } from '../utils/safeApiClient';
import { KhanVisualRenderer } from './KhanVisualRenderer';
import type { KhanIeltsInteractive } from '../types/khanMastery';

interface KhanIeltsInteractiveLabProps {
  spec: KhanIeltsInteractive;
}

interface IeltsFeedbackResult {
  estimatedBandRange: string;
  criteria: Array<{ name: string; scoreEstimate: string; note: string }>;
  strengths: string[];
  improvements: string[];
  revisedSample: string;
  disclaimer: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const KhanIeltsInteractiveLab: React.FC<KhanIeltsInteractiveLabProps> = ({ spec }) => {
  // Listening audio state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(0.95);
  const [showTranscript, setShowTranscript] = useState(false);
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Writing / Speaking response state
  const [responseText, setResponseText] = useState('');
  const [showModel, setShowModel] = useState(false);
  const [feedback, setFeedback] = useState<IeltsFeedbackResult | null>(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Speaking timer & mic dictation
  const [timerPhase, setTimerPhase] = useState<'idle' | 'prep' | 'speak'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [spec.title]);

  useEffect(() => {
    if (timerPhase === 'idle' || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerPhase('idle');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerPhase, secondsLeft]);

  const wordCount = responseText.trim() ? responseText.trim().split(/\s+/).length : 0;

  const handlePlayAudio = (text: string) => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-GB';
    utter.rate = playbackRate;
    utter.onend = () => setIsPlaying(false);
    utter.onerror = () => setIsPlaying(false);
    setIsPlaying(true);
    window.speechSynthesis.speak(utter);
  };

  const handleStopAudio = () => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    setIsPlaying(false);
  };

  const handleToggleMic = () => {
    setMicNote(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicNote(
        'Live speech-to-text microphone dictation is not supported in this browser (try Chrome or Edge). You can type your spoken transcript manually below for AI practice feedback.'
      );
      return;
    }
    if (isRecording) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsRecording(false);
      return;
    }
    try {
      const recog = new Ctor();
      recog.continuous = true;
      recog.interimResults = true;
      recog.lang = 'en-US';
      const base = responseText.trim() ? `${responseText.trim()} ` : '';
      recog.onresult = (e) => {
        let transcript = '';
        for (let i = 0; i < e.results.length; i++) {
          transcript += e.results[i][0]?.transcript ?? '';
        }
        setResponseText(`${base}${transcript}`.trim());
      };
      recog.onerror = () => {
        setIsRecording(false);
        setMicNote('Microphone access was unavailable or blocked. You can still type your response below.');
      };
      recog.onend = () => setIsRecording(false);
      recognitionRef.current = recog;
      recog.start();
      setIsRecording(true);
    } catch {
      setMicNote('Could not start microphone dictation. Please type your spoken response below.');
    }
  };

  const handleRequestFeedback = async () => {
    if (inFlightRef.current) return;
    if (responseText.trim().length < 25) {
      setFeedbackError('Write or dictate at least a short paragraph (25+ characters) before requesting feedback.');
      return;
    }
    inFlightRef.current = true;
    setFeedbackLoading(true);
    setFeedbackError(null);
    try {
      const res = await safeFetchJson<{ feedback?: IeltsFeedbackResult; error?: string }>(
        '/api/khan/ielts-feedback',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode:
              spec.kind === 'writing_lab'
                ? spec.taskType
                : spec.kind === 'speaking_sim'
                ? `Speaking ${spec.part}`
                : 'Listening',
            prompt:
              spec.kind === 'writing_lab'
                ? spec.prompt
                : spec.kind === 'speaking_sim'
                ? spec.cueCardPrompt
                : spec.title,
            responseText: responseText.trim(),
          }),
        },
        { timeoutMs: 36_000, maxRetries: 1, serviceLabel: 'IELTS practice feedback' }
      );
      if (!res.ok || !res.data?.feedback) {
        setFeedbackError(res.error || 'Could not evaluate your response right now. Please try again.');
        return;
      }
      setFeedback(res.data.feedback);
    } finally {
      inFlightRef.current = false;
      setFeedbackLoading(false);
    }
  };

  if (spec.kind === 'listening_audio') {
    return (
      <div className="world-inset p-4 space-y-3 border border-[var(--world-border-strong)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold world-text">
            <Volume2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <span>{spec.title}</span>
          </div>
          <span className="text-[11px] world-text-soft">Browser Speech Synthesizer</span>
        </div>
        <p className="text-xs world-text-muted leading-relaxed">{spec.instructions}</p>

        {speechSupported ? (
          <div className="flex flex-wrap items-center gap-2">
            {!isPlaying ? (
              <button
                type="button"
                onClick={() => handlePlayAudio(spec.speakerScript)}
                className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                Play Audio
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopAudio}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
              >
                <Pause className="w-3.5 h-3.5" />
                Stop Audio
              </button>
            )}
            <label className="inline-flex items-center gap-1.5 text-[11px] world-text-muted">
              Speed:
              <select
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="world-input px-2 py-1 text-[11px]"
              >
                <option value={0.8}>0.8× Slow</option>
                <option value={0.95}>0.95× Natural</option>
                <option value={1.1}>1.1× Exam Fast</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="world-btn-soft px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
            >
              {showTranscript ? 'Hide Transcript' : 'Show Transcript (Review)'}
            </button>
          </div>
        ) : (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] text-xs world-text-muted">
            <AlertCircle className="w-4 h-4 shrink-0 text-[var(--accent-primary)] mt-0.5" />
            <span>
              Your browser does not support Web Speech audio playback. Use the transcript toggle below to study the exact speaker script.
            </span>
          </div>
        )}

        <div className="text-[11px] world-text-soft">
          <strong className="world-text font-medium">Note-taking cue:</strong> {spec.noteTakingCue}
        </div>

        {(showTranscript || !speechSupported) && (
          <div className="p-3 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] text-xs world-text-muted leading-relaxed">
            {spec.speakerScript}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="world-inset p-5 space-y-4 border border-[var(--world-border-strong)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="text-[11px] world-text-soft">
            {spec.kind === 'writing_lab'
              ? `IELTS ${spec.taskType} Practice Lab · Recommended ${spec.recommendedMinutes} min`
              : `IELTS Speaking ${spec.part} Simulator`}
          </div>
          <h4 className="font-serif-display text-base font-semibold world-text">{spec.title}</h4>
        </div>
        <span className="text-[11px] world-text-soft font-mono tabular-nums">
          {spec.kind === 'writing_lab'
            ? `${wordCount} / ${spec.minWords}+ words`
            : `${wordCount} words`}
        </span>
      </div>

      <p className="text-sm world-text leading-relaxed p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)]">
        {spec.kind === 'writing_lab' ? spec.prompt : spec.cueCardPrompt}
      </p>

      {spec.kind === 'writing_lab' && spec.visual && <KhanVisualRenderer visual={spec.visual} />}

      {spec.kind === 'writing_lab' ? (
        <ul className="space-y-1 pl-4 list-disc text-xs world-text-muted">
          {spec.checklist.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : (
        <div className="space-y-3">
          <ul className="space-y-1 pl-4 list-disc text-xs world-text-muted">
            {spec.bulletPoints.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTimerPhase('prep');
                setSecondsLeft(spec.prepSeconds);
              }}
              className="world-btn-soft px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
            >
              Start {spec.prepSeconds}s Prep Timer
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerPhase('speak');
                setSecondsLeft(spec.speakSeconds);
              }}
              className="world-btn-soft px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
            >
              Start {spec.speakSeconds}s Speaking Timer
            </button>
            <button
              type="button"
              onClick={handleToggleMic}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap border cursor-pointer ${
                isRecording
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] world-text'
                  : 'world-btn-soft'
              }`}
            >
              {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {isRecording ? 'Stop Dictation' : 'Record via Mic'}
            </button>
            {speechSupported && (
              <button
                type="button"
                onClick={() =>
                  isPlaying
                    ? handleStopAudio()
                    : handlePlayAudio(
                        `${spec.cueCardPrompt} You have one minute to prepare, then speak for up to two minutes.`
                      )
                }
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
              >
                {isPlaying ? <Square className="w-3 h-3" /> : <Volume2 className="w-3.5 h-3.5" />}
                {isPlaying ? 'Stop Examiner' : 'Hear Prompt'}
              </button>
            )}
            {timerPhase !== 'idle' && (
              <span className="font-mono tabular-nums text-xs font-semibold text-[var(--accent-primary)]">
                {timerPhase === 'prep' ? 'Prep' : 'Speak'}: {Math.floor(secondsLeft / 60)}:
                {String(secondsLeft % 60).padStart(2, '0')}
              </span>
            )}
          </div>
          {micNote && (
            <div className="text-[11px] world-text-muted p-2.5 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)]">
              {micNote}
            </div>
          )}
        </div>
      )}

      <textarea
        rows={spec.kind === 'writing_lab' ? 6 : 4}
        value={responseText}
        onChange={(e) => setResponseText(e.target.value)}
        placeholder={
          spec.kind === 'writing_lab'
            ? 'Write your IELTS response here (aim for clear overview, logical grouping, and accurate figures)...'
            : 'Click "Record via Mic" or type your spoken answer transcript here to receive practice feedback...'
        }
        className="world-input w-full px-3.5 py-2.5 text-sm resize-y"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={feedbackLoading}
            onClick={handleRequestFeedback}
            className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-60"
          >
            {feedbackLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Reviewing...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Get AI Rubric Feedback
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowModel((v) => !v)}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {showModel ? 'Hide Model Answer' : 'View Model Answer'}
          </button>
          {responseText && (
            <button
              type="button"
              onClick={() => {
                setResponseText('');
                setFeedback(null);
                setFeedbackError(null);
              }}
              className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs"
              aria-label="Clear response"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <span className="text-[11px] world-text-soft">
          Practice estimate only — not an official IELTS score.
        </span>
      </div>

      {feedbackError && (
        <div className="p-3 rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-xs world-text">
          {feedbackError}
        </div>
      )}

      {feedback && (
        <div className="p-4 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border-strong)] space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold world-text text-sm inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--accent-sage)' }} />
              Practice Estimate: Band {feedback.estimatedBandRange}
            </span>
            <span className="text-[11px] world-text-soft">AI Feedback (Unofficial)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {feedback.criteria.map((c, idx) => (
              <div key={idx} className="p-2.5 rounded-lg border border-[var(--world-border)] space-y-0.5">
                <div className="flex items-center justify-between font-semibold world-text">
                  <span>{c.name}</span>
                  <span className="font-mono">{c.scoreEstimate}</span>
                </div>
                <p className="world-text-muted leading-relaxed">{c.note}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="font-semibold world-text mb-1">Strengths</div>
              <ul className="pl-4 list-disc space-y-0.5 world-text-muted">
                {feedback.strengths.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            <div>
              <div className="font-semibold world-text mb-1">Priority Fixes</div>
              <ul className="pl-4 list-disc space-y-0.5 world-text-muted">
                {feedback.improvements.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          </div>
          {feedback.revisedSample && (
            <div className="pt-2 border-t border-[var(--world-border)] space-y-1">
              <div className="font-semibold world-text">Upgraded Sample Line(s)</div>
              <p className="world-text-muted italic leading-relaxed">{feedback.revisedSample}</p>
            </div>
          )}
          <div className="text-[11px] world-text-soft">{feedback.disclaimer}</div>
        </div>
      )}

      {showModel && (
        <div className="p-4 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-2 text-xs">
          <div className="font-semibold world-text">Band 7.5–8.0 Reference Model</div>
          <p className="whitespace-pre-line world-text-muted leading-relaxed">
            {spec.kind === 'writing_lab' ? spec.modelAnswer : spec.sampleBandResponse}
          </p>
          <div className="text-[11px] world-text-soft pt-1 border-t border-[var(--world-border)]">
            {spec.bandNotes}
          </div>
          {spec.kind === 'speaking_sim' && spec.followUpQuestions.length > 0 && (
            <div className="pt-2 space-y-1">
              <div className="font-semibold world-text">Part 3 Follow-Up Questions</div>
              <ul className="pl-4 list-disc world-text-muted space-y-0.5">
                {spec.followUpQuestions.map((q, i) => <li key={i}>{q}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
