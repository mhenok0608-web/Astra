import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  CircleDashed,
  Clock,
  Filter,
  Pin,
  RotateCcw,
  Save,
  Search,
  Sparkles,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  CHECKLIST_BUCKET_LABELS,
  CHECKLIST_CATEGORIES,
  CHECKLIST_PRIORITY_LABELS,
  CHECKLIST_STATUS_LABELS,
  CHECKLIST_STATUS_ORDER,
  IntelligentChecklistItem,
  PLANNING_HORIZON_LABELS,
} from '../engine/applicationChecklistEngine';
import {
  ActivityRecord,
  ChecklistBucket,
  ChecklistCategoryId,
  ChecklistPriority,
  ChecklistStatus,
  PlanningHorizon,
} from '../types/foundation';
import { isSubstantiatedCompletion } from '../engine/evidenceEngine';

type SortByAxis =
  | 'action_priority'
  | 'priority'
  | 'deadline'
  | 'subject'
  | 'university'
  | 'category'
  | 'status'
  | 'estimated_time'
  | 'evidence';

type GroupByAxis =
  | 'bucket'
  | 'category'
  | 'priority'
  | 'status'
  | 'subject'
  | 'university'
  | 'horizon';

type SourceFilter = 'all' | 'automatic' | 'custom';

interface UnifiedChecklistRow {
  id: string;
  isAutomatic: boolean;
  title: string;
  categoryId: string;
  categoryLabel: string;
  subject: string;
  universityName?: string;
  status: ChecklistStatus;
  bucket: ChecklistBucket;
  priority: ChecklistPriority;
  deadline?: string;
  estimatedMinutes: number | null;
  planningHorizon: PlanningHorizon;
  evidenceRequired: string;
  evidenceFound: string[];
  whyItMatters?: string;
  missingRequirementOrProblem?: string;
  pinned: boolean;
  customNote?: string;
  hasUserOverride: boolean;
  autoItem?: IntelligentChecklistItem;
  customActivity?: ActivityRecord;
}

function getStatusColor(status: ChecklistStatus): string {
  switch (status) {
    case 'verified':
    case 'completed_with_evidence':
      return 'var(--accent-sage)';
    case 'overdue':
      return '#DC2626';
    case 'in_progress':
    case 'attempted':
      return 'var(--accent-earth)';
    case 'planned':
      return 'var(--accent-primary)';
    case 'not_assessed':
    default:
      return 'var(--world-text-soft)';
  }
}

function priorityRank(p: ChecklistPriority): number {
  if (p === 'urgent') return 0;
  if (p === 'high') return 1;
  if (p === 'medium') return 2;
  return 3;
}

function mapActivityStatusToChecklistStatus(
  act: ActivityRecord,
  todayIso: string
): ChecklistStatus {
  if (act.status === 'verified' || act.status === 'mastered') return 'verified';
  if (isSubstantiatedCompletion(act.status)) return 'completed_with_evidence';
  if (act.status === 'started') return 'in_progress';
  if (act.status === 'attempted') return 'attempted';
  if (act.activityDate && act.activityDate < todayIso) return 'overdue';
  return 'planned';
}

function mapCustomBucket(status: ChecklistStatus, priority: ChecklistPriority): ChecklistBucket {
  if (status === 'verified' || status === 'completed_with_evidence') return 'done';
  if (status === 'overdue') return 'do_first';
  if (status === 'in_progress' || status === 'attempted') return 'underway';
  if (priority === 'urgent' || priority === 'high') return 'incomplete';
  return 'next_up';
}

interface IntelligentChecklistPanelProps {
  todayIso: string;
  onInspectCustomTask: (act: ActivityRecord) => void;
  onScheduleOnDate: (iso: string) => void;
}

