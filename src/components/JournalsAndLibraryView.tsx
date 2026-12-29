import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircleDashed,
  Clock,
  ExternalLink,
  Filter,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  EBookShelfCountry,
  EVIDENCE_STATUS_LABELS,
  EVIDENCE_STATUS_ORDER,
  EvidenceStatus,
  JournalEntry,
  JournalSection,
  SourceAttributionType,
} from '../types/foundation';
import { createId } from '../db/indexedDb';
import { isSubstantiatedCompletion } from '../engine/evidenceEngine';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import { ActivityTile, ActivityTileDetailDrawer, ActivityTileState } from './ActivityTile';
import { CentralPersonalJournalPanel } from './CentralPersonalJournalPanel';
import { PersonalJournalCategoryId } from '../types/foundation';

const JOURNAL_SECTIONS: { key: JournalSection; label: string; description: string }[] = [
  {
    key: 'exploration',
    label: '1. Exploration Journal',
    description: 'Connected to Earth Hub Observatory, Deep Space Finder, and Universe studies.',
  },
  {
    key: 'laboratory',
    label: '2. Laboratory Research',
    description: 'Research questions, hypotheses, experiments, observations, findings, and conclusions.',
  },
  {
    key: 'student_personal',
    label: '3. Student Personal Journal',
    description: 'Daily activities, reflections, goals, missed tasks, essays, milestones, and personal growth.',
  },
  {
    key: 'completion_records',
    label: '4. Completion Records',
    description: 'Strict repository of completed, assessed, verified, and mastered work with evidence.',
  },
  {
    key: 'ebook_library',
    label: '5. Personal E-Book Library',
    description: 'Five independent country & global shelves: China, Germany, Canada, USA, Global.',
  },
  {
    key: 'custom_workspace',
    label: '6. My Custom Workspace',
    description: 'Personal research collections, university & scholarship notes, and structured study records.',
  },
];

const EBOOK_SHELVES: EBookShelfCountry[] = ['China', 'Germany', 'Canada', 'USA', 'Global'];

const SOURCE_TYPE_OPTIONS: { value: SourceAttributionType; label: string }[] = [
  { value: 'user_recorded', label: 'Personal Study Note' },
  { value: 'official', label: 'Official University / Gov Source' },
  { value: 'cds', label: 'Common Data Set (CDS)' },
  { value: 'assessment_scored', label: 'Scored Assessment / Lesson' },
  { value: 'expert_advice', label: 'Independent Advice / Guide' },
  { value: 'student_experience', label: 'Student Experience / Forum' },
];

function getPastNDates(days: number): string[] {
  const out: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    out.push(`${yyyy}-${mm}-${dd}`);
  }
  return out;
}

