import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityRecord,
  AssessmentDomain,
  AstraAvatarSize,
  AstraChecklistTask,
  ChecklistTaskOverride,
  EBookShelfCountry,
  EssayEntry,
  EssayRevision,
  EssayTimedSession,
  EvidenceItem,
  EvidenceStatus,
  ExtracurricularRecord,
  FoundationBackupSnapshot,
  JournalEntry,
  JournalSection,
  MatrixCategoryItem,
  OpportunityRecord,
  PersonalJournalCategoryId,
  PersonalThemeConfig,
  PlatformSettings,
  SavedUniversityEntry,
  SavedUniversityReadinessReport,
  ScholarshipCountryKey,
  StudentAcademicProfile,
  UniversityApplicationStatus,
  UniversityCountryFilter,
  UniversityPrepCheatSheetKey,
  UniversityProfile,
  UniversityResearchNote,
} from '../types/foundation';
import {
  buildAutoJournalFromActivity,
  inferPersonalJournalCategoryFromJournal,
} from '../engine/journalAndAuditEngine';
import {
  createId,
  deleteRecord,
  exportFullBackup,
  FoundationStateData,
  getDefaultSettings,
  importFullBackup,
  loadAllFoundationData,
  putActivitySafe,
  putRecord,
  putRecordsBatch,
} from '../db/indexedDb';
import {
  calculateRuleBasedXp,
  computeActivityHeatmap,
  computeEvidenceProgress,
  computeLast7DaysBars,
  computeLearningIntelligence,
  computeSubjectFocusDonut,
  DailyBarPoint,
  detectExtracurricularIssues,
  DonutSlice,
  EvidenceProgressSummary,
  HeatmapCell,
  isSubstantiatedCompletion,
  LearningIntelligenceReport,
} from '../engine/evidenceEngine';
import {
  buildIntelligentApplicationPlan,
  IntelligentApplicationPlan,
} from '../engine/applicationChecklistEngine';
import { DEFAULT_CORE_19_MATRIX, DEFAULT_STUDENT_PROFILE } from '../data/referenceCatalog';
import {
  applyPersonalThemeToDom,
  cachePersonalTheme,
  DEFAULT_PERSONAL_THEME,
  getPresetById,
  loadCachedPersonalTheme,
} from '../data/themePresets';

export type NavSectionKey =
  | 'overview'
  | 'learning_hours'
  | 'focus_matrix'
  | 'calendar'
  | 'essay_studio'
  | 'learning_intelligence'
  | 'cs_entrance_exam'
  | 'det_prep'
  | 'hsk_prep'
  | 'german_prep'
  | 'math_mastery_13'
  | 'sat_mastery_13'
  | 'act_science_13'
  | 'business_academy'
  | 'university_explorer'
  | 'recommendation_notes'
  | 'extracurricular_radar'
  | 'journals_library'
  | 'exploration_hub'
  | 'personal_streaks_xp'
  | 'completed_quests'
  | 'xp_audit'
  | 'profile'
  | 'data_vault';

export const VALID_NAV_SECTIONS: NavSectionKey[] = [
  'overview',
  'learning_hours',
  'focus_matrix',
  'calendar',
  'essay_studio',
  'learning_intelligence',
  'cs_entrance_exam',
  'det_prep',
  'hsk_prep',
  'german_prep',
  'math_mastery_13',
  'sat_mastery_13',
  'act_science_13',
  'business_academy',
  'university_explorer',
  'recommendation_notes',
  'extracurricular_radar',
  'journals_library',
  'exploration_hub',
  'personal_streaks_xp',
  'completed_quests',
  'xp_audit',
  'profile',
  'data_vault',
];

export interface NavigationIntent {
  journalSection?: JournalSection;
  journalCategory?: PersonalJournalCategoryId;
  journalViewMode?: 'central' | 'sections';
  ebookShelf?: EBookShelfCountry;
  observatoryMode?: 'Earth Hub Observatory' | 'Deep Space Finder';
  universityTab?: 'level1' | 'level2' | 'level3';
  universityCountry?: UniversityCountryFilter;
  specificCountry?: string;
  universityId?: string;
  level2Section?: string;
  radarTab?: 'extracurriculars' | 'radar';
  scholarshipCountry?: ScholarshipCountryKey;
  recommendationTab?: 'overview' | 'upload_learn';
  focusAnchor?: 'timer' | 'matrix' | 'tasks';
  focusCategoryId?: string;
  calendarDate?: string;
  calendarMode?: 'checklist' | 'timeline' | 'daily' | 'weekly' | 'monthly';
  essayAction?: 'new' | 'prompt';
  essayUniversityContext?: string;
  prepDomain?: AssessmentDomain;
  prepGroupKey?: string;
  prepTitle?: string;
  prepCheatSheetKey?: UniversityPrepCheatSheetKey;
  openCourse?: boolean;
  businessPathwayId?: string;
  businessTab?: 'lessons' | 'flashcards' | 'quizzes' | 'final_test' | 'notes_upload';
  entranceExamTab?: 'matcher' | 'tmua' | 'mat' | 'eju' | 'csca' | 'mocks' | 'black_book' | 'wildcard' | 'resources' | 'dashboard';
  fromUniversityId?: string;
  fromUniversityName?: string;
  fromModuleLabel?: string;
  fromSection?: NavSectionKey;
  nonce?: number;
}

export interface ActiveUniversityContext {
  universityId: string;
  universityName: string;
  focusedRequirement?: string;
  focusedRequirementKey?: string;
}

export interface ActiveMentorContext {
  scholarshipCountry?: ScholarshipCountryKey;
  scholarshipId?: string;
  scholarshipName?: string;
  scholarshipCaution?: string;
  learningDomain?: AssessmentDomain;
  lessonTitle?: string;
  missedQuestionPrompt?: string;
  missedConceptTag?: string;
  missedStandardExplanation?: string;
  businessPathwayId?: string;
  businessPathwayTitle?: string;
  businessLessonTitle?: string;
  businessWeakConcepts?: string[];
}

export type ToastKind = 'success' | 'info' | 'warning' | 'error';

