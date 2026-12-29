import React, { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AstraPracticeQuestion,
  AstraResearchResource,
  AstraStudentEvidenceSnapshot,
  BlackNotebookEntry,
  BlueNotebookEntry,
  SpacedRetentionRecord,
} from '../types/astraMentor';
import { getEffectiveRetentionStatus } from '../engine/astraMentorEngine';
import { safeFetchJson } from '../utils/safeApiClient';

// ---------------------------------------------------------------------------
// 1. BLACK NOTEBOOK PANEL (Persisted Weakness & Multi-Session Reassessment)
// ---------------------------------------------------------------------------

interface BlackNotebookPanelProps {
  entries: BlackNotebookEntry[];
  detectedWeakConcepts: string[];
  onRefreshState: () => Promise<void>;
  onSyncEntryToJournal: (entry: BlackNotebookEntry) => Promise<void>;
  onPracticeConceptInMentor: (concept: string, subject: string) => void;
}

export const BlackNotebookPanel: React.FC<BlackNotebookPanelProps> = ({
  entries,
  detectedWeakConcepts,
  onRefreshState,
  onSyncEntryToJournal,
  onPracticeConceptInMentor,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [conceptTag, setConceptTag] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [exactMistake, setExactMistake] = useState('');
  const [whyItHappened, setWhyItHappened] = useState('');
  const [simpleCorrection, setSimpleCorrection] = useState('');
  const [correctRule, setCorrectRule] = useState('');
  const [newExample, setNewExample] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [activeAnswers, setActiveAnswers] = useState<Record<string, number>>({});
  const [reassessFeedback, setReassessFeedback] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [syncedIds, setSyncedIds] = useState<Record<string, boolean>>({});

  const existingTags = new Set(entries.map((e) => e.conceptTag.toLowerCase()));
  const unloggedWeaknesses = detectedWeakConcepts.filter(
    (c) => !existingTags.has(c.toLowerCase())
  );

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conceptTag.trim() || !exactMistake.trim()) return;
    setSaving(true);
    setStatusNotice(null);
    try {
      const result = await safeFetchJson<{ error?: string }>(
        '/api/astra/black-notebook',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conceptTag: conceptTag.trim(),
            subject: subject.trim() || 'General Study',
            exactMistake: exactMistake.trim(),
            whyItHappened: whyItHappened.trim(),
            simpleCorrection: simpleCorrection.trim(),
            correctRule: correctRule.trim(),
            newExample: newExample.trim(),
            sourceContext: 'Manual Black Notebook Entry',
          }),
        },
        { timeoutMs: 15_000, maxRetries: 1, serviceLabel: 'Black Notebook' }
      );
      if (!result.ok) throw new Error(result.error || 'Could not save entry.');
      await onRefreshState();
      setConceptTag('');
      setExactMistake('');
      setWhyItHappened('');
      setSimpleCorrection('');
      setCorrectRule('');
      setNewExample('');
      setShowAddForm(false);
      setStatusNotice('Saved to your Black Notebook with spaced reassessment scheduled.');
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickImportWeakness = async (concept: string) => {
    setSaving(true);
    setStatusNotice(null);
    try {
      const resp = await fetch('/api/astra/black-notebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptTag: concept,
          subject: 'Assessment Review',
          exactMistake: `Recurring missed item in ${concept} from scored practice.`,
          whyItHappened: 'Concept rule or step verification broke down under test conditions.',
          simpleCorrection: `Pause and state the rule for ${concept} aloud before computing or choosing.`,
          correctRule: `Verify every premise and boundary condition for ${concept}.`,
          newExample: `Ask Astra for a fresh worked example on ${concept} and test yourself on a new variation.`,
          sourceContext: 'Learning Intelligence Weakness Sync',
        }),
      });
      if (!resp.ok) throw new Error('Could not import weakness.');
      await onRefreshState();
      setStatusNotice(`Imported "${concept}" into your Black Notebook.`);
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitReassessment = async (entry: BlackNotebookEntry, optionIdx: number) => {
    setActiveAnswers((prev) => ({ ...prev, [entry.id]: optionIdx }));
    const correct = optionIdx === entry.practiceQuestion.correctIndex;
    setSubmittingId(entry.id);
    try {
      const result = await safeFetchJson<{ message?: string; error?: string }>(
        `/api/astra/black-notebook/${encodeURIComponent(entry.id)}/reassess`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            correct,
            questionPrompt: entry.practiceQuestion.prompt,
          }),
        },
        { timeoutMs: 15_000, maxRetries: 0, serviceLabel: 'Black Notebook reassessment' }
      );
      if (!result.ok) throw new Error(result.error || 'Reassessment failed.');
      setReassessFeedback((prev) => ({
        ...prev,
        [entry.id]: result.data?.message || (correct ? 'Reassessment recorded.' : 'Kept active for review.'),
      }));
      await onRefreshState();
    } catch (err) {
      setReassessFeedback((prev) => ({
        ...prev,
        [entry.id]: err instanceof Error ? err.message : 'Could not submit reassessment.',
      }));
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold world-text flex items-center gap-1.5">
              <BookMarked className="w-3.5 h-3.5 text-rose-500" />
              Black Notebook · Persistent Mistake &amp; Weakness Memory
            </h3>
            <p className="text-[11px] world-text-muted mt-0.5 leading-relaxed">
              Every weakness tracks the exact mistake, root cause, rule, new example, and spaced
              reassessment. A topic is <strong>never cleared after 1 correct answer</strong> — it
              requires 3 verified sessions on separate days.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="world-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] rounded-lg shrink-0"
          >
            <Plus className="w-3 h-3" />
            Log Mistake
          </button>
        </div>

        {unloggedWeaknesses.length > 0 && (
          <div className="pt-2 border-t border-[var(--world-border)] space-y-1.5">
            <p className="text-[11px] font-medium world-text">
              Detected weak concepts from your assessments (click to track):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {unloggedWeaknesses.slice(0, 5).map((concept) => (
                <button
                  key={concept}
                  type="button"
                  disabled={saving}
                  onClick={() => handleQuickImportWeakness(concept)}
                  className="world-btn-soft px-2 py-1 text-[11px] rounded-lg"
                >
                  + {concept}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {statusNotice && (
        <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2 text-[11px] world-text">
          {statusNotice}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleSaveManual}
          className="rounded-xl border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] p-3.5 space-y-2.5"
        >
          <p className="text-xs font-semibold world-text">Record a Learning Mistake</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={conceptTag}
              onChange={(e) => setConceptTag(e.target.value)}
              placeholder="Weak concept (e.g., Chain Rule Signs)"
              className="world-input px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (e.g., Mathematics, SAT)"
              className="world-input px-2.5 py-1.5 text-xs"
            />
          </div>
          <input
            type="text"
            required
            value={exactMistake}
            onChange={(e) => setExactMistake(e.target.value)}
            placeholder="Exact mistake you made"
            className="world-input w-full px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={whyItHappened}
            onChange={(e) => setWhyItHappened(e.target.value)}
            placeholder="Why it happened (root misconception)"
            className="world-input w-full px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={simpleCorrection}
            onChange={(e) => setSimpleCorrection(e.target.value)}
            placeholder="Simple correction to remember"
            className="world-input w-full px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={correctRule}
            onChange={(e) => setCorrectRule(e.target.value)}
            placeholder="Correct formal rule"
            className="world-input w-full px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={newExample}
            onChange={(e) => setNewExample(e.target.value)}
            placeholder="Fresh worked example"
            className="world-input w-full px-2.5 py-1.5 text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="world-btn-soft px-3 py-1.5 text-xs rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="world-btn-primary px-3 py-1.5 text-xs rounded-lg disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save to Black Notebook'}
            </button>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--world-border)] p-5 text-center space-y-1.5">
          <p className="text-xs font-medium world-text">No mistakes logged in your Black Notebook yet.</p>
          <p className="text-[11px] world-text-muted">
            When you miss a check question with Astra or log a mistake above, it stays tracked here
            until you pass 3 spaced reassessments on separate sessions.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => {
            const picked = activeAnswers[entry.id];
            const feedback = reassessFeedback[entry.id];
            const statusText =
              entry.status === 'resolved'
                ? 'Resolved (3/3 Sessions)'
                : entry.status === 'improving'
                ? `Improving (${entry.consecutiveCorrectSessions}/${entry.requiredCorrectSessions} sessions)`
                : `Active Weakness (${entry.consecutiveCorrectSessions}/${entry.requiredCorrectSessions} sessions)`;

            return (
              <div
                key={entry.id}
                className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold world-text">{entry.conceptTag}</p>
                    <p className="text-[11px] world-text-muted">
                      {entry.subject} · Next reassessment: <span className="tabular-nums">{entry.nextReviewDate}</span>
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold tabular-nums shrink-0 ${
                      entry.status === 'resolved'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : entry.status === 'improving'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {statusText}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-1.5 text-xs bg-[var(--world-surface)] rounded-lg border border-[var(--world-border)] p-2.5">
                  <p>
                    <strong className="text-rose-600 dark:text-rose-400">Exact Mistake:</strong>{' '}
                    <span className="world-text">{entry.exactMistake}</span>
                  </p>
                  <p>
                    <strong className="world-text">Why It Happened:</strong>{' '}
                    <span className="world-text-muted">{entry.whyItHappened}</span>
                  </p>
                  <p>
                    <strong className="text-emerald-600 dark:text-emerald-400">Simple Correction:</strong>{' '}
                    <span className="world-text">{entry.simpleCorrection}</span>
                  </p>
                  <p>
                    <strong className="world-text">Correct Rule:</strong>{' '}
                    <span className="world-text-muted">{entry.correctRule}</span>
                  </p>
                  <p>
                    <strong className="world-text">New Example:</strong>{' '}
                    <span className="world-text-muted">{entry.newExample}</span>
                  </p>
                </div>

                {/* Different Practice Question for Reassessment */}
                <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2.5 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                    Spaced Reassessment Check
                  </p>
                  <p className="text-xs world-text font-medium">{entry.practiceQuestion.prompt}</p>
                  <div className="space-y-1">
                    {entry.practiceQuestion.options.map((opt, idx) => {
                      const isPicked = picked === idx;
                      const isRight = idx === entry.practiceQuestion.correctIndex;
                      let cls =
                        'w-full text-left text-[11px] px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ';
                      if (picked === undefined) {
                        cls +=
                          'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--accent-primary)] world-text';
                      } else if (isRight) {
                        cls +=
                          'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium';
                      } else if (isPicked) {
                        cls +=
                          'border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300';
                      } else {
                        cls += 'border-[var(--world-border)] opacity-60 world-text-muted';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={submittingId === entry.id}
                          onClick={() => handleSubmitReassessment(entry, idx)}
                          className={cls}
                        >
                          <span className="font-mono mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {feedback && (
                    <p className="text-[11px] world-text leading-relaxed pt-1">{feedback}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onPracticeConceptInMentor(entry.conceptTag, entry.subject)}
                    className="world-btn-soft px-2.5 py-1 text-[11px] rounded-lg"
                  >
                    Teach Me Differently
                  </button>
                  <button
                    type="button"
                    disabled={syncedIds[entry.id]}
                    onClick={async () => {
                      await onSyncEntryToJournal(entry);
                      setSyncedIds((prev) => ({ ...prev, [entry.id]: true }));
                    }}
                    className="world-btn-soft px-2.5 py-1 text-[11px] rounded-lg disabled:opacity-60"
                  >
                    {syncedIds[entry.id] ? 'Logged in Personal Journal' : 'Copy to Personal Journal'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. BLUE NOTEBOOK PANEL (Personal Discoveries & New Knowledge Archive)
// ---------------------------------------------------------------------------

interface BlueNotebookPanelProps {
  entries: BlueNotebookEntry[];
  onRefreshState: () => Promise<void>;
  onSyncEntryToJournal: (entry: BlueNotebookEntry) => Promise<void>;
}

export const BlueNotebookPanel: React.FC<BlueNotebookPanelProps> = ({
  entries,
  onRefreshState,
  onSyncEntryToJournal,
}) => {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Personal Discovery');
  const [discoverySummary, setDiscoverySummary] = useState('');
  const [whyItMatters, setWhyItMatters] = useState('');
  const [connectionToGoals, setConnectionToGoals] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [syncedIds, setSyncedIds] = useState<Record<string, boolean>>({});

  const filtered = entries.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.subject.toLowerCase().includes(q) ||
      item.discoverySummary.toLowerCase().includes(q)
    );
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !discoverySummary.trim()) return;
    setSaving(true);
    try {
      const resp = await fetch('/api/astra/blue-notebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          subject: subject.trim() || 'Personal Discovery',
          discoverySummary: discoverySummary.trim(),
          whyItMatters: whyItMatters.trim(),
          connectionToGoals: connectionToGoals.trim(),
          sourceUrl: sourceUrl.trim() || undefined,
          tags: [subject.trim().toLowerCase()],
        }),
      });
      if (resp.ok) {
        await onRefreshState();
        setTitle('');
        setDiscoverySummary('');
        setWhyItMatters('');
        setConnectionToGoals('');
        setSourceUrl('');
        setShowAdd(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/astra/blue-notebook/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await onRefreshState();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold world-text flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-500" />
              Blue Notebook · Personal Discoveries &amp; New Knowledge
            </h3>
            <p className="text-[11px] world-text-muted mt-0.5">
              Capture mental models, insights from textbooks, astrophysics breakthroughs, or
              verified research discoveries you want to keep.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="world-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] rounded-lg shrink-0"
          >
            <Plus className="w-3 h-3" />
            Add Discovery
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 world-text-muted absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your Blue Notebook discoveries..."
            className="world-input w-full pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] p-3.5 space-y-2"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Discovery title"
              className="world-input px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject / Domain"
              className="world-input px-2.5 py-1.5 text-xs"
            />
          </div>
          <textarea
            rows={2}
            required
            value={discoverySummary}
            onChange={(e) => setDiscoverySummary(e.target.value)}
            placeholder="What new concept, pattern, or fact did you discover?"
            className="world-input w-full px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={whyItMatters}
            onChange={(e) => setWhyItMatters(e.target.value)}
            placeholder="Why does this matter or clarify earlier ideas?"
            className="world-input w-full px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={connectionToGoals}
            onChange={(e) => setConnectionToGoals(e.target.value)}
            placeholder="How it connects to your studies, essays, or projects"
            className="world-input w-full px-2.5 py-1.5 text-xs"
          />
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="Optional source link (https://...)"
            className="world-input w-full px-2.5 py-1.5 text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="world-btn-soft px-3 py-1.5 text-xs rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="world-btn-primary px-3 py-1.5 text-xs rounded-lg"
            >
              {saving ? 'Saving...' : 'Save Discovery'}
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--world-border)] p-5 text-center space-y-1">
          <p className="text-xs font-medium world-text">No discoveries saved yet.</p>
          <p className="text-[11px] world-text-muted">
            Save insights from Astra Mentor sessions, Grounded Research Finder, or add your own
            above.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold world-text">{item.title}</p>
                  <p className="text-[11px] world-text-muted">
                    {item.subject} · <span className="tabular-nums">{item.date}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="world-text-muted hover:text-rose-500 p-1 cursor-pointer"
                  aria-label="Delete Blue Notebook discovery"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs world-text leading-relaxed">{item.discoverySummary}</p>
              {item.whyItMatters && (
                <p className="text-[11px] world-text-muted">
                  <strong className="world-text">Why it matters:</strong> {item.whyItMatters}
                </p>
              )}
              {item.connectionToGoals && (
                <p className="text-[11px] world-text-muted">
                  <strong className="world-text">Goal link:</strong> {item.connectionToGoals}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {item.sourceUrl && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    Source link <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <button
                  type="button"
                  disabled={syncedIds[item.id]}
                  onClick={async () => {
                    await onSyncEntryToJournal(item);
                    setSyncedIds((prev) => ({ ...prev, [item.id]: true }));
                  }}
                  className="world-btn-soft px-2.5 py-1 text-[11px] rounded-lg disabled:opacity-60"
                >
                  {syncedIds[item.id] ? 'Saved to Personal Journal' : 'Copy to Personal Journal'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. SPACED RETENTION PANEL (Long-Term Retention & Unfamiliar Variations)
// ---------------------------------------------------------------------------

interface SpacedRetentionPanelProps {
  records: SpacedRetentionRecord[];
  masteredConcepts: string[];
  onRefreshState: () => Promise<void>;
  onOpenTopicRevisionInMentor: (topic: string, subject: string) => void;
}

export const SpacedRetentionPanel: React.FC<SpacedRetentionPanelProps> = ({
  records,
  masteredConcepts,
  onRefreshState,
  onOpenTopicRevisionInMentor,
}) => {
  const [newTopic, setNewTopic] = useState('');
  const [newSubject, setNewSubject] = useState('Mathematics');
  const [busyTopicId, setBusyTopicId] = useState<string | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<{
    recordId: string;
    topic: string;
    subject: string;
    question: AstraPracticeQuestion;
    selectedIdx: number | null;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const trackedLower = new Set(records.map((r) => r.topic.toLowerCase()));
  const untrackedMastered = masteredConcepts.filter((m) => !trackedLower.has(m.toLowerCase()));

  const handleEnrollTopic = async (topic: string, subject: string) => {
    setNotice(null);
    const resp = await fetch('/api/astra/retention/record', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: topic.trim(),
        subject: subject.trim() || 'Academic Study',
        scorePct: 85,
        variationType: 'Initial Verified Mastery',
      }),
    });
    if (resp.ok) {
      await onRefreshState();
      setNewTopic('');
      setNotice(`Scheduled "${topic}" for spaced retrieval (+3d -> +7d -> +14d -> +30d).`);
    }
  };

  const handleGenerateChallenge = async (rec: SpacedRetentionRecord) => {
    setBusyTopicId(rec.id);
    setNotice(null);
    try {
      const result = await safeFetchJson<AstraPracticeQuestion & { error?: string }>(
        '/api/astra/retention/challenge',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: rec.topic,
            subject: rec.subject,
            previousPrompts: rec.reviewHistory.map((h) => h.variationType),
          }),
        },
        { timeoutMs: 38_000, maxRetries: 1, serviceLabel: 'Retention challenge' }
      );
      if (!result.ok || !result.data) {
        throw new Error(result.error || 'Could not generate variation check.');
      }
      setActiveChallenge({
        recordId: rec.id,
        topic: rec.topic,
        subject: rec.subject,
        question: result.data,
        selectedIdx: null,
      });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to generate variation check.');
    } finally {
      setBusyTopicId(null);
    }
  };

  const handleAnswerChallenge = async (optionIdx: number) => {
    if (!activeChallenge || activeChallenge.selectedIdx !== null) return;
    const isCorrect = optionIdx === activeChallenge.question.correctIndex;
    const nextScore = isCorrect ? 92 : 45;

    setActiveChallenge((prev) => (prev ? { ...prev, selectedIdx: optionIdx } : null));

    const resp = await fetch('/api/astra/retention/record', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: activeChallenge.recordId,
        topic: activeChallenge.topic,
        subject: activeChallenge.subject,
        scorePct: nextScore,
        variationType: activeChallenge.question.variationLabel || 'Unfamiliar Application Variation',
      }),
    });
    if (resp.ok) {
      await onRefreshState();
      setNotice(
        isCorrect
          ? `Retention verified on unfamiliar variation (${nextScore}%). Spaced interval extended.`
          : `Performance declined (${nextScore}%). "Previously Mastered" stays recorded, and revision has been reopened separately.`
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-2">
        <h3 className="text-xs font-semibold world-text flex items-center gap-1.5">
          <CalendarClock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          Spaced Retrieval &amp; Long-Term Retention
        </h3>
        <p className="text-[11px] world-text-muted leading-relaxed">
          Mastered topics are re-tested across spaced intervals with unfamiliar application twists.
          <strong> Previously Mastered</strong> and <strong>Current Retention</strong> are tracked
          separately — if recall drops, revision reopens honestly without erasing your history.
        </p>

        {untrackedMastered.length > 0 && (
          <div className="pt-2 border-t border-[var(--world-border)] space-y-1.5">
            <p className="text-[11px] font-medium world-text">
              Enroll verified mastered concepts into spaced review:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {untrackedMastered.slice(0, 5).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleEnrollTopic(m, 'Verified Mastery')}
                  className="world-btn-soft px-2 py-1 text-[11px] rounded-lg"
                >
                  + Schedule {m}
                </button>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newTopic.trim()) void handleEnrollTopic(newTopic, newSubject);
          }}
          className="flex flex-wrap gap-2 pt-2 border-t border-[var(--world-border)]"
        >
          <input
            type="text"
            value={newTopic}
            onChange={(e) => setNewTopic(e.target.value)}
            placeholder="Add mastered topic for spaced checks..."
            className="world-input flex-1 min-w-[160px] px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            placeholder="Subject"
            className="world-input w-28 px-2.5 py-1.5 text-xs"
          />
          <button
            type="submit"
            disabled={!newTopic.trim()}
            className="world-btn-primary px-3 py-1.5 text-xs rounded-lg disabled:opacity-45"
          >
            Schedule
          </button>
        </form>
      </div>

      {notice && (
        <div className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)] px-3 py-2 text-[11px] world-text">
          {notice}
        </div>
      )}

      {activeChallenge && (
        <div className="rounded-xl border border-[var(--accent-primary)] bg-[var(--world-surface)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              Unfamiliar Variation Check · {activeChallenge.topic}
            </p>
            <button
              type="button"
              onClick={() => setActiveChallenge(null)}
              className="text-[11px] world-text-muted hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>
          {activeChallenge.question.variationLabel && (
            <p className="text-[11px] world-text-muted">
              Twist: {activeChallenge.question.variationLabel}
            </p>
          )}
          <p className="text-xs font-medium world-text">{activeChallenge.question.prompt}</p>
          <div className="space-y-1.5">
            {activeChallenge.question.options.map((opt, idx) => {
              const picked = activeChallenge.selectedIdx;
              const isRight = idx === activeChallenge.question.correctIndex;
              let cls =
                'w-full text-left text-xs px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ';
              if (picked === null) {
                cls +=
                  'border-[var(--world-border)] bg-[var(--world-surface-soft)] hover:border-[var(--accent-primary)] world-text';
              } else if (isRight) {
                cls +=
                  'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium';
              } else if (picked === idx) {
                cls += 'border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300';
              } else {
                cls += 'border-[var(--world-border)] opacity-60 world-text-muted';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handleAnswerChallenge(idx)}
                  className={cls}
                >
                  <span className="font-mono mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                  {opt}
                </button>
              );
            })}
          </div>
          {activeChallenge.selectedIdx !== null && (
            <p className="text-xs world-text leading-relaxed pt-1">
              {activeChallenge.question.explanation}
            </p>
          )}
        </div>
      )}

      {records.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--world-border)] p-5 text-center space-y-1">
          <p className="text-xs font-medium world-text">No spaced retention schedules active yet.</p>
          <p className="text-[11px] world-text-muted">
            Enroll a mastered topic above so Astra can re-test your long-term application.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {records.map((rec) => {
            const effectiveStatus = getEffectiveRetentionStatus(rec);
            const declining = effectiveStatus === 'Declining — Revision Reopened';
            const due = effectiveStatus === 'Due for Review';

            return (
              <div
                key={rec.id}
                className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold world-text">{rec.topic}</p>
                    <p className="text-[11px] world-text-muted">
                      {rec.subject} · Interval: <span className="tabular-nums">{rec.intervalDays}d</span> · Next review:{' '}
                      <span className="tabular-nums">{rec.nextReviewDate}</span>
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      declining
                        ? 'text-rose-600 dark:text-rose-400'
                        : due
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {effectiveStatus}
                  </span>
                </div>

                {/* Separate metrics: Previously Mastered vs Current Retention */}
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-[var(--world-surface)] rounded-lg border border-[var(--world-border)] p-2">
                  <div>
                    <span className="world-text-muted block">Previously Mastered</span>
                    <strong className="world-text flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      {rec.previouslyMastered
                        ? `Yes (${rec.masteredAt || 'Verified'})`
                        : 'Not yet verified'}
                    </strong>
                  </div>
                  <div>
                    <span className="world-text-muted block">Current Retention</span>
                    <strong className="world-text tabular-nums block mt-0.5">
                      {rec.currentRetentionPct}%
                      {rec.revisionReopenedCount > 0
                        ? ` · Reopened ${rec.revisionReopenedCount}x`
                        : ''}
                    </strong>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyTopicId === rec.id}
                    onClick={() => handleGenerateChallenge(rec)}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] rounded-lg disabled:opacity-50"
                  >
                    {busyTopicId === rec.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3 h-3" />
                    )}
                    Test Unfamiliar Variation
                  </button>
                  {declining && (
                    <button
                      type="button"
                      onClick={() => onOpenTopicRevisionInMentor(rec.topic, rec.subject)}
                      className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] rounded-lg"
                    >
                      <AlertTriangle className="w-3 h-3 text-rose-500" />
                      Reopen Guided Revision
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. CREDIBLE GROUNDED RESEARCH FINDER PANEL
// ---------------------------------------------------------------------------

interface GroundedResearchPanelProps {
  evidenceSnapshot: AstraStudentEvidenceSnapshot;
  onSaveResourceToBlueNotebook: (resource: AstraResearchResource) => Promise<void>;
}

export const GroundedResearchPanel: React.FC<GroundedResearchPanelProps> = ({
  evidenceSnapshot,
  onSaveResourceToBlueNotebook,
}) => {
  const [query, setQuery] = useState('');
  const [focusType, setFocusType] = useState<
    'all' | 'official_exams' | 'books_pdfs' | 'courses' | 'universities_scholarships'
  >('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [verifiedDate, setVerifiedDate] = useState<string | null>(null);
  const [resources, setResources] = useState<AstraResearchResource[]>([]);
  const [groundingSources, setGroundingSources] = useState<{ title: string; url: string }[]>([]);
  const [savedUrls, setSavedUrls] = useState<Record<string, boolean>>({});

  const runSearch = async (customQuery?: string) => {
    const q = (customQuery ?? query).trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const result = await safeFetchJson<{
        summary?: string;
        verifiedDate?: string;
        resources?: AstraResearchResource[];
        groundingSources?: { title: string; url: string }[];
        error?: string;
      }>(
        '/api/astra/research',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: q,
            focusType,
            evidenceSnapshot,
          }),
        },
        { timeoutMs: 42_000, maxRetries: 1, serviceLabel: 'Research Finder' }
      );
      if (!result.ok || !result.data) throw new Error(result.error || 'Research search failed.');
      const payload = result.data;
      setSummary(payload.summary || null);
      setVerifiedDate(payload.verifiedDate || null);
      setResources(Array.isArray(payload.resources) ? payload.resources : []);
      setGroundingSources(Array.isArray(payload.groundingSources) ? payload.groundingSources : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Research search failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-2.5">
        <div>
          <h3 className="text-xs font-semibold world-text flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            Credible Grounded Research Finder
          </h3>
          <p className="text-[11px] world-text-muted mt-0.5 leading-relaxed">
            Searches legitimate publicly available books, official sample exams, courses, and
            university guides with direct links, Free vs. Paid labels, source classification
            (Official vs. Independent Advice vs. Student Experience), and verification dates. Never
            uses rumors or leaked exam materials.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch();
          }}
          className="space-y-2"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Official Digital SAT Math practice tests, MIT OCW Linear Algebra..."
              className="world-input flex-1 px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="world-btn-primary px-3 py-1.5 text-xs rounded-lg disabled:opacity-45 shrink-0 inline-flex items-center gap-1.5"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Verify
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Credible Sources' },
              { id: 'official_exams', label: 'Official Sample Exams' },
              { id: 'books_pdfs', label: 'Books & Public PDFs' },
              { id: 'courses', label: 'Open Courses' },
              { id: 'universities_scholarships', label: 'Admissions & Aid' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFocusType(opt.id as typeof focusType)}
                className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  focusType === opt.id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-transparent font-medium'
                    : 'bg-[var(--world-surface)] border-[var(--world-border)] world-text-muted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </form>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {[
            'Official Digital SAT sample exams and Bluebook',
            'Official IELTS Academic sample test papers',
            'OpenStax free Calculus & Physics textbooks',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setQuery(preset);
                void runSearch(preset);
              }}
              className="text-[11px] px-2 py-1 rounded-lg bg-[var(--world-surface)] border border-[var(--world-border)] world-text-muted hover:text-[var(--world-text)] cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {summary && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3 text-xs world-text">
          <p>{summary}</p>
          {verifiedDate && (
            <p className="text-[11px] world-text-muted mt-1 tabular-nums">
              Live Google Search verified: {verifiedDate}
            </p>
          )}
        </div>
      )}

      {resources.length > 0 && (
        <div className="space-y-2.5">
          {resources.map((res, idx) => (
            <div
              key={`${res.url}_${idx}`}
              className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1"
                  >
                    <span>{res.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                  <p className="text-[11px] world-text-muted mt-0.5">
                    {res.provider} · <span className="tabular-nums">{res.publicationOrVerificationDate}</span>
                  </p>
                </div>
                <div className="text-right shrink-0 space-y-0.5">
                  <span
                    className={`block text-[11px] font-semibold ${
                      res.pricing === 'Free'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : res.pricing === 'Paid'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-sky-600 dark:text-sky-400'
                    }`}
                  >
                    {res.pricing}
                  </span>
                  <span className="block text-[10px] font-medium world-text-muted">
                    {res.sourceClassification}
                  </span>
                </div>
              </div>

              <p className="text-xs world-text leading-relaxed">{res.summary}</p>
              <p className="text-[11px] world-text-muted">
                <strong className="world-text">Access &amp; Cost:</strong> {res.accessNotes}
              </p>
              {res.whyRelevant && (
                <p className="text-[11px] world-text-muted">
                  <strong className="world-text">Why relevant:</strong> {res.whyRelevant}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-lg"
                >
                  <BookOpen className="w-3 h-3" />
                  Open Official / Source Page
                </a>
                <button
                  type="button"
                  disabled={savedUrls[res.url]}
                  onClick={async () => {
                    await onSaveResourceToBlueNotebook(res);
                    setSavedUrls((prev) => ({ ...prev, [res.url]: true }));
                  }}
                  className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-lg disabled:opacity-60"
                >
                  <Sparkles className="w-3 h-3 text-sky-500" />
                  {savedUrls[res.url] ? 'Saved to Blue Notebook' : 'Save to Blue Notebook'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {groundingSources.length > 0 && (
        <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] p-3 space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider world-text-muted">
            Direct Google Search Grounding Sources
          </p>
          <ul className="space-y-1">
            {groundingSources.slice(0, 6).map((src) => (
              <li key={src.url} className="text-[11px] truncate">
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span className="truncate">{src.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
