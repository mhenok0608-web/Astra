import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Feather,
  GraduationCap,
  Palette,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import { EVIDENCE_STATUS_LABELS } from '../types/foundation';
import {
  computeStudyTimeSummary,
  evaluateUniversityPersonalAssessment,
  isSubstantiatedCompletion,
} from '../engine/evidenceEngine';
import {
  CelestialDivider,
  EmptySanctuary,
  EnvironmentHero,
  StarSparkle,
} from './DesignSystem';
import { NextBestStepCard } from './NextBestStepCard';
import {
  MultidimensionalRadarCard,
  TaskPerformanceCard,
} from './AnalyticsVisualizations';
import { HomeLearningHoursDashboard } from './HomeAnalyticsDashboards';
import { ActivityMatrixDashboard } from './ActivityMatrixDashboard';
import { ProgressAndMilestonesCard } from './ProgressAndMilestonesCard';

export function OverviewDashboard() {
  const {
    data,
    progress,
    learningIntelligence,
    activeUniversityContext,
    navigateTo,
    setThemeModalOpen,
  } = useFoundation();

  // Live University Readiness & Saved Recommendations summary for Home Hub (Stage 5.2 Part G)
  const trackedUniversitySummaries = useMemo(() => {
    const notedIds = Array.from(new Set(data.universityNotes.map((n) => n.universityId)));
    const candidateIds: string[] = [];
    if (activeUniversityContext?.universityId) {
      candidateIds.push(activeUniversityContext.universityId);
    }
    for (const id of notedIds) {
      if (!candidateIds.includes(id)) candidateIds.push(id);
    }
    for (const fallback of data.universities.slice(0, 3)) {
      if (candidateIds.length >= 3) break;
      if (!candidateIds.includes(fallback.id)) candidateIds.push(fallback.id);
    }
    return candidateIds
      .slice(0, 3)
      .map((id) => data.universities.find((u) => u.id === id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map((uni) => {
        const evalResult = evaluateUniversityPersonalAssessment({
          university: uni,
          profile: data.studentProfile,
          activities: data.activities,
          essays: data.essays,
          extracurriculars: data.extracurriculars,
          notes: data.universityNotes,
          opportunities: data.opportunities,
        });
        const noteCount = data.universityNotes.filter((n) => n.universityId === uni.id).length;
        return { uni, evalResult, noteCount };
      });
  }, [
    activeUniversityContext?.universityId,
    data.universities,
    data.studentProfile,
    data.activities,
    data.essays,
    data.extracurriculars,
    data.universityNotes,
    data.opportunities,
  ]);

  const studySummary = useMemo(
    () => computeStudyTimeSummary(data.activities, data.settings.matrixCategories),
    [data.activities, data.settings.matrixCategories]
  );

  const totalHoursFormatted =
    progress.totalRecordedMinutes > 0
      ? `${(progress.totalRecordedMinutes / 60).toFixed(1)} hrs`
      : 'No data yet';

  const accuracyMetric = learningIntelligence.overallMetrics.find((m) => m.key === 'correct_pct');

  const cosmosRecordCount =
    data.journals.filter((j) => j.section === 'exploration' || j.section === 'laboratory').length +
    data.activities.filter((a) => a.module === 'exploration' || a.module === 'laboratory').length;

  const scholarRecordCount =
    data.essays.filter((e) => !e.isTrashed).length +
    data.universityNotes.length +
    data.extracurriculars.length +
    data.opportunities.length;

  const studentName = data.studentProfile.displayName?.trim();
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-8">
      {/* HOME HUB Atmospheric Illustrated Hero & Friendly Welcome */}
      <EnvironmentHero
        environment="home"
        kicker={`Cosmos Legacy / UNIVERSE · My Global Scholar Journey · ${todayFormatted}`}
        title={
          studentName
            ? `Welcome back, ${studentName}`
            : 'Welcome to Your Personal Academic & Discovery World'
        }
        description="One warm, connected observatory for scientific exploration, focused study sessions, university admissions research, and reflective writing — powered strictly by your genuine recorded evidence."
        actions={
          <>
            <button
              type="button"
              onClick={() => navigateTo('focus_matrix', { focusAnchor: 'timer' })}
              className="world-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              <Timer className="w-4 h-4" />
              Focus Workspace
            </button>
            <button
              type="button"
              onClick={() => setThemeModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-[#FAF5EE]/15 hover:bg-[#FAF5EE]/24 text-[#FAF6EE] border border-[#F1CFD6]/35 backdrop-blur-xs transition-colors whitespace-nowrap"
            >
              <Palette className="w-4 h-4 text-[#F1CFD6]" />
              Personalize Palette
            </button>
            <button
              type="button"
              onClick={() =>
                navigateTo('exploration_hub', { observatoryMode: 'Earth Hub Observatory' })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-[#FAF5EE]/12 hover:bg-[#FAF5EE]/20 text-[#FAF6EE] border border-white/25 backdrop-blur-xs transition-colors whitespace-nowrap"
            >
              <Compass className="w-4 h-4 text-[#A9D1EE]" />
              Observatory
            </button>
          </>
        }
      />

      {/* Truthful 4-Column Evidence Strip — Interactive Dashboard Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigateTo('learning_hours')}
          className="text-left world-panel world-panel-interactive p-5 flex flex-col justify-between gap-2 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium world-text-muted">
              <span>My 12 Learning Hours</span>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-primary)] transition-transform group-hover:translate-x-0.5" />
            </div>
            <div className="mt-2 text-2xl font-mono font-semibold tabular-nums world-text">
              {totalHoursFormatted}
            </div>
            <div className="mt-1.5 text-xs world-text-soft">
              {progress.totalRecordedMinutes > 0
                ? `${progress.totalRecordedMinutes} min · Today: ${studySummary.todayCompletedMinutes}m / 12h`
                : 'No data yet · Click to log or inspect study hours'}
            </div>
          </div>
          <div className="pt-2 border-t border-[var(--world-border)] flex items-center justify-between text-[11px]">
            <span className="font-medium" style={{ color: 'var(--accent-primary)' }}>
              Open Study Analytics
            </span>
            <span className="font-mono tabular-nums world-text-soft">
              {studySummary.completedSessionCount} verified
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('xp_audit')}
          className="text-left world-panel world-panel-interactive p-5 flex flex-col justify-between gap-2 cursor-pointer group"
        >
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium world-text-muted">
              <span>Evidence-Backed XP &amp; Level</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-60 transition-transform group-hover:translate-x-0.5" />
            </div>
            <div
              className="mt-2 text-2xl font-mono font-semibold tabular-nums"
              style={{ color: 'var(--accent-earth)' }}
            >
              {progress.totalXp > 0 ? `${progress.totalXp} XP` : '0 XP'}
            </div>
            <div className="mt-1.5 text-xs world-text-soft">
              {progress.levelLabel} · {progress.plannedCount} planned (0 XP)
            </div>
          </div>
          <div className="pt-2 border-t border-[var(--world-border)] text-[11px] world-text-soft">
            Open XP &amp; Level Audit · Completed records only
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('calendar')}
          className="text-left world-panel world-panel-interactive p-5 flex flex-col justify-between gap-2 cursor-pointer group"
        >
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium world-text-muted">
              <span>Verified Study Streak</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-60 transition-transform group-hover:translate-x-0.5" />
            </div>
            <div
              className="mt-2 text-2xl font-mono font-semibold tabular-nums"
              style={{ color: 'var(--accent-sage)' }}
            >
              {progress.currentStreakDays > 0 ? `${progress.currentStreakDays} d` : '0 d'}
            </div>
            <div className="mt-1.5 text-xs world-text-soft">
              Longest: <span className="font-mono tabular-nums">{progress.longestStreakDays} d</span> ·
              Completed days only
            </div>
          </div>
          <div className="pt-2 border-t border-[var(--world-border)] text-[11px] world-text-soft">
            Open Activity Calendar
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('learning_intelligence')}
          className="text-left world-panel world-panel-interactive p-5 flex flex-col justify-between gap-2 cursor-pointer group"
        >
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-medium world-text-muted">
              <span>Assessed Accuracy</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-60 transition-transform group-hover:translate-x-0.5" />
            </div>
            <div
              className="mt-2 text-2xl font-mono font-semibold tabular-nums"
              style={{ color: 'var(--accent-secondary)' }}
            >
              {accuracyMetric?.displayValue ?? 'Not assessed'}
            </div>
            <div className="mt-1.5 text-xs world-text-soft">
              {accuracyMetric && accuracyMetric.recordCount > 0
                ? `${accuracyMetric.recordCount} scored assessment(s) · ${accuracyMetric.dateRange}`
                : 'Log scored assessments to compute'}
            </div>
          </div>
          <div className="pt-2 border-t border-[var(--world-border)] text-[11px] world-text-soft">
            Open Learning Academy
          </div>
        </button>
      </section>

      {/* Dynamic "Your Next Best Step" & Automatic Stage Detection Card */}
      <NextBestStepCard />

      {/* Clean Home Hub Quick Navigation Strip — Dedicated Pages Open Separately */}
      <nav
        aria-label="Home Hub navigation"
        className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs world-text-muted border-b border-[var(--world-border)] pb-3"
      >
        <span className="font-medium world-text">Home sections:</span>
        <a href="#home-next-best-step" className="hover:text-[var(--accent-primary)] transition-colors">
          Next Best Step
        </a>
        <span aria-hidden="true">·</span>
        <a href="#core-activity-matrix" className="hover:text-[var(--accent-primary)] transition-colors">
          19-Item Activity Matrix
        </a>
        <span aria-hidden="true">·</span>
        <a href="#home-learning-hours" className="hover:text-[var(--accent-primary)] transition-colors">
          My 12 Learning Hours
        </a>
        <span aria-hidden="true">·</span>
        <a href="#home-university-readiness" className="hover:text-[var(--accent-primary)] transition-colors">
          University Readiness
        </a>
        <span aria-hidden="true" className="opacity-40">|</span>
        <span className="font-medium world-text">Dedicated pages:</span>
        <button
          type="button"
          onClick={() => navigateTo('calendar')}
          className="text-[var(--accent-primary)] hover:underline cursor-pointer"
        >
          Planner &amp; Timeline
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => navigateTo('personal_streaks_xp')}
          className="text-[var(--accent-primary)] hover:underline cursor-pointer"
        >
          Streaks &amp; XP Edit
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => navigateTo('completed_quests')}
          className="text-[var(--accent-primary)] hover:underline cursor-pointer"
        >
          Completed Quests &amp; Challenges
        </button>
      </nav>

      {/* PRESERVED 19-ITEM CORE ACTIVITY MATRIX — Each button opens its own dedicated page */}
      <ActivityMatrixDashboard
        onSelectForFocus={(categoryId) =>
          navigateTo('focus_matrix', { focusAnchor: 'timer', focusCategoryId: categoryId })
        }
      />

      {/* MY 12 LEARNING HOURS SUMMARY */}
      <div id="home-learning-hours">
        <HomeLearningHoursDashboard />
      </div>

      {/* Stage 4 (Part 4) — Animated Verified Level Progression & Cross-Pillar Achievements */}
      <ProgressAndMilestonesCard />

      {/* Dual Realms Portal — Preserving Cosmos Legacy / UNIVERSE & My Global Scholar Journey Equally */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="world-panel world-panel-interactive p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-20 blur-2xl"
            style={{ backgroundColor: 'var(--accent-sky)' }}
            aria-hidden="true"
          />
          <div className="space-y-2 relative">
            <div
              className="flex items-center gap-2 text-xs font-medium"
              style={{ color: 'var(--accent-sky)' }}
            >
              <StarSparkle className="w-3 h-3" />
              <span>Cosmos Legacy / UNIVERSE</span>
            </div>
            <h2 className="font-serif-display text-xl font-semibold world-text">
              Earth Hub Observatory, Deep Space &amp; Lab Research
            </h2>
            <p className="text-sm world-text-muted leading-relaxed">
              Explore orbital Earth telemetry and deep-space catalog targets. Genuine logged
              observations automatically weave into your Exploration Journal, Laboratory records,
              and Activity Calendar.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--world-border)] text-xs relative">
            <span className="world-text-muted">
              Stored scientific records:{' '}
              <span className="font-mono tabular-nums font-medium world-text">
                {cosmosRecordCount}
              </span>
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigateTo('journals_library', { journalSection: 'student_personal' })}
                className="inline-flex items-center gap-1 font-medium hover:underline"
                style={{ color: 'var(--accent-sage)' }}
              >
                <BookOpen className="w-3.5 h-3.5" />
                6 Journals
              </button>
              <button
                type="button"
                onClick={() =>
                  navigateTo('exploration_hub', { observatoryMode: 'Earth Hub Observatory' })
                }
                className="group inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
                style={{ color: 'var(--accent-sky)' }}
              >
                Enter Observatory{' '}
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="world-panel world-panel-interactive p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-20 blur-2xl"
            style={{ backgroundColor: 'var(--accent-primary)' }}
            aria-hidden="true"
          />
          <div className="space-y-2 relative">
            <div
              className="flex items-center gap-2 text-xs font-medium"
              style={{ color: 'var(--accent-primary)' }}
            >
              <StarSparkle className="w-3 h-3" />
              <span>My Global Scholar Journey</span>
            </div>
            <h2 className="font-serif-display text-xl font-semibold world-text">
              Essay Sanctuary, Test Prep, Universities &amp; Radar
            </h2>
            <p className="text-sm world-text-muted leading-relaxed">
              Craft timestamped essay revisions, analyze SAT/IELTS/DET assessments with transparent
              formulas, compare real records against Common Data Set profiles, and audit activities.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--world-border)] text-xs relative">
            <span className="world-text-muted">
              Scholar portfolio records:{' '}
              <span className="font-mono tabular-nums font-medium world-text">
                {scholarRecordCount}
              </span>
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigateTo('essay_studio')}
                className="inline-flex items-center gap-1 font-medium hover:underline"
                style={{ color: 'var(--accent-primary)' }}
              >
                <Feather className="w-3.5 h-3.5" />
                Essay Studio
              </button>
              <button
                type="button"
                onClick={() => navigateTo('university_explorer', { universityTab: 'level1' })}
                className="group inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
                style={{ color: 'var(--accent-secondary)' }}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Universities{' '}
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <CelestialDivider />

      {/* STAGE 5.2 PART G — CONNECTED UNIVERSITY READINESS & SAVED RECOMMENDATIONS ON HOME HUB */}
      <section id="home-university-readiness" className="world-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text">
              University Readiness &amp; Saved Research
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Live calculation from your Academic Profile, Learning Academy assessments, Essays, Extracurriculars, and saved Research Notes — zero invented probabilities
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-mono tabular-nums world-text-soft">
              {data.universityNotes.length} saved note(s) · {data.universities.length} universities
            </span>
            <button
              type="button"
              onClick={() => navigateTo('university_explorer', { universityTab: 'level3' })}
              className="inline-flex items-center gap-1 font-medium hover:underline cursor-pointer"
              style={{ color: 'var(--accent-primary)' }}
            >
              Open Level 3 Assessment <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {trackedUniversitySummaries.map(({ uni, evalResult, noteCount }) => {
            const pct =
              evalResult.readinessApplicableCount > 0
                ? Math.round(
                    (evalResult.readinessCompletedCount / evalResult.readinessApplicableCount) * 100
                  )
                : 0;
            return (
              <div key={uni.id} className="world-inset p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold world-text leading-snug">{uni.name}</div>
                    <span className="font-mono tabular-nums font-semibold world-text shrink-0">
                      {evalResult.readinessCompletedCount}/{evalResult.readinessApplicableCount}
                    </span>
                  </div>
                  <div className="text-[11px] world-text-soft">
                    {uni.specificCountry ?? uni.country} · {evalResult.eligibilityStatus}
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--world-border)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: 'var(--accent-sage)' }}
                    />
                  </div>
                  <div className="text-[11px] world-text-muted">
                    {evalResult.recommendedNextActions[0] ??
                      `${evalResult.evidenceStrengthLabel} · ${noteCount} saved note(s)`}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--world-border)] text-[11px]">
                  <span className="font-mono world-text-soft">{noteCount} note(s)</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        navigateTo('university_explorer', {
                          universityTab: 'level2',
                          universityId: uni.id,
                        })
                      }
                      className="world-text-muted hover:text-[var(--world-text)] cursor-pointer"
                    >
                      Profile
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigateTo('university_explorer', {
                          universityTab: 'level3',
                          universityId: uni.id,
                        })
                      }
                      className="font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      Readiness →
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* STAGE 5.4 PART E — Evidence-Backed Cross-Domain Multidimensional Radar Overview */}
      <MultidimensionalRadarCard />

      {/* PART 5 — Task Performance & Recent Connected Records */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <TaskPerformanceCard defaultTimeframe="weekly" />
        </div>

        <div className="lg:col-span-7">
          <div className="world-panel p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif-display text-lg font-semibold world-text">
                  Recent Connected Records
                </h2>
                <p className="text-xs world-text-muted mt-0.5">
                  Shared across Focus, Calendar, Essays, Journals &amp; Research
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('focus_matrix', { focusAnchor: 'matrix' })}
                className="text-xs font-medium hover:underline"
                style={{ color: 'var(--accent-primary)' }}
              >
                Inspect All
              </button>
            </div>

            {data.activities.length === 0 ? (
              <EmptySanctuary
                doodleId="m01"
                title="No personal activity records stored yet"
                description="Your vault starts clean and truthful. Record a focus session, essay revision, assessment, university note, or observatory observation to see live cross-module continuity."
              />
            ) : (
              <div className="divide-y divide-[var(--world-border)]">
                {data.activities.slice(0, 5).map((act) => {
                  const cat = data.settings.matrixCategories.find((c) => c.id === act.categoryId);
                  return (
                    <div key={act.id} className="py-3 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: cat?.color ?? '#8168A8' }}
                          />
                          <div className="text-sm font-medium world-text truncate">{act.title}</div>
                        </div>
                        <div className="text-xs world-text-muted mt-0.5 flex flex-wrap items-center gap-1.5 pl-4">
                          <span>{cat?.shortLabel ?? act.categoryId}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{act.activityDate}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className="font-medium"
                            style={{
                              color: isSubstantiatedCompletion(act.status)
                                ? 'var(--accent-sage)'
                                : 'var(--accent-earth)',
                            }}
                          >
                            {EVIDENCE_STATUS_LABELS[act.status]}
                          </span>
                        </div>
                      </div>
                      <div className="text-right text-xs font-mono tabular-nums world-text-muted shrink-0">
                        <div>{act.durationMinutes ? `${act.durationMinutes} min` : '—'}</div>
                        <div style={{ color: 'var(--accent-earth)' }}>
                          {act.xpAwarded > 0 ? `+${act.xpAwarded} XP` : '0 XP'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-3 border-t border-[var(--world-border)] flex items-center justify-between text-xs world-text-muted">
              <span>Active verified days: {progress.activeDates.length}</span>
              <button
                type="button"
                onClick={() => navigateTo('data_vault')}
                className="inline-flex items-center gap-1 hover:underline"
                style={{ color: 'var(--accent-secondary)' }}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Verification Suite
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
