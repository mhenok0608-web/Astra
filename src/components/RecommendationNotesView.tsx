import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Feather,
  FileText,
  GraduationCap,
  Languages,
  Library,
  Plus,
  Upload,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  AssessmentDomain,
  EBookShelfCountry,
  EVIDENCE_STATUS_LABELS,
  SourceAttributionType,
} from '../types/foundation';
import { createId } from '../db/indexedDb';
import {
  evaluateUniversityPersonalAssessment,
  isSubstantiatedCompletion,
} from '../engine/evidenceEngine';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import { UniversalStudyUploadManager } from './UniversalStudyUploadManager';
import { buildCalendarUpcomingItems } from '../engine/journalAndAuditEngine';

const FIVE_LEARNING_BUTTONS: {
  id: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  onAction: (navigateTo: ReturnType<typeof useFoundation>['navigateTo']) => void;
}[] = [
  {
    id: 'btn-math',
    label: 'Mathematics Mastery',
    subtitle: 'Functions, proofs, calculus & adaptive split-screen math drills',
    icon: Calculator,
    onAction: (navigateTo) =>
      navigateTo('learning_intelligence', {
        prepDomain: 'Mathematics',
        prepGroupKey: 'Math-Core-Mastery',
        prepTitle: 'Mathematics Mastery Practice',
        openCourse: true,
        fromModuleLabel: 'Recommendation & Comparison Notes',
        fromSection: 'recommendation_notes',
      }),
  },
  {
    id: 'btn-english',
    label: 'English Language & Literature',
    subtitle: 'Close reading, rhetoric, diction analysis & literary mastery',
    icon: BookOpen,
    onAction: (navigateTo) =>
      navigateTo('learning_intelligence', {
        prepDomain: 'English',
        prepGroupKey: 'English-Literature-Core',
        prepTitle: 'English Language & Literature Mastery',
        openCourse: true,
        fromModuleLabel: 'Recommendation & Comparison Notes',
        fromSection: 'recommendation_notes',
      }),
  },
  {
    id: 'btn-sat',
    label: 'SAT Practice & Drills',
    subtitle: 'Two-pane Digital SAT reading, writing conventions & math traps',
    icon: Activity,
    onAction: (navigateTo) =>
      navigateTo('learning_intelligence', {
        prepDomain: 'SAT',
        prepGroupKey: 'SAT-Math-Full',
        prepTitle: 'SAT Practice & Timed Drill',
        openCourse: true,
        fromModuleLabel: 'Recommendation & Comparison Notes',
        fromSection: 'recommendation_notes',
      }),
  },
  {
    id: 'btn-lang',
    label: 'IELTS & Duolingo English Test',
    subtitle: 'Academic reading TFNG logic, Band 8+ cohesion & DET drills',
    icon: Languages,
    onAction: (navigateTo) =>
      navigateTo('learning_intelligence', {
        prepDomain: 'IELTS',
        prepGroupKey: 'IELTS-Academic-Full',
        prepTitle: 'IELTS & Duolingo English Test Prep',
        openCourse: true,
        fromModuleLabel: 'Recommendation & Comparison Notes',
        fromSection: 'recommendation_notes',
      }),
  },
  {
    id: 'btn-essay',
    label: 'Essay Improvement & Preparation',
    subtitle: 'Drafts, revision history, timed writing & admissions rubrics',
    icon: Feather,
    onAction: (navigateTo) =>
      navigateTo('essay_studio', {
        fromModuleLabel: 'Recommendation & Comparison Notes',
        fromSection: 'recommendation_notes',
      }),
  },
];

const SHELVES: EBookShelfCountry[] = ['China', 'Germany', 'Canada', 'USA', 'Global'];

