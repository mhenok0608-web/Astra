import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ListChecks,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  NavSectionKey,
  NavigationIntent,
  useFoundation,
} from '../context/FoundationContext';
import type { AstraAvatarSize, AstraChecklistTask } from '../types/foundation';
import type { IntelligentChecklistItem } from '../engine/applicationChecklistEngine';
import { AVATAR_CHARACTER_IDENTITY, AvatarExpression } from '../data/avatarCharacterConfig';
import { AvatarCharacterStage } from './AvatarCharacterStage';

interface AstraBeginnerChecklistProps {
  expression: AvatarExpression;
  avatarSize?: AstraAvatarSize;
  activeWeaknessCount: number;
  dueRetentionCount: number;
  onOpenSection: (section: NavSectionKey, intent?: NavigationIntent) => void;
  onOpenBlackNotebook: () => void;
  onStartChatWithPrompt: (prompt?: string) => void;
}

type HorizonFilter = 'all' | 'daily' | 'weekly';

const PREFERRED_CATEGORY_ORDER = [
  'university_applications',
  'university_scholarship_research',
  'computer_science',
  'ielts_english',
  'chinese_japanese',
  'essays_personal_statements',
  'sat_math',
  'sat_reading_writing',
  'math_science_research',
  'extracurriculars',
  'business_entrepreneurship',
];

