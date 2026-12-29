import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookMarked,
  BookOpen,
  BookText,
  Briefcase,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  FileText,
  Globe,
  GraduationCap,
  History,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Loader2,
  Maximize2,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  Paperclip,
  PenTool,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trash2,
  UserCheck,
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
import { AstraVisualTeachingCard } from './AstraVisualTeachingCard';
import { AstraMarkdownContent } from './AstraMarkdownContent';
import { AstraInlineVisuals } from './AstraInlineVisuals';
import { AstraInlineHandwritingPad } from './AstraInlineHandwritingPad';
import { buildClientOfflineAstraFallback } from '../utils/astraLocalFallback';
import {
  BlackNotebookPanel,
  BlueNotebookPanel,
  GroundedResearchPanel,
  SpacedRetentionPanel,
} from './AstraNotebooksAndResearchPanels';
import { AstraBeginnerChecklist } from './AstraBeginnerChecklist';
import { AstraAmbientSky } from './AstraAmbientSky';
import { useAstraVoice } from '../hooks/useAstraVoice';
import type { AstraAvatarSize } from '../types/foundation';
import type { StudyDocumentRecord } from '../types/adaptiveLearning';
import type {
  AstraActionLauncher,
  AstraAttachmentMeta,
  AstraChatMessage,
  AstraContextualAction,
  AstraConversation,
  AstraConversationSummary,
  AstraDepthMode,
  AstraMentorReply,
  AstraPracticeQuestion,
  AstraResearchResource,
  AstraStatePayload,
  AstraTeachingMethod,
  AstraThreeStageLessonKit,
  AstraViewMode,
  BlackNotebookEntry,
  BlueNotebookEntry,
} from '../types/astraMentor';
import {
  ASTRA_DEPTH_LABELS,
  buildAstraContextualActions,
  buildAstraEvidenceSnapshot,
  buildConversationTitleFromMessage,
  buildJournalEntryFromBlackNotebook,
  buildJournalEntryFromBlueNotebook,
  getEffectiveRetentionStatus,
  inferAstraDepthMode,
  pickNextTeachingMethod,
} from '../engine/astraMentorEngine';
import { openHandwritingStudio } from '../utils/handwritingStore';
import { safeFetchJson } from '../utils/safeApiClient';
import { streamAstraMentorRequest } from '../utils/astraStreamClient';

type DrawerTab =
  | 'checklist'
  | 'mentor'
  | 'black_notebook'
  | 'blue_notebook'
  | 'retention'
  | 'research';

interface PendingAttachment {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  kind: 'image' | 'pdf' | 'docx' | 'text';
  previewDataUrl?: string;
}

const ACTIVE_CONV_STORAGE_KEY = 'astra_active_conversation_id_v1';
const VIEW_MODE_STORAGE_KEY = 'astra_view_mode_v1';
const DEPTH_MODE_STORAGE_KEY = 'astra_response_strength_v1';
const AUTO_MODE_STORAGE_KEY = 'astra_auto_depth_mode_v1';
const LESSON_KITS_STORAGE_KEY = 'astra_lesson_kits_v1';