export function RecommendationNotesView() {
  const {
    data,
    progress,
    learningIntelligence,
    extracurricularWarnings,
    navigationIntent,
    clearNavigationIntent,
    navigateTo,
    saveUniversityNote,
    saveJournalEntry,
    notify,
  } = useFoundation();

  const [viewTab, setViewTab] = useState<'overview' | 'upload_learn'>('overview');

  // Central comparison note composer (saves directly to existing University Notes store — zero duplication)
  const [noteUniId, setNoteUniId] = useState<string>(data.universities[0]?.id ?? '');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSourceName, setNoteSourceName] = useState('');
  const [noteSourceUrl, setNoteSourceUrl] = useState('');
  const [noteSourceType, setNoteSourceType] = useState<SourceAttributionType>('official');
  const [noteContent, setNoteContent] = useState('');

  // Upload & Learn local study resource state
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadSubject, setUploadSubject] = useState('Mathematics');
  const [uploadShelf, setUploadShelf] = useState<EBookShelfCountry>('Global');
  const [uploadUniId, setUploadUniId] = useState('');
  const [uploadFileName, setUploadFileName] = useState<string | null>(null);
  const [uploadText, setUploadText] = useState('');
  const [uploadKeyTakeaways, setUploadKeyTakeaways] = useState('');

  useEffect(() => {
    if (navigationIntent?.recommendationTab) {
      setViewTab(navigationIntent.recommendationTab);
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  // Live University Comparison rows (prioritizing universities with user research notes, else top 4 catalog profiles)
  const comparedUniversities = useMemo(() => {
    const notedIds = Array.from(new Set(data.universityNotes.map((n) => n.universityId)));
    const baseList =
      notedIds.length > 0
        ? data.universities.filter((u) => notedIds.includes(u.id))
        : data.universities.slice(0, 4);

    return baseList.slice(0, 6).map((uni) => {
      const assessment = evaluateUniversityPersonalAssessment({
        university: uni,
        profile: data.studentProfile,
        activities: data.activities,
        essays: data.essays,
        extracurriculars: data.extracurriculars,
        notes: data.universityNotes,
        opportunities: data.opportunities,
      });
      const notesCount = data.universityNotes.filter((n) => n.universityId === uni.id).length;
      return { uni, assessment, notesCount };
    });
  }, [
    data.universities,
    data.universityNotes,
    data.studentProfile,
    data.activities,
    data.essays,
    data.extracurriculars,
    data.opportunities,
  ]);

  const activeEssays = useMemo(
    () => data.essays.filter((e) => !e.isTrashed),
    [data.essays]
  );

  const recommendedNextActions = useMemo(() => {
    const actions: {
      id: string;
      source: string;
      title: string;
      detail: string;
      ctaLabel: string;
      onOpen: () => void;
    }[] = [];

    if (learningIntelligence.conceptsNeedingRevision.length > 0) {
      const topWeak = learningIntelligence.conceptsNeedingRevision[0];
      actions.push({
        id: 'act-weak-concept',
        source: 'Learning Academy (Scored Assessment)',
        title: `Revise weak concept: ${topWeak.concept}`,
        detail: `Flagged in ${topWeak.count} scored assessment record(s). Practice directly in the shared course.`,
        ctaLabel: 'Open Learning Academy',
        onOpen: () => navigateTo('learning_intelligence', { openCourse: true }),
      });
    }

    const lowDomain = learningIntelligence.domainBreakdown.find(
      (d) => d.accuracyPct !== null && d.accuracyPct < 80
    );
    if (lowDomain) {
      actions.push({
        id: `act-domain-${lowDomain.domain}`,
        source: `${lowDomain.domain} Scored Accuracy`,
        title: `Raise ${lowDomain.domain} accuracy (${lowDomain.accuracyPct}%)`,
        detail: `Based on ${lowDomain.attemptCount} scored attempt(s). Launch targeted drills.`,
        ctaLabel: `Open ${lowDomain.domain} Practice`,
        onOpen: () =>
          navigateTo('learning_intelligence', {
            prepDomain: lowDomain.domain as AssessmentDomain,
            openCourse: true,
          }),
      });
    }

    for (const essay of activeEssays) {
      if (essay.nextActions.length > 0 || !isSubstantiatedCompletion(essay.status)) {
        actions.push({
          id: `act-essay-${essay.id}`,
          source: 'Essay Studio',
          title: `Continue essay: ${essay.title}`,
          detail:
            essay.nextActions[0] ??
            `Current status: ${EVIDENCE_STATUS_LABELS[essay.status]} (${essay.revisions.length} revision snapshot(s)).`,
          ctaLabel: 'Open Essay Studio',
          onOpen: () => navigateTo('essay_studio'),
        });
        break;
      }
    }

    const uncheckedOpps = data.opportunities.filter(
      (o) => o.qualificationStatus === 'not_checked'
    );
    if (uncheckedOpps.length > 0) {
      actions.push({
        id: 'act-opp-check',
        source: 'Scholarship & Opportunity Radar',
        title: `Verify eligibility for ${uncheckedOpps.length} tracked opportunity(ies)`,
        detail: `Example: "${uncheckedOpps[0].title}" is still marked "Not Checked". Confirm official funding & deadline rules.`,
        ctaLabel: 'Open Scholarship Radar',
        onOpen: () => navigateTo('extracurricular_radar', { radarTab: 'radar' }),
      });
    }

    if (extracurricularWarnings.length > 0) {
      actions.push({
        id: 'act-ec-warn',
        source: 'Extracurricular Integrity Audit',
        title: `Resolve ${extracurricularWarnings.length} schedule or evidence alert(s)`,
        detail: extracurricularWarnings[0].message,
        ctaLabel: 'Review Extracurriculars',
        onOpen: () => navigateTo('extracurricular_radar', { radarTab: 'extracurriculars' }),
      });
    }

    if (comparedUniversities[0] && comparedUniversities[0].assessment.requirementsMissing.length > 0) {
      const topUni = comparedUniversities[0];
      actions.push({
        id: `act-uni-${topUni.uni.id}`,
        source: `University Explorer · ${topUni.uni.name}`,
        title: `Address missing item: ${topUni.assessment.requirementsMissing[0].label}`,
        detail: topUni.assessment.requirementsMissing[0].detail,
        ctaLabel: 'Open Level 3 Readiness',
        onOpen: () =>
          navigateTo('university_explorer', {
            universityTab: 'level3',
            universityId: topUni.uni.id,
          }),
      });
    }

    return actions;
  }, [
    learningIntelligence,
    activeEssays,
    data.opportunities,
    extracurricularWarnings,
    comparedUniversities,
    navigateTo,
  ]);

  const completedActivities = useMemo(
    () =>
      data.activities
        .filter((a) => isSubstantiatedCompletion(a.status))
        .slice(0, 8),
    [data.activities]
  );

  const unfinishedActivities = useMemo(
    () =>
      data.activities
        .filter((a) => !isSubstantiatedCompletion(a.status))
        .slice(0, 8),
    [data.activities]
  );

  const upcomingCalendarSnapshot = useMemo(
    () =>
      buildCalendarUpcomingItems({
        activities: data.activities,
        universities: data.universities,
        opportunities: data.opportunities,
        extracurriculars: data.extracurriculars,
        matrixCategories: data.settings.matrixCategories,
      }),
    [
      data.activities,
      data.universities,
      data.opportunities,
      data.extracurriculars,
      data.settings.matrixCategories,
    ]
  );

  const improvedComparisons = useMemo(
    () =>
      learningIntelligence.historicalComparisons.filter(
        (c) => c.deltaPct !== null && c.deltaPct > 0
      ),
    [learningIntelligence.historicalComparisons]
  );

  const researchJournalEntries = useMemo(
    () =>
      data.journals.filter(
        (j) =>
          !j.isTrashed &&
          (j.journalCategory === 'university_research' ||
            j.journalCategory === 'scholarship_aid' ||
            Boolean(j.relatedUniversityId))
      ),
    [data.journals]
  );

  // Local text study parser for Upload & Learn (honest browser-side extraction — no fabricated grading)
  const localExtraction = useMemo(() => {
    const trimmed = uploadText.trim();
    if (!trimmed) return null;
    const words = trimmed.split(/\s+/).length;
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const keyLines = lines
      .filter((l) => l.startsWith('#') || l.endsWith('?') || l.startsWith('-') || l.startsWith('•') || l.length < 110)
      .slice(0, 6);
    return {
      words,
      lineCount: lines.length,
      keyLines,
    };
  }, [uploadText]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileName(file.name);
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    const isReadableText =
      file.type.startsWith('text/') ||
      /\.(txt|md|csv|json|markdown)$/i.test(file.name);
    if (isReadableText) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setUploadText(text.slice(0, 20000));
      };
      reader.readAsText(file);
    } else {
      setUploadText(
        `Attached local study file reference: ${file.name} (${Math.round(file.size / 1024)} KB, ${file.type || 'document'}). Paste key excerpts or questions below to save them into your searchable study archive.`
      );
    }
  };

  const handleSaveUploadedResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    const now = new Date().toISOString();
    const matchedUni = uploadUniId
      ? data.universities.find((u) => u.id === uploadUniId)
      : undefined;

    await saveJournalEntry(
      {
        id: createId('jrn'),
        section: 'ebook_library',
        shelf: uploadShelf,
        title: uploadTitle.trim(),
        topic: `Upload & Learn · ${uploadSubject}`,
        date: now.slice(0, 10),
        status: 'started',
        author: uploadFileName ? `Uploaded File: ${uploadFileName}` : 'Personal Study Material',
        subject: uploadSubject,
        relatedUniversityId: matchedUni?.id,
        relatedUniversityName: matchedUni?.name,
        relatedSubject: uploadSubject,
        sourceType: 'user_recorded',
        verificationDate: now.slice(0, 10),
        keyFindings: uploadKeyTakeaways.trim() || undefined,
        readingNotes:
          uploadText.trim().slice(0, 1800) ||
          'Study resource saved from Upload & Learn workspace.',
        createdAt: now,
        updatedAt: now,
        history: [],
      },
      false
    );

    notify({
      kind: 'success',
      title: 'Study resource saved to Personal Library',
      detail: `"${uploadTitle.trim()}" stored on the ${uploadShelf} Shelf as Started (0 XP until genuinely studied & completed).`,
    });

    setUploadTitle('');
    setUploadFileName(null);
    setUploadText('');
    setUploadKeyTakeaways('');
  };

  const handleSaveCentralNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    const uni = data.universities.find((u) => u.id === noteUniId) ?? data.universities[0];
    if (!uni) return;
    const now = new Date().toISOString();
    await saveUniversityNote({
      id: createId('unote'),
      universityId: uni.id,
      universityName: uni.name,
      title: noteTitle.trim(),
      category: 'Admissions Priorities',
      content: noteContent.trim(),
      sourceName: noteSourceName.trim() || 'Personal Comparison Note',
      sourceUrl: noteSourceUrl.trim() || undefined,
      sourceType: noteSourceType,
      verifiedDate: now.slice(0, 10),
      createdAt: now,
      updatedAt: now,
      history: [],
    });
    setNoteTitle('');
    setNoteSourceName('');
    setNoteSourceUrl('');
    setNoteContent('');
  };

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="scholar"
        compact
        kicker="Global Scholar Academy · Unified Central Record (Matrix m11)"
        title="Recommendation & Comparison Notes"
        description="One connected synthesis of your university comparisons, scored weak points, essay next actions, scholarship gaps, and Upload & Learn workspace — referencing live records directly without duplicating data."
        actions={
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0C1022]/65 border border-[#EBD09B]/28 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setViewTab('overview')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                viewTab === 'overview'
                  ? 'bg-[#E2B463] text-[#171222]'
                  : 'text-[#E3DCEB] hover:text-white'
              }`}
            >
              Progress, Comparisons &amp; Weak Points
            </button>
            <button
              type="button"
              onClick={() => setViewTab('upload_learn')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                viewTab === 'upload_learn'
                  ? 'bg-[#E2B463] text-[#171222]'
                  : 'text-[#E3DCEB] hover:text-white'
              }`}
            >
              Upload &amp; Learn (5 Connected Modules)
            </button>
          </div>
        }
      />

      {/* ====================================================================
          VIEW 1 — PROGRESS, COMPARISONS, WEAK POINTS, EVIDENCE & NEXT ACTIONS
         ==================================================================== */}
      {viewTab === 'overview' && (
        <div className="space-y-6 motion-tab-enter">
          {/* Live Cross-Module Evidence Snapshot */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="world-panel p-4">
              <div className="world-text-soft">Verified Activities &amp; XP</div>
              <div className="mt-1 text-xl font-mono font-semibold tabular-nums world-text">
                {progress.totalVerifiedActivities > 0 ? progress.totalVerifiedActivities : 'No data yet'}
              </div>
              <div className="text-[11px] world-text-muted mt-0.5 tabular-nums">
                {progress.totalXp} XP · {progress.totalRecordedMinutes} verified min
              </div>
            </div>
            <div className="world-panel p-4">
              <div className="world-text-soft">Scored Weak Concepts</div>
              <div className="mt-1 text-xl font-mono font-semibold tabular-nums world-text">
                {learningIntelligence.conceptsNeedingRevision.length > 0
                  ? learningIntelligence.conceptsNeedingRevision.length
                  : 'No data yet'}
              </div>
              <div className="text-[11px] world-text-muted mt-0.5">
                From assessed SAT/IELTS/Math tests
              </div>
            </div>
            <div className="world-panel p-4">
              <div className="world-text-soft">University Research Notes</div>
              <div className="mt-1 text-xl font-mono font-semibold tabular-nums world-text">
                {data.universityNotes.length > 0 ? data.universityNotes.length : 'No data yet'}
              </div>
              <div className="text-[11px] world-text-muted mt-0.5">
                Live link to University Explorer
              </div>
            </div>
            <div className="world-panel p-4">
              <div className="world-text-soft">Active Essays &amp; Radar</div>
              <div className="mt-1 text-xl font-mono font-semibold tabular-nums world-text">
                {activeEssays.length + data.opportunities.length > 0
                  ? `${activeEssays.length}e · ${data.opportunities.length}o`
                  : 'No data yet'}
              </div>
              <div className="text-[11px] world-text-muted mt-0.5">
                Essays &amp; tracked scholarships
              </div>
            </div>
          </section>

          {/* Stage 5.4.4 — Page One Explicit Progress & Comparison Synthesis */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            {/* 1. What I Have Completed */}
            <div className="world-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-base font-semibold world-text">
                  What I Have Completed ({progress.totalVerifiedActivities})
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTo('journals_library', { journalViewMode: 'central' })}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Open Journal
                </button>
              </div>
              {completedActivities.length === 0 ? (
                <p className="world-text-muted">
                  No completed records yet. Completed lessons, assessments, essay revisions, and research notes automatically appear here.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {completedActivities.map((act) => (
                    <div key={act.id} className="world-inset p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium world-text truncate">{act.title}</div>
                        <div className="text-[11px] world-text-muted">
                          {act.activityDate} · {EVIDENCE_STATUS_LABELS[act.status]}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-300 shrink-0">
                        +{act.xpAwarded} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. What I Have Not Completed */}
            <div className="world-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-base font-semibold world-text">
                  What I Have Not Completed ({progress.plannedCount + progress.inProgressOrAttemptedCount})
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTo('calendar')}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Open Calendar
                </button>
              </div>
              {unfinishedActivities.length === 0 ? (
                <p className="world-text-muted">
                  No unfinished planned, started, or attempted items right now.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {unfinishedActivities.map((act) => (
                    <div key={act.id} className="world-inset p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium world-text truncate">{act.title}</div>
                        <div className="text-[11px] world-text-muted">
                          {act.activityDate} · {EVIDENCE_STATUS_LABELS[act.status]} (0 XP until completed)
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-amber-600 dark:text-amber-300 shrink-0">
                        Unfinished
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. What Has Improved vs. 4. What Remains Weak */}
            <div className="world-panel p-5 space-y-3">
              <h2 className="font-serif-display text-base font-semibold world-text">
                What Has Improved &amp; Assessment Comparisons
              </h2>
              {learningIntelligence.historicalComparisons.length === 0 ? (
                <p className="world-text-muted">
                  Complete at least two scored assessments in the same domain/group to generate honest before-and-after improvement comparisons.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {learningIntelligence.historicalComparisons.map((cmp) => (
                    <div key={cmp.comparableGroupKey} className="world-inset p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold world-text">{cmp.comparableGroupKey}</span>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            cmp.deltaPct !== null && cmp.deltaPct > 0
                              ? 'text-emerald-600 dark:text-emerald-300'
                              : cmp.deltaPct !== null && cmp.deltaPct < 0
                              ? 'text-rose-600 dark:text-rose-300'
                              : 'world-text-muted'
                          }`}
                        >
                          {cmp.deltaPct !== null
                            ? `${cmp.deltaPct > 0 ? '+' : ''}${cmp.deltaPct}%`
                            : 'Single attempt'}
                        </span>
                      </div>
                      <div className="text-[11px] world-text-muted">
                        Baseline: {cmp.firstAccuracyPct ?? '—'}% ({cmp.firstDate ?? '—'}) → Latest:{' '}
                        {cmp.latestAccuracyPct ?? '—'}% ({cmp.latestDate ?? '—'}) · {cmp.attemptCount} attempt(s)
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {improvedComparisons.length > 0 && (
                <div className="text-[11px] text-emerald-600 dark:text-emerald-300 font-medium">
                  Confirmed positive improvement across {improvedComparisons.length} assessment track(s).
                </div>
              )}
            </div>

            {/* 4. What Remains Weak, 6. Research Completed & 7. Deadlines Approaching */}
            <div className="world-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-base font-semibold world-text">
                  Weak Points, Research Completed &amp; Deadlines Approaching
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTo('xp_audit')}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  XP &amp; Levels Audit
                </button>
              </div>
              <div className="space-y-2">
                <div className="world-inset p-3 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                    What Remains Weak
                  </div>
                  {learningIntelligence.conceptsNeedingRevision.length === 0 ? (
                    <div className="world-text-muted">No weak concepts flagged from scored assessments yet.</div>
                  ) : (
                    <div className="world-text">
                      {learningIntelligence.conceptsNeedingRevision
                        .slice(0, 5)
                        .map((c) => `${c.concept} (${c.count}x)`)
                        .join(' · ')}
                    </div>
                  )}
                </div>

                <div className="world-inset p-3 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                    Research Completed
                  </div>
                  <div className="world-text">
                    {data.universityNotes.length} University Research Note(s) · {researchJournalEntries.length} Journal Research Archive Entry(ies) · {data.opportunities.length} Tracked Scholarship/Opportunity Record(s)
                  </div>
                </div>

                <div className="world-inset p-3 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider world-text-soft">
                    Deadlines Approaching ({upcomingCalendarSnapshot.deadlinesAndEvents.length})
                  </div>
                  {upcomingCalendarSnapshot.deadlinesAndEvents.length === 0 ? (
                    <div className="world-text-muted">No upcoming exams or application deadlines scheduled yet.</div>
                  ) : (
                    <ul className="space-y-1 world-text">
                      {upcomingCalendarSnapshot.deadlinesAndEvents.slice(0, 3).map((d) => (
                        <li key={d.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">{d.title}</span>
                          <span className="font-mono text-[11px] world-text-muted shrink-0">
                            {d.date}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Recommended Next Actions (Aggregated Live Across All Modules) */}
          <section className="world-panel p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  Recommended Next Actions (Live Across Your Modules)
                </h2>
                <p className="text-xs world-text-muted mt-0.5">
                  Derived strictly from your real weak points, unfinished drafts, unchecked scholarships, and missing university requirements.
                </p>
              </div>
            </div>

            {recommendedNextActions.length === 0 ? (
              <EmptySanctuary
                title="No pending gaps or scored weaknesses detected yet"
                description="Log a scored practice assessment in Learning Academy, draft an essay in Essay Studio, or research a university in Level 2/3 to generate grounded next actions."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {recommendedNextActions.map((act) => (
                  <div
                    key={act.id}
                    className="world-inset p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-[11px] font-medium text-[var(--accent-primary)]">
                        {act.source}
                      </div>
                      <div className="text-sm font-semibold world-text">{act.title}</div>
                      <p className="world-text-muted leading-relaxed">{act.detail}</p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={act.onOpen}
                        className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                      >
                        {act.ctaLabel}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Side-by-Side University Comparison & Readiness Table */}
          <section className="world-panel p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  Live University Comparison &amp; Readiness Snapshot
                </h2>
                <p className="text-xs world-text-muted mt-0.5">
                  Reads directly from your Academic Profile, University Notes, and Level 3 engine — never invents admission probabilities.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('university_explorer', { universityTab: 'level3' })}
                className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Full Level 3 Explorer
              </button>
            </div>

            <div className="overflow-x-auto border border-[var(--world-border)] rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--world-surface-soft)] border-b border-[var(--world-border)] world-text-muted">
                    <th className="py-2.5 px-3 font-medium">University</th>
                    <th className="py-2.5 px-3 font-medium">Country</th>
                    <th className="py-2.5 px-3 font-medium">Readiness Checklist</th>
                    <th className="py-2.5 px-3 font-medium">Top Missing Item</th>
                    <th className="py-2.5 px-3 font-medium">Saved Notes</th>
                    <th className="py-2.5 px-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--world-border)] world-text-muted">
                  {comparedUniversities.map(({ uni, assessment, notesCount }) => (
                    <tr key={uni.id} className="hover:bg-[var(--world-surface-soft)]/50">
                      <td className="py-2.5 px-3 font-semibold world-text">{uni.name}</td>
                      <td className="py-2.5 px-3">{uni.specificCountry ?? uni.country}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">
                        {assessment.readinessCompletedCount}/{assessment.readinessApplicableCount} ·{' '}
                        {assessment.eligibilityStatus}
                      </td>
                      <td className="py-2.5 px-3">
                        {assessment.requirementsMissing[0]?.label ?? 'No published gaps'}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">{notesCount}</td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            navigateTo('university_explorer', {
                              universityTab: 'level2',
                              universityId: uni.id,
                            })
                          }
                          className="text-[var(--accent-primary)] font-medium hover:underline cursor-pointer"
                        >
                          Profile
                        </button>
                        <span className="mx-1.5 world-text-soft">·</span>
                        <button
                          type="button"
                          onClick={() =>
                            navigateTo('university_explorer', {
                              universityTab: 'level3',
                              universityId: uni.id,
                            })
                          }
                          className="text-[var(--accent-sky)] font-medium hover:underline cursor-pointer"
                        >
                          Level 3
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Weak Points & Essay Feedback + Central Research Note Composer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 world-panel p-6 space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif-display text-base font-semibold world-text">
                    Scored Assessment Weak Points &amp; Domain Breakdown
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateTo('learning_intelligence')}
                    className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    Open Learning Academy
                  </button>
                </div>

                {learningIntelligence.domainBreakdown.length === 0 ? (
                  <div className="world-inset p-4 text-xs world-text-muted">
                    No data yet — record a scored SAT, IELTS, DET, Mathematics, or English assessment in Learning Academy to populate live domain accuracy and weak concepts.
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    {learningIntelligence.domainBreakdown.map((dom) => (
                      <div
                        key={dom.domain}
                        className="world-inset p-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-semibold world-text">{dom.domain}</div>
                          <div className="text-[11px] world-text-muted font-mono tabular-nums">
                            Accuracy: {dom.accuracyPct !== null ? `${dom.accuracyPct}%` : 'No data yet'} ·{' '}
                            {dom.attemptCount} scored attempt(s)
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            navigateTo('learning_intelligence', {
                              prepDomain: dom.domain,
                              openCourse: true,
                            })
                          }
                          className="world-btn-soft px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer"
                        >
                          Practice {dom.domain}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {learningIntelligence.conceptsNeedingRevision.length > 0 && (
                  <div className="pt-2 text-xs world-text-muted">
                    <strong className="world-text">Concepts needing revision:</strong>{' '}
                    {learningIntelligence.conceptsNeedingRevision
                      .slice(0, 8)
                      .map((c) => `${c.concept} (${c.count}×)`)
                      .join(' · ')}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[var(--world-border)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif-display text-base font-semibold world-text">
                    Essay Studio Key Learnings &amp; Revision Notes ({activeEssays.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigateTo('essay_studio')}
                    className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    Open Essay Studio
                  </button>
                </div>

                {activeEssays.length === 0 ? (
                  <div className="world-inset p-4 text-xs world-text-muted">
                    No essay drafts recorded yet. Start a draft in Essay Studio to connect revision notes and next actions here.
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    {activeEssays.slice(0, 4).map((essay) => (
                      <div key={essay.id} className="world-inset p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold world-text">{essay.title}</span>
                          <span className="text-[11px] font-mono world-text-soft">
                            {EVIDENCE_STATUS_LABELS[essay.status]} · {essay.revisions.length} rev
                          </span>
                        </div>
                        {essay.keyLearning && (
                          <div className="world-text-muted">
                            <strong className="world-text">Key learning:</strong> {essay.keyLearning}
                          </div>
                        )}
                        {essay.nextActions.length > 0 && (
                          <div className="world-text-muted">
                            <strong className="world-text">Next:</strong> {essay.nextActions.join(' · ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Quick Central Comparison Note Composer (writes directly to shared universityNotes store) */}
            <section className="lg:col-span-5 world-panel p-6 space-y-4">
              <div>
                <h2 className="font-serif-display text-base font-semibold world-text">
                  Add Comparison or Admissions Note
                </h2>
                <p className="text-xs world-text-muted mt-0.5">
                  Saves directly to your shared University Research Notes store (zero duplicates) and appears in both University Explorer and Journals.
                </p>
              </div>
              <form onSubmit={handleSaveCentralNote} className="space-y-3 text-xs">
                <select
                  value={noteUniId}
                  onChange={(e) => setNoteUniId(e.target.value)}
                  className="world-input w-full px-3 py-2"
                >
                  {data.universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.specificCountry ?? u.country})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Comparison or Recommendation Note Title *"
                  className="world-input w-full px-3 py-2"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={noteSourceType}
                    onChange={(e) => setNoteSourceType(e.target.value as SourceAttributionType)}
                    className="world-input px-2.5 py-2"
                  >
                    <option value="official">Official University Source</option>
                    <option value="cds">Common Data Set (CDS)</option>
                    <option value="expert_advice">Independent Advice</option>
                    <option value="student_experience">Student Perspective</option>
                    <option value="user_recorded">Personal Comparison</option>
                  </select>
                  <input
                    type="text"
                    value={noteSourceName}
                    onChange={(e) => setNoteSourceName(e.target.value)}
                    placeholder="Source Name"
                    className="world-input px-2.5 py-2"
                  />
                </div>
                <input
                  type="url"
                  value={noteSourceUrl}
                  onChange={(e) => setNoteSourceUrl(e.target.value)}
                  placeholder="Official Source URL (optional)"
                  className="world-input w-full px-3 py-2"
                />
                <textarea
                  rows={4}
                  required
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Record verified findings, trade-offs, recommender notes, or scholarship comparisons..."
                  className="world-input w-full p-2.5"
                />
                <button
                  type="submit"
                  className="world-btn-primary w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Save Shared Research Note
                </button>
              </form>
            </section>
          </div>
        </div>
      )}

      {/* ====================================================================
          VIEW 2 — UPLOAD & LEARN WITH THE 5 CONNECTED LEARNING BUTTONS
         ==================================================================== */}
      {viewTab === 'upload_learn' && (
        <div className="space-y-6 motion-tab-enter">
          {/* The Five Connected Learning Buttons (Zero Duplicate Systems) */}
          <section className="world-panel p-6 space-y-4">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Five Connected Learning Workspaces
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                Jump directly into your existing Learning Academy courses, Essay Studio, or 5-Shelf E-Book Library — every result automatically flows back into this central record.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {FIVE_LEARNING_BUTTONS.map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => btn.onAction(navigateTo)}
                    className="world-inset p-4 text-left flex flex-col justify-between gap-3 hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      <ArrowUpRight className="w-3.5 h-3.5 world-text-soft" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold world-text">{btn.label}</div>
                      <div className="text-[11px] world-text-muted mt-1 leading-snug">
                        {btn.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--world-border)]">
              <div className="text-[11px] world-text-muted">
                Also preserved: your 5-shelf Personal E-Book &amp; Study Library (China · Germany · Canada · USA · Global).
              </div>
              <button
                type="button"
                onClick={() => navigateTo('journals_library', { journalSection: 'ebook_library' })}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              >
                <Library className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Open Personal E-Book &amp; Study Library
              </button>
            </div>
          </section>

          {/* STAGE 5.4.3 — Persistent Universal Study Material Upload & Grounded Course Generator */}
          <UniversalStudyUploadManager
            defaultPathwayId="sat_prep"
            onCourseGenerated={(course) => {
              const domainMap: Record<string, AssessmentDomain> = {
                mathematics: 'Mathematics',
                english_literature: 'English',
                sat_prep: 'SAT',
                ielts_det: 'IELTS',
                essay_writing: 'Writing',
                act_prep: 'ACT',
                toefl_prep: 'TOEFL',
                german_testdaf: 'German',
                chinese_hsk: 'HSK',
                entrance_exams: 'Entrance Exam',
              };
              notify({
                kind: 'success',
                title: 'Adaptive Course Generated',
                detail: `Opening "${course.title}" inside the Adaptive Learning Studio.`,
              });
              navigateTo('learning_intelligence', {
                prepDomain: domainMap[course.pathwayId] ?? 'SAT',
                openCourse: true,
              });
            }}
          />

          {/* Local Upload & Learn Study Resource Processor */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 world-panel p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif-display text-lg font-semibold world-text">
                    Upload &amp; Learn Study Resource Intake
                  </h2>
                  <p className="text-xs world-text-muted mt-0.5">
                    Import local study notes (`.txt`, `.md`, `.csv`, `.json`) or log a document reference, extract study questions locally, and save directly into your 5-Shelf E-Book Library.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveUploadedResource} className="space-y-3 text-xs">
                <label className="flex items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer">
                  <Upload className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span className="font-medium world-text">
                    {uploadFileName
                      ? `Loaded: ${uploadFileName}`
                      : 'Choose local study file (.txt, .md, .csv, .pdf ref)'}
                  </span>
                  <input
                    type="file"
                    onChange={handleFileUpload}
                    className="sr-only"
                    accept=".txt,.md,.markdown,.csv,.json,.pdf,.doc,.docx"
                  />
                </label>

                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Study Resource / Notes Title *"
                  className="world-input w-full px-3 py-2"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={uploadSubject}
                    onChange={(e) => setUploadSubject(e.target.value)}
                    className="world-input px-2.5 py-2"
                  >
                    <option value="Mathematics">Mathematics</option>
                    <option value="SAT">SAT Prep</option>
                    <option value="IELTS / DET">IELTS / DET</option>
                    <option value="Essay Writing">Essay Writing</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="University Research">University Research</option>
                    <option value="Scholarships">Scholarships</option>
                  </select>
                  <select
                    value={uploadShelf}
                    onChange={(e) => setUploadShelf(e.target.value as EBookShelfCountry)}
                    className="world-input px-2.5 py-2"
                  >
                    {SHELVES.map((s) => (
                      <option key={s} value={s}>
                        Save to {s} Shelf
                      </option>
                    ))}
                  </select>
                  <select
                    value={uploadUniId}
                    onChange={(e) => setUploadUniId(e.target.value)}
                    className="world-input px-2.5 py-2"
                  >
                    <option value="">Link University (optional)</option>
                    {data.universities.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                <textarea
                  rows={5}
                  value={uploadText}
                  onChange={(e) => setUploadText(e.target.value)}
                  placeholder="Paste study excerpts, textbook notes, formulas, or practice questions..."
                  className="world-input w-full p-2.5"
                />

                <input
                  type="text"
                  value={uploadKeyTakeaways}
                  onChange={(e) => setUploadKeyTakeaways(e.target.value)}
                  placeholder="Your key takeaways / questions to review next"
                  className="world-input w-full px-3 py-2"
                />

                <div className="flex items-start gap-2 text-[11px] world-text-soft">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent-earth)]" />
                  <span>
                    Honest Offline Note: Uploading saves your material cleanly as &ldquo;Started&rdquo; (0 XP) in IndexedDB. Binary PDF text extraction requires an external parser or pasting key excerpts.
                  </span>
                </div>

                <button
                  type="submit"
                  className="world-btn-primary w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-xl cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Save Resource to {uploadShelf} E-Book Shelf
                </button>
              </form>
            </section>

            {/* Local Outline / Key Study Questions Preview */}
            <section className="lg:col-span-5 world-panel p-6 space-y-4 text-xs">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[var(--accent-primary)]" />
                <h2 className="font-serif-display text-base font-semibold world-text">
                  Local Study Excerpt Analysis
                </h2>
              </div>

              {!localExtraction ? (
                <div className="world-inset p-4 world-text-muted space-y-2">
                  <p>
                    Upload a `.txt`/`.md` note file or paste study text on the left to preview word count and extracted headings/questions locally before saving.
                  </p>
                  <p className="text-[11px] world-text-soft">
                    After saving, open one of the 5 Connected Learning Buttons above to complete a scored check or essay draft.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="world-inset p-3.5 font-mono tabular-nums flex items-center justify-between">
                    <span className="world-text-muted">Words: {localExtraction.words}</span>
                    <span className="world-text-muted">Lines: {localExtraction.lineCount}</span>
                  </div>
                  <div className="world-inset p-4 space-y-2">
                    <div className="font-semibold world-text">
                      Extracted Headings, Bullets &amp; Questions
                    </div>
                    {localExtraction.keyLines.length > 0 ? (
                      <ul className="space-y-1.5 pl-4 list-disc world-text-muted">
                        {localExtraction.keyLines.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="world-text-muted">No headings or question lines detected yet.</p>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[var(--world-border)] space-y-2">
                <div className="font-semibold world-text">
                  Recently Saved Library Resources ({data.journals.filter((j) => j.section === 'ebook_library').length})
                </div>
                {data.journals.filter((j) => j.section === 'ebook_library').length === 0 ? (
                  <p className="world-text-soft">No library resources saved yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {data.journals
                      .filter((j) => j.section === 'ebook_library')
                      .slice(0, 4)
                      .map((book) => (
                        <div
                          key={book.id}
                          className="world-inset p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-medium world-text truncate">{book.title}</div>
                            <div className="text-[11px] world-text-muted">
                              {book.shelf} Shelf · {book.subject || 'General'} ·{' '}
                              {EVIDENCE_STATUS_LABELS[book.status]}
                            </div>
                          </div>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-sage)] shrink-0" />
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