export interface ToastNotification {
  id: string;
  kind: ToastKind;
  title: string;
  detail?: string;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

export interface AvatarCelebrationEvent {
  id: string;
  title: string;
  detail?: string;
  at: number;
}

interface FoundationContextValue {
  isLoading: boolean;
  error: string | null;
  activeSection: NavSectionKey;
  navigationIntent: NavigationIntent | null;
  setActiveSection: (section: NavSectionKey) => void;
  navigateTo: (section: NavSectionKey, intent?: NavigationIntent) => void;
  clearNavigationIntent: () => void;
  // AI Help, Persistent Avatar Guide & Global Interaction Feedback (Stages 2–3)
  isAiHelpOpen: boolean;
  setAiHelpOpen: (open: boolean) => void;
  isAvatarBubbleOpen: boolean;
  setAvatarBubbleOpen: (open: boolean) => void;
  activeUniversityContext: ActiveUniversityContext | null;
  setActiveUniversityContext: (ctx: ActiveUniversityContext | null) => void;
  activeMentorContext: ActiveMentorContext | null;
  setActiveMentorContext: (ctx: ActiveMentorContext | null) => void;
  avatarCelebration: AvatarCelebrationEvent | null;
  dismissAvatarCelebration: () => void;
  toasts: ToastNotification[];
  notify: (input: { kind: ToastKind; title: string; detail?: string }) => void;
  dismissToast: (id: string) => void;
  confirmDialog: ConfirmDialogOptions | null;
  requestConfirm: (options: ConfirmDialogOptions) => Promise<boolean>;
  resolveConfirm: (confirmed: boolean) => void;
  data: FoundationStateData;
  progress: EvidenceProgressSummary;
  learningIntelligence: LearningIntelligenceReport;
  extracurricularWarnings: ReturnType<typeof detectExtracurricularIssues>;
  donutData: DonutSlice[];
  weeklyBars: DailyBarPoint[];
  heatmapCells: HeatmapCell[];
  intelligentPlan: IntelligentApplicationPlan;
  reloadAll: () => Promise<void>;
  // Activities
  saveActivity: (
    input: Omit<ActivityRecord, 'id' | 'xpAwarded' | 'createdAt' | 'updatedAt' | 'history'> & {
      id?: string;
    },
    historySummary?: string
  ) => Promise<ActivityRecord>;
  updateActivityStatus: (
    activityId: string,
    newStatus: EvidenceStatus,
    evidenceNote?: string,
    durationOverride?: number | null
  ) => Promise<void>;
  correctActivityXp: (
    activityId: string,
    action: 'revoke' | 'correct' | 'restore',
    reason: string,
    correctedXp?: number
  ) => Promise<void>;
  deleteActivity: (activityId: string) => Promise<void>;
  // Essays
  createOrUpdateEssay: (essay: EssayEntry, historySummary?: string) => Promise<EssayEntry>;
  saveEssayRevision: (essayId: string, summary: string) => Promise<void>;
  logEssayTimedSession: (
    essayId: string,
    durationMinutes: number,
    wordsDelta: number,
    completedFullTarget: boolean
  ) => Promise<void>;
  trashEssay: (essayId: string) => Promise<void>;
  restoreEssay: (essayId: string) => Promise<void>;
  permanentlyDeleteEssay: (essayId: string) => Promise<void>;
  // Journals (6 sections + Central 16-category Development Journal)
  saveJournalEntry: (entry: JournalEntry, linkToActivity?: boolean) => Promise<JournalEntry>;
  trashJournalEntry: (entryId: string) => Promise<void>;
  restoreJournalEntry: (entryId: string) => Promise<void>;
  deleteJournalEntry: (entryId: string) => Promise<void>;
  // Universities & Research Notes
  saveUniversityNote: (note: UniversityResearchNote) => Promise<UniversityResearchNote>;
  deleteUniversityNote: (noteId: string) => Promise<void>;
  saveCustomUniversity: (uni: UniversityProfile) => Promise<UniversityProfile>;
  saveCustomUniversitiesBatch: (
    unis: UniversityProfile[]
  ) => Promise<{ added: number; skipped: number; total: number }>;
  toggleSaveUniversity: (universityId: string, universityName?: string) => Promise<boolean>;
  updateSavedUniversity: (
    universityId: string,
    patch: Partial<Pick<SavedUniversityEntry, 'applicationStatus' | 'targetIntake' | 'personalNote'>>,
    universityName?: string
  ) => Promise<void>;
  saveReadinessReport: (report: SavedUniversityReadinessReport) => Promise<SavedUniversityReadinessReport>;
  deleteReadinessReport: (reportId: string) => Promise<void>;
  saveChecklistOverride: (
    taskId: string,
    patch: Partial<Omit<ChecklistTaskOverride, 'taskId' | 'updatedAt'>>
  ) => Promise<void>;
  clearChecklistOverride: (taskId: string) => Promise<void>;
  saveAstraChecklistState: (
    tasks: AstraChecklistTask[],
    dismissedAutoIds?: string[]
  ) => Promise<void>;
  saveAstraAvatarSize: (size: AstraAvatarSize) => Promise<void>;
  // Extracurriculars & Opportunities
  saveExtracurricular: (record: ExtracurricularRecord) => Promise<ExtracurricularRecord>;
  deleteExtracurricular: (id: string) => Promise<void>;
  saveOpportunity: (record: OpportunityRecord) => Promise<OpportunityRecord>;
  deleteOpportunity: (id: string) => Promise<void>;
  // Profile, Settings & Personal Theme Customization (Stage 1B)
  activePersonalTheme: PersonalThemeConfig;
  previewPersonalTheme: PersonalThemeConfig | null;
  isThemeModalOpen: boolean;
  setThemeModalOpen: (open: boolean) => void;
  setPreviewPersonalTheme: (config: PersonalThemeConfig | null) => void;
  savePersonalTheme: (
    config: PersonalThemeConfig,
    updatedCategories?: MatrixCategoryItem[]
  ) => Promise<void>;
  resetPersonalTheme: (resetCategoryColors?: boolean) => Promise<void>;
  updateStudentProfile: (profile: StudentAcademicProfile) => Promise<void>;
  updateMatrixCategory: (category: MatrixCategoryItem) => Promise<void>;
  updateAllMatrixCategories: (categories: MatrixCategoryItem[]) => Promise<void>;
  addCustomCategory: (label: string, color: string, domain: MatrixCategoryItem['domain']) => Promise<void>;
  addCustomCollection: (name: string) => Promise<void>;
  toggleTheme: () => Promise<void>;
  // Backup & Restore
  exportBackup: () => Promise<FoundationBackupSnapshot>;
  restoreBackup: (raw: unknown, mode: 'merge' | 'replace') => Promise<Record<string, number>>;
}

const FoundationContext = createContext<FoundationContextValue | null>(null);

const EMPTY_INITIAL_DATA: FoundationStateData = {
  activities: [],
  essays: [],
  journals: [],
  universities: [],
  universityNotes: [],
  extracurriculars: [],
  opportunities: [],
  studentProfile: DEFAULT_STUDENT_PROFILE,
  settings: getDefaultSettings(),
};

function readSectionFromHash(): NavSectionKey {
  if (typeof window === 'undefined') return 'overview';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as NavSectionKey;
  return VALID_NAV_SECTIONS.includes(raw) ? raw : 'overview';
}

export function FoundationProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSectionState] = useState<NavSectionKey>(() => readSectionFromHash());
  const [navigationIntent, setNavigationIntent] = useState<NavigationIntent | null>(null);
  const [data, setData] = useState<FoundationStateData>(EMPTY_INITIAL_DATA);
  const [previewPersonalTheme, setPreviewPersonalTheme] = useState<PersonalThemeConfig | null>(null);
  const [isThemeModalOpen, setThemeModalOpen] = useState(false);
  const [isAiHelpOpen, setAiHelpOpen] = useState(false);
  const [isAvatarBubbleOpen, setAvatarBubbleOpen] = useState(false);
  const [activeUniversityContext, setActiveUniversityContext] =
    useState<ActiveUniversityContext | null>(null);
  const [activeMentorContext, setActiveMentorContext] =
    useState<ActiveMentorContext | null>(null);
  const [avatarCelebration, setAvatarCelebration] = useState<AvatarCelebrationEvent | null>(null);
  const celebrationTimerRef = useRef<number | null>(null);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogOptions | null>(null);
  const confirmResolverRef = useRef<((confirmed: boolean) => void) | null>(null);

  const dismissAvatarCelebration = useCallback(() => {
    if (celebrationTimerRef.current) {
      window.clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = null;
    }
    setAvatarCelebration(null);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (input: { kind: ToastKind; title: string; detail?: string }) => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, ...input }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);

      // Trigger subtle non-intrusive mentor celebration only for genuine saved progress
      if (input.kind === 'success') {
        if (celebrationTimerRef.current) {
          window.clearTimeout(celebrationTimerRef.current);
        }
        setAvatarCelebration({
          id,
          title: input.title,
          detail: input.detail,
          at: Date.now(),
        });
        celebrationTimerRef.current = window.setTimeout(() => {
          setAvatarCelebration(null);
          celebrationTimerRef.current = null;
        }, 6500);
      }
    },
    []
  );

  const requestConfirm = useCallback((options: ConfirmDialogOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      confirmResolverRef.current = resolve;
      setConfirmDialog(options);
    });
  }, []);

  const resolveConfirm = useCallback((confirmed: boolean) => {
    setConfirmDialog(null);
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    if (resolver) resolver(confirmed);
  }, []);

  const navigateTo = useCallback((section: NavSectionKey, intent?: NavigationIntent) => {
    const safeSection: NavSectionKey = VALID_NAV_SECTIONS.includes(section) ? section : 'overview';
    setActiveSectionState(safeSection);
    setNavigationIntent(intent ? { ...intent, nonce: Date.now() } : null);
    if (typeof window !== 'undefined') {
      const nextHash = `#${safeSection}`;
      if (window.location.hash !== nextHash) {
        try {
          window.history.pushState(null, '', nextHash);
        } catch {
          window.location.hash = nextHash;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const setActiveSection = useCallback(
    (section: NavSectionKey) => {
      navigateTo(section);
    },
    [navigateTo]
  );

  const clearNavigationIntent = useCallback(() => {
    setNavigationIntent(null);
  }, []);

  // Keep browser back/forward navigation synced with activeSection
  useEffect(() => {
    const onHashChange = () => {
      setActiveSectionState(readSectionFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('popstate', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('popstate', onHashChange);
    };
  }, []);

  const activePersonalTheme = useMemo<PersonalThemeConfig>(() => {
    if (data.settings.personalTheme) {
      return data.settings.personalTheme;
    }
    const fallback =
      data.settings.theme === 'dark'
        ? getPresetById('midnight_plum')!
        : getPresetById('ivory_rose_atelier')!;
    return {
      presetId: fallback.id,
      mode: fallback.mode,
      colors: { ...fallback.colors },
    };
  }, [data.settings.personalTheme, data.settings.theme]);

  // Apply cached theme immediately on first mount to eliminate flash before IndexedDB loads
  useEffect(() => {
    const cached = loadCachedPersonalTheme();
    applyPersonalThemeToDom(cached ?? DEFAULT_PERSONAL_THEME);
  }, []);

  // Keep DOM CSS variables synced with live preview (if open) or saved personal theme
  useEffect(() => {
    const effective = previewPersonalTheme ?? activePersonalTheme;
    applyPersonalThemeToDom(effective);
  }, [activePersonalTheme, previewPersonalTheme]);

  const reloadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const loaded = await loadAllFoundationData();
      setData(loaded);
      if (loaded.settings.personalTheme) {
        applyPersonalThemeToDom(loaded.settings.personalTheme);
        cachePersonalTheme(loaded.settings.personalTheme);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load IndexedDB records.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  // Derived Evidence-First Intelligence (strictly from real stored records)
  const progress = useMemo(() => computeEvidenceProgress(data.activities), [data.activities]);
  const learningIntelligence = useMemo(
    () => computeLearningIntelligence(data.activities, data.essays),
    [data.activities, data.essays]
  );
  const extracurricularWarnings = useMemo(
    () => detectExtracurricularIssues(data.extracurriculars),
    [data.extracurriculars]
  );
  const donutData = useMemo(
    () => computeSubjectFocusDonut(data.activities, data.settings.matrixCategories),
    [data.activities, data.settings.matrixCategories]
  );
  const weeklyBars = useMemo(() => computeLast7DaysBars(data.activities), [data.activities]);
  const heatmapCells = useMemo(() => computeActivityHeatmap(data.activities, 84), [data.activities]);
  const intelligentPlan = useMemo(
    () =>
      buildIntelligentApplicationPlan({
        studentProfile: data.studentProfile ?? DEFAULT_STUDENT_PROFILE,
        activities: data.activities,
        essays: data.essays,
        journals: data.journals,
        universities: data.universities,
        universityNotes: data.universityNotes,
        extracurriculars: data.extracurriculars,
        opportunities: data.opportunities,
        savedUniversities: data.settings.savedUniversities,
        savedReadinessReports: data.settings.savedReadinessReports,
        checklistTaskOverrides: data.settings.checklistTaskOverrides,
      }),
    [
      data.studentProfile,
      data.activities,
      data.essays,
      data.journals,
      data.universities,
      data.universityNotes,
      data.extracurriculars,
      data.opportunities,
      data.settings.savedUniversities,
      data.settings.savedReadinessReports,
      data.settings.checklistTaskOverrides,
    ]
  );

  // Save or update an ActivityRecord with immutable history & rule-based XP
  const saveActivity = useCallback(
    async (
      input: Omit<ActivityRecord, 'id' | 'xpAwarded' | 'createdAt' | 'updatedAt' | 'history'> & {
        id?: string;
      },
      historySummary?: string
    ): Promise<ActivityRecord> => {
      const now = new Date().toISOString();
      const existing = input.id ? data.activities.find((a) => a.id === input.id) : undefined;
      const xpAwarded = calculateRuleBasedXp({
        status: input.status,
        durationMinutes: input.durationMinutes,
        evidenceCount: input.evidence.length,
        hasAssessment: Boolean(input.assessment),
      });

      const record: ActivityRecord = {
        ...input,
        id: existing ? existing.id : createId('act'),
        xpAwarded,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
        history: existing
          ? [
              ...existing.history,
              {
                id: createId('hist'),
                timestamp: now,
                action: existing.status !== input.status ? 'status_changed' : 'updated',
                summary:
                  historySummary ??
                  (existing.status !== input.status
                    ? `Status updated from ${existing.status} to ${input.status}.`
                    : 'Updated activity record details.'),
                previousStatus: existing.status,
                newStatus: input.status,
              },
            ]
          : [
              {
                id: createId('hist'),
                timestamp: now,
                action: 'created',
                summary: historySummary ?? `Recorded ${input.status} activity in ${input.module}.`,
                newStatus: input.status,
              },
            ],
      };

      const { saved, deduplicated } = await putActivitySafe(record);
      let autoSyncedJournal: JournalEntry | null = null;

      // Stage 5.4.4 Automatic Journal Recording:
      // Only substantiated completions (completed/assessed/verified/mastered) auto-record to the Personal Journal.
      // Planned, Started, Attempted, or passive page opens NEVER create completed journal records.
      const shouldAutoJournal =
        isSubstantiatedCompletion(saved.status) &&
        saved.relatedEntityType !== 'journal' &&
        !saved.dedupeKey?.startsWith('journal_') &&
        !saved.dedupeKey?.startsWith('essay_rev_') &&
        !saved.dedupeKey?.startsWith('uninote_');

      if (shouldAutoJournal) {
        const autoDedupeKey = `auto_act_${saved.id}`;
        const existingAuto = data.journals.find(
          (j) => j.dedupeKey === autoDedupeKey || j.linkedActivityId === saved.id
        );
        autoSyncedJournal = buildAutoJournalFromActivity(saved, existingAuto);
        await putRecord('journals', autoSyncedJournal);
      }

      setData((prev) => {
        const filtered = prev.activities.filter((a) => a.id !== saved.id);
        const nextActivities = [saved, ...filtered].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        );
        const nextJournals = autoSyncedJournal
          ? [
              autoSyncedJournal,
              ...prev.journals.filter((j) => j.id !== autoSyncedJournal!.id),
            ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          : prev.journals;
        return {
          ...prev,
          activities: nextActivities,
          journals: nextJournals,
        };
      });
      if (!deduplicated && !input.dedupeKey) {
        notify({
          kind: 'success',
          title: existing ? 'Activity updated' : 'Activity recorded',
          detail: `${saved.title}${saved.xpAwarded > 0 ? ` (+${saved.xpAwarded} XP)` : ''}`,
        });
      }
      return saved;
    },
    [data.activities, data.journals, notify]
  );

  const updateActivityStatus = useCallback(
    async (
      activityId: string,
      newStatus: EvidenceStatus,
      evidenceNote?: string,
      durationOverride?: number | null
    ) => {
      const existing = data.activities.find((a) => a.id === activityId);
      if (!existing) return;

      const now = new Date().toISOString();
      const evidence: EvidenceItem[] = evidenceNote?.trim()
        ? [
            ...existing.evidence,
            {
              id: createId('ev'),
              type: 'note',
              summary: evidenceNote.trim(),
              createdAt: now,
              verifiedAt: newStatus === 'verified' ? now : undefined,
            },
          ]
        : existing.evidence;

      const durationMinutes =
        durationOverride !== undefined ? durationOverride : existing.durationMinutes;

      await saveActivity(
        {
          ...existing,
          status: newStatus,
          durationMinutes,
          evidence,
        },
        evidenceNote?.trim()
          ? `Transitioned to ${newStatus} with evidence: "${evidenceNote.trim()}"`
          : `Transitioned status from ${existing.status} to ${newStatus}.`
      );
    },
    [data.activities, saveActivity]
  );

  const correctActivityXp = useCallback(
    async (
      activityId: string,
      action: 'revoke' | 'correct' | 'restore',
      reason: string,
      correctedXp?: number
    ) => {
      const existing = data.activities.find((a) => a.id === activityId);
      if (!existing) return;
      const now = new Date().toISOString();
      const baseOriginal = existing.xpAuditAdjustment?.originalXp ?? existing.xpAwarded;

      const nextAdjustment =
        action === 'restore'
          ? undefined
          : {
              status: (action === 'revoke' ? 'revoked' : 'corrected') as 'revoked' | 'corrected',
              originalXp: baseOriginal,
              adjustedXp:
                action === 'revoke'
                  ? 0
                  : Math.max(0, Math.round(Number.isFinite(correctedXp) ? Number(correctedXp) : 0)),
              reason: reason.trim() || (action === 'revoke' ? 'Revoked in XP audit' : 'Adjusted in XP audit'),
              adjustedAt: now,
            };

      const updated: ActivityRecord = {
        ...existing,
        xpAuditAdjustment: nextAdjustment,
        updatedAt: now,
        history: [
          ...existing.history,
          {
            id: createId('hist'),
            timestamp: now,
            action: 'updated',
            summary:
              action === 'restore'
                ? `Restored original XP (${baseOriginal} XP). Reason: ${reason.trim() || 'Audit restore'}`
                : action === 'revoke'
                ? `Revoked ${baseOriginal} XP in audit. Reason: ${nextAdjustment?.reason}`
                : `Corrected XP from ${baseOriginal} to ${nextAdjustment?.adjustedXp} XP. Reason: ${nextAdjustment?.reason}`,
          },
        ],
      };

      await putRecord('activities', updated);
      setData((prev) => ({
        ...prev,
        activities: [updated, ...prev.activities.filter((a) => a.id !== updated.id)].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
      }));
      notify({
        kind: 'info',
        title:
          action === 'revoke'
            ? 'XP transaction reversed'
            : action === 'correct'
            ? 'XP transaction corrected'
            : 'XP transaction restored',
        detail: `${updated.title}`,
      });
    },
    [data.activities, notify]
  );

  const deleteActivity = useCallback(
    async (activityId: string) => {
      await deleteRecord('activities', activityId);
      setData((prev) => ({
        ...prev,
        activities: prev.activities.filter((a) => a.id !== activityId),
      }));
      notify({ kind: 'info', title: 'Activity removed from ledger' });
    },
    [notify]
  );

  // Essay Studio actions
  const createOrUpdateEssay = useCallback(
    async (essay: EssayEntry, historySummary?: string): Promise<EssayEntry> => {
      const now = new Date().toISOString();
      const existing = data.essays.find((e) => e.id === essay.id);
      const updated: EssayEntry = {
        ...essay,
        createdAt: existing ? existing.createdAt : essay.createdAt || now,
        updatedAt: now,
        history: existing
          ? historySummary
            ? [
                ...existing.history,
                {
                  id: createId('hist'),
                  timestamp: now,
                  action: existing.status !== essay.status ? 'status_changed' : 'updated',
                  summary: historySummary,
                  previousStatus: existing.status,
                  newStatus: essay.status,
                },
              ]
            : existing.history
          : [
              {
                id: createId('hist'),
                timestamp: now,
                action: 'created',
                summary: `Created essay entry "${essay.title}" (${essay.category}).`,
                newStatus: essay.status,
              },
            ],
      };

      await putRecord('essays', updated);
      setData((prev) => ({
        ...prev,
        essays: [updated, ...prev.essays.filter((e) => e.id !== updated.id)].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
      }));
      return updated;
    },
    [data.essays]
  );

  const saveEssayRevision = useCallback(
    async (essayId: string, summary: string) => {
      const essay = data.essays.find((e) => e.id === essayId);
      if (!essay) return;
      const now = new Date().toISOString();
      const words = essay.content.trim() ? essay.content.trim().split(/\s+/).length : 0;
      const revision: EssayRevision = {
        id: createId('rev'),
        timestamp: now,
        wordCount: words,
        summary: summary.trim() || `Saved revision (${words} words)`,
        contentSnapshot: essay.content,
      };
      const updated: EssayEntry = {
        ...essay,
        revisions: [revision, ...essay.revisions],
        updatedAt: now,
        history: [
          ...essay.history,
          {
            id: createId('hist'),
            timestamp: now,
            action: 'evidence_added',
            summary: `Saved revision snapshot: "${revision.summary}" (${words} words).`,
          },
        ],
      };
      await putRecord('essays', updated);
      setData((prev) => ({
        ...prev,
        essays: [updated, ...prev.essays.filter((e) => e.id !== updated.id)],
      }));

      const previousRevision = essay.revisions[0];
      const previousSnapshot = previousRevision?.contentSnapshot ?? '';
      const previousWordCount = previousRevision?.wordCount ?? 0;

      // Connect saved revision to unified Activity Record (deduplicated by revision ID)
      const revisionActivity = await saveActivity(
        {
          dedupeKey: `essay_rev_${revision.id}`,
          categoryId: 'm06',
          module: 'essay',
          recordType: 'writing_revision',
          title: `Essay Revision: ${essay.title}`,
          description: revision.summary,
          // Saving a revision is a completed revision action, without falsifying final essay assessment
          status: 'completed',
          activityDate: now.slice(0, 10),
          durationMinutes: null,
          subject: essay.category,
          relatedEntityId: essay.id,
          relatedEntityType: 'essay',
          evidence: [
            {
              id: createId('ev'),
              type: 'revision_diff',
              summary: `${words} words recorded in Essay Studio revision ${revision.id}`,
              createdAt: now,
            },
          ],
          sourceInfo: {
            originModule: 'essay',
            sourceType: 'user_recorded',
          },
        },
        `Connected Essay Studio revision for "${essay.title}".`
      );

      // Stage 5.4.4: Automatically record Essay revision in Personal Journal preserving BOTH original & revised versions
      const essayJournalEntry: JournalEntry = {
        id: `autoj_essay_${revision.id}`,
        section: 'student_personal',
        journalCategory: 'essay_studio',
        dedupeKey: `essay_rev_${revision.id}`,
        autoRecordedSource: 'essay',
        title: `Essay Revision: ${essay.title}`,
        date: now.slice(0, 10),
        activityTime: now.slice(11, 16),
        status: 'completed',
        linkedActivityId: revisionActivity.id,
        relatedSubject: essay.category,
        subject: essay.category,
        topic: essay.topic || essay.category,
        keyLearning: essay.keyLearning || revision.summary,
        whatCompleted: `Saved revision "${revision.summary}" (${words} words${
          previousRevision ? `, ${words - previousWordCount >= 0 ? '+' : ''}${words - previousWordCount} words vs. prior snapshot` : ', initial baseline snapshot'
        }).`,
        assessmentSummary: `Word count: ${words} words · Total saved revisions: ${updated.revisions.length}.`,
        mistakesAndWeakPoints: essay.nextActions.length > 0 ? `Pending revisions: ${essay.nextActions.join('; ')}` : undefined,
        resourcesAndLinks: essay.resourcesUsed,
        evidenceAttachments: [`Essay Studio Revision #${updated.revisions.length} (${revision.id})`],
        originalContentSnapshot: previousSnapshot || '(Initial baseline draft — no earlier saved snapshot)',
        revisedContentSnapshot: essay.content,
        nextActions: essay.nextActions.length > 0 ? essay.nextActions : ['Review clarity, voice, and structure in next editing pass'],
        tags: ['Essay Studio', essay.category, 'Revision Snapshot'],
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        history: [
          {
            id: createId('hist'),
            timestamp: now,
            action: 'created',
            summary: `Automatically archived Essay Studio revision preserving original and revised versions.`,
            newStatus: 'completed',
          },
        ],
      };
      await putRecord('journals', essayJournalEntry);
      setData((prev) => ({
        ...prev,
        journals: [essayJournalEntry, ...prev.journals.filter((j) => j.id !== essayJournalEntry.id)].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
      }));

      notify({
        kind: 'success',
        title: 'Revision snapshot saved',
        detail: `"${revision.summary}" (${words} words) archived in Personal Journal & Activity Ledger.`,
      });
    },
    [data.essays, saveActivity, notify]
  );

  const logEssayTimedSession = useCallback(
    async (
      essayId: string,
      durationMinutes: number,
      wordsDelta: number,
      completedFullTarget: boolean
    ) => {
      const essay = data.essays.find((e) => e.id === essayId);
      if (!essay || durationMinutes <= 0) return;

      const now = new Date().toISOString();
      const startedAt = new Date(Date.now() - durationMinutes * 60000).toISOString();
      const sessionId = createId('wsess');

      // Connect timed writing session to unified Activity Record first
      const act = await saveActivity(
        {
          dedupeKey: `essay_timer_${sessionId}`,
          categoryId: 'm06',
          module: 'essay',
          recordType: 'writing_session',
          title: `Timed Writing: ${essay.title}`,
          description: `${durationMinutes} min writing session (${wordsDelta >= 0 ? '+' : ''}${wordsDelta} words). ${
            completedFullTarget ? 'Full timer target completed.' : 'Stopped before target (logged as attempted).'
          }`,
          status: completedFullTarget ? 'completed' : 'attempted',
          activityDate: now.slice(0, 10),
          startTime: startedAt,
          endTime: now,
          durationMinutes,
          subject: essay.category,
          relatedEntityId: essay.id,
          relatedEntityType: 'essay',
          evidence: [
            {
              id: createId('ev'),
              type: 'timer_log',
              summary: `Essay Studio timer recorded ${durationMinutes} min, net ${wordsDelta} words.`,
              createdAt: now,
            },
          ],
          sourceInfo: {
            originModule: 'essay',
            sourceType: 'timer_verified',
          },
        },
        `Logged timed writing session from Essay Studio.`
      );

      const session: EssayTimedSession = {
        id: sessionId,
        startedAt,
        endedAt: now,
        durationMinutes,
        wordsDelta,
        completedFullTarget,
        activityRecordId: act.id,
      };

      const updated: EssayEntry = {
        ...essay,
        timedSessions: [session, ...essay.timedSessions],
        updatedAt: now,
        history: [
          ...essay.history,
          {
            id: createId('hist'),
            timestamp: now,
            action: 'evidence_added',
            summary: `Logged ${durationMinutes} min timed writing session (${completedFullTarget ? 'completed' : 'attempted'}).`,
          },
        ],
      };

      await putRecord('essays', updated);
      setData((prev) => ({
        ...prev,
        essays: [updated, ...prev.essays.filter((e) => e.id !== updated.id)],
      }));
    },
    [data.essays, saveActivity]
  );

  const trashEssay = useCallback(
    async (essayId: string) => {
      const essay = data.essays.find((e) => e.id === essayId);
      if (!essay) return;
      const now = new Date().toISOString();
      const updated: EssayEntry = {
        ...essay,
        isTrashed: true,
        trashedAt: now,
        updatedAt: now,
        history: [
          ...essay.history,
          { id: createId('hist'), timestamp: now, action: 'trashed', summary: 'Moved essay to Trash.' },
        ],
      };
      await putRecord('essays', updated);
      setData((prev) => ({
        ...prev,
        essays: [updated, ...prev.essays.filter((e) => e.id !== updated.id)],
      }));
      notify({
        kind: 'info',
        title: 'Essay moved to Trash',
        detail: 'You can restore it anytime from the Trash view.',
      });
    },
    [data.essays, notify]
  );

  const restoreEssay = useCallback(
    async (essayId: string) => {
      const essay = data.essays.find((e) => e.id === essayId);
      if (!essay) return;
      const now = new Date().toISOString();
      const updated: EssayEntry = {
        ...essay,
        isTrashed: false,
        trashedAt: null,
        updatedAt: now,
        history: [
          ...essay.history,
          { id: createId('hist'), timestamp: now, action: 'restored', summary: 'Restored essay from Trash.' },
        ],
      };
      await putRecord('essays', updated);
      setData((prev) => ({
        ...prev,
        essays: [updated, ...prev.essays.filter((e) => e.id !== updated.id)],
      }));
      notify({ kind: 'success', title: 'Essay restored', detail: essay.title });
    },
    [data.essays, notify]
  );

  const permanentlyDeleteEssay = useCallback(
    async (essayId: string) => {
      await deleteRecord('essays', essayId);
      setData((prev) => ({
        ...prev,
        essays: prev.essays.filter((e) => e.id !== essayId),
      }));
      notify({ kind: 'info', title: 'Essay permanently deleted' });
    },
    [notify]
  );

  // Journals (6 sections)
  const saveJournalEntry = useCallback(
    async (entry: JournalEntry, linkToActivity: boolean = true): Promise<JournalEntry> => {
      const now = new Date().toISOString();
      const existing = data.journals.find((j) => j.id === entry.id);
      let linkedActivityId = entry.linkedActivityId;

      // Connect genuine completed journal records to Activity Records without duplicating
      if (linkToActivity && isSubstantiatedCompletion(entry.status)) {
        const categoryBySection: Record<JournalEntry['section'], string> = {
          exploration:
            entry.observatoryMode === 'Deep Space Finder' ? 'm16' : 'm15',
          laboratory: 'm17',
          student_personal: 'm19',
          completion_records: 'm18',
          ebook_library: 'm12',
          custom_workspace: 'm19',
        };
        const recordTypeBySection: Record<JournalEntry['section'], ActivityRecord['recordType']> = {
          exploration: 'exploration_observation',
          laboratory: 'lab_experiment',
          student_personal: 'journal_entry',
          completion_records: 'quest_completion',
          ebook_library: 'reading_progress',
          custom_workspace: 'journal_entry',
        };
        const moduleBySection: Record<JournalEntry['section'], ActivityRecord['module']> = {
          exploration: 'exploration',
          laboratory: 'laboratory',
          student_personal: 'journal',
          completion_records: 'journal',
          ebook_library: 'library',
          custom_workspace: 'workspace',
        };

        const act = await saveActivity(
          {
            dedupeKey: `journal_${entry.id}`,
            categoryId: categoryBySection[entry.section],
            module: moduleBySection[entry.section],
            recordType: recordTypeBySection[entry.section],
            title: entry.title,
            description:
              entry.observationNotes ||
              entry.findings ||
              entry.reflections ||
              entry.evidenceSummary ||
              entry.readingNotes ||
              entry.body ||
              `Recorded in ${entry.section.replace('_', ' ')} journal.`,
            status: entry.status,
            activityDate: entry.date,
            durationMinutes: null,
            subject: entry.shelf ? `E-Book Shelf: ${entry.shelf}` : entry.observatoryMode || entry.collectionName,
            relatedEntityId: entry.id,
            relatedEntityType: entry.section === 'ebook_library' ? 'book' : 'journal',
            evidence: [
              {
                id: createId('ev'),
                type: entry.section === 'exploration' ? 'observation_data' : 'note',
                summary: `Journal entry (${entry.section}) saved on ${entry.date}.`,
                sourceUrl: entry.sourceUrl,
                createdAt: now,
              },
            ],
            sourceInfo: {
              originModule: moduleBySection[entry.section],
              sourceType: 'user_recorded',
              sourceUrl: entry.sourceUrl,
            },
          },
          `Connected ${entry.section} journal record "${entry.title}".`
        );
        linkedActivityId = act.id;
      }

      const resolvedCategory = entry.journalCategory ?? inferPersonalJournalCategoryFromJournal(entry);
      const savedEntry: JournalEntry = {
        ...entry,
        journalCategory: resolvedCategory,
        activityTime: entry.activityTime ?? now.slice(11, 16),
        isTrashed: entry.isTrashed ?? false,
        trashedAt: entry.trashedAt ?? null,
        linkedActivityId,
        createdAt: existing ? existing.createdAt : entry.createdAt || now,
        updatedAt: now,
        history: existing
          ? [
              ...existing.history,
              {
                id: createId('hist'),
                timestamp: now,
                action: 'updated',
                summary: `Updated ${entry.section} journal entry.`,
                previousStatus: existing.status,
                newStatus: entry.status,
              },
            ]
          : [
              {
                id: createId('hist'),
                timestamp: now,
                action: 'created',
                summary: `Created ${entry.section} journal entry "${entry.title}".`,
                newStatus: entry.status,
              },
            ],
      };

      await putRecord('journals', savedEntry);
      setData((prev) => ({
        ...prev,
        journals: [savedEntry, ...prev.journals.filter((j) => j.id !== savedEntry.id)].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
      }));
      notify({
        kind: 'success',
        title: existing ? 'Journal entry updated' : 'Saved to journal archive',
        detail: savedEntry.title,
      });
      return savedEntry;
    },
    [data.journals, saveActivity, notify]
  );

  const trashJournalEntry = useCallback(
    async (entryId: string) => {
      const existing = data.journals.find((j) => j.id === entryId);
      if (!existing) return;
      const now = new Date().toISOString();
      const updated: JournalEntry = {
        ...existing,
        isTrashed: true,
        trashedAt: now,
        updatedAt: now,
        history: [
          ...existing.history,
          { id: createId('hist'), timestamp: now, action: 'trashed', summary: 'Moved journal record to Recovery Trash.' },
        ],
      };
      await putRecord('journals', updated);
      setData((prev) => ({
        ...prev,
        journals: [updated, ...prev.journals.filter((j) => j.id !== updated.id)],
      }));
      notify({
        kind: 'info',
        title: 'Journal record moved to Trash',
        detail: 'You can restore it anytime from Recovery Trash.',
      });
    },
    [data.journals, notify]
  );

  const restoreJournalEntry = useCallback(
    async (entryId: string) => {
      const existing = data.journals.find((j) => j.id === entryId);
      if (!existing) return;
      const now = new Date().toISOString();
      const updated: JournalEntry = {
        ...existing,
        isTrashed: false,
        trashedAt: null,
        updatedAt: now,
        history: [
          ...existing.history,
          { id: createId('hist'), timestamp: now, action: 'restored', summary: 'Restored journal record from Trash.' },
        ],
      };
      await putRecord('journals', updated);
      setData((prev) => ({
        ...prev,
        journals: [updated, ...prev.journals.filter((j) => j.id !== updated.id)],
      }));
      notify({ kind: 'success', title: 'Journal record restored', detail: existing.title });
    },
    [data.journals, notify]
  );

  const deleteJournalEntry = useCallback(
    async (entryId: string) => {
      await deleteRecord('journals', entryId);
      setData((prev) => ({
        ...prev,
        journals: prev.journals.filter((j) => j.id !== entryId),
      }));
      notify({ kind: 'info', title: 'Journal entry permanently deleted' });
    },
    [notify]
  );

  // University Research Notes & Profiles
  const saveUniversityNote = useCallback(
    async (note: UniversityResearchNote): Promise<UniversityResearchNote> => {
      const now = new Date().toISOString();
      const existing = data.universityNotes.find((n) => n.id === note.id);

      const act = await saveActivity(
        {
          dedupeKey: `uninote_${note.id}`,
          categoryId:
            note.category === 'Financial Aid & Scholarships' ? 'm10' : 'm09',
          module: 'university',
          recordType:
            note.category === 'Financial Aid & Scholarships'
              ? 'scholarship_research'
              : 'university_research',
          title: `Research Note: ${note.universityName} — ${note.title}`,
          description: note.content,
          status: note.sourceUrl ? 'verified' : 'completed',
          activityDate: now.slice(0, 10),
          durationMinutes: null,
          subject: note.universityName,
          relatedEntityId: note.universityId,
          relatedEntityType: 'university',
          evidence: [
            {
              id: createId('ev'),
              type: note.sourceUrl ? 'link' : 'note',
              summary: `Source: ${note.sourceName} (${note.sourceType}) · Verified ${note.verifiedDate}`,
              sourceUrl: note.sourceUrl,
              createdAt: now,
              verifiedAt: note.sourceUrl ? now : undefined,
            },
          ],
          sourceInfo: {
            originModule: 'university',
            sourceType: note.sourceType,
            sourceUrl: note.sourceUrl,
            verificationDate: note.verifiedDate,
          },
        },
        `Connected University Admissions research note for ${note.universityName}.`
      );

      const saved: UniversityResearchNote = {
        ...note,
        linkedActivityId: act.id,
        createdAt: existing ? existing.createdAt : note.createdAt || now,
        updatedAt: now,
        history: existing
          ? [
              ...existing.history,
              { id: createId('hist'), timestamp: now, action: 'updated', summary: 'Updated research note.' },
            ]
          : [
              {
                id: createId('hist'),
                timestamp: now,
                action: 'created',
                summary: `Logged verified university research note (${note.sourceType}).`,
              },
            ],
      };

      await putRecord('universityNotes', saved);

      // Stage 5.4.4: Automatically record University / Scholarship research into Personal Journal
      const uniJournalCategory =
        note.category === 'Financial Aid & Scholarships' ? 'scholarship_aid' : 'university_research';
      const existingUniJournal = data.journals.find((j) => j.dedupeKey === `uninote_${saved.id}`);
      const uniJournal: JournalEntry = {
        id: existingUniJournal?.id ?? `autoj_uni_${saved.id}`,
        section: 'custom_workspace',
        journalCategory: uniJournalCategory,
        dedupeKey: `uninote_${saved.id}`,
        autoRecordedSource: 'university',
        title: `${saved.universityName} — ${saved.title}`,
        date: now.slice(0, 10),
        activityTime: now.slice(11, 16),
        status: saved.sourceUrl ? 'verified' : 'completed',
        linkedActivityId: act.id,
        relatedUniversityId: saved.universityId,
        relatedUniversityName: saved.universityName,
        relatedSubject: saved.category,
        topic: saved.category,
        keyLearning: saved.content,
        keyFindings: saved.content,
        whatCompleted: `Researched ${saved.universityName} (${saved.category}) with ${saved.sourceName || saved.sourceType}.`,
        resourcesAndLinks: saved.sourceUrl ? [saved.sourceUrl] : [],
        evidenceAttachments: [`Verified source: ${saved.sourceName || saved.sourceType} (${saved.verifiedDate})`],
        sourceName: saved.sourceName,
        sourceUrl: saved.sourceUrl,
        sourceType: saved.sourceType,
        verificationDate: saved.verifiedDate,
        nextActions: [`Review ${saved.universityName} requirements in Level 3 Readiness Planner`],
        tags: [saved.universityName, saved.category, saved.sourceType],
        isTrashed: false,
        trashedAt: null,
        createdAt: existingUniJournal?.createdAt ?? now,
        updatedAt: now,
        history: existingUniJournal
          ? [
              ...existingUniJournal.history,
              { id: createId('hist'), timestamp: now, action: 'updated', summary: 'Synced updated university research note.' },
            ]
          : [
              {
                id: createId('hist'),
                timestamp: now,
                action: 'created',
                summary: `Automatically archived verified research note for ${saved.universityName}.`,
                newStatus: saved.sourceUrl ? 'verified' : 'completed',
              },
            ],
      };
      await putRecord('journals', uniJournal);

      setData((prev) => ({
        ...prev,
        universityNotes: [saved, ...prev.universityNotes.filter((n) => n.id !== saved.id)].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
        journals: [uniJournal, ...prev.journals.filter((j) => j.id !== uniJournal.id)].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
      }));
      notify({
        kind: 'success',
        title: 'Research note saved',
        detail: `${saved.universityName} · ${saved.title} (synced to Personal Journal)`,
      });
      return saved;
    },
    [data.universityNotes, data.journals, saveActivity, notify]
  );

  const deleteUniversityNote = useCallback(
    async (noteId: string) => {
      await deleteRecord('universityNotes', noteId);
      setData((prev) => ({
        ...prev,
        universityNotes: prev.universityNotes.filter((n) => n.id !== noteId),
      }));
      notify({ kind: 'info', title: 'Research note deleted' });
    },
    [notify]
  );

  const saveCustomUniversity = useCallback(async (uni: UniversityProfile): Promise<UniversityProfile> => {
    const now = new Date().toISOString();
    const saved = { ...uni, updatedAt: now };
    await putRecord('universities', saved);
    setData((prev) => ({
      ...prev,
      universities: [...prev.universities.filter((u) => u.id !== saved.id), saved].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    }));
    return saved;
  }, []);

  const saveCustomUniversitiesBatch = useCallback(
    async (
      unis: UniversityProfile[]
    ): Promise<{ added: number; skipped: number; total: number }> => {
      const now = new Date().toISOString();
      const normKey = (name: string, specCountry?: string, country?: string) =>
        `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ')}|${(specCountry ?? country ?? '').trim().toLowerCase()}`;

      const existingIds = new Set(data.universities.map((u) => u.id));
      const existingNames = new Set(
        data.universities.map((u) => normKey(u.name, u.specificCountry, u.country))
      );

      const toAdd: UniversityProfile[] = [];
      let skipped = 0;

      for (const uni of unis) {
        const key = normKey(uni.name, uni.specificCountry, uni.country);
        if (existingIds.has(uni.id) || existingNames.has(key)) {
          skipped += 1;
          continue;
        }
        const saved: UniversityProfile = {
          ...uni,
          isReferenceCatalog: false,
          createdAt: uni.createdAt || now,
          updatedAt: now,
        };
        existingIds.add(saved.id);
        existingNames.add(key);
        toAdd.push(saved);
      }

      if (toAdd.length > 0) {
        await putRecordsBatch('universities', toAdd);
        setData((prev) => ({
          ...prev,
          universities: [...prev.universities, ...toAdd].sort((a, b) =>
            a.name.localeCompare(b.name)
          ),
        }));
      }

      return {
        added: toAdd.length,
        skipped,
        total: data.universities.length + toAdd.length,
      };
    },
    [data.universities]
  );

  // Extracurriculars & Opportunity Radar
  const saveExtracurricular = useCallback(
    async (record: ExtracurricularRecord): Promise<ExtracurricularRecord> => {
      const now = new Date().toISOString();
      const existing = data.extracurriculars.find((e) => e.id === record.id);
      const saved: ExtracurricularRecord = {
        ...record,
        createdAt: existing ? existing.createdAt : record.createdAt || now,
        updatedAt: now,
        history: existing
          ? [
              ...existing.history,
              {
                id: createId('hist'),
                timestamp: now,
                action: 'updated',
                summary: 'Updated extracurricular / project record.',
              },
            ]
          : [
              {
                id: createId('hist'),
                timestamp: now,
                action: 'created',
                summary: `Recorded extracurricular "${record.title}" (${record.weeklyHours} hrs/wk).`,
              },
            ],
      };
      await putRecord('extracurriculars', saved);

      // Connect any completed milestones to Activity Records (deduplicated by milestone id)
      for (const m of saved.milestones) {
        if (isSubstantiatedCompletion(m.status)) {
          await saveActivity(
            {
              dedupeKey: `ec_milestone_${saved.id}_${m.id}`,
              categoryId:
                saved.category === 'Engineering / CS Project' || saved.category === 'Research'
                  ? 'm07'
                  : 'm14',
              module: 'extracurricular',
              recordType: 'project_milestone',
              title: `${saved.title}: ${m.title}`,
              description: m.evidenceNote || `Milestone completed under ${saved.organization}.`,
              status: m.status,
              activityDate: m.date,
              durationMinutes: null,
              subject: saved.category,
              relatedEntityId: saved.id,
              relatedEntityType: 'extracurricular',
              evidence: m.evidenceNote
                ? [{ id: createId('ev'), type: 'note', summary: m.evidenceNote, createdAt: now }]
                : [],
              sourceInfo: { originModule: 'extracurricular', sourceType: 'user_recorded' },
            },
            `Connected milestone "${m.title}" from ${saved.title}.`
          );
        }
      }

      setData((prev) => ({
        ...prev,
        extracurriculars: [saved, ...prev.extracurriculars.filter((e) => e.id !== saved.id)].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
      }));
      notify({
        kind: 'success',
        title: existing ? 'Extracurricular updated' : 'Extracurricular saved',
        detail: saved.title,
      });
      return saved;
    },
    [data.extracurriculars, saveActivity, notify]
  );

  const deleteExtracurricular = useCallback(
    async (id: string) => {
      await deleteRecord('extracurriculars', id);
      setData((prev) => ({
        ...prev,
        extracurriculars: prev.extracurriculars.filter((e) => e.id !== id),
      }));
      notify({ kind: 'info', title: 'Extracurricular record removed' });
    },
    [notify]
  );

  const saveOpportunity = useCallback(
    async (record: OpportunityRecord): Promise<OpportunityRecord> => {
      const now = new Date().toISOString();
      const existing = data.opportunities.find((o) => o.id === record.id);
      const saved: OpportunityRecord = {
        ...record,
        createdAt: existing ? existing.createdAt : record.createdAt || now,
        updatedAt: now,
        history: existing
          ? [
              ...existing.history,
              {
                id: createId('hist'),
                timestamp: now,
                action: 'updated',
                summary: `Updated opportunity (Qualification: ${record.qualificationStatus}, App: ${record.applicationStatus}).`,
              },
            ]
          : [
              {
                id: createId('hist'),
                timestamp: now,
                action: 'created',
                summary: `Logged opportunity "${record.title}" (Qualification: ${record.qualificationStatus}).`,
              },
            ],
      };
      await putRecord('opportunities', saved);
      setData((prev) => ({
        ...prev,
        opportunities: [saved, ...prev.opportunities.filter((o) => o.id !== saved.id)].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        ),
      }));
      notify({
        kind: 'success',
        title: existing ? 'Opportunity updated' : 'Saved to Opportunity Radar',
        detail: saved.title,
      });
      return saved;
    },
    [data.opportunities, notify]
  );

  const deleteOpportunity = useCallback(
    async (id: string) => {
      await deleteRecord('opportunities', id);
      setData((prev) => ({
        ...prev,
        opportunities: prev.opportunities.filter((o) => o.id !== id),
      }));
      notify({ kind: 'info', title: 'Opportunity removed from radar' });
    },
    [notify]
  );

  // Profile & Settings
  const updateStudentProfile = useCallback(
    async (profile: StudentAcademicProfile) => {
      const saved: StudentAcademicProfile = {
        ...profile,
        id: 'primary',
        updatedAt: new Date().toISOString(),
      };
      await putRecord('studentProfile', saved);
      setData((prev) => ({ ...prev, studentProfile: saved }));
      notify({
        kind: 'success',
        title: 'Student profile saved',
        detail: 'Your academic record & avatar are synced across all views.',
      });
    },
    [notify]
  );

  const updateSettings = useCallback(async (next: PlatformSettings) => {
    const saved: PlatformSettings = { ...next, id: 'primary', updatedAt: new Date().toISOString() };
    await putRecord('settings', saved);
    setData((prev) => ({ ...prev, settings: saved }));
    if (saved.personalTheme) {
      applyPersonalThemeToDom(saved.personalTheme);
      cachePersonalTheme(saved.personalTheme);
    }
  }, []);

  const savePersonalTheme = useCallback(
    async (config: PersonalThemeConfig, updatedCategories?: MatrixCategoryItem[]) => {
      setPreviewPersonalTheme(null);
      await updateSettings({
        ...data.settings,
        theme: config.mode,
        personalTheme: {
          presetId: config.presetId,
          mode: config.mode,
          colors: { ...config.colors },
        },
        matrixCategories: updatedCategories ?? data.settings.matrixCategories,
      });
      notify({
        kind: 'success',
        title: 'Theme saved permanently',
        detail: getPresetById(config.presetId)?.name ?? 'Custom Palette',
      });
    },
    [data.settings, updateSettings, notify]
  );

  const resetPersonalTheme = useCallback(
    async (resetCategoryColors: boolean = false) => {
      setPreviewPersonalTheme(null);
      const nextCategories = resetCategoryColors
        ? data.settings.matrixCategories.map((cat) => {
            const def = DEFAULT_CORE_19_MATRIX.find((c) => c.id === cat.id);
            return def ? { ...cat, color: def.color } : cat;
          })
        : data.settings.matrixCategories;

      await updateSettings({
        ...data.settings,
        theme: DEFAULT_PERSONAL_THEME.mode,
        personalTheme: {
          ...DEFAULT_PERSONAL_THEME,
          colors: { ...DEFAULT_PERSONAL_THEME.colors },
        },
        matrixCategories: nextCategories,
      });
      notify({
        kind: 'info',
        title: 'Palette reset to default',
        detail: 'Ivory & Dusty Rose Atelier restored.',
      });
    },
    [data.settings, updateSettings, notify]
  );

  const updateMatrixCategory = useCallback(
    async (category: MatrixCategoryItem) => {
      const updated = data.settings.matrixCategories.map((c) =>
        c.id === category.id ? category : c
      );
      await updateSettings({ ...data.settings, matrixCategories: updated });
    },
    [data.settings, updateSettings]
  );

  const updateAllMatrixCategories = useCallback(
    async (categories: MatrixCategoryItem[]) => {
      await updateSettings({ ...data.settings, matrixCategories: categories });
    },
    [data.settings, updateSettings]
  );

  const addCustomCategory = useCallback(
    async (label: string, color: string, domain: MatrixCategoryItem['domain']) => {
      const nextOrder = data.settings.matrixCategories.length + 1;
      const item: MatrixCategoryItem = {
        id: createId('cat'),
        order: nextOrder,
        label: label.trim(),
        shortLabel: label.trim().slice(0, 18),
        description: 'Custom activity category added by student.',
        domain,
        color,
        isCore19: false,
      };
      await updateSettings({
        ...data.settings,
        matrixCategories: [...data.settings.matrixCategories, item],
      });
    },
    [data.settings, updateSettings]
  );

  const addCustomCollection = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || data.settings.customCollections.includes(trimmed)) return;
      await updateSettings({
        ...data.settings,
        customCollections: [...data.settings.customCollections, trimmed],
      });
    },
    [data.settings, updateSettings]
  );

  const toggleSaveUniversity = useCallback(
    async (universityId: string, universityName?: string): Promise<boolean> => {
      const current = data.settings.savedUniversities ?? [];
      const exists = current.some((entry) => entry.universityId === universityId);
      const now = new Date().toISOString();
      const nextSaved: SavedUniversityEntry[] = exists
        ? current.filter((entry) => entry.universityId !== universityId)
        : [
            {
              universityId,
              applicationStatus: 'shortlisted',
              savedAt: now,
              updatedAt: now,
            },
            ...current,
          ];
      await updateSettings({
        ...data.settings,
        savedUniversities: nextSaved,
      });
      notify({
        kind: exists ? 'info' : 'success',
        title: exists ? 'Removed from Saved College List' : 'Saved to My College List',
        detail: universityName ?? undefined,
      });
      return !exists;
    },
    [data.settings, updateSettings, notify]
  );

  const updateSavedUniversity = useCallback(
    async (
      universityId: string,
      patch: Partial<Pick<SavedUniversityEntry, 'applicationStatus' | 'targetIntake' | 'personalNote'>>,
      universityName?: string
    ) => {
      const current = data.settings.savedUniversities ?? [];
      const existing = current.find((entry) => entry.universityId === universityId);
      const now = new Date().toISOString();
      const updatedEntry: SavedUniversityEntry = existing
        ? {
            ...existing,
            ...patch,
            updatedAt: now,
          }
        : {
            universityId,
            applicationStatus: (patch.applicationStatus ?? 'researching') as UniversityApplicationStatus,
            targetIntake: patch.targetIntake,
            personalNote: patch.personalNote,
            savedAt: now,
            updatedAt: now,
          };
      const nextSaved = existing
        ? current.map((entry) => (entry.universityId === universityId ? updatedEntry : entry))
        : [updatedEntry, ...current];
      await updateSettings({
        ...data.settings,
        savedUniversities: nextSaved,
      });
      if (patch.applicationStatus) {
        notify({
          kind: 'success',
          title: 'Application status updated',
          detail: `${universityName ? `${universityName} · ` : ''}${patch.applicationStatus.replace('_', ' ')}`,
        });
      }
    },
    [data.settings, updateSettings, notify]
  );

  const saveReadinessReport = useCallback(
    async (report: SavedUniversityReadinessReport): Promise<SavedUniversityReadinessReport> => {
      const current = data.settings.savedReadinessReports ?? [];
      const exists = current.some((r) => r.id === report.id);
      const nextReports = exists
        ? current.map((r) => (r.id === report.id ? report : r))
        : [report, ...current];
      await updateSettings({
        ...data.settings,
        savedReadinessReports: nextReports,
      });
      notify({
        kind: 'success',
        title: exists ? 'Application Readiness Report updated' : 'Application Readiness Report saved',
        detail: `${report.universityName} · ${report.readinessVerifiedCount}/${report.readinessApplicableCount} verified satisfied`,
      });
      return report;
    },
    [data.settings, updateSettings, notify]
  );

  const deleteReadinessReport = useCallback(
    async (reportId: string) => {
      const current = data.settings.savedReadinessReports ?? [];
      await updateSettings({
        ...data.settings,
        savedReadinessReports: current.filter((r) => r.id !== reportId),
      });
      notify({
        kind: 'info',
        title: 'Saved readiness report removed',
      });
    },
    [data.settings, updateSettings, notify]
  );

  const saveChecklistOverride = useCallback(
    async (
      taskId: string,
      patch: Partial<Omit<ChecklistTaskOverride, 'taskId' | 'updatedAt'>>
    ) => {
      const current = data.settings.checklistTaskOverrides ?? {};
      const existing = current[taskId];
      const next: ChecklistTaskOverride = {
        ...existing,
        ...patch,
        taskId,
        updatedAt: new Date().toISOString(),
      };
      await updateSettings({
        ...data.settings,
        checklistTaskOverrides: {
          ...current,
          [taskId]: next,
        },
      });
    },
    [data.settings, updateSettings]
  );

  const clearChecklistOverride = useCallback(
    async (taskId: string) => {
      const current = { ...(data.settings.checklistTaskOverrides ?? {}) };
      if (!(taskId in current)) return;
      delete current[taskId];
      await updateSettings({
        ...data.settings,
        checklistTaskOverrides: current,
      });
    },
    [data.settings, updateSettings]
  );

  const settingsRef = useRef<PlatformSettings>(data.settings);
  useEffect(() => {
    settingsRef.current = data.settings;
  }, [data.settings]);

  const saveAstraChecklistState = useCallback(
    async (tasks: AstraChecklistTask[], dismissedAutoIds?: string[]) => {
      const base = settingsRef.current;
      const saved: PlatformSettings = {
        ...base,
        id: 'primary',
        astraChecklistTasks: tasks,
        astraChecklistDismissedAutoIds:
          dismissedAutoIds !== undefined
            ? dismissedAutoIds
            : base.astraChecklistDismissedAutoIds ?? [],
        updatedAt: new Date().toISOString(),
      };
      settingsRef.current = saved;
      setData((prev) => ({ ...prev, settings: saved }));
      await putRecord('settings', saved);
    },
    []
  );

  const saveAstraAvatarSize = useCallback(async (size: AstraAvatarSize) => {
    const base = settingsRef.current;
    const saved: PlatformSettings = {
      ...base,
      id: 'primary',
      astraAvatarSize: size,
      updatedAt: new Date().toISOString(),
    };
    settingsRef.current = saved;
    setData((prev) => ({ ...prev, settings: saved }));
    await putRecord('settings', saved);
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextMode = activePersonalTheme.mode === 'dark' ? 'light' : 'dark';
    const preset =
      nextMode === 'dark'
        ? getPresetById('midnight_plum')!
        : getPresetById('ivory_rose_atelier')!;
    await savePersonalTheme({
      presetId: preset.id,
      mode: preset.mode,
      colors: { ...preset.colors },
    });
  }, [activePersonalTheme.mode, savePersonalTheme]);

  const exportBackup = useCallback(() => exportFullBackup(), []);

  const restoreBackup = useCallback(
    async (raw: unknown, mode: 'merge' | 'replace') => {
      const { importedCounts } = await importFullBackup(raw, mode);
      await reloadAll();
      return importedCounts;
    },
    [reloadAll]
  );

  const value: FoundationContextValue = {
    isLoading,
    error,
    activeSection,
    navigationIntent,
    setActiveSection,
    navigateTo,
    clearNavigationIntent,
    isAiHelpOpen,
    setAiHelpOpen,
    isAvatarBubbleOpen,
    setAvatarBubbleOpen,
    activeUniversityContext,
    setActiveUniversityContext,
    activeMentorContext,
    setActiveMentorContext,
    avatarCelebration,
    dismissAvatarCelebration,
    toasts,
    notify,
    dismissToast,
    confirmDialog,
    requestConfirm,
    resolveConfirm,
    data,
    progress,
    learningIntelligence,
    extracurricularWarnings,
    donutData,
    weeklyBars,
    heatmapCells,
    intelligentPlan,
    reloadAll,
    saveActivity,
    updateActivityStatus,
    correctActivityXp,
    deleteActivity,
    createOrUpdateEssay,
    saveEssayRevision,
    logEssayTimedSession,
    trashEssay,
    restoreEssay,
    permanentlyDeleteEssay,
    saveJournalEntry,
    trashJournalEntry,
    restoreJournalEntry,
    deleteJournalEntry,
    saveUniversityNote,
    deleteUniversityNote,
    saveCustomUniversity,
    saveCustomUniversitiesBatch,
    toggleSaveUniversity,
    updateSavedUniversity,
    saveReadinessReport,
    deleteReadinessReport,
    saveChecklistOverride,
    clearChecklistOverride,
    saveAstraChecklistState,
    saveAstraAvatarSize,
    saveExtracurricular,
    deleteExtracurricular,
    saveOpportunity,
    deleteOpportunity,
    activePersonalTheme,
    previewPersonalTheme,
    isThemeModalOpen,
    setThemeModalOpen,
    setPreviewPersonalTheme,
    savePersonalTheme,
    resetPersonalTheme,
    updateStudentProfile,
    updateMatrixCategory,
    updateAllMatrixCategories,
    addCustomCategory,
    addCustomCollection,
    toggleTheme,
    exportBackup,
    restoreBackup,
  };

  return <FoundationContext.Provider value={value}>{children}</FoundationContext.Provider>;
}

export function useFoundation() {
  const ctx = useContext(FoundationContext);
  if (!ctx) {
    throw new Error('useFoundation must be used inside FoundationProvider');
  }
  return ctx;
}
