import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  EVIDENCE_STATUS_LABELS,
  EVIDENCE_STATUS_ORDER,
  EvidenceStatus,
  JournalEntry,
  PersonalJournalCategoryId,
} from '../types/foundation';
import {
  inferPersonalJournalCategoryFromJournal,
  PERSONAL_JOURNAL_CATEGORIES,
  PERSONAL_JOURNAL_CATEGORY_MAP,
} from '../engine/journalAndAuditEngine';
import { createId } from '../db/indexedDb';

interface CentralPersonalJournalPanelProps {
  initialCategory?: PersonalJournalCategoryId | 'all';
}

export const CentralPersonalJournalPanel: React.FC<CentralPersonalJournalPanelProps> = ({
  initialCategory = 'all',
}) => {
  const {
    data,
    saveJournalEntry,
    trashJournalEntry,
    restoreJournalEntry,
    deleteJournalEntry,
    requestConfirm,
    notify,
  } = useFoundation();

  const [selectedCategory, setSelectedCategory] = useState<PersonalJournalCategoryId | 'all'>(
    initialCategory
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<EvidenceStatus | 'all'>('all');
  const [showTrash, setShowTrash] = useState<boolean>(false);

  // Create / Edit Composer State
  const [showComposer, setShowComposer] = useState<boolean>(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [draftCategory, setDraftCategory] = useState<PersonalJournalCategoryId>('mathematics');
  const [draftDate, setDraftDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [draftTime, setDraftTime] = useState<string>(() => new Date().toISOString().slice(11, 16));
  const [draftStatus, setDraftStatus] = useState<EvidenceStatus>('completed');
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftSubject, setDraftSubject] = useState<string>('');
  const [draftWhatLearned, setDraftWhatLearned] = useState<string>('');
  const [draftWhatCompleted, setDraftWhatCompleted] = useState<string>('');
  const [draftAssessment, setDraftAssessment] = useState<string>('');
  const [draftMistakes, setDraftMistakes] = useState<string>('');
  const [draftResources, setDraftResources] = useState<string>('');
  const [draftEvidence, setDraftEvidence] = useState<string>('');
  const [draftNextActions, setDraftNextActions] = useState<string>('');
  const [expandedDiffId, setExpandedDiffId] = useState<string | null>(null);

  const activeJournals = useMemo(
    () => data.journals.filter((j) => !j.isTrashed),
    [data.journals]
  );
  const trashedJournals = useMemo(
    () => data.journals.filter((j) => Boolean(j.isTrashed)),
    [data.journals]
  );

  // Live category counts across all 16 categories
  const categoryCounts = useMemo(() => {
    const counts = new Map<PersonalJournalCategoryId, number>();
    for (const c of PERSONAL_JOURNAL_CATEGORIES) counts.set(c.id, 0);
    for (const entry of activeJournals) {
      const cat = inferPersonalJournalCategoryFromJournal(entry);
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return counts;
  }, [activeJournals]);

  const displayedEntries = useMemo(() => {
    const pool = showTrash ? trashedJournals : activeJournals;
    const q = searchQuery.trim().toLowerCase();
    return pool.filter((entry) => {
      const cat = inferPersonalJournalCategoryFromJournal(entry);
      if (!showTrash && selectedCategory !== 'all' && cat !== selectedCategory) return false;
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        entry.title,
        entry.relatedSubject,
        entry.subject,
        entry.topic,
        entry.keyLearning,
        entry.whatCompleted,
        entry.assessmentSummary,
        entry.mistakesAndWeakPoints,
        entry.observationNotes,
        entry.findings,
        entry.reflections,
        entry.readingNotes,
        entry.body,
        entry.relatedUniversityName,
        ...(entry.resourcesAndLinks ?? []),
        ...(entry.evidenceAttachments ?? []),
        ...(entry.nextActions ?? []),
        ...(entry.tags ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [showTrash, trashedJournals, activeJournals, selectedCategory, statusFilter, searchQuery]);

  const resetComposer = () => {
    setEditingEntryId(null);
    setDraftCategory(selectedCategory === 'all' ? 'mathematics' : selectedCategory);
    setDraftDate(new Date().toISOString().slice(0, 10));
    setDraftTime(new Date().toISOString().slice(11, 16));
    setDraftStatus('completed');
    setDraftTitle('');
    setDraftSubject('');
    setDraftWhatLearned('');
    setDraftWhatCompleted('');
    setDraftAssessment('');
    setDraftMistakes('');
    setDraftResources('');
    setDraftEvidence('');
    setDraftNextActions('');
  };

  const openCreateForm = () => {
    resetComposer();
    setShowComposer(true);
  };

  const openEditForm = (entry: JournalEntry) => {
    const cat = inferPersonalJournalCategoryFromJournal(entry);
    setEditingEntryId(entry.id);
    setDraftCategory(cat);
    setDraftDate(entry.date || new Date().toISOString().slice(0, 10));
    setDraftTime(entry.activityTime || entry.updatedAt.slice(11, 16));
    setDraftStatus(entry.status);
    setDraftTitle(entry.title);
    setDraftSubject(entry.relatedSubject || entry.subject || PERSONAL_JOURNAL_CATEGORY_MAP[cat].label);
    setDraftWhatLearned(
      entry.keyLearning ||
        entry.observationNotes ||
        entry.findings ||
        entry.reflections ||
        entry.readingNotes ||
        entry.body ||
        ''
    );
    setDraftWhatCompleted(entry.whatCompleted || entry.dailyActivities || entry.evidenceSummary || '');
    setDraftAssessment(entry.assessmentSummary || '');
    setDraftMistakes(entry.mistakesAndWeakPoints || entry.missedTasks || '');
    setDraftResources(
      [...(entry.resourcesAndLinks ?? []), ...(entry.sourceUrl ? [entry.sourceUrl] : [])]
        .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i)
        .join('\n')
    );
    setDraftEvidence((entry.evidenceAttachments ?? []).join('\n'));
    setDraftNextActions((entry.nextActions ?? []).join('\n'));
    setShowComposer(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;

    const existing = editingEntryId ? data.journals.find((j) => j.id === editingEntryId) : undefined;
    const catMeta = PERSONAL_JOURNAL_CATEGORY_MAP[draftCategory];
    const now = new Date().toISOString();

    const resourcesList = draftResources
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const evidenceList = draftEvidence
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const nextActionsList = draftNextActions
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: JournalEntry = {
      ...(existing ?? {
        id: createId('jrn'),
        section: catMeta.defaultSection,
        createdAt: now,
        updatedAt: now,
        history: [],
      }),
      section: existing?.section ?? catMeta.defaultSection,
      journalCategory: draftCategory,
      title: draftTitle.trim(),
      date: draftDate,
      activityTime: draftTime,
      status: draftStatus,
      relatedSubject: draftSubject.trim() || catMeta.label,
      subject: draftSubject.trim() || catMeta.label,
      keyLearning: draftWhatLearned.trim() || undefined,
      whatCompleted: draftWhatCompleted.trim() || undefined,
      assessmentSummary: draftAssessment.trim() || undefined,
      mistakesAndWeakPoints: draftMistakes.trim() || undefined,
      resourcesAndLinks: resourcesList,
      sourceUrl: resourcesList.find((r) => /^https?:\/\//i.test(r)) ?? existing?.sourceUrl,
      evidenceAttachments: evidenceList,
      evidenceSummary: evidenceList.join(' · ') || draftWhatCompleted.trim() || undefined,
      nextActions: nextActionsList,
      tags: Array.from(new Set([...(existing?.tags ?? []), catMeta.shortLabel])),
      isTrashed: false,
      trashedAt: null,
      updatedAt: now,
    };

    // Only link to Activity Ledger if user marked a genuine completed/assessed/verified/mastered record
    await saveJournalEntry(payload, true);
    setShowComposer(false);
    resetComposer();
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      categoryFilter: selectedCategory,
      count: displayedEntries.length,
      entries: displayedEntries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cosmos-personal-journal-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify({
      kind: 'success',
      title: 'Personal Journal exported (JSON)',
      detail: `${displayedEntries.length} record(s) saved.`,
    });
  };

  const handleExportMarkdown = () => {
    const lines: string[] = [
      `# Personal Development Journal Export`,
      `Exported: ${new Date().toISOString()}`,
      `Records: ${displayedEntries.length}`,
      '',
    ];
    for (const entry of displayedEntries) {
      const cat = inferPersonalJournalCategoryFromJournal(entry);
      const catMeta = PERSONAL_JOURNAL_CATEGORY_MAP[cat];
      lines.push(`## ${entry.title}`);
      lines.push(
        `- **Date & Time:** ${entry.date} ${entry.activityTime ?? ''}`.trim()
      );
      lines.push(`- **Category & Subject:** ${catMeta.label} (${entry.relatedSubject || entry.subject || catMeta.label})`);
      lines.push(`- **Status:** ${EVIDENCE_STATUS_LABELS[entry.status]}`);
      if (entry.keyLearning || entry.reflections || entry.findings || entry.observationNotes) {
        lines.push(
          `- **What I Learned:** ${entry.keyLearning || entry.findings || entry.observationNotes || entry.reflections}`
        );
      }
      if (entry.whatCompleted || entry.evidenceSummary) {
        lines.push(`- **What I Completed:** ${entry.whatCompleted || entry.evidenceSummary}`);
      }
      if (entry.assessmentSummary) {
        lines.push(`- **Assessment Results:** ${entry.assessmentSummary}`);
      }
      if (entry.mistakesAndWeakPoints || entry.missedTasks) {
        lines.push(`- **Mistakes & Weak Points:** ${entry.mistakesAndWeakPoints || entry.missedTasks}`);
      }
      if ((entry.resourcesAndLinks && entry.resourcesAndLinks.length > 0) || entry.sourceUrl) {
        const links = Array.from(
          new Set([...(entry.resourcesAndLinks ?? []), ...(entry.sourceUrl ? [entry.sourceUrl] : [])])
        );
        lines.push(`- **Resources & Links:** ${links.join(', ')}`);
      }
      if (entry.evidenceAttachments && entry.evidenceAttachments.length > 0) {
        lines.push(`- **Evidence & Attachments:** ${entry.evidenceAttachments.join('; ')}`);
      }
      if (entry.nextActions && entry.nextActions.length > 0) {
        lines.push(`- **Next Recommended Action:** ${entry.nextActions.join('; ')}`);
      }
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cosmos-personal-journal-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    notify({
      kind: 'success',
      title: 'Personal Journal exported (Markdown)',
      detail: `${displayedEntries.length} record(s) saved.`,
    });
  };

  return (
    <section className="space-y-5">
      {/* Control Bar */}
      <div className="world-panel p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              Central Development Record · 16 Connected Academic &amp; Discovery Categories
            </div>
            <h2 className="font-serif-display text-xl font-semibold world-text">
              Personal Journal Archive
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Completed assessments, uploaded study documents, university research, essay revisions (with original &amp; revised snapshots), and reflections sync here automatically. Opening a page never creates a completed record.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openCreateForm}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Structured Record
            </button>
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              Export MD
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => setShowTrash((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                showTrash ? 'world-btn-primary' : 'world-btn-soft'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Recovery Trash ({trashedJournals.length})
            </button>
          </div>
        </div>

        {/* 16-Category Selector Grid */}
        {!showTrash && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  selectedCategory === 'all'
                    ? 'world-btn-primary'
                    : 'world-btn-soft'
                }`}
              >
                All 16 Categories ({activeJournals.length})
              </button>
              {PERSONAL_JOURNAL_CATEGORIES.map((cat) => {
                const count = categoryCounts.get(cat.id) ?? 0;
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      active ? 'world-btn-primary' : 'world-btn-soft'
                    }`}
                  >
                    {cat.shortLabel} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Search & Status Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 world-text-soft" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, what I learned, mistakes, scores, universities, sources, or next actions..."
              className="world-input w-full pl-8 pr-3 py-2 text-xs rounded-xl"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as EvidenceStatus | 'all')}
            className="world-input px-3 py-2 text-xs rounded-xl"
          >
            <option value="all">All Statuses</option>
            {EVIDENCE_STATUS_ORDER.map((st) => (
              <option key={st} value={st}>
                {EVIDENCE_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Create / Edit Structured 10-Field Record Composer */}
      {showComposer && (
        <form onSubmit={handleSaveEntry} className="world-panel p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-lg font-semibold world-text">
                {editingEntryId ? 'Edit Journal Record' : 'Record New Development Entry'}
              </h3>
              <p className="text-xs world-text-muted">
                Capture all 10 structured development fields. Setting status to Planned or Started records a draft without granting XP.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowComposer(false);
                resetComposer();
              }}
              className="world-btn-soft p-1.5 rounded-lg cursor-pointer"
              aria-label="Close composer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium world-text-soft mb-1">
                Category (16 Development Areas)
              </label>
              <select
                value={draftCategory}
                onChange={(e) => {
                  const next = e.target.value as PersonalJournalCategoryId;
                  setDraftCategory(next);
                  if (!draftSubject.trim()) {
                    setDraftSubject(PERSONAL_JOURNAL_CATEGORY_MAP[next].label);
                  }
                }}
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              >
                {PERSONAL_JOURNAL_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">Date</label>
              <input
                type="date"
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">Time</label>
              <input
                type="time"
                value={draftTime}
                onChange={(e) => setDraftTime(e.target.value)}
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium world-text-soft mb-1">
                Activity or Lesson Title *
              </label>
              <input
                type="text"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="e.g. Digital SAT Math Linear Systems Practice Set"
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">
                Subject / Sub-topic
              </label>
              <input
                type="text"
                value={draftSubject}
                onChange={(e) => setDraftSubject(e.target.value)}
                placeholder="e.g. Algebra II / Linear Systems"
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">Status</label>
              <select
                value={draftStatus}
                onChange={(e) => setDraftStatus(e.target.value as EvidenceStatus)}
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              >
                {EVIDENCE_STATUS_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {EVIDENCE_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">
                What I Learned
              </label>
              <textarea
                rows={3}
                value={draftWhatLearned}
                onChange={(e) => setDraftWhatLearned(e.target.value)}
                placeholder="Key insights, rules, concepts, or research discoveries..."
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">
                What I Completed
              </label>
              <textarea
                rows={3}
                value={draftWhatCompleted}
                onChange={(e) => setDraftWhatCompleted(e.target.value)}
                placeholder="Concrete deliverable, problems solved, pages read, or experiments executed..."
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">
                Assessment Results
              </label>
              <textarea
                rows={2}
                value={draftAssessment}
                onChange={(e) => setDraftAssessment(e.target.value)}
                placeholder="e.g. 9/10 (90%) on timed quiz; Band 7.5 writing rubric self-check..."
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">
                Mistakes &amp; Weak Points
              </label>
              <textarea
                rows={2}
                value={draftMistakes}
                onChange={(e) => setDraftMistakes(e.target.value)}
                placeholder="Specific errors, misread questions, or concepts needing remediation..."
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">
                Resources &amp; Source Links (one per line)
              </label>
              <textarea
                rows={2}
                value={draftResources}
                onChange={(e) => setDraftResources(e.target.value)}
                placeholder="https://official-source.edu/admissions"
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium world-text-soft mb-1">
                Evidence &amp; Attachments (one per line)
              </label>
              <textarea
                rows={2}
                value={draftEvidence}
                onChange={(e) => setDraftEvidence(e.target.value)}
                placeholder="Uploaded PDF filename, lab data sheet, or revision ID"
                className="world-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium world-text-soft mb-1">
              Next Recommended Action (one per line)
            </label>
            <textarea
              rows={2}
              value={draftNextActions}
              onChange={(e) => setDraftNextActions(e.target.value)}
              placeholder="e.g. Complete 5 targeted drills on quadratic discriminants tomorrow"
              className="world-input w-full px-3 py-2 text-xs rounded-xl"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowComposer(false);
                resetComposer();
              }}
              className="world-btn-soft px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {editingEntryId ? 'Save Changes' : 'Save Record'}
            </button>
          </div>
        </form>
      )}

      {/* Records List */}
      {displayedEntries.length === 0 ? (
        <div className="world-panel p-8 text-center space-y-2">
          <div className="font-serif-display text-lg font-semibold world-text">
            {showTrash
              ? 'Recovery Trash is Empty'
              : 'No Development Records Match This View Yet'}
          </div>
          <p className="text-xs world-text-muted max-w-lg mx-auto">
            {showTrash
              ? 'Deleted journal entries are safely held here so you can restore them anytime.'
              : 'Complete a mathematics assessment, upload study material, save an essay revision, log university research, or click "New Structured Record" above. Simply visiting a page never creates a completed record.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayedEntries.map((entry) => {
            const cat = inferPersonalJournalCategoryFromJournal(entry);
            const catMeta = PERSONAL_JOURNAL_CATEGORY_MAP[cat];
            const learnedText =
              entry.keyLearning ||
              entry.keyFindings ||
              entry.findings ||
              entry.observationNotes ||
              entry.reflections ||
              entry.readingNotes ||
              entry.body;
            const completedText =
              entry.whatCompleted || entry.dailyActivities || entry.evidenceSummary;
            const mistakesText = entry.mistakesAndWeakPoints || entry.missedTasks;
            const allLinks = Array.from(
              new Set([
                ...(entry.resourcesAndLinks ?? []),
                ...(entry.sourceUrl ? [entry.sourceUrl] : []),
              ])
            );
            const attachments = entry.evidenceAttachments ?? [];
            const hasEssayDiff = Boolean(
              entry.originalContentSnapshot || entry.revisedContentSnapshot
            );
            const isDiffExpanded = expandedDiffId === entry.id;

            return (
              <article key={entry.id} className="world-panel p-5 space-y-3.5">
                {/* Metadata Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-[11px] world-text-soft">
                        {entry.date}
                        {entry.activityTime ? ` · ${entry.activityTime}` : ''}
                      </span>
                      <span className="world-text-soft">·</span>
                      <span
                        className="font-semibold"
                        style={{ color: catMeta.color }}
                      >
                        {catMeta.label}
                      </span>
                      {(entry.relatedSubject || entry.subject) &&
                        (entry.relatedSubject || entry.subject) !== catMeta.label && (
                          <>
                            <span className="world-text-soft">·</span>
                            <span className="world-text-muted">
                              {entry.relatedSubject || entry.subject}
                            </span>
                          </>
                        )}
                      <span className="world-text-soft">·</span>
                      <span className="font-medium world-text">
                        {EVIDENCE_STATUS_LABELS[entry.status]}
                      </span>
                      {entry.autoRecordedSource && (
                        <>
                          <span className="world-text-soft">·</span>
                          <span className="text-[11px] world-text-soft">
                            Auto-recorded ({entry.autoRecordedSource})
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif-display text-base font-semibold world-text">
                      {entry.title}
                    </h3>
                  </div>

                  {/* Entry Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {showTrash ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void restoreJournalEntry(entry.id)}
                          className="world-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await requestConfirm({
                              title: 'Permanently delete journal record?',
                              message: `"${entry.title}" will be permanently removed from IndexedDB.`,
                              confirmLabel: 'Delete Permanently',
                              tone: 'danger',
                            });
                            if (ok) await deleteJournalEntry(entry.id);
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-300 border border-rose-500/30 cursor-pointer"
                        >
                          Delete Forever
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(entry)}
                          className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void trashJournalEntry(entry.id)}
                          className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
                          title="Move to Recovery Trash"
                        >
                          <Trash2 className="w-3 h-3" />
                          Trash
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* 10-Field Structured Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="world-inset p-3 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                      What I Learned
                    </div>
                    <p className="world-text whitespace-pre-wrap leading-relaxed">
                      {learnedText || 'No learning summary recorded yet.'}
                    </p>
                  </div>
                  <div className="world-inset p-3 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                      What I Completed
                    </div>
                    <p className="world-text whitespace-pre-wrap leading-relaxed">
                      {completedText || 'No completed deliverable summary recorded.'}
                    </p>
                  </div>

                  {(entry.assessmentSummary || mistakesText) && (
                    <>
                      <div className="world-inset p-3 space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                          Assessment Results
                        </div>
                        <p className="world-text leading-relaxed">
                          {entry.assessmentSummary || 'No scored assessment attached.'}
                        </p>
                      </div>
                      <div className="world-inset p-3 space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                          Mistakes &amp; Weak Points
                        </div>
                        <p className="world-text leading-relaxed">
                          {mistakesText || 'None flagged in this entry.'}
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {/* Preserved Essay Studio Original vs. Revised Snapshot Viewer */}
                {hasEssayDiff && (
                  <div className="world-inset p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                        Preserved Essay Revision Snapshots (Original &amp; Revised)
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedDiffId(isDiffExpanded ? null : entry.id)}
                        className="world-btn-soft px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                      >
                        {isDiffExpanded ? 'Hide Version Comparison' : 'Compare Original vs. Revised'}
                      </button>
                    </div>
                    {isDiffExpanded && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--border-subtle)] space-y-1">
                          <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                            Original / Prior Snapshot
                          </div>
                          <div className="world-text-muted whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                            {entry.originalContentSnapshot || '(No earlier revision snapshot)'}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--border-subtle)] space-y-1">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                            Revised Version Saved
                          </div>
                          <div className="world-text whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                            {entry.revisedContentSnapshot || '(Empty draft)'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Resources, Evidence & Next Action Footer */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1 border-t border-[var(--border-subtle)]">
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                      Resources &amp; Source Links
                    </div>
                    {allLinks.length === 0 ? (
                      <div className="world-text-soft">None attached</div>
                    ) : (
                      <div className="space-y-1">
                        {allLinks.map((link, idx) =>
                          /^https?:\/\//i.test(link) ? (
                            <a
                              key={idx}
                              href={link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300 hover:underline break-all"
                            >
                              {link}
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ) : (
                            <div key={idx} className="world-text-muted break-words">
                              {link}
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                      Evidence &amp; Attachments
                    </div>
                    {attachments.length === 0 ? (
                      <div className="world-text-soft">
                        {entry.linkedActivityId ? `Linked Activity: ${entry.linkedActivityId}` : 'None attached'}
                      </div>
                    ) : (
                      <ul className="space-y-0.5 world-text-muted">
                        {attachments.map((att, idx) => (
                          <li key={idx} className="truncate" title={att}>
                            {att}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                      Next Recommended Action
                    </div>
                    {entry.nextActions && entry.nextActions.length > 0 ? (
                      <ul className="space-y-0.5 world-text">
                        {entry.nextActions.map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>
                    ) : (
                      <div className="world-text-soft">No next action specified</div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
