import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Edit3,
  Flame,
  Info,
  NotebookPen,
  RotateCcw,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  computeReflectionStreaksAudit,
  getEffectiveActivityXp,
  isSubstantiatedCompletion,
} from '../engine/evidenceEngine';
import { EVIDENCE_STATUS_LABELS, EvidenceStatus } from '../types/foundation';
import { createId } from '../db/indexedDb';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import { InteractiveEvidenceRadarSvg } from './HomeAnalyticsDashboards';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface WeeklyCompletionRow {
  weekKey: string;
  label: string;
  startIso: string;
  endIso: string;
  activeDays: number;
  verifiedMinutes: number;
  reflectionsLogged: number;
  isCompleted: boolean;
}

const WEEKLY_COMPLETION_MIN_ACTIVE_DAYS = 3;

export function PersonalStreaksXpView() {
  const {
    data,
    navigateTo,
    saveJournalEntry,
    correctActivityXp,
    notify,
  } = useFoundation();

  const todayIso = useMemo(() => toIsoDate(new Date()), []);

  const [selectedAxisId, setSelectedAxisId] = useState<string | null>(null);
  const [hoveredAxisId, setHoveredAxisId] = useState<string | null>(null);

  // Inline Personal Reflection Composer
  const [refTitle, setRefTitle] = useState('');
  const [refDate, setRefDate] = useState(todayIso);
  const [refText, setRefText] = useState('');
  const [refKeyLearning, setRefKeyLearning] = useState('');
  const [refGoals, setRefGoals] = useState('');
  const [refStatus, setRefStatus] = useState<EvidenceStatus>('completed');

  // XP Edit & Audit Controls
  const [xpFilter, setXpFilter] = useState<'all' | 'awarded' | 'adjusted'>('all');
  const [editingXpId, setEditingXpId] = useState<string | null>(null);
  const [editXpValue, setEditXpValue] = useState('');
  const [editXpReason, setEditXpReason] = useState('');

  const audit = useMemo(
    () =>
      computeReflectionStreaksAudit({
        activities: data.activities,
        journals: data.journals,
      }),
    [data.activities, data.journals]
  );

  const selectedAxis =
    audit.radarAxes.find((a) => a.id === selectedAxisId) ?? audit.radarAxes[0] ?? null;

  const catLookup = useMemo(
    () => new Map(data.settings.matrixCategories.map((c) => [c.id, c])),
    [data.settings.matrixCategories]
  );

  // Compute last 6 Mon–Sun calendar weeks: explicit Weeks Completed vs. Incomplete
  const weeklyAudit = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0=Sun..6=Sat
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const currentMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + mondayOffset);

    const substantiatedActivities = data.activities.filter((a) => isSubstantiatedCompletion(a.status));
    const completedReflections = data.journals.filter(
      (j) =>
        !j.isTrashed &&
        (j.section === 'student_personal' || j.journalCategory === 'personal_reflections') &&
        isSubstantiatedCompletion(j.status)
    );

    const rows: WeeklyCompletionRow[] = [];
    for (let w = 5; w >= 0; w--) {
      const start = new Date(currentMonday);
      start.setDate(currentMonday.getDate() - w * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const startIso = toIsoDate(start);
      const endIso = toIsoDate(end);

      const activeDaySet = new Set<string>();
      let verifiedMinutes = 0;
      for (const act of substantiatedActivities) {
        if (act.activityDate >= startIso && act.activityDate <= endIso) {
          activeDaySet.add(act.activityDate);
          verifiedMinutes += act.durationMinutes ?? 0;
        }
      }
      let reflectionsLogged = 0;
      for (const je of completedReflections) {
        if (je.date >= startIso && je.date <= endIso) {
          activeDaySet.add(je.date);
          reflectionsLogged += 1;
        }
      }

      const activeDays = activeDaySet.size;
      const isCompleted = activeDays >= WEEKLY_COMPLETION_MIN_ACTIVE_DAYS;
      rows.push({
        weekKey: startIso,
        label:
          w === 0
            ? 'This Week'
            : `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
        startIso,
        endIso,
        activeDays,
        verifiedMinutes,
        reflectionsLogged,
        isCompleted,
      });
    }

    const weeksCompleted = rows.filter((r) => r.isCompleted).length;
    const weeksIncomplete = rows.length - weeksCompleted;
    const activeToday =
      substantiatedActivities.some((a) => a.activityDate === todayIso) ||
      completedReflections.some((j) => j.date === todayIso);
    const activeDaysLast7 = audit.dailyConsistency7d.filter(
      (d) => d.hasCompletedStudy || d.hasCompletedReflection
    ).length;

    return {
      rows,
      weeksCompleted,
      weeksIncomplete,
      activeToday,
      activeDaysLast7,
      last7Pct: Math.round((activeDaysLast7 / 7) * 100),
      weeklyConsistencyPct: Math.round((weeksCompleted / rows.length) * 100),
    };
  }, [data.activities, data.journals, audit.dailyConsistency7d, todayIso]);

  // Reflection History (all student_personal / personal_reflections entries)
  const reflectionHistory = useMemo(() => {
    return data.journals
      .filter(
        (j) =>
          !j.isTrashed &&
          (j.section === 'student_personal' || j.journalCategory === 'personal_reflections')
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
  }, [data.journals]);

  // XP Activity History Ledger
  const xpHistoryActivities = useMemo(() => {
    const sorted = [...data.activities].sort(
      (a, b) => b.activityDate.localeCompare(a.activityDate) || b.updatedAt.localeCompare(a.updatedAt)
    );
    if (xpFilter === 'awarded') {
      return sorted.filter((a) => getEffectiveActivityXp(a) > 0 || a.xpAwarded > 0);
    }
    if (xpFilter === 'adjusted') {
      return sorted.filter(
        (a) =>
          a.xpAuditAdjustment &&
          (a.xpAuditAdjustment.status === 'corrected' || a.xpAuditAdjustment.status === 'revoked')
      );
    }
    return sorted;
  }, [data.activities, xpFilter]);

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refTitle.trim() || !refText.trim()) return;
    const nowIso = new Date().toISOString();
    await saveJournalEntry(
      {
        id: createId('jrn'),
        section: 'student_personal',
        journalCategory: 'personal_reflections',
        title: refTitle.trim(),
        date: refDate || todayIso,
        status: refStatus,
        reflections: refText.trim(),
        keyLearning: refKeyLearning.trim() || undefined,
        goals: refGoals.trim() || undefined,
        relatedSubject: 'Personal Reflection',
        sourceType: 'user_recorded',
        createdAt: nowIso,
        updatedAt: nowIso,
        history: [
          {
            id: createId('hist'),
            timestamp: nowIso,
            action: 'created',
            summary: 'Personal reflection saved from Personal Section — Streaks and XP Edit.',
          },
        ],
      },
      refStatus === 'completed' || refStatus === 'verified'
    );
    setRefTitle('');
    setRefText('');
    setRefKeyLearning('');
    setRefGoals('');
    notify({
      kind: 'success',
      title: 'Personal Reflection Saved',
      detail: 'Added to your Reflection History and connected Personal Journal.',
    });
  };

  const startEditXp = (activityId: string, currentXp: number) => {
    setEditingXpId(activityId);
    setEditXpValue(String(currentXp));
    setEditXpReason('');
  };

  const handleApplyXpCorrection = async (activityId: string) => {
    const parsed = Math.max(0, Math.round(Number(editXpValue)));
    if (!Number.isFinite(parsed) || !editXpReason.trim()) return;
    await correctActivityXp(activityId, 'correct', editXpReason.trim(), parsed);
    setEditingXpId(null);
    setEditXpReason('');
    notify({
      kind: 'success',
      title: 'XP Record Adjusted',
      detail: `Updated XP to ${parsed} XP with audit reason saved.`,
    });
  };

  const handleRevokeXp = async (activityId: string) => {
    const reason =
      editXpReason.trim() || 'Revoked via Personal Section — Streaks and XP Edit audit.';
    await correctActivityXp(activityId, 'revoke', reason, 0);
    setEditingXpId(null);
    setEditXpReason('');
    notify({
      kind: 'info',
      title: 'XP Revoked (0 XP)',
      detail: 'Original XP preserved in audit history; effective XP set to 0.',
    });
  };

  const handleRestoreXp = async (activityId: string) => {
    await correctActivityXp(
      activityId,
      'restore',
      'Restored rule-based XP via Personal Section — Streaks and XP Edit.'
    );
    setEditingXpId(null);
    notify({
      kind: 'success',
      title: 'Rule-Based XP Restored',
      detail: 'Reverted manual adjustment back to original calculated XP.',
    });
  };

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="journals"
        compact
        kicker="Dedicated Personal Section · 19-Item Matrix #19"
        title="Personal Section — Streaks and XP Edit"
        description="Write and review personal reflections, track honest daily, 7-day, and weekly consistency (including weeks completed vs. incomplete), and audit or adjust XP earned from real activity history."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigateTo('overview')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 text-[#FAF6EE] hover:bg-[#1A1324]/85 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home Hub
            </button>
            <button
              type="button"
              onClick={() => navigateTo('journals_library', { journalSection: 'student_personal' })}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 text-[#FAF6EE] hover:bg-[#1A1324]/85 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Personal Journal
            </button>
            <button
              type="button"
              onClick={() => navigateTo('xp_audit')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 text-[#FAF6EE] hover:bg-[#1A1324]/85 cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" />
              Full XP Rules
            </button>
          </div>
        }
      />

      {/* Top Evidence KPI Strip: Daily Consistency, 7-Day Consistency, Weeks Completed vs Incomplete, Verified XP */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="world-panel p-5 space-y-1.5">
          <div className="text-xs world-text-muted">Daily Consistency (Today)</div>
          <div
            className="text-2xl font-mono font-semibold tabular-nums"
            style={{
              color: weeklyAudit.activeToday ? 'var(--accent-sage)' : 'var(--accent-earth)',
            }}
          >
            {weeklyAudit.activeToday ? 'Active Today' : 'Not Logged Yet'}
          </div>
          <div className="text-xs world-text-soft">
            Current streak: <span className="font-mono">{audit.currentStreakDays}d</span> · Best:{' '}
            <span className="font-mono">{audit.longestStreakDays}d</span>
          </div>
        </div>

        <div className="world-panel p-5 space-y-1.5">
          <div className="text-xs world-text-muted">7-Day Consistency</div>
          <div className="text-2xl font-mono font-semibold tabular-nums world-text">
            {weeklyAudit.activeDaysLast7}/7 days ({weeklyAudit.last7Pct}%)
          </div>
          <div className="text-xs world-text-soft">
            Days with verified study or completed reflection
          </div>
        </div>

        <div className="world-panel p-5 space-y-1.5">
          <div className="text-xs world-text-muted">Weekly Consistency (Last 6 Weeks)</div>
          <div className="text-2xl font-mono font-semibold tabular-nums world-text">
            <span style={{ color: 'var(--accent-sage)' }}>{weeklyAudit.weeksCompleted} completed</span>{' '}
            <span className="text-sm font-normal world-text-soft">
              / {weeklyAudit.weeksIncomplete} incomplete
            </span>
          </div>
          <div className="text-xs world-text-soft">
            Rule: ≥{WEEKLY_COMPLETION_MIN_ACTIVE_DAYS} active verified days = completed week
          </div>
        </div>

        <div className="world-panel p-5 space-y-1.5">
          <div className="text-xs world-text-muted">Verified XP &amp; Level</div>
          <div
            className="text-2xl font-mono font-semibold tabular-nums"
            style={{ color: 'var(--accent-primary)' }}
          >
            {audit.levelInfo.totalXp} XP
          </div>
          <div className="text-xs world-text-soft">
            {audit.levelInfo.levelLabel} · {audit.levelInfo.xpToNextLevel} XP to{' '}
            {audit.levelInfo.nextLevelLabel}
          </div>
        </div>
      </section>

      {/* Main Analytics Row: Consistency Radar (Left) + Daily/7-Day/Weekly Consistency Breakdown (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 world-panel p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Reflection &amp; Consistency Radar
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                Only axes with real recorded evidence are plotted. Select any vertex to inspect the exact formula.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums world-text-soft shrink-0">
              {audit.activeAxesCount}/6 active
            </span>
          </div>

          <InteractiveEvidenceRadarSvg
            axes={audit.radarAxes}
            accentColor="var(--accent-sage)"
            hasAnyData={audit.radarAxes.some((a) => a.hasData)}
            selectedAxisId={selectedAxis?.id ?? null}
            hoveredAxisId={hoveredAxisId}
            onSelectAxis={setSelectedAxisId}
            onHoverAxis={setHoveredAxisId}
            ariaLabel="Personal reflection and consistency radar"
          />

          {selectedAxis && (
            <div className="world-inset p-4 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold world-text flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                  {selectedAxis.label}
                </span>
                <span className="font-mono tabular-nums font-semibold world-text">
                  {selectedAxis.hasData ? `${selectedAxis.score0to100}/100` : 'No data yet'}
                </span>
              </div>
              <div className="world-text-muted">{selectedAxis.rawValueLabel}</div>
              <div className="text-[11px] font-mono world-text-soft">
                Formula: {selectedAxis.formula} · Window: {selectedAxis.dateRange}
              </div>
            </div>
          )}
        </section>

        <section className="xl:col-span-7 world-panel p-6 space-y-6">
          {/* 7-Day Daily Rhythm */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-display text-lg font-semibold world-text flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[var(--accent-earth)]" />
                  Daily &amp; 7-Day Consistency
                </h2>
                <p className="text-xs world-text-muted mt-0.5">
                  Each day turns active only when a substantiated study session or completed reflection is logged.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums world-text-muted">
                {weeklyAudit.activeDaysLast7}/7 active days
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {audit.dailyConsistency7d.map((day) => {
                const isActive = day.hasCompletedStudy || day.hasCompletedReflection;
                return (
                  <div
                    key={day.date}
                    className={`p-3 rounded-xl border text-center space-y-1.5 ${
                      isActive
                        ? 'border-[var(--accent-sage)]/50 bg-[var(--accent-sage-soft)]'
                        : 'border-[var(--world-border)] bg-[var(--world-surface-soft)]'
                    }`}
                  >
                    <div className="text-[11px] font-medium world-text">{day.weekday}</div>
                    <div
                      className="text-xs font-mono font-semibold tabular-nums"
                      style={{
                        color: isActive ? 'var(--accent-sage)' : 'var(--world-text-soft)',
                      }}
                    >
                      {isActive
                        ? day.completedMinutes > 0
                          ? `${day.completedMinutes}m`
                          : 'Logged'
                        : '—'}
                    </div>
                    <div className="text-[10px] world-text-soft">{day.date.slice(5)}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Explicit Weeks Completed vs. Incomplete */}
          <div className="pt-4 border-t border-[var(--world-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif-display text-base font-semibold world-text">
                  Weekly Consistency · Weeks Completed vs. Incomplete
                </h3>
                <p className="text-xs world-text-muted mt-0.5">
                  Transparent rule: a week (Mon–Sun) is counted as <strong>Completed</strong> when at least{' '}
                  <strong>{WEEKLY_COMPLETION_MIN_ACTIVE_DAYS} distinct days</strong> contain verified study or completed reflection entries.
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums">
                <span className="font-semibold text-[var(--accent-sage)]">
                  {weeklyAudit.weeksCompleted} Completed
                </span>{' '}
                ·{' '}
                <span className="world-text-muted">
                  {weeklyAudit.weeksIncomplete} Incomplete
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {weeklyAudit.rows.map((row) => {
                const pct = Math.min(100, Math.round((row.activeDays / 7) * 100));
                return (
                  <div key={row.weekKey} className="world-inset p-3.5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-medium world-text">{row.label}</div>
                      <div className="flex items-center gap-3 font-mono tabular-nums">
                        <span className="world-text-muted">
                          {row.activeDays}/7 days · {row.verifiedMinutes}m · {row.reflectionsLogged} refl.
                        </span>
                        <span
                          className="font-semibold"
                          style={{
                            color: row.isCompleted ? 'var(--accent-sage)' : 'var(--accent-earth)',
                          }}
                        >
                          {row.isCompleted ? 'Completed' : 'Incomplete'}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--world-surface)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: row.isCompleted
                            ? 'var(--accent-sage)'
                            : 'var(--accent-earth)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Personal Reflection Writer + Reflection History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 world-panel p-6 space-y-4">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text flex items-center gap-2">
              <NotebookPen className="w-4 h-4 text-[var(--accent-primary)]" />
              Write &amp; Save Personal Reflection
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Saved directly to your shared Personal Journal and immediately reflected in your history and consistency charts.
            </p>
          </div>

          <form onSubmit={handleSaveReflection} className="space-y-3 text-xs">
            <div>
              <label className="block text-[11px] world-text-soft mb-1">Reflection Title</label>
              <input
                type="text"
                required
                value={refTitle}
                onChange={(e) => setRefTitle(e.target.value)}
                placeholder="e.g. Week 4 Study Honesty Check & SAT Reading Breakthrough"
                className="world-input w-full px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] world-text-soft mb-1">Date</label>
                <input
                  type="date"
                  value={refDate}
                  onChange={(e) => setRefDate(e.target.value)}
                  className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] world-text-soft mb-1">Status</label>
                <select
                  value={refStatus}
                  onChange={(e) => setRefStatus(e.target.value as EvidenceStatus)}
                  className="world-input w-full px-2.5 py-1.5 text-xs"
                >
                  <option value="completed">Completed Reflection</option>
                  <option value="started">Draft / In Progress (0 XP)</option>
                  <option value="planned">Planned Prompt (0 XP)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] world-text-soft mb-1">
                Honest Personal Reflection
              </label>
              <textarea
                rows={4}
                required
                value={refText}
                onChange={(e) => setRefText(e.target.value)}
                placeholder="What actually went well today? Where did focus slip, and what will you adjust tomorrow?"
                className="world-input w-full px-3 py-2 text-xs leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-[11px] world-text-soft mb-1">
                Key Takeaway (Optional)
              </label>
              <input
                type="text"
                value={refKeyLearning}
                onChange={(e) => setRefKeyLearning(e.target.value)}
                placeholder="One concrete insight to keep..."
                className="world-input w-full px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] world-text-soft mb-1">
                Next Step / Goal (Optional)
              </label>
              <input
                type="text"
                value={refGoals}
                onChange={(e) => setRefGoals(e.target.value)}
                placeholder="Next measurable action..."
                className="world-input w-full px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              className="world-btn-primary w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Reflection
            </button>
          </form>
        </section>

        <section className="xl:col-span-7 world-panel p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Reflection History
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                {audit.reflectionCounts.completed} completed · {audit.reflectionCounts.inProgress} in progress ·{' '}
                {audit.reflectionCounts.planned} planned
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('journals_library', { journalSection: 'student_personal' })}
              className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              Open Full Journal
            </button>
          </div>

          {reflectionHistory.length === 0 ? (
            <EmptySanctuary
              title="No personal reflections saved yet"
              description="Write your first honest reflection on the left to start building your reflection history and consistency trend."
            />
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {reflectionHistory.map((entry) => {
                const done = isSubstantiatedCompletion(entry.status);
                return (
                  <article key={entry.id} className="world-inset p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold world-text">{entry.title}</h3>
                      <div className="flex items-center gap-2 font-mono tabular-nums text-[11px]">
                        <span className="world-text-soft">{entry.date}</span>
                        <span
                          className="font-semibold"
                          style={{
                            color: done ? 'var(--accent-sage)' : 'var(--accent-earth)',
                          }}
                        >
                          {EVIDENCE_STATUS_LABELS[entry.status]}
                        </span>
                      </div>
                    </div>
                    {(entry.reflections || entry.body || entry.whatCompleted) && (
                      <p className="world-text-muted leading-relaxed whitespace-pre-line">
                        {entry.reflections || entry.body || entry.whatCompleted}
                      </p>
                    )}
                    {entry.keyLearning && (
                      <div className="text-[11px] world-text-soft">
                        <strong className="world-text">Takeaway:</strong> {entry.keyLearning}
                      </div>
                    )}
                    {entry.goals && (
                      <div className="text-[11px] world-text-soft">
                        <strong className="world-text">Next Step:</strong> {entry.goals}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* XP Earned, Activity History & Inline XP Edit Controls */}
      <section className="world-panel p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif-display text-xl font-semibold world-text flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-[var(--accent-primary)]" />
              XP Earned, Actual Activity History &amp; XP Edit
            </h2>
            <p className="text-xs world-text-muted mt-1 max-w-3xl">
              Every XP point comes from a documented activity record — never from opening pages or creating planned tasks. If an entry was logged inaccurately, you can correct, revoke, or restore its XP with an audit reason.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {(
              [
                ['all', 'All History'],
                ['awarded', 'XP Awarded'],
                ['adjusted', 'Edited / Revoked'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setXpFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  xpFilter === k ? 'world-btn-primary' : 'world-btn-soft'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Transparent XP Formula Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
          <div className="world-inset p-3.5">
            <div className="font-sans text-[11px] world-text-soft">Timed Study XP</div>
            <div className="text-base font-semibold world-text mt-0.5">
              +{audit.xpBreakdown.timedStudyXp} XP
            </div>
          </div>
          <div className="world-inset p-3.5">
            <div className="font-sans text-[11px] world-text-soft">Deliverables XP</div>
            <div className="text-base font-semibold world-text mt-0.5">
              +{audit.xpBreakdown.deliverableXp} XP
            </div>
          </div>
          <div className="world-inset p-3.5">
            <div className="font-sans text-[11px] world-text-soft">Verification Bonus</div>
            <div className="text-base font-semibold text-[var(--accent-sage)] mt-0.5">
              +{audit.xpBreakdown.verificationBonusXp} XP
            </div>
          </div>
          <div className="world-inset p-3.5">
            <div className="font-sans text-[11px] world-text-soft">Planned / Unfinished (0 XP)</div>
            <div className="text-base font-semibold world-text-muted mt-0.5">
              {audit.xpBreakdown.zeroXpUnfinishedCount} items
            </div>
          </div>
        </div>

        {xpHistoryActivities.length === 0 ? (
          <EmptySanctuary
            title="No activity records in this filter"
            description="Complete a focus session, assessment, essay revision, or learning module to record verified XP here."
          />
        ) : (
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {xpHistoryActivities.slice(0, 40).map((act) => {
              const effectiveXp = getEffectiveActivityXp(act);
              const cat = catLookup.get(act.categoryId);
              const isEditing = editingXpId === act.id;
              const adj = act.xpAuditAdjustment;

              return (
                <div key={act.id} className="world-inset p-4 space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: cat?.color ?? '#8168A8' }}
                        />
                        <span className="font-semibold world-text truncate">{act.title}</span>
                      </div>
                      <div className="world-text-muted text-[11px] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-mono">{act.activityDate}</span>
                        <span>·</span>
                        <span>{cat?.shortLabel ?? act.categoryId}</span>
                        <span>·</span>
                        <span>{EVIDENCE_STATUS_LABELS[act.status]}</span>
                        {act.durationMinutes != null && act.durationMinutes > 0 && (
                          <>
                            <span>·</span>
                            <span className="font-mono">{act.durationMinutes} min</span>
                          </>
                        )}
                      </div>
                      {adj && adj.status !== 'active' && (
                        <div className="text-[11px] text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            XP {adj.status}: {adj.originalXp} → {adj.adjustedXp} XP ({adj.reason})
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right font-mono tabular-nums">
                        <div
                          className="text-sm font-semibold"
                          style={{
                            color:
                              effectiveXp > 0
                                ? 'var(--accent-sage)'
                                : 'var(--world-text-soft)',
                          }}
                        >
                          {effectiveXp} XP
                        </div>
                        {adj && adj.status !== 'active' && (
                          <div className="text-[10px] world-text-soft line-through">
                            orig {adj.originalXp} XP
                          </div>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditXp(act.id, effectiveXp)}
                            className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            Edit XP
                          </button>
                          {adj && adj.status !== 'active' && (
                            <button
                              type="button"
                              onClick={() => handleRestoreXp(act.id)}
                              className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                              title="Restore rule-based XP"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Restore
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="pt-3 border-t border-[var(--world-border)] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] world-text-soft mb-1">
                          Adjusted XP Value
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editXpValue}
                          onChange={(e) => setEditXpValue(e.target.value)}
                          className="world-input w-full px-2.5 py-1.5 text-xs font-mono"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block text-[10px] world-text-soft mb-1">
                          Audit Reason (Required)
                        </label>
                        <input
                          type="text"
                          value={editXpReason}
                          onChange={(e) => setEditXpReason(e.target.value)}
                          placeholder="e.g. Logged wrong duration, duplicate test entry..."
                          className="world-input w-full px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-4 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!editXpReason.trim()}
                          onClick={() => handleApplyXpCorrection(act.id)}
                          className="world-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium disabled:opacity-45 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Save XP
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRevokeXp(act.id)}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-rose-500/35 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                        >
                          Revoke (0 XP)
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingXpId(null)}
                          className="p-1.5 rounded-lg world-btn-soft cursor-pointer"
                          aria-label="Cancel XP edit"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
