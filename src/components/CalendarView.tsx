import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Clock,
  Edit3,
  ListTodo,
  NotebookPen,
  Plus,
  RotateCcw,
  Save,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  ActivityRecord,
  CalendarEventKind,
  ChecklistPriority,
  EVIDENCE_STATUS_LABELS,
  EvidenceStatus,
  PlanningHorizon,
} from '../types/foundation';
import { getEffectiveActivityXp, isSubstantiatedCompletion } from '../engine/evidenceEngine';
import {
  CHECKLIST_PRIORITY_LABELS,
  PLANNING_HORIZON_LABELS,
} from '../engine/applicationChecklistEngine';
import {
  buildCalendarUpcomingItems,
  computeRealisticCalendarRecommendations,
} from '../engine/journalAndAuditEngine';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import { ActivityTile } from './ActivityTile';
import { IntelligentChecklistPanel } from './IntelligentChecklistPanel';

type CalendarMode = 'checklist' | 'timeline' | 'daily' | 'weekly' | 'monthly';

type PlannerKindFilter =
  | 'all'
  | 'university_deadline'
  | 'scholarship_deadline'
  | 'essay_document'
  | 'exam'
  | 'study'
  | 'project_milestone';

const CALENDAR_EVENT_KIND_LABELS: Record<CalendarEventKind, string> = {
  study_session: 'Personal Study Session',
  study_goal: 'Personal Study Task',
  essay_document: 'Essay & Document Task',
  exam: 'Exam & Academic Deadline',
  university_deadline: 'Application Deadline',
  scholarship_deadline: 'Scholarship Deadline',
  project_milestone: 'Project Milestone',
  deadline: 'General Deadline',
  reminder: 'Reminder',
};

const PLANNER_FILTER_OPTIONS: { id: PlannerKindFilter; label: string }[] = [
  { id: 'all', label: 'All Tasks' },
  { id: 'university_deadline', label: 'Application Deadlines' },
  { id: 'scholarship_deadline', label: 'Scholarship Deadlines' },
  { id: 'essay_document', label: 'Essays & Documents' },
  { id: 'exam', label: 'Exams & Academic' },
  { id: 'study', label: 'Personal Study' },
  { id: 'project_milestone', label: 'Milestones' },
];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function resolveActivityKind(act: ActivityRecord): CalendarEventKind {
  if (act.calendarEventKind) return act.calendarEventKind;
  if (act.recordType === 'assessment') return 'exam';
  if (
    act.recordType === 'writing_session' ||
    act.recordType === 'writing_revision' ||
    act.categoryId === 'm06'
  ) {
    return 'essay_document';
  }
  if (act.recordType === 'project_milestone') return 'project_milestone';
  if (act.recordType === 'scholarship_research') return 'scholarship_deadline';
  if (act.recordType === 'university_research') return 'university_deadline';
  return 'study_goal';
}

function matchesPlannerFilter(act: ActivityRecord, filter: PlannerKindFilter): boolean {
  if (filter === 'all') return true;
  const kind = resolveActivityKind(act);
  if (filter === 'study') {
    return kind === 'study_session' || kind === 'study_goal' || kind === 'reminder' || kind === 'deadline';
  }
  return kind === filter;
}

