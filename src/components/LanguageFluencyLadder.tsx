import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Headphones,
  Lock,
  Mic,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type {
  FluencyStageId,
  LangDashId,
  LangDashTab,
  Wave6SoundDrill,
  Wave6Stage4Prompt,
} from '../types/languageDashboard';
import { getWave6Content } from '../data/langWave6Content';
import { speakText, stopBrowserSpeech } from '../utils/browserSpeech';

interface LanguageFluencyLadderProps {
  langId: LangDashId;
  speechLang: string;
  stage1SoundIds: string[];
  stage4SpokenIds: string[];
  learnedVocabCount: number;
  masteredGrammarCount: number;
  completedListeningCount: number;
  completedSpeakingCount: number;
  writingCount: number;
  simCount: number;
  onCompleteSoundDrill: (drill: Wave6SoundDrill, correct: boolean, picked: string) => void;
  onCompleteStage4: (prompt: Wave6Stage4Prompt) => void;
  onNavigateToTab: (tab: LangDashTab) => void;
}

export const LanguageFluencyLadder: React.FC<LanguageFluencyLadderProps> = ({
  langId,
  speechLang,
  stage1SoundIds,
  stage4SpokenIds,
  learnedVocabCount,
  masteredGrammarCount,
  completedListeningCount,
  completedSpeakingCount,
  writingCount,
  simCount,
  onCompleteSoundDrill,
  onCompleteStage4,
  onNavigateToTab,
}) => {
  const content = getWave6Content(langId);
  const [activeStage, setActiveStage] = useState<FluencyStageId>(1);
  const [soundChoices, setSoundChoices] = useState<Record<string, number>>({});
  const [soundChecked, setSoundChecked] = useState<Record<string, boolean>>({});

  // Stage 3: native speed + real Web Audio subtle cafe noise toggle
  const [listenSpeed, setListenSpeed] = useState<0.85 | 1.0 | 1.15>(1.0);
  const [noiseOn, setNoiseOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const noiseSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Stage 4: real 3-second reflex countdown
  const [s4Idx, setS4Idx] = useState(0);
  const [s4Timer, setS4Timer] = useState<number | null>(null);
  const [s4Started, setS4Started] = useState(false);
  const [s4Text, setS4Text] = useState('');
  const [s4ShowModel, setS4ShowModel] = useState(false);
  const [s4Rubric, setS4Rubric] = useState<Record<number, boolean>>({});

  const stopNoise = () => {
    try {
      noiseSourceRef.current?.stop();
      noiseSourceRef.current = null;
    } catch {
      // ignore stop errors
    }
    try {
      audioCtxRef.current?.close();
      audioCtxRef.current = null;
    } catch {
      // ignore close errors
    }
    setNoiseOn(false);
  };

  useEffect(() => {
    return () => {
      stopNoise();
      stopBrowserSpeech();
    };
  }, [langId]);

  useEffect(() => {
    if (s4Timer === null || s4Timer <= 0) return;
    const id = window.setInterval(() => {
      setS4Timer((prev) => (prev === null || prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [s4Timer]);

  const toggleCafeNoise = () => {
    if (noiseOn) {
      stopNoise();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        // Gentle brown/pink-filtered hum simulating ambient cafe murmur
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 0.45;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0.25;
      noise.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
      audioCtxRef.current = ctx;
      noiseSourceRef.current = noise;
      setNoiseOn(true);
    } catch {
      setNoiseOn(false);
    }
  };

  // Performance-gated unlock rules (zero artificial unlocks)
  const stageUnlocked: Record<FluencyStageId, boolean> = {
    1: true,
    2: stage1SoundIds.length >= 1 || learnedVocabCount >= 3,
    3: masteredGrammarCount >= 2 || learnedVocabCount >= 5,
    4: completedListeningCount >= 1 || masteredGrammarCount >= 4,
    5: stage4SpokenIds.length >= 1 && (completedSpeakingCount >= 1 || writingCount >= 1 || simCount >= 1),
  };

  const stages: Array<{ id: FluencyStageId; label: string; requirement: string; metric: string }> = [
    {
      id: 1,
      label: 'Stage 1 · Sound & Script',
      requirement: 'Foundation (always open)',
      metric: `${stage1SoundIds.length}/${content.soundDrills.length} drills`,
    },
    {
      id: 2,
      label: 'Stage 2 · Pattern Building',
      requirement: 'Unlock: 1 sound drill OR 3 vocab learned',
      metric: `${masteredGrammarCount} grammar · ${learnedVocabCount} vocab`,
    },
    {
      id: 3,
      label: 'Stage 3 · Native Listening',
      requirement: 'Unlock: 2 grammar mastered OR 5 vocab learned',
      metric: `${completedListeningCount} audio sets`,
    },
    {
      id: 4,
      label: 'Stage 4 · 3s Reflex Speaking',
      requirement: 'Unlock: 1 listening set OR 4 grammar mastered',
      metric: `${stage4SpokenIds.length}/${content.stage4Prompts.length} challenges`,
    },
    {
      id: 5,
      label: 'Stage 5 · Exam & Campus Mastery',
      requirement: 'Unlock: 1 Stage-4 reflex + 1 speaking/writing/sim',
      metric: `${simCount} sims · ${writingCount} essays`,
    },
  ];

  const activeS4 = content.stage4Prompts[s4Idx] ?? content.stage4Prompts[0];

  return (
    <section className="world-panel p-5 sm:p-6 space-y-5">
      <div className="space-y-1">
        <div className="text-[11px] font-medium text-[var(--accent-primary)]">
          Zero-to-Pro Fluency Ladder · Performance-Gated Progression
        </div>
        <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-[var(--world-text)]">
          5 Progressive Stages from Sound Foundations to University Mastery
        </h2>
        <p className="text-xs text-[var(--world-text-muted)]">
          Stages unlock strictly from demonstrated work recorded in your local academy profile — never by simply clicking open lessons.
        </p>
      </div>

      {/* Stage Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {stages.map((st) => {
          const unlocked = stageUnlocked[st.id];
          const active = activeStage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveStage(st.id)}
              className={`rounded-xl border p-3 text-left space-y-1 transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                  : unlocked
                  ? 'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--accent-primary)]'
                  : 'border-dashed border-[var(--world-border)] bg-[var(--world-surface-soft)] opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-[var(--world-text)]">{st.label}</span>
                {unlocked ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[var(--world-text-soft)] shrink-0" />
                )}
              </div>
              <div className="font-mono text-[11px] text-[var(--accent-secondary)]">{st.metric}</div>
              <div className="text-[10px] text-[var(--world-text-soft)] leading-snug">{st.requirement}</div>
            </button>
          );
        })}
      </div>

      {/* Active Stage Workspace */}
      {!stageUnlocked[activeStage] && (
        <div className="rounded-xl border border-[var(--accent-brass)]/45 bg-[var(--accent-brass-soft)] p-3.5 text-xs text-[var(--world-text)]">
          <strong>Locked until threshold met:</strong> {stages.find((s) => s.id === activeStage)?.requirement}. You can preview the requirement below or complete the prior stage first.
        </div>
      )}

      {activeStage === 1 && (
        <div className="space-y-4">
          {content.soundDrills.map((drill) => {
            const done = stage1SoundIds.includes(drill.id);
            const picked = soundChoices[drill.id];
            const isChecked = Boolean(soundChecked[drill.id]);
            const isRight = isChecked && picked === drill.correctIndex;
            return (
              <article
                key={drill.id}
                className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 sm:p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-serif-display text-sm font-semibold text-[var(--world-text)] flex items-center gap-2">
                      {drill.title}
                      {done && <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)]" />}
                    </div>
                    <div className="font-mono text-xs text-[var(--accent-primary)] mt-0.5">
                      {drill.focusSymbol} · {drill.phoneticGuide}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => speakText(drill.audioSample, speechLang, 0.75)}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-[11px] font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
                    >
                      0.75× Slow
                    </button>
                    <button
                      type="button"
                      onClick={() => speakText(drill.audioSample, speechLang, 1.0)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Listen
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 text-[var(--world-text-muted)] leading-relaxed">
                  <strong className="text-[var(--world-text)]">Mouth position &amp; airflow:</strong>{' '}
                  {drill.mouthPosition}
                </div>

                <p className="font-medium text-[var(--world-text)]">{drill.contrastPrompt}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {drill.options.map((opt, oIdx) => {
                    const sel = picked === oIdx;
                    const rightOpt = isChecked && oIdx === drill.correctIndex;
                    const wrongOpt = isChecked && sel && oIdx !== drill.correctIndex;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isChecked}
                        onClick={() => setSoundChoices((prev) => ({ ...prev, [drill.id]: oIdx }))}
                        className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer disabled:cursor-default ${
                          rightOpt
                            ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--world-text)] font-medium'
                            : wrongOpt
                            ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--world-text)]'
                            : sel
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--world-text)] font-medium'
                            : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)]'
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
                    onClick={() => {
                      setSoundChecked((prev) => ({ ...prev, [drill.id]: true }));
                      onCompleteSoundDrill(drill, picked === drill.correctIndex, drill.options[picked] ?? '');
                    }}
                    className="world-btn-primary px-4 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-45 cursor-pointer"
                  >
                    Check Ear Training
                  </button>
                ) : (
                  <div className="flex items-start gap-2 text-[var(--world-text-muted)] leading-relaxed">
                    {isRight ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[var(--accent-rose)] shrink-0 mt-0.5" />
                    )}
                    <span>{drill.explanation}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {activeStage === 2 && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-5 space-y-3 text-xs">
          <h3 className="font-serif-display text-base font-semibold text-[var(--world-text)]">
            Stage 2 — Pattern Building (Think Without Word-for-Word Translation)
          </h3>
          <p className="text-[var(--world-text-muted)] leading-relaxed">
            Build sentence-ordering fluency directly inside Grammar &amp; Practice and lock high-frequency collocations inside Vocabulary Studio. Current progress: <strong className="text-[var(--world-text)]">{masteredGrammarCount} grammar structures mastered</strong> and <strong className="text-[var(--world-text)]">{learnedVocabCount} words learned</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateToTab('grammar')}
              className="world-btn-primary px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Open Grammar &amp; Sentence Builders
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab('dashboard')}
              className="px-4 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-xs font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              Open Vocabulary Studio
            </button>
          </div>
        </div>
      )}

      {activeStage === 3 && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-base font-semibold text-[var(--world-text)]">
                Stage 3 — Native-Speed Listening &amp; Ambient Noise Drill
              </h3>
              <p className="text-[var(--world-text-muted)]">
                Practice realistic campus distraction using optional browser-synthesized ambient cafe murmur (Web Audio API) alongside variable playback speeds.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleCafeNoise}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                noiseOn
                  ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                  : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)]'
              }`}
            >
              {noiseOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              {noiseOn ? 'Ambient Cafe Noise: ON' : 'Ambient Cafe Noise: OFF'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[var(--world-text-soft)] font-medium">Speed:</span>
            {([0.85, 1.0, 1.15] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setListenSpeed(spd)}
                className={`px-2.5 py-1 rounded-lg border font-mono cursor-pointer ${
                  listenSpeed === spd
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                    : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)]'
                }`}
              >
                {spd}×
              </button>
            ))}
            <button
              type="button"
              onClick={() => speakText(content.shadowingPhrases[2]?.text ?? '', speechLang, listenSpeed)}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer"
            >
              <Headphones className="w-3.5 h-3.5" /> Play Sample at {listenSpeed}×
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab('listening')}
              className="ml-auto px-3.5 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text)] font-medium hover:border-[var(--accent-primary)] cursor-pointer"
            >
              Open Full Listening Lab
            </button>
          </div>
          <p className="text-[11px] text-[var(--world-text-soft)]">
            Note: Playback uses browser speechSynthesis; ambient cafe murmur is synthesized locally via Web Audio API.
          </p>
        </div>
      )}

      {activeStage === 4 && activeS4 && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-[var(--accent-brass)]">
                Stage 4 · 3-Second Reflex Speaking · {activeS4.context}
              </div>
              <h3 className="font-serif-display text-base font-semibold text-[var(--world-text)]">
                Start Answering Before Translating in Your Head
              </h3>
            </div>
            <div className="flex gap-1.5">
              {content.stage4Prompts.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setS4Idx(i);
                    setS4Timer(null);
                    setS4Started(false);
                    setS4Text('');
                    setS4ShowModel(false);
                    setS4Rubric({});
                  }}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                    i === s4Idx
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                      : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)]'
                  }`}
                >
                  #{i + 1} {stage4SpokenIds.includes(p.id) ? '✓' : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-[var(--world-text)] flex-1 min-w-[200px]">
              {activeS4.question}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => speakText(activeS4.audioPrompt, speechLang, 1.0)}
                className="p-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text)] cursor-pointer"
                aria-label="Hear question"
              >
                <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setS4Started(true);
                  setS4Timer(3);
                }}
                className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold cursor-pointer"
              >
                {s4Timer !== null ? <Timer className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {s4Timer === null
                  ? 'Start 3s Countdown'
                  : s4Timer > 0
                  ? `Speak in ${s4Timer}s…`
                  : 'SPEAK NOW!'}
              </button>
              {s4Started && (
                <button
                  type="button"
                  onClick={() => {
                    setS4Timer(null);
                    setS4Started(false);
                  }}
                  className="p-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] cursor-pointer"
                  aria-label="Reset 3s timer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <textarea
            value={s4Text}
            onChange={(e) => setS4Text(e.target.value)}
            rows={2}
            placeholder="Say your answer aloud immediately when the countdown hits 0 — optionally transcribe your response here for review…"
            className="world-input w-full px-3 py-2 rounded-lg resize-y"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {activeS4.selfRubric.map((rule, i) => (
              <button
                key={rule}
                type="button"
                onClick={() => setS4Rubric((prev) => ({ ...prev, [i]: !prev[i] }))}
                className={`p-2.5 rounded-lg border text-left flex items-start gap-2 cursor-pointer ${
                  s4Rubric[i]
                    ? 'border-[var(--accent-sage)]/55 bg-[var(--accent-sage-soft)] text-[var(--world-text)]'
                    : 'border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text-muted)]'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${s4Rubric[i] ? 'text-[var(--accent-sage)]' : 'text-[var(--world-text-soft)]'}`} />
                <span>{rule}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setS4ShowModel((v) => !v)}
              className="text-xs font-medium text-[var(--accent-secondary)] hover:underline cursor-pointer"
            >
              {s4ShowModel ? 'Hide Model Answer' : 'Reveal Model Answer & Natural Phrases'}
            </button>
            <button
              type="button"
              onClick={() => onCompleteStage4(activeS4)}
              disabled={stage4SpokenIds.includes(activeS4.id)}
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold disabled:opacity-55 cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              {stage4SpokenIds.includes(activeS4.id) ? 'Reflex Logged' : 'Log Reflex Challenge Complete'}
            </button>
          </div>

          {s4ShowModel && (
            <div className="rounded-lg border border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)] p-3.5 space-y-1.5">
              <div className="font-semibold text-[var(--world-text)]">{activeS4.modelAnswer}</div>
              <div className="text-[11px] text-[var(--world-text-muted)]">
                Key expressions: {activeS4.naturalPhrases.join(' · ')}
              </div>
            </div>
          )}
        </div>
      )}

      {activeStage === 5 && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-5 space-y-3 text-xs">
          <h3 className="font-serif-display text-base font-semibold text-[var(--world-text)]">
            Stage 5 — University &amp; Exam Mastery
          </h3>
          <p className="text-[var(--world-text-muted)] leading-relaxed">
            Combine timed exam endurance, admissions interviews, live AI roleplay, and target-language immersion without translating. Logged so far: <strong className="text-[var(--world-text)]">{simCount} timed simulations · {completedSpeakingCount} speaking tasks · {writingCount} essays</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateToTab('simulation')}
              className="world-btn-primary px-4 py-2 rounded-lg font-semibold cursor-pointer"
            >
              Launch Timed Simulation
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab('roleplay')}
              className="px-4 py-2 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold cursor-pointer"
            >
              Open Campus Roleplay
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab('immersion')}
              className="px-4 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] text-[var(--world-text)] font-medium hover:border-[var(--accent-primary)] cursor-pointer"
            >
              Launch 10s Reflex Game
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
