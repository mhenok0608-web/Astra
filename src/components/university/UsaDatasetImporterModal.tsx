import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Info, Upload, X } from 'lucide-react';
import { parseUsaDatasetInput } from '../../data/usaDatasetImporter';
import { UniversityProfile } from '../../types/foundation';

interface Props {
  isOpen: boolean;
  existingCount: number;
  onClose: () => void;
  onImport: (
    universities: UniversityProfile[]
  ) => Promise<{ added: number; skipped: number; total: number }>;
}

export function UsaDatasetImporterModal({ isOpen, existingCount, onClose, onImport }: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [importResult, setImportResult] = useState<{
    added: number;
    skipped: number;
    total: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsed = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseUsaDatasetInput(rawText);
  }, [rawText]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setImportResult(null);
    try {
      const content = await file.text();
      setFileName(file.name);
      setRawText(content);
    } catch {
      setErrorMsg('Could not read the selected file. Try pasting the text directly.');
    }
    e.target.value = '';
  };

  const handleConfirmImport = async () => {
    if (!parsed || parsed.universities.length === 0) return;
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const result = await onImport(parsed.universities);
      setImportResult(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save imported entries to local storage.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="usa-importer-title"
    >
      <div className="world-panel w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--world-border)] flex items-start justify-between gap-3">
          <div>
            <h3
              id="usa-importer-title"
              className="font-serif-display text-lg font-semibold world-text"
            >
              Import USA College &amp; University Dataset
            </h3>
            <p className="text-xs world-text-muted mt-0.5">
              Preserve your exact institution names, numbering, locations, acceptance rates, SAT
              ranges, and student populations without altering existing records.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg world-text-soft hover:text-[var(--world-text)] cursor-pointer"
            aria-label="Close USA Dataset Importer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="world-inset p-3.5 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[var(--accent-sky)] shrink-0 mt-0.5" />
            <div className="world-text-muted leading-relaxed">
              Currently{' '}
              <strong className="world-text font-mono tabular-nums">{existingCount}</strong> USA
              institutions are stored locally. Missing acceptance rates or SAT values are preserved
              as <em>Not provided — needs verification</em> (never treated as zero), and every
              imported row defaults its undergraduate Computer Science status to{' '}
              <em>Needs verification</em>.
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-medium world-text">
              Upload CSV / JSON / TSV / TXT or paste rows below
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.json,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap"
              >
                <FileUp className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                {fileName ? `Loaded: ${fileName}` : 'Choose File'}
              </button>
              {rawText && (
                <button
                  type="button"
                  onClick={() => {
                    setRawText('');
                    setFileName(null);
                    setImportResult(null);
                    setErrorMsg(null);
                  }}
                  className="world-btn-soft px-2.5 py-1.5 rounded-lg whitespace-nowrap"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setImportResult(null);
              setErrorMsg(null);
            }}
            rows={6}
            placeholder={
              'Accepted headers (CSV/TSV/Pipe/JSON):\nnumber,name,location,acceptanceRate,sat,population,website\n1,Amherst College,"Amherst, MA",9%,1490-1560,1900,amherst.edu\n\nOr paste numbered lines:\n1. Amherst College\n2. Williams College'
            }
            className="world-input w-full p-3 font-mono text-[11px] leading-relaxed"
          />

          {errorMsg && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {importResult && (
            <div className="p-3 rounded-xl border border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] world-text flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-sage)] shrink-0" />
              <span>
                Imported <strong className="font-mono tabular-nums">{importResult.added}</strong>{' '}
                new USA institutions ({importResult.skipped} duplicates skipped safely). Total
                records in local catalog:{' '}
                <strong className="font-mono tabular-nums">{importResult.total}</strong>.
              </span>
            </div>
          )}

          {parsed && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="world-text font-medium">
                  Preview:{' '}
                  <span className="font-mono tabular-nums">
                    {parsed.universities.length}
                  </span>{' '}
                  parsed of{' '}
                  <span className="font-mono tabular-nums">{parsed.totalRowsDetected}</span> rows
                  detected
                </div>
                <div className="world-text-muted font-mono tabular-nums">
                  {parsed.incompleteCount} incomplete (flagged for verification)
                </div>
              </div>

              {parsed.warnings.length > 0 && (
                <div className="text-[11px] text-[var(--accent-earth)] space-y-0.5">
                  {parsed.warnings.slice(0, 4).map((w, i) => (
                    <div key={i}>• {w}</div>
                  ))}
                  {parsed.warnings.length > 4 && (
                    <div>• +{parsed.warnings.length - 4} more notice(s)</div>
                  )}
                </div>
              )}

              {parsed.universities.length > 0 && (
                <div className="overflow-x-auto border border-[var(--world-border)] rounded-xl">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-[var(--world-surface-soft)] world-text-muted">
                      <tr>
                        <th className="px-3 py-2 font-medium whitespace-nowrap">#</th>
                        <th className="px-3 py-2 font-medium">Institution</th>
                        <th className="px-3 py-2 font-medium">Location</th>
                        <th className="px-3 py-2 font-medium whitespace-nowrap">Acceptance</th>
                        <th className="px-3 py-2 font-medium whitespace-nowrap">SAT</th>
                        <th className="px-3 py-2 font-medium whitespace-nowrap">Population</th>
                        <th className="px-3 py-2 font-medium whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--world-border)]">
                      {parsed.universities.slice(0, 12).map((u) => (
                        <tr key={u.id} className="world-text">
                          <td className="px-3 py-2 font-mono world-text-soft">
                            {u.sourceNumber ?? '—'}
                          </td>
                          <td className="px-3 py-2 font-medium">{u.name}</td>
                          <td className="px-3 py-2 world-text-muted">{u.city}</td>
                          <td className="px-3 py-2 font-mono text-[10px]">
                            {u.acceptanceRateNote?.startsWith('Not provided')
                              ? 'Missing'
                              : u.acceptanceRateNote}
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px]">
                            {u.satExpectedRangeNote?.startsWith('Not provided')
                              ? 'Missing'
                              : u.satExpectedRangeNote}
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px]">
                            {u.studentPopulationNote?.startsWith('Not provided')
                              ? 'Missing'
                              : u.studentPopulationNote}
                          </td>
                          <td className="px-3 py-2 text-[10px] text-[var(--accent-earth)] whitespace-nowrap">
                            {u.recordCompleteness ?? 'Needs verification'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {parsed.universities.length > 12 && (
                    <div className="px-3 py-2 text-[10px] world-text-soft border-t border-[var(--world-border)]">
                      Showing first 12 of {parsed.universities.length} parsed entries.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[var(--world-border)] flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="world-btn-soft px-4 py-2 text-xs font-medium rounded-xl"
          >
            Close
          </button>
          <button
            type="button"
            disabled={!parsed || parsed.universities.length === 0 || isSaving}
            onClick={handleConfirmImport}
            className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl disabled:opacity-45"
          >
            <Upload className="w-3.5 h-3.5" />
            {isSaving
              ? 'Importing...'
              : parsed && parsed.universities.length > 0
              ? `Import ${parsed.universities.length} into USA Database`
              : 'Import into USA Database'}
          </button>
        </div>
      </div>
    </div>
  );
}
