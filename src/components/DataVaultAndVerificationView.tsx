import React, { useRef, useState } from 'react';
import { CheckCircle2, Download, Play, ShieldAlert, Upload, XCircle } from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import { DB_SCHEMA_VERSION, DEFAULT_DB_NAME, validateBackupSnapshot } from '../db/indexedDb';
import { runPart14FoundationTests, VerificationTestResult } from '../engine/foundationSelfTest';
import { EnvironmentHero } from './DesignSystem';

export function DataVaultAndVerificationView() {
  const { data, exportBackup, restoreBackup, notify, requestConfirm } = useFoundation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [restoreFeedback, setRestoreFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [testRunning, setTestRunning] = useState(false);
  const [testResults, setTestResults] = useState<VerificationTestResult[] | null>(null);

  const handleExport = async () => {
    const snapshot = await exportBackup();
    const filename = `cosmos_scholar_backup_${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify({
      kind: 'success',
      title: 'Backup snapshot exported',
      detail: `Downloaded ${filename}.`,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreFeedback(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupSnapshot(parsed);
      if (!check.valid) {
        const msg = check.error ?? 'Invalid backup structure.';
        setRestoreFeedback({ ok: false, message: msg });
        notify({ kind: 'error', title: 'Invalid backup file', detail: msg });
        return;
      }

      if (restoreMode === 'replace') {
        const ok = await requestConfirm({
          title: 'Replace all local IndexedDB stores?',
          message:
            'Replace mode will overwrite your current local activities, essays, journals, notes, and theme with the selected backup file.',
          confirmLabel: 'Replace All Stores',
          tone: 'danger',
        });
        if (!ok) return;
      }

      const counts = await restoreBackup(parsed, restoreMode);
      const totalImported = Object.values(counts).reduce((s, n) => s + n, 0);
      const msg = `Backup restored successfully (${restoreMode} mode). Imported ${totalImported} record(s) across IndexedDB stores.`;
      setRestoreFeedback({ ok: true, message: msg });
      notify({ kind: 'success', title: 'Backup restored', detail: msg });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to parse or restore backup JSON.';
      setRestoreFeedback({ ok: false, message: msg });
      notify({ kind: 'error', title: 'Backup restore failed', detail: msg });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRunVerification = async () => {
    setTestRunning(true);
    try {
      const results = await runPart14FoundationTests();
      setTestResults(results);
      const passedCount = results.filter((r) => r.passed).length;
      notify({
        kind: passedCount === results.length ? 'success' : 'warning',
        title: `Verification suite: ${passedCount}/${results.length} passed`,
        detail: 'Executed in isolated IndexedDB sandbox without modifying user records.',
      });
    } finally {
      setTestRunning(false);
    }
  };

  const storeInventory = [
    { name: 'activities', label: 'Unified Activity Records', count: data.activities.length },
    { name: 'essays', label: 'Essay Studio Entries (Active + Trash)', count: data.essays.length },
    { name: 'journals', label: 'Six Journal & E-Book Records', count: data.journals.length },
    { name: 'universities', label: 'University Directory Profiles', count: data.universities.length },
    {
      name: 'universityNotes',
      label: 'Verified University Research Notes',
      count: data.universityNotes.length,
    },
    {
      name: 'extracurriculars',
      label: 'Extracurricular & Project Records',
      count: data.extracurriculars.length,
    },
    { name: 'opportunities', label: 'Opportunity Radar Records', count: data.opportunities.length },
    {
      name: 'matrixCategories',
      label: 'Activity Matrix Categories (19 Core + Custom)',
      count: data.settings.matrixCategories.length,
    },
  ];

  const allTestsPassed = testResults !== null && testResults.every((r) => r.passed);

  return (
    <div className="space-y-8">
      <EnvironmentHero
        environment="laboratory"
        compact
        kicker="Brass Discovery Laboratory · Records Protection"
        title="Data Vault, Backup Protection & Integrity Verification"
        description="Manage local IndexedDB persistence, export full portable JSON archives, safely restore snapshots, and run isolated non-destructive verification tests."
      />

      {/* Explicit Local-Only Honesty Notice */}
      <section className="world-panel p-4 flex items-start gap-3 text-xs text-[#4F4966] dark:text-[#D5D0E6]">
        <ShieldAlert className="w-4 h-4 text-[#9A6B26] dark:text-[#E5B869] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold text-[#1E1B2E] dark:text-[#FAF6EE]">
            Local Browser Storage Architecture (IndexedDB · Schema v{DB_SCHEMA_VERSION})
          </div>
          <p className="leading-relaxed">
            Database <span className="font-mono">{DEFAULT_DB_NAME}</span> stores your records
            locally in this browser. Local IndexedDB records survive page refreshes and restarts,
            but <strong>do not automatically synchronize across different browsers or devices</strong>
            . Export regular JSON backups below to protect or transfer your records safely.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 world-panel p-6 space-y-4">
          <h2 className="font-serif-display text-lg font-semibold text-[#1E1B2E] dark:text-[#FAF6EE]">
            IndexedDB Store Inventory
          </h2>
          <div className="divide-y divide-[#72608A]/12 dark:divide-[#C4B5FD]/10 text-xs">
            {storeInventory.map((s) => (
              <div key={s.name} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-[#1E1B2E] dark:text-[#FAF6EE]">{s.label}</div>
                  <div className="font-mono text-[11px] text-[#7E7796]">{s.name}</div>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#9A6B26] dark:text-[#E5B869]">
                  {s.count}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 world-panel p-6 space-y-5">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#1E1B2E] dark:text-[#FAF6EE]">
              Export &amp; Validated Backup Restoration
            </h2>
            <p className="text-xs text-[#6B6485] dark:text-[#ADA7C7] mt-0.5">
              Backups include every activity, essay, revision snapshot, journal, e-book shelf,
              university note, extracurricular, opportunity, and custom color palette.
            </p>
          </div>

          <div className="world-inset p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#1E1B2E] dark:text-[#FAF6EE]">
                Download Full Snapshot (.json)
              </div>
              <div className="text-[11px] text-[#6B6485] dark:text-[#ADA7C7]">
                Complete portable archive for offline protection or device migration
              </div>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="world-btn-brass inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export Backup
            </button>
          </div>

          <div className="world-inset p-4 space-y-3">
            <div>
              <div className="text-xs font-semibold text-[#1E1B2E] dark:text-[#FAF6EE]">
                Import &amp; Restore Backup
              </div>
              <div className="text-[11px] text-[#6B6485] dark:text-[#ADA7C7]">
                Choose Merge to preserve existing records safely, or Replace for exact snapshot
                restoration.
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                />
                Merge (Preserve existing records)
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'replace'}
                  onChange={() => setRestoreMode('replace')}
                />
                Replace All Stores
              </label>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="world-btn-soft inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl"
            >
              <Upload className="w-3.5 h-3.5" />
              Select Backup JSON File
            </button>

            {restoreFeedback && (
              <div
                className={`p-3 rounded-xl text-xs ${
                  restoreFeedback.ok
                    ? 'bg-[#4B7A63]/14 border border-[#4B7A63]/35 text-[#345B47] dark:text-[#9FD1B6]'
                    : 'bg-[#B4637A]/14 border border-[#B4637A]/35 text-[#8C3B53] dark:text-[#F0B0C2]'
                }`}
              >
                {restoreFeedback.message}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Part 14 Non-Destructive Browser Self-Verification Runner */}
      <section className="world-panel p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#1E1B2E] dark:text-[#FAF6EE]">
              Non-Destructive IndexedDB &amp; Evidence Integrity Verification
            </h2>
            <p className="text-xs text-[#6B6485] dark:text-[#ADA7C7] mt-0.5">
              Runs all persistence, timestamp, history, duplicate-XP, assessment math, university
              source, overlap detection, and backup-recovery checks inside an isolated sandbox
              database without touching your real data.
            </p>
          </div>
          <button
            type="button"
            disabled={testRunning}
            onClick={handleRunVerification}
            className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl disabled:opacity-50 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            {testRunning ? 'Running Sandbox Tests...' : 'Run Verification Suite'}
          </button>
        </div>

        {testResults && (
          <div className="space-y-3 pt-2">
            <div
              className={`p-3 rounded-xl text-xs font-medium ${
                allTestsPassed
                  ? 'bg-[#4B7A63]/14 border border-[#4B7A63]/35 text-[#345B47] dark:text-[#9FD1B6]'
                  : 'bg-[#B4637A]/14 border border-[#B4637A]/35 text-[#8C3B53] dark:text-[#F0B0C2]'
              }`}
            >
              {allTestsPassed
                ? `All ${testResults.length} / ${testResults.length} Stage 0 verification tests passed in isolated IndexedDB sandbox. Primary user database untouched.`
                : 'One or more verification checks failed. Inspect details below.'}
            </div>

            <div className="divide-y divide-[#72608A]/12 dark:divide-[#C4B5FD]/10 text-xs">
              {testResults.map((res) => (
                <div key={res.id} className="py-3 flex items-start gap-3">
                  {res.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#4B7A63] dark:text-[#8CC2A5] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[#B4637A] dark:text-[#E5A5B7] shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className="font-medium text-[#1E1B2E] dark:text-[#FAF6EE]">{res.name}</div>
                    <div className="font-mono text-[11px] text-[#6B6485] dark:text-[#ADA7C7]">
                      {res.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
