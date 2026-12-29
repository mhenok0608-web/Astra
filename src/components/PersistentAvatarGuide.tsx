import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Feather,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  NavSectionKey,
  NavigationIntent,
  useFoundation,
} from '../context/FoundationContext';
import {
  AVATAR_CHARACTER_IDENTITY,
  AVATAR_EXPRESSION_LABELS,
  AvatarExpression,
  buildContextualGuideForPage,
} from '../data/avatarCharacterConfig';
import { AvatarCharacterStage } from './AvatarCharacterStage';
import { streamAstraMentorRequest } from '../utils/astraStreamClient';
import { AstraMarkdownContent } from './AstraMarkdownContent';
import { AstraAmbientSky } from './AstraAmbientSky';
import { useAstraVoice } from '../hooks/useAstraVoice';
import type { AstraAvatarSize } from '../types/foundation';
import type { AstraDepthMode } from '../types/astraMentor';
import {
  ASTRA_DEPTH_LABELS,
  buildAstraEvidenceSnapshot,
} from '../engine/astraMentorEngine';

/**
 * Unified Persistent Character Guide & Floating AI Companion Dock.
 * Preserves Astra's established visual identity, expressions, Essay Studio mentor card,
 * and floating dock while upgrading her quick replies with live Low/Medium/High mentoring,
 * voice interaction, and direct contextual actions.
 */
