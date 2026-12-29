import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  Layers,
  Lightbulb,
  Lock,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  CardSrsState,
  LanguageCourseConfig,
  LanguageExercise,
  LanguageFlashcard,
  LanguageLessonStep,
  LanguageMistakeRecord,
  LanguageModuleId,
  LanguagePersistedState,
  LanguageSkillKey,
} from '../types/languageAcademy';
import { LanguageVisualDiagram } from './LanguageVisualDiagram';
import { safeFetchJson } from '../utils/safeApiClient';
import { useFoundation } from '../context/FoundationContext';

interface AiEvalFeedback {
  scoreEstimate: string;
  criteria: Array<{ name: string; score: string; note: string }>;
  strengths: string[];
  improvements: string[];
  upgradedSample: string;
  disclaimer: string;
}

interface SpeechRecInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const LESSON_STEPS: Array<{ id: LanguageLessonStep; label: string; short: string }> = [
  { id: 'understand', label: '1. Understand', short: 'Learn' },
  { id: 'observe', label: '2. Observe', short: 'Visuals' },
  { id: 'practice', label: '3. Practice', short: 'Guided' },
  { id: 'recall', label: '4. Recall', short: 'Memory' },
  { id: 'apply', label: '5. Apply', short: 'Produce' },
  { id: 'test', label: '6. Test', short: 'Mastery' },
];

const DEFAULT_SKILL_COUNTS: Record<LanguageSkillKey, { attempts: number; correct: number }> = {
  skill1: { attempts: 0, correct: 0 },
  skill2: { attempts: 0, correct: 0 },
  skill3: { attempts: 0, correct: 0 },
  skill4: { attempts: 0, correct: 0 },
  skill5: { attempts: 0, correct: 0 },
  skill6: { attempts: 0, correct: 0 },
};

function makeEmptyState(config: LanguageCourseConfig): LanguagePersistedState {
  return {
    selectedLevelId: config.levels[0]?.id || '',
    lessons: {},
    cards: {},
    customCards: [],
    speakingCompletedIds: [],
    examAttempts: [],
    dailyCompletedIds: [],
    mistakes: [],
    skillCounts: { ...DEFAULT_SKILL_COUNTS },
  };
}

function loadPersistedState(config: LanguageCourseConfig): LanguagePersistedState {
  try {
    const raw = window.localStorage.getItem(config.storageKey);
    if (!raw) return makeEmptyState(config);
    const parsed = JSON.parse(raw) as Partial<LanguagePersistedState>;
    const validLevel = config.levels.some((l) => l.id === parsed.selectedLevelId);
    return {
      selectedLevelId: validLevel && parsed.selectedLevelId ? parsed.selectedLevelId : config.levels[0]?.id || '',
      diagnosticResult: parsed.diagnosticResult,
      lessons: parsed.lessons && typeof parsed.lessons === 'object' ? parsed.lessons : {},
      cards: parsed.cards && typeof parsed.cards === 'object' ? parsed.cards : {},
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      speakingCompletedIds: Array.isArray(parsed.speakingCompletedIds) ? parsed.speakingCompletedIds : [],
      examAttempts: Array.isArray(parsed.examAttempts) ? parsed.examAttempts : [],
      dailyCompletedIds: Array.isArray(parsed.dailyCompletedIds) ? parsed.dailyCompletedIds : [],
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      skillCounts: {
        ...DEFAULT_SKILL_COUNTS,
        ...(parsed.skillCounts && typeof parsed.skillCounts === 'object' ? parsed.skillCounts : {}),
      },
    };
  } catch {
    return makeEmptyState(config);
  }
}

function defaultCardState(): CardSrsState {
  return {
    intervalDays: 0,
    ease: 2.5,
    reps: 0,
    dueAt: new Date(0).toISOString(),
    known: false,
    inWeakDeck: false,
    personalNote: '',
  };
}