function diffDaysFromToday(iso: string, todayIso: string): number {
  const [y1, m1, d1] = todayIso.split('-').map(Number);
  const [y2, m2, d2] = iso.split('-').map(Number);
  if (!y1 || !y2) return 0;
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

function formatReadableDate(iso: string): string {
  const parsed = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function CalendarView() {
  const {
    data,
    learningIntelligence,
    activePersonalTheme,
    previewPersonalTheme,
    saveActivity,
    updateActivityStatus,
    deleteActivity,
    requestConfirm,
    notify,
    navigateTo,
    navigationIntent,
    clearNavigationIntent,
  } = useFoundation();

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const [mode, setMode] = useState<CalendarMode>('timeline');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => toIsoDate(new Date()));
  const [kindFilter, setKindFilter] = useState<PlannerKindFilter>('all');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Task Details / Edit / Complete states
  const [isEditingTask, setIsEditingTask] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editMins, setEditMins] = useState('');
  const [editCatId, setEditCatId] = useState('m01');
  const [editKind, setEditKind] = useState<CalendarEventKind>('study_goal');
  const [editDescription, setEditDescription] = useState('');
  const [editReminderDate, setEditReminderDate] = useState('');
  const [editReminderNote, setEditReminderNote] = useState('');
  const [editPriority, setEditPriority] = useState<ChecklistPriority>('medium');
  const [editHorizon, setEditHorizon] = useState<PlanningHorizon>('weekly');
  const [editUniversityName, setEditUniversityName] = useState('');
  const [editEvidenceRequired, setEditEvidenceRequired] = useState('');
  const [completionNote, setCompletionNote] = useState('');

  // Quick-Create Form states (defaults strictly to 'planned' — 0 XP until actually completed)
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCatId, setQuickCatId] = useState('m01');
  const [quickEventKind, setQuickEventKind] = useState<CalendarEventKind>('study_goal');
  const [quickTime, setQuickTime] = useState('16:00');
  const [quickMins, setQuickMins] = useState('45');
  const [quickReminderDate, setQuickReminderDate] = useState('');
  const [quickReminderNote, setQuickReminderNote] = useState('');
  const [quickPriority, setQuickPriority] = useState<ChecklistPriority>('medium');
  const [quickHorizon, setQuickHorizon] = useState<PlanningHorizon>('weekly');
  const [quickUniversityName, setQuickUniversityName] = useState('');
  const [quickEvidenceRequired, setQuickEvidenceRequired] = useState('');
  const [quickDescription, setQuickDescription] = useState('');

  const [availableMinutes, setAvailableMinutes] = useState<number>(60);
  const [deadlineFilter, setDeadlineFilter] = useState<
    | 'all'
    | 'unfinished'
    | 'university_deadline'
    | 'scholarship_deadline'
    | 'essay_document'
    | 'exam'
    | 'project_milestone'
  >('all');

  // Bidirectional date & mode deep-linking from Home Hub, My 12 Learning Hours & Activity Heatmap
  useEffect(() => {
    if (!navigationIntent) return;
    let handled = false;
    if (navigationIntent.calendarDate) {
      const targetIso = navigationIntent.calendarDate;
      const parsed = new Date(`${targetIso}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        setSelectedDate(targetIso);
        setAnchorDate(parsed);
        if (!navigationIntent.calendarMode) setMode('daily');
        handled = true;
      }
    }
    if (navigationIntent.calendarMode) {
      setMode(navigationIntent.calendarMode);
      handled = true;
    }
    if (handled) {
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  const effectiveTheme = previewPersonalTheme ?? activePersonalTheme;

  const catLookup = useMemo(
    () => new Map(data.settings.matrixCategories.map((c) => [c.id, c])),
    [data.settings.matrixCategories]
  );

  const filteredActivities = useMemo(
    () => data.activities.filter((a) => matchesPlannerFilter(a, kindFilter)),
    [data.activities, kindFilter]
  );

  const activitiesByDate = useMemo(() => {
    const map = new Map<string, ActivityRecord[]>();
    for (const act of filteredActivities) {
      const list = map.get(act.activityDate) ?? [];
      list.push(act);
      map.set(act.activityDate, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99'));
    }
    return map;
  }, [filteredActivities]);

  const selectedTask = useMemo(
    () => (selectedTaskId ? data.activities.find((a) => a.id === selectedTaskId) ?? null : null),
    [data.activities, selectedTaskId]
  );

  // Hydrate edit fields when entering edit mode or switching task
  useEffect(() => {
    if (!selectedTask) {
      setIsEditingTask(false);
      return;
    }
    setEditTitle(selectedTask.title);
    setEditDate(selectedTask.activityDate);
    setEditTime(selectedTask.startTime ?? '');
    setEditMins(selectedTask.durationMinutes != null ? String(selectedTask.durationMinutes) : '');
    setEditCatId(selectedTask.categoryId);
    setEditKind(resolveActivityKind(selectedTask));
    setEditDescription(selectedTask.description);
    setEditReminderDate(selectedTask.reminderDate ?? '');
    setEditReminderNote(selectedTask.reminderNote ?? '');
    setEditPriority(selectedTask.priority ?? 'medium');
    setEditHorizon(selectedTask.planningHorizon ?? 'weekly');
    setEditUniversityName(selectedTask.targetUniversityName ?? '');
    setEditEvidenceRequired(selectedTask.evidenceRequired ?? '');
    setCompletionNote('');
  }, [selectedTask?.id]);

  const openTaskDetails = (act: ActivityRecord) => {
    setSelectedTaskId(act.id);
    setSelectedDate(act.activityDate);
    setIsEditingTask(false);
  };

  const navigate = (delta: number) => {
    const next = new Date(anchorDate);
    if (mode === 'daily') next.setDate(next.getDate() + delta);
    else if (mode === 'weekly') next.setDate(next.getDate() + delta * 7);
    else next.setMonth(next.getMonth() + delta);
    setAnchorDate(next);
    if (mode === 'daily') setSelectedDate(toIsoDate(next));
  };

  const monthDays = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const first = new Date(year, month, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string; dayNum: number; inMonth: boolean }[] = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({ iso: toIsoDate(d), dayNum: d.getDate(), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      cells.push({ iso: toIsoDate(date), dayNum: d, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const d = new Date(year, month + 1, cells.length - (startWeekday + daysInMonth) + 1);
      cells.push({ iso: toIsoDate(d), dayNum: d.getDate(), inMonth: false });
    }
    return cells;
  }, [anchorDate]);

  const activeMonthOnlyDays = useMemo(() => monthDays.filter((c) => c.inMonth), [monthDays]);

  const weekDays = useMemo(() => {
    const start = new Date(anchorDate);
    start.setDate(anchorDate.getDate() - anchorDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        iso: toIsoDate(d),
        label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      };
    });
  }, [anchorDate]);

  // Chronological Timeline Groups (Appybara Planner-inspired structure)
  const timelineGroups = useMemo(() => {
    const sorted = [...filteredActivities].sort((a, b) => {
      const dCmp = a.activityDate.localeCompare(b.activityDate);
      if (dCmp !== 0) return dCmp;
      return (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99');
    });

    const overdue: ActivityRecord[] = [];
    const today: ActivityRecord[] = [];
    const thisWeek: ActivityRecord[] = [];
    const upcoming: ActivityRecord[] = [];
    const completedHistory: ActivityRecord[] = [];

    for (const act of sorted) {
      if (isSubstantiatedCompletion(act.status)) {
        completedHistory.push(act);
        continue;
      }
      const delta = diffDaysFromToday(act.activityDate, todayIso);
      if (delta < 0) overdue.push(act);
      else if (delta === 0) today.push(act);
      else if (delta <= 7) thisWeek.push(act);
      else upcoming.push(act);
    }

    completedHistory.sort((a, b) => b.activityDate.localeCompare(a.activityDate));

    return { overdue, today, thisWeek, upcoming, completedHistory };
  }, [filteredActivities, todayIso]);

  const selectedDayRecords = activitiesByDate.get(selectedDate) ?? [];
  const selectedDayJournals = useMemo(
    () => data.journals.filter((j) => !j.isTrashed && j.date === selectedDate),
    [data.journals, selectedDate]
  );
  const selectedDayVerifiedMins = selectedDayRecords
    .filter((a) => isSubstantiatedCompletion(a.status))
    .reduce((s, a) => s + (a.durationMinutes ?? 0), 0);

  const plannerSummary = useMemo(() => {
    const plannedCount = data.activities.filter((a) => !isSubstantiatedCompletion(a.status)).length;
    const completedCount = data.activities.filter((a) => isSubstantiatedCompletion(a.status)).length;
    const remindersCount = data.activities.filter(
      (a) => !isSubstantiatedCompletion(a.status) && Boolean(a.reminderDate || a.reminderNote)
    ).length;
    return { plannedCount, completedCount, remindersCount };
  }, [data.activities]);

  const upcomingData = useMemo(
    () =>
      buildCalendarUpcomingItems({
        activities: data.activities,
        universities: data.universities,
        opportunities: data.opportunities,
        extracurriculars: data.extracurriculars,
        matrixCategories: data.settings.matrixCategories,
      }),
    [
      data.activities,
      data.universities,
      data.opportunities,
      data.extracurriculars,
      data.settings.matrixCategories,
    ]
  );

  const realisticRecommendations = useMemo(
    () =>
      computeRealisticCalendarRecommendations({
        availableMinutes,
        unfinishedTasks: upcomingData.unfinishedTasks,
        deadlines: upcomingData.deadlinesAndEvents,
        weakConcepts: learningIntelligence.conceptsNeedingRevision,
      }),
    [
      availableMinutes,
      upcomingData.unfinishedTasks,
      upcomingData.deadlinesAndEvents,
      learningIntelligence.conceptsNeedingRevision,
    ]
  );

  const filteredUpcomingDeadlines = useMemo(() => {
    if (deadlineFilter === 'all') return upcomingData.deadlinesAndEvents;
    if (deadlineFilter === 'unfinished') {
      return upcomingData.deadlinesAndEvents.filter((d) => d.id.startsWith('act_'));
    }
    return upcomingData.deadlinesAndEvents.filter((d) => d.kind === deadlineFilter);
  }, [upcomingData.deadlinesAndEvents, deadlineFilter]);

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const mins = quickMins.trim() ? Math.max(0, parseInt(quickMins, 10)) : null;
    const mappedRecordType: ActivityRecord['recordType'] =
      quickEventKind === 'exam'
        ? 'assessment'
        : quickEventKind === 'essay_document'
        ? 'writing_session'
        : quickEventKind === 'university_deadline'
        ? 'university_research'
        : quickEventKind === 'scholarship_deadline'
        ? 'scholarship_research'
        : quickEventKind === 'project_milestone'
        ? 'project_milestone'
        : 'study_session';

    const created = await saveActivity({
      categoryId: quickCatId,
      module: 'calendar',
      recordType: mappedRecordType,
      calendarEventKind: quickEventKind,
      title: quickTitle.trim(),
      description:
        quickDescription.trim() ||
        `${CALENDAR_EVENT_KIND_LABELS[quickEventKind]} scheduled on ${selectedDate}${quickTime ? ` at ${quickTime}` : ''}. Planned tasks earn 0 XP until actually completed.`,
      status: 'planned',
      activityDate: selectedDate,
      startTime: quickTime || undefined,
      reminderDate: quickReminderDate || undefined,
      reminderNote: quickReminderNote.trim() || undefined,
      durationMinutes: Number.isFinite(mins) ? mins : null,
      priority: quickPriority,
      planningHorizon: quickHorizon,
      targetUniversityName: quickUniversityName.trim() || undefined,
      evidenceRequired: quickEvidenceRequired.trim() || undefined,
      evidence: [],
      sourceInfo: { originModule: 'calendar', sourceType: 'user_recorded' },
    });
    setQuickTitle('');
    setQuickDescription('');
    setQuickReminderDate('');
    setQuickReminderNote('');
    setQuickUniversityName('');
    setQuickEvidenceRequired('');
    setSelectedTaskId(created.id);
    notify({
      kind: 'success',
      title: 'Planned Task Added',
      detail: `"${created.title}" scheduled for ${created.activityDate} (0 XP until completed).`,
    });
  };

  const handleSaveTaskEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !editTitle.trim()) return;
    const mins = editMins.trim() ? Math.max(0, parseInt(editMins, 10)) : null;
    const updated = await saveActivity(
      {
        id: selectedTask.id,
        dedupeKey: selectedTask.dedupeKey,
        categoryId: editCatId,
        module: selectedTask.module,
        recordType: selectedTask.recordType,
        calendarEventKind: editKind,
        title: editTitle.trim(),
        description: editDescription.trim() || selectedTask.description,
        status: selectedTask.status,
        activityDate: editDate || selectedTask.activityDate,
        startTime: editTime || undefined,
        endTime: selectedTask.endTime,
        reminderDate: editReminderDate || undefined,
        reminderNote: editReminderNote.trim() || undefined,
        durationMinutes: Number.isFinite(mins) ? mins : null,
        subject: selectedTask.subject,
        relatedEntityId: selectedTask.relatedEntityId,
        relatedEntityLabel: selectedTask.relatedEntityLabel,
        relatedEntityType: selectedTask.relatedEntityType,
        learningOutcome: selectedTask.learningOutcome,
        priority: editPriority,
        planningHorizon: editHorizon,
        targetUniversityId: selectedTask.targetUniversityId,
        targetUniversityName: editUniversityName.trim() || undefined,
        evidenceRequired: editEvidenceRequired.trim() || undefined,
        evidence: selectedTask.evidence,
        assessment: selectedTask.assessment,
        sourceInfo: selectedTask.sourceInfo,
        xpAuditAdjustment: selectedTask.xpAuditAdjustment,
      },
      `Edited/rescheduled task in Planner (${editDate}${editTime ? ` ${editTime}` : ''}).`
    );
    setSelectedDate(updated.activityDate);
    setIsEditingTask(false);
    notify({
      kind: 'success',
      title: 'Task Updated',
      detail: `"${updated.title}" saved for ${updated.activityDate}.`,
    });
  };

  const handleConfirmComplete = async (act: ActivityRecord) => {
    const note =
      completionNote.trim() ||
      `Confirmed actual completion in Planner on ${todayIso}.`;
    await updateActivityStatus(act.id, 'completed', note);
    setCompletionNote('');
    notify({
      kind: 'success',
      title: 'Task Marked Complete',
      detail: `"${act.title}" is now recorded as completed learning with evidence.`,
    });
  };

  const handleRevertToPlanned = async (act: ActivityRecord) => {
    await updateActivityStatus(
      act.id,
      'planned',
      `Reverted to planned status on ${todayIso} (0 XP).`
    );
    notify({
      kind: 'info',
      title: 'Reverted to Planned',
      detail: `"${act.title}" no longer counts toward completed learning or XP.`,
    });
  };

  const handleDeleteTask = async (act: ActivityRecord) => {
    const ok = await requestConfirm({
      title: 'Delete Planner Task?',
      message: `Remove "${act.title}" (${act.activityDate}) from your Planner and activity ledger? This cannot be undone.`,
      confirmLabel: 'Delete Task',
      cancelLabel: 'Keep Task',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteActivity(act.id);
    if (selectedTaskId === act.id) {
      setSelectedTaskId(null);
    }
    notify({
      kind: 'info',
      title: 'Task Deleted',
      detail: `"${act.title}" was removed from your Planner.`,
    });
  };

  const renderTimelineSection = (
    heading: string,
    subtitle: string,
    items: ActivityRecord[],
    accentClass: string
  ) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-[var(--world-border)]">
          <div>
            <h3 className={`text-sm font-semibold ${accentClass}`}>{heading}</h3>
            <p className="text-xs world-text-muted">{subtitle}</p>
          </div>
          <span className="text-xs font-mono tabular-nums world-text-soft">
            {items.length} item{items.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="space-y-2.5">
          {items.map((act) => {
            const cat = catLookup.get(act.categoryId);
            const kind = resolveActivityKind(act);
            const done = isSubstantiatedCompletion(act.status);
            const isSelected = selectedTaskId === act.id;
            const daysDelta = diffDaysFromToday(act.activityDate, todayIso);

            return (
              <div
                key={act.id}
                role="button"
                tabIndex={0}
                onClick={() => openTaskDetails(act)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openTaskDetails(act);
                  }
                }}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isSelected
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                    : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--world-border-strong)]'
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-[3px] shrink-0"
                      style={{
                        backgroundColor: done ? cat?.color ?? '#8168A8' : 'transparent',
                        border: `2px solid ${cat?.color ?? '#8168A8'}`,
                      }}
                    />
                    <span className="text-sm font-semibold world-text truncate">{act.title}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs world-text-muted pl-5">
                    <span>{CALENDAR_EVENT_KIND_LABELS[kind]}</span>
                    <span>·</span>
                    <span>{cat?.shortLabel ?? act.categoryId}</span>
                    {act.startTime && (
                      <>
                        <span>·</span>
                        <span className="font-mono tabular-nums">{act.startTime}</span>
                      </>
                    )}
                    {act.durationMinutes != null && act.durationMinutes > 0 && (
                      <>
                        <span>·</span>
                        <span className="font-mono tabular-nums">{act.durationMinutes} min</span>
                      </>
                    )}
                    {act.reminderDate && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
                          <Bell className="w-3 h-3" />
                          Reminder {act.reminderDate}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-5 sm:pl-0">
                  <div className="text-left sm:text-right font-mono tabular-nums">
                    <div className="text-xs font-medium world-text">
                      {formatReadableDate(act.activityDate)}
                    </div>
                    <div
                      className={`text-[11px] ${
                        done
                          ? 'text-[var(--accent-sage)]'
                          : daysDelta < 0
                          ? 'text-rose-600 dark:text-rose-300'
                          : daysDelta === 0
                          ? 'text-amber-600 dark:text-amber-300'
                          : 'world-text-soft'
                      }`}
                    >
                      {done
                        ? `${EVIDENCE_STATUS_LABELS[act.status]} · +${getEffectiveActivityXp(act)} XP`
                        : daysDelta < 0
                        ? `${Math.abs(daysDelta)}d overdue · 0 XP`
                        : daysDelta === 0
                        ? 'Due today · 0 XP'
                        : `In ${daysDelta}d · Planned (0 XP)`}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 world-text-soft shrink-0" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="laboratory"
        compact
        kicker="Application Timeline · Daily, Weekly & Monthly Planner"
        title="Planner & Application Timeline"
        description="Organize application deadlines, scholarships, essay drafts, exams, and personal study tasks chronologically with subject colors, reminders, and honest completion tracking. Planned tasks stay at 0 XP until you confirm actual completion."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 backdrop-blur-xs">
              {(
                [
                  ['checklist', 'Checklist'],
                  ['timeline', 'Timeline'],
                  ['daily', 'Daily'],
                  ['weekly', 'Weekly'],
                  ['monthly', 'Monthly'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    mode === m
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                      : 'text-[#E3DCEB] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {mode !== 'timeline' && mode !== 'checklist' && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="p-2 rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 text-[#FAF6EE] hover:bg-[#1A1324]/85 cursor-pointer"
                  aria-label="Previous period"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setAnchorDate(now);
                    setSelectedDate(toIsoDate(now));
                  }}
                  className="px-3 py-2 text-xs font-medium rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 text-[#FAF6EE] hover:bg-[#1A1324]/85 cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => navigate(1)}
                  className="p-2 rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 text-[#FAF6EE] hover:bg-[#1A1324]/85 cursor-pointer"
                  aria-label="Next period"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => navigateTo('learning_hours')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 text-[#FAF6EE] hover:bg-[#1A1324]/85 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              12 Learning Hours
            </button>
            <button
              type="button"
              onClick={() => navigateTo('focus_matrix', { focusAnchor: 'timer' })}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 text-[#FAF6EE] hover:bg-[#1A1324]/85 cursor-pointer"
            >
              <Timer className="w-3.5 h-3.5" />
              Focus Timer
            </button>
          </div>
        }
      />

      {/* Planner Overview Strip + Category Filter */}
      <section className="world-panel p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="world-inset p-4">
            <div className="text-xs world-text-muted">Planned / Unfinished Tasks</div>
            <div className="text-2xl font-mono font-semibold tabular-nums world-text mt-1">
              {plannerSummary.plannedCount}
            </div>
            <div className="text-xs world-text-soft mt-0.5">
              0 XP · Never counted as completed learning
            </div>
          </div>
          <div className="world-inset p-4">
            <div className="text-xs world-text-muted">Completed &amp; Verified Records</div>
            <div
              className="text-2xl font-mono font-semibold tabular-nums mt-1"
              style={{ color: 'var(--accent-sage)' }}
            >
              {plannerSummary.completedCount}
            </div>
            <div className="text-xs world-text-soft mt-0.5">
              Counted only after actual completion
            </div>
          </div>
          <div className="world-inset p-4">
            <div className="text-xs world-text-muted">Active Reminders</div>
            <div
              className="text-2xl font-mono font-semibold tabular-nums mt-1"
              style={{ color: 'var(--accent-primary)' }}
            >
              {plannerSummary.remindersCount}
            </div>
            <div className="text-xs world-text-soft mt-0.5">
              Select any task to edit dates or reminders
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--world-border)]">
          <span className="text-xs font-medium world-text-muted mr-1">Filter by category:</span>
          {PLANNER_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setKindFilter(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                kindFilter === opt.id ? 'world-btn-primary' : 'world-btn-soft'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Planner Grid: Left View (Timeline / Daily / Weekly / Monthly) + Right Inspector & Creator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-8 world-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--world-border)]">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                {mode === 'checklist'
                  ? 'Intelligent Application Checklist & Study Planner'
                  : mode === 'timeline'
                  ? 'Chronological Application & Study Timeline'
                  : mode === 'monthly'
                  ? anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
                  : mode === 'weekly'
                  ? `Week of ${weekDays[0].iso} – ${weekDays[6].iso}`
                  : `Daily Schedule · ${formatReadableDate(selectedDate)}`}
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                {mode === 'checklist'
                  ? 'Auto-updates from your saved scores, universities, essays, and documents while keeping all custom Planner tasks intact.'
                  : 'Click any task to inspect details, update reminders, reschedule, mark actually completed, or delete.'}
              </p>
            </div>
            {mode !== 'checklist' && (
              <div className="text-xs world-text-muted">
                Solid square = Completed · Outlined square = Planned / Unfinished
              </div>
            )}
          </div>

          {mode === 'checklist' && (
            <IntelligentChecklistPanel
              todayIso={todayIso}
              onInspectCustomTask={openTaskDetails}
              onScheduleOnDate={(iso) => setSelectedDate(iso)}
            />
          )}

          {mode === 'timeline' && (
            <div className="space-y-6">
              {filteredActivities.length === 0 ? (
                <EmptySanctuary
                  title="No tasks match this filter yet"
                  description="Schedule a university deadline, scholarship target, essay draft, exam, or study task using the Planner form on the right."
                />
              ) : (
                <>
                  {renderTimelineSection(
                    'Needs Attention (Past Scheduled Date)',
                    'Unfinished tasks whose target date has passed — reschedule or confirm completion if finished.',
                    timelineGroups.overdue,
                    'text-rose-600 dark:text-rose-300'
                  )}
                  {renderTimelineSection(
                    `Today · ${formatReadableDate(todayIso)}`,
                    'Tasks and deadlines scheduled for today.',
                    timelineGroups.today,
                    'text-amber-600 dark:text-amber-300'
                  )}
                  {renderTimelineSection(
                    'Next 7 Days',
                    'Approaching deadlines, essays, exams, and study sessions.',
                    timelineGroups.thisWeek,
                    'world-text'
                  )}
                  {renderTimelineSection(
                    'Upcoming Schedule',
                    'Future deadlines and planned milestones ordered chronologically.',
                    timelineGroups.upcoming,
                    'world-text'
                  )}
                  {renderTimelineSection(
                    'Completed & Verified History',
                    'Substantiated learning and completed tasks — strictly separated from planned items.',
                    timelineGroups.completedHistory.slice(0, 20),
                    'text-[var(--accent-sage)]'
                  )}
                </>
              )}
            </div>
          )}

          {mode === 'monthly' && (
            <div>
              <div className="grid grid-cols-7 gap-1.5 mb-2 text-center text-xs font-medium world-text-soft">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthDays.map((cell) => {
                  const items = activitiesByDate.get(cell.iso) ?? [];
                  const verifiedMins = items
                    .filter((a) => isSubstantiatedCompletion(a.status))
                    .reduce((s, a) => s + (a.durationMinutes ?? 0), 0);
                  const isSelected = selectedDate === cell.iso;
                  return (
                    <div
                      key={cell.iso}
                      onClick={() => setSelectedDate(cell.iso)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedDate(cell.iso);
                        }
                      }}
                      className={`min-h-[92px] p-2 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                          : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--world-border-strong)]'
                      } ${!cell.inMonth ? 'opacity-40' : ''}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-mono tabular-nums world-text">
                          {cell.dayNum}
                        </span>
                        {verifiedMins > 0 && (
                          <span
                            className="text-[10px] font-mono tabular-nums font-medium"
                            style={{ color: 'var(--accent-sage)' }}
                          >
                            {verifiedMins}m
                          </span>
                        )}
                      </div>
                      <div className="space-y-1 mt-1 w-full">
                        {items.slice(0, 2).map((act) => {
                          const cat = catLookup.get(act.categoryId);
                          const done = isSubstantiatedCompletion(act.status);
                          return (
                            <button
                              key={act.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openTaskDetails(act);
                              }}
                              className="w-full flex items-center gap-1 text-[10px] truncate world-text hover:text-[var(--accent-primary)] text-left cursor-pointer"
                            >
                              <span
                                className="w-2 h-2 rounded-[3px] shrink-0"
                                style={{
                                  backgroundColor: done ? cat?.color ?? '#8168A8' : 'transparent',
                                  border: `1.5px solid ${cat?.color ?? '#8168A8'}`,
                                }}
                              />
                              <span className="truncate">{act.title}</span>
                            </button>
                          );
                        })}
                        {items.length > 2 && (
                          <div className="text-[10px] world-text-soft">+{items.length - 2} more</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'weekly' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2.5">
              {weekDays.map((day) => {
                const items = activitiesByDate.get(day.iso) ?? [];
                const verifiedMins = items
                  .filter((a) => isSubstantiatedCompletion(a.status))
                  .reduce((s, a) => s + (a.durationMinutes ?? 0), 0);
                const isSelected = selectedDate === day.iso;
                return (
                  <div
                    key={day.iso}
                    onClick={() => setSelectedDate(day.iso)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedDate(day.iso);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left min-h-[240px] flex flex-col gap-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                        : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--world-border-strong)]'
                    }`}
                  >
                    <div className="pb-2 border-b border-[var(--world-border)]">
                      <div className="text-xs font-medium world-text">{day.label}</div>
                      <div className="text-[11px] font-mono tabular-nums world-text-muted">
                        {verifiedMins > 0 ? `${verifiedMins}m verified` : '0m verified'}
                      </div>
                    </div>
                    <div className="space-y-2 flex-1">
                      {items.length === 0 ? (
                        <div className="text-[11px] world-text-soft">No tasks</div>
                      ) : (
                        items.map((act) => {
                          const cat = catLookup.get(act.categoryId);
                          const done = isSubstantiatedCompletion(act.status);
                          return (
                            <button
                              key={act.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openTaskDetails(act);
                              }}
                              className={`w-full text-left p-1.5 rounded-lg text-[11px] space-y-0.5 transition-colors cursor-pointer ${
                                selectedTaskId === act.id
                                  ? 'bg-[var(--world-surface)] ring-1 ring-[var(--accent-primary)]'
                                  : 'hover:bg-[var(--world-surface)]'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                                  style={{
                                    backgroundColor: done ? cat?.color ?? '#8168A8' : 'transparent',
                                    border: `1.5px solid ${cat?.color ?? '#8168A8'}`,
                                  }}
                                />
                                <span className="truncate font-medium world-text">{act.title}</span>
                              </div>
                              <div className="text-[10px] world-text-soft pl-4">
                                {act.startTime ? `${act.startTime} · ` : ''}
                                {EVIDENCE_STATUS_LABELS[act.status]}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'daily' && (
            <div className="space-y-3">
              {selectedDayRecords.length === 0 ? (
                <EmptySanctuary
                  title={`No tasks scheduled on ${selectedDate}`}
                  description="Schedule a planned study block, essay milestone, or deadline using the Planner form on the right."
                />
              ) : (
                selectedDayRecords.map((act) => {
                  const cat = catLookup.get(act.categoryId);
                  const kind = resolveActivityKind(act);
                  const done = isSubstantiatedCompletion(act.status);
                  const isSelected = selectedTaskId === act.id;
                  return (
                    <div
                      key={act.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => openTaskDetails(act)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openTaskDetails(act);
                        }
                      }}
                      className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                          : 'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--world-border-strong)]'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-3 h-3 rounded-[3px] shrink-0"
                            style={{
                              backgroundColor: done ? cat?.color ?? '#8168A8' : 'transparent',
                              border: `2px solid ${cat?.color ?? '#8168A8'}`,
                            }}
                          />
                          <span className="text-sm font-semibold world-text">{act.title}</span>
                        </div>
                        <div className="text-xs world-text-muted pl-5">
                          {CALENDAR_EVENT_KIND_LABELS[kind]} · {cat?.label ?? act.categoryId}
                          {act.startTime ? ` · ${act.startTime}` : ''}
                        </div>
                        {act.description && (
                          <p className="text-xs world-text-soft pl-5 line-clamp-2">
                            {act.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0 pl-5 sm:pl-0">
                        <span className="text-xs font-mono tabular-nums world-text-muted">
                          {act.durationMinutes ? `${act.durationMinutes} min` : 'No duration'}
                        </span>
                        <span
                          className="text-xs font-medium"
                          style={{
                            color: done ? 'var(--accent-sage)' : 'var(--accent-earth)',
                          }}
                        >
                          {EVIDENCE_STATUS_LABELS[act.status]}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>

        {/* Right Panel: Selected Task Details/Editor + Selected Date Summary + Create Form */}
        <section className="xl:col-span-4 space-y-5">
          {/* Task Details, Reminders & Edit Inspector */}
          {selectedTask ? (
            <div className="world-panel p-5 space-y-4 border border-[var(--accent-primary)]/40">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                    Task Details &amp; Reminders
                  </div>
                  <h3 className="font-serif-display text-base font-semibold world-text mt-0.5 break-words">
                    {selectedTask.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTaskId(null);
                    setIsEditingTask(false);
                  }}
                  className="p-1.5 rounded-lg world-btn-soft cursor-pointer"
                  aria-label="Close task details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isEditingTask ? (
                <form onSubmit={handleSaveTaskEdits} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] world-text-soft mb-1">Task Title</label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="world-input w-full px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">
                        Reschedule Date
                      </label>
                      <input
                        type="date"
                        required
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">Time</label>
                      <input
                        type="time"
                        value={editTime}
                        onChange={(e) => setEditTime(e.target.value)}
                        className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">Task Type</label>
                      <select
                        value={editKind}
                        onChange={(e) => setEditKind(e.target.value as CalendarEventKind)}
                        className="world-input w-full px-2.5 py-1.5 text-xs"
                      >
                        {(Object.keys(CALENDAR_EVENT_KIND_LABELS) as CalendarEventKind[]).map((k) => (
                          <option key={k} value={k}>
                            {CALENDAR_EVENT_KIND_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">Minutes</label>
                      <input
                        type="number"
                        min={0}
                        value={editMins}
                        onChange={(e) => setEditMins(e.target.value)}
                        className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] world-text-soft mb-1">
                      19-Item Subject Color Category
                    </label>
                    <select
                      value={editCatId}
                      onChange={(e) => setEditCatId(e.target.value)}
                      className="world-input w-full px-2.5 py-1.5 text-xs"
                    >
                      {data.settings.matrixCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {String(c.order).padStart(2, '0')}. {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">Reminder Date</label>
                      <input
                        type="date"
                        value={editReminderDate}
                        onChange={(e) => setEditReminderDate(e.target.value)}
                        className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">Reminder Note</label>
                      <input
                        type="text"
                        value={editReminderNote}
                        onChange={(e) => setEditReminderNote(e.target.value)}
                        placeholder="e.g. Submit 2 days early"
                        className="world-input w-full px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">Priority</label>
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as ChecklistPriority)}
                        className="world-input w-full px-2.5 py-1.5 text-xs"
                      >
                        {(Object.keys(CHECKLIST_PRIORITY_LABELS) as ChecklistPriority[]).map((p) => (
                          <option key={p} value={p}>
                            {CHECKLIST_PRIORITY_LABELS[p]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">Horizon</label>
                      <select
                        value={editHorizon}
                        onChange={(e) => setEditHorizon(e.target.value as PlanningHorizon)}
                        className="world-input w-full px-2.5 py-1.5 text-xs"
                      >
                        {(Object.keys(PLANNING_HORIZON_LABELS) as PlanningHorizon[]).map((h) => (
                          <option key={h} value={h}>
                            {PLANNING_HORIZON_LABELS[h]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">University (Optional)</label>
                      <input
                        type="text"
                        value={editUniversityName}
                        onChange={(e) => setEditUniversityName(e.target.value)}
                        placeholder="e.g. MIT, Toronto"
                        className="world-input w-full px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] world-text-soft mb-1">Evidence Required</label>
                      <input
                        type="text"
                        value={editEvidenceRequired}
                        onChange={(e) => setEditEvidenceRequired(e.target.value)}
                        placeholder="e.g. PDF uploaded"
                        className="world-input w-full px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] world-text-soft mb-1">Details / Notes</label>
                    <textarea
                      rows={3}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="world-input w-full px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="submit"
                      className="world-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingTask(false)}
                      className="world-btn-soft px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4 text-xs">
                  <div className="world-inset p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="world-text-muted">Scheduled Date</span>
                      <span className="font-mono font-medium world-text">
                        {formatReadableDate(selectedTask.activityDate)}
                        {selectedTask.startTime ? ` · ${selectedTask.startTime}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="world-text-muted">Task Type</span>
                      <span className="font-medium world-text">
                        {CALENDAR_EVENT_KIND_LABELS[resolveActivityKind(selectedTask)]}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="world-text-muted">Subject Category</span>
                      <span className="inline-flex items-center gap-1.5 font-medium world-text">
                        <span
                          className="w-2.5 h-2.5 rounded-xs"
                          style={{
                            backgroundColor:
                              catLookup.get(selectedTask.categoryId)?.color ?? '#8168A8',
                          }}
                        />
                        {catLookup.get(selectedTask.categoryId)?.shortLabel ??
                          selectedTask.categoryId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="world-text-muted">Duration</span>
                      <span className="font-mono tabular-nums world-text">
                        {selectedTask.durationMinutes
                          ? `${selectedTask.durationMinutes} min`
                          : 'Not specified'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="world-text-muted">Status &amp; XP</span>
                      <span
                        className="font-mono font-semibold"
                        style={{
                          color: isSubstantiatedCompletion(selectedTask.status)
                            ? 'var(--accent-sage)'
                            : 'var(--accent-earth)',
                        }}
                      >
                        {EVIDENCE_STATUS_LABELS[selectedTask.status]} ·{' '}
                        {getEffectiveActivityXp(selectedTask)} XP
                      </span>
                    </div>
                    {(selectedTask.priority || selectedTask.planningHorizon) && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="world-text-muted">Priority &amp; Horizon</span>
                        <span className="font-medium world-text">
                          {selectedTask.priority ? CHECKLIST_PRIORITY_LABELS[selectedTask.priority] : 'Medium'} ·{' '}
                          {selectedTask.planningHorizon ? PLANNING_HORIZON_LABELS[selectedTask.planningHorizon] : 'Weekly'}
                        </span>
                      </div>
                    )}
                    {selectedTask.targetUniversityName && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="world-text-muted">University</span>
                        <span className="font-medium world-text truncate">
                          {selectedTask.targetUniversityName}
                        </span>
                      </div>
                    )}
                    {selectedTask.evidenceRequired && (
                      <div className="flex items-start justify-between gap-2">
                        <span className="world-text-muted shrink-0">Evidence Needed</span>
                        <span className="text-right world-text">
                          {selectedTask.evidenceRequired}
                        </span>
                      </div>
                    )}
                  </div>

                  {selectedTask.description && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                        Task Notes
                      </div>
                      <p className="world-text-muted leading-relaxed">{selectedTask.description}</p>
                    </div>
                  )}

                  <div className="world-inset p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                      <Bell className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      Reminder
                    </div>
                    {selectedTask.reminderDate || selectedTask.reminderNote ? (
                      <div className="space-y-0.5">
                        {selectedTask.reminderDate && (
                          <div className="font-mono font-medium world-text">
                            Remind on: {selectedTask.reminderDate}
                          </div>
                        )}
                        {selectedTask.reminderNote && (
                          <p className="world-text-muted">{selectedTask.reminderNote}</p>
                        )}
                      </div>
                    ) : (
                      <p className="world-text-soft">
                        No reminder set. Click Edit / Reschedule below to add a reminder date and note.
                      </p>
                    )}
                  </div>

                  {/* Honest Completion Action — only after actually completing */}
                  {!isSubstantiatedCompletion(selectedTask.status) ? (
                    <div className="world-inset p-3.5 space-y-2.5 border border-[var(--accent-sage)]/30">
                      <div className="font-medium world-text">
                        Finished this task? Confirm actual completion
                      </div>
                      <input
                        type="text"
                        value={completionNote}
                        onChange={(e) => setCompletionNote(e.target.value)}
                        placeholder="Optional completion evidence or note..."
                        className="world-input w-full px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleConfirmComplete(selectedTask)}
                        className="world-btn-primary w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Actually Completed
                      </button>
                    </div>
                  ) : (
                    <div className="world-inset p-3 flex items-center justify-between gap-2">
                      <span className="text-[var(--accent-sage)] font-medium">
                        Verified completed learning
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRevertToPlanned(selectedTask)}
                        className="inline-flex items-center gap-1 text-[11px] world-text-muted hover:text-[var(--accent-primary)] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Revert to Planned
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditingTask(true)}
                      className="world-btn-soft flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit / Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(selectedTask)}
                      className="px-3 py-2 rounded-xl text-xs font-medium border border-rose-500/35 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="world-panel p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold world-text">
                <ListTodo className="w-4 h-4 text-[var(--accent-primary)]" />
                Task Inspector
              </div>
              <p className="text-xs world-text-muted leading-relaxed">
                Select any task from the Timeline, Daily, Weekly, Monthly, or Upcoming Deadlines views to inspect its details, set reminders, reschedule it, confirm completion, or delete it.
              </p>
            </div>
          )}

          {/* Selected Date & Quick Create Planned Task */}
          <div className="world-panel p-5 space-y-5">
            <div className="pb-3 border-b border-[var(--world-border)]">
              <div className="text-xs world-text-muted">Selected Date</div>
              <div className="text-lg font-mono font-semibold world-text">{selectedDate}</div>
              <div className="text-xs world-text-muted mt-1">
                Verified Focus Time:{' '}
                <span
                  className="font-mono tabular-nums font-medium"
                  style={{ color: 'var(--accent-sage)' }}
                >
                  {selectedDayVerifiedMins} min
                </span>{' '}
                · {selectedDayRecords.length} record{selectedDayRecords.length === 1 ? '' : 's'}
              </div>
            </div>

            {selectedDayJournals.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold uppercase tracking-wider world-text-soft">
                    Connected Journal ({selectedDayJournals.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateTo('journals_library', { journalViewMode: 'central' })}
                    className="text-[var(--accent-primary)] hover:underline font-medium cursor-pointer"
                  >
                    Open Journal
                  </button>
                </div>
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                  {selectedDayJournals.map((je) => (
                    <div
                      key={je.id}
                      className="world-inset p-2.5 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-medium world-text truncate">{je.title}</div>
                        <div className="text-[11px] world-text-muted truncate">
                          {je.relatedSubject || je.subject || je.section} ·{' '}
                          {EVIDENCE_STATUS_LABELS[je.status]}
                        </div>
                      </div>
                      <NotebookPen className="w-3.5 h-3.5 world-text-soft shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={handleQuickCreate}
              className="pt-3 border-t border-[var(--world-border)] space-y-3"
            >
              <div className="font-serif-display text-sm font-semibold world-text">
                Add Task or Deadline to Planner
              </div>
              <input
                type="text"
                required
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="e.g. MIT Early Action Deadline, Common App Draft 2, IELTS Mock..."
                className="world-input w-full px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">Target Date</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">Start Time</label>
                  <input
                    type="time"
                    value={quickTime}
                    onChange={(e) => setQuickTime(e.target.value)}
                    className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">Task Category</label>
                  <select
                    value={quickEventKind}
                    onChange={(e) => setQuickEventKind(e.target.value as CalendarEventKind)}
                    className="world-input w-full px-2.5 py-1.5 text-xs"
                  >
                    {(Object.keys(CALENDAR_EVENT_KIND_LABELS) as CalendarEventKind[]).map((k) => (
                      <option key={k} value={k}>
                        {CALENDAR_EVENT_KIND_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">Est. Minutes</label>
                  <input
                    type="number"
                    min={0}
                    value={quickMins}
                    onChange={(e) => setQuickMins(e.target.value)}
                    placeholder="Minutes"
                    className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] world-text-soft mb-0.5">
                  Subject Color (19-Item Matrix)
                </label>
                <select
                  value={quickCatId}
                  onChange={(e) => setQuickCatId(e.target.value)}
                  className="world-input w-full px-2.5 py-1.5 text-xs"
                >
                  {data.settings.matrixCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {String(c.order).padStart(2, '0')}. {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">
                    Reminder Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={quickReminderDate}
                    onChange={(e) => setQuickReminderDate(e.target.value)}
                    className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">Reminder Note</label>
                  <input
                    type="text"
                    value={quickReminderNote}
                    onChange={(e) => setQuickReminderNote(e.target.value)}
                    placeholder="Optional alert note"
                    className="world-input w-full px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">Priority</label>
                  <select
                    value={quickPriority}
                    onChange={(e) => setQuickPriority(e.target.value as ChecklistPriority)}
                    className="world-input w-full px-2.5 py-1.5 text-xs"
                  >
                    {(Object.keys(CHECKLIST_PRIORITY_LABELS) as ChecklistPriority[]).map((p) => (
                      <option key={p} value={p}>
                        {CHECKLIST_PRIORITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">Planning Horizon</label>
                  <select
                    value={quickHorizon}
                    onChange={(e) => setQuickHorizon(e.target.value as PlanningHorizon)}
                    className="world-input w-full px-2.5 py-1.5 text-xs"
                  >
                    {(Object.keys(PLANNING_HORIZON_LABELS) as PlanningHorizon[]).map((h) => (
                      <option key={h} value={h}>
                        {PLANNING_HORIZON_LABELS[h]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">University (Optional)</label>
                  <input
                    type="text"
                    value={quickUniversityName}
                    onChange={(e) => setQuickUniversityName(e.target.value)}
                    placeholder="e.g. MIT, ETH Zurich"
                    className="world-input w-full px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] world-text-soft mb-0.5">Evidence Required</label>
                  <input
                    type="text"
                    value={quickEvidenceRequired}
                    onChange={(e) => setQuickEvidenceRequired(e.target.value)}
                    placeholder="e.g. Draft PDF saved"
                    className="world-input w-full px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={quickDescription}
                onChange={(e) => setQuickDescription(e.target.value)}
                placeholder="Optional task details or checklist..."
                className="world-input w-full px-3 py-2 text-xs"
              />
              <p className="text-[11px] world-text-soft leading-relaxed">
                New tasks are saved as <strong>Planned (0 XP)</strong>. Open the task after you finish it to confirm actual completion.
              </p>
              <button
                type="submit"
                className="world-btn-primary w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Planned Task
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* Monthly Cubic Activity Tile Mosaic */}
      <section className="world-panel p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-base font-semibold world-text">
              Monthly Activity Tile Mosaic ·{' '}
              {anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h2>
            <p className="text-xs world-text-muted">
              Select any day cube to inspect its activities, category colors, and completion state
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] world-text-muted">
            <span className="inline-flex items-center gap-1">
              <Check className="w-3 h-3 text-[var(--accent-sage)]" /> Completed
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-[var(--accent-earth)]" /> Started
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleDashed className="w-3 h-3 text-[var(--accent-secondary)]" /> Planned
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-11 lg:grid-cols-16 gap-1.5">
          {activeMonthOnlyDays.map((cell) => {
            const items = activitiesByDate.get(cell.iso) ?? [];
            const completed = items.filter((a) => isSubstantiatedCompletion(a.status));
            const inProg = items.filter((a) => a.status === 'started' || a.status === 'attempted');
            const planned = items.filter((a) => a.status === 'planned');
            const mins = completed.reduce((s, a) => s + (a.durationMinutes ?? 0), 0);

            const tileState =
              completed.length > 0
                ? 'completed'
                : inProg.length > 0
                ? 'in_progress'
                : planned.length > 0
                ? 'planned'
                : 'empty';

            const leadRecord = completed[0] ?? inProg[0] ?? planned[0];
            const tileColor =
              (leadRecord ? catLookup.get(leadRecord.categoryId)?.color : null) ??
              effectiveTheme.colors.accentPrimary;

            const intensity: 0 | 1 | 2 | 3 | 4 =
              completed.length === 0
                ? 0
                : mins >= 180 || completed.length >= 4
                ? 4
                : mins >= 90 || completed.length >= 3
                ? 3
                : mins >= 30 || completed.length >= 2
                ? 2
                : 1;

            return (
              <ActivityTile
                key={cell.iso}
                size="sm"
                color={tileColor}
                state={tileState}
                intensity={intensity}
                topLabel={String(cell.dayNum)}
                bottomLabel={
                  mins > 0 ? `${mins}m` : completed.length > 0 ? `${completed.length}✓` : undefined
                }
                selected={selectedDate === cell.iso}
                ariaLabel={`${cell.iso}: ${completed.length} completed (${mins} min), ${inProg.length} in progress, ${planned.length} planned`}
                onClick={() => {
                  setSelectedDate(cell.iso);
                  if (mode === 'timeline') setMode('daily');
                }}
              />
            );
          })}
        </div>
      </section>

      {/* Connected Deadlines, Exams, Milestones & Realistic Next-Action Planner */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 world-panel p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Connected Deadlines &amp; Unfinished Tasks
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                Live synthesis from Planner tasks, University Explorer deadlines, Scholarship Radar, and Extracurricular milestones.
              </p>
            </div>
            <span className="font-mono text-xs world-text-soft tabular-nums shrink-0">
              {upcomingData.unfinishedTasks.length} unfinished ·{' '}
              {upcomingData.deadlinesAndEvents.length} tracked
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All Upcoming'],
                ['unfinished', 'Unfinished Tasks'],
                ['university_deadline', 'University Deadlines'],
                ['scholarship_deadline', 'Scholarships'],
                ['essay_document', 'Essays & Docs'],
                ['exam', 'Exams'],
                ['project_milestone', 'Milestones'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDeadlineFilter(key)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  deadlineFilter === key ? 'world-btn-primary' : 'world-btn-soft'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredUpcomingDeadlines.length === 0 ? (
            <div className="world-inset p-6 text-center text-xs world-text-muted">
              No upcoming deadlines or unfinished tasks in this category yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {filteredUpcomingDeadlines.slice(0, 20).map((item) => {
                const linkedAct =
                  item.targetSection === 'calendar' && item.targetEntityId
                    ? data.activities.find((a) => a.id === item.targetEntityId)
                    : undefined;
                return (
                  <div
                    key={item.id}
                    className="world-inset p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-semibold world-text">{item.title}</span>
                      </div>
                      <div className="world-text-muted text-[11px]">
                        {CALENDAR_EVENT_KIND_LABELS[item.kind]} · {item.subjectLabel} ·{' '}
                        {item.sourceLabel}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-xs font-medium world-text">{item.date}</div>
                        {item.daysUntil !== null && (
                          <div
                            className={`text-[11px] ${
                              item.daysUntil < 0
                                ? 'text-rose-600 dark:text-rose-300'
                                : item.daysUntil <= 7
                                ? 'text-amber-600 dark:text-amber-300'
                                : 'world-text-soft'
                            }`}
                          >
                            {item.daysUntil < 0
                              ? `${Math.abs(item.daysUntil)}d overdue`
                              : item.daysUntil === 0
                              ? 'Due today'
                              : `In ${item.daysUntil}d`}
                          </div>
                        )}
                      </div>
                      {linkedAct ? (
                        <button
                          type="button"
                          onClick={() => openTaskDetails(linkedAct)}
                          className="world-btn-soft px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                        >
                          Details
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigateTo(item.targetSection)}
                          className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                        >
                          Open
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="xl:col-span-5 world-panel p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Realistic Next-Action Planner
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                Grounded suggestions from unfinished tasks, approaching deadlines, weak assessment concepts, and your available time today.
              </p>
            </div>
            <CalendarClock className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-1" />
          </div>

          <div className="world-inset p-3.5 flex items-center justify-between gap-3 text-xs">
            <span className="font-medium world-text">Available Time Today</span>
            <div className="flex items-center gap-1.5">
              {[30, 45, 60, 90, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAvailableMinutes(m)}
                  className={`px-2 py-1 rounded-lg font-mono text-[11px] cursor-pointer ${
                    availableMinutes === m ? 'world-btn-primary' : 'world-btn-soft'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {realisticRecommendations.map((rec) => (
              <div key={rec.id} className="world-inset p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wider ${
                      rec.priority === 'Urgent'
                        ? 'text-rose-600 dark:text-rose-300'
                        : rec.priority === 'High'
                        ? 'text-amber-600 dark:text-amber-300'
                        : 'text-indigo-600 dark:text-indigo-300'
                    }`}
                  >
                    {rec.priority} · ~{rec.estimatedMinutes} min
                  </span>
                </div>
                <div className="font-semibold world-text">{rec.title}</div>
                <p className="world-text-muted leading-relaxed">{rec.rationale}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      const created = await saveActivity({
                        categoryId: rec.categoryId,
                        module: 'calendar',
                        recordType: 'study_session',
                        calendarEventKind: rec.eventKind,
                        title: rec.title,
                        description: `Planned from Realistic Next-Action Planner (${rec.rationale})`,
                        status: 'planned',
                        activityDate: selectedDate,
                        startTime: quickTime || undefined,
                        durationMinutes: rec.estimatedMinutes,
                        evidence: [],
                        sourceInfo: { originModule: 'calendar', sourceType: 'user_recorded' },
                      });
                      setSelectedTaskId(created.id);
                    }}
                    className="world-btn-soft px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                  >
                    Schedule on {selectedDate} (Planned)
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo(rec.targetSection)}
                    className="world-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                  >
                    {rec.actionLabel}
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
