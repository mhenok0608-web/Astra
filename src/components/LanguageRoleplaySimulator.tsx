import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  LangDashId,
  RoleplayCategory,
  RoleplayNativeUpgrade,
  RoleplaySessionRecord,
  RoleplayTurn,
  Wave6RoleplayScenario,
} from '../types/languageDashboard';
import { getWave6Content } from '../data/langWave6Content';
import { speakText, stopBrowserSpeech } from '../utils/browserSpeech';
import { safeFetchJson } from '../utils/safeApiClient';

interface LanguageRoleplaySimulatorProps {
  langId: LangDashId;
  examLabel: string;
  levelLabel: string;
  speechLang: string;
  sessions: RoleplaySessionRecord[];
  onSaveSession: (session: RoleplaySessionRecord) => void;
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

const CATEGORY_META: Record<RoleplayCategory, string> = {
  survival: 'A. Everyday Survival',
  campus: 'B. Campus & Academic',
  professional: 'C. Professional',
};

export const LanguageRoleplaySimulator: React.FC<LanguageRoleplaySimulatorProps> = ({
  langId,
  examLabel,
  levelLabel,
  speechLang,
  sessions,
  onSaveSession,
}) => {
  const content = useMemo(() => getWave6Content(langId), [langId]);
  const [category, setCategory] = useState<RoleplayCategory>('campus');
  const scenarios = useMemo(
    () => content.roleplayScenarios.filter((s) => s.category === category),
    [content.roleplayScenarios, category]
  );

  const [activeScenarioId, setActiveScenarioId] = useState<string>(scenarios[0]?.id ?? '');
  const activeScenario: Wave6RoleplayScenario | undefined = useMemo(
    () =>
      content.roleplayScenarios.find((s) => s.id === activeScenarioId) ??
      scenarios[0] ??
      content.roleplayScenarios[0],
    [content.roleplayScenarios, activeScenarioId, scenarios]
  );

  const [turns, setTurns] = useState<RoleplayTurn[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [expandedUpgrades, setExpandedUpgrades] = useState<Record<string, boolean>>({});
  const [listeningMic, setListeningMic] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const recRef = useRef<SpeechRecLike | null>(null);

  // Restore saved conversation for active scenario when switching language or scenario
  useEffect(() => {
    if (!activeScenario) return;
    const saved = sessions.find((s) => s.scenarioId === activeScenario.id);
    if (saved && saved.turns.length > 0) {
      setTurns(saved.turns);
    } else {
      setTurns([
        {
          id: `open_${activeScenario.id}`,
          role: 'character',
          text: activeScenario.openingLine,
          at: new Date().toISOString(),
        },
      ]);
    }
    setApiError(null);
    setInput('');
    stopBrowserSpeech();
  }, [activeScenario?.id, langId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore stop errors
      }
      stopBrowserSpeech();
    };
  }, []);

  if (!activeScenario) return null;