function readCachedLessonKits(): Record<string, AstraThreeStageLessonKit> {
  try {
    const raw = localStorage.getItem(LESSON_KITS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, AstraThreeStageLessonKit>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCachedLessonKit(messageId: string, kit: AstraThreeStageLessonKit) {
  try {
    const current = readCachedLessonKits();
    current[messageId] = kit;
    // Keep last 40 kits to avoid blowing localStorage quota
    const keys = Object.keys(current);
    if (keys.length > 40) {
      keys.slice(0, keys.length - 40).forEach((k) => {
        delete current[k];
      });
    }
    localStorage.setItem(LESSON_KITS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota issues
  }
}

const ACCEPTED_FILE_TYPES =
  'image/png,image/jpeg,image/webp,image/gif,.pdf,.docx,.txt,.md,.markdown,.csv,.tsv,.json,.js,.jsx,.ts,.tsx,.py,.java,.cpp,.c,.h,.cs,.go,.rs,.sql,.html,.css,.xml,.yaml,.yml';

function classifyPendingAttachment(file: File): PendingAttachment['kind'] {
  const mime = (file.type || '').toLowerCase();
  const lower = file.name.toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf';
  if (
    mime.includes('wordprocessingml') ||
    lower.endsWith('.docx')
  ) {
    return 'docx';
  }
  return 'text';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatRelativeTime(iso: string): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso.slice(0, 10);
  const diffMin = Math.floor((Date.now() - ts) / 60_000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return iso.slice(0, 10);
}

export function AiHelpAssistantDrawer() {
  const {
    data,
    progress,
    learningIntelligence,
    extracurricularWarnings,
    intelligentPlan,
    activeSection,
    activeUniversityContext,
    activeMentorContext,
    avatarCelebration,
    isAiHelpOpen,
    setAiHelpOpen,
    navigateTo,
    saveJournalEntry,
    saveAstraAvatarSize,
  } = useFoundation();

  const avatarSize: AstraAvatarSize = data.settings.astraAvatarSize ?? 'normal';

  const [activeTab, setActiveTab] = useState<DrawerTab>('checklist');
  const [viewMode, setViewMode] = useState<AstraViewMode>(() => {
    try {
      return localStorage.getItem(VIEW_MODE_STORAGE_KEY) === 'fullscreen' ? 'fullscreen' : 'panel';
    } catch {
      return 'panel';
    }
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [historyListOpen, setHistoryListOpen] = useState(true);
  const [notebooksMenuOpen, setNotebooksMenuOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);

  const [depthMode, setDepthMode] = useState<AstraDepthMode>(() => {
    try {
      const saved = localStorage.getItem(DEPTH_MODE_STORAGE_KEY);
      if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
    } catch {
      // Ignore storage restrictions
    }
    return 'medium';
  });

  const [autoDepthMode, setAutoDepthMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTO_MODE_STORAGE_KEY);
      if (saved === 'false') return false;
    } catch {
      // Ignore
    }
    return true;
  });

  const [generatingLessonMsgId, setGeneratingLessonMsgId] = useState<string | null>(null);
  const [lessonErrorByMsgId, setLessonErrorByMsgId] = useState<Record<string, string>>({});

  const [enableWebSearch, setEnableWebSearch] = useState(false);
  const [includeVisual, setIncludeVisual] = useState(false);
  const [input, setInput] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [speakingBurst, setSpeakingBurst] = useState(false);
  const [welcomeWave, setWelcomeWave] = useState(false);

  // Conversation history state (paginated, preserved on server & across website navigation)
  const [conversations, setConversations] = useState<AstraConversationSummary[]>([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [loadingMoreHistory, setLoadingMoreHistory] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ACTIVE_CONV_STORAGE_KEY) || null;
    } catch {
      return null;
    }
  });
  const [activeConversationTitle, setActiveConversationTitle] = useState<string>('New Conversation');
  const [messages, setMessages] = useState<AstraChatMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);

  // Chat search & rename state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Attachments state
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);

  // Existing Astra vault & notebook state
  const [vaultDocs, setVaultDocs] = useState<StudyDocumentRecord[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [astraState, setAstraState] = useState<AstraStatePayload>({
    blackNotebook: [],
    blueNotebook: [],
    retentionRecords: [],
    conversations: [],
  });

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const speakTimerRef = useRef<number | null>(null);
  const mentorInFlightRef = useRef(false);
  const streamAbortRef = useRef<AbortController | null>(null);
  const lessonInFlightRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
    };
  }, []);

  const voice = useAstraVoice();

  // Persist view mode and response strength preferences
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // Ignore
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem(DEPTH_MODE_STORAGE_KEY, depthMode);
    } catch {
      // Ignore
    }
  }, [depthMode]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTO_MODE_STORAGE_KEY, String(autoDepthMode));
    } catch {
      // Ignore
    }
  }, [autoDepthMode]);

  const inferredDepth = useMemo(
    () => inferAstraDepthMode(input, pendingAttachments.length > 0),
    [input, pendingAttachments.length]
  );
  const effectiveDepthMode: AstraDepthMode = autoDepthMode ? inferredDepth.mode : depthMode;
  const activeModeBadge = autoDepthMode
    ? input.trim() || pendingAttachments.length > 0
      ? `Auto → ${inferredDepth.label}`
      : 'Auto'
    : ASTRA_DEPTH_LABELS[depthMode].label;

  useEffect(() => {
    try {
      if (activeConversationId) {
        localStorage.setItem(ACTIVE_CONV_STORAGE_KEY, activeConversationId);
      } else {
        localStorage.removeItem(ACTIVE_CONV_STORAGE_KEY);
      }
    } catch {
      // Ignore
    }
  }, [activeConversationId]);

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

  const HISTORY_PAGE_SIZE = 25;

  const loadConversations = useCallback(
    async (query?: string, options?: { append?: boolean; offset?: number }) => {
      const append = Boolean(options?.append);
      const offset = options?.offset ?? 0;
      if (append) {
        setLoadingMoreHistory(true);
      }
      try {
        const q = (query ?? '').trim();
        const params = new URLSearchParams();
        params.set('limit', String(HISTORY_PAGE_SIZE));
        params.set('offset', String(offset));
        if (q) params.set('q', q);

        const result = await safeFetchJson<{
          conversations?: AstraConversationSummary[];
          total?: number;
          hasMore?: boolean;
        }>(
          `/api/astra/conversations?${params.toString()}`,
          {},
          { timeoutMs: 12_000, maxRetries: 1, serviceLabel: 'Conversation history' }
        );
        if (result.ok && result.data) {
          const payload = result.data;
          const incoming = Array.isArray(payload.conversations) ? payload.conversations : [];
          setConversations((prev) => {
            if (!append) return incoming;
            const seen = new Set(prev.map((c) => c.id));
            return [...prev, ...incoming.filter((c) => !seen.has(c.id))];
          });
          setHistoryTotal(
            typeof payload.total === 'number' ? payload.total : append ? offset + incoming.length : incoming.length
          );
          setHistoryHasMore(Boolean(payload.hasMore));
        }
      } catch {
        // Keep existing list on transient error
      } finally {
        if (append) {
          setLoadingMoreHistory(false);
        }
      }
    },
    []
  );

  const handleLoadMoreConversations = useCallback(() => {
    if (!historyHasMore || loadingMoreHistory) return;
    void loadConversations(searchQuery, {
      append: true,
      offset: conversations.length,
    });
  }, [historyHasMore, loadingMoreHistory, loadConversations, searchQuery, conversations.length]);

  const openConversation = useCallback(async (id: string, switchToChat = true) => {
    setLoadingThread(true);
    try {
      const result = await safeFetchJson<{ conversation?: AstraConversation }>(
        `/api/astra/conversations/${encodeURIComponent(id)}`,
        {},
        { timeoutMs: 12_000, maxRetries: 1, serviceLabel: 'Conversation loader' }
      );
      if (result.ok && result.data?.conversation) {
        const conv = result.data.conversation;
        setActiveConversationId(conv.id);
        setActiveConversationTitle(conv.title || 'Conversation');
        const cachedKits = readCachedLessonKits();
        const hydratedMessages = (
          Array.isArray(conv.messages) ? conv.messages : []
        ).map((m) => {
          if (m.role === 'assistant' && m.reply && !m.reply.lessonKit && cachedKits[m.id]) {
            return { ...m, reply: { ...m.reply, lessonKit: cachedKits[m.id] } };
          }
          return m;
        });
        setMessages(hydratedMessages);
        if (conv.depthMode) {
          setDepthMode(conv.depthMode);
        }
        if (switchToChat) {
          setActiveTab('mentor');
          setMobileNavOpen(false);
        }
      } else if (result.status === 404) {
        setActiveConversationId(null);
        setActiveConversationTitle('New Conversation');
        setMessages([]);
      }
    } catch {
      // Keep existing view if offline
    } finally {
      setLoadingThread(false);
    }
  }, []);

  const loadAstraBackendData = useCallback(async () => {
    try {
      const [stateResult, vaultResult] = await Promise.all([
        safeFetchJson<AstraStatePayload>(
          '/api/astra/state',
          {},
          { timeoutMs: 12_000, maxRetries: 1, serviceLabel: 'Astra notebooks' }
        ),
        safeFetchJson<{ documents?: StudyDocumentRecord[] }>(
          '/api/study/vault',
          {},
          { timeoutMs: 12_000, maxRetries: 1, serviceLabel: 'Study Vault' }
        ),
      ]);
      if (stateResult.ok && stateResult.data) {
        const s = stateResult.data;
        setAstraState({
          blackNotebook: Array.isArray(s.blackNotebook) ? s.blackNotebook : [],
          blueNotebook: Array.isArray(s.blueNotebook) ? s.blueNotebook : [],
          retentionRecords: Array.isArray(s.retentionRecords) ? s.retentionRecords : [],
          conversations: Array.isArray(s.conversations) ? s.conversations : [],
        });
      }
      if (vaultResult.ok && vaultResult.data && Array.isArray(vaultResult.data.documents)) {
        setVaultDocs(vaultResult.data.documents);
      }
    } catch {
      // Keep existing state if server is temporarily unreachable
    }
  }, []);

  const searchQueryRef = useRef(searchQuery);
  useEffect(() => {
    searchQueryRef.current = searchQuery;
  }, [searchQuery]);

  // Load notebooks, vault, and conversation history ONLY when Astra opens + welcoming wave
  useEffect(() => {
    if (!isAiHelpOpen) {
      setWelcomeWave(false);
      return;
    }
    setWelcomeWave(true);
    const waveTimer = window.setTimeout(() => setWelcomeWave(false), 3800);
    void loadAstraBackendData();
    void loadConversations(searchQueryRef.current);
    return () => {
      window.clearTimeout(waveTimer);
    };
  }, [isAiHelpOpen, loadAstraBackendData, loadConversations]);

  // Allow floating companion popover and other views to open Astra directly on a specific tab
  useEffect(() => {
    const validTabs: DrawerTab[] = [
      'checklist',
      'mentor',
      'black_notebook',
      'blue_notebook',
      'retention',
      'research',
    ];
    const onSelectTab = (event: Event) => {
      const detail = (event as CustomEvent<DrawerTab>).detail;
      if (detail && validTabs.includes(detail)) {
        setActiveTab(detail);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('astra:select-tab', onSelectTab);
    return () => window.removeEventListener('astra:select-tab', onSelectTab);
  }, []);

  // Close mobile nav drawer or collapse Astra cleanly on Escape
  useEffect(() => {
    if (!isAiHelpOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (avatarMenuOpen) {
        setAvatarMenuOpen(false);
      } else if (notebooksMenuOpen) {
        setNotebooksMenuOpen(false);
      } else if (mobileNavOpen) {
        setMobileNavOpen(false);
      } else {
        voice.stopListening();
        voice.stopSpeaking();
        setAiHelpOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAiHelpOpen, avatarMenuOpen, notebooksMenuOpen, mobileNavOpen, voice, setAiHelpOpen]);

  // Restore last active conversation in the background when returning to Astra
  const restoredOnceRef = useRef(false);
  useEffect(() => {
    if (!isAiHelpOpen || restoredOnceRef.current) return;
    restoredOnceRef.current = true;
    if (activeConversationId && messages.length === 0) {
      void openConversation(activeConversationId, false);
    }
  }, [isAiHelpOpen, activeConversationId, messages.length, openConversation]);

  // Debounced server-side search for chats (skips redundant initial empty call)
  const searchMountedRef = useRef(false);
  useEffect(() => {
    if (!isAiHelpOpen) return;
    if (!searchMountedRef.current) {
      searchMountedRef.current = true;
      return;
    }
    const handle = window.setTimeout(() => {
      void loadConversations(searchQuery);
    }, 180);
    return () => window.clearTimeout(handle);
  }, [isAiHelpOpen, searchQuery, loadConversations]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [input, viewMode]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
      }
    };
  }, []);

  const [writingTick, setWritingTick] = useState(0);
  useEffect(() => {
    const onHw = () => setWritingTick((t) => t + 1);
    const onNb = () => {
      void loadAstraBackendData();
    };
    window.addEventListener('handwriting-history:updated', onHw);
    window.addEventListener('astra-black-notebook:updated', onNb);
    return () => {
      window.removeEventListener('handwriting-history:updated', onHw);
      window.removeEventListener('astra-black-notebook:updated', onNb);
    };
  }, [loadAstraBackendData]);

  const evidenceSnapshot = useMemo(() => {
    void writingTick;
    return buildAstraEvidenceSnapshot({
      data,
      progress,
      learningReport: learningIntelligence,
      activeSection,
      activeUniversityContext,
      vaultDocuments: vaultDocs,
      blackNotebook: astraState.blackNotebook,
      retentionRecords: astraState.retentionRecords,
    });
  }, [
    data,
    progress,
    learningIntelligence,
    activeSection,
    activeUniversityContext,
    vaultDocs,
    astraState.blackNotebook,
    astraState.retentionRecords,
    writingTick,
  ]);

  const contextualActions = useMemo(
    () =>
      buildAstraContextualActions({
        data,
        learningReport: learningIntelligence,
        activeUniversityContext,
        blackNotebook: astraState.blackNotebook,
        vaultDocuments: vaultDocs,
      }),
    [data, learningIntelligence, activeUniversityContext, astraState.blackNotebook, vaultDocs]
  );

  const detectedWeakConceptNames = useMemo(
    () => learningIntelligence.conceptsNeedingRevision.map((c) => c.concept),
    [learningIntelligence.conceptsNeedingRevision]
  );

  const masteredConceptNames = useMemo(
    () => learningIntelligence.conceptsMastered.map((c) => c.concept),
    [learningIntelligence.conceptsMastered]
  );

  const activeWeaknessCount = useMemo(
    () => astraState.blackNotebook.filter((b) => b.status !== 'resolved').length,
    [astraState.blackNotebook]
  );

  const dueRetentionCount = useMemo(
    () =>
      astraState.retentionRecords.filter(
        (r) => getEffectiveRetentionStatus(r) !== 'Strong'
      ).length,
    [astraState.retentionRecords]
  );

  const drawerExpression: AvatarExpression = useMemo(() => {
    if (sending) return 'thinking';
    if (voice.isListening || inputFocused || input.trim().length > 0) return 'listening';
    if (voice.isSpeaking || speakingBurst) return 'speaking';
    if (avatarCelebration) return 'celebrating';
    if (welcomeWave) return 'waving';
    if (activeWeaknessCount > 0 || dueRetentionCount > 0) return 'encouraging';
    return pageGuide.defaultExpression;
  }, [
    sending,
    voice.isListening,
    voice.isSpeaking,
    inputFocused,
    input,
    speakingBurst,
    avatarCelebration,
    welcomeWave,
    activeWeaknessCount,
    dueRetentionCount,
    pageGuide.defaultExpression,
  ]);

  const personalizedIntro = useMemo(() => {
    const pieces: string[] = [];
    pieces.push(
      `You're currently in the ${intelligentPlan.stageInfo.label} stage on ${pageGuide.pageRole} with ${evidenceSnapshot.totalStudyHours}h verified study time and ${evidenceSnapshot.verifiedXp} verified XP.`
    );
    if (activeWeaknessCount > 0) {
      pieces.push(
        `You have ${activeWeaknessCount} active weakness${
          activeWeaknessCount === 1 ? '' : 'es'
        } in your Black Notebook ready to review.`
      );
    } else if (dueRetentionCount > 0) {
      pieces.push(
        `${dueRetentionCount} mastered topic${
          dueRetentionCount === 1 ? '' : 's'
        } are ready for a quick retention check.`
      );
    }
    if (evidenceSnapshot.upcomingDeadlines.length > 0) {
      const next = evidenceSnapshot.upcomingDeadlines[0];
      pieces.push(`Next deadline: ${next.title} (${next.date}).`);
    }
    return pieces.join(' ');
  }, [
    intelligentPlan.stageInfo.label,
    pageGuide.pageRole,
    evidenceSnapshot.totalStudyHours,
    evidenceSnapshot.verifiedXp,
    evidenceSnapshot.upcomingDeadlines,
    activeWeaknessCount,
    dueRetentionCount,
  ]);

  const dreamUniversityName = useMemo(() => {
    if (activeUniversityContext?.universityName) return activeUniversityContext.universityName;
    const saved = data.settings.savedUniversities ?? [];
    if (saved.length > 0) {
      const firstId = saved[0].universityId;
      const found = data.universities.find((u) => u.id === firstId);
      if (found?.name) return found.name;
      const reportMatch = (data.settings.savedReadinessReports ?? []).find(
        (r) => r.universityId === firstId
      );
      if (reportMatch?.universityName) return reportMatch.universityName;
    }
    return null;
  }, [
    activeUniversityContext,
    data.settings.savedUniversities,
    data.settings.savedReadinessReports,
    data.universities,
  ]);

  const triggerSpeakBurst = () => {
    setSpeakingBurst(true);
    if (speakTimerRef.current !== null) window.clearTimeout(speakTimerRef.current);
    speakTimerRef.current = window.setTimeout(() => setSpeakingBurst(false), 3200);
  };

  const handleNewChat = useCallback(() => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    mentorInFlightRef.current = false;
    setSending(false);
    setActiveConversationId(null);
    setActiveConversationTitle('New Conversation');
    setMessages([]);
    setPendingAttachments([]);
    setAttachmentNotice(null);
    setActiveTab('mentor');
    setMobileNavOpen(false);
    window.setTimeout(() => textareaRef.current?.focus(), 60);
  }, []);

  const handleToggleSearchChats = useCallback(() => {
    if (sidebarCollapsed) {
      setSidebarCollapsed(false);
    }
    setHistoryListOpen(true);
    setSearchOpen((prev) => {
      const next = sidebarCollapsed ? true : !prev;
      if (next) {
        window.setTimeout(() => searchInputRef.current?.focus(), 90);
      } else {
        setSearchQuery('');
      }
      return next;
    });
  }, [sidebarCollapsed]);

  const handleSidebarNavigate = useCallback(
    (section: NavSectionKey, intent?: NavigationIntent) => {
      navigateTo(section, intent);
      setMobileNavOpen(false);
      if (viewMode === 'fullscreen') {
        setViewMode('panel');
      }
      setAiHelpOpen(false);
    },
    [navigateTo, viewMode, setAiHelpOpen]
  );

  const handleRenameConversation = async (id: string) => {
    const trimmed = renameDraft.trim();
    setRenamingId(null);
    if (!trimmed) return;
    const resp = await fetch(`/api/astra/conversations/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: trimmed }),
    });
    if (resp.ok) {
      if (id === activeConversationId) setActiveConversationTitle(trimmed);
      await loadConversations(searchQuery);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    const resp = await fetch(`/api/astra/conversations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (resp.ok) {
      if (id === activeConversationId) {
        handleNewChat();
      }
      await loadConversations(searchQuery);
    }
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setAttachmentNotice(null);
    const incoming = Array.from(fileList);
    const remainingSlots = Math.max(0, 4 - pendingAttachments.length);
    if (remainingSlots === 0) {
      setAttachmentNotice('You can attach up to 4 files per message.');
      return;
    }

    const accepted = incoming.slice(0, remainingSlots);
    if (incoming.length > remainingSlots) {
      setAttachmentNotice(`Only the first ${remainingSlots} file(s) were added (max 4 per message).`);
    }

    accepted.forEach((file) => {
      if (file.size > 10 * 1024 * 1024) {
        setAttachmentNotice(`"${file.name}" exceeds the 10 MB attachment limit.`);
        return;
      }
      const kind = classifyPendingAttachment(file);
      const id = `pending_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      if (kind === 'image') {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
          setPendingAttachments((prev) => [
            ...prev,
            { id, file, name: file.name, sizeBytes: file.size, kind, previewDataUrl: dataUrl },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        setPendingAttachments((prev) => [
          ...prev,
          { id, file, name: file.name, sizeBytes: file.size, kind },
        ]);
      }
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePendingAttachment = (id: string) => {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const callAstraMentor = async (params: {
    userText: string;
    preferredMethod?: AstraTeachingMethod;
    triedMethods?: AstraTeachingMethod[];
    displayUserText?: string;
    forceWebSearch?: boolean;
    forceVisual?: boolean;
    recentMathMistake?: string;
    /** Optional overrides used ONLY when retrying a failed/interrupted bubble in place */
    depthModeOverride?: AstraDepthMode;
    autoModeOverride?: boolean;
    replaceAssistantMessageId?: string;
  }) => {
    const trimmed = params.userText.trim();
    const isRetryInPlace = Boolean(params.replaceAssistantMessageId);
    const filesToSend = isRetryInPlace ? [] : pendingAttachments;
    if ((!trimmed && filesToSend.length === 0) || sending || mentorInFlightRef.current) return;
    mentorInFlightRef.current = true;

    const effectiveText =
      trimmed || `Please inspect and explain the attached file${filesToSend.length > 1 ? 's' : ''}.`;

    const displayAttachments: AstraAttachmentMeta[] = filesToSend.map((a) => ({
      id: a.id,
      name: a.name,
      mimeType: a.file.type || 'application/octet-stream',
      sizeBytes: a.sizeBytes,
      kind: a.kind,
      previewDataUrl: a.previewDataUrl,
    }));

    const effectiveAutoMode = params.autoModeOverride ?? autoDepthMode;
    const requestedInfer = inferAstraDepthMode(effectiveText, filesToSend.length > 0);
    // NEVER auto-switch or downgrade the learner's selected manual mode
    const chosenDepthMode: AstraDepthMode =
      params.depthModeOverride ?? (effectiveAutoMode ? requestedInfer.mode : depthMode);

    const useWebSearch = params.forceWebSearch ?? enableWebSearch;
    const useVisual = params.forceVisual ?? includeVisual;

    const nowIso = new Date().toISOString();
    const userItem: AstraChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: params.displayUserText || effectiveText,
      createdAt: nowIso,
      depthMode: chosenDepthMode,
      attachments: displayAttachments.length > 0 ? displayAttachments : undefined,
    };

    const nextHistory = (
      isRetryInPlace
        ? messages.filter((m) => m.id !== params.replaceAssistantMessageId)
        : messages
    )
      .slice(-6)
      .map((m) => ({ role: m.role, text: String(m.text || '').slice(0, 350) }));

    const streamMsgId = params.replaceAssistantMessageId || `stream_${Date.now()}`;
    const streamingPlaceholder: AstraChatMessage = {
      id: streamMsgId,
      role: 'assistant',
      text: '',
      createdAt: nowIso,
      promptTopic: effectiveText,
      depthMode: chosenDepthMode,
      isStreaming: true,
      streamStatus: 'Understanding your question...',
    };

    if (isRetryInPlace) {
      // Replace the failed/interrupted bubble in place without duplicating user or assistant turns
      setMessages((prev) =>
        prev.map((m) => (m.id === streamMsgId ? streamingPlaceholder : m))
      );
    } else {
      setMessages((prev) => [...prev, userItem, streamingPlaceholder]);
      if (!activeConversationId || activeConversationTitle === 'New Conversation') {
        setActiveConversationTitle(
          buildConversationTitleFromMessage(effectiveText || filesToSend[0]?.name || 'New Conversation')
        );
      }
      setInput('');
      setPendingAttachments([]);
      setAttachmentNotice(null);
    }

    streamAbortRef.current?.abort();
    const abortCtrl = new AbortController();
    streamAbortRef.current = abortCtrl;
    setSending(true);

    const retryMeta = {
      userText: effectiveText,
      depthMode: chosenDepthMode,
      autoMode: effectiveAutoMode,
      preferredMethod: params.preferredMethod,
      triedMethods: params.triedMethods,
      enableWebSearch: useWebSearch,
      includeVisual: useVisual,
      recentMathMistake: params.recentMathMistake,
      displayUserText: params.displayUserText,
    };

    try {
      let requestBody: Record<string, unknown> | FormData;
      if (filesToSend.length > 0) {
        const fd = new FormData();
        fd.append('message', effectiveText);
        fd.append('depthMode', chosenDepthMode);
        fd.append('autoMode', String(effectiveAutoMode));
        fd.append('preferredMethod', params.preferredMethod ?? 'basics');
        fd.append('triedMethods', JSON.stringify(params.triedMethods ?? []));
        if (selectedDocId) fd.append('documentId', selectedDocId);
        if (activeConversationId) fd.append('conversationId', activeConversationId);
        fd.append('persistConversation', 'true');
        fd.append('enableWebSearch', String(useWebSearch));
        fd.append('includeVisual', String(useVisual));
        fd.append('activeSection', activeSection);
        fd.append('history', JSON.stringify(nextHistory));
        fd.append('evidenceSnapshot', JSON.stringify(evidenceSnapshot));
        if (params.recentMathMistake) fd.append('recentMathMistake', params.recentMathMistake);
        filesToSend.forEach((att) => fd.append('files', att.file, att.name));
        requestBody = fd;
      } else {
        requestBody = {
          message: effectiveText,
          depthMode: chosenDepthMode,
          autoMode: effectiveAutoMode,
          preferredMethod: params.preferredMethod ?? 'basics',
          triedMethods: params.triedMethods ?? [],
          documentId: selectedDocId || undefined,
          conversationId: activeConversationId || undefined,
          persistConversation: true,
          enableWebSearch: useWebSearch,
          includeVisual: useVisual,
          activeSection,
          history: nextHistory,
          evidenceSnapshot,
          recentMathMistake: params.recentMathMistake || undefined,
        };
      }

      await streamAstraMentorRequest(
        requestBody,
        {
          onStatus: (st) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamMsgId && m.isStreaming
                  ? { ...m, streamStatus: st.message }
                  : m
              )
            );
          },
          onDelta: (_delta, accumulated) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamMsgId
                  ? { ...m, text: accumulated, streamStatus: undefined, error: undefined }
                  : m
              )
            );
          },
          onComplete: (payload) => {
            if (payload.conversationId) {
              setActiveConversationId(payload.conversationId);
            }
            if (payload.conversationTitle) {
              setActiveConversationTitle(payload.conversationTitle);
            }
            const usedMethod = payload.teachingMethodUsed || params.preferredMethod || 'basics';
            const updatedTried = Array.from(new Set([...(params.triedMethods ?? []), usedMethod]));
            const finalId = payload.assistantMessageId || streamMsgId;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamMsgId
                  ? {
                      id: finalId,
                      role: 'assistant',
                      text: payload.replyText,
                      createdAt: new Date().toISOString(),
                      promptTopic: effectiveText,
                      depthMode: payload.depthMode,
                      reply: payload,
                      triedMethods: updatedTried,
                      isStreaming: false,
                      streamStatus: undefined,
                      error: undefined,
                      retryable: false,
                      retryMeta: undefined,
                    }
                  : m
              )
            );
            void loadConversations(searchQuery);
            triggerSpeakBurst();
          },
          onError: (err) => {
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id !== streamMsgId) return m;
                if (m.text && m.text.trim().length > 0) {
                  return {
                    ...m,
                    isStreaming: false,
                    streamStatus: undefined,
                    error: err.message,
                    retryable: err.retryable,
                    retryMeta,
                  };
                }
                const fallbackReply = buildClientOfflineAstraFallback({
                  userMessage: effectiveText,
                  depthMode: chosenDepthMode,
                  snapshot: evidenceSnapshot,
                  reason: err.status === 429 ? 'rate_limit' : err.status === 0 ? 'network' : 'server_error',
                });
                return {
                  ...m,
                  text: fallbackReply.replyText,
                  reply: { ...fallbackReply, usedLocalFallback: true },
                  depthMode: chosenDepthMode,
                  isStreaming: false,
                  streamStatus: undefined,
                  error: undefined,
                  retryable: true,
                  retryMeta,
                };
              })
            );
          },
        },
        { signal: abortCtrl.signal, timeoutMs: 300_000, maxRetriesBeforeFirstToken: 1 }
      );
    } finally {
      if (streamAbortRef.current === abortCtrl) {
        streamAbortRef.current = null;
      }
      mentorInFlightRef.current = false;
      setSending(false);
    }
  };

  const handleExplainDifferently = (
    msg: AstraChatMessage,
    currentMethod: AstraTeachingMethod
  ) => {
    const tried = Array.from(new Set([...(msg.triedMethods ?? []), currentMethod]));
    const nextMethod = pickNextTeachingMethod(tried);
    void callAstraMentor({
      userText: `Re-teach this concept without repeating the earlier explanation: ${
        msg.promptTopic || msg.text.slice(0, 140)
      }`,
      displayUserText: `Explain differently using ${nextMethod.replace('_', ' ')}`,
      preferredMethod: nextMethod,
      triedMethods: tried,
    });
  };

  const handleSaveBlackDraft = async (
    draft: NonNullable<AstraMentorReply['blackNotebookDraft']>
  ) => {
    const resp = await fetch('/api/astra/black-notebook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...draft,
        sourceContext: `Astra Mentor (${pageGuide.pageRole})`,
      }),
    });
    if (resp.ok) {
      await loadAstraBackendData();
    }
  };

  const handleSaveBlueDraft = async (
    draft: NonNullable<AstraMentorReply['blueNotebookDraft']>
  ) => {
    const resp = await fetch('/api/astra/blue-notebook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    if (resp.ok) {
      await loadAstraBackendData();
    }
  };

  const handleLogMissedCheckToBlack = async (
    question: AstraPracticeQuestion,
    chosenIndex: number,
    topicHint?: string
  ) => {
    const chosenText = question.options[chosenIndex] || `Option ${chosenIndex + 1}`;
    const rightText = question.options[question.correctIndex] || 'Verified answer';
    const resp = await fetch('/api/astra/black-notebook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conceptTag: (topicHint || 'Understanding Check Concept').slice(0, 100),
        subject: pageGuide.pageRole,
        exactMistake: `Chose "${chosenText}" on: ${question.prompt}`,
        whyItHappened: 'Applied an incomplete rule or skipped checking the condition.',
        simpleCorrection: `Correct choice is "${rightText}".`,
        correctRule: question.explanation,
        newExample: `Review the rule: ${question.explanation}`,
        practiceQuestion: question,
        sourceContext: 'Astra Quick Understanding Check',
      }),
    });
    if (resp.ok) {
      await loadAstraBackendData();
    }
  };

  const handleGenerateLessonKit = async (
    msgId: string,
    opts: { topic: string; contextText: string; sourceLabel?: string }
  ) => {
    if (lessonInFlightRef.current[msgId]) return;
    lessonInFlightRef.current[msgId] = true;
    setGeneratingLessonMsgId(msgId);
    setLessonErrorByMsgId((prev) => {
      const next = { ...prev };
      delete next[msgId];
      return next;
    });
    try {
      const result = await safeFetchJson<{ lessonKit?: AstraThreeStageLessonKit; error?: string }>(
        '/api/astra/lesson-kit',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: opts.topic,
            contextText: opts.contextText,
            documentId: selectedDocId || undefined,
            sourceLabel: opts.sourceLabel,
          }),
        },
        { timeoutMs: 48_000, maxRetries: 1, serviceLabel: '3-stage lesson builder' }
      );
      if (!result.ok || !result.data?.lessonKit) {
        setLessonErrorByMsgId((prev) => ({
          ...prev,
          [msgId]:
            result.error ||
            'Could not build the 3-stage lesson right now. Please retry in a moment.',
        }));
        return;
      }
      const kit = result.data.lessonKit;
      writeCachedLessonKit(msgId, kit);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId && m.reply
            ? { ...m, reply: { ...m.reply, lessonKit: kit } }
            : m
        )
      );
    } catch {
      setLessonErrorByMsgId((prev) => ({
        ...prev,
        [msgId]: 'Could not connect to build the 3-stage lesson. Please try again.',
      }));
    } finally {
      delete lessonInFlightRef.current[msgId];
      setGeneratingLessonMsgId(null);
    }
  };

  const handleLogLessonWeakness = async (params: {
    conceptTag: string;
    subject: string;
    exactMistake: string;
    whyItHappened: string;
    simpleCorrection: string;
    correctRule: string;
    newExample: string;
  }) => {
    const resp = await fetch('/api/astra/black-notebook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...params,
        sourceContext: 'Astra 3-Stage Lesson Exam',
      }),
    });
    if (resp.ok) {
      await loadAstraBackendData();
    }
  };

  const handleSyncBlackToJournal = async (entry: BlackNotebookEntry) => {
    await saveJournalEntry(buildJournalEntryFromBlackNotebook(entry), false);
  };

  const handleSyncBlueToJournal = async (entry: BlueNotebookEntry) => {
    await saveJournalEntry(buildJournalEntryFromBlueNotebook(entry), false);
  };

  const handleSaveResearchToBlue = async (res: AstraResearchResource) => {
    const resp = await fetch('/api/astra/blue-notebook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: res.title,
        subject: `${res.sourceClassification} Resource (${res.pricing})`,
        discoverySummary: res.summary,
        whyItMatters: res.whyRelevant || res.accessNotes,
        connectionToGoals: `${res.accessNotes} · Verified ${res.publicationOrVerificationDate}`,
        sourceTitle: res.provider,
        sourceUrl: res.url,
        tags: [res.pricing.toLowerCase(), res.sourceClassification.toLowerCase()],
      }),
    });
    if (resp.ok) {
      await loadAstraBackendData();
    }
  };

  const handleContextualAction = (action: AstraContextualAction) => {
    if (action.drawerTab) {
      setActiveTab(action.drawerTab);
      return;
    }
    if (action.section) {
      navigateTo(action.section as NavSectionKey, action.intent as NavigationIntent | undefined);
      if (viewMode === 'fullscreen') {
        setViewMode('panel');
      }
      setAiHelpOpen(false);
    }
  };

  const handleLaunchAction = (launcher: AstraActionLauncher) => {
    try {
      switch (launcher.kind) {
        case 'handwriting_studio':
          openHandwritingStudio({
            language: launcher.language === 'german' ? 'german' : 'chinese',
            sourceLabel: 'Astra Chat',
          });
          return;
        case 'black_notebook':
          setActiveTab('black_notebook');
          setMobileNavOpen(false);
          return;
        case 'sat_unit':
          navigateTo('sat_mastery_13');
          break;
        case 'act_science':
          navigateTo('act_science_13');
          break;
        case 'math_mastery':
          navigateTo('math_mastery_13');
          break;
        case 'focus_sprint':
          navigateTo('focus_matrix', { focusAnchor: 'timer' });
          break;
        case 'chinese_hsk':
          navigateTo('hsk_prep');
          break;
        case 'german_lab':
          navigateTo('german_prep');
          break;
        case 'toefl_det':
          navigateTo('det_prep');
          break;
        case 'university_explorer':
          navigateTo('university_explorer', { universityTab: 'level1' });
          break;
        case 'essay_studio':
          navigateTo('essay_studio');
          break;
        default:
          return;
      }
      if (viewMode === 'fullscreen') setViewMode('panel');
      setAiHelpOpen(false);
    } catch {
      setAttachmentNotice(`Could not open "${launcher.label}". Please use the top navigation bar.`);
    }
  };

  const handleClose = () => {
    voice.stopListening();
    voice.stopSpeaking();
    setMobileNavOpen(false);
    setAiHelpOpen(false);
  };

  // Exact Blueprint Left Sidebar: Top (Hamburger + Search) · Middle (Check List, New Chat, Chat History + Scrollable List) · Bottom (6 vertical actions)
  const renderLeftSidebar = (isMobileDrawer = false) => {
    const collapsed = isMobileDrawer ? false : sidebarCollapsed;

    const sidebarRowBase =
      'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]';
    const sidebarRowInactive =
      'world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface)]/65';
    const sidebarRowActive =
      'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--world-border-strong)] shadow-xs';

    return (
      <nav
        aria-label="Astra navigation sidebar"
        className="flex flex-col h-full astra-glass-sidebar border-r overflow-hidden p-2.5 gap-2"
      >
        {/* TOP ZONE: 1. Hamburger menu button + 2. Search My Chats icon beside it */}
        <div className="shrink-0 flex flex-col gap-1.5">
          <div
            className={`flex items-center gap-1 ${
              collapsed ? 'flex-col justify-center' : 'justify-between'
            }`}
          >
            <div className={`flex items-center gap-1 ${collapsed ? 'flex-col' : 'min-w-0'}`}>
              <button
                type="button"
                onClick={() => {
                  if (isMobileDrawer) {
                    setMobileNavOpen(false);
                  } else {
                    setSidebarCollapsed((prev) => !prev);
                  }
                }}
                title={
                  isMobileDrawer
                    ? 'Close navigation menu'
                    : collapsed
                    ? 'Expand sidebar'
                    : 'Collapse sidebar'
                }
                aria-label={
                  isMobileDrawer
                    ? 'Close navigation menu'
                    : collapsed
                    ? 'Expand sidebar'
                    : 'Collapse sidebar'
                }
                className="inline-flex items-center justify-center p-2 rounded-xl world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface)]/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] shrink-0"
              >
                <Menu className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isMobileDrawer) {
                    setHistoryListOpen(true);
                    setSearchOpen(true);
                    window.setTimeout(() => searchInputRef.current?.focus(), 90);
                  } else {
                    handleToggleSearchChats();
                  }
                }}
                title="Search My Chats"
                aria-label="Search My Chats"
                aria-expanded={!collapsed && (searchOpen || searchQuery.trim().length > 0)}
                className={`inline-flex items-center justify-center p-2 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] shrink-0 ${
                  searchOpen || searchQuery.trim()
                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--world-border-strong)]'
                    : 'world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface)]/70'
                }`}
              >
                <Search className="w-4 h-4 shrink-0" />
              </button>

              {!collapsed && (
                <span className="font-serif-display text-sm font-semibold world-text pl-1 truncate">
                  {AVATAR_CHARACTER_IDENTITY.name}
                </span>
              )}
            </div>

            {isMobileDrawer && (
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close sidebar"
                className="p-1.5 rounded-lg world-text-muted hover:text-[var(--world-text)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {!collapsed && (searchOpen || searchQuery.trim().length > 0) && (
            <div className="pt-0.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 world-text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Titles & messages..."
                  aria-label="Search chat titles and message content"
                  className="world-input w-full pl-8 pr-7 py-1.5 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear chat search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 world-text-muted hover:text-[var(--world-text)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* MIDDLE ZONE: 3. Check List · 4. New Chat · 5. Chat History + scrollable real conversation list */}
        <div className="flex-1 min-h-0 flex flex-col gap-1 border-t border-[var(--world-border)] pt-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('checklist');
              setNotebooksMenuOpen(false);
              setMobileNavOpen(false);
            }}
            title="Check List"
            aria-label="Check List"
            className={`${sidebarRowBase} shrink-0 ${collapsed ? 'justify-center px-2' : ''} ${
              activeTab === 'checklist' ? sidebarRowActive : sidebarRowInactive
            }`}
          >
            <ListChecks className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Check List</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              setNotebooksMenuOpen(false);
              handleNewChat();
            }}
            title="New Chat"
            aria-label="New Chat"
            className={`${sidebarRowBase} shrink-0 ${collapsed ? 'justify-center px-2' : ''} world-btn-primary`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">New Chat</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              if (collapsed) {
                setSidebarCollapsed(false);
                setHistoryListOpen(true);
              } else {
                setHistoryListOpen((prev) => !prev);
              }
            }}
            title="Chat History"
            aria-label="Toggle Chat History"
            aria-expanded={!collapsed && historyListOpen}
            className={`${sidebarRowBase} shrink-0 ${collapsed ? 'justify-center px-2' : 'justify-between'} ${sidebarRowInactive}`}
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <History className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">Chat History</span>}
            </span>
            {!collapsed && (
              <span className="inline-flex items-center gap-1 text-[10px] world-text-soft shrink-0">
                <span className="tabular-nums">{historyTotal}</span>
                {historyListOpen ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
              </span>
            )}
          </button>

          {/* Compact scrollable list of actual previous conversations (lazy-loads older pages on scroll) */}
          {!collapsed && historyListOpen && (
            <div
              className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pl-1.5 pr-0.5 py-0.5 space-y-1"
              aria-label="Saved conversations"
              onScroll={(e) => {
                const el = e.currentTarget;
                if (
                  historyHasMore &&
                  !loadingMoreHistory &&
                  el.scrollTop + el.clientHeight >= el.scrollHeight - 72
                ) {
                  handleLoadMoreConversations();
                }
              }}
            >
              {conversations.length === 0 ? (
                <p className="px-2 py-3 text-[11px] world-text-muted leading-snug">
                  {searchQuery.trim()
                    ? `No chats match "${searchQuery.trim()}".`
                    : 'No saved conversations yet.'}
                </p>
              ) : (
                conversations.map((conv) => {
                  const isActive = conv.id === activeConversationId && activeTab === 'mentor';
                  const isRenaming = renamingId === conv.id;
                  return (
                    <div
                      key={conv.id}
                      className={`group rounded-lg border px-2 py-1.5 transition-colors ${
                        isActive
                          ? 'bg-[var(--accent-primary-soft)] border-[var(--world-border-strong)]'
                          : 'border-transparent hover:bg-[var(--world-surface)]/70 hover:border-[var(--world-border)]'
                      }`}
                    >
                      {isRenaming ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleRenameConversation(conv.id);
                          }}
                          className="flex items-center gap-1"
                        >
                          <input
                            type="text"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                e.stopPropagation();
                                setRenamingId(null);
                              }
                            }}
                            autoFocus
                            className="world-input flex-1 min-w-0 px-1.5 py-0.5 text-[11px]"
                            aria-label="Rename conversation"
                          />
                          <button
                            type="submit"
                            className="world-btn-primary p-1 rounded cursor-pointer"
                            aria-label="Save conversation name"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            className="world-btn-soft p-1 rounded cursor-pointer"
                            aria-label="Cancel rename"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setNotebooksMenuOpen(false);
                              setAvatarMenuOpen(false);
                              void openConversation(conv.id, true);
                            }}
                            className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-primary)] rounded"
                          >
                            <p
                              className={`text-[11px] truncate ${
                                isActive ? 'font-semibold text-[var(--accent-primary)]' : 'font-medium world-text'
                              }`}
                            >
                              {conv.title}
                            </p>
                            {searchQuery.trim() && conv.matchedSnippet ? (
                              <p className="text-[10px] text-[var(--accent-primary)]/90 truncate mt-0.5">
                                {conv.matchedSnippet}
                              </p>
                            ) : null}
                            <p className="text-[10px] world-text-soft truncate">
                              {formatRelativeTime(conv.updatedAt)} · {conv.messageCount} msgs
                            </p>
                          </button>
                          <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(conv.id);
                                setRenameDraft(conv.title);
                              }}
                              title="Rename chat"
                              aria-label={`Rename ${conv.title}`}
                              className="p-1 rounded world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface-soft)] cursor-pointer"
                            >
                              <Pencil className="w-2.5 h-2.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteConversation(conv.id)}
                              title="Delete chat"
                              aria-label={`Delete ${conv.title}`}
                              className="p-1 rounded world-text-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-[var(--world-surface-soft)] cursor-pointer"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              {historyHasMore && (
                <button
                  type="button"
                  onClick={handleLoadMoreConversations}
                  disabled={loadingMoreHistory}
                  className="w-full py-1.5 px-2 mt-1 rounded-lg text-[10px] font-medium world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface)]/70 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {loadingMoreHistory ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Loading older chats...</span>
                    </>
                  ) : (
                    <span>
                      Load older chats ({Math.max(0, historyTotal - conversations.length)} more)
                    </span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM ZONE: 6 compact vertically stacked navigation buttons */}
        <div className="shrink-0 mt-auto pt-2 border-t border-[var(--world-border)] flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => handleSidebarNavigate('learning_intelligence', { openCourse: true })}
            title="Continue My Lesson"
            aria-label="Continue My Lesson"
            className={`${sidebarRowBase} py-1.5 ${collapsed ? 'justify-center px-2' : ''} ${sidebarRowInactive}`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span className="truncate">Continue My Lesson</span>}
          </button>

          <button
            type="button"
            onClick={() => handleSidebarNavigate('journals_library', { journalViewMode: 'central' })}
            title="View My Journal"
            aria-label="View My Journal"
            className={`${sidebarRowBase} py-1.5 ${collapsed ? 'justify-center px-2' : ''} ${sidebarRowInactive}`}
          >
            <BookText className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span className="truncate">View My Journal</span>}
          </button>

          <button
            type="button"
            onClick={() => handleSidebarNavigate('focus_matrix', { focusAnchor: 'timer' })}
            title="Focus"
            aria-label="Focus"
            className={`${sidebarRowBase} py-1.5 ${collapsed ? 'justify-center px-2' : ''} ${sidebarRowInactive}`}
          >
            <Timer className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span className="truncate">Focus</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('black_notebook');
              setNotebooksMenuOpen(false);
              setMobileNavOpen(false);
            }}
            title="Review My Weakness"
            aria-label="Review My Weakness"
            className={`${sidebarRowBase} py-1.5 ${collapsed ? 'justify-center px-2' : 'justify-between'} ${
              activeTab === 'black_notebook' ? sidebarRowActive : sidebarRowInactive
            }`}
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span className="truncate">Review My Weakness</span>}
            </span>
            {!collapsed && activeWeaknessCount > 0 && (
              <span className="text-[10px] tabular-nums world-text-soft shrink-0">
                {activeWeaknessCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSidebarNavigate('university_explorer', { universityTab: 'level1' })}
            title="Research University"
            aria-label="Research University"
            className={`${sidebarRowBase} py-1.5 ${collapsed ? 'justify-center px-2' : ''} ${sidebarRowInactive}`}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span className="truncate">Research University</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              const inferredLang =
                activeSection === 'german_prep' ||
                /german|testdaf|dsh|deutsch/i.test(
                  `${activeMentorContext?.learningDomain || ''} ${activeMentorContext?.lessonTitle || ''}`
                )
                  ? 'german'
                  : 'chinese';
              openHandwritingStudio({
                language: inferredLang,
                sourceLabel: 'Astra AI Tutor',
              });
            }}
            title="Practice Writing Now"
            aria-label="Practice Writing Now"
            className={`${sidebarRowBase} py-1.5 ${collapsed ? 'justify-center px-2' : ''} ${sidebarRowInactive}`}
          >
            <PenTool className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span className="truncate">Practice Writing Now</span>}
          </button>

          <button
            type="button"
            onClick={() =>
              handleSidebarNavigate('business_academy', {
                businessPathwayId: 'foundations',
                businessTab: 'lessons',
              })
            }
            title="Business"
            aria-label="Business"
            className={`${sidebarRowBase} py-1.5 ${collapsed ? 'justify-center px-2' : ''} ${sidebarRowInactive}`}
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span className="truncate">Business</span>}
          </button>
        </div>
      </nav>
    );
  };

  if (!isAiHelpOpen) return null;

  const isFullscreen = viewMode === 'fullscreen';

  return (
    <div
      className={`fixed inset-0 z-50 flex ${isFullscreen ? 'items-stretch justify-stretch' : 'justify-end'}`}
      role="dialog"
      aria-modal="true"
      aria-label="Astra AI Tutor, Guide & Website Specialist"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs motion-modal-backdrop"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Main Shell — Unified Starlit Midnight Anime Study Room */}
      <aside
        className={`relative z-10 flex astra-room-shell shadow-2xl overflow-hidden transition-all duration-300 ${
          isFullscreen
            ? 'w-full h-full motion-modal-enter'
            : 'w-full max-w-[1180px] h-full border-l border-[var(--world-border-strong)] motion-drawer-enter'
        }`}
      >
        {/* Seamless Ambient Stars & Soft Glowing Orbs behind Sidebar + Checklist + Chat */}
        <AstraAmbientSky />

        {/* Desktop Collapsible Left Sidebar (visible by default) */}
        <div
          className={`relative z-10 hidden md:flex shrink-0 flex-col transition-[width] duration-200 ${
            sidebarCollapsed ? 'w-[60px]' : 'w-[258px]'
          }`}
        >
          {renderLeftSidebar(false)}
        </div>

        {/* Mobile Slide-Out Navigation Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden fixed inset-0 z-30 flex">
            <div
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-[280px] max-w-[86vw] h-full shadow-2xl astra-room-shell motion-drawer-left-enter overflow-hidden">
              <AstraAmbientSky compact />
              <div className="relative z-10 h-full">
                {renderLeftSidebar(true)}
              </div>
            </div>
          </div>
        )}

        {/* Right / Main Workspace Column — Container query recalculates Astra's size live on sidebar open/close */}
        <div className="relative z-10 flex-1 min-w-0 flex flex-col h-full overflow-x-hidden [container-type:inline-size]">
          {/* Clean Minimal Header — NO row of navigation buttons underneath Astra's intro */}
          <div className="px-3 sm:px-5 py-2.5 sm:py-3 border-b astra-glass-header flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                title="Open Astra menu"
                aria-label="Open Astra navigation menu"
                className="md:hidden world-btn-soft p-2 rounded-xl shrink-0 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <AvatarCharacterStage
                expression={drawerExpression}
                size={avatarSize === 'small' ? 'compact' : 'header'}
              />
              <div className="min-w-0">
                <h2 className="font-serif-display text-sm sm:text-base font-semibold world-text truncate">
                  {activeTab === 'checklist'
                    ? 'The List of the Day'
                    : activeTab === 'black_notebook'
                    ? 'Black Notebook'
                    : activeTab === 'blue_notebook'
                    ? 'Blue Notebook'
                    : activeTab === 'retention'
                    ? 'Retention'
                    : activeTab === 'research'
                    ? 'Research'
                    : messages.length > 0
                    ? activeConversationTitle
                    : AVATAR_CHARACTER_IDENTITY.name}
                </h2>
                <p className="text-[11px] world-text-muted truncate">
                  {AVATAR_CHARACTER_IDENTITY.name} · {AVATAR_EXPRESSION_LABELS[drawerExpression]}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0 relative">
              {voice.isSpeaking && (
                <button
                  type="button"
                  onClick={voice.stopSpeaking}
                  className="world-btn-soft inline-flex items-center gap-1 px-2 py-1.5 text-[11px] rounded-lg cursor-pointer"
                  title="Stop Astra voice"
                >
                  <VolumeX className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span className="hidden sm:inline">Stop</span>
                </button>
              )}

              {activeTab !== 'mentor' && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('mentor');
                    setNotebooksMenuOpen(false);
                  }}
                  className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-xl whitespace-nowrap cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Chat</span>
                </button>
              )}

              {/* Direct Inline Small / Medium / Normal Selector on Wide Screens */}
              <div
                className="hidden lg:inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-[var(--world-surface-soft)]/80 border border-[var(--world-border)] shrink-0"
                role="group"
                aria-label="Astra avatar size"
              >
                {(
                  [
                    { id: 'small', label: 'Small' },
                    { id: 'medium', label: 'Medium' },
                    { id: 'normal', label: 'Normal' },
                  ] as { id: AstraAvatarSize; label: string }[]
                ).map((opt) => {
                  const selected = avatarSize === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => void saveAstraAvatarSize(opt.id)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-xs'
                          : 'world-text-muted hover:text-[var(--world-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Compact Avatar Size Menu on Tablets & Mobile */}
              <div className="relative lg:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setNotebooksMenuOpen(false);
                    setAvatarMenuOpen((prev) => !prev);
                  }}
                  title="Astra Avatar Size"
                  aria-label="Astra Avatar Size"
                  aria-expanded={avatarMenuOpen}
                  className={`world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-xl whitespace-nowrap cursor-pointer ${
                    avatarMenuOpen ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]' : ''
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline capitalize">{avatarSize}</span>
                </button>

                {avatarMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setAvatarMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div
                      role="menu"
                      aria-label="Astra avatar size"
                      className="absolute right-0 mt-2 w-60 z-30 rounded-xl astra-room-shell border border-[var(--world-border-strong)] shadow-2xl p-1.5 space-y-0.5 motion-dropdown-enter"
                    >
                      <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wide world-text-soft">
                        Astra Avatar Size
                      </p>
                      {(
                        [
                          {
                            id: 'small',
                            label: 'Small',
                            detail: 'Compact floating corner avatar',
                          },
                          {
                            id: 'medium',
                            label: 'Medium',
                            detail: 'Moderate floating assistant avatar',
                          },
                          {
                            id: 'normal',
                            label: 'Normal',
                            detail: 'Prominent animated workspace avatar',
                          },
                        ] as { id: AstraAvatarSize; label: string; detail: string }[]
                      ).map((opt) => {
                        const selected = avatarSize === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={selected}
                            onClick={() => {
                              void saveAstraAvatarSize(opt.id);
                              setAvatarMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left cursor-pointer transition-colors ${
                              selected
                                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                                : 'world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface)]/70'
                            }`}
                          >
                            <span className="min-w-0">
                              <span className="block text-xs font-medium leading-tight">
                                {opt.label}
                              </span>
                              <span className="block text-[10px] world-text-soft leading-tight mt-0.5">
                                {opt.detail}
                              </span>
                            </span>
                            {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* Quiet top-right Notebooks menu preserving Black/Blue Notebooks, Retention & Research */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAvatarMenuOpen(false);
                    setNotebooksMenuOpen((prev) => !prev);
                  }}
                  title="Notebooks & Research"
                  aria-label="Notebooks & Research"
                  aria-expanded={notebooksMenuOpen}
                  className={`world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-xl whitespace-nowrap cursor-pointer ${
                    notebooksMenuOpen ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]' : ''
                  }`}
                >
                  <BookMarked className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Notebooks</span>
                </button>

                {notebooksMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setNotebooksMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-2 w-52 z-30 rounded-xl astra-room-shell border border-[var(--world-border-strong)] shadow-2xl p-1.5 space-y-0.5 motion-dropdown-enter">
                      {[
                        {
                          id: 'black_notebook' as DrawerTab,
                          label: 'Black Notebook',
                          icon: BookMarked,
                          count: activeWeaknessCount,
                        },
                        {
                          id: 'blue_notebook' as DrawerTab,
                          label: 'Blue Notebook',
                          icon: Sparkles,
                          count: astraState.blueNotebook.length,
                        },
                        {
                          id: 'retention' as DrawerTab,
                          label: 'Retention',
                          icon: CalendarClock,
                          count: dueRetentionCount,
                        },
                        {
                          id: 'research' as DrawerTab,
                          label: 'Research',
                          icon: Globe,
                          count: 0,
                        },
                      ].map((item) => {
                        const Icon = item.icon;
                        const isSelected = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setActiveTab(item.id);
                              setNotebooksMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                                : 'world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface)]/70'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {item.count > 0 && (
                              <span className="text-[10px] tabular-nums world-text-soft">
                                {item.count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setViewMode((prev) => (prev === 'panel' ? 'fullscreen' : 'panel'))
                }
                title={isFullscreen ? 'Switch to side panel' : 'Expand to full-screen mode'}
                aria-label={isFullscreen ? 'Collapse to side panel' : 'Expand to full-screen'}
                className="world-btn-soft p-2 rounded-xl cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="world-btn-soft p-2 rounded-xl cursor-pointer"
                aria-label="Collapse Astra Assistant"
                title="Collapse Astra"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Interactive Workspace (Right Side) */}
          {activeTab === 'checklist' ? (
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-5">
              <AstraBeginnerChecklist
                expression={drawerExpression}
                avatarSize={avatarSize}
                activeWeaknessCount={activeWeaknessCount}
                dueRetentionCount={dueRetentionCount}
                onOpenSection={handleSidebarNavigate}
                onOpenBlackNotebook={() => setActiveTab('black_notebook')}
                onStartChatWithPrompt={(prompt) => {
                  setActiveTab('mentor');
                  if (prompt) {
                    void callAstraMentor({ userText: prompt });
                  } else {
                    window.setTimeout(() => textareaRef.current?.focus(), 60);
                  }
                }}
              />
            </div>
          ) : activeTab !== 'mentor' ? (
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
              <div className={isFullscreen ? 'max-w-4xl mx-auto' : ''}>
                {activeTab === 'black_notebook' && (
                  <BlackNotebookPanel
                    entries={astraState.blackNotebook}
                    detectedWeakConcepts={detectedWeakConceptNames}
                    onRefreshState={loadAstraBackendData}
                    onSyncEntryToJournal={handleSyncBlackToJournal}
                    onPracticeConceptInMentor={(concept, subject) => {
                      setActiveTab('mentor');
                      void callAstraMentor({
                        userText: `Re-teach "${concept}" (${subject}) from first principles using a fresh analogy and worked example, then test me on a different variation.`,
                        preferredMethod: 'analogy',
                      });
                    }}
                  />
                )}

                {activeTab === 'blue_notebook' && (
                  <BlueNotebookPanel
                    entries={astraState.blueNotebook}
                    onRefreshState={loadAstraBackendData}
                    onSyncEntryToJournal={handleSyncBlueToJournal}
                  />
                )}

                {activeTab === 'retention' && (
                  <SpacedRetentionPanel
                    records={astraState.retentionRecords}
                    masteredConcepts={masteredConceptNames}
                    onRefreshState={loadAstraBackendData}
                    onOpenTopicRevisionInMentor={(topic, subject) => {
                      setActiveTab('mentor');
                      void callAstraMentor({
                        userText: `My spaced retention score declined on "${topic}" (${subject}). Reopen guided revision with a visual breakdown and fresh real-world application.`,
                        preferredMethod: 'diagram',
                      });
                    }}
                  />
                )}

                {activeTab === 'research' && (
                  <GroundedResearchPanel
                    evidenceSnapshot={evidenceSnapshot}
                    onSaveResourceToBlueNotebook={handleSaveResearchToBlue}
                  />
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Conversation Stream — Clean Spacious Right-Side Workspace */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-4 sm:py-6">
                <div
                  className={`${
                    messages.length === 0 && !loadingThread
                      ? 'min-h-full flex flex-col justify-center items-center py-2 sm:py-4'
                      : 'space-y-4'
                  } max-w-3xl mx-auto w-full min-w-0`}
                >
                  {loadingThread && (
                    <div className="flex items-center justify-center gap-2 text-xs world-text-muted px-2 py-8">
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                      <span>Reopening saved conversation...</span>
                    </div>
                  )}

                  {/* Centered New-Conversation Welcome Stage */}
                  {!loadingThread && messages.length === 0 && (
                    <div className="w-full max-w-2xl mx-auto flex flex-col items-center text-center space-y-5 motion-tab-enter min-w-0">
                      {avatarSize === 'normal' ? (
                        <AvatarCharacterStage
                          expression={drawerExpression}
                          size="hero"
                          showExpressionCaption={false}
                        />
                      ) : avatarSize === 'medium' ? (
                        <AvatarCharacterStage
                          expression={drawerExpression}
                          size="card"
                          showExpressionCaption={false}
                        />
                      ) : null}

                      <div className="space-y-2.5 max-w-lg px-2">
                        <p className="text-[11px] font-medium tracking-wide world-text-soft">
                          {AVATAR_CHARACTER_IDENTITY.name} · {AVATAR_EXPRESSION_LABELS[drawerExpression]}
                        </p>
                        <h3 className="font-serif-display text-2xl sm:text-[30px] font-semibold world-text leading-tight text-balance">
                          Hello! I&apos;m Astra. What&apos;s on your mind today?
                        </h3>
                        <p className="text-xs sm:text-[13px] leading-relaxed world-text-muted">
                          {personalizedIntro}
                        </p>
                        <div className="pt-1 flex items-center justify-center gap-3 text-[11px] world-text-soft">
                          <span>
                            Mode: <strong className="world-text">{activeModeBadge}</strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() =>
                              void voice.speakText(
                                `Hello! I'm Astra. What's on your mind today? ${personalizedIntro}`
                              )
                            }
                            className="astra-nav-link inline-flex items-center gap-1 text-[var(--accent-primary)] font-medium cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Listen</span>
                          </button>
                        </div>
                      </div>

                      {/* 4 Exact Suggested Conversation Prompts */}
                      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                        {[
                          {
                            label: 'Where should I start today?',
                            subtitle: 'Review your real priorities and pick one focused step.',
                            icon: Compass,
                            action: () =>
                              void callAstraMentor({
                                userText:
                                  'Where should I start today? Look at my real recorded evidence, unfinished priorities, active weaknesses, and nearest deadlines, then recommend one clear next action.',
                              }),
                          },
                          {
                            label: 'What is my progress in my profile?',
                            subtitle: 'Summarize your GPA, tests, study hours, and stage.',
                            icon: UserCheck,
                            action: () =>
                              void callAstraMentor({
                                userText:
                                  'What is my progress in my profile right now? Summarize my academic profile completeness, standardized tests, study hours, verified XP, and current stage honestly based only on saved records.',
                              }),
                          },
                          {
                            label: 'How do I prepare for my dream university?',
                            subtitle: dreamUniversityName
                              ? `Build a step-by-step plan for ${dreamUniversityName}.`
                              : 'Build a practical admissions and scholarship roadmap.',
                            icon: GraduationCap,
                            action: () =>
                              void callAstraMentor({
                                userText: dreamUniversityName
                                  ? `How do I prepare for my dream university (${dreamUniversityName})? Check my current evidence against admissions and scholarship requirements and give me concrete next steps.`
                                  : 'How do I prepare for my dream university as an international applicant? Walk me through academic, testing, essay, extracurricular, and scholarship steps.',
                              }),
                          },
                          {
                            label: 'Continue my current lesson.',
                            subtitle: 'Jump back into your Learning Academy workspace.',
                            icon: BookOpen,
                            action: () =>
                              handleSidebarNavigate('learning_intelligence', { openCourse: true }),
                          },
                        ].map((prompt) => {
                          const Icon = prompt.icon;
                          return (
                            <button
                              key={prompt.label}
                              type="button"
                              disabled={sending}
                              onClick={prompt.action}
                              className="group astra-glass-prompt rounded-2xl p-3.5 text-left flex items-start gap-3 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                            >
                              <div className="p-2 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] shrink-0">
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-[13px] font-semibold world-text leading-snug group-hover:text-[var(--accent-primary)] transition-colors">
                                  {prompt.label}
                                </p>
                                <p className="text-[11px] world-text-muted mt-0.5 leading-snug">
                                  {prompt.subtitle}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Active Conversation Header Ribbon */}
                  {messages.length > 0 && (
                    <div className="astra-glass-panel rounded-2xl px-4 py-3 flex items-center gap-3.5">
                      <AvatarCharacterStage
                        expression={drawerExpression}
                        size="compact"
                        enableFloat={false}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-serif-display text-sm font-semibold world-text truncate">
                          {activeConversationTitle}
                        </p>
                        <p className="text-[11px] world-text-muted truncate">
                          {AVATAR_CHARACTER_IDENTITY.name} · {AVATAR_EXPRESSION_LABELS[drawerExpression]} ·{' '}
                          {activeModeBadge}
                          {enableWebSearch ? ' · Live Web Search' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleNewChat}
                        className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>New</span>
                      </button>
                    </div>
                  )}

                  {/* Message Bubbles */}
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex gap-2.5 motion-tab-enter ${
                        msg.role === 'user' ? 'justify-end' : 'items-start justify-start'
                      }`}
                    >
                      {msg.role === 'assistant' && !msg.error && (
                        <AvatarCharacterStage
                          expression={sending ? 'idle' : voice.isSpeaking ? 'speaking' : 'idle'}
                          size="compact"
                          enableFloat={false}
                          className="mt-1 shrink-0 hidden sm:inline-flex"
                        />
                      )}
                      <div
                        className={`rounded-2xl ${
                          msg.role === 'user'
                            ? 'px-4 py-3 space-y-2 max-w-[88%] astra-user-bubble'
                            : msg.error
                            ? 'p-5 space-y-3 max-w-[96%] border border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                            : 'flex-1 min-w-0 p-5 space-y-4 max-w-[96%] astra-msg-assistant world-text leading-relaxed'
                        }`}
                      >
                        {/* User Attachments Display */}
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {msg.attachments.map((att) => (
                              <div
                                key={att.id}
                                className={`rounded-lg border px-2 py-1.5 flex items-center gap-2 text-[11px] ${
                                  msg.role === 'user'
                                    ? 'border-white/25 bg-white/10'
                                    : 'border-[var(--world-border)] bg-[var(--world-surface)]'
                                }`}
                              >
                                {att.previewDataUrl ? (
                                  <img
                                    src={att.previewDataUrl}
                                    alt={att.name}
                                    className="w-8 h-8 rounded object-cover shrink-0"
                                  />
                                ) : att.kind === 'image' ? (
                                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <FileText className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="truncate max-w-[160px] font-medium">{att.name}</p>
                                  <p className="text-[10px] opacity-80">{formatFileSize(att.sizeBytes)}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0 space-y-2.5">
                            {msg.role === 'assistant' && msg.isStreaming && !msg.text ? (
                              <div className="flex items-center gap-2.5 py-1">
                                <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)] shrink-0" />
                                <div className="min-w-0 space-y-0.5">
                                  <p className="text-xs font-medium world-text">
                                    {msg.streamStatus || 'Understanding your question...'}
                                  </p>
                                  <p className="text-[10px] world-text-soft">
                                    {ASTRA_DEPTH_LABELS[msg.depthMode ?? effectiveDepthMode].label} ·{' '}
                                    {ASTRA_DEPTH_LABELS[msg.depthMode ?? effectiveDepthMode].personality}
                                    {enableWebSearch ? ' · Live Web Search' : ''}
                                  </p>
                                </div>
                              </div>
                            ) : msg.role === 'assistant' ? (
                              <>
                                {msg.text && (
                                  <AstraMarkdownContent
                                    content={msg.text}
                                    isStreaming={Boolean(msg.isStreaming)}
                                  />
                                )}
                                {msg.error && (
                                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300 space-y-2">
                                    <p className="leading-relaxed">{msg.error}</p>
                                    {msg.retryMeta && (
                                      <button
                                        type="button"
                                        disabled={sending}
                                        onClick={() => {
                                          const rm = msg.retryMeta!;
                                          void callAstraMentor({
                                            userText: rm.userText,
                                            displayUserText: rm.displayUserText,
                                            preferredMethod: rm.preferredMethod,
                                            triedMethods: rm.triedMethods,
                                            forceWebSearch: rm.enableWebSearch,
                                            forceVisual: rm.includeVisual,
                                            recentMathMistake: rm.recentMathMistake,
                                            depthModeOverride: rm.depthMode,
                                            autoModeOverride: rm.autoMode,
                                            replaceAssistantMessageId: msg.id,
                                          });
                                        }}
                                        className="world-btn-soft inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>
                                          Retry in {ASTRA_DEPTH_LABELS[msg.retryMeta.depthMode].label}
                                        </span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </>
                            ) : (
                              <p className="text-xs leading-relaxed whitespace-pre-line">
                                {msg.text}
                              </p>
                            )}
                          </div>
                          {msg.role === 'assistant' && !msg.error && !msg.isStreaming && msg.text && (
                            <button
                              type="button"
                              onClick={() => void voice.speakText(msg.text)}
                              title="Listen to Astra's voice explanation"
                              className="world-text-muted hover:text-[var(--accent-primary)] p-1 shrink-0 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {msg.reply && (
                          <AstraVisualTeachingCard
                            reply={msg.reply}
                            messageId={msg.id}
                            promptTopic={msg.promptTopic}
                            isBusy={sending}
                            onExplainDifferently={(method) =>
                              handleExplainDifferently(msg, method)
                            }
                            onSaveBlackDraft={handleSaveBlackDraft}
                            onSaveBlueDraft={handleSaveBlueDraft}
                            onLogMissedCheckToBlack={(q, idx) =>
                              handleLogMissedCheckToBlack(q, idx, msg.promptTopic)
                            }
                            onAdaptToMistake={(q, idx) => {
                              const picked = q.options[idx] ?? `Option ${idx + 1}`;
                              const right = q.options[q.correctIndex] ?? 'Correct answer';
                              const mistakeSummary = `Question: "${q.prompt}" | Student chose: "${picked}" | Correct answer: "${right}" | Rule: ${q.explanation}`;
                              void callAstraMentor({
                                userText: `I missed your practice question and picked "${picked}". Adapt your explanation directly to my mistake, explain clearly why my choice broke down, contrast it with the correct rule, and give me one fresh similar practice question.`,
                                displayUserText: `Adapt explanation to my mistake ("${picked}")`,
                                preferredMethod: 'step_breakdown',
                                triedMethods: msg.triedMethods ?? [],
                                recentMathMistake: mistakeSummary,
                              });
                            }}
                            generatingLesson={generatingLessonMsgId === msg.id}
                            lessonError={lessonErrorByMsgId[msg.id] ?? null}
                            onGenerateLessonKit={(opts) =>
                              handleGenerateLessonKit(msg.id, {
                                ...opts,
                                sourceLabel: msg.reply?.sourceDocumentUsed,
                              })
                            }
                            onAskAstra={(prompt) => void callAstraMentor({ userText: prompt })}
                            onLogLessonWeakness={(params) => void handleLogLessonWeakness(params)}
                          />
                        )}

                        {msg.reply?.inlineVisuals && msg.reply.inlineVisuals.length > 0 && (
                          <AstraInlineVisuals visuals={msg.reply.inlineVisuals} />
                        )}

                        {msg.reply?.writingExercise && (
                          <AstraInlineHandwritingPad exercise={msg.reply.writingExercise} />
                        )}

                        {msg.reply?.actionLaunchers && msg.reply.actionLaunchers.length > 0 && (
                          <div className="pt-3 border-t border-[var(--world-border)] space-y-2">
                            <div className="text-[10px] font-bold uppercase tracking-wider world-text-soft">
                              Immediate Actions
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {msg.reply.actionLaunchers.map((launcher) => (
                                <button
                                  key={launcher.id}
                                  type="button"
                                  onClick={() => handleLaunchAction(launcher)}
                                  className="group text-left rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer hover:opacity-95"
                                  style={{
                                    backgroundColor: 'var(--world-surface-soft)',
                                    borderColor: 'var(--world-border-strong)',
                                  }}
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold world-text truncate">
                                      {launcher.label}
                                    </div>
                                    {launcher.subtitle ? (
                                      <div className="text-[11px] world-text-muted truncate">
                                        {launcher.subtitle}
                                      </div>
                                    ) : null}
                                  </div>
                                  <ArrowRight
                                    className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                                    style={{ color: 'var(--accent-primary)' }}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.reply?.suggestedActionKeys &&
                          msg.reply.suggestedActionKeys.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--world-border)]">
                              {contextualActions
                                .filter((a) => msg.reply!.suggestedActionKeys!.includes(a.key))
                                .map((act) => (
                                  <button
                                    key={act.key}
                                    type="button"
                                    onClick={() => handleContextualAction(act)}
                                    className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg"
                                  >
                                    <span>{act.label}</span>
                                    <ArrowRight className="w-3 h-3 text-[var(--accent-primary)]" />
                                  </button>
                                ))}
                            </div>
                          )}
                      </div>
                    </div>
                  ))}

                  <div ref={scrollEndRef} />
                </div>
              </div>

              {/* Visible Glass Message Composer with Attachment, Search, Visual, Voice & Send */}
              <div className="border-t astra-glass-bar px-4 sm:px-6 py-3">
                <div className="max-w-3xl mx-auto space-y-2">
                  {/* Removable Pending Attachment Chips */}
                  {pendingAttachments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {pendingAttachments.map((att) => (
                        <div
                          key={att.id}
                          className="inline-flex items-center gap-1.5 rounded-lg astra-glass-panel px-2 py-1 text-[11px]"
                        >
                          {att.previewDataUrl ? (
                            <img
                              src={att.previewDataUrl}
                              alt={att.name}
                              className="w-5 h-5 rounded object-cover"
                            />
                          ) : att.kind === 'image' ? (
                            <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          )}
                          <span className="max-w-[140px] truncate world-text">{att.name}</span>
                          <span className="text-[10px] world-text-muted">
                            {formatFileSize(att.sizeBytes)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removePendingAttachment(att.id)}
                            aria-label={`Remove ${att.name}`}
                            className="world-text-muted hover:text-rose-500 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-end justify-between gap-3">
                    <div className="flex-1 min-w-0 space-y-1">
                      {(attachmentNotice || voice.voiceStatus) && (
                        <p className="text-[11px] world-text-muted">
                          {attachmentNotice || voice.voiceStatus}
                        </p>
                      )}
                    </div>
                    {avatarSize !== 'normal' && (messages.length > 0 || avatarSize === 'small') && (
                      <div
                        className="shrink-0 flex items-center gap-2 pb-0.5"
                        aria-label={`${AVATAR_CHARACTER_IDENTITY.name} floating companion`}
                      >
                        <AvatarCharacterStage
                          expression={drawerExpression}
                          size={avatarSize === 'small' ? 'dock-sm' : 'dock-md'}
                        />
                      </div>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void callAstraMentor({ userText: input });
                    }}
                    className="rounded-2xl astra-composer-glass p-2.5 space-y-2"
                  >
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={input}
                      onFocus={() => setInputFocused(true)}
                      onBlur={() => setInputFocused(false)}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void callAstraMentor({ userText: input });
                        }
                      }}
                      placeholder={`Ask ${AVATAR_CHARACTER_IDENTITY.name} anything (${activeModeBadge}) — Enter to send, Shift+Enter for new line`}
                      className="w-full resize-none bg-transparent text-xs leading-relaxed world-text placeholder:text-[var(--world-text-soft)] focus:outline-none px-1.5 py-1 max-h-[150px]"
                    />

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--world-border)]">
                      <div className="flex items-center gap-1 flex-wrap">
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          accept={ACCEPTED_FILE_TYPES}
                          className="hidden"
                          onChange={(e) => handleFilesSelected(e.target.files)}
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          title="Attach image, PDF, DOCX, TXT, CSV, or code file"
                          aria-label="Attach files"
                          className="world-btn-soft inline-flex items-center gap-1 px-2 py-1.5 text-[11px] rounded-lg"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Attach</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEnableWebSearch((prev) => !prev)}
                          title="Toggle live Google Search verification for current deadlines, scholarships & external facts"
                          aria-pressed={enableWebSearch}
                          className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] rounded-lg border transition-colors cursor-pointer ${
                            enableWebSearch
                              ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-medium'
                              : 'world-btn-soft border-[var(--world-border)]'
                          }`}
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Web Search</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIncludeVisual((prev) => !prev)}
                          title="Ask Astra to include a concept diagram or step-by-step visual breakdown"
                          aria-pressed={includeVisual}
                          className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] rounded-lg border transition-colors cursor-pointer ${
                            includeVisual
                              ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-medium'
                              : 'world-btn-soft border-[var(--world-border)]'
                          }`}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Visual</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (voice.isListening) {
                              voice.stopListening();
                            } else {
                              voice.startListening((transcript) => {
                                setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
                              });
                            }
                          }}
                          title={
                            voice.speechInputSupported
                              ? voice.isListening
                                ? 'Stop voice input'
                                : 'Speak your question to Astra'
                              : 'Voice dictation unavailable in this browser'
                          }
                          aria-label="Toggle voice input"
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            voice.isListening
                              ? 'bg-rose-500 text-white border-transparent'
                              : 'world-btn-soft border-[var(--world-border)]'
                          }`}
                        >
                          {voice.isListening ? (
                            <MicOff className="w-3.5 h-3.5" />
                          ) : (
                            <Mic className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* Segmented Auto | FAST | MEDIUM | DEEP personality & effort control */}
                        <div
                          role="group"
                          aria-label="Tutor depth mode"
                          className="inline-flex items-center rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => setAutoDepthMode(true)}
                            title={
                              autoDepthMode
                                ? `Auto selected ${inferredDepth.label}: ${inferredDepth.reason}`
                                : 'Let Astra automatically choose FAST, MEDIUM, or DEEP for each question'
                            }
                            aria-pressed={autoDepthMode}
                            className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                              autoDepthMode
                                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                                : 'world-text-muted hover:world-text'
                            }`}
                          >
                            Auto
                          </button>
                          {(['low', 'medium', 'high'] as AstraDepthMode[]).map((mode) => {
                            const selected = !autoDepthMode && depthMode === mode;
                            const isAutoPreview = autoDepthMode && inferredDepth.mode === mode && Boolean(input.trim() || pendingAttachments.length > 0);
                            return (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => {
                                  setAutoDepthMode(false);
                                  setDepthMode(mode);
                                }}
                                title={`${ASTRA_DEPTH_LABELS[mode].personality} — ${ASTRA_DEPTH_LABELS[mode].description}`}
                                aria-pressed={selected}
                                className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                                  selected
                                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                                    : isAutoPreview
                                    ? 'text-[var(--accent-primary)] underline decoration-dotted'
                                    : 'world-text-muted hover:world-text'
                                }`}
                              >
                                {ASTRA_DEPTH_LABELS[mode].label}
                              </button>
                            );
                          })}
                        </div>

                        {vaultDocs.length > 0 && (
                          <select
                            value={selectedDocId}
                            onChange={(e) => setSelectedDocId(e.target.value)}
                            aria-label="Study Vault document context"
                            className="hidden sm:block world-input text-[11px] py-1 px-2 max-w-[140px] truncate rounded-lg cursor-pointer"
                          >
                            <option value="">Vault: Auto</option>
                            {vaultDocs.map((doc) => (
                              <option key={doc.id} value={doc.id}>
                                {doc.originalName}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={sending || (!input.trim() && pendingAttachments.length === 0)}
                        className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl disabled:opacity-45 shrink-0"
                        aria-label="Send message to Astra"
                      >
                        {sending ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>Send</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