export function JournalsAndLibraryView() {
  const {
    data,
    activePersonalTheme,
    previewPersonalTheme,
    saveJournalEntry,
    deleteJournalEntry,
    addCustomCollection,
    updateActivityStatus,
    navigationIntent,
    clearNavigationIntent,
    navigateTo,
    requestConfirm,
  } = useFoundation();
  const effectiveTheme = previewPersonalTheme ?? activePersonalTheme;

  const [viewMode, setViewMode] = useState<'central' | 'sections'>('central');
  const [centralCategory, setCentralCategory] = useState<PersonalJournalCategoryId | 'all'>('all');
  const [section, setSection] = useState<JournalSection>('exploration');
  const [activeShelf, setActiveShelf] = useState<EBookShelfCountry>('China');
  const [activeCollection, setActiveCollection] = useState<string>(
    data.settings.customCollections[0] ?? 'Independent Study Notes'
  );
  const [newCollectionName, setNewCollectionName] = useState('');
  const [selectedTileDate, setSelectedTileDate] = useState<string | null>(null);
  const [journalSavedBanner, setJournalSavedBanner] = useState<string | null>(null);

  // Stage 5.5 Part C — Search, Multi-Filter & Unfinished Work Resume
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<EvidenceStatus | 'all'>('all');
  const [sourceTypeFilter, setSourceTypeFilter] = useState<SourceAttributionType | 'all'>('all');
  const [showResearchMetadata, setShowResearchMetadata] = useState(false);

  useEffect(() => {
    if (!journalSavedBanner) return;
    const t = window.setTimeout(() => setJournalSavedBanner(null), 4200);
    return () => window.clearTimeout(t);
  }, [journalSavedBanner]);

  useEffect(() => {
    setJournalSavedBanner(null);
  }, [section, activeShelf, activeCollection]);

  useEffect(() => {
    if (
      navigationIntent?.journalSection ||
      navigationIntent?.ebookShelf ||
      navigationIntent?.journalCategory ||
      navigationIntent?.journalViewMode
    ) {
      if (navigationIntent.journalViewMode) {
        setViewMode(navigationIntent.journalViewMode);
      } else if (navigationIntent.journalCategory) {
        setViewMode('central');
        setCentralCategory(navigationIntent.journalCategory);
      } else if (navigationIntent.journalSection || navigationIntent.ebookShelf) {
        setViewMode('sections');
      }
      if (navigationIntent.journalSection) {
        setSection(navigationIntent.journalSection);
      }
      if (navigationIntent.ebookShelf) {
        setSection('ebook_library');
        setActiveShelf(navigationIntent.ebookShelf);
      }
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  // Core Journal composer state
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<EvidenceStatus>('completed');

  // Structured Research Metadata state (Stage 5.5 Part C)
  const [relatedUniId, setRelatedUniId] = useState('');
  const [relatedSubject, setRelatedSubject] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceType, setSourceType] = useState<SourceAttributionType>('user_recorded');
  const [verificationDate, setVerificationDate] = useState(new Date().toISOString().slice(0, 10));
  const [keyFindings, setKeyFindings] = useState('');
  const [personalNotes, setPersonalNotes] = useState('');
  const [nextActionsInput, setNextActionsInput] = useState('');

  // Section-specific fields
  const [obsMode, setObsMode] =
    useState<JournalEntry['observatoryMode']>('Earth Hub Observatory');
  const [targetName, setTargetName] = useState('');
  const [coordinates, setCoordinates] = useState('');
  const [obsNotes, setObsNotes] = useState('');

  const [labQuestion, setLabQuestion] = useState('');
  const [labHypothesis, setLabHypothesis] = useState('');
  const [labMethod, setLabMethod] = useState('');
  const [labFindings, setLabFindings] = useState('');
  const [labConclusions, setLabConclusions] = useState('');

  const [spActivities, setSpActivities] = useState('');
  const [spReflections, setSpReflections] = useState('');
  const [spGoals, setSpGoals] = useState('');
  const [spMissed, setSpMissed] = useState('');
  const [spLearning, setSpLearning] = useState('');

  const [compEvidence, setCompEvidence] = useState('');
  const [compArtifact, setCompArtifact] = useState('');

  const [bookAuthor, setBookAuthor] = useState('');
  const [bookSubject, setBookSubject] = useState('');
  const [bookTotalPages, setBookTotalPages] = useState('');
  const [bookPagesRead, setBookPagesRead] = useState('');
  const [bookNotes, setBookNotes] = useState('');
  const [bookUrl, setBookUrl] = useState('');

  const [customBody, setCustomBody] = useState('');

  const sectionColorMap: Record<JournalSection, string> = useMemo(
    () => ({
      exploration: effectiveTheme.colors.supportBlue,
      laboratory: effectiveTheme.colors.accentSecondary,
      student_personal: effectiveTheme.colors.accentPrimary,
      completion_records: effectiveTheme.colors.supportSage,
      ebook_library: effectiveTheme.colors.supportEarth,
      custom_workspace: effectiveTheme.colors.accentPrimary,
    }),
    [effectiveTheme]
  );

  // Reusable Cubic ActivityTile 28-Day Journal & Activity Mosaic
  const mosaicDays = useMemo(() => {
    const dates = getPastNDates(28);
    const catLookup = new Map(data.settings.matrixCategories.map((c) => [c.id, c]));

    return dates.map((iso) => {
      const dayJournals = data.journals.filter((j) => j.date === iso);
      const dayActivities = data.activities.filter((a) => a.activityDate === iso);

      const completedJournals = dayJournals.filter((j) => isSubstantiatedCompletion(j.status));
      const completedActivities = dayActivities.filter((a) => isSubstantiatedCompletion(a.status));
      const inProgressCount =
        dayJournals.filter((j) => j.status === 'started' || j.status === 'attempted').length +
        dayActivities.filter((a) => a.status === 'started' || a.status === 'attempted').length;
      const plannedCount =
        dayJournals.filter((j) => j.status === 'planned').length +
        dayActivities.filter((a) => a.status === 'planned').length;

      const totalCompleted = completedJournals.length + completedActivities.length;
      const state: ActivityTileState =
        totalCompleted > 0
          ? 'completed'
          : inProgressCount > 0
          ? 'in_progress'
          : plannedCount > 0
          ? 'planned'
          : 'empty';

      const intensity: 0 | 1 | 2 | 3 | 4 =
        totalCompleted === 0
          ? 0
          : totalCompleted === 1
          ? 1
          : totalCompleted === 2
          ? 2
          : totalCompleted === 3
          ? 3
          : 4;

      const tileColor =
        dayJournals[0]
          ? sectionColorMap[dayJournals[0].section]
          : dayActivities[0]
          ? catLookup.get(dayActivities[0].categoryId)?.color ?? effectiveTheme.colors.supportSage
          : effectiveTheme.colors.supportSage;

      const dayNum = Number(iso.slice(8, 10));

      return {
        date: iso,
        dayNum,
        dayJournals,
        dayActivities,
        totalCompleted,
        inProgressCount,
        plannedCount,
        state,
        intensity,
        tileColor,
      };
    });
  }, [data.journals, data.activities, data.settings.matrixCategories, sectionColorMap, effectiveTheme]);

  const selectedMosaicDay = selectedTileDate
    ? mosaicDays.find((d) => d.date === selectedTileDate) ?? null
    : null;

  // Stage 5.5 Part C — Unfinished Work Queue across Journals, Essays & Planned/Started Activities
  const unfinishedWork = useMemo(() => {
    const items: {
      id: string;
      kind: 'Journal' | 'Essay' | 'Activity';
      title: string;
      subtitle: string;
      status: EvidenceStatus;
      updatedAt: string;
      onResume: () => void;
    }[] = [];

    for (const j of data.journals) {
      if (!j.isTrashed && !isSubstantiatedCompletion(j.status)) {
        const secMeta = JOURNAL_SECTIONS.find((s) => s.key === j.section);
        items.push({
          id: `j-${j.id}`,
          kind: 'Journal',
          title: j.title,
          subtitle: `${secMeta?.label.replace(/^\d+\.\s*/, '') ?? j.section} · ${j.date}`,
          status: j.status,
          updatedAt: j.updatedAt,
          onResume: () => {
            setViewMode('sections');
            setSection(j.section);
            if (j.shelf) setActiveShelf(j.shelf);
            if (j.collectionName) setActiveCollection(j.collectionName);
            setSearchQuery(j.title);
          },
        });
      }
    }

    for (const e of data.essays) {
      if (!e.isTrashed && !isSubstantiatedCompletion(e.status)) {
        items.push({
          id: `e-${e.id}`,
          kind: 'Essay',
          title: e.title,
          subtitle: `${e.category} · ${e.revisions.length} revision(s)`,
          status: e.status,
          updatedAt: e.updatedAt,
          onResume: () => navigateTo('essay_studio'),
        });
      }
    }

    for (const a of data.activities) {
      if (!isSubstantiatedCompletion(a.status)) {
        items.push({
          id: `a-${a.id}`,
          kind: 'Activity',
          title: a.title,
          subtitle: `${a.module} · ${a.activityDate}`,
          status: a.status,
          updatedAt: a.updatedAt,
          onResume: () => navigateTo('focus_matrix', { focusAnchor: 'tasks' }),
        });
      }
    }

    return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [data.journals, data.essays, data.activities, navigateTo]);

  // Filtered section entries (Search + Status + Source Type)
  const sectionEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.journals.filter((j) => {
      if (j.isTrashed) return false;
      if (j.section !== section) return false;
      if (section === 'ebook_library' && j.shelf !== activeShelf) return false;
      if (section === 'custom_workspace' && j.collectionName !== activeCollection) return false;
      if (statusFilter !== 'all' && j.status !== statusFilter) return false;
      if (sourceTypeFilter !== 'all' && (j.sourceType ?? 'user_recorded') !== sourceTypeFilter) return false;
      if (q) {
        const hay = [
          j.title,
          j.topic,
          j.relatedUniversityName,
          j.relatedOpportunityTitle,
          j.relatedSubject,
          j.keyFindings,
          j.personalNotes,
          j.observationNotes,
          j.researchQuestion,
          j.findings,
          j.reflections,
          j.evidenceSummary,
          j.author,
          j.subject,
          j.readingNotes,
          j.body,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.journals, section, activeShelf, activeCollection, searchQuery, statusFilter, sourceTypeFilter]);

  const verifiedActivityCompletions = useMemo(
    () => data.activities.filter((a) => isSubstantiatedCompletion(a.status)),
    [data.activities]
  );

  const scoredLearningResults = useMemo(
    () => verifiedActivityCompletions.filter((a) => Boolean(a.assessment)),
    [verifiedActivityCompletions]
  );

  const connectedProjectMilestones = useMemo(
    () =>
      data.extracurriculars.flatMap((ec) =>
        ec.milestones.map((m) => ({
          id: `${ec.id}-${m.id}`,
          projectTitle: ec.title,
          category: ec.category,
          milestone: m,
        }))
      ),
    [data.extracurriculars]
  );

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    const matchedUni = relatedUniId
      ? data.universities.find((u) => u.id === relatedUniId)
      : undefined;
    const parsedNextActions = nextActionsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const entry: JournalEntry = {
      id: createId('jrn'),
      section,
      title: title.trim(),
      topic: topic.trim() || undefined,
      date,
      status: section === 'completion_records' ? 'verified' : status,
      relatedUniversityId: matchedUni?.id,
      relatedUniversityName: matchedUni?.name,
      relatedSubject: relatedSubject.trim() || undefined,
      sourceUrl:
        (section === 'ebook_library' ? bookUrl.trim() : sourceUrl.trim()) ||
        sourceUrl.trim() ||
        undefined,
      sourceType,
      verificationDate: verificationDate || date,
      keyFindings: keyFindings.trim() || undefined,
      personalNotes: personalNotes.trim() || undefined,
      nextActions: parsedNextActions.length > 0 ? parsedNextActions : undefined,
      observatoryMode: section === 'exploration' ? obsMode : undefined,
      targetName: section === 'exploration' ? targetName.trim() : undefined,
      coordinates: section === 'exploration' ? coordinates.trim() : undefined,
      observationNotes: section === 'exploration' ? obsNotes.trim() : undefined,
      researchQuestion: section === 'laboratory' ? labQuestion.trim() : undefined,
      hypothesis: section === 'laboratory' ? labHypothesis.trim() : undefined,
      experimentMethod: section === 'laboratory' ? labMethod.trim() : undefined,
      findings: section === 'laboratory' ? labFindings.trim() : undefined,
      conclusions: section === 'laboratory' ? labConclusions.trim() : undefined,
      dailyActivities: section === 'student_personal' ? spActivities.trim() : undefined,
      reflections: section === 'student_personal' ? spReflections.trim() : undefined,
      goals: section === 'student_personal' ? spGoals.trim() : undefined,
      missedTasks: section === 'student_personal' ? spMissed.trim() : undefined,
      keyLearning: section === 'student_personal' ? spLearning.trim() : undefined,
      evidenceSummary: section === 'completion_records' ? compEvidence.trim() : undefined,
      artifactRef: section === 'completion_records' ? compArtifact.trim() : undefined,
      shelf: section === 'ebook_library' ? activeShelf : undefined,
      author: section === 'ebook_library' ? bookAuthor.trim() : undefined,
      subject: section === 'ebook_library' ? bookSubject.trim() : undefined,
      totalPages:
        section === 'ebook_library' && bookTotalPages ? Number(bookTotalPages) : undefined,
      pagesRead: section === 'ebook_library' && bookPagesRead ? Number(bookPagesRead) : undefined,
      readingNotes: section === 'ebook_library' ? bookNotes.trim() : undefined,
      collectionName: section === 'custom_workspace' ? activeCollection : undefined,
      body: section === 'custom_workspace' ? customBody.trim() : undefined,
      createdAt: now,
      updatedAt: now,
      history: [],
    };

    await saveJournalEntry(entry, true);
    const destLabel =
      section === 'ebook_library'
        ? `${activeShelf} Library Shelf`
        : section === 'custom_workspace'
        ? `"${activeCollection}"`
        : currentMeta.label.replace(/^\d+\.\s*/, '');
    setJournalSavedBanner(`Saved "${entry.title}" to ${destLabel}.`);

    setTitle('');
    setTopic('');
    setRelatedUniId('');
    setRelatedSubject('');
    setSourceUrl('');
    setKeyFindings('');
    setPersonalNotes('');
    setNextActionsInput('');
    setObsNotes('');
    setTargetName('');
    setCoordinates('');
    setLabQuestion('');
    setLabHypothesis('');
    setLabMethod('');
    setLabFindings('');
    setLabConclusions('');
    setSpActivities('');
    setSpReflections('');
    setSpGoals('');
    setSpMissed('');
    setSpLearning('');
    setCompEvidence('');
    setCompArtifact('');
    setBookAuthor('');
    setBookSubject('');
    setBookTotalPages('');
    setBookPagesRead('');
    setBookNotes('');
    setBookUrl('');
    setCustomBody('');
  };

  const currentMeta = JOURNAL_SECTIONS.find((s) => s.key === section)!;

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="journals"
        compact
        kicker="Botanical Conservatory & Personal Library"
        title="Six Journals, Personal E-Book Library & Research Records"
        description="Your personal notebook archive connecting Exploration, Laboratory Research, Reflections, Completion Records, five independent E-Book country shelves, and structured university & scholarship research notes."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigateTo('xp_audit')}
              className="px-3.5 py-1.5 rounded-xl bg-[#0C1022]/70 border border-[#EBD09B]/35 text-xs font-medium text-[#FAF6EE] hover:bg-[#0C1022]/90 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              XP &amp; Levels Audit
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('recommendation_notes')}
              className="px-3.5 py-1.5 rounded-xl bg-[#0C1022]/70 border border-[#EBD09B]/35 text-xs font-medium text-[#FAF6EE] hover:bg-[#0C1022]/90 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              Central Recommendation &amp; Comparison Notes
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        }
      />

      {/* Mode Switcher: Central 16-Category Personal Journal vs. 6 Specialized Journals & 5-Shelf E-Book Library */}
      <div className="world-panel p-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setViewMode('central')}
          className={`flex-1 min-w-[220px] px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            viewMode === 'central' ? 'world-btn-primary' : 'world-btn-soft'
          }`}
        >
          Central Personal Journal (All 16 Categories · Export &amp; Recovery)
        </button>
        <button
          type="button"
          onClick={() => setViewMode('sections')}
          className={`flex-1 min-w-[220px] px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            viewMode === 'sections' ? 'world-btn-primary' : 'world-btn-soft'
          }`}
        >
          6 Classic Journal Sections &amp; 5-Shelf E-Book Library
        </button>
      </div>

      {viewMode === 'central' && (
        <CentralPersonalJournalPanel key={centralCategory} initialCategory={centralCategory} />
      )}

      {/* STAGE 5.5 PART C — RETURN TO UNFINISHED WORK BAR */}
      {viewMode === 'sections' && unfinishedWork.length > 0 && (
        <section className="world-panel p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <h2 className="font-serif-display text-base font-semibold world-text">
                Return to Unfinished Work ({unfinishedWork.length})
              </h2>
            </div>
            <span className="text-xs world-text-soft">
              Planned, Started &amp; Attempted items across Journals, Essays, and Study Tasks
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            {unfinishedWork.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="world-inset p-3 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="font-medium world-text truncate">{item.title}</div>
                  <div className="text-[11px] world-text-muted truncate">
                    {item.kind} · {item.subtitle} · {EVIDENCE_STATUS_LABELS[item.status]}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={item.onResume}
                  className="world-btn-soft px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Resume
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Classic 6 Journal Sections & 5-Shelf E-Book Library */}
      {viewMode === 'sections' && (
      <>
      {/* Reusable Cubic ActivityTile 28-Day Journal & Activity Mosaic */}
      <section className="world-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-base font-semibold world-text">
              28-Day Journal &amp; Connected Activity Tiles
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Each cubic tile connects your notebook entries and verified study records for that date. Click any tile to inspect.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] world-text-muted">
            <span className="inline-flex items-center gap-1">
              <Check className="w-3 h-3 text-[var(--accent-sage)]" /> Completed
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-[var(--accent-earth)]" /> In Progress
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleDashed className="w-3 h-3 text-[var(--accent-secondary)]" /> Planned Only
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
          {mosaicDays.map((day) => {
            const bottomLabel =
              day.dayJournals.length > 0
                ? `${day.dayJournals.length}j`
                : day.totalCompleted > 0
                ? `${day.totalCompleted}✓`
                : day.plannedCount > 0
                ? `${day.plannedCount}p`
                : undefined;

            return (
              <ActivityTile
                key={day.date}
                size="sm"
                color={day.tileColor}
                state={day.state}
                intensity={day.intensity}
                topLabel={String(day.dayNum)}
                bottomLabel={bottomLabel}
                selected={selectedTileDate === day.date}
                ariaLabel={`${day.date}: ${day.dayJournals.length} journal entry(ies), ${day.dayActivities.length} connected activity(ies)`}
                onClick={() => {
                  const next = selectedTileDate === day.date ? null : day.date;
                  setSelectedTileDate(next);
                  if (next) setDate(next);
                }}
              />
            );
          })}
        </div>

        {selectedMosaicDay && (
          <ActivityTileDetailDrawer
            heading={`Journal & Activity Record · ${selectedMosaicDay.date}`}
            subtitle={`${selectedMosaicDay.dayJournals.length} journal/library entry(ies)`}
            records={selectedMosaicDay.dayActivities}
            categories={data.settings.matrixCategories}
            onClose={() => setSelectedTileDate(null)}
            onStatusChange={(id, nextStatus) => updateActivityStatus(id, nextStatus)}
            extraContent={
              selectedMosaicDay.dayJournals.length > 0 ? (
                <div className="space-y-2 pb-2 border-b border-[var(--world-border)]">
                  <div className="text-[11px] font-medium world-text-muted">
                    Notebook &amp; Library Entries on {selectedMosaicDay.date}
                  </div>
                  {selectedMosaicDay.dayJournals.map((je) => {
                    const secInfo = JOURNAL_SECTIONS.find((s) => s.key === je.section);
                    return (
                      <div
                        key={je.id}
                        className="p-2.5 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium world-text truncate">{je.title}</div>
                          <div className="text-[11px] world-text-muted">
                            {secInfo?.label ?? je.section} · {EVIDENCE_STATUS_LABELS[je.status]}
                            {je.shelf ? ` · ${je.shelf} Shelf` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSection(je.section);
                            if (je.shelf) setActiveShelf(je.shelf);
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium rounded-lg world-btn-soft shrink-0 cursor-pointer"
                        >
                          Open Section
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs world-text-soft">
                  No journal entries logged on {selectedMosaicDay.date} yet. The composer below is now set to {selectedMosaicDay.date}.
                </div>
              )
            }
          />
        )}
      </section>

      {/* 6 Preserved Journal Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {JOURNAL_SECTIONS.map((s) => {
          const count =
            s.key === 'completion_records'
              ? verifiedActivityCompletions.length +
                data.journals.filter((j) => j.section === 'completion_records').length
              : s.key === 'custom_workspace'
              ? data.journals.filter((j) => j.section === 'custom_workspace').length +
                data.universityNotes.length
              : data.journals.filter((j) => j.section === s.key).length;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => setSection(s.key)}
              className={`px-3.5 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                section === s.key
                  ? 'bg-[var(--accent-sage)] text-[var(--accent-primary-text)] border-[var(--accent-sage)] shadow-xs'
                  : 'world-btn-soft'
              }`}
            >
              {s.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Independent 5-Shelf E-Book Library Sub-Navigation */}
      {section === 'ebook_library' && (
        <div className="world-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 motion-tab-enter">
          <div className="text-xs world-text-muted">
            Independent Library Shelf Pages (China · Germany · Canada · USA · Global)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EBOOK_SHELVES.map((shelf) => {
              const shelfCount = data.journals.filter(
                (j) => j.section === 'ebook_library' && j.shelf === shelf
              ).length;
              return (
                <button
                  key={shelf}
                  type="button"
                  onClick={() => setActiveShelf(shelf)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    activeShelf === shelf ? 'world-btn-brass' : 'world-btn-soft'
                  }`}
                >
                  {shelf} Shelf ({shelfCount})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Custom Workspace Collection Manager */}
      {section === 'custom_workspace' && (
        <div className="world-panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 motion-tab-enter">
          <div className="flex flex-wrap gap-1.5">
            {data.settings.customCollections.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setActiveCollection(col)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeCollection === col ? 'world-btn-primary' : 'world-btn-soft'
                }`}
              >
                {col}
              </button>
            ))}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newCollectionName.trim()) return;
              await addCustomCollection(newCollectionName);
              setActiveCollection(newCollectionName.trim());
              setNewCollectionName('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="New collection name..."
              className="world-input px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="world-btn-primary px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer"
            >
              Add Collection
            </button>
          </form>
        </div>
      )}

      {/* Two-Column Notebook Workspace */}
      <div
        key={`${section}-${section === 'ebook_library' ? activeShelf : section === 'custom_workspace' ? activeCollection : 'main'}`}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 motion-tab-enter"
      >
        <section className="lg:col-span-5 world-panel p-6">
          <h2 className="font-serif-display text-lg font-semibold world-text">
            {section === 'ebook_library'
              ? `Add E-Book to ${activeShelf} Shelf`
              : section === 'custom_workspace'
              ? `Add Entry to "${activeCollection}"`
              : `New ${currentMeta.label.replace(/^\d+\.\s*/, '')} Record`}
          </h2>
          <p className="text-xs world-text-muted mt-0.5 mb-4">{currentMeta.description}</p>

          <form onSubmit={handleSaveEntry} className="space-y-3 text-xs">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={section === 'ebook_library' ? 'Book / Textbook Title *' : 'Entry Title *'}
              className="world-input w-full px-3 py-2"
            />
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic / Research Focus (optional)"
              className="world-input w-full px-3 py-2"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="world-input px-3 py-2 font-mono"
              />
              {section !== 'completion_records' && (
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EvidenceStatus)}
                  className="world-input px-2.5 py-2"
                >
                  {EVIDENCE_STATUS_ORDER.map((st) => (
                    <option key={st} value={st}>
                      {EVIDENCE_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {section === 'exploration' && (
              <>
                <select
                  value={obsMode}
                  onChange={(e) => setObsMode(e.target.value as JournalEntry['observatoryMode'])}
                  className="world-input w-full px-3 py-2"
                >
                  <option value="Earth Hub Observatory">Earth Hub Observatory</option>
                  <option value="Deep Space Finder">Deep Space Finder</option>
                  <option value="Universe Exploration">Universe Exploration</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={targetName}
                    onChange={(e) => setTargetName(e.target.value)}
                    placeholder="Target / Celestial Object"
                    className="world-input px-3 py-2"
                  />
                  <input
                    type="text"
                    value={coordinates}
                    onChange={(e) => setCoordinates(e.target.value)}
                    placeholder="Coordinates (RA/Dec or Lat/Lon)"
                    className="world-input px-3 py-2 font-mono"
                  />
                </div>
                <textarea
                  rows={4}
                  value={obsNotes}
                  onChange={(e) => setObsNotes(e.target.value)}
                  placeholder="Scientific observations, measurements, and orbital/astronomical notes..."
                  className="world-input w-full p-2.5"
                />
              </>
            )}

            {section === 'laboratory' && (
              <>
                <input
                  type="text"
                  value={labQuestion}
                  onChange={(e) => setLabQuestion(e.target.value)}
                  placeholder="Research Question"
                  className="world-input w-full px-3 py-2"
                />
                <input
                  type="text"
                  value={labHypothesis}
                  onChange={(e) => setLabHypothesis(e.target.value)}
                  placeholder="Hypothesis"
                  className="world-input w-full px-3 py-2"
                />
                <textarea
                  rows={2}
                  value={labMethod}
                  onChange={(e) => setLabMethod(e.target.value)}
                  placeholder="Experiment Design & Procedure"
                  className="world-input w-full p-2.5"
                />
                <textarea
                  rows={2}
                  value={labFindings}
                  onChange={(e) => setLabFindings(e.target.value)}
                  placeholder="Observations & Empirical Findings"
                  className="world-input w-full p-2.5"
                />
                <input
                  type="text"
                  value={labConclusions}
                  onChange={(e) => setLabConclusions(e.target.value)}
                  placeholder="Conclusions & Limitations"
                  className="world-input w-full px-3 py-2"
                />
              </>
            )}

            {section === 'student_personal' && (
              <>
                <textarea
                  rows={2}
                  value={spActivities}
                  onChange={(e) => setSpActivities(e.target.value)}
                  placeholder="Actual daily activities completed"
                  className="world-input w-full p-2.5"
                />
                <textarea
                  rows={2}
                  value={spReflections}
                  onChange={(e) => setSpReflections(e.target.value)}
                  placeholder="Honest reflections & personal development"
                  className="world-input w-full p-2.5"
                />
                <input
                  type="text"
                  value={spGoals}
                  onChange={(e) => setSpGoals(e.target.value)}
                  placeholder="Goals for tomorrow"
                  className="world-input w-full px-3 py-2"
                />
                <input
                  type="text"
                  value={spMissed}
                  onChange={(e) => setSpMissed(e.target.value)}
                  placeholder="Missed tasks & honest cause"
                  className="world-input w-full px-3 py-2"
                />
                <input
                  type="text"
                  value={spLearning}
                  onChange={(e) => setSpLearning(e.target.value)}
                  placeholder="Key learning takeaway"
                  className="world-input w-full px-3 py-2"
                />
              </>
            )}

            {section === 'completion_records' && (
              <>
                <textarea
                  rows={3}
                  required
                  value={compEvidence}
                  onChange={(e) => setCompEvidence(e.target.value)}
                  placeholder="Describe concrete evidence proving completion *"
                  className="world-input w-full p-2.5"
                />
                <input
                  type="text"
                  value={compArtifact}
                  onChange={(e) => setCompArtifact(e.target.value)}
                  placeholder="Artifact link, certificate ID, or file reference"
                  className="world-input w-full px-3 py-2"
                />
              </>
            )}

            {section === 'ebook_library' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={bookAuthor}
                    onChange={(e) => setBookAuthor(e.target.value)}
                    placeholder="Author / Institution"
                    className="world-input px-3 py-2"
                  />
                  <input
                    type="text"
                    value={bookSubject}
                    onChange={(e) => setBookSubject(e.target.value)}
                    placeholder="Subject (e.g., CS, Math, Admissions)"
                    className="world-input px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={bookPagesRead}
                    onChange={(e) => setBookPagesRead(e.target.value)}
                    placeholder="Pages Read"
                    className="world-input px-3 py-2 font-mono"
                  />
                  <input
                    type="number"
                    min={1}
                    value={bookTotalPages}
                    onChange={(e) => setBookTotalPages(e.target.value)}
                    placeholder="Total Pages"
                    className="world-input px-3 py-2 font-mono"
                  />
                </div>
                <input
                  type="url"
                  value={bookUrl}
                  onChange={(e) => setBookUrl(e.target.value)}
                  placeholder="Official E-Book / Open Textbook URL (optional)"
                  className="world-input w-full px-3 py-2"
                />
                <textarea
                  rows={3}
                  value={bookNotes}
                  onChange={(e) => setBookNotes(e.target.value)}
                  placeholder="Reading progress notes & key concepts..."
                  className="world-input w-full p-2.5"
                />
              </>
            )}

            {section === 'custom_workspace' && (
              <textarea
                rows={4}
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value)}
                placeholder="Write notes, comparisons, or structured entries for this custom collection..."
                className="world-input w-full p-2.5"
              />
            )}

            {/* Collapsible Structured Research Metadata (University/Subject/Source/Verification/Findings/Next Actions) */}
            <div className="pt-1 border-t border-[var(--world-border)]">
              <button
                type="button"
                onClick={() => setShowResearchMetadata((v) => !v)}
                className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                {showResearchMetadata
                  ? 'Hide Research Reference, Source & Next Actions'
                  : '+ Attach University / Subject, Source URL, Findings & Next Actions'}
              </button>
              {showResearchMetadata && (
                <div className="mt-2.5 space-y-2.5 p-3 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={relatedUniId}
                      onChange={(e) => setRelatedUniId(e.target.value)}
                      className="world-input px-2.5 py-1.5"
                    >
                      <option value="">Linked University (optional)</option>
                      {data.universities.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={relatedSubject}
                      onChange={(e) => setRelatedSubject(e.target.value)}
                      placeholder="Related Subject / Opportunity"
                      className="world-input px-2.5 py-1.5"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={sourceType}
                      onChange={(e) => setSourceType(e.target.value as SourceAttributionType)}
                      className="world-input px-2.5 py-1.5"
                    >
                      {SOURCE_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={verificationDate}
                      onChange={(e) => setVerificationDate(e.target.value)}
                      title="Verification date"
                      className="world-input px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="Official Source URL (optional)"
                    className="world-input w-full px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={keyFindings}
                    onChange={(e) => setKeyFindings(e.target.value)}
                    placeholder="Key Findings (verified facts or takeaways)"
                    className="world-input w-full px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={personalNotes}
                    onChange={(e) => setPersonalNotes(e.target.value)}
                    placeholder="Personal Notes / Interpretation"
                    className="world-input w-full px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={nextActionsInput}
                    onChange={(e) => setNextActionsInput(e.target.value)}
                    placeholder="Next Actions (comma-separated)"
                    className="world-input w-full px-2.5 py-1.5"
                  />
                </div>
              )}
            </div>

            {journalSavedBanner && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--accent-sage)]/40 bg-[var(--accent-sage)]/10 text-xs font-medium motion-tab-enter"
                style={{ color: 'var(--accent-sage)' }}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 world-check-pop" />
                <span className="truncate">{journalSavedBanner}</span>
              </div>
            )}

            <button
              type="submit"
              className="world-btn-primary w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Save to IndexedDB
            </button>
          </form>
        </section>

        <section className="lg:col-span-7 world-panel p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif-display text-lg font-semibold world-text">
              {section === 'ebook_library'
                ? `${activeShelf} Library Shelf (${sectionEntries.length})`
                : section === 'custom_workspace'
                ? `${activeCollection} (${sectionEntries.length})`
                : `${currentMeta.label.replace(/^\d+\.\s*/, '')} Records`}
            </h2>
          </div>

          {/* Search & Multi-Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
            <div className="sm:col-span-6 relative">
              <Search className="w-3.5 h-3.5 world-text-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, topic, university, findings..."
                className="world-input w-full pl-8 pr-3 py-1.5"
              />
            </div>
            <div className="sm:col-span-3 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 world-text-soft shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as EvidenceStatus | 'all')}
                className="world-input w-full px-2 py-1.5"
                aria-label="Filter by status"
              >
                <option value="all">All 7 States</option>
                {EVIDENCE_STATUS_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {EVIDENCE_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <select
                value={sourceTypeFilter}
                onChange={(e) => setSourceTypeFilter(e.target.value as SourceAttributionType | 'all')}
                className="world-input w-full px-2 py-1.5"
                aria-label="Filter by source type"
              >
                <option value="all">All Sources</option>
                {SOURCE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Connected Cross-Module Live Records inside their exact Journals (zero duplication) */}
          {section === 'custom_workspace' && data.universityNotes.length > 0 && (
            <div className="space-y-2 pb-4 border-b border-[var(--world-border)]">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium world-text-muted">
                  Connected University &amp; Scholarship Research Notes ({data.universityNotes.length})
                </span>
                <button
                  type="button"
                  onClick={() => navigateTo('university_explorer', { universityTab: 'level2' })}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Open University Explorer
                </button>
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {data.universityNotes.map((note) => (
                  <div key={note.id} className="world-inset p-3 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold world-text">
                          {note.universityName} — {note.title}
                        </div>
                        <div className="text-[11px] world-text-soft font-mono">
                          {note.category} · {note.sourceType} · Verified {note.verifiedDate}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          navigateTo('university_explorer', {
                            universityTab: 'level2',
                            universityId: note.universityId,
                          })
                        }
                        className="world-btn-soft px-2 py-1 rounded-lg text-[11px] shrink-0 cursor-pointer"
                      >
                        View Uni
                      </button>
                    </div>
                    <p className="world-text-muted">{note.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'student_personal' &&
            (data.essays.filter((e) => !e.isTrashed).length > 0 ||
              connectedProjectMilestones.length > 0) && (
              <div className="space-y-2 pb-4 border-b border-[var(--world-border)] text-xs">
                <div className="font-medium world-text-muted">
                  Connected Essays ({data.essays.filter((e) => !e.isTrashed).length}) &amp; Project Milestones ({connectedProjectMilestones.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {data.essays
                    .filter((e) => !e.isTrashed)
                    .slice(0, 4)
                    .map((essay) => (
                      <div key={essay.id} className="world-inset p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-medium world-text truncate">{essay.title}</div>
                          <div className="text-[11px] world-text-muted">
                            Essay · {EVIDENCE_STATUS_LABELS[essay.status]} · {essay.revisions.length} rev
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateTo('essay_studio')}
                          className="world-btn-soft px-2 py-1 rounded-lg text-[11px] shrink-0 cursor-pointer"
                        >
                          Open
                        </button>
                      </div>
                    ))}
                  {connectedProjectMilestones.slice(0, 4).map((pm) => (
                    <div key={pm.id} className="world-inset p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium world-text truncate">
                          {pm.projectTitle}: {pm.milestone.title}
                        </div>
                        <div className="text-[11px] world-text-muted">
                          Milestone · {pm.milestone.date} · {EVIDENCE_STATUS_LABELS[pm.milestone.status]}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateTo('extracurricular_radar', { radarTab: 'extracurriculars' })}
                        className="world-btn-soft px-2 py-1 rounded-lg text-[11px] shrink-0 cursor-pointer"
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {section === 'completion_records' && (
            <div className="space-y-3 pb-4 border-b border-[var(--world-border)]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium world-text-muted">
                  Connected Verified Completions &amp; Scored Learning Results ({verifiedActivityCompletions.length} total · {scoredLearningResults.length} scored)
                </span>
                <button
                  type="button"
                  onClick={() => navigateTo('learning_intelligence')}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Open Learning Academy
                </button>
              </div>
              {verifiedActivityCompletions.length === 0 ? (
                <div className="p-4 text-xs world-text-soft border border-dashed border-[var(--world-border-strong)] rounded-xl">
                  No completed, assessed, verified, or mastered activities recorded across modules yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {verifiedActivityCompletions.map((act) => (
                    <div
                      key={act.id}
                      className="world-inset p-3 text-xs flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="font-medium world-text">{act.title}</div>
                        <div className="world-text-muted mt-0.5">
                          {act.module} · {act.activityDate} · {EVIDENCE_STATUS_LABELS[act.status]} ·{' '}
                          {act.evidence.length} evidence item(s)
                          {act.assessment
                            ? ` · Score ${act.assessment.correctCount}/${act.assessment.totalQuestions}`
                            : ''}
                        </div>
                      </div>
                      <span
                        className="font-mono shrink-0"
                        style={{ color: 'var(--accent-sage)' }}
                      >
                        +{act.xpAwarded} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {sectionEntries.length === 0 ? (
            <EmptySanctuary
              title={
                searchQuery || statusFilter !== 'all' || sourceTypeFilter !== 'all'
                  ? 'No journal records match your active search or filters'
                  : 'This notebook shelf is waiting for your first entry'
              }
              description={
                searchQuery || statusFilter !== 'all' || sourceTypeFilter !== 'all'
                  ? 'Clear the search box or reset your status/source filters above to see all saved entries.'
                  : 'Record an observation, lab inquiry, reflection, book, or structured research note on the left to preserve it permanently in IndexedDB.'
              }
            />
          ) : (
            <div className="space-y-3">
              {sectionEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="world-inset p-4 space-y-2 text-xs transition-colors hover:border-[var(--accent-primary)]/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold world-text">{entry.title}</div>
                      <div className="world-text-muted font-mono text-[11px]">
                        {entry.date} · {EVIDENCE_STATUS_LABELS[entry.status]}
                        {entry.sourceType ? ` · ${entry.sourceType}` : ''}
                        {entry.verificationDate ? ` · Verified ${entry.verificationDate}` : ''}
                        {entry.observatoryMode ? ` · ${entry.observatoryMode}` : ''}
                        {entry.shelf ? ` · ${entry.shelf} Shelf` : ''}
                      </div>
                      {(entry.topic || entry.relatedUniversityName || entry.relatedSubject || entry.relatedOpportunityTitle) && (
                        <div className="text-[11px] world-text-soft mt-0.5">
                          {[
                            entry.topic && `Topic: ${entry.topic}`,
                            entry.relatedUniversityName && `University: ${entry.relatedUniversityName}`,
                            entry.relatedOpportunityTitle && `Opportunity: ${entry.relatedOpportunityTitle}`,
                            entry.relatedSubject && `Subject: ${entry.relatedSubject}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <select
                        value={entry.status}
                        onChange={(e) =>
                          saveJournalEntry({ ...entry, status: e.target.value as EvidenceStatus }, true)
                        }
                        className="world-input px-1.5 py-0.5 text-[11px]"
                        aria-label={`Update status for ${entry.title}`}
                      >
                        {EVIDENCE_STATUS_ORDER.map((st) => (
                          <option key={st} value={st}>
                            {EVIDENCE_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await requestConfirm({
                            title: 'Delete journal entry?',
                            message: `Remove "${entry.title}" permanently from ${currentMeta.label.replace(/^\d+\.\s*/, '')}?`,
                            confirmLabel: 'Delete Entry',
                            tone: 'danger',
                          });
                          if (ok) {
                            await deleteJournalEntry(entry.id);
                          }
                        }}
                        className="world-text-soft hover:text-[var(--accent-primary)] p-1 rounded-md cursor-pointer"
                        aria-label={`Delete ${entry.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {entry.coordinates && (
                    <div className="font-mono text-[11px]" style={{ color: 'var(--accent-sky)' }}>
                      {entry.targetName} · {entry.coordinates}
                    </div>
                  )}
                  {entry.observationNotes && <p className="world-text-muted">{entry.observationNotes}</p>}
                  {entry.researchQuestion && (
                    <div className="space-y-1 world-text-muted">
                      <div>
                        <strong className="world-text">Question:</strong> {entry.researchQuestion}
                      </div>
                      {entry.hypothesis && (
                        <div>
                          <strong className="world-text">Hypothesis:</strong> {entry.hypothesis}
                        </div>
                      )}
                      {entry.findings && (
                        <div>
                          <strong className="world-text">Findings:</strong> {entry.findings}
                        </div>
                      )}
                      {entry.conclusions && (
                        <div>
                          <strong className="world-text">Conclusions:</strong> {entry.conclusions}
                        </div>
                      )}
                    </div>
                  )}
                  {entry.reflections && (
                    <div className="space-y-1 world-text-muted">
                      {entry.dailyActivities && (
                        <div>
                          <strong className="world-text">Done:</strong> {entry.dailyActivities}
                        </div>
                      )}
                      <div>
                        <strong className="world-text">Reflection:</strong> {entry.reflections}
                      </div>
                      {entry.missedTasks && (
                        <div>
                          <strong className="world-text">Missed:</strong> {entry.missedTasks}
                        </div>
                      )}
                    </div>
                  )}
                  {entry.evidenceSummary && (
                    <div className="world-text-muted">
                      <strong className="world-text">Evidence:</strong> {entry.evidenceSummary}
                      {entry.artifactRef ? ` (${entry.artifactRef})` : ''}
                    </div>
                  )}
                  {entry.section === 'ebook_library' && (
                    <div className="space-y-1 world-text-muted">
                      <div>
                        {entry.author || 'Unknown Author'} · {entry.subject || 'General'} ·{' '}
                        <span className="font-mono world-text">
                          {entry.pagesRead ?? 0}
                          {entry.totalPages ? ` / ${entry.totalPages} pages` : ' pages read'}
                        </span>
                      </div>
                      {entry.readingNotes && <div>{entry.readingNotes}</div>}
                    </div>
                  )}
                  {entry.keyFindings && (
                    <div className="world-text-muted">
                      <strong className="world-text">Key Findings:</strong> {entry.keyFindings}
                    </div>
                  )}
                  {entry.personalNotes && (
                    <div className="world-text-muted">
                      <strong className="world-text">Personal Notes:</strong> {entry.personalNotes}
                    </div>
                  )}
                  {entry.body && <p className="world-text-muted whitespace-pre-line">{entry.body}</p>}
                  {entry.nextActions && entry.nextActions.length > 0 && (
                    <div className="world-text-muted">
                      <strong className="world-text">Next Actions:</strong> {entry.nextActions.join(' · ')}
                    </div>
                  )}
                  <div className="pt-1.5 border-t border-[var(--world-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] world-text-soft">
                    <span>
                      Created {entry.createdAt.slice(0, 10)} · Updated {entry.updatedAt.slice(0, 10)}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      {entry.sourceUrl && (
                        <a
                          href={entry.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1"
                        >
                          {entry.sourceName || 'Source Link'} <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {entry.relatedUniversityId && (
                        <button
                          type="button"
                          onClick={() =>
                            navigateTo('university_explorer', {
                              universityTab: 'level2',
                              universityId: entry.relatedUniversityId,
                            })
                          }
                          className="text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Open University Profile
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      </>
      )}
    </div>
  );
}