export function PersistentAvatarGuide() {
  const {
    data,
    progress,
    learningIntelligence,
    extracurricularWarnings,
    activeSection,
    activeUniversityContext,
    activeMentorContext,
    avatarCelebration,
    navigateTo,
    isAiHelpOpen,
    setAiHelpOpen,
    saveAstraAvatarSize,
  } = useFoundation();

  const avatarSize: AstraAvatarSize = data.settings.astraAvatarSize ?? 'normal';

  const [dockOpen, setDockOpen] = useState(false);
  const [depthMode, setDepthMode] = useState<AstraDepthMode>('medium');
  const [quickInput, setQuickInput] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [streamStatus, setStreamStatus] = useState('Understanding your question...');
  const [quickReply, setQuickReply] = useState<{
    text: string;
    challenge?: string;
    bullets?: string[];
    actionLabel?: string;
    actionSection?: NavSectionKey;
    actionIntent?: NavigationIntent;
    error?: string;
    retryQuestion?: string;
    retryMode?: AstraDepthMode;
  } | null>(null);
  const [justGreeted, setJustGreeted] = useState(true);
  const [speakingBurst, setSpeakingBurst] = useState(false);

  const speakTimerRef = useRef<number | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const voice = useAstraVoice();

  const hasMountedWaveRef = useRef(false);

  useEffect(() => {
    if (!hasMountedWaveRef.current) {
      hasMountedWaveRef.current = true;
      setJustGreeted(true);
      const timer = window.setTimeout(() => setJustGreeted(false), 4200);
      return () => window.clearTimeout(timer);
    }
    setQuickReply(null);
    if (activeSection === 'overview') {
      setJustGreeted(true);
      const timer = window.setTimeout(() => setJustGreeted(false), 3600);
      return () => window.clearTimeout(timer);
    }
    setJustGreeted(false);
  }, [activeSection]);

  useEffect(() => {
    return () => {
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
      }
      streamAbortRef.current?.abort();
    };
  }, []);

  const pageGuide = useMemo(
    () =>
      buildContextualGuideForPage(activeSection, {
        activities: data.activities,
        essays: data.essays,
        journals: data.journals,
        universities: data.universities,
        universityNotes: data.universityNotes,
        extracurriculars: data.extracurriculars,
        opportunities: data.opportunities,
        studentProfile: data.studentProfile,
        matrixCategories: data.settings.matrixCategories,
        progress,
        learningIntelligence,
        extracurricularWarnings,
        activeUniversityContext,
        activeMentorContext,
      }),
    [
      activeSection,
      data,
      progress,
      learningIntelligence,
      extracurricularWarnings,
      activeUniversityContext,
      activeMentorContext,
    ]
  );

  const [writingTick, setWritingTick] = useState(0);
  useEffect(() => {
    const onHw = () => setWritingTick((t) => t + 1);
    window.addEventListener('handwriting-history:updated', onHw);
    return () => window.removeEventListener('handwriting-history:updated', onHw);
  }, []);

  const evidenceSnapshot = useMemo(() => {
    void writingTick;
    return buildAstraEvidenceSnapshot({
      data,
      progress,
      learningReport: learningIntelligence,
      activeSection,
      activeUniversityContext,
      vaultDocuments: [],
      blackNotebook: [],
      retentionRecords: [],
    });
  }, [data, progress, learningIntelligence, activeSection, activeUniversityContext, writingTick]);

  const currentExpression: AvatarExpression = useMemo(() => {
    if (sending) return 'thinking';
    if (voice.isListening || inputFocused || quickInput.trim().length > 0) return 'listening';
    if (voice.isSpeaking || speakingBurst) return 'speaking';
    if (avatarCelebration) return 'celebrating';
    if (justGreeted) return 'waving';
    if (progress.totalVerifiedActivities >= 10) return 'celebrating';
    if (learningIntelligence.conceptsNeedingRevision.length > 0) return 'encouraging';
    return pageGuide.defaultExpression;
  }, [
    sending,
    voice.isListening,
    voice.isSpeaking,
    inputFocused,
    quickInput,
    speakingBurst,
    avatarCelebration,
    justGreeted,
    progress.totalVerifiedActivities,
    learningIntelligence.conceptsNeedingRevision.length,
    pageGuide.defaultExpression,
  ]);

  const groundedSpeech = quickReply ? quickReply.text : pageGuide.greeting;

  const handleQuickAsk = async (rawQuestion: string, modeOverride?: AstraDepthMode) => {
    const q = rawQuestion.trim();
    if (!q || sending) return;

    // Never auto-switch or downgrade the learner's selected mode
    const chosenMode = modeOverride ?? depthMode;

    streamAbortRef.current?.abort();
    const abortCtrl = new AbortController();
    streamAbortRef.current = abortCtrl;

    setSending(true);
    setStreamStatus('Understanding your question...');
    setQuickInput('');

    const lower = q.toLowerCase();
    let fallbackAction: {
      actionLabel?: string;
      actionSection?: NavSectionKey;
      actionIntent?: NavigationIntent;
    } = {};

    if (lower.includes('business') || lower.includes('startup') || lower.includes('internship')) {
      fallbackAction = {
        actionLabel: 'Open Business Academy',
        actionSection: 'business_academy',
        actionIntent: { businessPathwayId: 'foundations', businessTab: 'lessons' },
      };
    } else if (lower.includes('essay') || lower.includes('personal statement')) {
      fallbackAction = { actionLabel: 'Open Essay Studio', actionSection: 'essay_studio' };
    } else if (lower.includes('university') || lower.includes('admissions') || lower.includes('college')) {
      fallbackAction = {
        actionLabel: 'Research This University',
        actionSection: 'university_explorer',
        actionIntent: { universityTab: 'level1' },
      };
    } else if (lower.includes('journal') || lower.includes('ebook') || lower.includes('pdf')) {
      fallbackAction = {
        actionLabel: 'View My Journal',
        actionSection: 'journals_library',
        actionIntent: { journalViewMode: 'central' },
      };
    } else if (lower.includes('focus') || lower.includes('timer') || lower.includes('matrix')) {
      fallbackAction = {
        actionLabel: 'Open Focus Timer',
        actionSection: 'focus_matrix',
        actionIntent: { focusAnchor: 'timer' },
      };
    }

    setQuickReply({
      text: '',
      ...fallbackAction,
    });

    try {
      await streamAstraMentorRequest(
        {
          message: q,
          depthMode: chosenMode,
          autoMode: false,
          preferredMethod: chosenMode === 'low' ? 'basics' : 'analogy',
          evidenceSnapshot,
          activeSection,
          persistConversation: false,
        },
        {
          onStatus: (st) => {
            setStreamStatus(st.message);
          },
          onDelta: (_delta, accumulated) => {
            setQuickReply({
              text: accumulated,
              ...fallbackAction,
            });
          },
          onComplete: (payload) => {
            setQuickReply({
              text: payload.replyText,
              challenge: payload.recommendedChallenge,
              ...fallbackAction,
            });
          },
          onError: (err) => {
            setQuickReply((prev) => ({
              text: prev?.text ?? '',
              error: err.message,
              retryQuestion: q,
              retryMode: chosenMode,
              ...fallbackAction,
            }));
          },
        },
        { signal: abortCtrl.signal, timeoutMs: 300_000, maxRetriesBeforeFirstToken: 1 }
      );
    } finally {
      if (streamAbortRef.current === abortCtrl) {
        streamAbortRef.current = null;
      }
      setSending(false);
      setSpeakingBurst(true);
      if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = window.setTimeout(() => setSpeakingBurst(false), 3200);
    }
  };

  const handleNavigate = (section: NavSectionKey, intent?: NavigationIntent) => {
    navigateTo(section, intent);
    setDockOpen(false);
  };

  const handleOpenAstraTab = (tab: 'checklist' | 'mentor' | 'black_notebook') => {
    setDockOpen(false);
    setAiHelpOpen(true);
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('astra:select-tab', { detail: tab }));
    }, 0);
  };

  if (isAiHelpOpen) {
    return null;
  }

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-40 flex flex-col items-end gap-2 max-w-[calc(100vw-1.5rem)] max-h-[calc(100svh-1.5rem)]">
      {/* Expandable Companion Popover */}
      {dockOpen && (
        <div
          role="dialog"
          aria-label={`${AVATAR_CHARACTER_IDENTITY.name} Adaptive AI Mentor`}
          className="relative w-[355px] sm:w-[395px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100svh-7.5rem)] flex flex-col rounded-2xl astra-room-shell border border-[var(--world-border-strong)] shadow-2xl overflow-hidden motion-modal-enter"
        >
          <AstraAmbientSky compact />
          {/* Cozy Anime-Library Header with Prominent Circular Astra Portrait */}
          <div className="relative z-10 px-4 py-4 border-b astra-glass-header flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <AvatarCharacterStage expression={currentExpression} size="dock-md" enableFloat={false} />
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-serif-display text-base font-semibold world-text">
                    {AVATAR_CHARACTER_IDENTITY.name}
                  </span>
                  <span className="text-[11px] font-medium world-text-muted">
                    · {AVATAR_EXPRESSION_LABELS[currentExpression]}
                  </span>
                </div>
                <p className="text-[11px] world-text-muted truncate">{pageGuide.pageRole}</p>
                <p className="text-[10px] world-text-soft">
                  Curious tutor, guide &amp; study partner
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {voice.isSpeaking ? (
                <button
                  type="button"
                  onClick={voice.stopSpeaking}
                  className="world-btn-soft p-1.5 rounded-lg"
                  title="Stop Astra voice"
                >
                  <VolumeX className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void voice.speakText(groundedSpeech)}
                  className="world-btn-soft p-1.5 rounded-lg"
                  title="Listen to Astra"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => handleOpenAstraTab('mentor')}
                className="world-btn-soft px-2 py-1 text-[10px] font-medium rounded-lg cursor-pointer"
                title="Open Full Astra Study Room"
              >
                Full Studio
              </button>
              <button
                type="button"
                onClick={() => {
                  voice.stopListening();
                  voice.stopSpeaking();
                  setDockOpen(false);
                }}
                className="world-btn-soft p-1.5 rounded-lg"
                aria-label="Minimize companion"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Depth Mode & Avatar Size Controls */}
          <div className="relative z-10 px-4 py-2 border-b astra-glass-bar flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] world-text-muted">Strength:</span>
              <div className="flex items-center gap-1">
                {(['low', 'medium', 'high'] as AstraDepthMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDepthMode(mode)}
                    title={`${ASTRA_DEPTH_LABELS[mode].personality}: ${ASTRA_DEPTH_LABELS[mode].description}`}
                    className={`px-2 py-0.5 text-[10px] rounded-md border transition-colors cursor-pointer ${
                      depthMode === mode
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-transparent font-semibold'
                        : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] world-text-muted'
                    }`}
                  >
                    {ASTRA_DEPTH_LABELS[mode].short}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5" role="group" aria-label="Astra avatar size">
              <span className="text-[11px] world-text-muted">Avatar size:</span>
              <div className="flex items-center gap-0.5">
                {(
                  [
                    { id: 'small', label: 'Small' },
                    { id: 'medium', label: 'Medium' },
                    { id: 'normal', label: 'Normal' },
                  ] as { id: AstraAvatarSize; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={avatarSize === opt.id}
                    onClick={() => void saveAstraAvatarSize(opt.id)}
                    className={`px-2 py-0.5 text-[10px] rounded-md border transition-colors cursor-pointer ${
                      avatarSize === opt.id
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-transparent font-semibold'
                        : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] world-text-muted hover:text-[var(--world-text)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Grounded Speech Bubble */}
          <div className="relative z-10 p-4 space-y-3 flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
            <div className="astra-glass-panel rounded-xl p-3 text-xs leading-relaxed world-text space-y-2">
              {sending && !quickReply?.text ? (
                <div className="flex items-center gap-2.5 world-text-muted py-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-primary)] shrink-0" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[11px] font-medium world-text">{streamStatus}</p>
                    <p className="text-[10px] world-text-soft">
                      {ASTRA_DEPTH_LABELS[depthMode].label} · {ASTRA_DEPTH_LABELS[depthMode].personality}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {groundedSpeech && (
                    <AstraMarkdownContent
                      content={groundedSpeech}
                      isStreaming={sending && Boolean(quickReply?.text)}
                    />
                  )}
                  {quickReply?.error && (
                    <div className="rounded-lg border border-rose-500/40 bg-rose-500/12 px-2.5 py-2 text-[11px] text-rose-700 dark:text-rose-300 space-y-2">
                      <p>{quickReply.error}</p>
                      {quickReply.retryQuestion && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickAsk(
                              quickReply.retryQuestion!,
                              quickReply.retryMode ?? depthMode
                            )
                          }
                          className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold rounded-md cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>
                            Retry in {ASTRA_DEPTH_LABELS[quickReply.retryMode ?? depthMode].label}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                  {quickReply?.bullets && quickReply.bullets.length > 0 && (
                    <ul className="list-disc pl-4 space-y-1 text-[11px] world-text-muted">
                      {quickReply.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                  {quickReply?.challenge && (
                    <p className="text-[11px] world-text-muted pt-1 border-t border-[var(--world-border)]">
                      <strong className="world-text">Small Challenge:</strong> {quickReply.challenge}
                    </p>
                  )}
                </>
              )}
              {quickReply?.actionSection && quickReply.actionLabel && (
                <button
                  type="button"
                  onClick={() =>
                    handleNavigate(quickReply.actionSection!, quickReply.actionIntent)
                  }
                  className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] rounded-lg"
                >
                  <span>{quickReply.actionLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Page-Aware Contextual Tips (Preserves all established page guide tips!) */}
            <div className="space-y-1">
              {pageGuide.tips.slice(0, 3).map((tip) => (
                <button
                  key={tip.id}
                  type="button"
                  onClick={() =>
                    setQuickReply({
                      text: tip.responseText,
                      bullets: tip.bullets,
                      actionLabel: tip.action?.label,
                      actionSection: tip.action?.section,
                      actionIntent: tip.action?.intent,
                    })
                  }
                  className="w-full text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)] world-text-muted hover:text-[var(--world-text)] hover:border-[var(--world-border-strong)] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="truncate">{tip.label}</span>
                  <ChevronRight className="w-3 h-3 shrink-0 opacity-60" />
                </button>
              ))}
            </div>
          </div>

          {/* Quick Ask Input with Voice Mic */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleQuickAsk(quickInput);
            }}
            className="relative z-10 px-3 py-2.5 border-t astra-glass-bar flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => {
                if (voice.isListening) {
                  voice.stopListening();
                } else {
                  voice.startListening((t) => setQuickInput(t));
                }
              }}
              className={`p-2 rounded-lg border cursor-pointer ${
                voice.isListening
                  ? 'bg-rose-500 text-white border-transparent'
                  : 'world-btn-soft border-[var(--world-border)]'
              }`}
              aria-label="Voice input for Astra"
            >
              {voice.isListening ? (
                <MicOff className="w-3.5 h-3.5" />
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="text"
              value={quickInput}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder={`Ask ${AVATAR_CHARACTER_IDENTITY.name} (${ASTRA_DEPTH_LABELS[depthMode].short})...`}
              className="world-input flex-1 px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={sending || !quickInput.trim()}
              className="world-btn-primary p-2 rounded-lg disabled:opacity-45"
              aria-label={`Ask ${AVATAR_CHARACTER_IDENTITY.name}`}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Persistent Circular Astra Icon — Present Across All Pages */}
      <div className="flex items-center gap-3">
        {!dockOpen && (
          <button
            type="button"
            onClick={() => setDockOpen(true)}
            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full astra-dock-glass hover:border-[var(--accent-primary)] hover:-translate-y-0.5 transition-all cursor-pointer max-w-[265px]"
          >
            <span className="text-[11px] world-text truncate">
              <strong className="font-semibold text-[var(--accent-primary)]">
                {AVATAR_CHARACTER_IDENTITY.name}:
              </strong>{' '}
              {pageGuide.summaryLine}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          aria-label={`Open ${AVATAR_CHARACTER_IDENTITY.name} Personal AI Mentor`}
          className="group relative rounded-full p-1 transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] focus-visible:outline-offset-4 cursor-pointer"
        >
          <AvatarCharacterStage
            expression={currentExpression}
            size={
              avatarSize === 'small'
                ? 'dock-sm'
                : avatarSize === 'medium'
                ? 'dock-md'
                : 'dock-lg'
            }
          />
        </button>
      </div>
    </div>
  );
}

/**
 * Embedded Essay Studio Writing Mentor Card using the EXACT SAME Astra Character Presenter.
 * Preserves the zero-prop call site in EssayStudioView.tsx with live essay-studio guidance.
 */
export function EssayStudioMentorCard() {
  const {
    data,
    progress,
    learningIntelligence,
    extracurricularWarnings,
    activeUniversityContext,
    activeMentorContext,
    setAiHelpOpen,
    navigateTo,
  } = useFoundation();

  const [tipIndex, setTipIndex] = useState(0);

  const essayGuide = useMemo(
    () =>
      buildContextualGuideForPage('essay_studio', {
        activities: data.activities,
        essays: data.essays,
        journals: data.journals,
        universities: data.universities,
        universityNotes: data.universityNotes,
        extracurriculars: data.extracurriculars,
        opportunities: data.opportunities,
        studentProfile: data.studentProfile,
        matrixCategories: data.settings.matrixCategories,
        progress,
        learningIntelligence,
        extracurricularWarnings,
        activeUniversityContext,
        activeMentorContext,
      }),
    [
      data,
      progress,
      learningIntelligence,
      extracurricularWarnings,
      activeUniversityContext,
      activeMentorContext,
    ]
  );

  const currentTip = essayGuide.tips[tipIndex % Math.max(1, essayGuide.tips.length)];
  const expression: AvatarExpression = currentTip?.expression ?? essayGuide.defaultExpression;

  return (
    <div className="relative astra-room-shell rounded-2xl border border-[var(--world-border-strong)] p-0 overflow-hidden shadow-lg">
      <AstraAmbientSky compact />
      <div className="relative z-10 astra-glass-header px-4 py-3.5 border-b flex items-center gap-3.5">
        <AvatarCharacterStage expression={expression} size="dock-md" enableFloat={false} />
        <div className="min-w-0 space-y-0.5">
          <p className="font-serif-display text-sm font-semibold world-text truncate">
            {AVATAR_CHARACTER_IDENTITY.name} · Writing Coach
          </p>
          <p className="text-[11px] world-text-muted truncate">
            {AVATAR_EXPRESSION_LABELS[expression]} · {essayGuide.summaryLine}
          </p>
        </div>
      </div>

      <div className="relative z-10 p-4 space-y-3">

      <p className="text-xs world-text leading-relaxed">{essayGuide.greeting}</p>

      {currentTip && (
        <div className="astra-glass-panel rounded-xl p-3 space-y-1.5 text-[11px] world-text-muted">
          <div className="flex items-center justify-between gap-2">
            <strong className="world-text">{currentTip.label}</strong>
            <button
              type="button"
              onClick={() => setTipIndex((i) => (i + 1) % essayGuide.tips.length)}
              className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              Next tip
            </button>
          </div>
          <p>{currentTip.responseText}</p>
          {currentTip.bullets[0] && <p className="world-text">• {currentTip.bullets[0]}</p>}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAiHelpOpen(true)}
          className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] rounded-lg"
        >
          <Feather className="w-3 h-3" />
          Coach Draft with {AVATAR_CHARACTER_IDENTITY.name}
        </button>
        {currentTip?.action && (
          <button
            type="button"
            onClick={() => navigateTo(currentTip.action!.section, currentTip.action!.intent)}
            className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] rounded-lg"
          >
            {currentTip.action.label}
          </button>
        )}
      </div>
      </div>
    </div>
  );
}