function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/[.,!?;:。！？，；："'“”‘’()（）]/g, '').replace(/\s+/g, ' ');
}

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const LanguageAcademyWorkspace: React.FC<{ config: LanguageCourseConfig }> = ({ config }) => {
  const { setActiveMentorContext } = useFoundation();

  const [state, setState] = useState<LanguagePersistedState>(() => loadPersistedState(config));
  const [activeModule, setActiveModule] = useState<LanguageModuleId>('lessons');
  const [showDiagnostic, setShowDiagnostic] = useState(false);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(config.storageKey, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [config.storageKey, state]);

  // Reset workspace cleanly if config changes (switching pages)
  useEffect(() => {
    const loaded = loadPersistedState(config);
    setState(loaded);
    setActiveModule('lessons');
    setShowDiagnostic(false);
    setLessonStep('understand');
    setTutorReply(null);
    setTutorError(null);
    setSpeechNote(null);
    const levelObj = config.levels.find((l) => l.id === loaded.selectedLevelId) || config.levels[0];
    setSelectedLessonId(levelObj?.lessons[0]?.id || '');
    setExamSimId(config.examSims[0]?.id || '');
    setSelectedSpeakingId(config.speakingTasks[0]?.id || '');
  }, [config]);

  const activeLevel = useMemo(
    () => config.levels.find((l) => l.id === state.selectedLevelId) || config.levels[0],
    [config.levels, state.selectedLevelId]
  );

  // Module A: Lesson state
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    () => activeLevel?.lessons[0]?.id || ''
  );
  const [lessonStep, setLessonStep] = useState<LanguageLessonStep>('understand');
  const [exerciseAnswers, setExerciseAnswers] = useState<Record<string, string | number>>({});
  const [orderSelections, setOrderSelections] = useState<Record<string, string[]>>({});
  const [exerciseChecked, setExerciseChecked] = useState<Record<string, boolean>>({});
  const [hintLevels, setHintLevels] = useState<Record<string, number>>({});
  const [recallDraft, setRecallDraft] = useState('');
  const [showRecallSample, setShowRecallSample] = useState(false);
  const [applyDraft, setApplyDraft] = useState('');
  const [showApplySample, setShowApplySample] = useState(false);
  const [testAnswers, setTestAnswers] = useState<Record<string, string | number>>({});
  const [testOrderSelections, setTestOrderSelections] = useState<Record<string, string[]>>({});
  const [testSubmitted, setTestSubmitted] = useState<{ scorePct: number; correct: number; total: number } | null>(null);

  useEffect(() => {
    if (!activeLevel?.lessons.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(activeLevel?.lessons[0]?.id || '');
      setLessonStep('understand');
      setTestSubmitted(null);
    }
  }, [activeLevel, selectedLessonId]);

  const activeLesson = useMemo(
    () => activeLevel?.lessons.find((l) => l.id === selectedLessonId) || activeLevel?.lessons[0],
    [activeLevel, selectedLessonId]
  );

  // TTS helper (honest browser synthesis fallback)
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);
  const speakText = (text: string, langOverride?: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsStatus('Browser speech synthesis is unavailable in this browser.');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = langOverride || config.speechLang;
      utter.rate = config.id === 'hsk' ? 0.88 : 0.94;
      window.speechSynthesis.speak(utter);
      setTtsStatus(`Playing browser TTS (${utter.lang}) — synthesized fallback, not native studio audio.`);
    } catch {
      setTtsStatus('Could not start speech synthesis.');
    }
  };

  // Mistake logger & skill updater
  const recordSkillAttempt = (skillKey: LanguageSkillKey, isCorrect: boolean) => {
    setState((prev) => {
      const cur = prev.skillCounts[skillKey] || { attempts: 0, correct: 0 };
      return {
        ...prev,
        skillCounts: {
          ...prev.skillCounts,
          [skillKey]: {
            attempts: cur.attempts + 1,
            correct: cur.correct + (isCorrect ? 1 : 0),
          },
        },
      };
    });
  };

  const logMistake = (entry: Omit<LanguageMistakeRecord, 'id' | 'repeatCount' | 'resolved' | 'recordedAt'>) => {
    setState((prev) => {
      const existing = prev.mistakes.find(
        (m) => m.prompt === entry.prompt && m.correctAnswer === entry.correctAnswer
      );
      if (existing) {
        return {
          ...prev,
          mistakes: prev.mistakes.map((m) =>
            m.id === existing.id
              ? {
                  ...m,
                  repeatCount: m.repeatCount + 1,
                  submittedAnswer: entry.submittedAnswer,
                  resolved: false,
                  recordedAt: new Date().toISOString(),
                }
              : m
          ),
        };
      }
      const next: LanguageMistakeRecord = {
        ...entry,
        id: `mk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        repeatCount: 1,
        resolved: false,
        recordedAt: new Date().toISOString(),
      };
      return { ...prev, mistakes: [next, ...prev.mistakes].slice(0, 120) };
    });
  };

  // Evaluate an exercise item
  const checkExerciseCorrect = (
    ex: LanguageExercise,
    answerVal: string | number | undefined,
    orderVal: string[] | undefined
  ): { isCorrect: boolean; submittedDisplay: string; correctDisplay: string } => {
    if (ex.format === 'sentence_order') {
      const userArr = orderVal || [];
      const targetArr = ex.correctOrder || [];
      const isCorrect =
        userArr.length === targetArr.length && userArr.every((tok, idx) => tok === targetArr[idx]);
      return {
        isCorrect,
        submittedDisplay: userArr.join(' ') || '(no order selected)',
        correctDisplay: targetArr.join(' '),
      };
    }
    if (ex.format === 'fill_blank') {
      const str = String(answerVal ?? '').trim();
      const norm = normalizeAnswer(str);
      const accepted = (ex.acceptedAnswers || []).map(normalizeAnswer);
      return {
        isCorrect: norm.length > 0 && accepted.includes(norm),
        submittedDisplay: str || '(blank)',
        correctDisplay: (ex.acceptedAnswers || [])[0] || '',
      };
    }
    const idx = typeof answerVal === 'number' ? answerVal : -1;
    const opts = ex.options || [];
    const cIdx = ex.correctIndex ?? 0;
    return {
      isCorrect: idx === cIdx,
      submittedDisplay: idx >= 0 && opts[idx] ? opts[idx] : '(no option selected)',
      correctDisplay: opts[cIdx] || '',
    };
  };

  // Diagnostic state
  const [diagAnswers, setDiagAnswers] = useState<Record<string, number>>({});
  const submitDiagnostic = () => {
    const qs = config.diagnosticQuestions;
    if (qs.length === 0) return;
    let correct = 0;
    qs.forEach((q) => {
      if (diagAnswers[q.id] === q.correctIndex) correct += 1;
    });
    const scorePct = Math.round((correct / qs.length) * 100);
    const levels = config.levels;
    let recIdx = 0;
    if (scorePct >= 90) recIdx = Math.min(levels.length - 1, Math.floor(levels.length * 0.75));
    else if (scorePct >= 65) recIdx = Math.min(levels.length - 1, Math.floor(levels.length * 0.5));
    else if (scorePct >= 35) recIdx = Math.min(levels.length - 1, 1);
    const recommendedLevelId = levels[recIdx]?.id || levels[0].id;
    setState((prev) => ({
      ...prev,
      selectedLevelId: recommendedLevelId,
      diagnosticResult: { scorePct, recommendedLevelId, takenAt: new Date().toISOString() },
    }));
  };

  // Module B: Flashcards state
  const [cardFilter, setCardFilter] = useState<'all' | 'due' | 'weak' | 'custom'>('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [showAddCard, setShowAddCard] = useState(false);
  const [newCardTerm, setNewCardTerm] = useState('');
  const [newCardPron, setNewCardPron] = useState('');
  const [newCardMeaning, setNewCardMeaning] = useState('');
  const [newCardExample, setNewCardExample] = useState('');
  const [newCardNote, setNewCardNote] = useState('');

  const allCards = useMemo<LanguageFlashcard[]>(
    () => [...config.flashcards, ...state.customCards],
    [config.flashcards, state.customCards]
  );

  const filteredCards = useMemo(() => {
    const now = Date.now();
    return allCards.filter((card) => {
      const srs = state.cards[card.id] || defaultCardState();
      if (cardFilter === 'due') return new Date(srs.dueAt).getTime() <= now;
      if (cardFilter === 'weak') return srs.inWeakDeck;
      if (cardFilter === 'custom') return Boolean(card.isCustom);
      return true;
    });
  }, [allCards, cardFilter, state.cards]);

  const currentCard = filteredCards[cardIndex % Math.max(1, filteredCards.length)];
  const currentCardSrs = currentCard ? state.cards[currentCard.id] || defaultCardState() : defaultCardState();

  const updateCardSrs = (card: LanguageFlashcard, action: 'known' | 'again' | 'toggle_weak') => {
    setState((prev) => {
      const cur = prev.cards[card.id] || defaultCardState();
      let next: CardSrsState = { ...cur };
      if (action === 'toggle_weak') {
        next.inWeakDeck = !cur.inWeakDeck;
      } else if (action === 'known') {
        const nextReps = cur.reps + 1;
        const nextInterval = nextReps === 1 ? 1 : nextReps === 2 ? 4 : Math.max(2, Math.round(cur.intervalDays * cur.ease));
        next = {
          ...cur,
          reps: nextReps,
          intervalDays: nextInterval,
          ease: Math.min(3.0, Number((cur.ease + 0.1).toFixed(2))),
          dueAt: new Date(Date.now() + nextInterval * 86_400_000).toISOString(),
          known: true,
        };
      } else if (action === 'again') {
        next = {
          ...cur,
          reps: 0,
          intervalDays: 1,
          ease: Math.max(1.3, Number((cur.ease - 0.2).toFixed(2))),
          dueAt: new Date(Date.now() + 10 * 60_000).toISOString(),
          known: false,
          inWeakDeck: true,
        };
      }
      return { ...prev, cards: { ...prev.cards, [card.id]: next } };
    });
    if (action === 'known' || action === 'again') {
      recordSkillAttempt(card.skillKey, action === 'known');
      setCardFlipped(false);
      setCardIndex((i) => (filteredCards.length > 1 ? (i + 1) % filteredCards.length : 0));
    }
  };

  const handleAddCustomCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCardTerm.trim() || !newCardMeaning.trim()) return;
    const card: LanguageFlashcard = {
      id: `custom-${Date.now()}`,
      levelId: activeLevel?.id || 'custom',
      term: newCardTerm.trim(),
      pronunciation: newCardPron.trim() || undefined,
      meaning: newCardMeaning.trim(),
      example: newCardExample.trim() || newCardTerm.trim(),
      exampleTranslation: newCardMeaning.trim(),
      contextNote: newCardNote.trim() || 'Student custom flashcard',
      difficulty: 'Core',
      skillKey: config.skills[0]?.key || 'skill1',
      isCustom: true,
    };
    setState((prev) => ({ ...prev, customCards: [card, ...prev.customCards] }));
    setNewCardTerm('');
    setNewCardPron('');
    setNewCardMeaning('');
    setNewCardExample('');
    setNewCardNote('');
    setShowAddCard(false);
    setCardFilter('custom');
    setCardIndex(0);
  };

  // Module C: Pro Speaker state
  const [selectedSpeakingId, setSelectedSpeakingId] = useState(config.speakingTasks[0]?.id || '');
  const activeSpeaking = useMemo(
    () => config.speakingTasks.find((t) => t.id === selectedSpeakingId) || config.speakingTasks[0],
    [config.speakingTasks, selectedSpeakingId]
  );
  const [speakTranscript, setSpeakTranscript] = useState('');
  const [showSampleSpeak, setShowSampleSpeak] = useState(false);
  const [speakFeedback, setSpeakFeedback] = useState<AiEvalFeedback | null>(null);
  const [speakEvalLoading, setSpeakEvalLoading] = useState(false);
  const [speakEvalError, setSpeakEvalError] = useState<string | null>(null);
  const [speechNote, setSpeechNote] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const recRef = useRef<SpeechRecInstance | null>(null);

  const [timerMode, setTimerMode] = useState<'prep' | 'speak' | null>(null);
  const [timerLeft, setTimerLeft] = useState(0);

  useEffect(() => {
    if (!timerMode || timerLeft <= 0) {
      if (timerMode && timerLeft === 0) setTimerMode(null);
      return;
    }
    const id = window.setInterval(() => setTimerLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
  }, [timerMode, timerLeft]);

  const speechRecSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  const toggleMicDictation = () => {
    if (isRecording && recRef.current) {
      recRef.current.stop();
      setIsRecording(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setSpeechNote('Browser microphone dictation is unavailable in this browser. Type your spoken response below to receive transcript feedback.');
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = config.speechLang;
      rec.continuous = true;
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const chunks: string[] = [];
        for (let i = 0; i < ev.results.length; i += 1) {
          const item = ev.results[i]?.[0]?.transcript;
          if (item) chunks.push(item);
        }
        setSpeakTranscript((prev) => `${prev ? `${prev} ` : ''}${chunks.join(' ')}`.trim());
      };
      rec.onerror = (ev) => {
        setSpeechNote(`Dictation stopped (${ev.error || 'microphone permission needed'}). You can type your response manually.`);
        setIsRecording(false);
      };
      rec.onend = () => setIsRecording(false);
      recRef.current = rec;
      rec.start();
      setIsRecording(true);
      setSpeechNote(`Listening in ${config.speechLang}. Note: transcript dictation cannot grade exact accent, tones, or intonation from text alone.`);
    } catch {
      setSpeechNote('Could not start microphone dictation. Please type your response below.');
      setIsRecording(false);
    }
  };

  const evaluateSpeaking = async () => {
    if (!activeSpeaking || speakTranscript.trim().length < 10) {
      setSpeakEvalError('Type or dictate at least 10 characters of your spoken response first.');
      return;
    }
    setSpeakEvalLoading(true);
    setSpeakEvalError(null);
    const res = await safeFetchJson<{ feedback?: AiEvalFeedback; error?: string }>(
      '/api/language/evaluate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: config.pageTitle,
          taskKind: 'speaking',
          levelLabel: activeSpeaking.taskType,
          prompt: activeSpeaking.prompt,
          responseText: speakTranscript.trim(),
        }),
      },
      { serviceLabel: 'Language Speaking Coach', timeoutMs: 36_000 }
    );
    setSpeakEvalLoading(false);
    if (!res.ok || !res.data?.feedback) {
      setSpeakEvalError(res.error || res.data?.error || 'Could not evaluate speaking transcript.');
      return;
    }
    setSpeakFeedback(res.data.feedback);
    setState((prev) => ({
      ...prev,
      speakingCompletedIds: prev.speakingCompletedIds.includes(activeSpeaking.id)
        ? prev.speakingCompletedIds
        : [...prev.speakingCompletedIds, activeSpeaking.id],
    }));
    recordSkillAttempt(config.skills[3]?.key || 'skill4', true);
  };

  // Module D: Timed Exam Simulation state
  const [examSimId, setExamSimId] = useState(config.examSims[0]?.id || '');
  const activeExamSim = useMemo(
    () => config.examSims.find((s) => s.id === examSimId) || config.examSims[0],
    [config.examSims, examSimId]
  );
  const [examItemIdx, setExamItemIdx] = useState(0);
  const [examAnswers, setExamAnswers] = useState<Record<string, string | number>>({});
  const [examRunning, setExamRunning] = useState(false);
  const [examTimeLeft, setExamTimeLeft] = useState(() => (activeExamSim?.durationMinutes || 12) * 60);
  const [examSubmitted, setExamSubmitted] = useState<{ scorePct: number; correct: number; total: number } | null>(null);
  const [examWritingFeedback, setExamWritingFeedback] = useState<Record<string, AiEvalFeedback>>({});
  const [examWritingLoading, setExamWritingLoading] = useState<string | null>(null);
  const [examWritingError, setExamWritingError] = useState<string | null>(null);

  useEffect(() => {
    setExamItemIdx(0);
    setExamAnswers({});
    setExamRunning(false);
    setExamTimeLeft((activeExamSim?.durationMinutes || 12) * 60);
    setExamSubmitted(null);
    setExamWritingFeedback({});
    setExamWritingError(null);
  }, [activeExamSim]);

  useEffect(() => {
    if (!examRunning || examTimeLeft <= 0 || examSubmitted) return;
    const id = window.setInterval(() => {
      setExamTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [examRunning, examTimeLeft, examSubmitted]);

  const submitExamSim = () => {
    if (!activeExamSim) return;
    setExamRunning(false);
    const objectiveItems = activeExamSim.items.filter(
      (i) => i.format === 'mcq' || i.format === 'listening_mcq' || i.format === 'fill_blank'
    );
    let correct = 0;
    objectiveItems.forEach((item) => {
      const val = examAnswers[item.id];
      let isRight = false;
      let submittedStr = String(val ?? '').trim();
      let correctStr = '';
      if (item.format === 'fill_blank') {
        const norm = normalizeAnswer(submittedStr);
        isRight = norm.length > 0 && (item.acceptedAnswers || []).map(normalizeAnswer).includes(norm);
        correctStr = (item.acceptedAnswers || [])[0] || '';
      } else {
        const idx = typeof val === 'number' ? val : -1;
        isRight = idx === (item.correctIndex ?? 0);
        submittedStr = idx >= 0 ? item.options?.[idx] || '' : '(blank)';
        correctStr = item.options?.[item.correctIndex ?? 0] || '';
      }
      recordSkillAttempt(item.skillKey, isRight);
      if (isRight) {
        correct += 1;
      } else {
        logMistake({
          levelId: activeLevel?.id || '',
          sourceLabel: activeExamSim.title,
          prompt: item.prompt,
          submittedAnswer: submittedStr || '(blank)',
          correctAnswer: correctStr,
          explanation: item.explanation,
          errorCategory: item.errorCategory,
        });
      }
    });
    const total = Math.max(1, objectiveItems.length);
    const scorePct = Math.round((correct / total) * 100);
    setExamSubmitted({ scorePct, correct, total });
    setState((prev) => ({
      ...prev,
      examAttempts: [
        {
          id: `ex-${Date.now()}`,
          simId: activeExamSim.id,
          title: activeExamSim.title,
          at: new Date().toISOString(),
          scorePct,
          correct,
          total,
        },
        ...prev.examAttempts,
      ].slice(0, 30),
    }));
  };

  const evaluateExamWriting = async (itemId: string, prompt: string, responseText: string, taskKind: 'writing' | 'speaking') => {
    if (responseText.trim().length < 10) {
      setExamWritingError('Write or dictate at least 10 characters before requesting AI feedback.');
      return;
    }
    setExamWritingLoading(itemId);
    setExamWritingError(null);
    const res = await safeFetchJson<{ feedback?: AiEvalFeedback; error?: string }>(
      '/api/language/evaluate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: config.pageTitle,
          taskKind,
          levelLabel: activeExamSim?.levelLabel || activeLevel?.shortLabel || '',
          prompt,
          responseText,
        }),
      },
      { serviceLabel: 'Language Exam Evaluator', timeoutMs: 36_000 }
    );
    setExamWritingLoading(null);
    if (!res.ok || !res.data?.feedback) {
      setExamWritingError(res.error || res.data?.error || 'Could not evaluate response.');
      return;
    }
    setExamWritingFeedback((prev) => ({ ...prev, [itemId]: res.data!.feedback! }));
  };

  // Module E: Daily Challenge, Study Letters & Mistake Analytics + AI Revision Generator
  const [dailyAnswer, setDailyAnswer] = useState<Record<string, string | number>>({});
  const [dailyChecked, setDailyChecked] = useState<Record<string, boolean>>({});
  const [activeLetterId, setActiveLetterId] = useState(config.studyLetters[0]?.id || '');
  const [generatedQuestions, setGeneratedQuestions] = useState<LanguageExercise[]>([]);
  const [genAnswers, setGenAnswers] = useState<Record<string, number>>({});
  const [genChecked, setGenChecked] = useState<Record<string, boolean>>({});
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const adaptiveChallenges = useMemo(() => {
    const worstSkill = [...config.skills].sort((a, b) => {
      const ca = state.skillCounts[a.key];
      const cb = state.skillCounts[b.key];
      const pa = ca.attempts > 0 ? ca.correct / ca.attempts : 0.5;
      const pb = cb.attempts > 0 ? cb.correct / cb.attempts : 0.5;
      return pa - pb;
    })[0]?.key;
    return [...config.dailyChallenges].sort((a, b) => {
      if (a.skillKey === worstSkill && b.skillKey !== worstSkill) return -1;
      if (b.skillKey === worstSkill && a.skillKey !== worstSkill) return 1;
      return 0;
    });
  }, [config.dailyChallenges, config.skills, state.skillCounts]);

  const weakTopicsSummary = useMemo(() => {
    const counts: Record<string, number> = {};
    state.mistakes.filter((m) => !m.resolved).forEach((m) => {
      counts[m.errorCategory] = (counts[m.errorCategory] || 0) + m.repeatCount;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([topic]) => topic);
  }, [state.mistakes]);

  const generateTargetedRevision = async (topicOverride?: string) => {
    const focusTopic = topicOverride || weakTopicsSummary[0] || activeLesson?.title || config.skills[0]?.label || 'Grammar';
    setGenLoading(true);
    setGenError(null);
    const res = await safeFetchJson<{ questions?: LanguageExercise[]; error?: string }>(
      '/api/language/generate-practice',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: config.pageTitle,
          levelLabel: activeLevel?.shortLabel || '',
          focusTopic,
          count: 3,
        }),
      },
      { serviceLabel: 'Targeted Revision Generator', timeoutMs: 38_000 }
    );
    setGenLoading(false);
    if (!res.ok || !res.data?.questions?.length) {
      setGenError(res.error || res.data?.error || 'Could not generate revision questions.');
      return;
    }
    setGeneratedQuestions(res.data.questions);
    setGenAnswers({});
    setGenChecked({});
  };

  // Inline Active AI Language Tutor
  const [tutorInput, setTutorInput] = useState('');
  const [tutorReply, setTutorReply] = useState<string | null>(null);
  const [tutorActionLabel, setTutorActionLabel] = useState<string>('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);

  const askLanguageTutor = async (
    action: 'ask' | 'i_dont_understand' | 'hint' | 'university_link' | 'explain_mistake',
    extra?: { question?: string; studentAnswer?: string; correctAnswer?: string; userMessage?: string; label?: string }
  ) => {
    setTutorLoading(true);
    setTutorError(null);
    setTutorActionLabel(
      extra?.label ||
        (action === 'i_dont_understand'
          ? 'Re-teaching with a different analogy'
          : action === 'hint'
          ? 'Hint (no spoiler)'
          : action === 'university_link'
          ? 'University Readiness Connection'
          : action === 'explain_mistake'
          ? 'Mistake Diagnosis'
          : 'Tutor Explanation')
    );
    const res = await safeFetchJson<{ reply?: string; error?: string }>(
      '/api/language/tutor',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: config.pageTitle,
          levelLabel: activeLevel?.title || '',
          action,
          lessonTitle: activeLesson?.title || '',
          weakTopics: weakTopicsSummary.slice(0, 6),
          userMessage: extra?.userMessage ?? tutorInput.trim(),
          priorExplanation: action === 'i_dont_understand' ? tutorReply || activeLesson?.understand.plainExplanation.join(' ') || '' : '',
          question: extra?.question || '',
          studentAnswer: extra?.studentAnswer || '',
          correctAnswer: extra?.correctAnswer || '',
        }),
      },
      { serviceLabel: 'Language AI Tutor', timeoutMs: 34_000 }
    );
    setTutorLoading(false);
    if (!res.ok || !res.data?.reply) {
      setTutorError(res.error || res.data?.error || 'Could not reach the language tutor.');
      return;
    }
    setTutorReply(res.data.reply);
    if (action === 'ask') setTutorInput('');
  };

  // Evidence-based mastery summary stats
  const totalLessons = useMemo(
    () => config.levels.reduce((acc, lvl) => acc + lvl.lessons.length, 0),
    [config.levels]
  );
  const masteredLessonsCount = useMemo(
    () => Object.values(state.lessons).filter((l) => l.mastered).length,
    [state.lessons]
  );
  const knownCardsCount = useMemo(
    () => Object.values(state.cards).filter((c) => c.known).length,
    [state.cards]
  );
  const unresolvedMistakesCount = useMemo(
    () => state.mistakes.filter((m) => !m.resolved).length,
    [state.mistakes]
  );

  // Check if lesson is unlocked (>=75% mastery on previous lesson in same level)
  const isLessonUnlocked = (lessonIdx: number): boolean => {
    if (lessonIdx === 0) return true;
    const prevLesson = activeLevel?.lessons[lessonIdx - 1];
    if (!prevLesson) return true;
    return Boolean(state.lessons[prevLesson.id]?.mastered);
  };

  // Render an individual interactive exercise
  const renderExerciseCard = (
    ex: LanguageExercise,
    answerMap: Record<string, string | number>,
    setAnswerMap: React.Dispatch<React.SetStateAction<Record<string, string | number>>>,
    orderMap: Record<string, string[]>,
    setOrderMap: React.Dispatch<React.SetStateAction<Record<string, string[]>>>,
    checkedMap: Record<string, boolean>,
    onCheck: (ex: LanguageExercise) => void,
    isTestMode = false
  ) => {
    const isChecked = Boolean(checkedMap[ex.id]);
    const evalRes = isChecked ? checkExerciseCorrect(ex, answerMap[ex.id], orderMap[ex.id]) : null;
    const hintsShown = hintLevels[ex.id] || 0;

    return (
      <div
        key={ex.id}
        className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-4 space-y-3"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="text-sm font-medium world-text leading-relaxed">{ex.prompt}</div>
          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-[var(--world-surface-soft)] world-text-muted border border-[var(--world-border)]">
            {ex.errorCategory}
          </span>
        </div>

        {ex.format === 'listening_mcq' && ex.audioText && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => speakText(ex.audioText!, ex.audioLang)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--world-surface-soft)] transition"
            >
              <Volume2 className="w-3.5 h-3.5" /> Play Audio (Browser TTS)
            </button>
            <span className="text-[11px] world-text-muted">Synthesized voice fallback — not official studio recording.</span>
          </div>
        )}

        {(ex.format === 'mcq' || ex.format === 'listening_mcq') && ex.options && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ex.options.map((opt, idx) => {
              const selected = answerMap[ex.id] === idx;
              const isCorrectOpt = idx === ex.correctIndex;
              let borderClass = 'border-[var(--world-border)] bg-[var(--world-surface-soft)]';
              if (selected && !isChecked) borderClass = 'border-[var(--accent-primary)] bg-[var(--world-surface)] ring-1 ring-[var(--accent-primary)]';
              if (isChecked && isCorrectOpt) borderClass = 'border-[var(--accent-sage)] bg-emerald-500/10';
              if (isChecked && selected && !isCorrectOpt) borderClass = 'border-rose-500 bg-rose-500/10';
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAnswerMap((prev) => ({ ...prev, [ex.id]: idx }))}
                  className={`text-left rounded-lg border px-3 py-2 text-xs world-text transition ${borderClass}`}
                >
                  <span className="font-semibold mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        {ex.format === 'fill_blank' && (
          <input
            type="text"
            value={String(answerMap[ex.id] ?? '')}
            onChange={(e) => setAnswerMap((prev) => ({ ...prev, [ex.id]: e.target.value }))}
            placeholder="Type your exact answer..."
            className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2 text-sm world-text focus:outline-none focus:border-[var(--accent-primary)]"
          />
        )}

        {ex.format === 'sentence_order' && ex.orderTokens && (
          <div className="space-y-2.5">
            <div className="min-h-[44px] rounded-lg border border-dashed border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2 flex flex-wrap gap-1.5 items-center">
              {(orderMap[ex.id] || []).length === 0 && (
                <span className="text-[11px] world-text-muted">Tap tokens below in order to build the sentence.</span>
              )}
              {(orderMap[ex.id] || []).map((tok, i) => (
                <button
                  key={`${tok}-${i}`}
                  type="button"
                  onClick={() =>
                    setOrderMap((prev) => ({
                      ...prev,
                      [ex.id]: (prev[ex.id] || []).filter((_, idx) => idx !== i),
                    }))
                  }
                  className="rounded-md bg-[var(--accent-primary)] text-white px-2.5 py-1 text-xs font-medium"
                >
                  {tok} ×
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ex.orderTokens.map((tok, i) => {
                const usedCount = (orderMap[ex.id] || []).filter((t) => t === tok).length;
                const availCount = ex.orderTokens!.filter((t) => t === tok).length;
                const disabled = usedCount >= availCount;
                return (
                  <button
                    key={`${tok}-pool-${i}`}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      setOrderMap((prev) => ({
                        ...prev,
                        [ex.id]: [...(prev[ex.id] || []), tok],
                      }))
                    }
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                      disabled
                        ? 'opacity-40 border-[var(--world-border)] cursor-not-allowed'
                        : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--accent-primary)] world-text'
                    }`}
                  >
                    {tok}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setOrderMap((prev) => ({ ...prev, [ex.id]: [] }))}
                className="text-[11px] world-text-muted underline ml-2"
              >
                Reset order
              </button>
            </div>
          </div>
        )}

        {!isTestMode && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onCheck(ex)}
              className="world-btn-primary px-3 py-1.5 rounded-lg text-xs font-medium"
            >
              Check Answer
            </button>
            {ex.hints.length > 0 && hintsShown < ex.hints.length && (
              <button
                type="button"
                onClick={() => setHintLevels((prev) => ({ ...prev, [ex.id]: hintsShown + 1 }))}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--world-border)] px-3 py-1.5 text-xs world-text-muted hover:text-[var(--world-text)]"
              >
                <Lightbulb className="w-3.5 h-3.5" /> Hint ({hintsShown}/{ex.hints.length})
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                askLanguageTutor('hint', {
                  question: ex.prompt,
                  label: 'AI Hint (No Spoiler)',
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--world-border)] px-3 py-1.5 text-xs world-text-muted hover:text-[var(--accent-primary)]"
            >
              <Sparkles className="w-3.5 h-3.5" /> AI Hint
            </button>
          </div>
        )}

        {hintsShown > 0 && !isTestMode && (
          <div className="rounded-lg bg-[var(--world-surface-soft)] border border-[var(--world-border)] p-2.5 space-y-1">
            {ex.hints.slice(0, hintsShown).map((h, i) => (
              <div key={i} className="text-xs world-text-muted">
                <strong className="world-text">Hint {i + 1}:</strong> {h}
              </div>
            ))}
          </div>
        )}

        {isChecked && evalRes && (
          <div
            className={`rounded-lg border p-3 text-xs space-y-1 ${
              evalRes.isCorrect
                ? 'border-[var(--accent-sage)] bg-emerald-500/10'
                : 'border-rose-500/60 bg-rose-500/10'
            }`}
          >
            <div className="font-semibold flex items-center gap-1.5 world-text">
              {evalRes.isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Correct!
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-rose-500" /> Not quite — Correct answer: {evalRes.correctDisplay}
                </>
              )}
            </div>
            <p className="world-text-muted leading-relaxed">{ex.explanation}</p>
            {!evalRes.isCorrect && (
              <button
                type="button"
                onClick={() =>
                  askLanguageTutor('explain_mistake', {
                    question: ex.prompt,
                    studentAnswer: evalRes.submittedDisplay,
                    correctAnswer: evalRes.correctDisplay,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline pt-1"
              >
                <Sparkles className="w-3 h-3" /> Ask AI Tutor to diagnose this mistake
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  // Submit independent test quiz for active lesson
  const submitLessonTest = () => {
    if (!activeLesson) return;
    const quiz = activeLesson.testQuiz;
    if (quiz.length === 0) return;
    let correct = 0;
    const newChecked: Record<string, boolean> = {};
    quiz.forEach((ex) => {
      newChecked[ex.id] = true;
      const res = checkExerciseCorrect(ex, testAnswers[ex.id], testOrderSelections[ex.id]);
      recordSkillAttempt(ex.skillKey, res.isCorrect);
      if (res.isCorrect) {
        correct += 1;
      } else {
        logMistake({
          levelId: activeLesson.levelId,
          sourceLabel: `${activeLevel?.shortLabel || ''} · ${activeLesson.title} Test`,
          prompt: ex.prompt,
          submittedAnswer: res.submittedDisplay,
          correctAnswer: res.correctDisplay,
          explanation: ex.explanation,
          errorCategory: ex.errorCategory,
        });
      }
    });
    setExerciseChecked((prev) => ({ ...prev, ...newChecked }));
    const scorePct = Math.round((correct / quiz.length) * 100);
    setTestSubmitted({ scorePct, correct, total: quiz.length });
    setState((prev) => {
      const cur = prev.lessons[activeLesson.id] || {
        practiceSolvedIds: [],
        recallDone: false,
        applyDone: false,
        testAttempts: [],
        bestTestScore: 0,
        mastered: false,
      };
      const best = Math.max(cur.bestTestScore, scorePct);
      return {
        ...prev,
        lessons: {
          ...prev.lessons,
          [activeLesson.id]: {
            ...cur,
            testAttempts: [
              ...cur.testAttempts,
              { at: new Date().toISOString(), scorePct, correct, total: quiz.length },
            ].slice(-12),
            bestTestScore: best,
            mastered: cur.mastered || scorePct >= 75,
          },
        },
      };
    });
  };

  const renderFeedbackCard = (fb: AiEvalFeedback) => (
    <div className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--world-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold world-text">Unofficial Practice Feedback</div>
        <span className="rounded-md bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold">
          {fb.scoreEstimate}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {fb.criteria.map((c, i) => (
          <div key={i} className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5 space-y-0.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold world-text">
              <span>{c.name}</span>
              <span className="text-[var(--accent-primary)]">{c.score}</span>
            </div>
            <p className="text-[11px] world-text-muted leading-snug">{c.note}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="space-y-1">
          <div className="font-semibold text-emerald-600 dark:text-emerald-400">Strengths</div>
          <ul className="list-disc pl-4 space-y-0.5 world-text-muted">
            {fb.strengths.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
        <div className="space-y-1">
          <div className="font-semibold text-amber-600 dark:text-amber-400">Priority Improvements</div>
          <ul className="list-disc pl-4 space-y-0.5 world-text-muted">
            {fb.improvements.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      </div>
      {fb.upgradedSample && (
        <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5 text-xs space-y-0.5">
          <div className="font-semibold world-text">Upgraded Sample Version</div>
          <div className="world-text-muted leading-relaxed">{fb.upgradedSample}</div>
        </div>
      )}
      <div className="text-[11px] world-text-muted italic">{fb.disclaimer}</div>
    </div>
  );

  const activeExamItem = activeExamSim?.items[examItemIdx];
  const activeLetter = config.studyLetters.find((l) => l.id === activeLetterId) || config.studyLetters[0];

  return (
    <div className="space-y-5 motion-page-enter">
      {/* Header & Official Exam Context */}
      <section className="world-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-primary)]">
              JLPTMatome-Style Language Academy · Evidence-Based Mastery
            </div>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold world-text">
              {config.pageTitle}
            </h1>
            <p className="text-sm world-text-muted leading-relaxed">{config.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowDiagnostic((v) => !v)}
              className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] px-3.5 py-2 text-xs font-medium world-text hover:border-[var(--accent-primary)] transition"
            >
              {showDiagnostic ? 'Hide Diagnostic' : 'Take Level Diagnostic'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveMentorContext({
                  lessonTitle: `${config.pageTitle} — ${activeLevel?.shortLabel || ''}: ${activeLesson?.title || ''}`,
                  missedConceptTag: weakTopicsSummary[0] || undefined,
                  missedStandardExplanation: config.universityConnectionNote,
                });
              }}
              className="world-btn-primary rounded-xl px-3.5 py-2 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> Sync to Astra
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {config.officialExamSummary.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2"
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide world-text-muted">
                {item.label}
              </div>
              <div className="text-xs font-semibold world-text mt-0.5">{item.value}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] world-text-muted border-t border-[var(--world-border)] pt-3">
          <span>{config.officialDisclaimer}</span>
          {ttsStatus && <span className="text-[var(--accent-primary)]">{ttsStatus}</span>}
        </div>
      </section>

      {/* Diagnostic Panel (optional, never blocks beginner route) */}
      {showDiagnostic && (
        <section className="world-panel p-5 space-y-4 border-[var(--accent-primary)]/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Placement Diagnostic (Optional)
              </h2>
              <p className="text-xs world-text-muted">
                Answer to get a recommended starting level. You can always start from the very beginning or jump manually.
              </p>
            </div>
            {state.diagnosticResult && (
              <div className="text-xs font-semibold text-[var(--accent-sage)]">
                Last diagnostic: {state.diagnosticResult.scorePct}% →{' '}
                {config.levels.find((l) => l.id === state.diagnosticResult?.recommendedLevelId)?.shortLabel}
              </div>
            )}
          </div>
          <div className="space-y-3">
            {config.diagnosticQuestions.map((q, qIdx) => (
              <div key={q.id} className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-2">
                <div className="text-xs font-medium world-text">
                  {qIdx + 1}. {q.prompt}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(q.options || []).map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setDiagAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                      className={`text-left rounded-lg border px-2.5 py-1.5 text-xs transition ${
                        diagAnswers[q.id] === idx
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 font-medium world-text'
                          : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={submitDiagnostic}
              className="world-btn-primary rounded-xl px-4 py-2 text-xs font-medium"
            >
              Score &amp; Recommend Starting Level
            </button>
            <button
              type="button"
              onClick={() => {
                setState((prev) => ({ ...prev, selectedLevelId: config.levels[0].id }));
                setShowDiagnostic(false);
              }}
              className="rounded-xl border border-[var(--world-border)] px-4 py-2 text-xs world-text-muted hover:text-[var(--world-text)]"
            >
              Start from Beginner Route ({config.levels[0]?.shortLabel})
            </button>
          </div>
        </section>
      )}

      {/* JLPTMatome-Style Top Level Progression Selector */}
      <section className="world-panel p-3 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-semibold world-text">Level Progression Path</div>
          <div className="text-[11px] world-text-muted">
            {masteredLessonsCount}/{totalLessons} lessons mastered · {knownCardsCount} cards known · {unresolvedMistakesCount} active mistakes
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
          {config.levels.map((lvl) => {
            const active = lvl.id === activeLevel?.id;
            const lvlMastered = lvl.lessons.filter((l) => state.lessons[l.id]?.mastered).length;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  setState((prev) => ({ ...prev, selectedLevelId: lvl.id }));
                  setSelectedLessonId(lvl.lessons[0]?.id || '');
                  setLessonStep('understand');
                  setTestSubmitted(null);
                }}
                className={`rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                    : 'border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--accent-primary)]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold world-text">{lvl.shortLabel}</span>
                  <span className="text-[10px] world-text-muted">
                    {lvlMastered}/{lvl.lessons.length}
                  </span>
                </div>
                <div className="text-[10px] text-[var(--accent-primary)] font-medium mt-0.5 truncate">
                  {lvl.scoreBadge}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Evidence-Based Language Mastery Dashboard (6 counters, never inflated on view) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {config.skills.map((skill) => {
          const stats = state.skillCounts[skill.key] || { attempts: 0, correct: 0 };
          const pct = stats.attempts > 0 ? Math.round((stats.correct / stats.attempts) * 100) : null;
          return (
            <div key={skill.key} className="world-panel p-3 space-y-1.5" title={skill.description}>
              <div className="text-[10px] font-semibold uppercase tracking-wide world-text-muted truncate">
                {skill.shortLabel}
              </div>
              <div className="text-lg font-bold world-text">
                {pct === null ? '—' : `${pct}%`}
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--world-surface-soft)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-sage)] transition-all"
                  style={{ width: `${pct ?? 0}%` }}
                />
              </div>
              <div className="text-[10px] world-text-muted">
                {stats.attempts === 0
                  ? 'No graded attempts yet'
                  : `${stats.correct}/${stats.attempts} verified`}
              </div>
            </div>
          );
        })}
      </section>

      {/* Five Core Modules + Verified Resources Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--world-border)] pb-2">
        {(
          [
            { id: 'lessons', label: 'A. Lessons', icon: BookOpen },
            { id: 'flashcards', label: 'B. Flashcards & Decks', icon: Layers },
            { id: 'speaking', label: 'C. Pro Speaker', icon: Mic },
            { id: 'exam', label: 'D. Timed Exam Sim', icon: Clock },
            { id: 'daily_mistakes', label: `E. Daily & Mistakes${unresolvedMistakesCount ? ` (${unresolvedMistakesCount})` : ''}`, icon: Target },
            { id: 'resources', label: 'Verified Resources', icon: ExternalLink },
          ] as Array<{ id: LanguageModuleId; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveModule(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium border transition ${
                active
                  ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                  : 'bg-[var(--world-surface)] world-text-muted border-[var(--world-border)] hover:border-[var(--accent-primary)] hover:text-[var(--world-text)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* ========================= MODULE A: STEP-BY-STEP LESSONS ========================= */}
      {activeModule === 'lessons' && activeLevel && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Level Lesson Tree */}
          <aside className="lg:col-span-4 space-y-2.5">
            <div className="world-panel p-4 space-y-3">
              <div>
                <div className="text-xs font-bold world-text">{activeLevel.title}</div>
                <p className="text-[11px] world-text-muted mt-1 leading-relaxed">{activeLevel.description}</p>
              </div>
              <div className="space-y-2">
                {activeLevel.lessons.map((lesson, idx) => {
                  const unlocked = isLessonUnlocked(idx);
                  const prog = state.lessons[lesson.id];
                  const selected = lesson.id === activeLesson?.id;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        setSelectedLessonId(lesson.id);
                        setLessonStep('understand');
                        setTestSubmitted(null);
                      }}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        selected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                          : unlocked
                          ? 'border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--accent-primary)]/60'
                          : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-semibold world-text">{lesson.title}</div>
                        {!unlocked ? (
                          <Lock className="w-3.5 h-3.5 world-text-muted shrink-0" />
                        ) : prog?.mastered ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 world-text-muted shrink-0" />
                        )}
                      </div>
                      <div className="text-[11px] world-text-muted mt-1 line-clamp-2">{lesson.summary}</div>
                      <div className="flex items-center justify-between text-[10px] world-text-muted mt-1.5">
                        <span>~{lesson.estimatedMinutes} min</span>
                        <span>
                          {prog?.testAttempts?.length
                            ? `Best test: ${prog.bestTestScore}%${prog.mastered ? ' (Mastered)' : ''}`
                            : unlocked
                            ? 'Ready to study'
                            : 'Score ≥75% on prior test'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-2.5 text-[11px] world-text-muted">
                <strong className="world-text">University Link:</strong> {config.universityConnectionNote}
              </div>
            </div>
          </aside>

          {/* Active Lesson 6-Step Cycle */}
          <main className="lg:col-span-8 space-y-4">
            {activeLesson && (
              <div className="world-panel p-5 space-y-4">
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-primary)]">
                    {activeLevel.shortLabel} · {LESSON_STEPS.find((s) => s.id === lessonStep)?.label}
                  </div>
                  <h2 className="font-serif-display text-xl font-semibold world-text">
                    {activeLesson.title}
                  </h2>
                  <p className="text-xs world-text-muted">{activeLesson.summary}</p>
                </div>

                {/* 6-step cycle pills */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {LESSON_STEPS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setLessonStep(st.id)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                        lessonStep === st.id
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                          : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted hover:text-[var(--world-text)]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {/* STEP 1: UNDERSTAND */}
                {lessonStep === 'understand' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/5 p-4 text-sm world-text leading-relaxed">
                      {activeLesson.understand.hook}
                    </div>
                    <div className="space-y-2.5 text-sm world-text-muted leading-relaxed">
                      {activeLesson.understand.plainExplanation.map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </div>
                    <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-1">
                      <div className="text-xs font-bold text-[var(--accent-primary)]">
                        {activeLesson.understand.keyRuleTitle}
                      </div>
                      <p className="text-xs world-text leading-relaxed">{activeLesson.understand.keyRuleBody}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setLessonStep('observe')}
                        className="world-btn-primary rounded-xl px-4 py-2 text-xs font-medium"
                      >
                        Next: 2. Observe Visuals &amp; Examples →
                      </button>
                      <button
                        type="button"
                        onClick={() => askLanguageTutor('i_dont_understand')}
                        className="rounded-xl border border-[var(--world-border)] px-4 py-2 text-xs world-text hover:border-[var(--accent-primary)] inline-flex items-center gap-1.5"
                      >
                        <HelpCircle className="w-3.5 h-3.5" /> I don&apos;t understand (re-teach differently)
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: OBSERVE */}
                {lessonStep === 'observe' && (
                  <div className="space-y-4">
                    {activeLesson.observe.diagram && (
                      <LanguageVisualDiagram
                        spec={activeLesson.observe.diagram}
                        onSpeak={(txt, lang) => speakText(txt, lang)}
                      />
                    )}

                    <div className="space-y-2">
                      <div className="text-xs font-bold world-text">Core Vocabulary &amp; Patterns</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {activeLesson.observe.vocabOrPatterns.map((v, i) => (
                          <div
                            key={i}
                            className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-1"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-sm font-semibold world-text">{v.term}</div>
                                {v.pronunciation && (
                                  <div className="text-[11px] text-[var(--accent-primary)]">{v.pronunciation}</div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => speakText(v.term)}
                                className="p-1 rounded-md border border-[var(--world-border)] hover:border-[var(--accent-primary)]"
                                title="Play browser TTS"
                              >
                                <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                              </button>
                            </div>
                            <div className="text-xs font-medium world-text">{v.meaning}</div>
                            <div className="text-[11px] world-text-muted">{v.usageNote}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold world-text">Everyday vs Academic Examples</div>
                      {activeLesson.observe.examples.map((ex, i) => (
                        <div key={i} className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[var(--world-surface-soft)] text-[var(--accent-primary)]">
                              {ex.register}
                            </span>
                            <button
                              type="button"
                              onClick={() => speakText(ex.target)}
                              className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] hover:underline"
                            >
                              <Volume2 className="w-3 h-3" /> Hear
                            </button>
                          </div>
                          <div className="text-sm font-medium world-text">{ex.target}</div>
                          {ex.pronunciation && <div className="text-[11px] world-text-muted">{ex.pronunciation}</div>}
                          <div className="text-xs world-text-muted">{ex.translation}</div>
                          <div className="text-[11px] text-[var(--accent-sage)]">{ex.structureNote}</div>
                        </div>
                      ))}
                    </div>

                    {activeLesson.observe.conversation.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold world-text">Mini Dialogue</div>
                        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 space-y-2">
                          {activeLesson.observe.conversation.map((line, i) => (
                            <div key={i} className="text-xs space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[var(--accent-primary)]">{line.speaker}:</span>
                                <span className="world-text font-medium">{line.text}</span>
                                <button
                                  type="button"
                                  onClick={() => speakText(line.text)}
                                  className="text-[var(--accent-primary)]"
                                  title="Play line"
                                >
                                  <Volume2 className="w-3 h-3" />
                                </button>
                              </div>
                              {line.pronunciation && <div className="pl-12 text-[11px] world-text-muted">{line.pronunciation}</div>}
                              <div className="pl-12 text-[11px] world-text-muted italic">{line.meaning}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="text-xs font-bold world-text">Worked Examples</div>
                      {activeLesson.workedExamples.map((we, i) => (
                        <div key={i} className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3.5 space-y-2">
                          <div className="text-xs font-bold world-text">{we.title}</div>
                          <div className="text-xs world-text-muted">{we.prompt}</div>
                          <ol className="list-decimal pl-5 space-y-1 text-xs world-text-muted">
                            {we.steps.map((s, si) => <li key={si}>{s}</li>)}
                          </ol>
                          <div className="text-xs font-semibold text-[var(--accent-sage)]">Result: {we.result}</div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 text-xs world-text-muted">
                      <strong className="world-text">Academic Note:</strong> {activeLesson.observe.academicNote}
                    </div>

                    <button
                      type="button"
                      onClick={() => setLessonStep('practice')}
                      className="world-btn-primary rounded-xl px-4 py-2 text-xs font-medium"
                    >
                      Next: 3. Guided Practice →
                    </button>
                  </div>
                )}

                {/* STEP 3: PRACTICE */}
                {lessonStep === 'practice' && (
                  <div className="space-y-3">
                    <p className="text-xs world-text-muted">
                      Try each guided question using progressive hints. Incorrect answers are saved automatically to your Mistake Notebook.
                    </p>
                    {activeLesson.practice.map((ex) =>
                      renderExerciseCard(
                        ex,
                        exerciseAnswers,
                        setExerciseAnswers,
                        orderSelections,
                        setOrderSelections,
                        exerciseChecked,
                        (item) => {
                          setExerciseChecked((prev) => ({ ...prev, [item.id]: true }));
                          const evalRes = checkExerciseCorrect(item, exerciseAnswers[item.id], orderSelections[item.id]);
                          recordSkillAttempt(item.skillKey, evalRes.isCorrect);
                          if (!evalRes.isCorrect) {
                            logMistake({
                              levelId: activeLesson.levelId,
                              sourceLabel: `${activeLevel.shortLabel} · ${activeLesson.title} Practice`,
                              prompt: item.prompt,
                              submittedAnswer: evalRes.submittedDisplay,
                              correctAnswer: evalRes.correctDisplay,
                              explanation: item.explanation,
                              errorCategory: item.errorCategory,
                            });
                          } else {
                            setState((prev) => {
                              const cur = prev.lessons[activeLesson.id] || {
                                practiceSolvedIds: [],
                                recallDone: false,
                                applyDone: false,
                                testAttempts: [],
                                bestTestScore: 0,
                                mastered: false,
                              };
                              return {
                                ...prev,
                                lessons: {
                                  ...prev.lessons,
                                  [activeLesson.id]: {
                                    ...cur,
                                    practiceSolvedIds: cur.practiceSolvedIds.includes(item.id)
                                      ? cur.practiceSolvedIds
                                      : [...cur.practiceSolvedIds, item.id],
                                  },
                                },
                              };
                            });
                          }
                        }
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => setLessonStep('recall')}
                      className="world-btn-primary rounded-xl px-4 py-2 text-xs font-medium"
                    >
                      Next: 4. Active Recall →
                    </button>
                  </div>
                )}

                {/* STEP 4: RECALL */}
                {lessonStep === 'recall' && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2">
                      <div className="text-xs font-bold world-text">Recall Prompt (without peeking!)</div>
                      <p className="text-sm world-text">{activeLesson.recallPrompt.prompt}</p>
                      <div className="text-[11px] world-text-muted">
                        Target points to cover: {activeLesson.recallPrompt.targetKeyPoints.join(' · ')}
                      </div>
                    </div>
                    <textarea
                      rows={4}
                      value={recallDraft}
                      onChange={(e) => setRecallDraft(e.target.value)}
                      placeholder="Write the rule/pattern from memory in your own words..."
                      className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 text-sm world-text focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={recallDraft.trim().length < 10}
                        onClick={() => {
                          setShowRecallSample(true);
                          setState((prev) => {
                            const cur = prev.lessons[activeLesson.id] || {
                              practiceSolvedIds: [],
                              recallDone: false,
                              applyDone: false,
                              testAttempts: [],
                              bestTestScore: 0,
                              mastered: false,
                            };
                            return { ...prev, lessons: { ...prev.lessons, [activeLesson.id]: { ...cur, recallDone: true } } };
                          });
                        }}
                        className="world-btn-primary rounded-xl px-4 py-2 text-xs font-medium disabled:opacity-50"
                      >
                        Reveal &amp; Compare Sample Answer
                      </button>
                      <button
                        type="button"
                        onClick={() => setLessonStep('apply')}
                        className="rounded-xl border border-[var(--world-border)] px-4 py-2 text-xs world-text"
                      >
                        Next: 5. Apply →
                      </button>
                    </div>
                    {showRecallSample && (
                      <div className="rounded-xl border border-[var(--accent-sage)] bg-emerald-500/10 p-3.5 text-xs space-y-1">
                        <div className="font-bold world-text">Model Recall Explanation</div>
                        <p className="world-text-muted leading-relaxed">{activeLesson.recallPrompt.sampleAnswer}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 5: APPLY */}
                {lessonStep === 'apply' && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2">
                      <div className="text-xs font-bold world-text">Production Task</div>
                      <p className="text-sm world-text">{activeLesson.applyTask.prompt}</p>
                      <div className="text-[11px] world-text-muted">
                        Try using: {activeLesson.applyTask.targetPhrases.join(' · ')}
                      </div>
                    </div>
                    <textarea
                      rows={4}
                      value={applyDraft}
                      onChange={(e) => setApplyDraft(e.target.value)}
                      placeholder="Write your original response here..."
                      className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 text-sm world-text focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={applyDraft.trim().length < 10}
                        onClick={() => {
                          setShowApplySample(true);
                          setState((prev) => {
                            const cur = prev.lessons[activeLesson.id] || {
                              practiceSolvedIds: [],
                              recallDone: false,
                              applyDone: false,
                              testAttempts: [],
                              bestTestScore: 0,
                              mastered: false,
                            };
                            return { ...prev, lessons: { ...prev.lessons, [activeLesson.id]: { ...cur, applyDone: true } } };
                          });
                        }}
                        className="world-btn-primary rounded-xl px-4 py-2 text-xs font-medium disabled:opacity-50"
                      >
                        Compare with Model Output
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askLanguageTutor('ask', {
                            userMessage: `Please review my lesson response for "${activeLesson.title}". Prompt: ${activeLesson.applyTask.prompt}. My draft: ${applyDraft}`,
                            label: 'AI Draft Review',
                          })
                        }
                        className="rounded-xl border border-[var(--accent-primary)] px-3.5 py-2 text-xs text-[var(--accent-primary)] inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Ask AI Tutor to check
                      </button>
                      <button
                        type="button"
                        onClick={() => setLessonStep('test')}
                        className="rounded-xl border border-[var(--world-border)] px-4 py-2 text-xs world-text"
                      >
                        Next: 6. Mastery Test →
                      </button>
                    </div>
                    {showApplySample && (
                      <div className="rounded-xl border border-[var(--accent-sage)] bg-emerald-500/10 p-3.5 text-xs space-y-1">
                        <div className="font-bold world-text">Model Response</div>
                        <p className="world-text-muted leading-relaxed">{activeLesson.applyTask.sampleResponse}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 6: TEST */}
                {lessonStep === 'test' && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 text-xs world-text-muted">
                      Score <strong className="world-text">≥ 75%</strong> to mark this lesson mastered and unlock the next lesson in {activeLevel.shortLabel}. Completed lessons stay revisitable anytime.
                    </div>
                    {activeLesson.testQuiz.map((ex) =>
                      renderExerciseCard(
                        ex,
                        testAnswers,
                        setTestAnswers,
                        testOrderSelections,
                        setTestOrderSelections,
                        testSubmitted ? exerciseChecked : {},
                        () => undefined,
                        true
                      )
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={submitLessonTest}
                        className="world-btn-primary rounded-xl px-4 py-2 text-xs font-medium"
                      >
                        Submit Mastery Test
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTestAnswers({});
                          setTestOrderSelections({});
                          setTestSubmitted(null);
                        }}
                        className="rounded-xl border border-[var(--world-border)] px-3.5 py-2 text-xs world-text-muted inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset Quiz
                      </button>
                    </div>
                    {testSubmitted && (
                      <div
                        className={`rounded-xl border p-4 space-y-2 ${
                          testSubmitted.scorePct >= 75
                            ? 'border-[var(--accent-sage)] bg-emerald-500/10'
                            : 'border-amber-500/60 bg-amber-500/10'
                        }`}
                      >
                        <div className="text-sm font-bold world-text">
                          Score: {testSubmitted.scorePct}% ({testSubmitted.correct}/{testSubmitted.total}){' '}
                          {testSubmitted.scorePct >= 75 ? '— Lesson Mastered & Next Unlocked!' : '— Review errors and retry for ≥75%'}
                        </div>
                        <div className="text-xs world-text-muted">
                          <strong className="world-text">Next recommendation:</strong> {activeLesson.nextRecommendation}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      )}

      {/* ========================= MODULE B: SMART FLASHCARDS & CUSTOM DECKS ========================= */}
      {activeModule === 'flashcards' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: `All (${allCards.length})` },
                    { id: 'due', label: 'Due Now' },
                    { id: 'weak', label: 'Weak Points Deck' },
                    { id: 'custom', label: `Custom (${state.customCards.length})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setCardFilter(f.id);
                      setCardIndex(0);
                      setCardFlipped(false);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      cardFilter === f.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowAddCard((v) => !v)}
                className="world-btn-primary rounded-lg px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Custom Card
              </button>
            </div>

            {currentCard ? (
              <div className="world-panel p-6 space-y-5">
                <div className="flex items-center justify-between text-xs world-text-muted">
                  <span>
                    Card {(cardIndex % filteredCards.length) + 1} of {filteredCards.length} · {currentCard.difficulty}
                  </span>
                  <span>
                    Interval: {currentCardSrs.intervalDays || 0}d · Ease: {currentCardSrs.ease.toFixed(1)}
                    {currentCardSrs.inWeakDeck ? ' · In Weak Deck' : ''}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setCardFlipped((v) => !v)}
                  className="w-full min-h-[210px] rounded-2xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-6 flex flex-col items-center justify-center text-center gap-3 hover:border-[var(--accent-primary)] transition"
                >
                  {!cardFlipped ? (
                    <>
                      <div className="text-3xl font-bold world-text">{currentCard.term}</div>
                      {currentCard.pronunciation && (
                        <div className="text-sm text-[var(--accent-primary)]">{currentCard.pronunciation}</div>
                      )}
                      <div className="text-[11px] world-text-muted">Tap card to flip for meaning &amp; example</div>
                    </>
                  ) : (
                    <>
                      <div className="text-xl font-bold world-text">{currentCard.meaning}</div>
                      <div className="text-sm world-text max-w-lg">{currentCard.example}</div>
                      <div className="text-xs world-text-muted max-w-lg">{currentCard.exampleTranslation}</div>
                      <div className="text-[11px] text-[var(--accent-sage)]">{currentCard.contextNote}</div>
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => speakText(currentCard.term)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--world-border)] px-3 py-2 text-xs world-text hover:border-[var(--accent-primary)]"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Listen (TTS)
                  </button>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateCardSrs(currentCard, 'again')}
                      className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      Review Again (1d)
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCardSrs(currentCard, 'toggle_weak')}
                      className="rounded-lg border border-[var(--world-border)] px-3 py-2 text-xs world-text"
                    >
                      {currentCardSrs.inWeakDeck ? 'Remove from Weak Deck' : 'Save to Weak Points'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCardSrs(currentCard, 'known')}
                      className="rounded-lg bg-emerald-600 text-white px-3 py-2 text-xs font-medium"
                    >
                      Mark as Known
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold world-text-muted">Personal Memory Note</label>
                  <input
                    type="text"
                    value={currentCardSrs.personalNote}
                    onChange={(e) => {
                      const val = e.target.value;
                      setState((prev) => {
                        const cur = prev.cards[currentCard.id] || defaultCardState();
                        return {
                          ...prev,
                          cards: { ...prev.cards, [currentCard.id]: { ...cur, personalNote: val } },
                        };
                      });
                    }}
                    placeholder="Add a mnemonic, nuance, or exam trap reminder..."
                    className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 text-xs world-text"
                  />
                </div>
              </div>
            ) : (
              <div className="world-panel p-8 text-center text-xs world-text-muted">
                No cards match this filter yet.
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-4">
            {showAddCard && (
              <form onSubmit={handleAddCustomCard} className="world-panel p-4 space-y-2.5">
                <div className="text-xs font-bold world-text">Create Custom Flashcard</div>
                <input
                  required
                  value={newCardTerm}
                  onChange={(e) => setNewCardTerm(e.target.value)}
                  placeholder="Word or phrase *"
                  className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 text-xs world-text"
                />
                <input
                  value={newCardPron}
                  onChange={(e) => setNewCardPron(e.target.value)}
                  placeholder="Pinyin / pronunciation (optional)"
                  className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 text-xs world-text"
                />
                <input
                  required
                  value={newCardMeaning}
                  onChange={(e) => setNewCardMeaning(e.target.value)}
                  placeholder="Meaning *"
                  className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 text-xs world-text"
                />
                <input
                  value={newCardExample}
                  onChange={(e) => setNewCardExample(e.target.value)}
                  placeholder="Example sentence (optional)"
                  className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 text-xs world-text"
                />
                <input
                  value={newCardNote}
                  onChange={(e) => setNewCardNote(e.target.value)}
                  placeholder="Context / grammar note"
                  className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 text-xs world-text"
                />
                <button type="submit" className="w-full world-btn-primary rounded-lg py-2 text-xs font-medium">
                  Save to Custom Deck
                </button>
              </form>
            )}

            <div className="world-panel p-4 space-y-2 text-xs">
              <div className="font-bold world-text">Spaced Repetition Queue</div>
              <div className="flex justify-between world-text-muted">
                <span>Known cards:</span>
                <span className="font-semibold world-text">{knownCardsCount} / {allCards.length}</span>
              </div>
              <div className="flex justify-between world-text-muted">
                <span>Weak Points Deck:</span>
                <span className="font-semibold world-text">
                  {Object.values(state.cards).filter((c) => c.inWeakDeck).length}
                </span>
              </div>
              <p className="text-[11px] world-text-muted leading-relaxed pt-1">
                Intervals grow automatically when you press <strong>Mark as Known</strong> and reset to 1 day when you press <strong>Review Again</strong>. Opening a card never inflates mastery.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* ========================= MODULE C: PRO SPEAKER & PRONUNCIATION ========================= */}
      {activeModule === 'speaking' && activeSpeaking && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <aside className="lg:col-span-4 space-y-2">
            {config.speakingTasks.map((task) => {
              const done = state.speakingCompletedIds.includes(task.id);
              const selected = task.id === activeSpeaking.id;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    setSelectedSpeakingId(task.id);
                    setSpeakTranscript('');
                    setSpeakFeedback(null);
                    setSpeakEvalError(null);
                    setShowSampleSpeak(false);
                    setTimerMode(null);
                    setTimerLeft(0);
                  }}
                  className={`w-full world-panel p-3.5 text-left transition ${
                    selected ? 'border-[var(--accent-primary)]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase text-[var(--accent-primary)]">
                      {task.taskType}
                    </span>
                    {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                  </div>
                  <div className="text-xs font-semibold world-text mt-1">{task.title}</div>
                  <div className="text-[11px] world-text-muted mt-0.5">
                    Prep {task.prepSeconds}s · Speak {task.speakSeconds}s
                  </div>
                </button>
              );
            })}
          </aside>

          <main className="lg:col-span-8 world-panel p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase text-[var(--accent-primary)]">
                  {activeSpeaking.taskType}
                </div>
                <h2 className="font-serif-display text-xl font-semibold world-text">{activeSpeaking.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-1.5 text-xs font-mono font-bold world-text">
                  {timerMode ? `${timerMode.toUpperCase()} ${formatSeconds(timerLeft)}` : `00:00`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTimerMode('prep');
                    setTimerLeft(activeSpeaking.prepSeconds || 15);
                  }}
                  className="rounded-lg border border-[var(--world-border)] px-2.5 py-1.5 text-[11px] world-text"
                >
                  Prep
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerMode('speak');
                    setTimerLeft(activeSpeaking.speakSeconds || 60);
                  }}
                  className="world-btn-primary rounded-lg px-2.5 py-1.5 text-[11px]"
                >
                  Speak Timer
                </button>
              </div>
            </div>

            <p className="text-sm world-text leading-relaxed">{activeSpeaking.prompt}</p>

            {activeSpeaking.diagram && (
              <LanguageVisualDiagram
                spec={activeSpeaking.diagram}
                onSpeak={(t, l) => speakText(t, l)}
              />
            )}

            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 text-xs space-y-1.5">
              <div>
                <strong className="world-text">Pronunciation / Stress Focus:</strong>{' '}
                <span className="world-text-muted">{activeSpeaking.pronunciationGuide}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeSpeaking.transitionPhrases.map((p, i) => (
                  <span
                    key={i}
                    className="rounded bg-[var(--world-surface)] border border-[var(--world-border)] px-2 py-0.5 text-[11px] world-text"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeSpeaking.audioModelText && (
                <button
                  type="button"
                  onClick={() => speakText(activeSpeaking.audioModelText!)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] px-3 py-1.5 text-xs text-[var(--accent-primary)]"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Hear Model (Browser TTS)
                </button>
              )}
              <button
                type="button"
                onClick={toggleMicDictation}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  isRecording
                    ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                    : 'border-[var(--world-border)] world-text'
                }`}
              >
                {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {isRecording ? 'Stop Dictation' : speechRecSupported ? 'Dictate with Mic' : 'Mic Unavailable (Type Below)'}
              </button>
              <button
                type="button"
                onClick={() => setShowSampleSpeak((v) => !v)}
                className="rounded-lg border border-[var(--world-border)] px-3 py-1.5 text-xs world-text-muted"
              >
                {showSampleSpeak ? 'Hide Sample Answer' : 'Show Sample Answer'}
              </button>
            </div>

            <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-[11px] world-text-muted">
              <strong className="world-text">Honest Audio Limitation:</strong>{' '}
              {speechNote ||
                'Browser speech synthesis is a non-native fallback, and browser dictation / AI feedback evaluate your transcript text — exact accent, pitch tones, and vocal intonation cannot be graded accurately without raw audio review.'}
            </div>

            <textarea
              rows={5}
              value={speakTranscript}
              onChange={(e) => setSpeakTranscript(e.target.value)}
              placeholder="Dictate with your microphone or type what you spoke..."
              className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 text-sm world-text focus:outline-none focus:border-[var(--accent-primary)]"
            />

            <button
              type="button"
              disabled={speakEvalLoading}
              onClick={evaluateSpeaking}
              className="world-btn-primary rounded-xl px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {speakEvalLoading ? 'Evaluating transcript...' : 'Get AI Speaking Feedback'}
            </button>

            {speakEvalError && (
              <div className="rounded-lg border border-rose-500/50 bg-rose-500/10 p-3 text-xs text-rose-500 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {speakEvalError}
              </div>
            )}

            {speakFeedback && renderFeedbackCard(speakFeedback)}

            {showSampleSpeak && (
              <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 text-xs space-y-1">
                <div className="font-bold world-text">Sample Model Answer</div>
                <p className="world-text-muted leading-relaxed">{activeSpeaking.sampleAnswer}</p>
              </div>
            )}
          </main>
        </div>
      )}

      {/* ========================= MODULE D: TIMED EXAM SIMULATIONS ========================= */}
      {activeModule === 'exam' && activeExamSim && (
        <div className="world-panel p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[11px] font-semibold uppercase text-[var(--accent-primary)]">
                Original Timed Practice Simulation · {activeExamSim.levelLabel}
              </div>
              <h2 className="font-serif-display text-xl font-semibold world-text">{activeExamSim.title}</h2>
              <p className="text-xs world-text-muted">{activeExamSim.officialNote}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-1.5 text-sm font-mono font-bold world-text">
                {formatSeconds(examTimeLeft)}
              </span>
              <button
                type="button"
                onClick={() => setExamRunning((r) => !r)}
                className="rounded-xl border border-[var(--world-border)] px-3 py-1.5 text-xs world-text inline-flex items-center gap-1"
              >
                {examRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {examRunning ? 'Pause' : 'Start Timer'}
              </button>
              <button
                type="button"
                onClick={submitExamSim}
                className="world-btn-primary rounded-xl px-4 py-1.5 text-xs font-medium"
              >
                Submit &amp; Score Objective Items
              </button>
            </div>
          </div>

          {config.examSims.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {config.examSims.map((sim) => (
                <button
                  key={sim.id}
                  type="button"
                  onClick={() => setExamSimId(sim.id)}
                  className={`rounded-lg border px-3 py-1 text-xs ${
                    sim.id === activeExamSim.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 font-semibold world-text'
                      : 'border-[var(--world-border)] world-text-muted'
                  }`}
                >
                  {sim.title}
                </button>
              ))}
            </div>
          )}

          {/* Question Navigator */}
          <div className="flex flex-wrap gap-1.5">
            {activeExamSim.items.map((item, idx) => {
              const answered = examAnswers[item.id] !== undefined && String(examAnswers[item.id]).trim() !== '';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setExamItemIdx(idx)}
                  className={`w-9 h-9 rounded-lg border text-xs font-semibold transition ${
                    idx === examItemIdx
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : answered
                      ? 'border-[var(--accent-sage)] bg-emerald-500/10 world-text'
                      : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {activeExamItem && (
            <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-3">
              <div className="text-[11px] font-semibold uppercase text-[var(--accent-primary)]">
                Question {examItemIdx + 1} · {activeExamItem.sectionLabel}
              </div>
              {activeExamItem.passage && (
                <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 text-xs world-text leading-relaxed">
                  {activeExamItem.passage}
                </div>
              )}
              {activeExamItem.audioText && (
                <button
                  type="button"
                  onClick={() => speakText(activeExamItem.audioText!)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] px-3 py-1.5 text-xs text-[var(--accent-primary)]"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Play Listening Clip (Browser TTS)
                </button>
              )}
              {activeExamItem.diagram && (
                <LanguageVisualDiagram
                  spec={activeExamItem.diagram}
                  onSpeak={(t, l) => speakText(t, l)}
                />
              )}
              <div className="text-sm font-medium world-text">{activeExamItem.prompt}</div>

              {(activeExamItem.format === 'mcq' || activeExamItem.format === 'listening_mcq') &&
                activeExamItem.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeExamItem.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setExamAnswers((prev) => ({ ...prev, [activeExamItem.id]: idx }))}
                        className={`text-left rounded-lg border px-3 py-2 text-xs transition ${
                          examAnswers[activeExamItem.id] === idx
                            ? 'border-[var(--accent-primary)] bg-[var(--world-surface)] ring-1 ring-[var(--accent-primary)] world-text'
                            : 'border-[var(--world-border)] bg-[var(--world-surface)] world-text-muted'
                        }`}
                      >
                        <strong className="mr-1.5">{String.fromCharCode(65 + idx)}.</strong> {opt}
                      </button>
                    ))}
                  </div>
                )}

              {activeExamItem.format === 'fill_blank' && (
                <input
                  type="text"
                  value={String(examAnswers[activeExamItem.id] ?? '')}
                  onChange={(e) => setExamAnswers((prev) => ({ ...prev, [activeExamItem.id]: e.target.value }))}
                  placeholder="Type your exact answer..."
                  className="w-full rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] px-3 py-2 text-sm world-text"
                />
              )}

              {(activeExamItem.format === 'writing' || activeExamItem.format === 'speaking') && (
                <div className="space-y-2.5">
                  <textarea
                    rows={6}
                    value={String(examAnswers[activeExamItem.id] ?? '')}
                    onChange={(e) => setExamAnswers((prev) => ({ ...prev, [activeExamItem.id]: e.target.value }))}
                    placeholder="Write your full response here..."
                    className="w-full rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 text-sm world-text"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] world-text-muted">
                      Words: {String(examAnswers[activeExamItem.id] ?? '').trim().split(/\s+/).filter(Boolean).length}
                      {activeExamItem.wordMin ? ` (target ≥ ${activeExamItem.wordMin})` : ''}
                    </span>
                    <button
                      type="button"
                      disabled={examWritingLoading === activeExamItem.id}
                      onClick={() =>
                        evaluateExamWriting(
                          activeExamItem.id,
                          activeExamItem.prompt,
                          String(examAnswers[activeExamItem.id] ?? ''),
                          activeExamItem.format === 'speaking' ? 'speaking' : 'writing'
                        )
                      }
                      className="world-btn-primary rounded-lg px-3 py-1.5 text-xs inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {examWritingLoading === activeExamItem.id ? 'Scoring...' : 'Get AI Rubric Feedback'}
                    </button>
                  </div>
                  {examWritingError && <div className="text-xs text-rose-500">{examWritingError}</div>}
                  {examWritingFeedback[activeExamItem.id] && renderFeedbackCard(examWritingFeedback[activeExamItem.id])}
                </div>
              )}

              {examSubmitted && (
                <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-3 text-xs space-y-1">
                  <div className="font-semibold world-text">Explanation</div>
                  <p className="world-text-muted leading-relaxed">{activeExamItem.explanation}</p>
                  {activeExamItem.sampleAnswer && (
                    <div className="pt-1 text-[var(--accent-sage)]">
                      <strong>Sample:</strong> {activeExamItem.sampleAnswer}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {examSubmitted && (
            <div className="rounded-xl border border-[var(--accent-sage)] bg-emerald-500/10 p-4 text-sm font-semibold world-text">
              Objective Score: {examSubmitted.scorePct}% ({examSubmitted.correct}/{examSubmitted.total}) — missed objective items have been logged to your Mistake Notebook.
            </div>
          )}
        </div>
      )}

      {/* ========================= MODULE E: DAILY CHALLENGE, STUDY LETTERS & MISTAKES ========================= */}
      {activeModule === 'daily_mistakes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 space-y-4">
            <section className="world-panel p-5 space-y-3">
              <div>
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  Adaptive 5-Min Daily Challenge
                </h2>
                <p className="text-xs world-text-muted">
                  Ordered automatically to prioritize your lowest-accuracy skill first.
                </p>
              </div>
              {adaptiveChallenges.map((dc) => (
                <div key={dc.id} className="space-y-2">
                  <div className="text-[11px] font-semibold text-[var(--accent-primary)]">
                    Focus: {dc.focusLabel}
                  </div>
                  {renderExerciseCard(
                    dc.question,
                    dailyAnswer,
                    setDailyAnswer,
                    orderSelections,
                    setOrderSelections,
                    dailyChecked,
                    (item) => {
                      setDailyChecked((prev) => ({ ...prev, [item.id]: true }));
                      const evalRes = checkExerciseCorrect(item, dailyAnswer[item.id], orderSelections[item.id]);
                      recordSkillAttempt(item.skillKey, evalRes.isCorrect);
                      if (!evalRes.isCorrect) {
                        logMistake({
                          levelId: dc.levelId,
                          sourceLabel: `Daily Challenge · ${dc.focusLabel}`,
                          prompt: item.prompt,
                          submittedAnswer: evalRes.submittedDisplay,
                          correctAnswer: evalRes.correctDisplay,
                          explanation: item.explanation,
                          errorCategory: item.errorCategory,
                        });
                      } else {
                        setState((prev) => ({
                          ...prev,
                          dailyCompletedIds: prev.dailyCompletedIds.includes(dc.id)
                            ? prev.dailyCompletedIds
                            : [...prev.dailyCompletedIds, dc.id],
                        }));
                      }
                    }
                  )}
                </div>
              ))}
            </section>

            <section className="world-panel p-5 space-y-3">
              <h2 className="font-serif-display text-lg font-semibold world-text">Study Letters</h2>
              <div className="flex flex-wrap gap-1.5">
                {config.studyLetters.map((letter) => (
                  <button
                    key={letter.id}
                    type="button"
                    onClick={() => setActiveLetterId(letter.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs ${
                      letter.id === activeLetter?.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 font-semibold world-text'
                        : 'border-[var(--world-border)] world-text-muted'
                    }`}
                  >
                    {letter.category}
                  </button>
                ))}
              </div>
              {activeLetter && (
                <article className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] world-text-muted">
                    <span>{activeLetter.category}</span>
                    <span>{activeLetter.readMinutes} min read</span>
                  </div>
                  <h3 className="text-sm font-bold world-text">{activeLetter.title}</h3>
                  {activeLetter.body.map((p, i) => (
                    <p key={i} className="text-xs world-text-muted leading-relaxed">{p}</p>
                  ))}
                  <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2.5 text-xs world-text">
                    <strong>Key Takeaway:</strong> {activeLetter.quickTakeaway}
                  </div>
                </article>
              )}
            </section>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <section className="world-panel p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif-display text-lg font-semibold world-text">
                    Mistake Analytics &amp; Weak Points Notebook
                  </h2>
                  <p className="text-xs world-text-muted">
                    {unresolvedMistakesCount} active mistakes · {state.mistakes.length} total logged
                  </p>
                </div>
                <button
                  type="button"
                  disabled={genLoading}
                  onClick={() => generateTargetedRevision()}
                  className="world-btn-primary rounded-lg px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${genLoading ? 'animate-spin' : ''}`} />
                  {genLoading ? 'Generating...' : 'Generate Targeted Revision'}
                </button>
              </div>

              {genError && <div className="text-xs text-rose-500">{genError}</div>}

              {generatedQuestions.length > 0 && (
                <div className="space-y-2.5 border-b border-[var(--world-border)] pb-3">
                  <div className="text-xs font-bold text-[var(--accent-primary)]">
                    AI-Generated Original Revision Drill
                  </div>
                  {generatedQuestions.map((q) =>
                    renderExerciseCard(
                      q,
                      genAnswers,
                      setGenAnswers as React.Dispatch<React.SetStateAction<Record<string, string | number>>>,
                      orderSelections,
                      setOrderSelections,
                      genChecked,
                      (item) => {
                        setGenChecked((prev) => ({ ...prev, [item.id]: true }));
                        const ok = genAnswers[item.id] === item.correctIndex;
                        recordSkillAttempt(item.skillKey, ok);
                      }
                    )
                  )}
                </div>
              )}

              {state.mistakes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--world-border)] p-6 text-center text-xs world-text-muted">
                  No mistakes logged yet. Complete a practice question, lesson mastery test, or timed exam simulation to populate real analytics.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                  {state.mistakes.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3.5 space-y-1.5 text-xs ${
                        m.resolved
                          ? 'border-[var(--world-border)] bg-[var(--world-surface-soft)] opacity-65'
                          : 'border-rose-500/40 bg-[var(--world-surface)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--accent-primary)]">
                          {m.errorCategory} · Repeated {m.repeatCount}×
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              mistakes: prev.mistakes.map((item) =>
                                item.id === m.id ? { ...item, resolved: !item.resolved } : item
                              ),
                            }))
                          }
                          className="text-[11px] underline world-text-muted"
                        >
                          {m.resolved ? 'Re-open' : 'Mark Resolved'}
                        </button>
                      </div>
                      <div className="font-medium world-text">{m.prompt}</div>
                      <div className="text-[11px] world-text-muted">
                        Your answer: <span className="text-rose-500">{m.submittedAnswer}</span> · Correct:{' '}
                        <span className="text-emerald-600 dark:text-emerald-400">{m.correctAnswer}</span>
                      </div>
                      <div className="text-[11px] world-text-muted">{m.explanation}</div>
                      <button
                        type="button"
                        onClick={() =>
                          askLanguageTutor('explain_mistake', {
                            question: m.prompt,
                            studentAnswer: m.submittedAnswer,
                            correctAnswer: m.correctAnswer,
                          })
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline pt-1"
                      >
                        <Sparkles className="w-3 h-3" /> Ask AI Tutor to explain this mistake
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ========================= VERIFIED EXTERNAL RESOURCES ========================= */}
      {activeModule === 'resources' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {config.resources.map((res) => (
            <a
              key={res.id}
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="world-panel p-4 flex flex-col justify-between gap-2 hover:border-[var(--accent-primary)] transition"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-primary)]">
                    {res.kind}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 world-text-muted shrink-0" />
                </div>
                <div className="text-sm font-semibold world-text">{res.title}</div>
                <div className="text-[11px] font-medium world-text-muted">{res.provider}</div>
              </div>
              <p className="text-xs world-text-muted leading-relaxed">{res.whyUseful}</p>
            </a>
          ))}
        </section>
      )}

      {/* ========================= PERSISTENT INLINE AI LANGUAGE TUTOR ========================= */}
      <section className="world-panel p-5 space-y-3 border-[var(--accent-primary)]/35">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-bold world-text">
              Active AI Language Tutor — {activeLevel?.shortLabel}
              {activeLesson ? ` · ${activeLesson.title}` : ''}
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={tutorLoading}
              onClick={() => askLanguageTutor('i_dont_understand')}
              className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-2.5 py-1 text-[11px] world-text hover:border-[var(--accent-primary)] disabled:opacity-50"
            >
              I don&apos;t understand
            </button>
            <button
              type="button"
              disabled={tutorLoading}
              onClick={() => askLanguageTutor('hint')}
              className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-2.5 py-1 text-[11px] world-text hover:border-[var(--accent-primary)] disabled:opacity-50"
            >
              Give me a hint
            </button>
            <button
              type="button"
              disabled={tutorLoading}
              onClick={() => askLanguageTutor('university_link')}
              className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-2.5 py-1 text-[11px] world-text hover:border-[var(--accent-primary)] disabled:opacity-50"
            >
              Link to university goals
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!tutorInput.trim() || tutorLoading) return;
            askLanguageTutor('ask');
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={tutorInput}
            onChange={(e) => setTutorInput(e.target.value)}
            placeholder={`Ask anything about ${config.pageTitle}, grammar rules, nuances, or exam strategy...`}
            className="flex-1 rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] px-3.5 py-2 text-xs world-text focus:outline-none focus:border-[var(--accent-primary)]"
          />
          <button
            type="submit"
            disabled={tutorLoading || !tutorInput.trim()}
            className="world-btn-primary rounded-xl px-4 py-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" /> {tutorLoading ? 'Thinking...' : 'Ask Tutor'}
          </button>
        </form>

        {tutorError && (
          <div className="rounded-lg border border-rose-500/50 bg-rose-500/10 p-3 text-xs text-rose-500">
            {tutorError}
          </div>
        )}

        {tutorReply && (
          <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-4 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-primary)]">
              {tutorActionLabel}
            </div>
            <div className="text-xs world-text leading-relaxed whitespace-pre-wrap">{tutorReply}</div>
          </div>
        )}
      </section>
    </div>
  );
};
