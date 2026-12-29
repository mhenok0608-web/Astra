import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  CircleDashed,
  Clock,
  Edit3,
  FileCheck2,
  GraduationCap,
  Info,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  ChallengeAuditBucket,
  computeQuestsAndChallengesAudit,
  getEffectiveActivityXp,
  isSubstantiatedCompletion,
} from '../engine/evidenceEngine';
import {
  ActivityRecord,
  EVIDENCE_STATUS_LABELS,
  EvidenceStatus,
} from '../types/foundation';
import { createId } from '../db/indexedDb';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import { InteractiveEvidenceRadarSvg } from './HomeAnalyticsDashboards';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

type ChallengeTabFilter =
  | 'all_active'
  | 'completed_verified'
  | 'completed_unverified'
  | 'attempted'
  | 'in_progress';

export function CompletedQuestsChallengesView() {
  const {
    data,
    navigateTo,
    saveActivity,
    updateActivityStatus,
    deleteActivity,
    requestConfirm,
    notify,
  } = useFoundation();

  const todayIso = useMemo(() => toIsoDate(new Date()), []);

  const [selectedAxisId, setSelectedAxisId] = useState<string | null>(null);
  const [hoveredAxisId, setHoveredAxisId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<ChallengeTabFilter>('all_active');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Edit Challenge State
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editMins, setEditMins] = useState('');
  const [editStatus, setEditStatus] = useState<EvidenceStatus>('completed');
  const [editDescription, setEditDescription] = useState('');
  const [editEvidenceNote, setEditEvidenceNote] = useState('');
  const [editEvidenceUrl, setEditEvidenceUrl] = useState('');

  // Add / Log New Challenge State (defaults strictly to 'planned' — 0 XP until completed)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('m18');
  const [newDate, setNewDate] = useState(todayIso);
  const [newMins, setNewMins] = useState('45');
  const [newStatus, setNewStatus] = useState<EvidenceStatus>('planned');
  const [newDescription, setNewDescription] = useState('');
  const [newEvidenceNote, setNewEvidenceNote] = useState('');

  const report = useMemo(
    () =>
      computeQuestsAndChallengesAudit({
        activities: data.activities,
        categories: data.settings.matrixCategories,
        essays: data.essays,
        journals: data.journals,
        extracurriculars: data.extracurriculars,
        universityNotes: data.universityNotes,
      }),
    [
      data.activities,
      data.settings.matrixCategories,
      data.essays,
      data.journals,
      data.extracurriculars,
      data.universityNotes,
    ]
  );

  const selectedAxis =
    report.radarAxes.find((a) => a.id === selectedAxisId) ?? report.radarAxes[0] ?? null;

  const activityMap = useMemo(
    () => new Map(data.activities.map((a) => [a.id, a])),
    [data.activities]
  );

  const catLookup = useMemo(
    () => new Map(data.settings.matrixCategories.map((c) => [c.id, c])),
    [data.settings.matrixCategories]
  );

  // Strictly separate non-planned records from Planned Activities (0% / 0 XP)
  const nonPlannedRecords = useMemo(
    () => report.records.filter((r) => r.bucket !== 'planned'),
    [report.records]
  );

  const plannedRecords = useMemo(
    () => report.records.filter((r) => r.bucket === 'planned'),
    [report.records]
  );

  const filteredActiveRecords = useMemo(() => {
    if (activeFilter === 'all_active') return nonPlannedRecords;
    return nonPlannedRecords.filter((r) => r.bucket === activeFilter);
  }, [nonPlannedRecords, activeFilter]);

  // Scored Assessments directly from real ActivityRecord.assessment entries
  const scoredAssessments = useMemo(() => {
    return data.activities
      .filter((a) => Boolean(a.assessment && a.assessment.totalQuestions > 0))
      .sort((a, b) => b.activityDate.localeCompare(a.activityDate));
  }, [data.activities]);

  const maxHistVerified = Math.max(
    1,
    ...report.historicalPerformance.map((p) => Math.max(p.verifiedCount, 1))
  );

  const startEditingChallenge = (act: ActivityRecord) => {
    setEditingActivityId(act.id);
    setEditTitle(act.title);
    setEditDate(act.activityDate);
    setEditMins(act.durationMinutes != null ? String(act.durationMinutes) : '');
    setEditStatus(act.status);
    setEditDescription(act.description);
    setEditEvidenceNote('');
    setEditEvidenceUrl('');
  };

  const handleSaveChallengeEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingActivityId || !editTitle.trim()) return;
    const existing = activityMap.get(editingActivityId);
    if (!existing) return;

    const mins = editMins.trim() ? Math.max(0, parseInt(editMins, 10)) : null;
    const nowIso = new Date().toISOString();
    const nextEvidence = [...existing.evidence];
    if (editEvidenceNote.trim()) {
      nextEvidence.push({
        id: createId('ev'),
        type: editEvidenceUrl.trim() ? 'link' : 'note',
        summary: editEvidenceNote.trim(),
        sourceUrl: editEvidenceUrl.trim() || undefined,
        createdAt: nowIso,
        verifiedAt: editStatus === 'verified' ? nowIso : undefined,
      });
    }

    await saveActivity(
      {
        id: existing.id,
        dedupeKey: existing.dedupeKey,
        categoryId: existing.categoryId,
        module: existing.module,
        recordType: existing.recordType,
        calendarEventKind: existing.calendarEventKind,
        title: editTitle.trim(),
        description: editDescription.trim() || existing.description,
        status: editStatus,
        activityDate: editDate || existing.activityDate,
        startTime: existing.startTime,
        endTime: existing.endTime,
        reminderDate: existing.reminderDate,
        reminderNote: existing.reminderNote,
        durationMinutes: Number.isFinite(mins) ? mins : null,
        subject: existing.subject,
        relatedEntityId: existing.relatedEntityId,
        relatedEntityLabel: existing.relatedEntityLabel,
        relatedEntityType: existing.relatedEntityType,
        learningOutcome: existing.learningOutcome,
        evidence: nextEvidence,
        assessment: existing.assessment,
        sourceInfo: existing.sourceInfo,
        xpAuditAdjustment: existing.xpAuditAdjustment,
      },
      'Updated challenge & supporting evidence on Completed Quests and Verified Challenges page.'
    );

    setEditingActivityId(null);
    notify({
      kind: 'success',
      title: 'Challenge Updated',
      detail: `"${editTitle.trim()}" saved with ${nextEvidence.length} evidence item(s).`,
    });
  };

  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const mins = newMins.trim() ? Math.max(0, parseInt(newMins, 10)) : null;
    const nowIso = new Date().toISOString();
    const evidenceItems = newEvidenceNote.trim()
      ? [
          {
            id: createId('ev'),
            type: 'note' as const,
            summary: newEvidenceNote.trim(),
            createdAt: nowIso,
            verifiedAt: newStatus === 'verified' ? nowIso : undefined,
          },
        ]
      : [];

    // Guardrail: never allow verified without supporting evidence
    const safeStatus: EvidenceStatus =
      newStatus === 'verified' && evidenceItems.length === 0 ? 'completed' : newStatus;

    await saveActivity({
      categoryId: newCategoryId,
      module: 'matrix',
      recordType: 'quest_completion',
      calendarEventKind: 'project_milestone',
      title: newTitle.trim(),
      description:
        newDescription.trim() ||
        (safeStatus === 'planned'
          ? 'Planned challenge (0% progress / 0 XP until completed with evidence).'
          : 'Challenge recorded from Completed Quests and Verified Challenges.'),
      status: safeStatus,
      activityDate: newDate || todayIso,
      durationMinutes: Number.isFinite(mins) ? mins : null,
      evidence: evidenceItems,
      sourceInfo: { originModule: 'matrix', sourceType: 'user_recorded' },
    });

    setNewTitle('');
    setNewDescription('');
    setNewEvidenceNote('');
    setNewStatus('planned');
    setShowCreateForm(false);
    notify({
      kind: 'success',
      title: safeStatus === 'planned' ? 'Planned Challenge Added (0 XP)' : 'Challenge Logged',
      detail:
        safeStatus === 'planned'
          ? 'Placed in the separate Planned Activities section until completed.'
          : 'Recorded in your challenges ledger.',
    });
  };

  const handleDeleteChallenge = async (act: ActivityRecord) => {
    const ok = await requestConfirm({
      title: 'Delete Challenge Record?',
      message: `Permanently delete "${act.title}" (${act.activityDate})?`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteActivity(act.id);
    if (editingActivityId === act.id) setEditingActivityId(null);
    notify({ kind: 'info', title: 'Challenge Deleted', detail: `"${act.title}" removed.` });
  };

  const bucketStyle = (bucket: ChallengeAuditBucket) => {
    switch (bucket) {
      case 'completed_verified':
        return { label: 'Verified Challenge', color: 'var(--accent-sage)', Icon: ShieldCheck };
      case 'completed_unverified':
        return { label: 'Unverified Completion', color: 'var(--accent-earth)', Icon: ShieldAlert };
      case 'attempted':
        return { label: 'Attempted', color: 'var(--accent-secondary)', Icon: Clock };
      case 'in_progress':
        return { label: 'In Progress', color: 'var(--accent-sky)', Icon: Clock };
      case 'planned':
        return { label: 'Planned (0%)', color: 'var(--world-text-soft)', Icon: CircleDashed };
    }
  };

  const verifiedPct =
    report.counts.completedVerified + report.counts.completedUnverified > 0
      ? Math.round(
          (report.counts.completedVerified /
            (report.counts.completedVerified + report.counts.completedUnverified)) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="scholar"
        compact
        kicker="Dedicated Progress Audit · 19-Item Matrix #18"
        title="Completed Quests and Verified Challenges"
        description="Inspect your demonstrated-skills radar, scored assessments, strictly separated verified vs. unverified challenges, supporting evidence, historical performance, and open Learning Academy to build verified mastery."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigateTo('learning_intelligence')}
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
              Open Learning Academy
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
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
              onClick={() =>
                navigateTo('journals_library', { journalSection: 'completion_records' })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#1A1324]/60 border border-[#F1CFD6]/25 text-[#FAF6EE] hover:bg-[#1A1324]/85 cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" />
              Completion Archive
            </button>
          </div>
        }
      />

      {/* Strict 4-Card Progress Separation (Never counts unverified as verified or planned as completed) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="world-panel p-5 space-y-1.5">
          <div className="text-xs world-text-muted flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
            Verified Challenges
          </div>
          <div
            className="text-2xl font-mono font-semibold tabular-nums"
            style={{ color: 'var(--accent-sage)' }}
          >
            {report.counts.completedVerified}
          </div>
          <div className="text-xs world-text-soft">
            Proof-backed or scored ({verifiedPct}% of completions verified)
          </div>
        </div>

        <div className="world-panel p-5 space-y-1.5">
          <div className="text-xs world-text-muted flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
            Unverified Challenges
          </div>
          <div
            className="text-2xl font-mono font-semibold tabular-nums"
            style={{ color: 'var(--accent-earth)' }}
          >
            {report.counts.completedUnverified}
          </div>
          <div className="text-xs world-text-soft">
            Never counted as verified until evidence is attached
          </div>
        </div>

        <div className="world-panel p-5 space-y-1.5">
          <div className="text-xs world-text-muted flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
            Attempted &amp; In Progress
          </div>
          <div className="text-2xl font-mono font-semibold tabular-nums world-text">
            {report.counts.attempted + report.counts.inProgress}
          </div>
          <div className="text-xs world-text-soft">
            {report.counts.attempted} attempted · {report.counts.inProgress} in progress
          </div>
        </div>

        <div className="world-panel p-5 space-y-1.5">
          <div className="text-xs world-text-muted flex items-center gap-1.5">
            <CircleDashed className="w-3.5 h-3.5 world-text-soft" />
            Planned Activities (0% / 0 XP)
          </div>
          <div className="text-2xl font-mono font-semibold tabular-nums world-text-muted">
            {report.counts.planned}
          </div>
          <div className="text-xs world-text-soft">
            Kept separate — never counted as completed quests
          </div>
        </div>
      </section>

      {/* Main Analytics Row: Demonstrated-Skills Radar + Historical Performance Over Time */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 world-panel p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Demonstrated-Skills Radar
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                Plotted solely from evidenced work across Mathematics, Writing, Admissions Research, Exploration, and Test Prep.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums world-text-soft shrink-0">
              {report.activeAxesCount}/6 evidenced
            </span>
          </div>

          <InteractiveEvidenceRadarSvg
            axes={report.radarAxes}
            accentColor="var(--accent-secondary)"
            hasAnyData={report.radarAxes.some((a) => a.hasData)}
            selectedAxisId={selectedAxis?.id ?? null}
            hoveredAxisId={hoveredAxisId}
            onSelectAxis={setSelectedAxisId}
            onHoverAxis={setHoveredAxisId}
            ariaLabel="Demonstrated skills radar chart"
          />

          {selectedAxis && (
            <div className="world-inset p-4 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold world-text flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                  {selectedAxis.label}
                </span>
                <span className="font-mono tabular-nums font-semibold world-text">
                  {selectedAxis.hasData ? `${selectedAxis.score0to100}/100` : 'No evidence yet'}
                </span>
              </div>
              <div className="world-text-muted">{selectedAxis.rawValueLabel}</div>
              <div className="text-[11px] font-mono world-text-soft">
                Formula: {selectedAxis.formula} · Window: {selectedAxis.dateRange}
              </div>
            </div>
          )}
        </section>

        <section className="xl:col-span-7 world-panel p-6 space-y-5">
          {/* Historical Performance Over Time */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  Historical Performance Over Time
                </h2>
                <p className="text-xs world-text-muted mt-0.5">
                  Verified completions compared against attempted/unverified records by period. Planned tasks are excluded.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] world-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: 'var(--accent-sage)' }}
                  />
                  Verified Completions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: 'var(--accent-secondary)' }}
                  />
                  Avg Accuracy (%)
                </span>
              </div>
            </div>

            {report.historicalPerformance.length === 0 ? (
              <div className="world-inset p-6 text-center text-xs world-text-muted">
                No historical performance periods recorded yet. Complete scored assessments or verified challenges to populate this timeline.
              </div>
            ) : (
              <div className="world-inset p-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 items-end min-h-[168px]">
                  {report.historicalPerformance.slice(-6).map((pt) => {
                    const verH = Math.max(
                      pt.verifiedCount > 0 ? 16 : 4,
                      Math.round((pt.verifiedCount / maxHistVerified) * 108)
                    );
                    const accH =
                      pt.avgAccuracyPct != null
                        ? Math.max(12, Math.round((pt.avgAccuracyPct / 100) * 108))
                        : 4;
                    return (
                      <div key={pt.date} className="flex flex-col items-center gap-2">
                        <div className="flex items-end gap-1.5 h-[120px]">
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-[10px] font-mono tabular-nums text-[var(--accent-sage)]">
                              {pt.verifiedCount}
                            </span>
                            <div
                              className="w-5 rounded-t-md transition-all"
                              style={{
                                height: `${verH}px`,
                                backgroundColor: 'var(--accent-sage)',
                              }}
                              title={`${pt.label}: ${pt.verifiedCount} verified (${pt.xpEarned} XP)`}
                            />
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-[10px] font-mono tabular-nums text-[var(--accent-secondary)]">
                              {pt.avgAccuracyPct != null ? `${pt.avgAccuracyPct}%` : '—'}
                            </span>
                            <div
                              className="w-5 rounded-t-md transition-all"
                              style={{
                                height: `${accH}px`,
                                backgroundColor:
                                  pt.avgAccuracyPct != null
                                    ? 'var(--accent-secondary)'
                                    : 'var(--world-border-strong)',
                              }}
                              title={
                                pt.avgAccuracyPct != null
                                  ? `${pt.label}: ${pt.avgAccuracyPct}% avg accuracy`
                                  : `${pt.label}: No scored quiz`
                              }
                            />
                          </div>
                        </div>
                        <div className="text-[11px] font-mono world-text-muted text-center truncate max-w-full">
                          {pt.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Direct Learning Academy Launch Card */}
          <div className="world-inset p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[var(--accent-primary)]/30">
            <div className="space-y-1">
              <div className="text-sm font-semibold world-text flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[var(--accent-primary)]" />
                Earn New Verified Skills in Learning Academy
              </div>
              <p className="text-xs world-text-muted leading-relaxed">
                Practice SAT, IELTS, DET, Mathematics, English, and Computer Science diagnostics. Scored assessments automatically sync here as verified evidence.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('learning_intelligence')}
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
            >
              Open Learning Academy
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Scored Assessments Section */}
      <section className="world-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[var(--accent-secondary)]" />
              Scored Assessments ({scoredAssessments.length})
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Actual recorded test scores and question accuracy from Learning Academy and diagnostic runs — never estimated or fabricated.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('learning_intelligence')}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
          >
            Take Practice Assessment
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {scoredAssessments.length === 0 ? (
          <EmptySanctuary
            title="No scored assessments recorded yet"
            description="Open Learning Academy to complete a scored SAT, IELTS, DET, Math, or CS diagnostic. Results will appear here automatically."
            actionLabel="Open Learning Academy"
            onAction={() => navigateTo('learning_intelligence')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {scoredAssessments.map((act) => {
              const a = act.assessment!;
              const pct = Math.round((a.correctCount / Math.max(1, a.totalQuestions)) * 100);
              return (
                <div key={act.id} className="world-inset p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold world-text">{act.title}</div>
                      <div className="text-[11px] world-text-muted">
                        {a.domain} · {a.topic} · {act.activityDate}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div
                        className="text-base font-semibold"
                        style={{
                          color: pct >= 75 ? 'var(--accent-sage)' : 'var(--accent-earth)',
                        }}
                      >
                        {pct}%
                      </div>
                      <div className="text-[10px] world-text-soft">
                        {a.correctCount}/{a.totalQuestions} correct
                      </div>
                    </div>
                  </div>
                  {a.conceptsMastered.length > 0 && (
                    <div className="text-[11px] world-text-muted">
                      <strong className="text-[var(--accent-sage)]">Mastered:</strong>{' '}
                      {a.conceptsMastered.join(', ')}
                    </div>
                  )}
                  {a.conceptsNeedingRevision.length > 0 && (
                    <div className="text-[11px] world-text-muted">
                      <strong className="text-[var(--accent-earth)]">Needs Revision:</strong>{' '}
                      {a.conceptsNeedingRevision.join(', ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Challenges Ledger: Verified, Unverified, Attempted, In Progress + Supporting Evidence & Challenge Editing */}
      <section className="world-panel p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Challenges, Supporting Evidence &amp; Challenge Editor
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Inspect evidence, edit challenge details, attach proof to verify an unverified completion, or log a new challenge.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {showCreateForm ? 'Close Form' : 'Add / Plan Challenge'}
          </button>
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreateChallenge}
            className="world-inset p-4 space-y-3 text-xs border border-[var(--accent-primary)]/35"
          >
            <div className="font-semibold world-text">Log or Plan a Challenge</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] world-text-soft mb-1">Challenge Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Complete 30 Calculus Integration Problems"
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] world-text-soft mb-1">Subject Category</label>
                <select
                  value={newCategoryId}
                  onChange={(e) => setNewCategoryId(e.target.value)}
                  className="world-input w-full px-3 py-2 text-xs"
                >
                  {data.settings.matrixCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {String(c.order).padStart(2, '0')}. {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] world-text-soft mb-1">Date</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="world-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] world-text-soft mb-1">Duration (Minutes)</label>
                <input
                  type="number"
                  min={0}
                  value={newMins}
                  onChange={(e) => setNewMins(e.target.value)}
                  className="world-input w-full px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] world-text-soft mb-1">Honest Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as EvidenceStatus)}
                  className="world-input w-full px-3 py-2 text-xs"
                >
                  <option value="planned">Planned (0% · 0 XP)</option>
                  <option value="started">In Progress (0 XP)</option>
                  <option value="attempted">Attempted</option>
                  <option value="completed">Completed (Unverified until evidence added)</option>
                  <option value="verified">Verified (Requires Evidence Note Below)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] world-text-soft mb-1">Description</label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Scope, difficulty, or deliverable..."
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] world-text-soft mb-1">
                  Supporting Evidence Note / Link (Required for Verified)
                </label>
                <input
                  type="text"
                  value={newEvidenceNote}
                  onChange={(e) => setNewEvidenceNote(e.target.value)}
                  placeholder="e.g. GitHub repo URL, graded score, notebook page..."
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="world-btn-soft px-3 py-1.5 rounded-lg text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save Challenge
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all_active', `All Active & Completed (${nonPlannedRecords.length})`],
              ['completed_verified', `Verified (${report.counts.completedVerified})`],
              ['completed_unverified', `Unverified (${report.counts.completedUnverified})`],
              ['attempted', `Attempted (${report.counts.attempted})`],
              ['in_progress', `In Progress (${report.counts.inProgress})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                activeFilter === key ? 'world-btn-primary' : 'world-btn-soft'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filteredActiveRecords.length === 0 ? (
          <EmptySanctuary
            title="No challenges in this status yet"
            description="Complete a Learning Academy assessment, focus challenge, or attach supporting evidence to an unverified record."
          />
        ) : (
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {filteredActiveRecords.slice(0, 40).map((rec) => {
              const meta = bucketStyle(rec.bucket);
              const StatusIcon = meta.Icon;
              const linkedActivity = activityMap.get(rec.id);
              const isExpanded = expandedId === rec.id;
              const isEditing = linkedActivity && editingActivityId === linkedActivity.id;

              return (
                <div key={rec.id} className="world-inset p-4 space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <StatusIcon
                          className="w-4 h-4 shrink-0"
                          style={{ color: meta.color }}
                        />
                        <span className="font-semibold text-sm world-text truncate">
                          {rec.title}
                        </span>
                      </div>
                      <div className="world-text-muted text-[11px] flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-6">
                        <span className="font-mono">{rec.date}</span>
                        <span>·</span>
                        <span>{rec.categoryLabel}</span>
                        <span>·</span>
                        <span style={{ color: meta.color }} className="font-medium">
                          {meta.label}
                        </span>
                        <span>·</span>
                        <span className="font-mono">
                          {rec.evidenceItems.length} evidence item
                          {rec.evidenceItems.length === 1 ? '' : 's'}
                        </span>
                        {linkedActivity && (
                          <>
                            <span>·</span>
                            <span className="font-mono">
                              {getEffectiveActivityXp(linkedActivity)} XP
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 pl-6 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                        className="world-btn-soft px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                      >
                        {isExpanded ? 'Hide Evidence' : 'Inspect Evidence'}
                      </button>
                      {linkedActivity && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEditingChallenge(linkedActivity)}
                            className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteChallenge(linkedActivity)}
                            className="p-1.5 rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                            aria-label="Delete challenge"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-[var(--world-border)] space-y-2 pl-6">
                      <div className="world-text-muted leading-relaxed">
                        Origin: <strong className="world-text">{rec.originLabel}</strong> · Status:{' '}
                        <strong className="world-text">{EVIDENCE_STATUS_LABELS[rec.status]}</strong>
                        {rec.scorePct != null ? ` · Scored ${rec.scorePct}%` : ''}
                      </div>
                      {rec.evidenceItems.length > 0 ? (
                        <ul className="space-y-1 list-disc pl-4 world-text-soft">
                          {rec.evidenceItems.map((ev, idx) => (
                            <li key={`${rec.id}_ev_${idx}`}>
                              <span className="font-medium world-text">{ev.summary}</span>
                              {ev.sourceUrl ? ` — ${ev.sourceUrl}` : ''}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-[11px] text-amber-600 dark:text-amber-300">
                          No supporting evidence attached yet. Click Edit to add an evidence note or link before marking as Verified.
                        </div>
                      )}
                    </div>
                  )}

                  {isEditing && linkedActivity && (
                    <form
                      onSubmit={handleSaveChallengeEdits}
                      className="pt-3 border-t border-[var(--world-border)] space-y-3"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] world-text-soft mb-1">Title</label>
                          <input
                            type="text"
                            required
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="world-input w-full px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] world-text-soft mb-1">Date</label>
                            <input
                              type="date"
                              value={editDate}
                              onChange={(e) => setEditDate(e.target.value)}
                              className="world-input w-full px-2 py-1.5 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] world-text-soft mb-1">Min</label>
                            <input
                              type="number"
                              min={0}
                              value={editMins}
                              onChange={(e) => setEditMins(e.target.value)}
                              className="world-input w-full px-2 py-1.5 text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] world-text-soft mb-1">Status</label>
                            <select
                              value={editStatus}
                              onChange={(e) => setEditStatus(e.target.value as EvidenceStatus)}
                              className="world-input w-full px-2 py-1.5 text-xs"
                            >
                              <option value="planned">Planned (0 XP)</option>
                              <option value="started">In Progress</option>
                              <option value="attempted">Attempted</option>
                              <option value="completed">Completed</option>
                              <option value="verified">Verified</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] world-text-soft mb-1">
                            Attach Supporting Evidence Note
                          </label>
                          <input
                            type="text"
                            value={editEvidenceNote}
                            onChange={(e) => setEditEvidenceNote(e.target.value)}
                            placeholder="e.g. Scored 92% on timed drill, verified certificate..."
                            className="world-input w-full px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] world-text-soft mb-1">
                            Evidence URL (Optional)
                          </label>
                          <input
                            type="url"
                            value={editEvidenceUrl}
                            onChange={(e) => setEditEvidenceUrl(e.target.value)}
                            placeholder="https://..."
                            className="world-input w-full px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingActivityId(null)}
                          className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="world-btn-primary inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save Challenge
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Clearly Separated Planned Activities Section (0% / 0 XP — Never Counted as Completed) */}
      <section className="world-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text flex items-center gap-2">
              <CircleDashed className="w-4 h-4 world-text-soft" />
              Planned Activities (0% Progress · Not Counted as Completed)
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              These commitments are intentionally separated from your Completed Quests and Verified Challenges until you actually complete them.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums world-text-soft">
            {plannedRecords.length} planned · 0 XP
          </span>
        </div>

        {plannedRecords.length === 0 ? (
          <div className="world-inset p-5 text-center text-xs world-text-muted">
            No planned activities waiting right now.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {plannedRecords.slice(0, 20).map((rec) => {
              const linkedAct = activityMap.get(rec.id);
              const cat = linkedAct ? catLookup.get(linkedAct.categoryId) : undefined;
              return (
                <div
                  key={rec.id}
                  className="world-inset p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                        style={{
                          border: `1.5px solid ${cat?.color ?? '#8168A8'}`,
                        }}
                      />
                      <span className="font-medium world-text truncate">{rec.title}</span>
                    </div>
                    <div className="text-[11px] world-text-muted pl-4">
                      {rec.date} · {rec.categoryLabel} · Planned (0 XP)
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-4 sm:pl-0">
                    {linkedAct && !isSubstantiatedCompletion(linkedAct.status) && (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateActivityStatus(
                            linkedAct.id,
                            'completed',
                            `Marked actually completed on ${todayIso}.`
                          );
                          notify({
                            kind: 'success',
                            title: 'Moved to Completed Challenges',
                            detail: `"${linkedAct.title}" is now completed (attach evidence to verify).`,
                          });
                        }}
                        className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Confirm Done
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigateTo('calendar')}
                      className="world-btn-soft px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                    >
                      Open in Planner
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
