import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  TrendingUp,
  Undo2,
  XCircle,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  computeUnifiedXpAudit,
  PERSONAL_JOURNAL_CATEGORIES,
  UnifiedXpTransaction,
} from '../engine/journalAndAuditEngine';
import type {
  AdaptiveCourse,
  StudyDocumentRecord,
  UnitMasteryRecord,
  XpAuditEntry,
} from '../types/adaptiveLearning';

export const XpAndLevelsAuditView: React.FC = () => {
  const { data, correctActivityXp, navigateTo, notify } = useFoundation();

  const [serverXpLedger, setServerXpLedger] = useState<XpAuditEntry[]>([]);
  const [serverDocs, setServerDocs] = useState<StudyDocumentRecord[]>([]);
  const [serverCourses, setServerCourses] = useState<AdaptiveCourse[]>([]);
  const [serverMastery, setServerMastery] = useState<UnitMasteryRecord[]>([]);
  const [loadingVault, setLoadingVault] = useState<boolean>(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'corrected' | 'revoked'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  // Inline correction editor
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [reasonDraft, setReasonDraft] = useState<string>('');
  const [correctedXpDraft, setCorrectedXpDraft] = useState<string>('');
  const [actionBusy, setActionBusy] = useState<boolean>(false);

  const loadStudyVaultAudit = useCallback(async () => {
    setLoadingVault(true);
    try {
      const [mResp, dResp, cResp] = await Promise.all([
        fetch('/api/study/mastery'),
        fetch('/api/study/documents'),
        fetch('/api/study/courses'),
      ]);
      if (mResp.ok) {
        const mJson = await mResp.json();
        setServerXpLedger((mJson.xpLedger ?? []) as XpAuditEntry[]);
        setServerMastery((mJson.masteryRecords ?? []) as UnitMasteryRecord[]);
      }
      if (dResp.ok) {
        const dJson = await dResp.json();
        setServerDocs((dJson.documents ?? []) as StudyDocumentRecord[]);
      }
      if (cResp.ok) {
        const cJson = await cResp.json();
        setServerCourses((cJson.courses ?? []) as AdaptiveCourse[]);
      }
    } catch {
      // Offline-safe: IndexedDB activities still compute full XP audit
    } finally {
      setLoadingVault(false);
    }
  }, []);

  useEffect(() => {
    void loadStudyVaultAudit();
  }, [loadStudyVaultAudit]);

  const audit = useMemo(
    () =>
      computeUnifiedXpAudit({
        activities: data.activities,
        serverXpLedger,
        documents: serverDocs,
        courses: serverCourses,
        masteryRecords: serverMastery,
        journals: data.journals,
      }),
    [data.activities, serverXpLedger, serverDocs, serverCourses, serverMastery, data.journals]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return audit.transactions.filter((tx) => {
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
      if (subjectFilter !== 'all' && tx.categoryId !== subjectFilter) return false;
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.subjectLabel.toLowerCase().includes(q) ||
        tx.formulaNote.toLowerCase().includes(q) ||
        (tx.correctionReason ?? '').toLowerCase().includes(q)
      );
    });
  }, [audit.transactions, statusFilter, subjectFilter, searchQuery]);

  const handleApplyAdjustment = async (
    tx: UnifiedXpTransaction,
    action: 'revoke' | 'correct' | 'restore'
  ) => {
    const cleanReason =
      reasonDraft.trim() ||
      (action === 'revoke'
        ? 'Reversed in XP & Levels Audit'
        : action === 'correct'
        ? 'Corrected XP amount in audit'
        : 'Restored original verified XP');
    setActionBusy(true);
    try {
      if (tx.sourceStore === 'foundation_activity') {
        await correctActivityXp(
          tx.id,
          action,
          cleanReason,
          action === 'correct' ? Number(correctedXpDraft) : undefined
        );
      } else {
        if (action === 'restore') {
          // Restore by correcting back to originalXp
          const resp = await fetch('/api/study/xp/correct', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              entryId: tx.id,
              action: 'correct',
              reason: cleanReason,
              correctedXp: tx.originalXp,
            }),
          });
          const json = await resp.json();
          if (!resp.ok) throw new Error(json.error || 'Could not update server XP ledger.');
          if (Array.isArray(json.xpLedger)) setServerXpLedger(json.xpLedger);
        } else {
          const resp = await fetch('/api/study/xp/correct', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              entryId: tx.id,
              action,
              reason: cleanReason,
              correctedXp: action === 'correct' ? Number(correctedXpDraft) : undefined,
            }),
          });
          const json = await resp.json();
          if (!resp.ok) throw new Error(json.error || 'Could not update server XP ledger.');
          if (Array.isArray(json.xpLedger)) setServerXpLedger(json.xpLedger);
        }
        notify({
          kind: 'info',
          title: action === 'revoke' ? 'Study Vault XP reversed' : 'Study Vault XP updated',
          detail: tx.title,
        });
      }
      setEditingTxId(null);
      setReasonDraft('');
      setCorrectedXpDraft('');
    } catch (err) {
      notify({
        kind: 'error',
        title: 'Audit adjustment failed',
        detail: err instanceof Error ? err.message : 'Unable to apply XP adjustment.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const earnedAchievementCount = audit.achievements.filter((a) => a.earned).length;

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <header className="world-panel p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            Transparent Evidence Ledger · XP, Levels, Streaks &amp; Reversals
          </div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold world-text">
            XP &amp; Levels Audit
          </h1>
          <p className="text-sm world-text-muted max-w-2xl">
            Every XP point is linked to a verifiable completed activity, assessment, revision, or research record.
            Planned items, unfinished lessons, and page visits strictly earn 0 XP.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadStudyVaultAudit()}
            disabled={loadingVault}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingVault ? 'animate-spin' : ''}`} />
            Sync Audit
          </button>
          <button
            type="button"
            onClick={() => navigateTo('journals_library', { journalViewMode: 'central' })}
            className="world-btn-soft px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
          >
            Open Personal Journal
          </button>
          <button
            type="button"
            onClick={() => navigateTo('learning_intelligence')}
            className="world-btn-primary px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Open Learning Academy
          </button>
        </div>
      </header>

      {/* Top Level & Core Metrics Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="world-panel p-5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
            Current Level
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums world-text">
              Level {audit.currentLevel}
            </span>
            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-300">
              {audit.levelTitle}
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all"
              style={{ width: `${audit.nextLevelProgressPct}%` }}
            />
          </div>
          <div className="text-xs world-text-muted font-mono tabular-nums">
            {audit.xpIntoLevel} / {audit.xpPerLevel} XP · {audit.xpNeededForNextLevel} XP to Level{' '}
            {audit.currentLevel + 1}
          </div>
        </div>

        <div className="world-panel p-5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
            Total Net Earned XP
          </div>
          <div className="font-mono text-3xl font-semibold tabular-nums world-text">
            {audit.totalEarnedXp.toLocaleString()} XP
          </div>
          <div className="text-xs world-text-muted">
            {audit.transactions.filter((t) => t.status !== 'revoked' && t.effectiveXp > 0).length}{' '}
            qualifying transaction(s)
            {audit.totalReversedOrDeductedXp > 0
              ? ` · -${audit.totalReversedOrDeductedXp} XP reversed/adjusted`
              : ''}
          </div>
        </div>

        <div className="world-panel p-5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
            Daily Streak Records
          </div>
          <div className="flex items-baseline gap-2">
            <Flame className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="font-mono text-3xl font-semibold tabular-nums world-text">
              {audit.currentStreakDays}d
            </span>
            <span className="text-xs world-text-muted">current</span>
          </div>
          <div className="text-xs world-text-muted">
            Longest streak: <span className="font-mono font-semibold world-text">{audit.longestStreakDays} days</span> ·{' '}
            {audit.streakHistory.length} verified active day(s)
          </div>
        </div>

        <div className="world-panel p-5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
            Achievements &amp; Integrity
          </div>
          <div className="flex items-baseline gap-2">
            <Award className="w-5 h-5 text-emerald-500 shrink-0" />
            <span className="font-mono text-3xl font-semibold tabular-nums world-text">
              {earnedAchievementCount}/{audit.achievements.length}
            </span>
            <span className="text-xs world-text-muted">unlocked</span>
          </div>
          <div className="text-xs world-text-muted">
            {audit.reversedOrCorrectedTransactions.length} reversed/corrected audit record(s)
          </div>
        </div>
      </section>

      {/* Next-Level Requirements + XP by Subject */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 world-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Requirements for Level {audit.currentLevel + 1}
            </h2>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <ul className="space-y-2.5 text-xs world-text-muted">
            {audit.nextLevelRequirements.map((req, idx) => (
              <li key={idx} className="world-inset p-3 leading-relaxed">
                {req}
              </li>
            ))}
          </ul>

          {/* Daily Streak History Log */}
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider world-text-soft">
              Verified Daily Streak Log
            </div>
            {audit.streakHistory.length === 0 ? (
              <p className="text-xs world-text-muted">
                No verified study days recorded yet. Complete a scored drill, focus session, essay revision, or research note to start your streak.
              </p>
            ) : (
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                {audit.streakHistory.slice(0, 14).map((day) => (
                  <div
                    key={day.date}
                    className="flex items-center justify-between text-xs world-inset px-3 py-2"
                  >
                    <span className="font-mono world-text">{day.date}</span>
                    <span className="world-text-muted">
                      {day.verifiedCount} verified ·{' '}
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-300">
                        +{day.xpEarned} XP
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 world-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                XP Earned by Subject
              </h2>
              <p className="text-xs world-text-muted">
                Calculated strictly from active verified transactions across all 16 development categories.
              </p>
            </div>
            <span className="font-mono text-xs world-text-soft tabular-nums">
              {audit.subjectBreakdown.length} active subject(s)
            </span>
          </div>

          {audit.subjectBreakdown.length === 0 ? (
            <div className="world-inset p-6 text-center space-y-2">
              <div className="text-sm font-medium world-text">No Subject XP Recorded Yet</div>
              <p className="text-xs world-text-muted max-w-md mx-auto">
                Complete a mathematics exercise, SAT practice set, essay revision, focus timer, or university research note. Each verified completion immediately appears here and in your Personal Journal.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {audit.subjectBreakdown.map((sub) => (
                <div key={sub.categoryId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium world-text">{sub.label}</span>
                    <span className="font-mono tabular-nums world-text-muted">
                      <strong className="world-text">{sub.totalXp} XP</strong> · {sub.sharePct}% ·{' '}
                      {sub.transactionCount} record(s)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(4, sub.sharePct)}%`,
                        backgroundColor: sub.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* XP Transaction History with Qualifying References & Transparent Reversal/Correction */}
      <section className="world-panel p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text">
              XP Transaction History &amp; Audit Controls
            </h2>
            <p className="text-xs world-text-muted">
              Inspect every XP credit with its timestamp, qualifying activity reference, and calculation rule. You can transparently correct or reverse any erroneous transaction.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 world-text-soft" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search transactions..."
                className="world-input pl-8 pr-3 py-1.5 text-xs rounded-xl w-44"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'active' | 'corrected' | 'revoked')
              }
              className="world-input px-2.5 py-1.5 text-xs rounded-xl"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="corrected">Corrected</option>
              <option value="revoked">Reversed / Revoked</option>
            </select>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="world-input px-2.5 py-1.5 text-xs rounded-xl"
            >
              <option value="all">All 16 Subjects</option>
              {PERSONAL_JOURNAL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="world-inset p-6 text-center text-xs world-text-muted">
            {audit.transactions.length === 0
              ? 'No XP transactions yet. Verified completions will automatically log here with timestamp, formula, and activity link.'
              : 'No transactions match your current filter.'}
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
            {filteredTransactions.map((tx) => {
              const isEditing = editingTxId === tx.id;
              return (
                <div key={`${tx.sourceStore}_${tx.id}`} className="p-4 space-y-2.5">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-[11px] world-text-soft">
                          {tx.timestamp.slice(0, 16).replace('T', ' ')}
                        </span>
                        <span className="world-text-soft">·</span>
                        <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                          {tx.subjectLabel}
                        </span>
                        <span className="world-text-soft">·</span>
                        <span className="world-text-muted">{tx.qualifyingActivityType}</span>
                        {tx.status !== 'active' && (
                          <>
                            <span className="world-text-soft">·</span>
                            <span
                              className={
                                tx.status === 'revoked'
                                  ? 'font-semibold text-rose-600 dark:text-rose-300 uppercase text-[11px]'
                                  : 'font-semibold text-amber-600 dark:text-amber-300 uppercase text-[11px]'
                              }
                            >
                              {tx.status}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-sm font-semibold world-text">{tx.title}</div>
                      <div className="text-xs world-text-muted">
                        Rule: {tx.formulaNote}
                        {tx.qualifyingActivityId ? ` · Ref: ${tx.qualifyingActivityId}` : ''}
                      </div>
                      {tx.correctionReason && (
                        <div className="text-xs text-amber-700 dark:text-amber-300">
                          Audit Note ({tx.correctedAt?.slice(0, 10) ?? ''}): {tx.correctionReason}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right font-mono tabular-nums">
                        <div
                          className={`text-sm font-semibold ${
                            tx.status === 'revoked'
                              ? 'line-through world-text-soft'
                              : 'text-emerald-600 dark:text-emerald-300'
                          }`}
                        >
                          +{tx.effectiveXp} XP
                        </div>
                        {tx.status !== 'active' && (
                          <div className="text-[11px] world-text-soft">
                            Orig: +{tx.originalXp} XP
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingTxId(null);
                          } else {
                            setEditingTxId(tx.id);
                            setReasonDraft(tx.correctionReason ?? '');
                            setCorrectedXpDraft(String(tx.effectiveXp));
                          }
                        }}
                        className="world-btn-soft px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                      >
                        {isEditing ? 'Close' : 'Audit / Adjust'}
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="world-inset p-3.5 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-medium world-text-soft mb-1">
                            Audit Reason (saved permanently in history)
                          </label>
                          <input
                            type="text"
                            value={reasonDraft}
                            onChange={(e) => setReasonDraft(e.target.value)}
                            placeholder="e.g. Duplicate session, corrected duration, or mislogged test"
                            className="world-input w-full px-3 py-1.5 text-xs rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium world-text-soft mb-1">
                            Corrected XP Value
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={correctedXpDraft}
                            onChange={(e) => setCorrectedXpDraft(e.target.value)}
                            className="world-input w-full px-3 py-1.5 text-xs rounded-lg font-mono"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleApplyAdjustment(tx, 'correct')}
                          className="world-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Save Corrected XP
                        </button>
                        {tx.status !== 'revoked' && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => void handleApplyAdjustment(tx, 'revoke')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 cursor-pointer"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            Reverse / Revoke to 0 XP
                          </button>
                        )}
                        {tx.status !== 'active' && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => void handleApplyAdjustment(tx, 'restore')}
                            className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Restore Original (+{tx.originalXp} XP)
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Reversed / Corrected XP Transactions + Achievement History */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="world-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Reversed &amp; Corrected Transactions
            </h2>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xs world-text-muted">
            Every XP reversal or correction remains permanently documented for academic honesty.
          </p>
          {audit.reversedOrCorrectedTransactions.length === 0 ? (
            <div className="world-inset p-4 text-xs world-text-muted">
              No XP transactions have been reversed or corrected.
            </div>
          ) : (
            <div className="space-y-2">
              {audit.reversedOrCorrectedTransactions.map((tx) => (
                <div key={`rev_${tx.sourceStore}_${tx.id}`} className="world-inset p-3.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold world-text">{tx.title}</span>
                    <span className="font-mono tabular-nums text-rose-600 dark:text-rose-300">
                      {tx.originalXp} XP → {tx.effectiveXp} XP
                    </span>
                  </div>
                  <div className="world-text-muted">
                    Status: <strong className="uppercase">{tx.status}</strong> · Reason:{' '}
                    {tx.correctionReason || 'Adjusted in audit'} ·{' '}
                    {tx.correctedAt?.slice(0, 16).replace('T', ' ') ?? tx.activityDate}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="world-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Achievement History
            </h2>
            <span className="font-mono text-xs world-text-soft tabular-nums">
              {earnedAchievementCount} / {audit.achievements.length} earned
            </span>
          </div>
          <div className="space-y-2">
            {audit.achievements.map((ach) => (
              <div
                key={ach.id}
                className="world-inset p-3.5 flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5">
                  {ach.earned ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 world-text-soft shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className="font-semibold world-text">{ach.title}</div>
                    <div className="world-text-muted">{ach.description}</div>
                    <div className="text-[11px] world-text-soft">
                      Criteria: {ach.criteria}
                      {ach.earnedAt ? ` · Earned ${ach.earnedAt}` : ''}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[11px] world-text-muted shrink-0 tabular-nums">
                  {ach.progressLabel}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