export function IntelligentChecklistPanel({
  todayIso,
  onInspectCustomTask,
  onScheduleOnDate,
}: IntelligentChecklistPanelProps) {
  const {
    data,
    intelligentPlan,
    saveChecklistOverride,
    clearChecklistOverride,
    navigateTo,
    notify,
  } = useFoundation();

  const { stageInfo, items: autoItems } = intelligentPlan;

  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [horizonFilter, setHorizonFilter] = useState<'all' | PlanningHorizon>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ChecklistCategoryId | 'custom_task'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ChecklistStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | ChecklistPriority>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [universityFilter, setUniversityFilter] = useState<string>('all');
  const [evidenceSearch, setEvidenceSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortByAxis>('action_priority');
  const [groupBy, setGroupBy] = useState<GroupByAxis>('bucket');

  // Inline edit state for automatic checklist item overrides
  const [editingAutoId, setEditingAutoId] = useState<string | null>(null);
  const [draftDate, setDraftDate] = useState('');
  const [draftPriority, setDraftPriority] = useState<ChecklistPriority>('medium');
  const [draftHorizon, setDraftHorizon] = useState<PlanningHorizon>('weekly');
  const [draftNote, setDraftNote] = useState('');

  const catLookup = useMemo(
    () => new Map(data.settings.matrixCategories.map((c) => [c.id, c])),
    [data.settings.matrixCategories]
  );

  // Merge automatic intelligent checklist items + user-added Planner tasks (no loss of either!)
  const unifiedRows = useMemo<UnifiedChecklistRow[]>(() => {
    const rows: UnifiedChecklistRow[] = [];

    for (const item of autoItems) {
      rows.push({
        id: item.id,
        isAutomatic: true,
        title: item.title,
        categoryId: item.categoryId,
        categoryLabel: item.categoryLabel,
        subject: item.subject,
        universityName: item.universityName,
        status: item.status,
        bucket: item.bucket,
        priority: item.priority,
        deadline: item.deadline ?? item.scheduledDate,
        estimatedMinutes: item.estimatedMinutes,
        planningHorizon: item.planningHorizon,
        evidenceRequired: item.evidenceRequired,
        evidenceFound: item.evidenceFound,
        whyItMatters: item.whyItMatters,
        missingRequirementOrProblem: item.missingRequirementOrProblem,
        pinned: item.pinned,
        customNote: item.customNote,
        hasUserOverride: item.hasUserOverride,
        autoItem: item,
      });
    }

    // Include custom tasks created in the Planner (module === 'calendar' or user-tagged)
    const customActs = data.activities.filter(
      (a) => a.module === 'calendar' || Boolean(a.priority) || Boolean(a.planningHorizon) || Boolean(a.targetUniversityName)
    );
    for (const act of customActs) {
      const status = mapActivityStatusToChecklistStatus(act, todayIso);
      const priority: ChecklistPriority = act.priority ?? 'medium';
      const horizon: PlanningHorizon = act.planningHorizon ?? (act.activityDate === todayIso ? 'daily' : 'weekly');
      const catMeta = catLookup.get(act.categoryId);
      const evidenceFound = act.evidence.map((e) => e.summary);
      if (isSubstantiatedCompletion(act.status) && evidenceFound.length === 0) {
        evidenceFound.push(`Marked ${act.status} on ${act.activityDate}`);
      }
      rows.push({
        id: `custom_${act.id}`,
        isAutomatic: false,
        title: act.title,
        categoryId: 'custom_task',
        categoryLabel: catMeta ? `Custom · ${catMeta.shortLabel}` : 'Custom Planner Task',
        subject: act.subject || catMeta?.shortLabel || 'Custom Task',
        universityName: act.targetUniversityName || (act.relatedEntityType === 'university' ? act.relatedEntityLabel : undefined),
        status,
        bucket: mapCustomBucket(status, priority),
        priority,
        deadline: act.activityDate,
        estimatedMinutes: act.durationMinutes,
        planningHorizon: horizon,
        evidenceRequired:
          act.evidenceRequired?.trim() || 'Confirm actual completion in Planner with note or evidence.',
        evidenceFound,
        whyItMatters: act.description || undefined,
        pinned: false,
        hasUserOverride: false,
        customActivity: act,
      });
    }

    return rows;
  }, [autoItems, data.activities, todayIso, catLookup]);

  const availableSubjects = useMemo(
    () => Array.from(new Set(unifiedRows.map((r) => r.subject).filter(Boolean))).sort(),
    [unifiedRows]
  );

  const availableUniversities = useMemo(
    () => Array.from(new Set(unifiedRows.map((r) => r.universityName).filter((u): u is string => Boolean(u)))).sort(),
    [unifiedRows]
  );

  const liveCounts = useMemo(() => {
    const counts: Record<ChecklistStatus, number> = {
      planned: 0,
      attempted: 0,
      in_progress: 0,
      completed_with_evidence: 0,
      verified: 0,
      overdue: 0,
      not_assessed: 0,
    };
    for (const r of unifiedRows) counts[r.status] += 1;
    return counts;
  }, [unifiedRows]);

  const filteredAndSorted = useMemo(() => {
    const q = evidenceSearch.trim().toLowerCase();
    const list = unifiedRows.filter((row) => {
      if (sourceFilter === 'automatic' && !row.isAutomatic) return false;
      if (sourceFilter === 'custom' && row.isAutomatic) return false;
      if (horizonFilter !== 'all' && row.planningHorizon !== horizonFilter) return false;
      if (categoryFilter !== 'all' && row.categoryId !== categoryFilter) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && row.priority !== priorityFilter) return false;
      if (subjectFilter !== 'all' && row.subject !== subjectFilter) return false;
      if (universityFilter !== 'all' && row.universityName !== universityFilter) return false;
      if (q) {
        const hay = `${row.title} ${row.evidenceRequired} ${row.evidenceFound.join(' ')} ${row.categoryLabel} ${row.subject} ${row.universityName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      switch (sortBy) {
        case 'priority':
          return priorityRank(a.priority) - priorityRank(b.priority) || a.title.localeCompare(b.title);
        case 'deadline': {
          const da = a.deadline || '9999-12-31';
          const db = b.deadline || '9999-12-31';
          return da.localeCompare(db) || priorityRank(a.priority) - priorityRank(b.priority);
        }
        case 'subject':
          return a.subject.localeCompare(b.subject) || a.title.localeCompare(b.title);
        case 'university': {
          const ua = a.universityName || 'zzzz';
          const ub = b.universityName || 'zzzz';
          return ua.localeCompare(ub) || a.title.localeCompare(b.title);
        }
        case 'category':
          return a.categoryLabel.localeCompare(b.categoryLabel) || a.title.localeCompare(b.title);
        case 'status':
          return CHECKLIST_STATUS_ORDER.indexOf(a.status) - CHECKLIST_STATUS_ORDER.indexOf(b.status);
        case 'estimated_time': {
          const ma = a.estimatedMinutes ?? 99999;
          const mb = b.estimatedMinutes ?? 99999;
          return ma - mb || a.title.localeCompare(b.title);
        }
        case 'evidence':
          return a.evidenceRequired.localeCompare(b.evidenceRequired);
        case 'action_priority':
        default: {
          const bucketOrder: ChecklistBucket[] = ['do_first', 'underway', 'incomplete', 'next_up', 'done'];
          const bDiff = bucketOrder.indexOf(a.bucket) - bucketOrder.indexOf(b.bucket);
          if (bDiff !== 0) return bDiff;
          return priorityRank(a.priority) - priorityRank(b.priority);
        }
      }
    });

    return list;
  }, [
    unifiedRows,
    sourceFilter,
    horizonFilter,
    categoryFilter,
    statusFilter,
    priorityFilter,
    subjectFilter,
    universityFilter,
    evidenceSearch,
    sortBy,
  ]);

  const grouped = useMemo(() => {
    const groups = new Map<string, { label: string; rows: UnifiedChecklistRow[] }>();

    const keyFor = (row: UnifiedChecklistRow): { key: string; label: string } => {
      switch (groupBy) {
        case 'category':
          return { key: row.categoryId, label: row.categoryLabel };
        case 'priority':
          return { key: row.priority, label: `${CHECKLIST_PRIORITY_LABELS[row.priority]} Priority` };
        case 'status':
          return { key: row.status, label: CHECKLIST_STATUS_LABELS[row.status] };
        case 'subject':
          return { key: row.subject, label: row.subject };
        case 'university':
          return {
            key: row.universityName || '__general__',
            label: row.universityName || 'General / Non-University-Specific',
          };
        case 'horizon':
          return {
            key: row.planningHorizon,
            label: `${PLANNING_HORIZON_LABELS[row.planningHorizon]} Planning`,
          };
        case 'bucket':
        default:
          return { key: row.bucket, label: CHECKLIST_BUCKET_LABELS[row.bucket] };
      }
    };

    for (const row of filteredAndSorted) {
      const { key, label } = keyFor(row);
      const existing = groups.get(key);
      if (existing) existing.rows.push(row);
      else groups.set(key, { label, rows: [row] });
    }

    if (groupBy === 'bucket') {
      const order: ChecklistBucket[] = ['do_first', 'underway', 'incomplete', 'next_up', 'done'];
      return order.filter((k) => groups.has(k)).map((k) => ({ key: k, ...groups.get(k)! }));
    }
    if (groupBy === 'priority') {
      const order: ChecklistPriority[] = ['urgent', 'high', 'medium', 'low'];
      return order.filter((k) => groups.has(k)).map((k) => ({ key: k, ...groups.get(k)! }));
    }
    if (groupBy === 'status') {
      return CHECKLIST_STATUS_ORDER.filter((k) => groups.has(k)).map((k) => ({ key: k, ...groups.get(k)! }));
    }
    if (groupBy === 'horizon') {
      const order: PlanningHorizon[] = ['daily', 'weekly', 'long_term'];
      return order.filter((k) => groups.has(k)).map((k) => ({ key: k, ...groups.get(k)! }));
    }
    return Array.from(groups.entries()).map(([key, value]) => ({ key, ...value }));
  }, [filteredAndSorted, groupBy]);

  const openAutoEditor = (item: IntelligentChecklistItem) => {
    setEditingAutoId(item.id);
    setDraftDate(item.scheduledDate ?? '');
    setDraftPriority(item.priority);
    setDraftHorizon(item.planningHorizon);
    setDraftNote(item.customNote ?? '');
  };

  const handleSaveAutoOverride = async (item: IntelligentChecklistItem) => {
    await saveChecklistOverride(item.id, {
      scheduledDate: draftDate.trim() || undefined,
      priorityOverride: draftPriority,
      planningHorizon: draftHorizon,
      customNote: draftNote.trim() || undefined,
    });
    if (draftDate.trim()) {
      onScheduleOnDate(draftDate.trim());
    }
    setEditingAutoId(null);
    notify({
      kind: 'success',
      title: 'Checklist Preferences Saved',
      detail: draftDate.trim()
        ? `"${item.title}" scheduled for ${draftDate.trim()} (stays Planned until real evidence exists).`
        : `Updated priority/horizon for "${item.title}".`,
    });
  };

  const handleTogglePin = async (item: IntelligentChecklistItem) => {
    await saveChecklistOverride(item.id, { pinned: !item.pinned });
    notify({
      kind: 'info',
      title: item.pinned ? 'Unpinned from Next Best Step' : 'Pinned as Next Best Step',
      detail: item.title,
    });
  };

  const handleResetAutoOverride = async (item: IntelligentChecklistItem) => {
    await clearChecklistOverride(item.id);
    if (editingAutoId === item.id) setEditingAutoId(null);
    notify({
      kind: 'info',
      title: 'Automatic Defaults Restored',
      detail: `Manual overrides cleared for "${item.title}". Real evidence is preserved.`,
    });
  };

  const clearAllFilters = () => {
    setSourceFilter('all');
    setHorizonFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
    setPriorityFilter('all');
    setSubjectFilter('all');
    setUniversityFilter('all');
    setEvidenceSearch('');
  };

  const hasActiveFilters =
    sourceFilter !== 'all' ||
    horizonFilter !== 'all' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    subjectFilter !== 'all' ||
    universityFilter !== 'all' ||
    evidenceSearch.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Live Stage Summary + 7 Transparent Status Counts */}
      <div className="world-inset p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider world-text-soft">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Live Stage:
              </span>
              <span className="font-semibold world-text">{stageInfo.label}</span>
              <span aria-hidden="true" className="world-text-soft">·</span>
              <span className="font-mono tabular-nums world-text-muted">
                {autoItems.length} automatic items · {unifiedRows.length - autoItems.length} custom planner task(s)
              </span>
            </div>
            <p className="text-xs world-text-muted leading-relaxed">{stageInfo.summary}</p>
          </div>
          <div className="text-[11px] world-text-soft whitespace-nowrap shrink-0 font-mono tabular-nums">
            {liveCounts.verified + liveCounts.completed_with_evidence} of {unifiedRows.length} completed with evidence
          </div>
        </div>

        {/* 7 Exact Status Counts — Click to filter! */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 border-t border-[var(--world-border)] text-[11px]">
          {CHECKLIST_STATUS_ORDER.map((s) => {
            const active = statusFilter === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(active ? 'all' : s)}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                  active ? 'world-btn-primary' : 'hover:bg-[var(--world-panel-hover)] world-text-muted'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: active ? 'currentColor' : getStatusColor(s) }}
                />
                <span>{CHECKLIST_STATUS_LABELS[s]}:</span>
                <span className="font-mono tabular-nums font-medium">
                  {liveCounts[s]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Planning Horizon Tabs (Daily / Weekly / Long-term) + Source Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'daily', 'weekly', 'long_term'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizonFilter(h)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                horizonFilter === h ? 'world-btn-primary' : 'world-btn-soft'
              }`}
            >
              {h === 'all' ? 'All Horizons' : PLANNING_HORIZON_LABELS[h]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'All Items'],
              ['automatic', 'Auto Checklist'],
              ['custom', 'My Custom Tasks'],
            ] as const
          ).map(([src, label]) => (
            <button
              key={src}
              type="button"
              onClick={() => setSourceFilter(src)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                sourceFilter === src ? 'world-btn-primary' : 'world-btn-soft'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Organization Controls: Filter, Sort, Group across ALL 8 Required Axes */}
      <div className="world-inset p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium world-text">
            <Filter className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            Organize by Priority, Deadline, Subject, University, Category, Status, Time &amp; Evidence
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[11px] font-medium hover:underline cursor-pointer"
              style={{ color: 'var(--accent-primary)' }}
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 world-text-soft absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={evidenceSearch}
              onChange={(e) => setEvidenceSearch(e.target.value)}
              placeholder="Search task or evidence required..."
              className="world-input w-full pl-8 pr-2.5 py-1.5 text-xs"
            />
          </div>

          <select
            aria-label="Filter by Category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
            className="world-input w-full px-2.5 py-1.5 text-xs"
          >
            <option value="all">Category: All (13 + Custom)</option>
            {CHECKLIST_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
            <option value="custom_task">My Custom Planner Tasks</option>
          </select>

          <select
            aria-label="Filter by Priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
            className="world-input w-full px-2.5 py-1.5 text-xs"
          >
            <option value="all">Priority: All</option>
            {(Object.keys(CHECKLIST_PRIORITY_LABELS) as ChecklistPriority[]).map((p) => (
              <option key={p} value={p}>
                Priority: {CHECKLIST_PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="world-input w-full px-2.5 py-1.5 text-xs"
          >
            <option value="all">Subject: All</option>
            {availableSubjects.map((subj) => (
              <option key={subj} value={subj}>
                Subject: {subj}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by University"
            value={universityFilter}
            onChange={(e) => setUniversityFilter(e.target.value)}
            className="world-input w-full px-2.5 py-1.5 text-xs"
          >
            <option value="all">University: All</option>
            {availableUniversities.map((uni) => (
              <option key={uni} value={uni}>
                {uni}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="world-input w-full px-2.5 py-1.5 text-xs"
          >
            <option value="all">Status: All (7)</option>
            {CHECKLIST_STATUS_ORDER.map((st) => (
              <option key={st} value={st}>
                Status: {CHECKLIST_STATUS_LABELS[st]}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortByAxis)}
            className="world-input w-full px-2.5 py-1.5 text-xs"
          >
            <option value="action_priority">Sort: Action Stage &amp; Priority</option>
            <option value="priority">Sort: Priority</option>
            <option value="deadline">Sort: Deadline / Date</option>
            <option value="subject">Sort: Subject</option>
            <option value="university">Sort: University</option>
            <option value="category">Sort: Category</option>
            <option value="status">Sort: Current Status</option>
            <option value="estimated_time">Sort: Estimated Time</option>
            <option value="evidence">Sort: Evidence Required</option>
          </select>

          <select
            aria-label="Group by"
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as GroupByAxis)}
            className="world-input w-full px-2.5 py-1.5 text-xs"
          >
            <option value="bucket">Group: Do First / Underway / Next</option>
            <option value="category">Group: Category (13)</option>
            <option value="priority">Group: Priority</option>
            <option value="status">Group: Status (7)</option>
            <option value="subject">Group: Subject</option>
            <option value="university">Group: University</option>
            <option value="horizon">Group: Daily / Weekly / Long-term</option>
          </select>
        </div>
      </div>

      {/* Grouped Checklist Rows */}
      {grouped.length === 0 ? (
        <div className="world-inset p-6 text-center space-y-2">
          <div className="text-sm font-medium world-text">No checklist items match your current filters</div>
          <p className="text-xs world-text-muted">
            Adjust filters above or add a custom task using the Planner form on the right.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <div key={group.key} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--world-border)]">
                <h3 className="font-serif-display text-sm font-semibold world-text">
                  {group.label}
                </h3>
                <span className="font-mono tabular-nums text-[11px] world-text-soft">
                  {group.rows.length} item{group.rows.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="space-y-2.5">
                {group.rows.map((row) => {
                  const isDone =
                    row.status === 'completed_with_evidence' || row.status === 'verified';
                  const isEditingThis = Boolean(row.autoItem && editingAutoId === row.autoItem.id);
                  const statusColor = getStatusColor(row.status);

                  return (
                    <div
                      key={row.id}
                      className="world-inset p-4 space-y-3 transition-colors"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          {isDone ? (
                            <CheckCircle2
                              className="w-4 h-4 mt-0.5 shrink-0"
                              style={{ color: statusColor }}
                            />
                          ) : (
                            <CircleDashed
                              className="w-4 h-4 mt-0.5 shrink-0"
                              style={{ color: statusColor }}
                            />
                          )}
                          <div className="min-w-0 space-y-1 flex-1">
                            {/* Zero-pill unboxed metadata line */}
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                              <span
                                className="font-semibold"
                                style={{ color: statusColor }}
                              >
                                {CHECKLIST_STATUS_LABELS[row.status]}
                              </span>
                              <span aria-hidden="true" className="world-text-soft">·</span>
                              <span className="world-text-muted">
                                {row.isAutomatic ? 'Auto Checklist' : 'Custom Task'}
                              </span>
                              <span aria-hidden="true" className="world-text-soft">·</span>
                              <span className="world-text-muted">{row.categoryLabel}</span>
                              <span aria-hidden="true" className="world-text-soft">·</span>
                              <span className="world-text-muted">
                                {CHECKLIST_PRIORITY_LABELS[row.priority]}
                              </span>
                              <span aria-hidden="true" className="world-text-soft">·</span>
                              <span className="world-text-soft">
                                {PLANNING_HORIZON_LABELS[row.planningHorizon]}
                              </span>
                              {row.universityName && (
                                <>
                                  <span aria-hidden="true" className="world-text-soft">·</span>
                                  <span className="font-medium world-text">{row.universityName}</span>
                                </>
                              )}
                              {row.deadline && (
                                <>
                                  <span aria-hidden="true" className="world-text-soft">·</span>
                                  <span className="font-mono tabular-nums world-text-muted">
                                    {row.deadline}
                                  </span>
                                </>
                              )}
                              {row.pinned && (
                                <>
                                  <span aria-hidden="true" className="world-text-soft">·</span>
                                  <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--accent-primary)' }}>
                                    <Pin className="w-3 h-3" />
                                    Pinned
                                  </span>
                                </>
                              )}
                            </div>

                            <div className="text-sm font-medium world-text leading-snug">
                              {row.title}
                            </div>

                            <div className="text-xs world-text-muted space-y-1 pt-0.5">
                              <div>
                                <span className="font-medium world-text-soft">Evidence required: </span>
                                {row.evidenceRequired}
                              </div>
                              {row.evidenceFound.length > 0 && (
                                <div style={{ color: isDone ? 'var(--accent-sage)' : 'var(--world-text-muted)' }}>
                                  <span className="font-medium">Recorded evidence: </span>
                                  {row.evidenceFound.join(' · ')}
                                </div>
                              )}
                              {row.missingRequirementOrProblem && !isDone && (
                                <div className="world-text-soft">
                                  {row.missingRequirementOrProblem}
                                </div>
                              )}
                              {row.customNote && (
                                <div className="italic world-text-soft">
                                  Note: {row.customNote}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions Column */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums world-text-soft whitespace-nowrap">
                            <Clock className="w-3 h-3" />
                            {row.estimatedMinutes !== null ? `~${row.estimatedMinutes}m` : 'Unestimated'}
                          </span>

                          {row.autoItem ? (
                            <>
                              {!isDone && (
                                <button
                                  type="button"
                                  onClick={() => handleTogglePin(row.autoItem!)}
                                  className="world-btn-soft p-1.5 rounded-lg cursor-pointer"
                                  title={row.pinned ? 'Unpin from Next Best Step' : 'Pin as Next Best Step'}
                                  aria-label={row.pinned ? 'Unpin from Next Best Step' : 'Pin as Next Best Step'}
                                >
                                  <Pin className="w-3.5 h-3.5" style={{ color: row.pinned ? 'var(--accent-primary)' : undefined }} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  isEditingThis ? setEditingAutoId(null) : openAutoEditor(row.autoItem!)
                                }
                                className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                                {row.deadline ? 'Reschedule' : 'Plan'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  navigateTo(row.autoItem!.targetSection, row.autoItem!.targetIntent)
                                }
                                className="world-btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {row.autoItem.actionLabel}
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </>
                          ) : row.customActivity ? (
                            <button
                              type="button"
                              onClick={() => onInspectCustomTask(row.customActivity!)}
                              className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Inspect in Planner
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ) : null}
                        </div>
                      </div>

                      {/* Inline Override Editor for Automatic Checklist Items */}
                      {isEditingThis && row.autoItem && (
                        <div className="pt-3 border-t border-[var(--world-border)] space-y-2.5 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className="block text-[10px] world-text-soft mb-0.5">
                                Schedule Date (stays Planned until evidence exists)
                              </label>
                              <input
                                type="date"
                                value={draftDate}
                                onChange={(e) => setDraftDate(e.target.value)}
                                className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] world-text-soft mb-0.5">
                                Priority Override
                              </label>
                              <select
                                value={draftPriority}
                                onChange={(e) => setDraftPriority(e.target.value as ChecklistPriority)}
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
                              <label className="block text-[10px] world-text-soft mb-0.5">
                                Planning Horizon
                              </label>
                              <select
                                value={draftHorizon}
                                onChange={(e) => setDraftHorizon(e.target.value as PlanningHorizon)}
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
                          <div>
                            <label className="block text-[10px] world-text-soft mb-0.5">
                              Personal Note
                            </label>
                            <input
                              type="text"
                              value={draftNote}
                              onChange={(e) => setDraftNote(e.target.value)}
                              placeholder="Optional context, link, or reminder for this step..."
                              className="world-input w-full px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveAutoOverride(row.autoItem!)}
                                className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                              >
                                <Save className="w-3.5 h-3.5" />
                                Save Plan
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingAutoId(null)}
                                className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                            {row.hasUserOverride && (
                              <button
                                type="button"
                                onClick={() => handleResetAutoOverride(row.autoItem!)}
                                className="inline-flex items-center gap-1 text-[11px] world-text-soft hover:text-[var(--accent-primary)] cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Reset Override
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
