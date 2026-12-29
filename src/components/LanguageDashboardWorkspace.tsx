import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  Headphones,
  Info,
  Layers,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Mic,
  PenLine,
  PenTool,
  Target,
  Timer,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  DailyActivityKind,
  LangDashGrammarQuestion,
  LangDashListeningExercise,
  LangDashMistakeEntry,
  LangDashPack,
  LangDashPersistedV2,
  LangDashSimAttempt,
  LangDashSimItem,
  LangDashSpeakingPrompt,
  LangDashTab,
  LangDashVocabItem,
  LangDashWritingPrompt,
  NativeSpeakerMode,
  RoleplaySessionRecord,
  Wave6ImmersionItem,
  Wave6PersistedState,
  Wave6ReflexAttempt,
  Wave6ShadowingPhrase,
  Wave6SoundDrill,
  Wave6Stage4Prompt,
} from '../types/languageDashboard';
import { LanguageVocabCard } from './LanguageVocabCard';
import { LanguageWritingLab } from './LanguageWritingLab';
import {
  LanguageGrammarPracticeCard,
  LanguageListeningLabCard,
} from './LanguagePracticePanel';
import { LanguageSimulationPanel } from './LanguageSimulationPanel';
import { HandwritingScriptStudio } from './HandwritingScriptStudio';
import { openHandwritingStudio } from '../utils/handwritingStore';
import { LanguageMistakesPanel } from './LanguageMistakesPanel';
import { LanguageSpeakingLab } from './LanguageSpeakingLab';
import { LanguageUniversityMapper } from './LanguageUniversityMapper';
import { LanguageFluencyLadder } from './LanguageFluencyLadder';
import { LanguageRoleplaySimulator } from './LanguageRoleplaySimulator';
import { LanguageImmersionReflex } from './LanguageImmersionReflex';
import { useFoundation } from '../context/FoundationContext';
import { speakText, stopBrowserSpeech } from '../utils/browserSpeech';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  let streak = 0;
  const cursor = new Date();
  // Allow streak to continue if today has no activity yet but yesterday did
  const todayStr = cursor.toISOString().slice(0, 10);
  if (!set.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (!set.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function emptyWave6State(): Wave6PersistedState {
  return {
    targetUniversityIds: [],
    stage1SoundIds: [],
    stage4SpokenIds: [],
    stage3NoiseListeningIds: [],
    roleplaySessions: [],
    shadowingCompletedIds: [],
    shadowingWeakIds: [],
    shadowingSessionCount: 0,
    immersionEnabled: false,
    immersionCompletedIds: [],
    reflexAttempts: [],
  };
}

function emptyV2State(pack: LangDashPack): LangDashPersistedV2 {
  return {
    selectedLevelId: pack.levels[Math.min(2, pack.levels.length - 1)]?.id ?? pack.levels[0]?.id ?? '',
    learnedVocabIds: [],
    weakVocabIds: [],
    masteredGrammarIds: [],
    completedTaskIds: [],
    completedListeningIds: [],
    completedSpeakingIds: [],
    completedReadingIds: [],
    writingSubmissions: [],
    xpTotal: 0,
    streakDates: [],
    daily: { dateKey: todayKey(), completedIds: [], todayVocabIds: [], todayGrammarIds: [] },
    mistakes: [],
    simAttempts: [],
    srsSchedule: {},
    extraCounters: { c1: 0, c2: 0, c3: 0 },
    wave6: emptyWave6State(),
  };
}

function loadV2State(pack: LangDashPack): LangDashPersistedV2 {
  const base = emptyV2State(pack);
  try {
    const raw = window.localStorage.getItem(pack.storageKey);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const v2 = (parsed.dashboardV2 as Partial<LangDashPersistedV2> | undefined) ?? undefined;
    if (!v2) {
      // Non-destructively adopt existing level if compatible
      return base;
    }
    const validLevel = pack.levels.some((l) => l.id === v2.selectedLevelId);
    const tKey = todayKey();
    const dailyRec =
      v2.daily && v2.daily.dateKey === tKey && Array.isArray(v2.daily.completedIds)
        ? {
            dateKey: tKey,
            completedIds: v2.daily.completedIds,
            todayVocabIds: Array.isArray(v2.daily.todayVocabIds) ? v2.daily.todayVocabIds : [],
            todayGrammarIds: Array.isArray(v2.daily.todayGrammarIds) ? v2.daily.todayGrammarIds : [],
          }
        : { dateKey: tKey, completedIds: [], todayVocabIds: [], todayGrammarIds: [] };
    const rawW6 = v2.wave6 && typeof v2.wave6 === 'object' ? v2.wave6 : undefined;
    const wave6: Wave6PersistedState = {
      targetUniversityIds: Array.isArray(rawW6?.targetUniversityIds) ? rawW6.targetUniversityIds : [],
      stage1SoundIds: Array.isArray(rawW6?.stage1SoundIds) ? rawW6.stage1SoundIds : [],
      stage4SpokenIds: Array.isArray(rawW6?.stage4SpokenIds) ? rawW6.stage4SpokenIds : [],
      stage3NoiseListeningIds: Array.isArray(rawW6?.stage3NoiseListeningIds) ? rawW6.stage3NoiseListeningIds : [],
      roleplaySessions: Array.isArray(rawW6?.roleplaySessions) ? rawW6.roleplaySessions : [],
      shadowingCompletedIds: Array.isArray(rawW6?.shadowingCompletedIds) ? rawW6.shadowingCompletedIds : [],
      shadowingWeakIds: Array.isArray(rawW6?.shadowingWeakIds) ? rawW6.shadowingWeakIds : [],
      shadowingSessionCount: typeof rawW6?.shadowingSessionCount === 'number' ? rawW6.shadowingSessionCount : 0,
      immersionEnabled: Boolean(rawW6?.immersionEnabled),
      immersionCompletedIds: Array.isArray(rawW6?.immersionCompletedIds) ? rawW6.immersionCompletedIds : [],
      reflexAttempts: Array.isArray(rawW6?.reflexAttempts) ? rawW6.reflexAttempts : [],
    };
    return {
      selectedLevelId: validLevel && v2.selectedLevelId ? v2.selectedLevelId : base.selectedLevelId,
      learnedVocabIds: Array.isArray(v2.learnedVocabIds) ? v2.learnedVocabIds : [],
      weakVocabIds: Array.isArray(v2.weakVocabIds) ? v2.weakVocabIds : [],
      masteredGrammarIds: Array.isArray(v2.masteredGrammarIds) ? v2.masteredGrammarIds : [],
      completedTaskIds: Array.isArray(v2.completedTaskIds) ? v2.completedTaskIds : [],
      completedListeningIds: Array.isArray(v2.completedListeningIds) ? v2.completedListeningIds : [],
      completedSpeakingIds: Array.isArray(v2.completedSpeakingIds) ? v2.completedSpeakingIds : [],
      completedReadingIds: Array.isArray(v2.completedReadingIds) ? v2.completedReadingIds : [],
      writingSubmissions: Array.isArray(v2.writingSubmissions) ? v2.writingSubmissions : [],
      xpTotal: typeof v2.xpTotal === 'number' ? v2.xpTotal : 0,
      streakDates: Array.isArray(v2.streakDates) ? v2.streakDates : [],
      daily: dailyRec,
      mistakes: Array.isArray(v2.mistakes) ? v2.mistakes : [],
      simAttempts: Array.isArray(v2.simAttempts) ? v2.simAttempts : [],
      srsSchedule: v2.srsSchedule && typeof v2.srsSchedule === 'object' ? v2.srsSchedule : {},
      firstSimPct: typeof v2.firstSimPct === 'number' ? v2.firstSimPct : undefined,
      extraCounters: v2.extraCounters ?? { c1: 0, c2: 0, c3: 0 },
      wave6,
    };
  } catch {
    return base;
  }
}

function persistV2State(pack: LangDashPack, state: LangDashPersistedV2): void {
  try {
    const raw = window.localStorage.getItem(pack.storageKey);
    const existing = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    window.localStorage.setItem(
      pack.storageKey,
      JSON.stringify({
        ...existing,
        dashboardV2: state,
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

const DAILY_ACTIVITY_SPECS: Array<{
  kind: DailyActivityKind;
  title: string;
  desc: string;
  xp: number;
  ctaLabel: string;
}> = [
  { kind: 'focus', title: 'Language Focus of the Day', desc: 'Review today’s core grammar pattern & level tip', xp: 15, ctaLabel: 'Open' },
  { kind: 'vocab', title: 'Vocabulary of the Day — 5 New Words', desc: 'Study definitions, audio, and mark learned', xp: 25, ctaLabel: 'Study' },
  { kind: 'listening', title: 'Listening of the Day', desc: 'Complete one audio check at normal or 0.75× speed', xp: 25, ctaLabel: 'Listen' },
  { kind: 'writing', title: 'Writing of the Day', desc: 'Draft and submit one Visual Writing Lab response', xp: 35, ctaLabel: 'Write' },
  { kind: 'grammar', title: 'Grammar Practice — 5 Exercises', desc: 'Check answers with hints and distractor notes', xp: 30, ctaLabel: 'Practice' },
  { kind: 'flashcards', title: 'Reviewing Flashcards (Spaced Repetition)', desc: 'Test recall using the inline 4-option Meaning Quiz', xp: 20, ctaLabel: 'Review' },
  { kind: 'mistakes', title: 'Reviewing Mistakes', desc: 'Resolve previously missed items in Weak Points Deck', xp: 25, ctaLabel: 'Fix' },
  { kind: 'mini_test', title: 'Timed Mini-Test', desc: 'Finish one short exam simulation under the clock', xp: 50, ctaLabel: 'Start' },
];

export const LanguageDashboardWorkspace: React.FC<{ pack: LangDashPack }> = ({ pack }) => {
  const { setActiveMentorContext } = useFoundation();
  const [state, setState] = useState<LangDashPersistedV2>(() => loadV2State(pack));
  const [activeTab, setActiveTab] = useState<LangDashTab>('dashboard');
  const [lettersOpen, setLettersOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [nativeMode, setNativeMode] = useState<'all' | NativeSpeakerMode>('all');
  const [focusVocabId, setFocusVocabId] = useState<string | null>(null);

  const vocabRef = useRef<HTMLDivElement | null>(null);
  const writingRef = useRef<HTMLDivElement | null>(null);
  const grammarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setState(loadV2State(pack));
    setActiveTab('dashboard');
    setLettersOpen(false);
    setFocusOpen(false);
    setNativeMode('all');
    setFocusVocabId(null);
    stopBrowserSpeech();
  }, [pack]);

  useEffect(() => () => stopBrowserSpeech(), []);

  useEffect(() => {
    persistV2State(pack, state);
  }, [pack, state]);

  const activeLevel = useMemo(
    () => pack.levels.find((l) => l.id === state.selectedLevelId) ?? pack.levels[0],
    [pack.levels, state.selectedLevelId]
  );

  useEffect(() => {
    const domainMap = { det: 'DET', toefl: 'TOEFL', german: 'German', hsk: 'HSK' } as const;
    setActiveMentorContext({
      learningDomain: domainMap[pack.id],
      lessonTitle: `${pack.pageTitle} · ${activeLevel.shortLabel}`,
    });
  }, [pack.id, pack.pageTitle, activeLevel.shortLabel, setActiveMentorContext]);

  // Level-filtered items (with smart fallback to nearby items so every level always feels complete!)
  const levelVocab = useMemo(() => {
    const exact = pack.vocab.filter((v) => v.levelId === activeLevel.id);
    if (exact.length >= 2) return exact;
    const rest = pack.vocab.filter((v) => v.levelId !== activeLevel.id);
    return [...exact, ...rest.slice(0, Math.max(0, 3 - exact.length))];
  }, [pack.vocab, activeLevel.id]);

  const levelWriting = useMemo(() => {
    const exact = pack.writingPrompts.filter((w) => w.levelId === activeLevel.id);
    return exact.length > 0 ? exact : [pack.writingPrompts[0]];
  }, [pack.writingPrompts, activeLevel.id]);

  const levelGrammar = useMemo(() => {
    const exact = pack.grammarQuestions.filter((g) => g.levelId === activeLevel.id);
    const others = pack.grammarQuestions.filter((g) => g.levelId !== activeLevel.id);
    return [...exact, ...others];
  }, [pack.grammarQuestions, activeLevel.id]);

  const levelListening = useMemo(() => {
    const exact = pack.listeningExercises.filter((l) => l.levelId === activeLevel.id);
    const others = pack.listeningExercises.filter((l) => l.levelId !== activeLevel.id);
    return [...exact, ...others];
  }, [pack.listeningExercises, activeLevel.id]);

  const levelSpeaking = useMemo(() => {
    const all = pack.speakingPrompts ?? [];
    if (all.length === 0) return [];
    const exact = all.filter((s) => s.levelId === activeLevel.id);
    const others = all.filter((s) => s.levelId !== activeLevel.id);
    return [...exact, ...others];
  }, [pack.speakingPrompts, activeLevel.id]);

  // Helper to mark daily activity + add XP + record today's streak date
  const completeDailyActivity = (kind: DailyActivityKind, xpReward: number) => {
    const tKey = todayKey();
    setState((prev) => {
      const currentDaily =
        prev.daily.dateKey === tKey
          ? {
              ...prev.daily,
              todayVocabIds: prev.daily.todayVocabIds ?? [],
              todayGrammarIds: prev.daily.todayGrammarIds ?? [],
            }
          : { dateKey: tKey, completedIds: [], todayVocabIds: [], todayGrammarIds: [] };
      const alreadyDone = currentDaily.completedIds.includes(kind);
      const nextStreak = prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey];
      return {
        ...prev,
        xpTotal: alreadyDone ? prev.xpTotal : prev.xpTotal + xpReward,
        streakDates: nextStreak,
        daily: {
          ...currentDaily,
          completedIds: alreadyDone ? currentDaily.completedIds : [...currentDaily.completedIds, kind],
        },
      };
    });
  };

  const toggleDailyCheckbox = (kind: DailyActivityKind, xpReward: number) => {
    const tKey = todayKey();
    setState((prev) => {
      const currentDaily =
        prev.daily.dateKey === tKey
          ? {
              ...prev.daily,
              todayVocabIds: prev.daily.todayVocabIds ?? [],
              todayGrammarIds: prev.daily.todayGrammarIds ?? [],
            }
          : { dateKey: tKey, completedIds: [], todayVocabIds: [], todayGrammarIds: [] };
      const exists = currentDaily.completedIds.includes(kind);
      const nextIds = exists
        ? currentDaily.completedIds.filter((k) => k !== kind)
        : [...currentDaily.completedIds, kind];
      const nextStreak = !exists && !prev.streakDates.includes(tKey) ? [...prev.streakDates, tKey] : prev.streakDates;
      return {
        ...prev,
        xpTotal: exists ? Math.max(0, prev.xpTotal - xpReward) : prev.xpTotal + xpReward,
        streakDates: nextStreak,
        daily: { ...currentDaily, completedIds: nextIds },
      };
    });
  };

  const logMistake = (entry: Omit<LangDashMistakeEntry, 'id' | 'repeatCount' | 'resolved' | 'recordedAt'>) => {
    setState((prev) => {
      const existingIdx = prev.mistakes.findIndex(
        (m) => m.prompt === entry.prompt && m.category === entry.category
      );
      if (existingIdx >= 0) {
        const copy = [...prev.mistakes];
        copy[existingIdx] = {
          ...copy[existingIdx],
          userAnswer: entry.userAnswer,
          repeatCount: copy[existingIdx].repeatCount + 1,
          retestStreak: 0,
          resolved: false,
          recordedAt: new Date().toISOString(),
        };
        return { ...prev, mistakes: copy };
      }
      const nextItem: LangDashMistakeEntry = {
        ...entry,
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        repeatCount: 1,
        resolved: false,
        recordedAt: new Date().toISOString(),
      };
      return { ...prev, mistakes: [nextItem, ...prev.mistakes].slice(0, 120) };
    });
  };

  // Connect Handwriting & Script Studio mistakes straight into Weak Points Deck & Reviewing Mistakes of the Day
  useEffect(() => {
    if (pack.id !== 'hsk' && pack.id !== 'german') return;
    const expectedLang = pack.id === 'hsk' ? 'chinese' : 'german';
    const onHandwritingMistake = (e: Event) => {
      const ce = e as CustomEvent<{
        language: 'chinese' | 'german';
        mistake: {
          category: LangDashMistakeEntry['category'];
          prompt: string;
          wrongAnswer: string;
          correctAnswer: string;
          explanation: string;
          options?: string[];
        };
      }>;
      if (!ce.detail || ce.detail.language !== expectedLang) return;
      const m = ce.detail.mistake;
      logMistake({
        levelId: activeLevel.id,
        category: m.category || 'Writing',
        source: 'Handwriting & Script Studio',
        prompt: m.prompt,
        userAnswer: m.wrongAnswer,
        correctAnswer: m.correctAnswer,
        explanation: m.explanation,
        options: m.options,
      });
    };
    window.addEventListener('handwriting-mistake:logged', onHandwritingMistake);
    return () => window.removeEventListener('handwriting-mistake:logged', onHandwritingMistake);
  });

  const hasHandwritingStudio = pack.id === 'hsk' || pack.id === 'german';
  const handwritingLang = pack.id === 'hsk' ? 'chinese' : 'german';

  const handleMarkVocabLearned = (id: string) => {
    const tKey = todayKey();
    setState((prev) => {
      const currentDaily =
        prev.daily.dateKey === tKey
          ? {
              ...prev.daily,
              todayVocabIds: prev.daily.todayVocabIds ?? [],
              todayGrammarIds: prev.daily.todayGrammarIds ?? [],
            }
          : { dateKey: tKey, completedIds: [], todayVocabIds: [], todayGrammarIds: [] };
      const alreadyLearned = prev.learnedVocabIds.includes(id);
      const nextTodayVocab = currentDaily.todayVocabIds.includes(id)
        ? currentDaily.todayVocabIds
        : [...currentDaily.todayVocabIds, id];
      const goalHit = nextTodayVocab.length >= 5 && !currentDaily.completedIds.includes('vocab');
      const nextCompleted = goalHit ? [...currentDaily.completedIds, 'vocab' as DailyActivityKind] : currentDaily.completedIds;
      const xpGain = (alreadyLearned ? 0 : 10) + (goalHit ? 25 : 0);
      const nextStreak = prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey];
      const prevSrs = prev.srsSchedule?.[id];
      const isDueOrNew = !prevSrs || prevSrs.dueDate <= tKey;
      const nextSrsSchedule = isDueOrNew
        ? (() => {
            const nextInterval = !prevSrs
              ? 1
              : prevSrs.intervalDays === 1
              ? 3
              : prevSrs.intervalDays === 3
              ? 7
              : prevSrs.intervalDays === 7
              ? 14
              : 30;
            return {
              ...(prev.srsSchedule ?? {}),
              [id]: {
                dueDate: addDays(tKey, nextInterval),
                intervalDays: nextInterval,
                reviews: (prevSrs?.reviews ?? 0) + 1,
              },
            };
          })()
        : prev.srsSchedule ?? {};
      return {
        ...prev,
        learnedVocabIds: alreadyLearned ? prev.learnedVocabIds : [...prev.learnedVocabIds, id],
        srsSchedule: nextSrsSchedule,
        xpTotal: prev.xpTotal + xpGain,
        streakDates: nextStreak,
        daily: {
          ...currentDaily,
          completedIds: nextCompleted,
          todayVocabIds: nextTodayVocab,
        },
      };
    });
  };

  const handleToggleVocabWeak = (item: LangDashVocabItem) => {
    setState((prev) => {
      const exists = prev.weakVocabIds.includes(item.id);
      const nextWeak = exists
        ? prev.weakVocabIds.filter((i) => i !== item.id)
        : [...prev.weakVocabIds, item.id];
      if (exists) {
        return { ...prev, weakVocabIds: nextWeak };
      }
      const promptText = `What is the meaning of "${item.word}"?`;
      const existingIdx = prev.mistakes.findIndex(
        (m) => m.prompt === promptText && m.category === 'Vocabulary'
      );
      if (existingIdx >= 0) {
        const copy = [...prev.mistakes];
        copy[existingIdx] = {
          ...copy[existingIdx],
          resolved: false,
          retestStreak: 0,
          recordedAt: new Date().toISOString(),
        };
        return { ...prev, weakVocabIds: nextWeak, mistakes: copy };
      }
      const nextMistake: LangDashMistakeEntry = {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        levelId: item.levelId,
        category: 'Vocabulary',
        source: 'Vocabulary Studio',
        prompt: promptText,
        userAnswer: 'Saved for review',
        correctAnswer: item.quizOptions[item.quizCorrectIndex],
        explanation: item.usageNote,
        options: [...item.quizOptions],
        repeatCount: 1,
        retestStreak: 0,
        resolved: false,
        recordedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        weakVocabIds: nextWeak,
        mistakes: [nextMistake, ...prev.mistakes].slice(0, 120),
      };
    });
  };

  const handleVocabQuizMistake = (item: LangDashVocabItem, selectedAnswer: string) => {
    logMistake({
      levelId: item.levelId,
      category: 'Vocabulary',
      source: 'Vocabulary Meaning Quiz',
      prompt: `What is the meaning of "${item.word}"?`,
      userAnswer: selectedAnswer,
      correctAnswer: item.quizOptions[item.quizCorrectIndex],
      explanation: item.usageNote,
      options: [...item.quizOptions],
    });
  };

  const handleWritingSubmitted = (prompt: LangDashWritingPrompt, text: string, wordCount: number) => {
    const tKey = todayKey();
    setState((prev) => {
      const taskKey = `write_${prompt.id}`;
      const nextTasks = prev.completedTaskIds.includes(taskKey)
        ? prev.completedTaskIds
        : [...prev.completedTaskIds, taskKey];
      const nextStreak = prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey];
      return {
        ...prev,
        completedTaskIds: nextTasks,
        writingSubmissions: [
          { id: `ws_${Date.now()}`, promptId: prompt.id, levelId: prompt.levelId, text, wordCount, at: new Date().toISOString() },
          ...prev.writingSubmissions,
        ].slice(0, 40),
        xpTotal: prev.xpTotal + 20,
        streakDates: nextStreak,
      };
    });
    completeDailyActivity('writing', 35);
  };

  const handleGrammarResult = (
    q: LangDashGrammarQuestion,
    isCorrect: boolean,
    submittedDisplay: string
  ) => {
    const tKey = todayKey();
    if (isCorrect) {
      setState((prev) => {
        const currentDaily =
          prev.daily.dateKey === tKey
            ? {
                ...prev.daily,
                todayVocabIds: prev.daily.todayVocabIds ?? [],
                todayGrammarIds: prev.daily.todayGrammarIds ?? [],
              }
            : { dateKey: tKey, completedIds: [], todayVocabIds: [], todayGrammarIds: [] };
        const alreadyMastered = prev.masteredGrammarIds.includes(q.id);
        const nextTodayGrammar = currentDaily.todayGrammarIds.includes(q.id)
          ? currentDaily.todayGrammarIds
          : [...currentDaily.todayGrammarIds, q.id];
        const goalHit = nextTodayGrammar.length >= 5 && !currentDaily.completedIds.includes('grammar');
        const nextCompleted = goalHit
          ? [...currentDaily.completedIds, 'grammar' as DailyActivityKind]
          : currentDaily.completedIds;
        const xpGain = (alreadyMastered ? 0 : 10) + (goalHit ? 30 : 0);
        const prevReading = prev.completedReadingIds ?? [];
        const nextReading =
          q.errorCategory === 'Reading' && !prevReading.includes(q.id)
            ? [...prevReading, q.id]
            : prevReading;
        return {
          ...prev,
          masteredGrammarIds: alreadyMastered ? prev.masteredGrammarIds : [...prev.masteredGrammarIds, q.id],
          completedReadingIds: nextReading,
          completedTaskIds: prev.completedTaskIds.includes(q.id)
            ? prev.completedTaskIds
            : [...prev.completedTaskIds, q.id],
          xpTotal: prev.xpTotal + xpGain,
          streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
          daily: {
            ...currentDaily,
            completedIds: nextCompleted,
            todayGrammarIds: nextTodayGrammar,
          },
        };
      });
    } else {
      logMistake({
        levelId: q.levelId,
        category: q.errorCategory,
        source: `Grammar Practice · ${q.skillLabel}`,
        prompt: q.prompt,
        userAnswer: submittedDisplay,
        correctAnswer:
          q.format === 'sentence_order'
            ? (q.correctOrder || []).join(' ')
            : q.options?.[q.correctIndex ?? 0] ?? '',
        explanation: q.explanation,
        options: q.options ? [...q.options] : undefined,
      });
    }
  };

  const handleListeningResult = (
    ex: LangDashListeningExercise,
    qPrompt: string,
    isCorrect: boolean,
    selectedAnswer: string,
    correctAnswer: string
  ) => {
    const tKey = todayKey();
    if (isCorrect) {
      setState((prev) => ({
        ...prev,
        completedListeningIds: prev.completedListeningIds.includes(ex.id)
          ? prev.completedListeningIds
          : [...prev.completedListeningIds, ex.id],
        completedTaskIds: prev.completedTaskIds.includes(`listen_${ex.id}`)
          ? prev.completedTaskIds
          : [...prev.completedTaskIds, `listen_${ex.id}`],
        xpTotal: prev.xpTotal + 12,
        streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
      }));
      completeDailyActivity('listening', 25);
    } else {
      logMistake({
        levelId: ex.levelId,
        category: 'Listening',
        source: `Listening Lab · ${ex.title}`,
        prompt: qPrompt,
        userAnswer: selectedAnswer,
        correctAnswer,
        explanation: ex.translation,
      });
    }
  };

  const handleSpeakingComplete = (prompt: LangDashSpeakingPrompt) => {
    const tKey = todayKey();
    setState((prev) => {
      const prevSpeaking = prev.completedSpeakingIds ?? [];
      if (prevSpeaking.includes(prompt.id)) return prev;
      return {
        ...prev,
        completedSpeakingIds: [...prevSpeaking, prompt.id],
        completedTaskIds: prev.completedTaskIds.includes(`speak_${prompt.id}`)
          ? prev.completedTaskIds
          : [...prev.completedTaskIds, `speak_${prompt.id}`],
        xpTotal: prev.xpTotal + 20,
        streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
      };
    });
  };

  const handleSimulationComplete = (
    attempt: LangDashSimAttempt,
    missedItems: Array<{ item: LangDashSimItem; userAnswer: string; correctAnswer: string }>
  ) => {
    const tKey = todayKey();
    setState((prev) => ({
      ...prev,
      firstSimPct: prev.firstSimPct ?? attempt.scorePct,
      simAttempts: [attempt, ...prev.simAttempts].slice(0, 25),
      completedTaskIds: prev.completedTaskIds.includes(attempt.id)
        ? prev.completedTaskIds
        : [...prev.completedTaskIds, attempt.id],
      xpTotal: prev.xpTotal + 40,
      streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
    }));
    missedItems.forEach(({ item, userAnswer, correctAnswer }) => {
      logMistake({
        levelId: item.levelId,
        category: item.errorCategory,
        source: `Timed Simulation · ${item.sectionLabel}`,
        prompt: item.prompt,
        userAnswer,
        correctAnswer,
        explanation: item.explanation,
        options: item.options ? [...item.options] : undefined,
      });
    });
    completeDailyActivity('mini_test', 50);
  };

  // ==================== WAVE 6 STATE & HANDLERS ====================
  const wave6: Wave6PersistedState = state.wave6 ?? emptyWave6State();

  const updateWave6 = (updater: (prev: Wave6PersistedState) => Wave6PersistedState) => {
    setState((prev) => ({
      ...prev,
      wave6: updater(prev.wave6 ?? emptyWave6State()),
    }));
  };

  const handleSetTargetUniversities = (ids: string[]) => {
    updateWave6((prev) => ({ ...prev, targetUniversityIds: ids }));
  };

  const handleToggleImmersion = () => {
    updateWave6((prev) => ({ ...prev, immersionEnabled: !prev.immersionEnabled }));
  };

  const handleCompleteSoundDrill = (drill: Wave6SoundDrill, correct: boolean, picked: string) => {
    const tKey = todayKey();
    if (correct) {
      setState((prev) => {
        const w = prev.wave6 ?? emptyWave6State();
        const nextSound = w.stage1SoundIds.includes(drill.id)
          ? w.stage1SoundIds
          : [...w.stage1SoundIds, drill.id];
        return {
          ...prev,
          xpTotal: prev.xpTotal + (w.stage1SoundIds.includes(drill.id) ? 0 : 12),
          streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
          wave6: { ...w, stage1SoundIds: nextSound },
        };
      });
    } else {
      logMistake({
        levelId: activeLevel.id,
        category: 'Listening',
        source: `Fluency Ladder · Stage 1 Sound Lab`,
        prompt: drill.contrastPrompt,
        userAnswer: picked,
        correctAnswer: drill.options[drill.correctIndex],
        explanation: drill.explanation,
        options: [...drill.options],
      });
    }
  };

  const handleCompleteStage4 = (prompt: Wave6Stage4Prompt) => {
    const tKey = todayKey();
    setState((prev) => {
      const w = prev.wave6 ?? emptyWave6State();
      if (w.stage4SpokenIds.includes(prompt.id)) return prev;
      return {
        ...prev,
        xpTotal: prev.xpTotal + 15,
        streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
        wave6: { ...w, stage4SpokenIds: [...w.stage4SpokenIds, prompt.id] },
      };
    });
  };

  const handleSaveRoleplaySession = (session: RoleplaySessionRecord) => {
    const tKey = todayKey();
    setState((prev) => {
      const w = prev.wave6 ?? emptyWave6State();
      const rest = w.roleplaySessions.filter((s) => s.id !== session.id);
      return {
        ...prev,
        streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
        wave6: { ...w, roleplaySessions: [session, ...rest].slice(0, 15) },
      };
    });
  };

  const handleCompleteShadowingPhrase = (phraseId: string) => {
    const tKey = todayKey();
    setState((prev) => {
      const w = prev.wave6 ?? emptyWave6State();
      const nextCompleted = w.shadowingCompletedIds.includes(phraseId)
        ? w.shadowingCompletedIds
        : [...w.shadowingCompletedIds, phraseId];
      return {
        ...prev,
        xpTotal: prev.xpTotal + (w.shadowingCompletedIds.includes(phraseId) ? 0 : 10),
        streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
        wave6: {
          ...w,
          shadowingCompletedIds: nextCompleted,
          shadowingSessionCount: w.shadowingSessionCount + 1,
        },
      };
    });
  };

  const handleToggleWeakShadowingPhrase = (phrase: Wave6ShadowingPhrase) => {
    const wasWeak = wave6.shadowingWeakIds.includes(phrase.id);
    updateWave6((prev) => ({
      ...prev,
      shadowingWeakIds: wasWeak
        ? prev.shadowingWeakIds.filter((id) => id !== phrase.id)
        : [...prev.shadowingWeakIds, phrase.id],
    }));
    if (!wasWeak) {
      logMistake({
        levelId: activeLevel.id,
        category: 'Listening',
        source: 'Shadowing & Accent Mimicry Studio',
        prompt: `Shadow naturally: "${phrase.text}"`,
        userAnswer: 'Saved for extra accent/rhythm practice',
        correctAnswer: phrase.stressOrToneGuide,
        explanation: `${phrase.languageTip} ${phrase.intonationCue}`,
      });
    }
  };

  const handleCompleteImmersionItem = (item: Wave6ImmersionItem, correct: boolean, picked: string) => {
    const tKey = todayKey();
    if (correct) {
      setState((prev) => {
        const w = prev.wave6 ?? emptyWave6State();
        const nextIds = w.immersionCompletedIds.includes(item.id)
          ? w.immersionCompletedIds
          : [...w.immersionCompletedIds, item.id];
        return {
          ...prev,
          xpTotal: prev.xpTotal + (w.immersionCompletedIds.includes(item.id) ? 0 : 15),
          streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
          wave6: { ...w, immersionCompletedIds: nextIds },
        };
      });
    } else {
      logMistake({
        levelId: activeLevel.id,
        category: 'Reading',
        source: `Immersion Mode · ${item.title}`,
        prompt: item.contextQuestion,
        userAnswer: picked,
        correctAnswer: item.options[item.correctIndex],
        explanation: item.contextNote,
        options: [...item.options],
      });
    }
  };

  const handleLogReflexAttempt = (
    attempt: Wave6ReflexAttempt,
    mistake?: Omit<LangDashMistakeEntry, 'id' | 'repeatCount' | 'resolved' | 'recordedAt'>
  ) => {
    const tKey = todayKey();
    setState((prev) => {
      const w = prev.wave6 ?? emptyWave6State();
      return {
        ...prev,
        xpTotal: prev.xpTotal + 10,
        streakDates: prev.streakDates.includes(tKey) ? prev.streakDates : [...prev.streakDates, tKey],
        wave6: { ...w, reflexAttempts: [attempt, ...w.reflexAttempts].slice(0, 30) },
      };
    });
    if (mistake) {
      logMistake(mistake);
    }
  };

  const handleDailyActionClick = (kind: DailyActivityKind) => {
    if (kind === 'focus') {
      setFocusOpen((v) => !v);
      return;
    }
    if (kind === 'vocab' || kind === 'flashcards') {
      setActiveTab('dashboard');
      requestAnimationFrame(() => vocabRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    if (kind === 'writing') {
      setActiveTab('dashboard');
      requestAnimationFrame(() => writingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      return;
    }
    if (kind === 'grammar') {
      setActiveTab('dashboard');
      requestAnimationFrame(() => grammarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      return;
    }
    if (kind === 'listening') {
      setActiveTab('listening');
      return;
    }
    if (kind === 'mistakes') {
      setActiveTab('mistakes');
      return;
    }
    if (kind === 'mini_test') {
      setActiveTab('simulation');
    }
  };

  // Real honest counts for the top progress counters (zero fabricated inflation!)
  const counterValues = useMemo<Record<'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6', number>>(() => {
    const speakingCount = (state.completedSpeakingIds ?? []).length;
    const readingCount = (state.completedReadingIds ?? []).length;
    const listeningCount = state.completedListeningIds.length;
    const writingCount = state.writingSubmissions.length;

    if (pack.id === 'hsk') {
      // Hanzi characters learned = unique CJK characters across learned words
      const hanziSet = new Set<string>();
      for (const vid of state.learnedVocabIds) {
        const v = pack.vocab.find((w) => w.id === vid);
        if (v) {
          for (const ch of v.word) {
            if (/[\u4e00-\u9fff]/.test(ch)) hanziSet.add(ch);
          }
        }
      }
      return {
        c1: hanziSet.size,
        c2: state.learnedVocabIds.length,
        c3: state.masteredGrammarIds.length,
        c4: listeningCount,
        c5: readingCount,
        c6: speakingCount,
      };
    }
    if (pack.id === 'german' || pack.id === 'toefl') {
      return {
        c1: state.learnedVocabIds.length,
        c2: state.masteredGrammarIds.length,
        c3: readingCount,
        c4: listeningCount,
        c5: speakingCount,
        c6: writingCount,
      };
    }
    // DET & IELTS (3 counters preserved)
    return {
      c1: state.learnedVocabIds.length,
      c2: state.masteredGrammarIds.length,
      c3: state.completedTaskIds.length,
      c4: listeningCount,
      c5: speakingCount,
      c6: writingCount,
    };
  }, [pack, state]);

  const streakDays = useMemo(() => computeStreak(state.streakDates), [state.streakDates]);
  const openMistakes = useMemo(() => state.mistakes.filter((m) => !m.resolved), [state.mistakes]);
  const openMistakesCount = openMistakes.length;
  const weakestCategory = useMemo(() => {
    if (openMistakes.length === 0) return null;
    const counts: Record<string, number> = {};
    for (const m of openMistakes) {
      counts[m.category] = (counts[m.category] ?? 0) + Math.max(1, m.repeatCount);
    }
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const [cat] = sorted[0];
    const openInCat = openMistakes.filter((m) => m.category === cat).length;
    return { category: cat, openCount: openInCat };
  }, [openMistakes]);

  const dailyVocabCount = state.daily.dateKey === todayKey() ? (state.daily.todayVocabIds?.length ?? 0) : 0;
  const dailyGrammarCount = state.daily.dateKey === todayKey() ? (state.daily.todayGrammarIds?.length ?? 0) : 0;
  const dailyDoneCount = state.daily.completedIds.length;
  const dailyPct = Math.round((dailyDoneCount / DAILY_ACTIVITY_SPECS.length) * 100);

  const dueVocabIds = useMemo(() => {
    const tKey = todayKey();
    const srs = state.srsSchedule ?? {};
    return state.learnedVocabIds.filter((vid) => {
      const rec = srs[vid];
      return rec ? rec.dueDate <= tKey : false;
    });
  }, [state.learnedVocabIds, state.srsSchedule]);

  const dueReviewCount = dueVocabIds.length;

  const handleJumpToDueReview = () => {
    if (dueVocabIds.length === 0) {
      setActiveTab('dashboard');
      requestAnimationFrame(() => vocabRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    const firstDue = pack.vocab.find((v) => dueVocabIds.includes(v.id));
    if (firstDue) {
      setState((prev) => ({ ...prev, selectedLevelId: firstDue.levelId }));
      setFocusVocabId(firstDue.id);
    }
    setActiveTab('dashboard');
    requestAnimationFrame(() => vocabRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };

  const overallMasteryStatus = useMemo(() => {
    const learned = state.learnedVocabIds.length;
    const grammar = state.masteredGrammarIds.length;
    const listening = state.completedListeningIds.length;
    const speaking = (state.completedSpeakingIds ?? []).length;
    const writing = state.writingSubmissions.length;
    const sims = state.simAttempts.length;
    const totalActions = learned + grammar + listening + speaking + writing + sims;

    if (totalActions === 0) {
      return { label: 'Not Started', color: 'var(--world-text-soft)', bg: 'var(--world-surface-soft)' };
    }
    const latestSim = state.simAttempts[0]?.scorePct;
    const recurringMistakes = openMistakes.filter((m) => m.repeatCount >= 2).length;
    if (
      learned >= Math.min(10, pack.vocab.length) &&
      grammar >= Math.min(8, pack.grammarQuestions.length) &&
      sims >= 2 &&
      (latestSim ?? 0) >= 85 &&
      openMistakes.length === 0
    ) {
      return { label: 'Mastered', color: 'var(--accent-sage)', bg: 'var(--accent-sage-soft)' };
    }
    if (
      learned >= 6 &&
      grammar >= 5 &&
      sims >= 1 &&
      (latestSim ?? 0) >= 75 &&
      recurringMistakes === 0
    ) {
      return { label: 'Proficient', color: 'var(--accent-primary)', bg: 'var(--accent-primary-soft)' };
    }
    if (recurringMistakes >= 2 || (latestSim !== undefined && latestSim < 50)) {
      return { label: 'Needs Revision', color: 'var(--accent-rose)', bg: 'var(--accent-rose-soft)' };
    }
    if (totalActions >= 5 || sims >= 1) {
      return { label: 'Practicing', color: 'var(--accent-brass)', bg: 'var(--accent-brass-soft)' };
    }
    return { label: 'Learning', color: 'var(--accent-sky)', bg: 'var(--accent-sky-soft)' };
  }, [state, openMistakes, pack.vocab.length, pack.grammarQuestions.length]);

  const filteredNativeExpressions = useMemo(() => {
    const all = pack.nativeExpressions ?? [];
    if (nativeMode === 'all') return all;
    return all.filter((e) => e.mode === nativeMode);
  }, [pack.nativeExpressions, nativeMode]);

  // Date-rotated featured vocab example for "Language Focus of the Day"
  const featuredFocusVocab = useMemo(() => {
    const pool = levelVocab.length > 0 ? levelVocab : pack.vocab;
    const dayNumber = Math.floor(Date.now() / 86400000);
    return pool[dayNumber % pool.length];
  }, [levelVocab, pack.vocab]);

  const orderedStudyLetters = useMemo(() => {
    const current = pack.studyLetters.filter((l) => l.levelId === activeLevel.id);
    const others = pack.studyLetters.filter((l) => l.levelId !== activeLevel.id);
    return [...current, ...others];
  }, [pack.studyLetters, activeLevel.id]);

  const hasSpeaking = (pack.speakingPrompts?.length ?? 0) > 0;
  const navItems: Array<{ id: LangDashTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ladder', label: 'Fluency Ladder', icon: GraduationCap },
    { id: 'grammar', label: 'Grammar & Practice', icon: BookOpen },
    { id: 'listening', label: 'Listening Lab', icon: Headphones },
    ...(hasSpeaking ? [{ id: 'speaking' as LangDashTab, label: 'Speaking Lab', icon: Mic }] : []),
    { id: 'roleplay', label: 'Roleplay', icon: MessageSquare },
    { id: 'immersion', label: 'Immersion & Reflex', icon: Zap },
    ...(hasHandwritingStudio
      ? [{ id: 'handwriting' as LangDashTab, label: 'Handwriting', icon: PenTool }]
      : []),
    { id: 'simulation', label: 'Timed Simulation', icon: Timer },
    { id: 'mistakes', label: `Mistakes${openMistakesCount > 0 ? ` (${openMistakesCount})` : ''}`, icon: AlertCircle },
  ];

  return (
    <div className="space-y-5">
      {/* ==================== 1. COMPACT ACADEMY HEADER & HORIZONTAL NAV ==================== */}
      <header className="world-panel px-5 py-4 space-y-4 bg-gradient-to-br from-[var(--accent-primary-soft)]/50 via-transparent to-[var(--accent-secondary-soft)]/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] font-medium text-[var(--accent-primary)]">
              Language Academy · {pack.examLabel}
            </div>
            <h1 className="font-serif-display text-xl sm:text-2xl font-semibold text-[var(--world-text)] leading-tight">
              {pack.pageTitle}
            </h1>
            <p className="text-xs text-[var(--world-text-muted)] max-w-2xl">
              {pack.pageSubtitle}
            </p>
            {hasHandwritingStudio && (
              <div className="pt-1.5">
                <button
                  type="button"
                  onClick={() =>
                    openHandwritingStudio({
                      language: handwritingLang,
                      sourceLabel: pack.examLabel,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-text)',
                    borderColor: 'var(--accent-primary)',
                  }}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  Practice Writing Now
                </button>
              </div>
            )}
          </div>

          <nav
            aria-label={`${pack.examLabel} workspace sections`}
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] shrink-0"
          >
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'world-btn-primary'
                      : 'text-[var(--world-text-muted)] hover:text-[var(--world-text)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Interactive Level Selector immediately below navigation */}
        <div className="pt-3 border-t border-[var(--world-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Course level">
            {pack.levels.map((lvl) => {
              const active = lvl.id === activeLevel.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setState((prev) => ({ ...prev, selectedLevelId: lvl.id }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)]'
                  }`}
                >
                  {lvl.shortLabel}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
            <span
              className="px-2.5 py-1 rounded-lg border border-[var(--world-border)] font-semibold"
              style={{ color: overallMasteryStatus.color, backgroundColor: overallMasteryStatus.bg }}
            >
              Status: {overallMasteryStatus.label}
            </span>
            <button
              type="button"
              onClick={handleToggleImmersion}
              aria-pressed={wave6.immersionEnabled}
              title="Hide English meanings and translations on vocabulary & immersion readings (recommended B1+)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium transition-colors cursor-pointer whitespace-nowrap ${
                wave6.immersionEnabled
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                  : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)]'
              }`}
            >
              {wave6.immersionEnabled ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              Immersion: {wave6.immersionEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={handleJumpToDueReview}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-mono tabular-nums transition-colors cursor-pointer ${
                dueReviewCount > 0
                  ? 'border-[var(--accent-brass)]/55 bg-[var(--accent-brass-soft)] text-[var(--accent-brass)] font-semibold'
                  : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)]'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              {dueReviewCount} due review{dueReviewCount === 1 ? '' : 's'}
            </button>
            <span className="text-[var(--world-text-soft)]">
              {activeLevel.fullLabel}
            </span>
          </div>
        </div>

        {/* Exam Version & Format Integrity Banner */}
        {pack.examVersionNote && (
          <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] text-[var(--world-text-muted)] leading-relaxed">
            <Info className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[var(--world-text)]">Exam Format Integrity:</strong>{' '}
              {pack.examVersionNote}
              {pack.examFormatTags && pack.examFormatTags.length > 0 && (
                <span className="ml-2 font-mono text-[10px] text-[var(--accent-secondary)]">
                  [{pack.examFormatTags.join(' · ')}]
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ==================== 1.5 UNIVERSITY TARGET SCORE & REQUIREMENT MAPPER ==================== */}
      <LanguageUniversityMapper
        langId={pack.id}
        examLabel={pack.examLabel}
        targetIds={wave6.targetUniversityIds}
        onChangeTargets={handleSetTargetUniversities}
        simAttempts={state.simAttempts}
        completedListeningCount={state.completedListeningIds.length}
        completedSpeakingCount={(state.completedSpeakingIds ?? []).length}
        completedReadingCount={(state.completedReadingIds ?? []).length}
        writingCount={state.writingSubmissions.length}
        onNavigateToTab={setActiveTab}
      />

      {/* ==================== 2. LIVE PROGRESS COUNTERS ==================== */}
      <section
        aria-label="Progress counters"
        className={`grid grid-cols-1 gap-4 ${
          pack.counters.length > 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-3'
        }`}
      >
        {pack.counters.map((counter, idx) => {
          const val = counterValues[counter.key];
          const pct = Math.min(100, Math.round((val / counter.target) * 1000) / 10);
          const colorCycle = [
            'var(--accent-primary)',
            'var(--accent-secondary)',
            'var(--accent-sage)',
            'var(--accent-sky)',
            'var(--accent-brass)',
            'var(--accent-rose)',
          ];
          const softCycle = [
            'var(--accent-primary-soft)',
            'var(--accent-secondary-soft)',
            'var(--accent-sage-soft)',
            'var(--accent-sky-soft)',
            'var(--accent-brass-soft)',
            'var(--accent-rose-soft)',
          ];
          const iconCycle = [BookOpen, Layers, Target, Headphones, Mic, PenLine];
          const barColor = colorCycle[idx % colorCycle.length];
          const softBg = softCycle[idx % softCycle.length];
          const CounterIcon = iconCycle[idx % iconCycle.length];
          return (
            <div key={counter.key} className="world-panel p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center border border-[var(--world-border)] shrink-0"
                    style={{ backgroundColor: softBg, color: barColor }}
                  >
                    <CounterIcon className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-semibold tracking-wide text-[var(--world-text-soft)] truncate">
                    {counter.label}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums shrink-0" style={{ color: barColor }}>
                  {pct.toFixed(pct > 0 && pct < 1 ? 1 : 0)}%
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-semibold tabular-nums text-[var(--world-text)]">
                  {val.toLocaleString()}
                </span>
                <span className="font-mono text-xs tabular-nums text-[var(--world-text-muted)]">
                  / {counter.target.toLocaleString()} {counter.unitLabel}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--world-surface-soft)] border border-[var(--world-border)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${Math.max(val > 0 ? 2 : 0, pct)}%`, backgroundColor: barColor }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* ==================== 3. ACTIVE WORKSPACE VIEW ==================== */}
      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN — Daily Study Plan + Vocabulary Learning Card */}
          <div className="xl:col-span-5 space-y-5">
            {/* Today's Daily Study Plan */}
            <section aria-label="Today's Daily Study Plan" className="world-panel p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-medium text-[var(--world-text-soft)]">
                    {todayKey()} · {activeLevel.shortLabel}
                  </div>
                  <h2 className="font-serif-display text-lg font-semibold text-[var(--world-text)]">
                    Today’s Daily Study Plan
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[var(--accent-brass)] font-semibold">
                    <Flame className="w-3.5 h-3.5" /> {streakDays}d streak
                  </span>
                  <span className="text-[var(--accent-primary)] font-semibold">{state.xpTotal} XP</span>
                </div>
              </div>

              {/* Honest daily progress bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--world-text-muted)]">
                    {dailyDoneCount} of {DAILY_ACTIVITY_SPECS.length} completed today
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[var(--accent-sage)]">
                    {dailyPct}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--world-surface-soft)] border border-[var(--world-border)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-sage)] transition-all duration-500"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
              </div>

              {/* Focus banner prioritizing weakest category */}
              <div className="rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--world-text)]">
                    Focus: {activeLevel.focusTitle}
                  </span>
                  {weakestCategory && (
                    <span className="font-mono text-[11px] font-semibold text-[var(--accent-brass)] shrink-0">
                      {weakestCategory.category} ({weakestCategory.openCount} open)
                    </span>
                  )}
                </div>
                <p className="text-[var(--world-text-muted)] leading-relaxed">
                  {weakestCategory
                    ? `Priority review: ${openMistakesCount} saved mistake${openMistakesCount === 1 ? '' : 's'} — weakest area is ${weakestCategory.category} (${weakestCategory.openCount} open).`
                    : activeLevel.focusSummary}
                </p>
              </div>

              {/* 8 Interactive Daily Activities */}
              <ul className="divide-y divide-[var(--world-border)]">
                {DAILY_ACTIVITY_SPECS.map((act) => {
                  const done = state.daily.completedIds.includes(act.kind);
                  const liveCountLabel =
                    act.kind === 'vocab'
                      ? `${Math.min(5, dailyVocabCount)}/5 words`
                      : act.kind === 'grammar'
                      ? `${Math.min(5, dailyGrammarCount)}/5 solved`
                      : act.kind === 'mistakes' && openMistakesCount > 0
                      ? `${openMistakesCount} open`
                      : null;
                  const ctaText =
                    act.kind === 'focus'
                      ? focusOpen
                        ? 'Hide'
                        : 'Open'
                      : act.ctaLabel;
                  return (
                    <li key={act.kind} className="py-3 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleDailyCheckbox(act.kind, act.xp)}
                            aria-label={done ? `Mark ${act.title} incomplete` : `Mark ${act.title} complete`}
                            className="mt-0.5 shrink-0 cursor-pointer"
                          >
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)]" />
                            ) : (
                              <Circle className="w-4 h-4 text-[var(--world-text-soft)] hover:text-[var(--accent-primary)]" />
                            )}
                          </button>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span
                                className={`text-xs font-semibold ${
                                  done ? 'line-through text-[var(--world-text-soft)]' : 'text-[var(--world-text)]'
                                }`}
                              >
                                {act.title}
                              </span>
                              {liveCountLabel && (
                                <span
                                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                                    done ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-secondary)]'
                                  }`}
                                >
                                  {liveCountLabel}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--world-text-muted)]">
                              {act.desc} · <span className="font-mono text-[var(--accent-primary)]">+{act.xp} XP</span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDailyActionClick(act.kind)}
                          className="px-2.5 py-1.5 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[11px] font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          {ctaText}
                        </button>
                      </div>

                      {/* Expandable Language Focus of the Day Card */}
                      {act.kind === 'focus' && focusOpen && (
                        <div className="ml-6 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--world-surface-soft)] p-3.5 space-y-2.5 text-xs">
                          <div className="space-y-1">
                            <div className="font-serif-display text-sm font-semibold text-[var(--world-text)]">
                              {activeLevel.focusTitle}
                            </div>
                            <p className="text-[var(--world-text-muted)] leading-relaxed">
                              {activeLevel.focusSummary}
                            </p>
                          </div>

                          {featuredFocusVocab && (
                            <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-medium text-[var(--accent-secondary)]">
                                  Featured example · {featuredFocusVocab.word}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    speakText(
                                      featuredFocusVocab.academicExample,
                                      pack.speechLang,
                                      1.0
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--world-border)] bg-[var(--world-surface-soft)] text-[11px] font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
                                >
                                  <Volume2 className="w-3 h-3 text-[var(--accent-primary)]" /> Play Audio
                                </button>
                              </div>
                              <p className="text-[var(--world-text)] leading-relaxed">
                                {featuredFocusVocab.academicExample}
                              </p>
                              <p className="text-[11px] text-[var(--world-text-muted)]">
                                {featuredFocusVocab.academicTranslation}
                              </p>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <span className="text-[11px] text-[var(--world-text-soft)]">
                              Audio uses browser speechSynthesis.
                            </span>
                            <button
                              type="button"
                              disabled={done}
                              onClick={() => {
                                completeDailyActivity('focus', act.xp);
                              }}
                              className="world-btn-primary px-3 py-1.5 rounded-lg text-[11px] font-semibold disabled:opacity-55 cursor-pointer"
                            >
                              {done ? 'Completed' : 'Mark Focus Complete'}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Interactive Vocabulary & Word Learning Card */}
            <div ref={vocabRef}>
              <LanguageVocabCard
                langId={pack.id}
                speechLang={pack.speechLang}
                items={levelVocab}
                learnedIds={state.learnedVocabIds}
                weakIds={state.weakVocabIds}
                srsSchedule={state.srsSchedule}
                focusVocabId={focusVocabId}
                immersionMode={wave6.immersionEnabled}
                onFocusHandled={() => setFocusVocabId(null)}
                onMarkLearned={handleMarkVocabLearned}
                onToggleWeak={handleToggleVocabWeak}
                onQuizMistake={handleVocabQuizMistake}
              />
            </div>

            {/* Native Speaker Intelligence Card */}
            {pack.nativeExpressions && pack.nativeExpressions.length > 0 && (
              <section
                aria-label="How Would a Native Speaker Say This?"
                className="world-panel p-5 sm:p-6 space-y-4"
              >
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-secondary)]">
                    <MessageSquare className="w-3.5 h-3.5" /> Native Speaker Intelligence
                  </div>
                  <h2 className="font-serif-display text-lg font-semibold text-[var(--world-text)]">
                    How Would a Native Speaker Say This?
                  </h2>
                  <p className="text-xs text-[var(--world-text-muted)]">
                    Compare literal textbook phrasing against natural usage across exam, native, academic, and professional registers.
                  </p>
                </div>

                {/* 5-mode filter chips */}
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'textbook', label: 'Textbook' },
                      { id: 'exam', label: 'Exam' },
                      { id: 'native', label: 'Native' },
                      { id: 'academic', label: 'Academic' },
                      { id: 'professional', label: 'Professional' },
                    ] as Array<{ id: 'all' | NativeSpeakerMode; label: string }>
                  ).map((mode) => {
                    const active = nativeMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setNativeMode(mode.id)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                            : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] text-[var(--world-text-muted)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>

                {filteredNativeExpressions.length === 0 ? (
                  <p className="text-xs text-[var(--world-text-muted)] rounded-xl border border-dashed border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4">
                    No sample entries tagged with this register for {pack.examLabel} yet. Select &ldquo;All&rdquo; to compare all natural expressions.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filteredNativeExpressions.map((expr) => (
                      <article
                        key={expr.id}
                        className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--world-text)]">
                            {expr.situation}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[var(--world-surface)] border border-[var(--world-border)] text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-primary)]">
                            {expr.mode}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2">
                          <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2.5">
                            <div className="text-[10px] font-semibold text-[var(--world-text-soft)]">
                              Textbook phrasing
                            </div>
                            <div className="text-[var(--world-text-muted)] mt-0.5">{expr.textbook}</div>
                          </div>
                          <div className="rounded-lg border border-[var(--accent-sage)]/40 bg-[var(--accent-sage-soft)] p-2.5 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-semibold text-[var(--accent-sage)]">
                                Natural native phrasing
                              </span>
                              <button
                                type="button"
                                onClick={() => speakText(expr.naturalNative, pack.speechLang, 1.0)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--world-border)] bg-[var(--world-surface)] text-[10px] font-medium text-[var(--world-text)] hover:border-[var(--accent-primary)] cursor-pointer"
                              >
                                <Volume2 className="w-3 h-3 text-[var(--accent-primary)]" /> Play Audio
                              </button>
                            </div>
                            <div className="font-medium text-[var(--world-text)]">{expr.naturalNative}</div>
                            <div className="text-[11px] font-mono text-[var(--world-text-soft)]">
                              {expr.pronunciation}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1 text-[11px] text-[var(--world-text-muted)] leading-relaxed">
                          <div>
                            <strong className="text-[var(--world-text)]">Cultural note:</strong>{' '}
                            {expr.culturalNote}
                          </div>
                          <div>
                            <strong className="text-[var(--accent-rose)]">Common mistake:</strong>{' '}
                            {expr.commonMistake}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* RIGHT COLUMN — Visual Writing Lab + Interactive Grammar Practice */}
          <div className="xl:col-span-7 space-y-5">
            <div ref={writingRef}>
              <LanguageWritingLab
                langId={pack.id}
                examLabel={pack.examLabel}
                levelLabel={activeLevel.fullLabel}
                countAsCharacters={pack.countAsCharacters}
                prompts={levelWriting}
                onSubmitted={handleWritingSubmitted}
              />
            </div>

            <div ref={grammarRef}>
              <LanguageGrammarPracticeCard
                questions={levelGrammar}
                masteredIds={state.masteredGrammarIds}
                onResult={handleGrammarResult}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'grammar' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7">
            <LanguageGrammarPracticeCard
              questions={levelGrammar}
              masteredIds={state.masteredGrammarIds}
              onResult={handleGrammarResult}
            />
          </div>
          <div className="xl:col-span-5">
            <LanguageVocabCard
              langId={pack.id}
              speechLang={pack.speechLang}
              items={levelVocab}
              learnedIds={state.learnedVocabIds}
              weakIds={state.weakVocabIds}
              srsSchedule={state.srsSchedule}
              immersionMode={wave6.immersionEnabled}
              onMarkLearned={handleMarkVocabLearned}
              onToggleWeak={handleToggleVocabWeak}
              onQuizMistake={handleVocabQuizMistake}
            />
          </div>
        </div>
      )}

      {activeTab === 'ladder' && (
        <LanguageFluencyLadder
          langId={pack.id}
          speechLang={pack.speechLang}
          stage1SoundIds={wave6.stage1SoundIds}
          stage4SpokenIds={wave6.stage4SpokenIds}
          learnedVocabCount={state.learnedVocabIds.length}
          masteredGrammarCount={state.masteredGrammarIds.length}
          completedListeningCount={state.completedListeningIds.length}
          completedSpeakingCount={(state.completedSpeakingIds ?? []).length}
          writingCount={state.writingSubmissions.length}
          simCount={state.simAttempts.length}
          onCompleteSoundDrill={handleCompleteSoundDrill}
          onCompleteStage4={handleCompleteStage4}
          onNavigateToTab={setActiveTab}
        />
      )}

      {activeTab === 'listening' && (
        <LanguageListeningLabCard
          speechLang={pack.speechLang}
          exercises={levelListening}
          completedIds={state.completedListeningIds}
          onResult={handleListeningResult}
        />
      )}

      {activeTab === 'speaking' && hasSpeaking && (
        <LanguageSpeakingLab
          langId={pack.id}
          speechLang={pack.speechLang}
          examLabel={pack.examLabel}
          prompts={levelSpeaking}
          completedIds={state.completedSpeakingIds ?? []}
          onComplete={handleSpeakingComplete}
          shadowingCompletedIds={wave6.shadowingCompletedIds}
          shadowingWeakIds={wave6.shadowingWeakIds}
          shadowingSessionCount={wave6.shadowingSessionCount}
          onCompleteShadowingPhrase={handleCompleteShadowingPhrase}
          onToggleWeakShadowingPhrase={handleToggleWeakShadowingPhrase}
        />
      )}

      {activeTab === 'roleplay' && (
        <LanguageRoleplaySimulator
          langId={pack.id}
          examLabel={pack.examLabel}
          levelLabel={activeLevel.fullLabel}
          speechLang={pack.speechLang}
          sessions={wave6.roleplaySessions}
          onSaveSession={handleSaveRoleplaySession}
        />
      )}

      {activeTab === 'immersion' && (
        <LanguageImmersionReflex
          langId={pack.id}
          examLabel={pack.examLabel}
          speechLang={pack.speechLang}
          immersionEnabled={wave6.immersionEnabled}
          onToggleImmersion={handleToggleImmersion}
          immersionCompletedIds={wave6.immersionCompletedIds}
          onCompleteImmersion={handleCompleteImmersionItem}
          reflexAttempts={wave6.reflexAttempts}
          onLogReflexAttempt={handleLogReflexAttempt}
          levelId={activeLevel.id}
        />
      )}

      {activeTab === 'simulation' && (
        <LanguageSimulationPanel
          pack={pack}
          levelId={activeLevel.id}
          history={state.simAttempts}
          onComplete={handleSimulationComplete}
          onNavigateToTab={setActiveTab}
        />
      )}

      {activeTab === 'mistakes' && (
        <LanguageMistakesPanel
          mistakes={state.mistakes}
          simAttempts={state.simAttempts}
          firstSimPct={state.firstSimPct}
          examLabel={pack.examLabel}
          levelLabel={activeLevel.fullLabel}
          onLogMistake={(entry) =>
            logMistake({
              levelId: activeLevel.id,
              category: entry.category,
              source: entry.source,
              prompt: entry.prompt,
              userAnswer: entry.userAnswer,
              correctAnswer: entry.correctAnswer,
              explanation: entry.explanation,
              options: entry.options,
            })
          }
          onToggleResolved={(id) =>
            setState((prev) => ({
              ...prev,
              mistakes: prev.mistakes.map((m) =>
                m.id === id
                  ? {
                      ...m,
                      resolved: !m.resolved,
                      retestStreak: !m.resolved ? 2 : 0,
                    }
                  : m
              ),
            }))
          }
          onRetestComplete={(mistakeId, correct) => {
            if (correct) {
              setState((prev) => ({
                ...prev,
                mistakes: prev.mistakes.map((m) => {
                  if (m.id !== mistakeId) return m;
                  const nextStreak = (m.retestStreak ?? 0) + 1;
                  return {
                    ...m,
                    retestStreak: nextStreak,
                    resolved: nextStreak >= 2,
                  };
                }),
              }));
              completeDailyActivity('mistakes', 25);
            } else {
              setState((prev) => ({
                ...prev,
                mistakes: prev.mistakes.map((m) =>
                  m.id === mistakeId
                    ? {
                        ...m,
                        retestStreak: 0,
                        repeatCount: m.repeatCount + 1,
                        resolved: false,
                        recordedAt: new Date().toISOString(),
                      }
                    : m
                ),
              }));
            }
          }}
        />
      )}

      {hasHandwritingStudio && activeTab === 'handwriting' && (
        <HandwritingScriptStudio
          initialLanguage={handwritingLang}
          sourceLabel={pack.examLabel}
        />
      )}

      {/* ==================== 4. COLLAPSIBLE STUDY LETTERS ==================== */}
      <section aria-label="Study letters" className="world-panel overflow-hidden">
        <button
          type="button"
          onClick={() => setLettersOpen((v) => !v)}
          aria-expanded={lettersOpen}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--world-surface-soft)] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Mail className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <div className="min-w-0">
              <div className="font-serif-display text-base font-semibold text-[var(--world-text)]">
                Study Letters ({pack.studyLetters.length})
              </div>
              <div className="text-xs text-[var(--world-text-muted)] truncate">
                Short notes on commonly confused vocabulary, grammar traps, register shifts &amp; exam technique
              </div>
            </div>
          </div>
          {lettersOpen ? (
            <ChevronDown className="w-4 h-4 text-[var(--world-text-soft)] shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-[var(--world-text-soft)] shrink-0" />
          )}
        </button>

        {lettersOpen && (
          <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-[var(--world-border)] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orderedStudyLetters.map((letter) => (
              <article
                key={letter.id}
                className={`rounded-xl border p-4 space-y-2.5 flex flex-col justify-between ${
                  letter.levelId === activeLevel.id
                    ? 'border-[var(--accent-secondary)]/50 bg-[var(--accent-secondary-soft)]/25'
                    : 'border-[var(--world-border)] bg-[var(--world-surface-soft)]'
                }`}
              >
                <div className="space-y-2">
                  <div className="text-[11px] text-[var(--accent-secondary)] font-medium">
                    {letter.category} · {letter.readTime}
                    {letter.levelId === activeLevel.id ? ' · Current level' : ''}
                  </div>
                  <h3 className="font-serif-display text-sm font-semibold text-[var(--world-text)]">
                    {letter.title}
                  </h3>
                  {letter.paragraphs.map((p, i) => (
                    <p key={i} className="text-xs text-[var(--world-text-muted)] leading-relaxed">
                      {p}
                    </p>
                  ))}
                </div>
                <p className="text-xs text-[var(--world-text)] pt-2 border-t border-[var(--world-border)]">
                  <strong>Takeaway:</strong> {letter.takeaway}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {hasHandwritingStudio && (
        <button
          type="button"
          onClick={() =>
            openHandwritingStudio({
              language: handwritingLang,
              sourceLabel: `${pack.examLabel} · ${activeTab}`,
            })
          }
          aria-label="Practice Writing Now"
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold shadow-lg border cursor-pointer transition-transform hover:scale-[1.03]"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-primary-text)',
            borderColor: 'var(--world-border-strong)',
          }}
        >
          <PenTool className="w-4 h-4" />
          <span>Practice Writing Now</span>
        </button>
      )}
    </div>
  );
};
