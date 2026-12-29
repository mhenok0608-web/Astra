import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  CircleDashed,
  Clock,
  Edit3,
  Plus,
  Search,
  Timer,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  ActivityRecord,
  EVIDENCE_STATUS_LABELS,
  EvidenceStatus,
} from '../types/foundation';
import {
  computeStudyTimeSummary,
  isSubstantiatedCompletion,
} from '../engine/evidenceEngine';
import { createId } from '../db/indexedDb';
import { EnvironmentHero, EmptySanctuary } from './DesignSystem';
import {
  ActivityHeatmapCard,
  MultidimensionalRadarCard,
  SubjectFocusDonutCard,
  WeeklyActivityBarsCard,
} from './AnalyticsVisualizations';
import { ActivityTileDetailDrawer } from './ActivityTile';

function formatHoursMinutes(minutes: number): string {
  if (minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function parseTimeRangeMinutes(startHm: string, endHm: string): number | null {
  if (!startHm || !endHm) return null;
  const [sh, sm] = startHm.split(':').map(Number);
  const [eh, em] = endHm.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return null;
  const startTotal = sh * 60 + sm;
  const endTotal = eh * 60 + em;
  const diff = endTotal >= startTotal ? endTotal - startTotal : 1440 - startTotal + endTotal;
  return diff > 0 && diff <= 720 ? diff : null;
}

function extractTimeHm(isoOrHm?: string): string {
  if (!isoOrHm) return '';
  if (/^\d{2}:\d{2}$/.test(isoOrHm)) return isoOrHm;
  const d = new Date(isoOrHm);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

interface RelatedItemOption {
  key: string;
  entityType: NonNullable<ActivityRecord['relatedEntityType']>;
  entityId: string;
  label: string;
  group: string;
}

export function LearningHoursAnalyticsView() {
  const {
    data,
    navigateTo,
    saveActivity,
    updateActivityStatus,
    deleteActivity,
    updateMatrixCategory,
    requestConfirm,
    notify,
  } = useFoundation();

  const todayIso = new Date().toISOString().slice(0, 10);

  const summary = useMemo(
    () => computeStudyTimeSummary(data.activities, data.settings.matrixCategories),
    [data.activities, data.settings.matrixCategories]
  );

  // Build list of real connected items (Essays, Universities, Extracurriculars, Prep Courses)
  const relatedOptions = useMemo<RelatedItemOption[]>(() => {
    const opts: RelatedItemOption[] = [];
    for (const e of data.essays.filter((x) => !x.isTrashed)) {
      opts.push({
        key: `essay:${e.id}`,
        entityType: 'essay',
        entityId: e.id,
        label: `Essay: ${e.title}`,
        group: 'Essays',
      });
    }
    for (const u of data.universities) {
      opts.push({
        key: `university:${u.id}`,
        entityType: 'university',
        entityId: u.id,
        label: `University: ${u.name}`,
        group: 'Universities',
      });
    }
    for (const ec of data.extracurriculars) {
      opts.push({
        key: `extracurricular:${ec.id}`,
        entityType: 'extracurricular',
        entityId: ec.id,
        label: `Activity/Project: ${ec.title}`,
        group: 'Projects & Extracurriculars',
      });
    }
    for (const opp of data.opportunities) {
      opts.push({
        key: `opportunity:${opp.id}`,
        entityType: 'opportunity',
        entityId: opp.id,
        label: `Scholarship/Opp: ${opp.title}`,
        group: 'Opportunities',
      });
    }
    return opts;
  }, [data.essays, data.universities, data.extracurriculars, data.opportunities]);

  // Manual recorder & inline correction editor state
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ActivityRecord | null>(null);
  const [categoryId, setCategoryId] = useState<string>('m01');
  const [title, setTitle] = useState('');
  const [subjectTopic, setSubjectTopic] = useState('');
  const [sessionDate, setSessionDate] = useState(todayIso);
  const [startHm, setStartHm] = useState('09:00');
  const [endHm, setEndHm] = useState('09:45');
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [status, setStatus] = useState<EvidenceStatus>('completed');
  const [relatedKey, setRelatedKey] = useState<string>('');
  const [notesOutcome, setNotesOutcome] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');

  // Inspection drawers & history filters
  const [inspectedMonthKey, setInspectedMonthKey] = useState<string | null>(null);
  const [inspectedSubjectId, setInspectedSubjectId] = useState<string | null>(null);
  const [inspectedWeekBucket, setInspectedWeekBucket] = useState<'current' | 'previous' | null>(null);
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyCategoryFilter, setHistoryCategoryFilter] = useState('all');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<
    'all' | 'completed' | 'in_progress' | 'planned'
  >('all');
  const [showAllSubjects, setShowAllSubjects] = useState(false);

  const selectedFormCategory =
    data.settings.matrixCategories.find((c) => c.id === categoryId) ??
    data.settings.matrixCategories[0];

  const resetForm = () => {
    setEditingRecord(null);
    setCategoryId('m01');
    setTitle('');
    setSubjectTopic('');
    setSessionDate(todayIso);
    setStartHm('09:00');
    setEndHm('09:45');
    setDurationMinutes(45);
    setStatus('completed');
    setRelatedKey('');
    setNotesOutcome('');
    setCorrectionReason('');
  };

  const openNewSessionForm = (prefillCategoryId?: string) => {
    resetForm();
    if (prefillCategoryId) setCategoryId(prefillCategoryId);
    setShowForm(true);
  };

  const openEditSessionForm = (rec: ActivityRecord) => {
    setEditingRecord(rec);
    setCategoryId(rec.categoryId);
    setTitle(rec.title);
    setSubjectTopic(rec.subject ?? '');
    setSessionDate(rec.activityDate);
    setStartHm(extractTimeHm(rec.startTime) || '09:00');
    setEndHm(extractTimeHm(rec.endTime) || '09:45');
    setDurationMinutes(rec.durationMinutes ?? 30);
    setStatus(rec.status);
    setRelatedKey(
      rec.relatedEntityType && rec.relatedEntityId
        ? `${rec.relatedEntityType}:${rec.relatedEntityId}`
        : ''
    );
    setNotesOutcome(rec.learningOutcome ?? rec.description ?? '');
    setCorrectionReason('');
    setShowForm(true);
  };

  const handleTimeChange = (nextStart: string, nextEnd: string) => {
    setStartHm(nextStart);
    setEndHm(nextEnd);
    const computed = parseTimeRangeMinutes(nextStart, nextEnd);
    if (computed !== null) {
      setDurationMinutes(computed);
    }
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeTitle =
      title.trim() ||
      `${selectedFormCategory?.shortLabel ?? 'Study'}${subjectTopic.trim() ? `: ${subjectTopic.trim()}` : ' Session'}`;
    const safeDuration = Math.max(0, Math.min(720, Math.round(Number(durationMinutes) || 0)));

    if (isSubstantiatedCompletion(status) && safeDuration <= 0) {
      notify({
        kind: 'warning',
        title: 'Enter genuine study duration',
        detail: 'Completed study sessions must record at least 1 minute of real duration.',
      });
      return;
    }

    const matchedRelated = relatedOptions.find((o) => o.key === relatedKey);
    const startIso = startHm ? `${sessionDate}T${startHm}:00` : undefined;
    const endIso = endHm ? `${sessionDate}T${endHm}:00` : undefined;
    const nowIso = new Date().toISOString();

    const baseEvidence = editingRecord ? editingRecord.evidence : [];
    const nextEvidence = notesOutcome.trim()
      ? [
          ...baseEvidence,
          {
            id: createId('ev'),
            type: 'note' as const,
            summary: notesOutcome.trim(),
            createdAt: nowIso,
            verifiedAt: status === 'verified' ? nowIso : undefined,
          },
        ]
      : baseEvidence;

    const historyMsg = editingRecord
      ? correctionReason.trim()
        ? `Corrected study session: ${correctionReason.trim()}`
        : `Edited study session details (${safeDuration} min · ${status}).`
      : `Manually recorded ${status} study session (${safeDuration} min) in My 12 Learning Hours.`;

    await saveActivity(
      {
        id: editingRecord?.id,
        dedupeKey: editingRecord?.dedupeKey,
        categoryId,
        module: editingRecord?.module ?? 'focus',
        recordType: editingRecord?.recordType ?? 'study_session',
        title: safeTitle,
        description:
          notesOutcome.trim() ||
          `${safeDuration} min ${EVIDENCE_STATUS_LABELS[status].toLowerCase()} study session.`,
        learningOutcome: notesOutcome.trim() || undefined,
        status,
        activityDate: sessionDate,
        startTime: startIso,
        endTime: endIso,
        durationMinutes: safeDuration > 0 ? safeDuration : null,
        subject: subjectTopic.trim() || selectedFormCategory?.shortLabel,
        relatedEntityType: matchedRelated?.entityType,
        relatedEntityId: matchedRelated?.entityId,
        relatedEntityLabel: matchedRelated?.label,
        evidence: nextEvidence,
        assessment: editingRecord?.assessment,
        sourceInfo: editingRecord?.sourceInfo ?? {
          originModule: 'analytics',
          sourceType: 'user_recorded',
        },
      },
      historyMsg
    );

    resetForm();
    setShowForm(false);
  };

  // Filtered session history (all time-based or study/focus records, newest first)
  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    return data.activities
      .filter((a) => {
        if (historyCategoryFilter !== 'all' && a.categoryId !== historyCategoryFilter) return false;
        if (historyStatusFilter === 'completed' && !isSubstantiatedCompletion(a.status))
          return false;
        if (
          historyStatusFilter === 'in_progress' &&
          a.status !== 'started' &&
          a.status !== 'attempted'
        )
          return false;
        if (historyStatusFilter === 'planned' && a.status !== 'planned') return false;
        if (!q) return true;
        const cat = data.settings.matrixCategories.find((c) => c.id === a.categoryId);
        return (
          a.title.toLowerCase().includes(q) ||
          (a.subject ?? '').toLowerCase().includes(q) ||
          (a.description ?? '').toLowerCase().includes(q) ||
          (a.relatedEntityLabel ?? '').toLowerCase().includes(q) ||
          (cat?.label.toLowerCase().includes(q) ?? false) ||
          a.activityDate.includes(q)
        );
      })
      .sort((a, b) => {
        const d = b.activityDate.localeCompare(a.activityDate);
        return d !== 0 ? d : b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [
    data.activities,
    data.settings.matrixCategories,
    historyQuery,
    historyCategoryFilter,
    historyStatusFilter,
  ]);

  // Inspected month / subject / week records
  const inspectedMonth = inspectedMonthKey
    ? summary.monthlyHistory.find((m) => m.monthKey === inspectedMonthKey) ?? null
    : null;
  const inspectedMonthRecords = useMemo(() => {
    if (!inspectedMonth) return [];
    const set = new Set(inspectedMonth.recordIds);
    return data.activities.filter((a) => set.has(a.id));
  }, [inspectedMonth, data.activities]);

  const inspectedSubject = inspectedSubjectId
    ? summary.subjectBreakdown.find((s) => s.categoryId === inspectedSubjectId) ?? null
    : null;
  const inspectedSubjectRecords = useMemo(() => {
    if (!inspectedSubject) return [];
    return data.activities.filter((a) => a.categoryId === inspectedSubject.categoryId);
  }, [inspectedSubject, data.activities]);

  const inspectedWeekRecords = useMemo(() => {
    if (!inspectedWeekBucket) return [];
    const ids =
      inspectedWeekBucket === 'current'
        ? summary.weekComparison.currentRecordIds
        : summary.weekComparison.previousRecordIds;
    const set = new Set(ids);
    return data.activities.filter((a) => set.has(a.id));
  }, [inspectedWeekBucket, summary.weekComparison, data.activities]);

  const maxMonthlyMins = Math.max(
    60,
    ...summary.monthlyHistory.map((m) => m.completedMinutes)
  );

  const visibleSubjects = useMemo(() => {
    if (showAllSubjects) return summary.subjectBreakdown;
    const active = summary.subjectBreakdown.filter(
      (s) => s.completedMinutes > 0 || s.plannedCount > 0 || s.inProgressCount > 0
    );
    return active.length > 0 ? active : summary.subjectBreakdown.slice(0, 8);
  }, [summary.subjectBreakdown, showAllSubjects]);

  return (
    <div className="space-y-8">
      <EnvironmentHero
        environment="laboratory"
        kicker="My 12 Learning Hours · Real Study-Time Analytics"
        title="Study-Time Intelligence & Session History"
        description="Every chart, percentage, daily average, and historical trend below is calculated strictly from your completed and verified study sessions. Planned or started sessions never inflate your study hours."
        actions={
          <>
            <button
              type="button"
              onClick={() => openNewSessionForm()}
              className="world-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Record Study Session
            </button>
            <button
              type="button"
              onClick={() => navigateTo('focus_matrix', { focusAnchor: 'timer' })}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-[#FAF5EE]/15 hover:bg-[#FAF5EE]/24 text-[#FAF6EE] border border-white/25 backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Timer className="w-4 h-4" />
              Open Focus World
            </button>
            <button
              type="button"
              onClick={() => navigateTo('calendar')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-[#FAF5EE]/12 hover:bg-[#FAF5EE]/20 text-[#FAF6EE] border border-white/25 backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              Activity Calendar
            </button>
            <button
              type="button"
              onClick={() => navigateTo('overview')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-xl bg-[#FAF5EE]/10 hover:bg-[#FAF5EE]/18 text-[#FAF6EE] border border-white/20 backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home Hub
            </button>
          </>
        }
      />

      {/* 1. Core KPI Strip: Total Study Time, Average / Day, Week-over-Week Comparison, Today's 12h Scale */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="world-panel p-5 space-y-2">
          <div className="text-xs font-medium world-text-muted">Total Verified Study Time</div>
          <div className="text-2xl font-mono font-semibold tabular-nums world-text">
            {summary.hasData ? `${summary.totalCompletedHours} hrs` : 'No data yet'}
          </div>
          <div className="text-xs world-text-soft font-mono tabular-nums">
            {summary.hasData
              ? `${formatHoursMinutes(summary.totalCompletedMinutes)} · ${summary.completedSessionCount} completed session(s)`
              : 'Log or complete a focus session to begin'}
          </div>
        </div>

        <div className="world-panel p-5 space-y-2">
          <div className="text-xs font-medium world-text-muted">Average Study Time / Day</div>
          <div
            className="text-2xl font-mono font-semibold tabular-nums"
            style={{ color: 'var(--accent-secondary)' }}
          >
            {summary.avgMinutesPerActiveDay !== null
              ? `${formatHoursMinutes(Math.round(summary.avgMinutesPerActiveDay))} / active day`
              : 'No data yet'}
          </div>
          <div className="text-xs world-text-soft font-mono tabular-nums">
            {summary.avgMinutesPerDayLast7 !== null
              ? `7d avg: ${summary.avgMinutesPerDayLast7}m/day · ${summary.activeDayCount} active day(s)`
              : 'Computed strictly from verified days'}
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setInspectedWeekBucket(inspectedWeekBucket === 'current' ? null : 'current')
          }
          className="text-left world-panel world-panel-interactive p-5 space-y-2 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium world-text-muted">
            <span>Last 7 Days vs. Prior 7 Days</span>
            {summary.weekComparison.deltaMinutes !== 0 &&
              (summary.weekComparison.deltaMinutes > 0 ? (
                <TrendingUp className="w-4 h-4 text-[var(--accent-sage)]" />
              ) : (
                <TrendingDown className="w-4 h-4 text-[var(--accent-earth)]" />
              ))}
          </div>
          <div className="text-2xl font-mono font-semibold tabular-nums world-text">
            {summary.weekComparison.currentWeekMinutes > 0
              ? formatHoursMinutes(summary.weekComparison.currentWeekMinutes)
              : 'No data yet'}
          </div>
          <div className="text-xs world-text-soft font-mono tabular-nums">
            Prior 7d: {formatHoursMinutes(summary.weekComparison.previousWeekMinutes)}
            {summary.weekComparison.deltaMinutes !== 0
              ? ` · ${summary.weekComparison.deltaMinutes > 0 ? '+' : ''}${summary.weekComparison.deltaMinutes}m`
              : ''}
            {summary.weekComparison.deltaPct !== null
              ? ` (${summary.weekComparison.deltaPct > 0 ? '+' : ''}${summary.weekComparison.deltaPct}%)`
              : ''}
          </div>
        </button>

        <div className="world-panel p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium world-text-muted">
            <span>Today Toward 12-Hour Scale</span>
            <span className="font-mono tabular-nums">{summary.todayTargetPct}%</span>
          </div>
          <div
            className="text-2xl font-mono font-semibold tabular-nums"
            style={{ color: 'var(--accent-primary)' }}
          >
            {summary.todayCompletedMinutes > 0
              ? `${formatHoursMinutes(summary.todayCompletedMinutes)} / 12h`
              : '0m / 12h'}
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--world-surface-soft)] overflow-hidden border border-[var(--world-border)]">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{
                width: `${summary.todayTargetPct}%`,
                backgroundColor: 'var(--accent-primary)',
              }}
            />
          </div>
          <div className="text-[11px] world-text-soft">
            {summary.plannedSessionCount} planned · {summary.inProgressSessionCount} started (0m counted)
          </div>
        </div>
      </section>

      {inspectedWeekBucket && (
        <ActivityTileDetailDrawer
          heading={
            inspectedWeekBucket === 'current'
              ? `Last 7 Days Sessions (${summary.weekComparison.currentRangeLabel})`
              : `Prior 7 Days Sessions (${summary.weekComparison.previousRangeLabel})`
          }
          subtitle={`${inspectedWeekRecords.length} verified study record(s)`}
          records={inspectedWeekRecords}
          categories={data.settings.matrixCategories}
          onClose={() => setInspectedWeekBucket(null)}
          onStatusChange={(id, st) => updateActivityStatus(id, st)}
        />
      )}

      {/* 2. Manual Study Session Recorder & Existing Entry Correction Form */}
      {showForm && (
        <section className="world-panel p-6 space-y-5 border-[var(--accent-primary)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                {editingRecord ? 'Edit / Correct Study Session' : 'Record Genuine Study Session'}
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                {editingRecord
                  ? 'Corrections are saved with an immutable change-history entry and immediately recalculate all charts and XP.'
                  : 'Only Completed or Verified sessions add to your study-time totals. Planned and Started entries remain separate.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="p-1.5 rounded-lg world-text-muted hover:text-[var(--world-text)] cursor-pointer"
              aria-label="Close session editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveSession} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              {/* Subject / Category + Inline Color Customizer */}
              <div className="md:col-span-5 space-y-1">
                <label className="text-xs font-medium world-text-muted block">
                  Subject / Matrix Activity &amp; Color
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="world-input flex-1 px-3 py-2 text-xs"
                  >
                    {data.settings.matrixCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {String(c.order).padStart(2, '0')}. {c.label}
                      </option>
                    ))}
                  </select>
                  {selectedFormCategory && (
                    <label
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] cursor-pointer shrink-0"
                      title="Customize this subject's color across charts and calendar"
                    >
                      <input
                        type="color"
                        aria-label={`Color for ${selectedFormCategory.label}`}
                        value={selectedFormCategory.color}
                        onChange={(e) =>
                          updateMatrixCategory({ ...selectedFormCategory, color: e.target.value })
                        }
                        className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="md:col-span-4 space-y-1">
                <label className="text-xs font-medium world-text-muted block">
                  Session Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Calculus Integration Drills"
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-xs font-medium world-text-muted block">
                  Topic / Sub-focus
                </label>
                <input
                  type="text"
                  value={subjectTopic}
                  onChange={(e) => setSubjectTopic(e.target.value)}
                  placeholder="e.g., Definite Integrals"
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-3 space-y-1">
                <label className="text-xs font-medium world-text-muted block">Session Date</label>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  required
                  className="world-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium world-text-muted block">Start Time</label>
                <input
                  type="time"
                  value={startHm}
                  onChange={(e) => handleTimeChange(e.target.value, endHm)}
                  className="world-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium world-text-muted block">End Time</label>
                <input
                  type="time"
                  value={endHm}
                  onChange={(e) => handleTimeChange(startHm, e.target.value)}
                  className="world-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium world-text-muted block">
                  Actual Duration (min)
                </label>
                <input
                  type="number"
                  min={0}
                  max={720}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="world-input w-full px-3 py-2 text-xs font-mono tabular-nums"
                />
              </div>

              <div className="col-span-2 md:col-span-3 space-y-1">
                <label className="text-xs font-medium world-text-muted block">
                  Honest Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EvidenceStatus)}
                  className="world-input w-full px-3 py-2 text-xs"
                >
                  <option value="planned">Planned (0m counted)</option>
                  <option value="started">Started (0m counted)</option>
                  <option value="attempted">Attempted (0m counted)</option>
                  <option value="completed">Completed (Counts in analytics)</option>
                  <option value="verified">Verified (Counts + evidence)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-5 space-y-1">
                <label className="text-xs font-medium world-text-muted block">
                  Related Lesson, Essay, Project, or University Research
                </label>
                <select
                  value={relatedKey}
                  onChange={(e) => setRelatedKey(e.target.value)}
                  className="world-input w-full px-3 py-2 text-xs"
                >
                  <option value="">None (Standalone study session)</option>
                  {relatedOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-7 space-y-1">
                <label className="text-xs font-medium world-text-muted block">
                  Notes &amp; Learning Outcome
                </label>
                <input
                  type="text"
                  value={notesOutcome}
                  onChange={(e) => setNotesOutcome(e.target.value)}
                  placeholder="What did you finish, solve, or learn in this session?"
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>

            {editingRecord && (
              <div className="space-y-1">
                <label className="text-xs font-medium world-text-muted block">
                  Correction Audit Note (stored in change history)
                </label>
                <input
                  type="text"
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  placeholder="e.g., Adjusted actual end time after break"
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--world-border)]">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="world-btn-soft px-4 py-2 text-xs font-medium rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="world-btn-primary px-5 py-2 text-xs font-medium rounded-xl cursor-pointer"
              >
                {editingRecord ? 'Save Session Correction' : 'Save Study Session'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 3. Donut Chart & Weekly Activity Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <SubjectFocusDonutCard
            defaultTimeframe="monthly"
            onOpenFocus={() => navigateTo('focus_matrix', { focusAnchor: 'timer' })}
          />
        </div>
        <div className="lg:col-span-7">
          <WeeklyActivityBarsCard />
        </div>
      </section>

      {/* 4. Seven-Day Activity Heatmap (default 7d, toggleable to 28/42/84d) + Monthly Historical Comparison */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6">
          <ActivityHeatmapCard defaultDays={7} />
        </div>

        {/* Monthly & Historical Comparison Chart */}
        <div className="lg:col-span-6 world-panel p-6 space-y-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Monthly &amp; Historical Comparison
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                Last 6 calendar months of genuine completed study time · Click any month to inspect
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums world-text-soft">
              30d avg:{' '}
              {summary.avgMinutesPerDayLast30 !== null
                ? `${summary.avgMinutesPerDayLast30}m/day`
                : 'No data yet'}
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 sm:gap-3 items-end pt-4 min-h-[190px]">
            {summary.monthlyHistory.map((m) => {
              const barPct =
                m.completedMinutes > 0
                  ? Math.max(8, Math.round((m.completedMinutes / maxMonthlyMins) * 100))
                  : 0;
              const isSelected = inspectedMonthKey === m.monthKey;

              return (
                <button
                  key={m.monthKey}
                  type="button"
                  onClick={() =>
                    setInspectedMonthKey(isSelected ? null : m.monthKey)
                  }
                  className={`flex flex-col items-center gap-2 p-2 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                      : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                  }`}
                >
                  <span className="text-[11px] font-mono tabular-nums world-text font-medium">
                    {m.completedMinutes > 0 ? `${m.completedHours}h` : '0h'}
                  </span>
                  <div className="w-full h-24 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] flex items-end overflow-hidden p-1">
                    {barPct > 0 && (
                      <div
                        className="w-full rounded-md transition-[height] duration-500"
                        style={{
                          height: `${barPct}%`,
                          backgroundColor: 'var(--accent-primary)',
                        }}
                      />
                    )}
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-medium world-text">{m.shortLabel}</div>
                    <div className="text-[10px] font-mono world-text-soft">
                      {m.sessionCount} done
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {inspectedMonth && (
            <ActivityTileDetailDrawer
              heading={`${inspectedMonth.label} — Completed Study Records`}
              subtitle={`${formatHoursMinutes(inspectedMonth.completedMinutes)} across ${inspectedMonth.sessionCount} session(s) · ${inspectedMonth.plannedCount} planned (excluded)`}
              records={inspectedMonthRecords}
              categories={data.settings.matrixCategories}
              onClose={() => setInspectedMonthKey(null)}
              onStatusChange={(id, st) => updateActivityStatus(id, st)}
            />
          )}
        </div>
      </section>

      {/* 5. Subject-Specific Hours, Percentages, Weekly Target Progress & Inline Color Customization */}
      <section className="world-panel p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Subject Breakdown, Weekly Progress &amp; Color System
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Customize any subject color inline — changes immediately synchronize across all charts,
              heatmaps, Focus World, and Calendar tiles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllSubjects((prev) => !prev)}
            className="world-btn-soft px-3 py-1.5 text-xs font-medium rounded-xl cursor-pointer"
          >
            {showAllSubjects
              ? 'Show Active Subjects Only'
              : `Show All ${summary.subjectBreakdown.length} Subjects`}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleSubjects.map((row) => (
            <div
              key={row.categoryId}
              className="world-inset p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <label
                    className="shrink-0 cursor-pointer"
                    title={`Change color for ${row.label}`}
                  >
                    <input
                      type="color"
                      aria-label={`Color picker for ${row.label}`}
                      value={row.color}
                      onChange={(e) => {
                        const fullCat = data.settings.matrixCategories.find(
                          (c) => c.id === row.categoryId
                        );
                        if (fullCat) {
                          updateMatrixCategory({ ...fullCat, color: e.target.value });
                        }
                      }}
                      className="w-6 h-6 rounded-md border border-[var(--world-border)] cursor-pointer bg-transparent p-0"
                    />
                  </label>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold world-text truncate">
                      {String(row.order).padStart(2, '0')}. {row.label}
                    </div>
                    <div className="text-[11px] world-text-soft">
                      {row.domain} · {row.sessionCount} completed
                      {row.plannedCount > 0 ? ` · ${row.plannedCount} planned` : ''}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono tabular-nums">
                  <div className="text-xs font-semibold world-text">
                    {row.completedMinutes > 0
                      ? `${row.completedHours}h (${row.pctOfTotal}%)`
                      : 'No data yet'}
                  </div>
                  <div className="text-[11px] world-text-soft">
                    7d: {formatHoursMinutes(row.currentWeekMinutes)} /{' '}
                    {formatHoursMinutes(row.weeklyTargetMinutes)}
                  </div>
                </div>
              </div>

              {/* Honest Weekly Target Progress Bar */}
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-[var(--world-surface)] overflow-hidden border border-[var(--world-border)]">
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{
                      width: `${row.weeklyTargetPct ?? 0}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono tabular-nums world-text-soft">
                    {row.weeklyTargetPct !== null
                      ? `${row.weeklyTargetPct}% of weekly target`
                      : '0% this week'}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setInspectedSubjectId(
                          inspectedSubjectId === row.categoryId ? null : row.categoryId
                        )
                      }
                      className="world-text-muted hover:text-[var(--world-text)] cursor-pointer"
                    >
                      Inspect Records
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigateTo('focus_matrix', {
                          focusAnchor: 'timer',
                          focusCategoryId: row.categoryId,
                        })
                      }
                      className="inline-flex items-center gap-1 font-medium cursor-pointer"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      <Timer className="w-3 h-3" /> Focus
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {inspectedSubject && (
          <ActivityTileDetailDrawer
            heading={`${inspectedSubject.label} — All Recorded Sessions`}
            subtitle={`${formatHoursMinutes(inspectedSubject.completedMinutes)} verified (${inspectedSubject.pctOfTotal}% of total)`}
            records={inspectedSubjectRecords}
            categories={data.settings.matrixCategories}
            onClose={() => setInspectedSubjectId(null)}
            onStatusChange={(id, st) => updateActivityStatus(id, st)}
          />
        )}
      </section>

      {/* 6. Evidence-Backed Multidimensional Radar */}
      <MultidimensionalRadarCard />

      {/* 7. Detailed Session History (Searchable, Editable/Correctable, Linked to Calendar) */}
      <section className="world-panel p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Detailed Study Session History
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Inspect, correct, verify, or jump straight to any session date on your Activity Calendar
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 world-text-soft" />
              <input
                type="text"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                placeholder="Search topic, notes, date..."
                className="world-input pl-8 pr-3 py-1.5 text-xs w-48"
              />
            </div>

            <select
              aria-label="Filter history by subject"
              value={historyCategoryFilter}
              onChange={(e) => setHistoryCategoryFilter(e.target.value)}
              className="world-input px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Subjects</option>
              {data.settings.matrixCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {String(c.order).padStart(2, '0')}. {c.shortLabel}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter history by status"
              value={historyStatusFilter}
              onChange={(e) =>
                setHistoryStatusFilter(
                  e.target.value as 'all' | 'completed' | 'in_progress' | 'planned'
                )
              }
              className="world-input px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed &amp; Verified</option>
              <option value="in_progress">Started / Attempted</option>
              <option value="planned">Planned Only</option>
            </select>

            <button
              type="button"
              onClick={() => openNewSessionForm()}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Entry
            </button>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <EmptySanctuary
            title="No study sessions recorded matching these filters"
            description="Complete a Focus World timer session or record a genuine study session above to populate your analytics and calendar."
          />
        ) : (
          <div className="divide-y divide-[var(--world-border)]">
            {filteredHistory.map((act) => {
              const cat = data.settings.matrixCategories.find((c) => c.id === act.categoryId);
              const isDone = isSubstantiatedCompletion(act.status);
              const startStr = extractTimeHm(act.startTime);
              const endStr = extractTimeHm(act.endTime);

              return (
                <div
                  key={act.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-xs shrink-0"
                        style={{ backgroundColor: cat?.color ?? '#8168A8' }}
                      />
                      <span className="text-sm font-semibold world-text">{act.title}</span>
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-medium"
                        style={{
                          color: isDone
                            ? 'var(--accent-sage)'
                            : act.status === 'planned'
                            ? 'var(--accent-secondary)'
                            : 'var(--accent-earth)',
                        }}
                      >
                        {isDone ? (
                          <Check className="w-3 h-3" />
                        ) : act.status === 'planned' ? (
                          <CircleDashed className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {EVIDENCE_STATUS_LABELS[act.status]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs world-text-muted">
                      <span>{cat?.label ?? act.categoryId}</span>
                      {act.subject && act.subject !== cat?.shortLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Topic: {act.subject}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{act.activityDate}</span>
                      {startStr && endStr && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {startStr}–{endStr}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums font-medium world-text">
                        {act.durationMinutes ? formatHoursMinutes(act.durationMinutes) : 'No time'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums" style={{ color: 'var(--accent-earth)' }}>
                        {act.xpAwarded > 0 ? `+${act.xpAwarded} XP` : '0 XP'}
                      </span>
                    </div>

                    {act.relatedEntityLabel && (
                      <div className="text-[11px] world-text-soft">
                        Connected to: <strong className="world-text">{act.relatedEntityLabel}</strong>
                      </div>
                    )}

                    {(act.learningOutcome || act.description) && (
                      <p className="text-xs world-text-muted leading-relaxed">
                        {act.learningOutcome ?? act.description}
                      </p>
                    )}

                    {act.history.length > 1 && (
                      <div className="text-[11px] world-text-soft font-mono">
                        {act.history.length} audit log entries · Last update:{' '}
                        {act.history[act.history.length - 1]?.summary}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isDone && (
                      <button
                        type="button"
                        onClick={() =>
                          updateActivityStatus(
                            act.id,
                            'completed',
                            'Marked completed from My 12 Learning Hours history.'
                          )
                        }
                        className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                        Complete
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditSessionForm(act)}
                      className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit / Correct
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTo('calendar', { calendarDate: act.activityDate })}
                      className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Calendar
                      <ArrowUpRight className="w-3 h-3" />
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await requestConfirm({
                          title: 'Delete study session record?',
                          message: `Remove "${act.title}" (${act.activityDate}) permanently from your activity ledger and study analytics?`,
                          confirmLabel: 'Delete Record',
                          tone: 'danger',
                        });
                        if (ok) await deleteActivity(act.id);
                      }}
                      className="p-1.5 rounded-lg world-text-muted hover:text-red-500 transition-colors cursor-pointer"
                      aria-label={`Delete ${act.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
