import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, ExternalLink, Plus, Sparkles } from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import { AssessmentDomain, UniversityPrepCheatSheetKey } from '../types/foundation';
import { PREP_CHEAT_SHEETS } from '../data/prepCheatSheets';
import {
  getSharedPrepCourse,
  GradedPrepLessonResult,
  gradeSharedPrepLesson,
  SHARED_PREP_COURSES,
} from '../data/sharedPrepCourses';
import { createId } from '../db/indexedDb';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import {
  ActivityHeatmapCard,
  SubjectFocusDonutCard,
  WeeklyActivityBarsCard,
} from './AnalyticsVisualizations';
import { AdaptiveLearningStudio } from './AdaptiveLearningStudio';
import { KhanMasteryWorkspace } from './KhanMasteryWorkspace';
import { Khan13MasteryWorkspace } from './Khan13MasteryWorkspace';
import { LanguageDashboardWorkspace } from './LanguageDashboardWorkspace';
import { LANG_PACK_DET } from '../data/langPackDet';
import { KHAN13_MATH_COURSE } from '../data/khan13MathCurriculum';
import { KHAN13_SAT_COURSE } from '../data/khan13SatCurriculum';
import { KHAN13_ACT_SCIENCE_COURSE } from '../data/khan13ActCurriculum';
import type { Khan13Course } from '../types/khan13Mastery';
import type { CoreLearningPathwayId } from '../types/adaptiveLearning';

const DOMAIN_TO_KHAN_COURSE: Partial<Record<AssessmentDomain, string>> = {
  Mathematics: 'math_mastery_full',
  SAT: 'sat_mastery_full',
  ACT: 'act_mastery_full',
  IELTS: 'ielts_mastery_full',
};

const KHAN13_BY_LEGACY_ID: Record<string, Khan13Course> = {
  math_mastery_full: KHAN13_MATH_COURSE,
  sat_mastery_full: KHAN13_SAT_COURSE,
  act_mastery_full: KHAN13_ACT_SCIENCE_COURSE,
};

const LEGACY_ID_BY_KHAN13: Record<Khan13Course['id'], string> = {
  math_mastery_13: 'math_mastery_full',
  sat_adaptive_13: 'sat_mastery_full',
  act_science_13: 'act_mastery_full',
};

const MASTERY_TRACK_TABS: Array<{ id: string; label: string; domain: AssessmentDomain }> = [
  { id: 'math_mastery_full', label: 'Mathematics Mastery', domain: 'Mathematics' },
  { id: 'sat_mastery_full', label: 'SAT Practice & Drills', domain: 'SAT' },
  { id: 'act_mastery_full', label: 'ACT Preparation', domain: 'ACT' },
  { id: 'ielts_mastery_full', label: 'IELTS & DET Mastery', domain: 'IELTS' },
];

const DOMAIN_TO_ADAPTIVE_PATHWAY: Record<AssessmentDomain, CoreLearningPathwayId> = {
  SAT: 'sat_prep',
  ACT: 'act_prep',
  IELTS: 'ielts_det',
  TOEFL: 'toefl_prep',
  DET: 'ielts_det',
  HSK: 'chinese_hsk',
  German: 'german_testdaf',
  'Entrance Exam': 'entrance_exams',
  Mathematics: 'mathematics',
  English: 'english_literature',
  Grammar: 'english_literature',
  'Reading Comprehension': 'english_literature',
  Vocabulary: 'english_literature',
  Writing: 'essay_writing',
  'Computer Science': 'computer_science',
  Science: 'custom',
  Business: 'business_academy',
  Custom: 'custom',
};

const ADAPTIVE_PATHWAY_TO_DOMAIN: Partial<Record<CoreLearningPathwayId, AssessmentDomain>> = {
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
  computer_science: 'Computer Science',
  custom: 'Custom',
};

const ASSESSMENT_DOMAINS: AssessmentDomain[] = [
  'SAT',
  'ACT',
  'IELTS',
  'TOEFL',
  'DET',
  'HSK',
  'German',
  'Entrance Exam',
  'Mathematics',
  'English',
  'Grammar',
  'Reading Comprehension',
  'Vocabulary',
  'Writing',
  'Computer Science',
  'Science',
  'Business',
  'Custom',
];