function createTaskId(): string {
  return `astra_chk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function isAutoCompleted(item: IntelligentChecklistItem): boolean {
  return item.status === 'completed_with_evidence' || item.status === 'verified';
}

function buildAutoTaskCandidates(
  planItems: IntelligentChecklistItem[],
  activeWeaknessCount: number,
  dueRetentionCount: number
): Omit<AstraChecklistTask, 'id' | 'order' | 'createdAt' | 'updatedAt'>[] {
  const candidates: Omit<AstraChecklistTask, 'id' | 'order' | 'createdAt' | 'updatedAt'>[] = [];
  const usedIds = new Set<string>();

  const pending = planItems.filter((item) => !isAutoCompleted(item));

  // Pick up to one diverse high-priority item per preferred category first
  for (const catId of PREFERRED_CATEGORY_ORDER) {
    if (candidates.length >= 4) break;
    const match = pending.find((i) => i.categoryId === catId && !usedIds.has(i.id));
    if (match) {
      usedIds.add(match.id);
      candidates.push({
        title: match.title,
        horizon: match.planningHorizon === 'daily' ? 'daily' : 'weekly',
        completed: false,
        source: 'auto_suggested',
        linkedAutoId: match.id,
        categoryLabel: match.categoryLabel,
        targetSection: match.targetSection,
        targetIntent: match.targetIntent as Record<string, unknown> | undefined,
        note: match.missingRequirementOrProblem || match.whyItMatters,
      });
    }
  }

  // Ensure the classic beginner study pillars are always represented honestly when relevant
  const pillarTemplates: {
    linkedAutoId: string;
    title: string;
    horizon: 'daily' | 'weekly';
    categoryLabel: string;
    targetSection?: string;
    targetIntent?: Record<string, unknown>;
    note: string;
    include: boolean;
  }[] = [
    {
      linkedAutoId: 'pillar_continue_lesson',
      title: 'Continue My Lesson',
      horizon: 'daily',
      categoryLabel: 'Learning',
      targetSection: 'learning_intelligence',
      targetIntent: { openCourse: true },
      note: 'Open your active lesson and record what you practiced.',
      include: true,
    },
    {
      linkedAutoId: 'pillar_review_weaknesses',
      title:
        activeWeaknessCount > 0
          ? `Review My Weakness (${activeWeaknessCount} active)`
          : 'Review My Weakness',
      horizon: 'daily',
      categoryLabel: 'Weaknesses',
      targetSection: 'journals_library',
      targetIntent: { journalViewMode: 'central' },
      note:
        dueRetentionCount > 0
          ? `${dueRetentionCount} mastered topic${
              dueRetentionCount === 1 ? '' : 's'
            } are due for spaced recall.`
          : 'Revisit active mistakes in your Black Notebook.',
      include: true,
    },
    {
      linkedAutoId: 'pillar_update_journal',
      title: 'View My Journal',
      horizon: 'daily',
      categoryLabel: 'Journal',
      targetSection: 'journals_library',
      targetIntent: { journalViewMode: 'central' },
      note: 'Write down today’s real study reflections and corrections.',
      include: true,
    },
    {
      linkedAutoId: 'pillar_research_university',
      title: 'Research University',
      horizon: 'weekly',
      categoryLabel: 'Admissions',
      targetSection: 'university_explorer',
      targetIntent: { universityTab: 'level1' },
      note: 'Compare published requirements against your current profile.',
      include: !candidates.some((c) => c.targetSection === 'university_explorer'),
    },
    {
      linkedAutoId: 'pillar_practice_programming',
      title: 'Practice Programming',
      horizon: 'daily',
      categoryLabel: 'Computer Science',
      targetSection: 'focus_matrix',
      targetIntent: { focusAnchor: 'timer' },
      note: 'Complete one focused coding session and save your evidence.',
      include: !candidates.some((c) => c.categoryLabel?.toLowerCase().includes('computer')),
    },
    {
      linkedAutoId: 'pillar_scholarship_prep',
      title: 'Work on My Scholarship Preparation',
      horizon: 'weekly',
      categoryLabel: 'Scholarships',
      targetSection: 'extracurricular_radar',
      targetIntent: { radarTab: 'radar' },
      note: 'Check eligibility rules and required documents for one award.',
      include: !candidates.some((c) => c.categoryLabel?.toLowerCase().includes('scholarship')),
    },
    {
      linkedAutoId: 'pillar_language_learning',
      title: 'Continue my language learning practice',
      horizon: 'weekly',
      categoryLabel: 'Languages',
      targetSection: 'learning_intelligence',
      targetIntent: { openCourse: true },
      note: 'Practice English proficiency, Chinese, or Japanese vocabulary.',
      include: !candidates.some(
        (c) =>
          c.categoryLabel?.toLowerCase().includes('language') ||
          c.categoryLabel?.toLowerCase().includes('ielts') ||
          c.categoryLabel?.toLowerCase().includes('chinese')
      ),
    },
  ];

  for (const pillar of pillarTemplates) {
    if (!pillar.include) continue;
    if (candidates.some((c) => c.linkedAutoId === pillar.linkedAutoId)) continue;
    candidates.push({
      title: pillar.title,
      horizon: pillar.horizon,
      completed: false,
      source: 'auto_suggested',
      linkedAutoId: pillar.linkedAutoId,
      categoryLabel: pillar.categoryLabel,
      targetSection: pillar.targetSection,
      targetIntent: pillar.targetIntent,
      note: pillar.note,
    });
  }

  return candidates.slice(0, 8);
}

export function AstraBeginnerChecklist({
  expression,
  avatarSize = 'normal',
  activeWeaknessCount,
  dueRetentionCount,
  onOpenSection,
  onOpenBlackNotebook,
  onStartChatWithPrompt,
}: AstraBeginnerChecklistProps) {
  const {
    data,
    isLoading,
    intelligentPlan,
    saveAstraChecklistState,
  } = useFoundation();

  const savedTasks = data.settings.astraChecklistTasks;
  const dismissedAutoIds = useMemo(
    () => data.settings.astraChecklistDismissedAutoIds ?? [],
    [data.settings.astraChecklistDismissedAutoIds]
  );

  const [horizonFilter, setHorizonFilter] = useState<HorizonFilter>('all');
  const [completedExpanded, setCompletedExpanded] = useState(true);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Add new task form state
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newHorizon, setNewHorizon] = useState<'daily' | 'weekly'>('daily');
  const [newNote, setNewNote] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editHorizon, setEditHorizon] = useState<'daily' | 'weekly'>('daily');
  const [editNote, setEditNote] = useState('');

  const [quickPrompt, setQuickPrompt] = useState('');

  const seededRef = useRef(false);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const flashFeedback = useCallback((message: string) => {
    setStatusFeedback(message);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setStatusFeedback(null), 3200);
  }, []);

  const planItemMap = useMemo(() => {
    const map = new Map<string, IntelligentChecklistItem>();
    for (const item of intelligentPlan.items) {
      map.set(item.id, item);
    }
    return map;
  }, [intelligentPlan.items]);

  const tasks = useMemo(() => {
    const base = Array.isArray(savedTasks) ? savedTasks : [];
    return [...base].sort((a, b) => a.order - b.order);
  }, [savedTasks]);

  // Seed initial personalized tasks once IndexedDB finishes loading and user has never seeded before
  useEffect(() => {
    if (isLoading || seededRef.current) return;
    if (savedTasks !== undefined) {
      seededRef.current = true;
      return;
    }
    seededRef.current = true;
    const now = new Date().toISOString();
    const candidates = buildAutoTaskCandidates(
      intelligentPlan.items,
      activeWeaknessCount,
      dueRetentionCount
    ).filter((c) => !c.linkedAutoId || !dismissedAutoIds.includes(c.linkedAutoId));

    const seeded: AstraChecklistTask[] = candidates.map((c, idx) => ({
      ...c,
      id: createTaskId(),
      order: idx,
      createdAt: now,
      updatedAt: now,
    }));
    void saveAstraChecklistState(seeded, dismissedAutoIds);
  }, [
    isLoading,
    savedTasks,
    intelligentPlan.items,
    activeWeaknessCount,
    dueRetentionCount,
    dismissedAutoIds,
    saveAstraChecklistState,
  ]);

  // Automatically sync ONLY genuinely completed intelligentPlan items (never from page opens!)
  useEffect(() => {
    if (isLoading || !savedTasks || savedTasks.length === 0) return;
    let changed = false;
    const now = new Date().toISOString();
    const next = savedTasks.map((task) => {
      if (!task.linkedAutoId || task.completed) return task;
      const liveItem = planItemMap.get(task.linkedAutoId);
      if (liveItem && isAutoCompleted(liveItem)) {
        changed = true;
        return {
          ...task,
          completed: true,
          completedAt: now,
          updatedAt: now,
          note:
            liveItem.evidenceFound[0] ||
            task.note ||
            'Completed with recorded evidence.',
        };
      }
      return task;
    });
    if (changed) {
      void saveAstraChecklistState(next, dismissedAutoIds);
    }
  }, [isLoading, savedTasks, planItemMap, dismissedAutoIds, saveAstraChecklistState]);

  const persistTasks = useCallback(
    (next: AstraChecklistTask[], nextDismissed?: string[]) => {
      const normalized = next.map((t, idx) => ({ ...t, order: idx }));
      void saveAstraChecklistState(normalized, nextDismissed);
    },
    [saveAstraChecklistState]
  );

  const handleToggleTask = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    const nextCompleted = !target.completed;
    const now = new Date().toISOString();
    const next = tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            completed: nextCompleted,
            completedAt: nextCompleted ? now : undefined,
            updatedAt: now,
          }
        : t
    );
    if (nextCompleted) {
      setCompletedExpanded(true);
      flashFeedback(`Moved "${target.title}" to Completed.`);
    } else {
      flashFeedback(`Returned "${target.title}" to your active list.`);
    }
    persistTasks(next);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const now = new Date().toISOString();
    const created: AstraChecklistTask = {
      id: createTaskId(),
      title,
      horizon: newHorizon,
      completed: false,
      source: 'custom',
      categoryLabel: 'Personal',
      note: newNote.trim() || undefined,
      order: 0,
      createdAt: now,
      updatedAt: now,
    };
    persistTasks([created, ...tasks]);
    setNewTitle('');
    setNewNote('');
    setNewHorizon('daily');
    setIsAdding(false);
  };

  const startEdit = (task: AstraChecklistTask) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditHorizon(task.horizon);
    setEditNote(task.note ?? '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    const title = editTitle.trim();
    if (!title) return;
    const now = new Date().toISOString();
    const next = tasks.map((t) =>
      t.id === editingId
        ? {
            ...t,
            title,
            horizon: editHorizon,
            note: editNote.trim() || undefined,
            updatedAt: now,
          }
        : t
    );
    persistTasks(next);
    setEditingId(null);
  };

  const handleDeleteTask = (task: AstraChecklistTask) => {
    const next = tasks.filter((t) => t.id !== task.id);
    const nextDismissed =
      task.linkedAutoId && !dismissedAutoIds.includes(task.linkedAutoId)
        ? [...dismissedAutoIds, task.linkedAutoId]
        : dismissedAutoIds;
    if (editingId === task.id) setEditingId(null);
    persistTasks(next, nextDismissed);
  };

  const handleMoveActiveTask = (taskId: string, direction: 'up' | 'down') => {
    const activeIds = tasks.filter((t) => !t.completed).map((t) => t.id);
    const idx = activeIds.indexOf(taskId);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= activeIds.length) return;

    const targetId = activeIds[swapIdx];
    const cloned = [...tasks];
    const posA = cloned.findIndex((t) => t.id === taskId);
    const posB = cloned.findIndex((t) => t.id === targetId);
    if (posA === -1 || posB === -1) return;
    const temp = cloned[posA];
    cloned[posA] = cloned[posB];
    cloned[posB] = temp;
    persistTasks(cloned);
  };

  const availableNewPriorities = useMemo(() => {
    const existingAutoIds = new Set(
      tasks.map((t) => t.linkedAutoId).filter(Boolean) as string[]
    );
    return buildAutoTaskCandidates(
      intelligentPlan.items,
      activeWeaknessCount,
      dueRetentionCount
    ).filter(
      (c) =>
        c.linkedAutoId &&
        !existingAutoIds.has(c.linkedAutoId) &&
        !dismissedAutoIds.includes(c.linkedAutoId)
    );
  }, [tasks, intelligentPlan.items, activeWeaknessCount, dueRetentionCount, dismissedAutoIds]);

  const handleAddSuggestedPriorities = () => {
    if (availableNewPriorities.length === 0) return;
    const now = new Date().toISOString();
    const added: AstraChecklistTask[] = availableNewPriorities.map((c, idx) => ({
      ...c,
      id: createTaskId(),
      order: tasks.length + idx,
      createdAt: now,
      updatedAt: now,
    }));
    persistTasks([...tasks, ...added]);
    flashFeedback(`Added ${added.length} new priorit${added.length === 1 ? 'y' : 'ies'} from your plan.`);
  };

  const handleRefreshSuggestions = () => {
    const existingAutoIds = new Set(
      tasks.map((t) => t.linkedAutoId).filter(Boolean) as string[]
    );
    const now = new Date().toISOString();
    const candidates = buildAutoTaskCandidates(
      intelligentPlan.items,
      activeWeaknessCount,
      dueRetentionCount
    ).filter((c) => c.linkedAutoId && !existingAutoIds.has(c.linkedAutoId));

    if (candidates.length === 0) {
      flashFeedback('Your list is already up to date with your current plan.');
      return;
    }
    const added: AstraChecklistTask[] = candidates.map((c, idx) => ({
      ...c,
      id: createTaskId(),
      order: tasks.length + idx,
      createdAt: now,
      updatedAt: now,
    }));
    // Clear dismissed list when the user explicitly requests fresh suggestions
    persistTasks([...tasks, ...added], []);
    flashFeedback(`Added ${added.length} suggested task${added.length === 1 ? '' : 's'}.`);
  };

  const handleOpenTaskLink = (task: AstraChecklistTask) => {
    if (
      (task.linkedAutoId === 'pillar_review_journal' ||
        task.linkedAutoId === 'pillar_review_weaknesses') &&
      activeWeaknessCount > 0
    ) {
      onOpenBlackNotebook();
      return;
    }
    if (task.targetSection) {
      onOpenSection(
        task.targetSection as NavSectionKey,
        task.targetIntent as NavigationIntent | undefined
      );
    }
  };

  const formattedToday = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
    []
  );

  const filteredTasks = useMemo(() => {
    if (horizonFilter === 'all') return tasks;
    return tasks.filter((t) => t.horizon === horizonFilter);
  }, [tasks, horizonFilter]);

  const activeTasks = filteredTasks.filter((t) => !t.completed);
  const completedTasks = filteredTasks.filter((t) => t.completed);

  const totalActiveCount = tasks.filter((t) => !t.completed).length;
  const totalCompletedCount = tasks.filter((t) => t.completed).length;

  const isCompletedSectionOpen =
    completedExpanded || (activeTasks.length === 0 && completedTasks.length > 0);

  return (
    <div className="space-y-5 max-w-3xl mx-auto pb-4">
      {/* The List of the Day Header Card */}
      <div className="astra-glass-panel rounded-3xl p-5 sm:p-6 shadow-xl overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <AvatarCharacterStage
            expression={expression}
            size={
              avatarSize === 'small'
                ? 'dock-sm'
                : avatarSize === 'medium'
                ? 'card'
                : 'hero'
            }
            enableFloat={avatarSize !== 'small'}
            showExpressionCaption={false}
          />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="text-[11px] font-medium tracking-wide world-text-soft">
              {formattedToday} · Stage: {intelligentPlan.stageInfo.label}
            </div>
            <h3 className="font-serif-display text-2xl sm:text-[28px] font-semibold world-text leading-tight">
              The List of the Day
            </h3>
            <p className="text-xs leading-relaxed world-text-muted">
              Check off real tasks as you complete them. Changes save immediately and move
              straight into Completed.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-[11px] world-text-soft pt-0.5">
              <span>
                <strong className="world-text tabular-nums">{totalActiveCount}</strong> remaining
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="world-text tabular-nums">{totalCompletedCount}</strong> completed
              </span>
              {activeWeaknessCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onOpenBlackNotebook}
                    className="astra-nav-link text-[var(--accent-primary)] font-medium cursor-pointer"
                  >
                    {activeWeaknessCount} weakness{activeWeaknessCount === 1 ? '' : 'es'} to review
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Compact Direct Chat Entry */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = quickPrompt.trim();
            setQuickPrompt('');
            onStartChatWithPrompt(trimmed || undefined);
          }}
          className="mt-4 pt-3.5 border-t border-[var(--world-border)] flex items-center gap-2"
        >
          <input
            type="text"
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder={`Ask ${AVATAR_CHARACTER_IDENTITY.name} a question or get help with a task...`}
            aria-label="Ask Astra a quick question"
            className="astra-composer-glass rounded-xl flex-1 min-w-0 px-3 py-2 text-xs world-text placeholder:text-[var(--world-text-soft)] focus:outline-none"
          />
          <button
            type="submit"
            className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{quickPrompt.trim() ? 'Ask' : 'Open Chat'}</span>
          </button>
        </form>
      </div>

      {/* Live Check/Save Feedback */}
      {statusFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl astra-glass-panel border border-[var(--accent-primary)]/40 px-3.5 py-2 flex items-center justify-between gap-2 text-xs world-text"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span className="truncate">{statusFeedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            aria-label="Dismiss notice"
            className="p-0.5 rounded world-text-muted hover:text-[var(--world-text)] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Newly Detected Real Priorities Strip */}
      {availableNewPriorities.length > 0 && tasks.length > 0 && (
        <div className="rounded-2xl astra-glass-panel border border-[var(--world-border-strong)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs world-text-muted">
            <strong className="world-text tabular-nums">{availableNewPriorities.length}</strong>{' '}
            new priorit{availableNewPriorities.length === 1 ? 'y' : 'ies'} found in your study plan.
          </p>
          <button
            type="button"
            onClick={handleAddSuggestedPriorities}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add to list</span>
          </button>
        </div>
      )}

      {/* Checklist Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1" role="tablist" aria-label="Checklist horizon filter">
          {(
            [
              { id: 'all', label: 'All Tasks' },
              { id: 'daily', label: 'Daily' },
              { id: 'weekly', label: 'Weekly' },
            ] as { id: HorizonFilter; label: string }[]
          ).map((tab) => {
            const active = horizonFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setHorizonFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                    : 'world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface-soft)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRefreshSuggestions}
            title="Pull newly prioritized suggestions from your profile and planner"
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAdding((prev) => !prev)}
            className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Add Task Form */}
      {isAdding && (
        <form
          onSubmit={handleAddTask}
          className="rounded-xl astra-glass-panel p-3.5 space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Write a clear study or application task..."
              aria-label="New checklist task title"
              autoFocus
              className="world-input flex-1 px-3 py-2 text-xs"
            />
            <select
              value={newHorizon}
              onChange={(e) => setNewHorizon(e.target.value as 'daily' | 'weekly')}
              aria-label="Task schedule"
              className="world-input px-2.5 py-2 text-xs sm:w-28"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Optional note or reminder..."
            aria-label="Optional task note"
            className="world-input w-full px-3 py-1.5 text-xs"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setNewTitle('');
                setNewNote('');
              }}
              className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="world-btn-primary px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-45 cursor-pointer"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Active Checklist Items */}
      {activeTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--world-border-strong)] astra-glass-panel px-5 py-8 text-center space-y-2.5">
          <ListChecks className="w-7 h-7 mx-auto text-[var(--accent-primary)] opacity-80" />
          <p className="font-serif-display text-base font-semibold world-text">
            {completedTasks.length > 0
              ? 'Everything on this list is checked off.'
              : 'Your checklist is clear.'}
          </p>
          <p className="text-xs world-text-muted max-w-sm mx-auto">
            {completedTasks.length > 0
              ? 'Review your completed tasks below, add a new goal, or pull fresh suggestions from your study plan.'
              : 'Add your first daily or weekly task, or refresh suggestions based on your real academic profile.'}
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
            <button
              type="button"
              onClick={handleRefreshSuggestions}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Suggestions</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5" role="list" aria-label="Active checklist tasks">
          {activeTasks.map((task, idx) => {
            const isEditing = editingId === task.id;
            const liveItem = task.linkedAutoId ? planItemMap.get(task.linkedAutoId) : undefined;
            const canOpen = Boolean(
              task.targetSection ||
                ((task.linkedAutoId === 'pillar_review_journal' ||
                  task.linkedAutoId === 'pillar_review_weaknesses') &&
                  activeWeaknessCount > 0)
            );

            return (
              <div
                key={task.id}
                role="listitem"
                className="group rounded-2xl astra-glass-panel hover:border-[var(--accent-primary)]/50 p-3.5 sm:px-4 transition-all duration-200 shadow-sm hover:shadow-md"
              >
                {isEditing ? (
                  <form onSubmit={handleSaveEdit} className="space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        autoFocus
                        aria-label="Edit task title"
                        className="world-input flex-1 px-2.5 py-1.5 text-xs"
                      />
                      <select
                        value={editHorizon}
                        onChange={(e) => setEditHorizon(e.target.value as 'daily' | 'weekly')}
                        aria-label="Edit task schedule"
                        className="world-input px-2 py-1.5 text-xs sm:w-28"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Optional note..."
                      aria-label="Edit task note"
                      className="world-input w-full px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="submit"
                        className="world-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center gap-3.5">
                    <label className="relative flex items-center justify-center shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => handleToggleTask(task.id)}
                        aria-label={`Mark "${task.title}" complete`}
                        className="peer sr-only"
                      />
                      <span className="w-5 h-5 rounded-full border-2 border-[var(--world-border-strong)] bg-[var(--world-surface)] flex items-center justify-center transition-all duration-150 group-hover:border-[var(--accent-primary)] peer-checked:bg-[var(--accent-primary)] peer-checked:border-[var(--accent-primary)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent-primary)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--world-surface-soft)]">
                        {task.completed && (
                          <Check className="w-3 h-3 text-[var(--accent-primary-text)] stroke-[2.75]" />
                        )}
                      </span>
                    </label>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <p className="text-xs sm:text-[13px] font-medium world-text leading-snug">
                          {task.title}
                        </p>
                      </div>
                      {(task.note || task.categoryLabel || liveItem?.deadline) && (
                        <p className="text-[11px] world-text-muted mt-1 leading-relaxed">
                          <span className="world-text-soft capitalize">{task.horizon}</span>
                          {task.categoryLabel && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="world-text-soft">{task.categoryLabel}</span>
                            </>
                          )}
                          {liveItem?.deadline && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="world-text-soft">Due {liveItem.deadline}</span>
                            </>
                          )}
                          {task.note && (
                            <>
                              <span aria-hidden="true"> — </span>
                              <span>{task.note}</span>
                            </>
                          )}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {canOpen && (
                        <button
                          type="button"
                          onClick={() => handleOpenTaskLink(task)}
                          title="Open related workspace"
                          aria-label={`Open workspace for ${task.title}`}
                          className="world-btn-soft inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-[11px] font-medium mr-0.5 whitespace-nowrap cursor-pointer"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleMoveActiveTask(task.id, 'up')}
                        disabled={idx === 0}
                        title="Move up"
                        aria-label={`Move ${task.title} up`}
                        className="p-1 rounded-md world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface)] disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveActiveTask(task.id, 'down')}
                        disabled={idx === activeTasks.length - 1}
                        title="Move down"
                        aria-label={`Move ${task.title} down`}
                        className="p-1 rounded-md world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface)] disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        title="Edit task"
                        aria-label={`Edit ${task.title}`}
                        className="p-1 rounded-md world-text-muted hover:text-[var(--world-text)] hover:bg-[var(--world-surface)] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task)}
                        title="Remove task"
                        aria-label={`Remove ${task.title}`}
                        className="p-1 rounded-md world-text-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-[var(--world-surface)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Collapsible Completed Tasks Section */}
      {completedTasks.length > 0 && (
        <div className="pt-2 border-t border-[var(--world-border)]">
          <button
            type="button"
            onClick={() => setCompletedExpanded((prev) => !prev)}
            aria-expanded={isCompletedSectionOpen}
            className="flex items-center gap-1.5 text-xs font-medium world-text-muted hover:text-[var(--world-text)] py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded"
          >
            {isCompletedSectionOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            <span>Completed ({completedTasks.length})</span>
          </button>

          {isCompletedSectionOpen && (
            <div className="mt-2.5 space-y-2" role="list" aria-label="Completed checklist tasks">
              {completedTasks.map((task) => (
                <div
                  key={task.id}
                  role="listitem"
                  className="rounded-2xl astra-glass-panel bg-[var(--accent-primary-soft)]/35 border-[var(--accent-primary)]/25 opacity-85 px-4 py-3 flex items-center gap-3.5 transition-all duration-200"
                >
                  <label className="relative flex items-center justify-center shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => handleToggleTask(task.id)}
                      aria-label={`Mark "${task.title}" incomplete`}
                      className="peer sr-only"
                    />
                    <span className="w-5 h-5 rounded-full border-2 border-[var(--accent-primary)] bg-[var(--accent-primary)] flex items-center justify-center transition-transform duration-150 hover:scale-105 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent-primary)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--world-surface-soft)]">
                      <Check className="w-3 h-3 text-[var(--accent-primary-text)] stroke-[2.75]" />
                    </span>
                  </label>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-[13px] world-text-muted line-through leading-snug">
                      {task.title}
                    </p>
                    <p className="text-[10px] world-text-soft mt-0.5">
                      {task.horizon === 'daily' ? 'Daily' : 'Weekly'}
                      {task.categoryLabel ? ` · ${task.categoryLabel}` : ''}
                      {task.completedAt ? ` · Completed ${task.completedAt.slice(0, 10)}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTask(task)}
                    title="Delete completed task"
                    aria-label={`Delete ${task.title}`}
                    className="p-1 rounded-md world-text-muted hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
