import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Feather,
  GraduationCap,
  Lock,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  computeLevelProgression,
  evaluateVerifiedAchievements,
} from '../engine/evidenceEngine';

/**
 * STAGE 4 (PART 4) — EVIDENCE-HONEST LEVEL PROGRESSION & VERIFIED ACHIEVEMENTS
 * Visualizes smooth XP level progression and real cross-pillar achievements strictly
 * derived from completed/assessed/verified IndexedDB records. Never awards XP or
 * badges for planned, started, or uncompleted activities.
 */
export function ProgressAndMilestonesCard() {
  const { data, progress, navigateTo } = useFoundation();

  const levelInfo = useMemo(
    () => computeLevelProgression(progress.totalXp),
    [progress.totalXp]
  );

  const achievements = useMemo(
    () =>
      evaluateVerifiedAchievements({
        activities: data.activities,
        essays: data.essays,
        journals: data.journals,
        universityNotes: data.universityNotes,
      }),
    [data.activities, data.essays, data.journals, data.universityNotes]
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const iconForAchievement = (id: string) => {
    switch (id) {
      case 'ach-focus-verified':
        return Timer;
      case 'ach-observatory-log':
        return Compass;
      case 'ach-essay-revision':
        return Feather;
      case 'ach-university-note':
        return GraduationCap;
      case 'ach-scored-assessment':
        return Sparkles;
      default:
        return Award;
    }
  };

  return (
    <section
      className="world-panel p-6 space-y-5"
      aria-label="Evidence-verified level progression and milestones"
    >
      {/* Top Level Progression Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[var(--accent-primary)]">
            Evidence-Verified Progression &amp; Milestones
          </div>
          <h2 className="font-serif-display text-lg font-semibold world-text">
            {levelInfo.level === null
              ? 'Ready to Begin Your Verified Journey'
              : `${levelInfo.levelLabel} · ${levelInfo.totalXp} Verified XP`}
          </h2>
          <p className="text-xs world-text-muted">
            {levelInfo.level === null
              ? 'Complete a genuine focus session, observation, revision snapshot, or assessment to earn your first XP and unlock milestones.'
              : `${levelInfo.xpIntoLevel} / ${levelInfo.xpPerLevel} XP toward ${levelInfo.nextLevelLabel} (${levelInfo.xpToNextLevel} XP remaining) · ${unlockedCount} of ${achievements.length} milestones unlocked`}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums shrink-0">
          <span className="world-text-muted">
            Unlocked:{' '}
            <strong className="world-text">
              {unlockedCount}/{achievements.length}
            </strong>
          </span>
          <span aria-hidden="true" className="world-text-soft">
            ·
          </span>
          <span style={{ color: 'var(--accent-earth)' }} className="font-semibold">
            {levelInfo.progressPct}% to {levelInfo.nextLevelLabel}
          </span>
        </div>
      </div>

      {/* Smooth Animated Level Progress Track */}
      <div className="space-y-1.5">
        <div
          className="h-2.5 w-full rounded-full bg-[var(--world-surface-soft)] border border-[var(--world-border)] overflow-hidden"
          role="progressbar"
          aria-valuenow={levelInfo.progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progress toward ${levelInfo.nextLevelLabel}: ${levelInfo.progressPct}%`}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-500 ease-out ${
              levelInfo.progressPct > 0 ? 'progress-sheen-bar' : ''
            }`}
            style={{
              width: `${levelInfo.progressPct}%`,
              background:
                'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 55%, var(--accent-sage) 100%)',
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] world-text-soft font-mono tabular-nums">
          <span>{levelInfo.levelLabel}</span>
          <span>250 verified XP per level · 0 XP for planned items</span>
          <span>{levelInfo.nextLevelLabel}</span>
        </div>
      </div>

      {/* 6 Cross-Pillar Evidence-Checked Achievements */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
        {achievements.map((ach) => {
          const Icon = iconForAchievement(ach.id);
          return (
            <button
              key={ach.id}
              type="button"
              onClick={() => navigateTo(ach.targetSection)}
              className={`group text-left p-3.5 rounded-2xl border transition-all duration-150 flex flex-col justify-between gap-2.5 cursor-pointer hover:-translate-y-0.5 active:translate-y-0 ${
                ach.unlocked
                  ? 'bg-[var(--accent-sage-soft)] border-[var(--accent-sage)]/45 shadow-xs'
                  : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                      ach.unlocked
                        ? 'bg-[var(--world-surface)] border-[var(--accent-sage)]/40 text-[var(--accent-sage)] world-check-pop'
                        : 'bg-[var(--world-surface)] border-[var(--world-border)] world-text-soft'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold world-text truncate">{ach.title}</div>
                    <div className="text-[11px] world-text-soft truncate">{ach.pillar}</div>
                  </div>
                </div>
                {ach.unlocked ? (
                  <CheckCircle2
                    className="w-4 h-4 shrink-0 text-[var(--accent-sage)] mt-0.5"
                    aria-label="Unlocked"
                  />
                ) : (
                  <Lock
                    className="w-3.5 h-3.5 shrink-0 world-text-soft mt-0.5 opacity-70"
                    aria-label="Locked"
                  />
                )}
              </div>

              <p className="text-[11px] world-text-muted leading-snug">{ach.criteriaLabel}</p>

              <div className="space-y-1.5 pt-0.5">
                <div className="h-1.5 w-full rounded-full bg-[var(--world-surface)] overflow-hidden border border-[var(--world-border)]">
                  <div
                    className="h-full rounded-full transition-[width] duration-500 ease-out"
                    style={{
                      width: `${ach.progressPct}%`,
                      backgroundColor: ach.unlocked
                        ? 'var(--accent-sage)'
                        : 'var(--accent-primary)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className={`font-mono tabular-nums ${
                      ach.unlocked ? 'font-medium text-[var(--accent-sage)]' : 'world-text-soft'
                    }`}
                  >
                    {ach.evidenceLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-medium">
                    <span>{ach.unlocked ? 'View' : 'Start'}</span>
                    <ArrowRight className="w-3 h-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