const DOMAIN_TO_MATRIX: Record<AssessmentDomain, string> = {
  SAT: 'm04',
  ACT: 'm04',
  IELTS: 'm05',
  TOEFL: 'm05',
  DET: 'm05',
  HSK: 'm05',
  German: 'm05',
  'Entrance Exam': 'm02',
  Mathematics: 'm02',
  English: 'm03',
  Grammar: 'm03',
  'Reading Comprehension': 'm03',
  Vocabulary: 'm03',
  Writing: 'm06',
  'Computer Science': 'm07',
  Science: 'm17',
  Business: 'm08',
  Custom: 'm01',
};

const TEST_PREP_DOMAINS = new Set<AssessmentDomain>([
  'SAT',
  'ACT',
  'IELTS',
  'TOEFL',
  'DET',
  'HSK',
  'German',
  'Entrance Exam',
]);

export function LearningIntelligenceView() {
  const {
    data,
    learningIntelligence,
    extracurricularWarnings,
    saveActivity,
    navigationIntent,
    clearNavigationIntent,
    navigateTo,
    setActiveMentorContext,
    setAvatarBubbleOpen,
  } = useFoundation();

  const [linkedUniContext, setLinkedUniContext] = useState<{
    universityId?: string;
    universityName?: string;
    cheatSheetKey?: UniversityPrepCheatSheetKey;
    fromModuleLabel?: string;
    fromSection?: ReturnType<typeof useFoundation>['activeSection'];
  } | null>(null);

  const [domain, setDomain] = useState<AssessmentDomain>('SAT');
  const [topic, setTopic] = useState('');
  const [groupKey, setGroupKey] = useState('SAT-Math-Full');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [durationMins, setDurationMins] = useState('35');
  const [totalQ, setTotalQ] = useState('22');
  const [correctQ, setCorrectQ] = useState('18');
  const [incorrectQ, setIncorrectQ] = useState('3');
  const [skippedQ, setSkippedQ] = useState('1');
  const [masteredInput, setMasteredInput] = useState('');
  const [revisionInput, setRevisionInput] = useState('');
  const [rubricNotes, setRubricNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [inspectedMetricKey, setInspectedMetricKey] = useState<string | null>(null);

  // Shared Step-by-Step Guided Course state (zero duplicate courses per university)
  const [courseOpen, setCourseOpen] = useState(false);
  const [courseDomain, setCourseDomain] = useState<AssessmentDomain>('SAT');
  const [learningViewMode, setLearningViewMode] = useState<'khan' | 'studio'>('khan');
  const [requestedKhanCourseId, setRequestedKhanCourseId] = useState<string>('math_mastery_full');

  // Honor incoming preparation shortcuts from University Explorer (Level 2 cheat sheets, Level 3 missing items & Astra)
  useEffect(() => {
    if (navigationIntent?.prepDomain === 'Business') {
      clearNavigationIntent();
      navigateTo('business_academy', { businessPathwayId: 'foundations', businessTab: 'lessons' });
      return;
    }

    if (
      navigationIntent?.prepDomain ||
      navigationIntent?.prepGroupKey ||
      navigationIntent?.prepCheatSheetKey ||
      navigationIntent?.openCourse
    ) {
      if (navigationIntent.prepDomain) {
        setDomain(navigationIntent.prepDomain);
        if (SHARED_PREP_COURSES[navigationIntent.prepDomain]) {
          setCourseDomain(navigationIntent.prepDomain);
        }
      }
      if (navigationIntent.prepGroupKey) {
        setGroupKey(navigationIntent.prepGroupKey);
      }
      if (navigationIntent.prepTitle) {
        setTopic(navigationIntent.prepTitle);
      }
      if (
        navigationIntent.fromUniversityId ||
        navigationIntent.prepCheatSheetKey ||
        navigationIntent.fromModuleLabel
      ) {
        setLinkedUniContext({
          universityId: navigationIntent.fromUniversityId,
          universityName: navigationIntent.fromUniversityName,
          cheatSheetKey: navigationIntent.prepCheatSheetKey,
          fromModuleLabel: navigationIntent.fromModuleLabel,
          fromSection: navigationIntent.fromSection,
        });
      }
      if (navigationIntent.openCourse || navigationIntent.prepDomain) {
        const khanTarget = navigationIntent.prepDomain
          ? DOMAIN_TO_KHAN_COURSE[navigationIntent.prepDomain]
          : undefined;
        if (khanTarget) {
          setRequestedKhanCourseId(khanTarget);
          setLearningViewMode('khan');
        } else {
          setCourseOpen(true);
          setLearningViewMode('studio');
        }
      }
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent, navigateTo]);

  const activeCheatSpec = linkedUniContext?.cheatSheetKey
    ? PREP_CHEAT_SHEETS[linkedUniContext.cheatSheetKey]
    : null;
  const activeCourse = getSharedPrepCourse(courseDomain);

  // Always keep Astra aware of the exact subject active on Learning Academy (e.g. SAT Practice vs. IELTS vs. Mathematics)
  useEffect(() => {
    const focusedDomain = courseOpen ? activeCourse.domain : domain;
    setActiveMentorContext({
      learningDomain: focusedDomain,
      lessonTitle: courseOpen ? activeCourse.title : `${focusedDomain} Practice & Diagnostics`,
    });
  }, [courseOpen, activeCourse.domain, activeCourse.title, domain, setActiveMentorContext]);

  const handleLogAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const total = parseInt(totalQ, 10);
    const correct = parseInt(correctQ, 10);
    const incorrect = parseInt(incorrectQ, 10);
    const skipped = parseInt(skippedQ, 10);

    if (!Number.isFinite(total) || total <= 0) {
      setFormError('Total questions must be greater than 0.');
      return;
    }
    if (correct + incorrect + skipped !== total) {
      setFormError(
        `Integrity check failed: Correct (${correct}) + Incorrect (${incorrect}) + Skipped (${skipped}) must equal Total (${total}).`
      );
      return;
    }

    const now = new Date().toISOString();
    const mins = durationMins.trim() ? Math.max(0, parseInt(durationMins, 10)) : null;

    await saveActivity(
      {
        categoryId: DOMAIN_TO_MATRIX[domain],
        module: TEST_PREP_DOMAINS.has(domain) ? 'test_prep' : 'academy',
        recordType: 'assessment',
        title: topic.trim() || `${domain} Assessment (${groupKey.trim() || domain})`,
        description: `${correct}/${total} correct (${((correct / total) * 100).toFixed(1)}%). ${rubricNotes.trim()}`,
        status: 'assessed',
        activityDate: date,
        durationMinutes: mins,
        subject: domain,
        evidence: [
          {
            id: createId('ev'),
            type: 'assessment_result',
            summary: `Scored ${correct}/${total} (${incorrect} incorrect, ${skipped} skipped) in comparable group "${groupKey.trim() || domain}".`,
            createdAt: now,
          },
        ],
        assessment: {
          domain,
          topic: topic.trim() || domain,
          comparableGroupKey: groupKey.trim() || `${domain}-General`,
          totalQuestions: total,
          correctCount: correct,
          incorrectCount: incorrect,
          skippedCount: skipped,
          conceptsMastered: masteredInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          conceptsNeedingRevision: revisionInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          rubricNotes: rubricNotes.trim() || undefined,
        },
        sourceInfo: { originModule: 'test_prep', sourceType: 'assessment_scored' },
      },
      `Recorded scored ${domain} assessment (${correct}/${total}).`
    );

    setTopic('');
    setMasteredInput('');
    setRevisionInput('');
    setRubricNotes('');
  };

  const inspectedMetric = inspectedMetricKey
    ? [...learningIntelligence.overallMetrics, learningIntelligence.rankingMetric].find(
        (m) => m.key === inspectedMetricKey
      )
    : null;

  const mentorSignals: string[] = [];
  if (learningIntelligence.conceptsNeedingRevision.length > 0) {
    mentorSignals.push(
      `Priority revision concepts from scored assessments: ${learningIntelligence.conceptsNeedingRevision
        .slice(0, 4)
        .map((c) => `${c.concept} (${c.count}x)`)
        .join(', ')}.`
    );
  } else {
    mentorSignals.push(
      'No assessed weakness data yet. Record at least one scored SAT, IELTS, DET, Math, or English assessment to identify concepts needing revision.'
    );
  }
  const plannedBacklog = data.activities.filter((a) => a.status === 'planned').length;
  if (plannedBacklog > 0) {
    mentorSignals.push(
      `${plannedBacklog} planned activity item(s) remain uncompleted. Execute and verify them rather than adding new unexecuted plans.`
    );
  }
  if (extracurricularWarnings.length > 0) {
    mentorSignals.push(
      `${extracurricularWarnings.length} extracurricular schedule/evidence integrity alert(s) require review.`
    );
  }
  if (data.universityNotes.length === 0) {
    mentorSignals.push(
      'No verified university research notes saved yet. Opening a university profile does not count as completed research.'
    );
  }

  const activeKhan13Course =
    learningViewMode === 'khan' ? KHAN13_BY_LEGACY_ID[requestedKhanCourseId] ?? null : null;
  const activeIeltsDash =
    learningViewMode === 'khan' && requestedKhanCourseId === 'ielts_mastery_full';

  return (
    <div className={activeKhan13Course || activeIeltsDash ? 'space-y-4' : 'space-y-8'}>
      {!activeKhan13Course && !activeIeltsDash && (
        <EnvironmentHero
          environment="scholar"
          compact
          kicker="Global Scholar Academy · Empirical Learning Analytics"
          title="Personal Learning Intelligence & Connected Visual Analytics"
          description="Transparent assessment measurement for SAT, ACT, IELTS, TOEFL, DET, HSK, German, Entrance Exams, Mathematics, English, and CS — connected directly with University Explorer readiness, Subject Focus Donut, W1–W5 Bars, and Heatmap."
        />
      )}

      {linkedUniContext && (
        <section className="world-panel p-5 space-y-2.5 text-xs motion-tab-enter">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] world-text-soft">
                Connected University Requirement Preparation
              </div>
              <h2 className="font-serif-display text-base font-semibold world-text">
                {linkedUniContext.universityName
                  ? `${linkedUniContext.universityName} — ${activeCheatSpec?.label ?? `${domain} Preparation`}`
                  : activeCheatSpec?.label ?? `${domain} Preparation`}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeCheatSpec && (
                <a
                  href={activeCheatSpec.officialOrgUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[var(--accent-sky)]"
                >
                  {activeCheatSpec.officialOrgName} <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {linkedUniContext.universityId && (
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('university_explorer', {
                      universityTab: 'level3',
                      universityId: linkedUniContext.universityId,
                    })
                  }
                  className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Return to {linkedUniContext.universityName?.split(' ')[0] ?? 'University'} Readiness
                </button>
              )}
            </div>
          </div>
          {activeCheatSpec && (
            <>
              <p className="world-text-muted leading-relaxed">{activeCheatSpec.summary}</p>
              <ul className="space-y-1 pl-4 list-disc world-text-muted">
                {activeCheatSpec.checklist.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </>
          )}
          <div className="text-[11px] world-text-soft">
            Complete the shared Step-by-Step Guided Course below or log your own full practice test — results automatically sync into Learning Intelligence and update your University Level 3 Readiness (always kept distinct from official score reports).
          </div>
        </section>
      )}

      {/* Mode Switcher: 3-Column Mastery Engine (default) vs Adaptive Studio & Shared Courses */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--world-border)] pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-1 rounded-xl border border-[var(--world-border)] bg-[var(--world-surface-soft)] gap-1"
            role="tablist"
            aria-label="Learning workspace mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={learningViewMode === 'khan'}
              onClick={() => setLearningViewMode('khan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                learningViewMode === 'khan'
                  ? 'world-btn-primary'
                  : 'world-text-muted hover:text-[var(--world-text)]'
              }`}
            >
              Mastery Courses
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={learningViewMode === 'studio'}
              onClick={() => setLearningViewMode('studio')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                learningViewMode === 'studio'
                  ? 'world-btn-primary'
                  : 'world-text-muted hover:text-[var(--world-text)]'
              }`}
            >
              Adaptive Studio &amp; Shared Courses
            </button>
            <button
              type="button"
              onClick={() => navigateTo('cs_entrance_exam', { entranceExamTab: 'matcher' })}
              className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/10"
            >
              CS Entrance Exams →
            </button>
          </div>

          {learningViewMode === 'khan' && (
            <div
              className="inline-flex flex-wrap items-center gap-1"
              role="tablist"
              aria-label="Mastery course track"
            >
              {MASTERY_TRACK_TABS.map((track) => {
                const isSelected =
                  track.id === 'ielts_mastery_full'
                    ? requestedKhanCourseId === 'ielts_mastery_full'
                    : requestedKhanCourseId === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setRequestedKhanCourseId(track.id);
                      setDomain(track.domain);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                        : 'bg-[var(--world-surface)] border-[var(--world-border)] world-text-muted hover:border-[var(--world-border-strong)] hover:text-[var(--world-text)]'
                    }`}
                  >
                    {track.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <span className="text-[11px] world-text-soft hidden xl:inline">
          {activeKhan13Course
            ? '3-Column Workspace · Units · Skills & Checkpoints · Lesson & Practice Player'
            : learningViewMode === 'khan'
            ? 'IELTS Academic Preparation Track'
            : 'Upload study files, shared exam prep lessons, and live diagnostics'}
        </span>
      </div>

      {learningViewMode === 'khan' ? (
        activeKhan13Course ? (
          <Khan13MasteryWorkspace
            key={activeKhan13Course.id}
            course={activeKhan13Course}
            onSelectCourseId={(id) => {
              const legacyId = LEGACY_ID_BY_KHAN13[id];
              setRequestedKhanCourseId(legacyId);
              const tab = MASTERY_TRACK_TABS.find((t) => t.id === legacyId);
              if (tab) setDomain(tab.domain);
            }}
          />
        ) : requestedKhanCourseId === 'ielts_mastery_full' ? (
          <LanguageDashboardWorkspace pack={LANG_PACK_DET} />
        ) : (
          <KhanMasteryWorkspace
            key="ielts_mastery_full"
            requestedCourseId="ielts_mastery_full"
            onActiveCourseChange={(cid) => {
              setRequestedKhanCourseId(cid);
              const mapped = MASTERY_TRACK_TABS.find((t) => t.id === cid);
              if (mapped) setDomain(mapped.domain);
            }}
          />
        )
      ) : (
        <>
      {/* STAGE 5.4.3 — Upload-Based Adaptive AI Micro-Learning & Split-Screen Mastery Studio */}
      <AdaptiveLearningStudio
        initialPathwayId={DOMAIN_TO_ADAPTIVE_PATHWAY[courseOpen ? activeCourse.domain : domain] ?? 'sat_prep'}
        onPathwayChange={(pid) => {
          const mapped = ADAPTIVE_PATHWAY_TO_DOMAIN[pid];
          if (mapped) {
            setDomain(mapped);
            if (SHARED_PREP_COURSES[mapped]) {
              setCourseDomain(mapped);
            }
          }
        }}
        linkedUniversityId={linkedUniContext?.universityId}
        linkedUniversityName={linkedUniContext?.universityName}
        fromModuleLabel={linkedUniContext?.fromModuleLabel}
        onReturnToOrigin={
          linkedUniContext?.fromSection
            ? () => navigateTo(linkedUniContext.fromSection!)
            : linkedUniContext?.universityId
            ? () =>
                navigateTo('university_explorer', {
                  universityTab: 'level2',
                  universityId: linkedUniContext.universityId,
                })
            : undefined
        }
      />
        </>
      )}

      {/* PART 4A, 4B, 4C — Connected Visual Analytics Suite integrated directly with Learning Intelligence */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SubjectFocusDonutCard defaultTimeframe="monthly" />
          <WeeklyActivityBarsCard />
        </div>
        <ActivityHeatmapCard defaultDays={42} />
      </section>

      {/* PART 4D — Evidence-Verified Personal Learning Intelligence Metrics Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-display text-lg font-semibold world-text">
            Evidence-Verified Learning Metrics
          </h2>
          <span className="text-xs world-text-muted">
            Select any metric to inspect its calculation formula &amp; supporting records
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...learningIntelligence.overallMetrics, learningIntelligence.rankingMetric].map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() =>
                setInspectedMetricKey(inspectedMetricKey === m.key ? null : m.key)
              }
              className={`world-panel p-4 text-left transition-all flex flex-col justify-between min-h-[128px] ${
                inspectedMetricKey === m.key
                  ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary-soft)]'
                  : 'hover:border-[var(--world-border-strong)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs world-text-muted">{m.label}</span>
                <Eye className="w-3.5 h-3.5 world-text-soft shrink-0" />
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold tabular-nums world-text">
                {m.displayValue}
              </div>
              <div className="mt-2 text-[11px] world-text-soft truncate">
                {m.recordCount > 0
                  ? `${m.recordCount} record(s) · ${m.dateRange}`
                  : m.status === 'insufficient'
                  ? 'Requires valid comparison group'
                  : 'Awaiting scored evidence'}
              </div>
            </button>
          ))}
        </div>

        {inspectedMetric && (
          <div className="world-inset p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-sm font-semibold world-text">
                Metric Audit: {inspectedMetric.label}
              </h3>
              <button
                type="button"
                onClick={() => setInspectedMetricKey(null)}
                className="text-xs world-text-muted hover:text-[var(--world-text)]"
              >
                Close
              </button>
            </div>
            <div className="text-xs world-text-muted">
              <strong className="world-text">Formula:</strong>{' '}
              <span className="font-mono">{inspectedMetric.formula}</span>
            </div>
            <div className="text-xs world-text-muted">
              <strong className="world-text">What it measures:</strong>{' '}
              {inspectedMetric.explanation}
            </div>
            <div className="text-xs world-text-soft">
              Date Range: <span className="font-mono">{inspectedMetric.dateRange ?? 'None'}</span> ·
              Supporting Records:{' '}
              <span className="font-mono">{inspectedMetric.evidenceIds.length}</span>
            </div>
          </div>
        )}
      </section>

      {/* Assessment Logger + Historical Comparable Improvement */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 world-panel p-6">
          <h2 className="font-serif-display text-lg font-semibold world-text">
            Record Scored Assessment Attempt
          </h2>
          <p className="text-xs world-text-muted mt-0.5 mb-4">
            Feeds Learning Intelligence, Subject Focus Donut, W1–W5 Bars, Activity Heatmap, and
            Calendar simultaneously. Use the same Comparable Group Key to track honest historical
            deltas across equivalent tests.
          </p>

          <form onSubmit={handleLogAssessment} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs world-text-muted mb-1">
                  Subject / Exam Domain
                </label>
                <select
                  value={domain}
                  onChange={(e) => {
                    const next = e.target.value as AssessmentDomain;
                    setDomain(next);
                    setGroupKey(`${next.replace(/\s+/g, '-')}-Standard`);
                  }}
                  className="world-input w-full px-3 py-2 text-sm"
                >
                  {ASSESSMENT_DOMAINS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs world-text-muted mb-1">
                  Comparable Group Key *
                </label>
                <input
                  type="text"
                  required
                  value={groupKey}
                  onChange={(e) => setGroupKey(e.target.value)}
                  placeholder="e.g., SAT-Math-Full"
                  className="world-input w-full px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            {domain === 'Business' && (
              <div className="world-inset p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="world-text-muted">
                  Looking for interactive Business lessons, flashcards, quizzes, verified internships, or PDF-to-lesson AI tools? Business has its own dedicated academy separate from entrance exams.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('business_academy', {
                      businessPathwayId: 'foundations',
                      businessTab: 'lessons',
                    })
                  }
                  className="world-btn-primary px-3 py-1.5 rounded-lg text-xs font-medium shrink-0"
                >
                  Open Business Academy
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs world-text-muted mb-1">
                  Assessment Title / Topic
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Bluebook Practice Test 4 — Math"
                  className="world-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs world-text-muted mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="world-input w-full px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label className="block text-[11px] world-text-muted mb-1">Total Q</label>
                <input
                  type="number"
                  min={1}
                  value={totalQ}
                  onChange={(e) => setTotalQ(e.target.value)}
                  className="world-input w-full px-2.5 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label
                  className="block text-[11px] mb-1 font-medium"
                  style={{ color: 'var(--accent-sage)' }}
                >
                  Correct
                </label>
                <input
                  type="number"
                  min={0}
                  value={correctQ}
                  onChange={(e) => setCorrectQ(e.target.value)}
                  className="world-input w-full px-2.5 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label
                  className="block text-[11px] mb-1 font-medium"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Incorrect
                </label>
                <input
                  type="number"
                  min={0}
                  value={incorrectQ}
                  onChange={(e) => setIncorrectQ(e.target.value)}
                  className="world-input w-full px-2.5 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label
                  className="block text-[11px] mb-1 font-medium"
                  style={{ color: 'var(--accent-earth)' }}
                >
                  Skipped
                </label>
                <input
                  type="number"
                  min={0}
                  value={skippedQ}
                  onChange={(e) => setSkippedQ(e.target.value)}
                  className="world-input w-full px-2.5 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] world-text-muted mb-1">Minutes</label>
                <input
                  type="number"
                  min={0}
                  value={durationMins}
                  onChange={(e) => setDurationMins(e.target.value)}
                  className="world-input w-full px-2.5 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs world-text-muted mb-1">
                  Concepts Understood (comma-separated)
                </label>
                <input
                  type="text"
                  value={masteredInput}
                  onChange={(e) => setMasteredInput(e.target.value)}
                  placeholder="Linear equations, Data tables"
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs world-text-muted mb-1">
                  Concepts Needing Revision (comma-separated)
                </label>
                <input
                  type="text"
                  value={revisionInput}
                  onChange={(e) => setRevisionInput(e.target.value)}
                  placeholder="Circle theorems, Modifiers"
                  className="world-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs world-text-muted mb-1">
                Error Analysis / Rubric Notes
              </label>
              <input
                type="text"
                value={rubricNotes}
                onChange={(e) => setRubricNotes(e.target.value)}
                placeholder="Root cause of mistakes (time pressure, careless algebra, vocabulary gap)..."
                className="world-input w-full px-3 py-2 text-xs"
              />
            </div>

            {formError && (
              <div
                className="p-2.5 rounded-xl border text-xs"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--world-text)',
                }}
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Scored Assessment
            </button>
          </form>
        </section>

        {/* Comparable Historical Improvement & Concept Map */}
        <section className="lg:col-span-6 space-y-6">
          <div className="world-panel p-6 space-y-4">
            <div>
              <h2 className="font-serif-display text-lg font-semibold world-text">
                Historical Improvement (Comparable Only)
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                Compares only assessments sharing the exact same Comparable Group Key. Never infers
                improvement from feature usage frequency.
              </p>
            </div>

            {learningIntelligence.historicalComparisons.length === 0 ? (
              <EmptySanctuary
                title="No comparable assessment groups yet"
                description="Log at least two chronological assessments sharing the same Comparable Group Key to inspect genuine historical change."
              />
            ) : (
              <div className="divide-y divide-[var(--world-border)]">
                {learningIntelligence.historicalComparisons.map((comp) => (
                  <div
                    key={comp.comparableGroupKey}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-medium world-text font-mono">
                        {comp.comparableGroupKey}
                      </div>
                      <div className="text-xs world-text-muted">
                        {comp.domain} · {comp.attemptCount} attempt(s) · {comp.firstDate} →{' '}
                        {comp.latestDate}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums text-xs">
                      {comp.trend === 'insufficient' ? (
                        <span className="world-text-soft">
                          {comp.latestAccuracyPct}% (Need ≥2 attempts)
                        </span>
                      ) : (
                        <>
                          <div
                            className="font-semibold"
                            style={{
                              color:
                                comp.deltaPct > 0
                                  ? 'var(--accent-sage)'
                                  : comp.deltaPct < 0
                                  ? 'var(--accent-primary)'
                                  : 'var(--world-text-muted)',
                            }}
                          >
                            {comp.deltaPct > 0 ? `+${comp.deltaPct}%` : `${comp.deltaPct}%`}
                          </div>
                          <div className="world-text-soft">
                            {comp.firstAccuracyPct}% → {comp.latestAccuracyPct}%
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="world-panel p-5 space-y-2.5">
              <h3 className="font-serif-display text-sm font-semibold world-text">
                Concepts Needing Revision
              </h3>
              {learningIntelligence.conceptsNeedingRevision.length === 0 ? (
                <p className="text-xs world-text-soft">Not assessed yet.</p>
              ) : (
                <ul className="space-y-1.5 text-xs world-text-muted">
                  {learningIntelligence.conceptsNeedingRevision.map((c) => (
                    <li key={c.concept} className="flex justify-between">
                      <span>{c.concept}</span>
                      <span
                        className="font-mono font-medium"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        {c.count}x
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="world-panel p-5 space-y-2.5">
              <h3 className="font-serif-display text-sm font-semibold world-text">
                Demonstrated Concepts
              </h3>
              {learningIntelligence.conceptsMastered.length === 0 ? (
                <p className="text-xs world-text-soft">Not assessed yet.</p>
              ) : (
                <ul className="space-y-1.5 text-xs world-text-muted">
                  {learningIntelligence.conceptsMastered.map((c) => (
                    <li key={c.concept} className="flex justify-between">
                      <span>{c.concept}</span>
                      <span
                        className="font-mono font-medium"
                        style={{ color: 'var(--accent-sage)' }}
                      >
                        {c.count}x
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="world-panel p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-sm font-semibold world-text">
                AI Mentor Evidence Brief (Local Diagnostic Layer)
              </h3>
              <span className="text-[11px] world-text-soft">
                Rule-based · Zero fabricated data
              </span>
            </div>
            <ul className="space-y-2 text-xs world-text-muted">
              {mentorSignals.map((sig, i) => (
                <li key={i} className="leading-relaxed">
                  {i + 1}. {sig}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