  const toggleVoiceInput = () => {
    if (listeningMic) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListeningMic(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNote('Live browser speech dictation is unavailable here — type your reply below instead.');
      return;
    }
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
        const joined = speechLang.startsWith('zh') ? parts.join('') : parts.join(' ');
        setInput(joined.trim());
      };
      rec.onerror = () => {
        setListeningMic(false);
        setMicNote('Voice dictation stopped or unavailable — type your message directly below.');
      };
      rec.onend = () => setListeningMic(false);
      rec.start();
      recRef.current = rec;
      setListeningMic(true);
      setMicNote(`Listening in ${speechLang}… speak naturally.`);
    } catch {
      setMicNote('Microphone access failed — continue smoothly using the text box below.');
    }
  };

  const handleResetScenario = () => {
    const fresh: RoleplayTurn[] = [
      {
        id: `open_${activeScenario.id}_${Date.now()}`,
        role: 'character',
        text: activeScenario.openingLine,
        at: new Date().toISOString(),
      },
    ];
    setTurns(fresh);
    setApiError(null);
    onSaveSession({
      id: `rp_${activeScenario.id}`,
      scenarioId: activeScenario.id,
      scenarioTitle: activeScenario.title,
      updatedAt: new Date().toISOString(),
      turns: fresh,
    });
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setApiError(null);

    const userTurn: RoleplayTurn = {
      id: `u_${Date.now()}`,
      role: 'learner',
      text,
      at: new Date().toISOString(),
    };
    const nextTurnsWithUser = [...turns, userTurn];
    setTurns(nextTurnsWithUser);
    setInput('');

    try {
      const res = await safeFetchJson<{
        reply?: string;
        nativeUpgrade?: RoleplayNativeUpgrade;
      }>(
        '/api/language/roleplay',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: examLabel,
            levelLabel,
            characterName: activeScenario.characterName,
            characterRole: activeScenario.characterRole,
            setting: activeScenario.setting,
            scenarioTitle: activeScenario.title,
            userMessage: text,
            history: nextTurnsWithUser.slice(-8).map((t) => ({ role: t.role, text: t.text })),
          }),
        },
        { timeoutMs: 32000, maxRetries: 0, serviceLabel: 'AI Roleplay Simulator' }
      );

      if (res.ok && res.data?.reply) {
        const charTurn: RoleplayTurn = {
          id: `c_${Date.now()}`,
          role: 'character',
          text: res.data.reply,
          at: new Date().toISOString(),
          nativeUpgrade: res.data.nativeUpgrade,
          source: 'ai',
        };
        const updated = [...nextTurnsWithUser, charTurn];
        setTurns(updated);
        setExpandedUpgrades((prev) => ({ ...prev, [charTurn.id]: true }));
        onSaveSession({
          id: `rp_${activeScenario.id}`,
          scenarioId: activeScenario.id,
          scenarioTitle: activeScenario.title,
          updatedAt: new Date().toISOString(),
          turns: updated,
        });
      } else {
        setApiError(
          res.error ||
            'Live AI roleplay is temporarily unavailable. Your message was saved locally — retry when the server is reachable.'
        );
      }
    } catch {
      setApiError(
        'Could not reach the AI roleplay endpoint. Check server connection and retry (no fake AI reply was invented).'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* LEFT — Scenario Picker (A / B / C) */}
      <aside className="xl:col-span-4 world-panel p-5 space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-primary)]">
            <MessageSquare className="w-3.5 h-3.5" /> Real-Life &amp; Campus Roleplay
          </div>
          <h2 className="font-serif-display text-lg font-semibold text-[var(--world-text)]">
            Choose a Scenario
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['survival', 'campus', 'professional'] as RoleplayCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                const first = content.roleplayScenarios.find((s) => s.category === cat);
                if (first) setActiveScenarioId(first.id);
              }}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                category === cat
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)]'
              }`}
            >
              {CATEGORY_META[cat]}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {scenarios.map((sc) => {
            const active = sc.id === activeScenario.id;
            const hasHistory = sessions.some((s) => s.scenarioId === sc.id && s.turns.length > 1);
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setActiveScenarioId(sc.id)}
                className={`w-full rounded-xl border p-3.5 text-left space-y-1 cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                    : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--accent-primary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--world-text)]">{sc.title}</span>
                  {hasHistory && (
                    <span className="text-[10px] font-mono text-[var(--accent-sage)]">Saved</span>
                  )}
                </div>
                <div className="text-[11px] text-[var(--world-text-muted)]">
                  {sc.characterName} · {sc.characterRole}
                </div>
                <div className="text-[10px] text-[var(--accent-secondary)] font-medium">
                  {sc.difficulty}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* RIGHT — Live Back-and-Forth Conversation + Collapsible Native Upgrade */}
      <section className="xl:col-span-8 world-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--world-border)]">
          <div className="space-y-0.5">
            <div className="text-[11px] font-medium text-[var(--accent-secondary)]">
              {activeScenario.characterName} ({activeScenario.characterRole}) · {activeScenario.difficulty}
            </div>
            <h3 className="font-serif-display text-lg font-semibold text-[var(--world-text)]">
              {activeScenario.title}
            </h3>
            <p className="text-xs text-[var(--world-text-muted)]">{activeScenario.setting}</p>
          </div>
          <button
            type="button"
            onClick={handleResetScenario}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-xs text-[var(--world-text-muted)] hover:text-[var(--world-text)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Chat
          </button>
        </div>

        {/* Helpful vocabulary chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-[var(--world-text-soft)] font-medium">Useful phrases:</span>
          {activeScenario.keyVocab.map((kw) => (
            <button
              key={kw}
              type="button"
              onClick={() => setInput((prev) => (prev ? `${prev} ${kw}` : kw))}
              className="px-2 py-1 rounded-md border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              + {kw}
            </button>
          ))}
        </div>

        {/* Transcript */}
        <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
          {turns.map((turn) => {
            const isLearner = turn.role === 'learner';
            const upgradeOpen = Boolean(expandedUpgrades[turn.id]);
            return (
              <div key={turn.id} className={`space-y-2 ${isLearner ? 'pl-6 sm:pl-14' : 'pr-6 sm:pr-14'}`}>
                <div
                  className={`rounded-xl border p-3.5 text-xs sm:text-sm space-y-2 ${
                    isLearner
                      ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary-soft)] text-[var(--world-text)]'
                      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--world-text-soft)]">
                    <span>{isLearner ? 'You' : activeScenario.characterName}</span>
                    {!isLearner && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => speakText(turn.text, speechLang, 0.75)}
                          className="text-[10px] px-1.5 py-0.5 rounded border border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--accent-primary)] cursor-pointer"
                        >
                          0.75×
                        </button>
                        <button
                          type="button"
                          onClick={() => speakText(turn.text, speechLang, 1.0)}
                          className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--accent-primary)] cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3 text-[var(--accent-primary)]" /> Play
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="leading-relaxed">{turn.text}</p>
                </div>

                {/* Collapsible 6-point Native Upgrade Coaching Card */}
                {turn.nativeUpgrade && (
                  <div className="rounded-xl border border-[var(--accent-sage)]/40 bg-[var(--world-surface)] overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUpgrades((prev) => ({ ...prev, [turn.id]: !prev[turn.id] }))
                      }
                      className="w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left bg-[var(--accent-sage-soft)] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-sage)]">
                        <Sparkles className="w-3.5 h-3.5" /> Native Upgrade (6-Point Coaching)
                      </span>
                      {upgradeOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                      )}
                    </button>
                    {upgradeOpen && (
                      <div className="p-3.5 space-y-2 text-[var(--world-text-muted)] leading-relaxed">
                        <div>
                          <strong className="text-[var(--world-text)]">1. Your sentence:</strong>{' '}
                          {turn.nativeUpgrade.original}
                        </div>
                        <div>
                          <strong className="text-[var(--accent-sage)]">2. Natural native alternative:</strong>{' '}
                          <span className="text-[var(--world-text)] font-medium">
                            {turn.nativeUpgrade.naturalNative}
                          </span>
                        </div>
                        <div>
                          <strong className="text-[var(--world-text)]">3. Grammar &amp; vocab corrections:</strong>{' '}
                          {turn.nativeUpgrade.corrections}
                        </div>
                        <div>
                          <strong className="text-[var(--world-text)]">4. Why it sounds more natural:</strong>{' '}
                          {turn.nativeUpgrade.whyMoreNatural}
                        </div>
                        <div>
                          <strong className="text-[var(--accent-secondary)]">5. Idioms &amp; cultural context:</strong>{' '}
                          {turn.nativeUpgrade.idiomsAndCulture}
                        </div>
                        <div>
                          <strong className="text-[var(--accent-primary)]">6. Formal vs. informal:</strong>{' '}
                          {turn.nativeUpgrade.formalVsInformal}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Starter Hints */}
        <div className="flex flex-wrap gap-1.5">
          {activeScenario.starterHints.map((hint) => (
            <button
              key={hint}
              type="button"
              onClick={() => setInput(hint)}
              className="px-2.5 py-1 rounded-lg border border-dashed border-[var(--world-border)] text-[11px] text-[var(--world-text-muted)] hover:border-[var(--accent-secondary)] hover:text-[var(--world-text)] cursor-pointer"
            >
              Try: “{hint}”
            </button>
          ))}
        </div>

        {apiError && (
          <p className="text-xs text-[var(--accent-brass)] rounded-lg border border-[var(--accent-brass)]/45 bg-[var(--accent-brass-soft)] px-3 py-2">
            {apiError}
          </p>
        )}
        {micNote && <p className="text-[11px] text-[var(--world-text-soft)]">{micNote}</p>}

        {/* Composer */}
        <div className="flex items-end gap-2 pt-2 border-t border-[var(--world-border)]">
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`p-2.5 rounded-xl border shrink-0 cursor-pointer ${
              listeningMic
                ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] text-[var(--accent-rose)]'
                : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)]'
            }`}
            aria-label={listeningMic ? 'Stop voice dictation' : 'Speak reply'}
          >
            {listeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            rows={2}
            placeholder={`Reply to ${activeScenario.characterName} in ${examLabel}… (Enter to send)`}
            className="world-input flex-1 px-3.5 py-2 text-xs sm:text-sm rounded-xl resize-none"
          />
          <button
            type="button"
            disabled={sending || input.trim().length < 2}
            onClick={handleSend}
            className="world-btn-primary px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 shrink-0 cursor-pointer"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send
          </button>
        </div>

        <p className="text-[11px] text-[var(--world-text-soft)]">
          AI replies use live server evaluation. Audio playback uses browser speechSynthesis; voice input requires browser speech recognition support and falls back cleanly to typing.
        </p>
      </section>
    </div>
  );
};
