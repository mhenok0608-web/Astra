import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Clock,
  History,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  ActivityRecord,
  ActivityRecordType,
  EVIDENCE_STATUS_LABELS,
  EVIDENCE_STATUS_ORDER,
  EvidenceStatus,
  MatrixCategoryItem,
} from '../types/foundation';
import { createId } from '../db/indexedDb';
import { isSubstantiatedCompletion } from '../engine/evidenceEngine';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import { TaskPerformanceCard, WeeklyActivityBarsCard } from './AnalyticsVisualizations';
import { ActivityMatrixDashboard } from './ActivityMatrixDashboard';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function FocusAndMatrixView() {
  const {
    data,
    progress,
    saveActivity,
    updateActivityStatus,
    deleteActivity,
    updateMatrixCategory,
    addCustomCategory,
    setActiveSection,
    setThemeModalOpen,
    navigationIntent,
    clearNavigationIntent,
    requestConfirm,
  } = useFoundation();

  const todayIso = toIsoDate(new Date());

  // Focus World Timer state
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [customMinutesInput, setCustomMinutesInput] = useState('25');
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [focusTitle, setFocusTitle] = useState('');
  const [focusCategoryId, setFocusCategoryId] = useState('m13');
  const [focusRelatedKey, setFocusRelatedKey] = useState('');
  const [focusEvidenceNote, setFocusEvidenceNote] = useState('');
  const [timerFeedback, setTimerFeedback] = useState<string | null>(null);
  const sessionStartRef = useRef<string | null>(null);
  const accumulatedMsRef = useRef<number>(0);
  const runStartMsRef = useRef<number | null>(null);
  const timerCardRef = useRef<HTMLElement | null>(null);
  const tasksCardRef = useRef<HTMLElement | null>(null);
  const matrixWrapperRef = useRef<HTMLDivElement | null>(null);

  // Real connectable items for Focus World sessions (Essays, Universities, Extracurriculars, Opportunities)
  const focusRelatedOptions = useMemo(() => {
    const opts: {
      key: string;
      entityType: NonNullable<ActivityRecord['relatedEntityType']>;
      entityId: string;
      label: string;
    }[] = [];
    for (const e of data.essays.filter((x) => !x.isTrashed)) {
      opts.push({
        key: `essay:${e.id}`,
        entityType: 'essay',
        entityId: e.id,
        label: `Essay: ${e.title}`,
      });
    }
    for (const u of data.universities) {
      opts.push({
        key: `university:${u.id}`,
        entityType: 'university',
        entityId: u.id,
        label: `University: ${u.name}`,
      });
    }
    for (const ec of data.extracurriculars) {
      opts.push({
        key: `extracurricular:${ec.id}`,
        entityType: 'extracurricular',
        entityId: ec.id,
        label: `Project/Activity: ${ec.title}`,
      });
    }
    for (const opp of data.opportunities) {
      opts.push({
        key: `opportunity:${opp.id}`,
        entityType: 'opportunity',
        entityId: opp.id,
        label: `Scholarship/Opp: ${opp.title}`,
      });
    }
    return opts;
  }, [data.essays, data.universities, data.extracurriculars, data.opportunities]);

  useEffect(() => {
    if (!navigationIntent?.focusAnchor && !navigationIntent?.focusCategoryId) return;
    const anchor = navigationIntent.focusAnchor;
    if (navigationIntent.focusCategoryId) {
      setFocusCategoryId(navigationIntent.focusCategoryId);
    }
    clearNavigationIntent();
    if (anchor) {
      window.setTimeout(() => {
        const target =
          anchor === 'timer'
            ? timerCardRef.current
            : anchor === 'tasks'
            ? tasksCardRef.current
            : matrixWrapperRef.current;
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, [navigationIntent, clearNavigationIntent]);

  // FocusMate Today's Task List quick add
  const [todayTaskTitle, setTodayTaskTitle] = useState('');
  const [todayTaskCatId, setTodayTaskCatId] = useState('m01');

  // FocusMate Mini Calendar state
  const [miniCalDate, setMiniCalDate] = useState(() => new Date());
  const [miniCalSelectedIso, setMiniCalSelectedIso] = useState(todayIso);

  // Manual Activity Recorder state
  const [actTitle, setActTitle] = useState('');
  const [actDesc, setActDesc] = useState('');
  const [actCatId, setActCatId] = useState('m01');
  const [actType, setActType] = useState<ActivityRecordType>('study_session');
  const [actStatus, setActStatus] = useState<EvidenceStatus>('planned');
  const [actDate, setActDate] = useState(todayIso);
  const [actDuration, setActDuration] = useState('');
  const [actEvidence, setActEvidence] = useState('');

  // Matrix customizer state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [newCustomLabel, setNewCustomLabel] = useState('');
  const [newCustomColor, setNewCustomColor] = useState('#B56576');
  const [newCustomDomain, setNewCustomDomain] =
    useState<MatrixCategoryItem['domain']>('Global Scholar');

  // Filter & History inspection
  const [statusFilter, setStatusFilter] = useState<'all' | EvidenceStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [inspectedRecordId, setInspectedRecordId] = useState<string | null>(null);

  useEffect(() => {
    if (!isRunning) return;
    if (runStartMsRef.current === null) {
      runStartMsRef.current = Date.now();
    }
    const totalTargetSec = targetMinutes * 60;
    const syncClock = () => {
      const activeDeltaMs = runStartMsRef.current !== null ? Date.now() - runStartMsRef.current : 0;
      const totalElapsedSec = Math.floor((accumulatedMsRef.current + activeDeltaMs) / 1000);
      const clampedElapsed = Math.min(totalTargetSec, Math.max(0, totalElapsedSec));
      const nextRemaining = Math.max(0, totalTargetSec - clampedElapsed);
      setElapsedSeconds(clampedElapsed);
      setRemainingSeconds(nextRemaining);
      if (nextRemaining <= 0) {
        accumulatedMsRef.current = totalTargetSec * 1000;
        runStartMsRef.current = null;
        setIsRunning(false);
      }
    };
    syncClock();
    const id = window.setInterval(syncClock, 250);
    return () => window.clearInterval(id);
  }, [isRunning, targetMinutes]);

  useEffect(() => {
    if (!isRunning && remainingSeconds === 0 && elapsedSeconds > 0 && sessionStartRef.current) {
      const mins = Math.max(1, Math.round(elapsedSeconds / 60));
      const startIso = sessionStartRef.current;
      sessionStartRef.current = null;
      accumulatedMsRef.current = 0;
      runStartMsRef.current = null;
      const now = new Date().toISOString();
      const cat = data.settings.matrixCategories.find((c) => c.id === focusCategoryId);
      const matchedRel = focusRelatedOptions.find((o) => o.key === focusRelatedKey);
      saveActivity(
        {
          dedupeKey: `focus_complete_${startIso}`,
          categoryId: focusCategoryId,
          module: 'focus',
          recordType: 'study_session',
          title: focusTitle.trim() || `Focus Session: ${cat?.label ?? 'Deep Work'}`,
          description: `Completed full ${mins}-minute Focus World timer session.`,
          learningOutcome: focusEvidenceNote.trim() || undefined,
          status: 'completed',
          activityDate: now.slice(0, 10),
          startTime: startIso,
          endTime: now,
          durationMinutes: mins,
          subject: cat?.shortLabel,
          relatedEntityType: matchedRel?.entityType,
          relatedEntityId: matchedRel?.entityId,
          relatedEntityLabel: matchedRel?.label,
          evidence: [
            {
              id: createId('ev'),
              type: 'timer_log',
              summary:
                focusEvidenceNote.trim() || `Verified ${mins} min Focus World countdown completion.`,
              createdAt: now,
            },
          ],
          sourceInfo: { originModule: 'focus', sourceType: 'timer_verified' },
        },
        `Completed ${mins}-minute Focus World session.`
      ).then(() => {
        setTimerFeedback(
          `Completed ${mins}-minute focus session saved to Focus World, My 12 Learning Hours, Calendar, and Analytics.`
        );
        setElapsedSeconds(0);
        setRemainingSeconds(targetMinutes * 60);
        setFocusEvidenceNote('');
      });
    }
  }, [
    isRunning,
    remainingSeconds,
    elapsedSeconds,
    focusCategoryId,
    focusTitle,
    focusRelatedKey,
    focusRelatedOptions,
    focusEvidenceNote,
    targetMinutes,
    data.settings.matrixCategories,
    saveActivity,
  ]);

  const handleStartPause = () => {
    setTimerFeedback(null);
    if (!isRunning) {
      if (!sessionStartRef.current) {
        sessionStartRef.current = new Date().toISOString();
      }
      runStartMsRef.current = Date.now();
      setIsRunning(true);
    } else {
      if (runStartMsRef.current !== null) {
        accumulatedMsRef.current += Date.now() - runStartMsRef.current;
        runStartMsRef.current = null;
      }
      setIsRunning(false);
    }
  };

  const handleStopEarlyAndLog = async (markCompleted: boolean) => {
    let totalMs = accumulatedMsRef.current;
    if (isRunning && runStartMsRef.current !== null) {
      totalMs += Date.now() - runStartMsRef.current;
    }
    runStartMsRef.current = null;
    accumulatedMsRef.current = 0;
    setIsRunning(false);
    const exactElapsedSec = Math.max(elapsedSeconds, Math.floor(totalMs / 1000));
    const actualMins = Math.floor(exactElapsedSec / 60);
    if (exactElapsedSec < 60 && !markCompleted) {
      setTimerFeedback(
        'Under 1 minute elapsed — nothing logged. A visible timer never counts as completed study time.'
      );
      sessionStartRef.current = null;
      setElapsedSeconds(0);
      setRemainingSeconds(targetMinutes * 60);
      return;
    }

    const minsToRecord = Math.max(1, actualMins);
    const startIso =
      sessionStartRef.current ?? new Date(Date.now() - minsToRecord * 60000).toISOString();
    sessionStartRef.current = null;
    const now = new Date().toISOString();
    const cat = data.settings.matrixCategories.find((c) => c.id === focusCategoryId);
    const matchedRel = focusRelatedOptions.find((o) => o.key === focusRelatedKey);

    const status: EvidenceStatus = markCompleted ? 'completed' : 'attempted';
    await saveActivity(
      {
        dedupeKey: `focus_stop_${startIso}`,
        categoryId: focusCategoryId,
        module: 'focus',
        recordType: 'study_session',
        title: focusTitle.trim() || `Focus Session: ${cat?.label ?? 'Study'}`,
        description: markCompleted
          ? `Concluded verified ${minsToRecord}-minute focus session.`
          : `Stopped early after ${minsToRecord} min (target ${targetMinutes} min). Logged transparently as Attempted (0 XP).`,
        learningOutcome: focusEvidenceNote.trim() || undefined,
        status,
        activityDate: now.slice(0, 10),
        startTime: startIso,
        endTime: now,
        durationMinutes: minsToRecord,
        subject: cat?.shortLabel,
        relatedEntityType: matchedRel?.entityType,
        relatedEntityId: matchedRel?.entityId,
        relatedEntityLabel: matchedRel?.label,
        evidence: [
          {
            id: createId('ev'),
            type: 'timer_log',
            summary:
              focusEvidenceNote.trim() ||
              `Timer elapsed ${minsToRecord} min of ${targetMinutes} min target.`,
            createdAt: now,
          },
        ],
        sourceInfo: { originModule: 'focus', sourceType: 'timer_verified' },
      },
      `Focus World session logged as ${status} (${minsToRecord} min).`
    );

    setTimerFeedback(
      markCompleted
        ? `Logged ${minsToRecord} min as Completed (connected to My 12 Learning Hours, Calendar & Analytics).`
        : `Stopped early: logged ${minsToRecord} min as Attempted (0 XP, excluded from completed study time).`
    );
    setElapsedSeconds(0);
    setRemainingSeconds(targetMinutes * 60);
    setFocusEvidenceNote('');
  };

  const handleSelectPreset = (mins: number) => {
    if (isRunning) return;
    const clamped = Math.max(1, Math.min(360, Math.round(mins)));
    setTargetMinutes(clamped);
    setCustomMinutesInput(String(clamped));
    setRemainingSeconds(clamped * 60);
    setElapsedSeconds(0);
    accumulatedMsRef.current = 0;
    runStartMsRef.current = null;
    sessionStartRef.current = null;
  };

  const handleApplyCustomDuration = () => {
    if (isRunning) return;
    const parsed = parseInt(customMinutesInput, 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      setCustomMinutesInput(String(targetMinutes));
      return;
    }
    handleSelectPreset(Math.min(360, parsed));
  };

  const formatClock = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // FocusMate Today's Task List derived strictly from real stored records for selected mini-calendar day
  const selectedDayTasks = useMemo(
    () =>
      data.activities
        .filter((a) => a.activityDate === miniCalSelectedIso)
        .sort((a, b) => Number(isSubstantiatedCompletion(a.status)) - Number(isSubstantiatedCompletion(b.status))),
    [data.activities, miniCalSelectedIso]
  );

  const todayVerifiedMinutes = useMemo(
    () =>
      data.activities
        .filter((a) => a.activityDate === todayIso && isSubstantiatedCompletion(a.status))
        .reduce((s, a) => s + (a.durationMinutes ?? 0), 0),
    [data.activities, todayIso]
  );

  const handleAddTodayTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!todayTaskTitle.trim()) return;
    await saveActivity({
      categoryId: todayTaskCatId,
      module: 'focus',
      recordType: 'study_session',
      title: todayTaskTitle.trim(),
      description: `Added to Focus Workspace task list for ${miniCalSelectedIso} (Planned — 0% counted until completed).`,
      status: 'planned',
      activityDate: miniCalSelectedIso,
      durationMinutes: null,
      evidence: [],
      sourceInfo: { originModule: 'focus', sourceType: 'user_recorded' },
    });
    setTodayTaskTitle('');
  };

  // Mini Calendar grid cells
  const miniCalDays = useMemo(() => {
    const year = miniCalDate.getFullYear();
    const month = miniCalDate.getMonth();
    const first = new Date(year, month, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({ iso: toIsoDate(d), day: d.getDate(), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIsoDate(new Date(year, month, d)), day: d, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const d = new Date(year, month + 1, cells.length - (startWeekday + daysInMonth) + 1);
      cells.push({ iso: toIsoDate(d), day: d.getDate(), inMonth: false });
    }
    return cells;
  }, [miniCalDate]);

  const dateHasStatus = useMemo(() => {
    const map = new Map<string, { completed: number; planned: number }>();
    for (const a of data.activities) {
      const prev = map.get(a.activityDate) ?? { completed: 0, planned: 0 };
      if (isSubstantiatedCompletion(a.status)) prev.completed += 1;
      else prev.planned += 1;
      map.set(a.activityDate, prev);
    }
    return map;
  }, [data.activities]);

  const handleManualActivitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actTitle.trim()) return;
    const now = new Date().toISOString();
    const parsedMins = actDuration.trim() ? Math.max(0, parseInt(actDuration, 10)) : null;

    await saveActivity({
      categoryId: actCatId,
      module: 'matrix',
      recordType: actType,
      title: actTitle.trim(),
      description: actDesc.trim() || 'Recorded via Personal Activity Ledger.',
      status: actStatus,
      activityDate: actDate,
      durationMinutes: Number.isFinite(parsedMins) ? parsedMins : null,
      evidence: actEvidence.trim()
        ? [
            {
              id: createId('ev'),
              type: 'note',
              summary: actEvidence.trim(),
              createdAt: now,
              verifiedAt: actStatus === 'verified' ? now : undefined,
            },
          ]
        : [],
      sourceInfo: { originModule: 'matrix', sourceType: 'user_recorded' },
    });

    setActTitle('');
    setActDesc('');
    setActDuration('');
    setActEvidence('');
  };

  const handleAddCustomCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomLabel.trim()) return;
    await addCustomCategory(newCustomLabel, newCustomColor, newCustomDomain);
    setNewCustomLabel('');
  };

  const filteredActivities = data.activities.filter((a) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && a.categoryId !== categoryFilter) return false;
    return true;
  });

  const inspectedRecord: ActivityRecord | undefined = inspectedRecordId
    ? data.activities.find((a) => a.id === inspectedRecordId)
    : undefined;

  // Historical Focus Analytics derived strictly from Focus sessions (never counts planned or attempted time)
  const focusAnalytics = useMemo(() => {
    const focusRecords = data.activities.filter(
      (a) =>
        (a.module === 'focus' || a.categoryId === 'm13') &&
        a.recordType === 'study_session'
    );
    const verifiedSessions = focusRecords.filter(
      (a) => isSubstantiatedCompletion(a.status) && (a.durationMinutes ?? 0) > 0
    );
    const attemptedSessions = focusRecords.filter((a) => a.status === 'attempted');
    const plannedCount = focusRecords.filter((a) => a.status === 'planned').length;
    const totalVerifiedMinutes = verifiedSessions.reduce(
      (sum, a) => sum + (a.durationMinutes ?? 0),
      0
    );
    const avgBlockMinutes =
      verifiedSessions.length > 0
        ? Math.round(totalVerifiedMinutes / verifiedSessions.length)
        : 0;
    const concludedCount = verifiedSessions.length + attemptedSessions.length;
    const completionRatePct =
      concludedCount > 0 ? Math.round((verifiedSessions.length / concludedCount) * 100) : null;

    const subjectTotals = new Map<
      string,
      { categoryId: string; label: string; color: string; minutes: number; sessions: number }
    >();
    for (const s of verifiedSessions) {
      const cat = data.settings.matrixCategories.find((c) => c.id === s.categoryId);
      const prev = subjectTotals.get(s.categoryId) ?? {
        categoryId: s.categoryId,
        label: cat?.shortLabel ?? s.subject ?? 'Focus World',
        color: cat?.color ?? '#8168A8',
        minutes: 0,
        sessions: 0,
      };
      prev.minutes += s.durationMinutes ?? 0;
      prev.sessions += 1;
      subjectTotals.set(s.categoryId, prev);
    }

    const bySubject = Array.from(subjectTotals.values()).sort((a, b) => b.minutes - a.minutes);
    const recentSessions = focusRecords
      .filter((a) => a.status !== 'planned')
      .slice(0, 6);

    return {
      verifiedCount: verifiedSessions.length,
      attemptedCount: attemptedSessions.length,
      plannedCount,
      totalVerifiedMinutes,
      avgBlockMinutes,
      completionRatePct,
      bySubject,
      recentSessions,
    };
  }, [data.activities, data.settings.matrixCategories]);

  // Focus Ring math
  const totalSec = targetMinutes * 60;
  const ringProgress = totalSec > 0 ? Math.min(1, Math.max(0, 1 - remainingSeconds / totalSec)) : 0;
  const ringRadius = 68;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const activeFocusCat = data.settings.matrixCategories.find((c) => c.id === focusCategoryId);
  const studentName = data.studentProfile.displayName?.trim();

  return (
    <div className="space-y-8">
      {/* Friendly Welcome Hero Banner */}
      <EnvironmentHero
        environment="laboratory"
        compact
        kicker="FocusMate-Inspired Academic Workspace · Connected Ledger"
        title={
          studentName
            ? `${studentName}'s Focus World & 19-Item Activity Matrix`
            : 'Focus World, Today’s Tasks & 19-Item Activity Matrix'
        }
        description="A calm, personalized focus studio combining a genuine session timer, interactive mini calendar, today's task list, weekly productivity bars, and your complete 19-item matrix."
        metaLine={`Today verified: ${todayVerifiedMinutes > 0 ? `${todayVerifiedMinutes} min` : '0 min'} · Total verified: ${progress.totalVerifiedActivities} · ${progress.totalXp} XP`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSection('learning_hours')}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              My 12 Learning Hours
            </button>
            <button
              type="button"
              onClick={() => setThemeModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[#FAF5EE]/15 hover:bg-[#FAF5EE]/24 text-[#FAF6EE] border border-[#F1CFD6]/35 backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-[#F1CFD6]" />
              Customize Colors
            </button>
          </div>
        }
      />

      {/* PART 6 — FOCUSMATE-INSPIRED WORKSPACE GRID: Focus Timer + Today's Tasks + Mini Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Focus Timer Card with Circular Ring */}
        <section
          id="focus-timer-section"
          ref={timerCardRef}
          className="lg:col-span-5 world-panel p-6 space-y-5 scroll-mt-24"
        >
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  Focus Timer
                </h2>
                <p className="text-xs world-text-muted">
                  Presets or any custom duration (1–360 min) · Only completed sessions count
                </p>
              </div>
              <div className="flex items-center gap-0.5 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
                {[15, 25, 50, 90].map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={isRunning}
                    onClick={() => handleSelectPreset(m)}
                    className={`px-2.5 py-1 text-xs font-mono rounded-lg transition-colors cursor-pointer ${
                      targetMinutes === m
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-xs font-medium'
                        : 'world-text-muted hover:text-[var(--world-text)]'
                    } disabled:opacity-50`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            {/* Stage 5.4 Part D & 5.4.6 — Custom Duration Input with quick 27m & 60m custom options */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs world-inset px-3 py-2">
              <div className="flex items-center gap-2">
                <label htmlFor="focus-custom-minutes" className="world-text-muted whitespace-nowrap">
                  Custom (min):
                </label>
                {[27, 60].map((cm) => (
                  <button
                    key={cm}
                    type="button"
                    disabled={isRunning}
                    onClick={() => handleSelectPreset(cm)}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
                      targetMinutes === cm
                        ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] world-text font-semibold'
                        : 'border-[var(--world-border)] world-text-muted hover:text-[var(--world-text)]'
                    }`}
                  >
                    {cm}m
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  id="focus-custom-minutes"
                  type="number"
                  min={1}
                  max={360}
                  disabled={isRunning}
                  value={customMinutesInput}
                  onChange={(e) => setCustomMinutesInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCustomDuration();
                    }
                  }}
                  placeholder="e.g. 27"
                  className="world-input w-20 px-2.5 py-1 text-xs font-mono tabular-nums disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={handleApplyCustomDuration}
                  className="world-btn-soft px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer disabled:opacity-50"
                >
                  Set
                </button>
              </div>
            </div>
          </div>

          {/* Circular Chronometer Dial */}
          <div className="py-4 flex flex-col items-center justify-center rounded-2xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--world-border)"
                  strokeWidth="8"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={ringRadius}
                  fill="none"
                  stroke={activeFocusCat?.color ?? 'var(--accent-primary)'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - ringProgress)}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <div className="text-4xl font-mono font-semibold tabular-nums tracking-tight world-text">
                  {formatClock(remainingSeconds)}
                </div>
                <div className="mt-1 text-[11px] font-mono tabular-nums world-text-muted">
                  Elapsed {formatClock(elapsedSeconds)}
                </div>
              </div>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs world-text-muted">
              <span
                className="w-2.5 h-2.5 rounded-xs"
                style={{ backgroundColor: activeFocusCat?.color ?? 'var(--accent-primary)' }}
              />
              <span>{activeFocusCat?.shortLabel ?? 'Focus World'}</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs world-text-muted mb-1">
                  Subject / Activity &amp; Color
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={focusCategoryId}
                    onChange={(e) => setFocusCategoryId(e.target.value)}
                    className="world-input flex-1 min-w-0 px-2.5 py-2 text-xs"
                  >
                    {data.settings.matrixCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {String(c.order).padStart(2, '0')}. {c.label}
                      </option>
                    ))}
                  </select>
                  {activeFocusCat && (
                    <label
                      className="inline-flex items-center justify-center p-1.5 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] cursor-pointer shrink-0"
                      title={`Customize color for ${activeFocusCat.label} across charts and calendar`}
                    >
                      <input
                        type="color"
                        aria-label={`Subject color for ${activeFocusCat.label}`}
                        value={activeFocusCat.color}
                        onChange={(e) =>
                          updateMatrixCategory({ ...activeFocusCat, color: e.target.value })
                        }
                        className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                      />
                    </label>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs world-text-muted mb-1">Session Topic</label>
                <input
                  type="text"
                  value={focusTitle}
                  onChange={(e) => setFocusTitle(e.target.value)}
                  placeholder="e.g., SAT Math Set 2"
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs world-text-muted mb-1">
                Connect to Lesson, Essay, Project, or University Research (optional)
              </label>
              <select
                value={focusRelatedKey}
                onChange={(e) => setFocusRelatedKey(e.target.value)}
                className="world-input w-full px-3 py-2 text-xs"
              >
                <option value="">Standalone study session</option>
                {focusRelatedOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs world-text-muted mb-1">
                What I Worked On / Learning Outcome (optional)
              </label>
              <input
                type="text"
                value={focusEvidenceNote}
                onChange={(e) => setFocusEvidenceNote(e.target.value)}
                placeholder="e.g., Solved exercises 1–20 in Calculus Ch. 3"
                className="world-input w-full px-3 py-2 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleStartPause}
                className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl"
              >
                {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isRunning ? 'Pause' : elapsedSeconds > 0 ? 'Resume' : 'Start Focus'}
              </button>

              {elapsedSeconds > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => handleStopEarlyAndLog(false)}
                    className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl"
                  >
                    <Square className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
                    Stop (Attempted)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStopEarlyAndLog(true)}
                    className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl"
                  >
                    <Check className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                    Finish &amp; Verify
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setElapsedSeconds(0);
                  setRemainingSeconds(targetMinutes * 60);
                  accumulatedMsRef.current = 0;
                  runStartMsRef.current = null;
                  sessionStartRef.current = null;
                  setTimerFeedback(null);
                }}
                className="world-btn-soft inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {timerFeedback && (
              <div className="world-inset motion-tab-enter p-3 text-xs world-text-muted">{timerFeedback}</div>
            )}
          </div>
        </section>

        {/* FocusMate Today's Task List Card */}
        <section
          id="focus-tasks-section"
          ref={tasksCardRef}
          className="lg:col-span-4 world-panel p-6 space-y-4 scroll-mt-24"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                {miniCalSelectedIso === todayIso ? "Today's Tasks" : `Tasks · ${miniCalSelectedIso}`}
              </h2>
              <p className="text-xs world-text-muted">
                Connected directly to Calendar &amp; Matrix (planned stays 0% until completed)
              </p>
            </div>
            {miniCalSelectedIso !== todayIso && (
              <button
                type="button"
                onClick={() => setMiniCalSelectedIso(todayIso)}
                className="text-xs font-medium hover:underline whitespace-nowrap"
                style={{ color: 'var(--accent-primary)' }}
              >
                Back to Today
              </button>
            )}
          </div>

          <form onSubmit={handleAddTodayTask} className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={todayTaskTitle}
                onChange={(e) => setTodayTaskTitle(e.target.value)}
                placeholder="Add a planned study task..."
                className="world-input flex-1 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="world-btn-primary px-3 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
                aria-label="Add task"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <select
              aria-label="Task category"
              value={todayTaskCatId}
              onChange={(e) => setTodayTaskCatId(e.target.value)}
              className="world-input w-full px-2.5 py-1.5 text-xs"
            >
              {data.settings.matrixCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {String(c.order).padStart(2, '0')}. {c.shortLabel}
                </option>
              ))}
            </select>
          </form>

          {selectedDayTasks.length === 0 ? (
            <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] space-y-1.5">
              <div className="text-xs font-medium world-text">No tasks recorded for {miniCalSelectedIso}</div>
              <p className="text-[11px] world-text-muted">
                Add a genuine task above or complete a Focus Timer block. Nothing is invented.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {selectedDayTasks.map((task) => {
                const cat = data.settings.matrixCategories.find((c) => c.id === task.categoryId);
                const done = isSubstantiatedCompletion(task.status);
                return (
                  <div
                    key={task.id}
                    className="world-inset hover:border-[var(--world-border-strong)] p-3 flex items-start justify-between gap-2.5 text-xs transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          updateActivityStatus(
                            task.id,
                            done ? 'planned' : 'completed',
                            done
                              ? 'Reverted to planned.'
                              : `Completed from Focus Workspace task list on ${miniCalSelectedIso}.`
                          )
                        }
                        aria-label={done ? `Mark ${task.title} as planned` : `Mark ${task.title} as completed`}
                        className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-transform active:scale-90 cursor-pointer ${
                          done ? 'world-check-pop' : ''
                        }`}
                        style={{
                          backgroundColor: done ? cat?.color ?? 'var(--accent-sage)' : 'transparent',
                          borderColor: cat?.color ?? 'var(--accent-primary)',
                          color: '#FFFDF9',
                        }}
                      >
                        {done && <Check className="w-3 h-3" />}
                      </button>
                      <div className="min-w-0">
                        <div
                          className={`font-medium truncate ${
                            done ? 'line-through world-text-soft' : 'world-text'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="text-[11px] world-text-muted flex items-center gap-1.5 mt-0.5">
                          <span>{cat?.shortLabel ?? task.categoryId}</span>
                          <span>·</span>
                          <span>{EVIDENCE_STATUS_LABELS[task.status]}</span>
                          {task.durationMinutes ? (
                            <>
                              <span>·</span>
                              <span className="font-mono">{task.durationMinutes}m</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {!done && (
                      <button
                        type="button"
                        onClick={() => {
                          setFocusCategoryId(task.categoryId);
                          setFocusTitle(task.title);
                          timerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }}
                        className="text-[11px] font-medium hover:underline shrink-0"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        Focus
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* FocusMate Mini Calendar Card + Task Performance */}
        <div className="lg:col-span-3 space-y-5">
          <section className="world-panel p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="text-sm font-serif-display font-semibold world-text">
                {miniCalDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setMiniCalDate(new Date(miniCalDate.getFullYear(), miniCalDate.getMonth() - 1, 1))
                  }
                  className="world-btn-soft p-1 rounded-lg"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMiniCalDate(new Date(miniCalDate.getFullYear(), miniCalDate.getMonth() + 1, 1))
                  }
                  className="world-btn-soft p-1 rounded-lg"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium world-text-soft">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div key={i}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {miniCalDays.map((cell) => {
                const stat = dateHasStatus.get(cell.iso);
                const isSelected = miniCalSelectedIso === cell.iso;
                const isToday = cell.iso === todayIso;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setMiniCalSelectedIso(cell.iso)}
                    className={`aspect-square rounded-lg text-[11px] font-mono tabular-nums flex flex-col items-center justify-center transition-colors relative ${
                      isSelected
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] font-semibold'
                        : isToday
                        ? 'bg-[var(--accent-primary-soft)] world-text font-semibold'
                        : 'hover:bg-[var(--world-surface-soft)] world-text'
                    } ${!cell.inMonth ? 'opacity-35' : ''}`}
                  >
                    <span>{cell.day}</span>
                    {stat && (
                      <span className="flex gap-0.5 mt-0.5">
                        {stat.completed > 0 && (
                          <span
                            className="w-1 h-1 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--accent-primary-text)'
                                : 'var(--accent-sage)',
                            }}
                          />
                        )}
                        {stat.planned > 0 && (
                          <span
                            className="w-1 h-1 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--accent-primary-text)'
                                : 'var(--accent-secondary)',
                            }}
                          />
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('calendar')}
              className="w-full world-btn-soft py-1.5 text-xs font-medium rounded-xl inline-flex items-center justify-center gap-1.5"
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              Open Full Calendar
            </button>
          </section>

          <TaskPerformanceCard defaultTimeframe="weekly" />
        </div>
      </div>

      {/* STAGE 5.4.6 — HISTORICAL FOCUS ANALYTICS (Verified Focus Blocks Only; Planned & Attempted Never Inflate Study Hours) */}
      <section className="world-panel p-6 space-y-5" id="historical-focus-analytics">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Historical Focus Analytics
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Accurate elapsed-time analytics across your Focus World sessions — planned tasks and early-stopped Attempted runs are excluded from completed study totals.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('learning_hours')}
            className="world-btn-soft px-3 py-1.5 text-xs font-medium rounded-xl cursor-pointer whitespace-nowrap"
          >
            Open My 12 Learning Hours
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="world-inset p-3.5">
            <div className="world-text-soft">Verified Focus Time</div>
            <div className="mt-1 text-lg font-mono font-semibold tabular-nums world-text">
              {focusAnalytics.totalVerifiedMinutes > 0
                ? `${(focusAnalytics.totalVerifiedMinutes / 60).toFixed(1)} hrs`
                : 'No data yet'}
            </div>
            <div className="text-[11px] world-text-muted mt-0.5 font-mono tabular-nums">
              {focusAnalytics.totalVerifiedMinutes} min completed
            </div>
          </div>
          <div className="world-inset p-3.5">
            <div className="world-text-soft">Completed Blocks</div>
            <div className="mt-1 text-lg font-mono font-semibold tabular-nums world-text">
              {focusAnalytics.verifiedCount}
            </div>
            <div className="text-[11px] world-text-muted mt-0.5">
              {focusAnalytics.attemptedCount} stopped early · {focusAnalytics.plannedCount} planned
            </div>
          </div>
          <div className="world-inset p-3.5">
            <div className="world-text-soft">Average Focus Block</div>
            <div className="mt-1 text-lg font-mono font-semibold tabular-nums world-text">
              {focusAnalytics.avgBlockMinutes > 0 ? `${focusAnalytics.avgBlockMinutes} min` : 'No data yet'}
            </div>
            <div className="text-[11px] world-text-muted mt-0.5">
              Mean verified duration
            </div>
          </div>
          <div className="world-inset p-3.5">
            <div className="world-text-soft">Session Completion Rate</div>
            <div className="mt-1 text-lg font-mono font-semibold tabular-nums world-text">
              {focusAnalytics.completionRatePct !== null
                ? `${focusAnalytics.completionRatePct}%`
                : 'No data yet'}
            </div>
            <div className="text-[11px] world-text-muted mt-0.5">
              Verified / (Verified + Attempted)
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-2.5">
            <div className="text-xs font-semibold world-text">Verified Focus Hours by Subject</div>
            {focusAnalytics.bySubject.length === 0 ? (
              <div className="world-inset p-4 text-xs world-text-muted">
                No completed Focus Timer sessions recorded yet. Finish a focus block above to see your subject color breakdown here.
              </div>
            ) : (
              <div className="space-y-2">
                {focusAnalytics.bySubject.map((sub) => {
                  const pct =
                    focusAnalytics.totalVerifiedMinutes > 0
                      ? Math.round((sub.minutes / focusAnalytics.totalVerifiedMinutes) * 100)
                      : 0;
                  return (
                    <div key={sub.categoryId} className="world-inset p-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: sub.color }}
                          />
                          <span className="font-medium world-text truncate">{sub.label}</span>
                        </div>
                        <span className="font-mono tabular-nums world-text-muted shrink-0">
                          {sub.minutes}m ({pct}%) · {sub.sessions}x
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[var(--world-surface)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: sub.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-2.5">
            <div className="text-xs font-semibold world-text">Recent Focus History</div>
            {focusAnalytics.recentSessions.length === 0 ? (
              <div className="world-inset p-4 text-xs world-text-muted">
                No concluded focus sessions yet. Completed and early-stopped sessions appear here with exact elapsed minutes.
              </div>
            ) : (
              <div className="space-y-2">
                {focusAnalytics.recentSessions.map((rec) => {
                  const cat = data.settings.matrixCategories.find((c) => c.id === rec.categoryId);
                  const verified = isSubstantiatedCompletion(rec.status);
                  return (
                    <div
                      key={rec.id}
                      className="world-inset px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: cat?.color ?? '#8168A8' }}
                          />
                          <span className="font-medium world-text truncate">{rec.title}</span>
                        </div>
                        <div className="text-[11px] world-text-muted pl-4">
                          {rec.activityDate} · {cat?.shortLabel ?? rec.subject ?? 'Focus'} ·{' '}
                          <span
                            style={{
                              color: verified ? 'var(--accent-sage)' : 'var(--accent-earth)',
                            }}
                          >
                            {EVIDENCE_STATUS_LABELS[rec.status]}
                          </span>
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums text-[11px] shrink-0">
                        <div className="world-text">{rec.durationMinutes ?? 0}m</div>
                        <div className="world-text-soft">
                          {rec.xpAwarded > 0 ? `+${rec.xpAwarded} XP` : '0 XP'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Weekly Productivity Bars + Manual Activity Recorder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6">
          <WeeklyActivityBarsCard />
        </div>

        {/* Personal Activity Recorder */}
        <section className="lg:col-span-6 world-panel p-6">
          <h2 className="font-serif-display text-lg font-semibold world-text">
            Record Personal Activity
          </h2>
          <p className="text-xs world-text-muted mt-0.5 mb-4">
            Distinguish explicitly between Planned, Started, Attempted, Completed, Assessed, and
            Verified
          </p>

          <form onSubmit={handleManualActivitySubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs world-text-muted mb-1">Activity Title *</label>
              <input
                type="text"
                required
                value={actTitle}
                onChange={(e) => setActTitle(e.target.value)}
                placeholder="e.g., Completed MIT CS Curriculum Comparison"
                className="world-input w-full px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs world-text-muted mb-1">
                  19-Item Matrix Category
                </label>
                <select
                  value={actCatId}
                  onChange={(e) => setActCatId(e.target.value)}
                  className="world-input w-full px-3 py-2 text-sm"
                >
                  {data.settings.matrixCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {String(c.order).padStart(2, '0')}. {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs world-text-muted mb-1">Record Type</label>
                <select
                  value={actType}
                  onChange={(e) => setActType(e.target.value as ActivityRecordType)}
                  className="world-input w-full px-3 py-2 text-sm"
                >
                  <option value="study_session">Study Session</option>
                  <option value="lesson">Lesson / Coursework</option>
                  <option value="exercise">Exercise / Problem Set</option>
                  <option value="project_milestone">Project Milestone</option>
                  <option value="business_lesson">Business / Entrepreneurship</option>
                  <option value="university_research">University Research</option>
                  <option value="scholarship_research">Scholarship Research</option>
                  <option value="quest_completion">Quest Completion</option>
                  <option value="reading_progress">Textbook / Reading</option>
                  <option value="custom">Other Recorded Activity</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs world-text-muted mb-1">Evidence Status</label>
                <select
                  value={actStatus}
                  onChange={(e) => setActStatus(e.target.value as EvidenceStatus)}
                  className="world-input w-full px-3 py-2 text-sm"
                >
                  {EVIDENCE_STATUS_ORDER.map((st) => (
                    <option key={st} value={st}>
                      {EVIDENCE_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs world-text-muted mb-1">Actual Activity Date</label>
                <input
                  type="date"
                  value={actDate}
                  onChange={(e) => setActDate(e.target.value)}
                  className="world-input w-full px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs world-text-muted mb-1">Duration (min)</label>
                <input
                  type="number"
                  min={0}
                  max={720}
                  value={actDuration}
                  onChange={(e) => setActDuration(e.target.value)}
                  placeholder="Optional"
                  className="world-input w-full px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs world-text-muted mb-1">Description &amp; Notes</label>
              <input
                type="text"
                value={actDesc}
                onChange={(e) => setActDesc(e.target.value)}
                placeholder="What specifically happened or is planned?"
                className="world-input w-full px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs world-text-muted mb-1">
                Supporting Evidence (required for Verified status)
              </label>
              <input
                type="text"
                value={actEvidence}
                onChange={(e) => setActEvidence(e.target.value)}
                placeholder="Link, page numbers, artifact reference, or verification note"
                className="world-input w-full px-3 py-2 text-sm"
              />
            </div>

            <div className="pt-1 flex items-center justify-between gap-3">
              <span className="text-[11px] world-text-soft">
                {isSubstantiatedCompletion(actStatus)
                  ? 'Will count toward verified history & calendar.'
                  : 'Planned/Started/Attempted earn 0 XP and 0 completed minutes.'}
              </span>
              <button
                type="submit"
                className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Save Record
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* PART 3 — Prominent Interactive 19-Item Core Activity Matrix Dashboard */}
      <div id="focus-matrix-section" ref={matrixWrapperRef} className="scroll-mt-24">
        <ActivityMatrixDashboard
          onSelectForFocus={(catId) => {
            setFocusCategoryId(catId);
            timerCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      </div>

      {/* Connected Personal Activity Ledger with Immutable History */}
      <section className="world-panel p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Connected Personal Activity Ledger
            </h2>
            <p className="text-xs world-text-muted">
              Inspect, update status truthfully, and audit full change history without silently
              overwriting prior records
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | EvidenceStatus)}
              className="world-input px-3 py-1.5 text-xs"
            >
              <option value="all">All Statuses</option>
              {EVIDENCE_STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {EVIDENCE_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="world-input px-3 py-1.5 text-xs"
            >
              <option value="all">All 19+ Categories</option>
              {data.settings.matrixCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {String(c.order).padStart(2, '0')}. {c.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredActivities.length === 0 ? (
          <EmptySanctuary
            title="No matching activity records found"
            description="Complete a Focus Timer session or record an activity above to populate your ledger."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--world-border)] text-xs world-text-muted">
                  <th className="py-2.5 pr-4 font-medium">Activity</th>
                  <th className="py-2.5 px-3 font-medium">Category</th>
                  <th className="py-2.5 px-3 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium text-right">Duration</th>
                  <th className="py-2.5 px-3 font-medium text-right">XP</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--world-border)]">
                {filteredActivities.map((act) => {
                  const cat = data.settings.matrixCategories.find((c) => c.id === act.categoryId);
                  return (
                    <tr
                      key={act.id}
                      className="hover:bg-[var(--world-surface-soft)] transition-colors"
                    >
                      <td className="py-3 pr-4 max-w-xs">
                        <div className="font-medium world-text truncate">{act.title}</div>
                        <div className="text-xs world-text-soft truncate">
                          {act.module} · {act.evidence.length} evidence item(s)
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: cat?.color ?? '#8168A8' }}
                          />
                          {cat?.shortLabel ?? act.categoryId}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs font-mono tabular-nums whitespace-nowrap world-text-muted">
                        {act.activityDate}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <select
                          aria-label={`Change status for ${act.title}`}
                          value={act.status}
                          onChange={(e) =>
                            updateActivityStatus(act.id, e.target.value as EvidenceStatus)
                          }
                          className="world-input px-2 py-1 text-xs font-medium"
                          style={{
                            color: isSubstantiatedCompletion(act.status)
                              ? 'var(--accent-sage)'
                              : 'var(--accent-earth)',
                          }}
                        >
                          {EVIDENCE_STATUS_ORDER.map((st) => (
                            <option
                              key={st}
                              value={st}
                              className="bg-[var(--world-surface)] text-[var(--world-text)]"
                            >
                              {EVIDENCE_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3 text-xs font-mono tabular-nums text-right whitespace-nowrap">
                        {act.durationMinutes ? `${act.durationMinutes} min` : '—'}
                      </td>
                      <td
                        className="py-3 px-3 text-xs font-mono tabular-nums text-right whitespace-nowrap"
                        style={{ color: 'var(--accent-earth)' }}
                      >
                        {act.xpAwarded > 0 ? `+${act.xpAwarded}` : '0'}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setInspectedRecordId(inspectedRecordId === act.id ? null : act.id)
                            }
                            className="p-1.5 rounded-lg world-text-muted hover:text-[var(--accent-primary)] hover:bg-[var(--world-surface-soft)]"
                            title="Inspect change history & evidence"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await requestConfirm({
                                title: 'Delete activity record?',
                                message: `Remove "${act.title}" (${act.activityDate}) from your Personal Activity Ledger?`,
                                confirmLabel: 'Delete Record',
                                tone: 'danger',
                              });
                              if (ok) {
                                await deleteActivity(act.id);
                                if (inspectedRecordId === act.id) setInspectedRecordId(null);
                              }
                            }}
                            className="p-1.5 rounded-lg world-text-muted hover:text-[#B84A5E] hover:bg-[var(--world-surface-soft)]"
                            title="Delete record"
                            aria-label={`Delete ${act.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Selected Record Audit Trail Drawer */}
        {inspectedRecord && (
          <div className="mt-4 world-inset p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-serif-display text-sm font-semibold world-text">
                Audit Trail: {inspectedRecord.title}
              </div>
              <button
                type="button"
                onClick={() => setInspectedRecordId(null)}
                className="text-xs world-text-muted hover:text-[var(--world-text)]"
              >
                Close
              </button>
            </div>
            <div className="text-xs world-text-muted">
              ID: <span className="font-mono">{inspectedRecord.id}</span> · Created:{' '}
              <span className="font-mono">{inspectedRecord.createdAt}</span> · Updated:{' '}
              <span className="font-mono">{inspectedRecord.updatedAt}</span>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium world-text">
                Supporting Evidence ({inspectedRecord.evidence.length})
              </div>
              {inspectedRecord.evidence.length === 0 ? (
                <div className="text-xs world-text-soft">No evidence items attached yet.</div>
              ) : (
                inspectedRecord.evidence.map((ev) => (
                  <div key={ev.id} className="text-xs world-text-muted">
                    • [{ev.type}] {ev.summary}
                  </div>
                ))
              )}
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium world-text">
                Immutable Change History ({inspectedRecord.history.length})
              </div>
              {inspectedRecord.history.map((h) => (
                <div key={h.id} className="text-xs world-text-soft font-mono">
                  {h.timestamp.slice(0, 19).replace('T', ' ')} — {h.action}: {h.summary}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 19-Item Core Activity Matrix Color & Label Customizer */}
      <section className="world-panel p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text">
              19-Item Matrix Labels &amp; Custom Categories
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Edit category colors or labels without breaking historical links. All 19 core items
              are preserved; custom categories can be added below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setThemeModalOpen(true)}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl"
          >
            <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            Open Full Theme Studio
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {data.settings.matrixCategories.map((cat) => {
            const isEditing = editingCatId === cat.id;
            return (
              <div
                key={cat.id}
                className="world-inset p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <input
                    type="color"
                    aria-label={`Color for ${cat.label}`}
                    value={cat.color}
                    onChange={(e) => updateMatrixCategory({ ...cat, color: e.target.value })}
                    className="w-7 h-7 rounded-md cursor-pointer border-0 bg-transparent shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <input
                        type="text"
                        defaultValue={cat.label}
                        onBlur={(e) => {
                          const val = e.target.value.trim();
                          if (val && val !== cat.label) {
                            updateMatrixCategory({
                              ...cat,
                              label: val,
                              shortLabel: val.slice(0, 18),
                            });
                          }
                          setEditingCatId(null);
                        }}
                        autoFocus
                        className="world-input w-full px-2 py-0.5 text-xs"
                      />
                    ) : (
                      <div className="text-xs font-medium world-text truncate">
                        {String(cat.order).padStart(2, '0')}. {cat.label}
                      </div>
                    )}
                    <div className="text-[11px] world-text-soft truncate">
                      {cat.domain} · {cat.isCore19 ? 'Core 19' : 'Custom'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCatId(isEditing ? null : cat.id)}
                  className="text-xs hover:underline shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  {isEditing ? 'Done' : 'Rename'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Add Custom Category */}
        <form
          onSubmit={handleAddCustomCat}
          className="pt-4 border-t border-[var(--world-border)] flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs world-text-muted mb-1">
              Add Custom Subject / Category
            </label>
            <input
              type="text"
              value={newCustomLabel}
              onChange={(e) => setNewCustomLabel(e.target.value)}
              placeholder="e.g., Physics Olympiad Prep"
              className="world-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs world-text-muted mb-1">Domain</label>
            <select
              value={newCustomDomain}
              onChange={(e) =>
                setNewCustomDomain(e.target.value as MatrixCategoryItem['domain'])
              }
              className="world-input px-3 py-2 text-sm"
            >
              <option value="Global Scholar">Global Scholar</option>
              <option value="Cosmos Legacy">Cosmos Legacy</option>
              <option value="Cross-Domain">Cross-Domain</option>
            </select>
          </div>
          <div>
            <label className="block text-xs world-text-muted mb-1">Color</label>
            <input
              type="color"
              value={newCustomColor}
              onChange={(e) => setNewCustomColor(e.target.value)}
              className="w-10 h-9 rounded cursor-pointer bg-transparent"
            />
          </div>
          <button
            type="submit"
            className="world-btn-primary px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
          >
            Add Category
          </button>
        </form>
      </section>
    </div>
  );
}
