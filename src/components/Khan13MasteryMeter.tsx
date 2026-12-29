import React from 'react';
import { Crown } from 'lucide-react';
import {
  MASTERY_LABELS,
  MASTERY_POINTS_MAP,
  type Khan13MasteryLevel,
} from '../types/khan13Mastery';

const FILLED_SEGMENTS: Record<Khan13MasteryLevel, number> = {
  not_started: 0,
  attempted: 1,
  familiar: 2,
  proficient: 3,
  mastered: 4,
};

interface Khan13MasteryMeterProps {
  level: Khan13MasteryLevel;
  needsReview?: boolean;
  compact?: boolean;
}

/**
 * Theme-adaptive 4-segment Khan-style mastery meter:
 * 0 Not Started -> 4 muted/empty segments (0 pts)
 * 1 Attempted   -> 1 secondary-accent segment (0 pts)
 * 2 Familiar    -> 2 secondary-accent segments (50 pts)
 * 3 Proficient  -> 3 secondary-accent segments (80 pts)
 * 4 Mastered    -> 4 secondary-accent segments + Crown badge (100 pts)
 */
export const Khan13MasteryMeter: React.FC<Khan13MasteryMeterProps> = ({
  level,
  needsReview = false,
  compact = false,
}) => {
  const filled = FILLED_SEGMENTS[level];
  const pts = MASTERY_POINTS_MAP[level];
  const label = MASTERY_LABELS[level];

  return (
    <div
      className={`flex flex-col items-end shrink-0 ${compact ? 'gap-0.5' : 'gap-1'}`}
      aria-label={`Mastery: ${label}, ${pts} points`}
    >
      <div className="flex items-center gap-1">
        {level === 'mastered' && (
          <span
            className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--accent-secondary)] text-[var(--accent-primary-text)] shadow-sm mr-0.5"
            title="Mastered — Crown earned!"
          >
            <Crown className="w-3 h-3" strokeWidth={2.5} />
          </span>
        )}
        <div className="flex items-center gap-[3px]" role="img" aria-hidden="true">
          {[0, 1, 2, 3].map((idx) => {
            const isFilled = idx < filled;
            return (
              <span
                key={idx}
                className={`block rounded-[2px] border transition-all duration-500 ${
                  compact ? 'w-3 h-2.5' : 'w-3.5 h-3'
                } ${
                  isFilled
                    ? 'bg-[var(--accent-secondary)] border-[var(--accent-secondary)]'
                    : 'bg-[var(--world-surface-soft)] border-[var(--world-border-strong)]/40'
                }`}
              />
            );
          })}
        </div>
      </div>
      <div className="flex items-center gap-1.5 text-[11px] leading-none whitespace-nowrap">
        <span
          className={`font-semibold ${
            level === 'mastered' || level === 'proficient' || level === 'familiar'
              ? 'text-[var(--accent-secondary)]'
              : level === 'attempted'
                ? 'text-[var(--world-text-muted)]'
                : 'text-[var(--world-text-soft)]'
          }`}
        >
          {label}
        </span>
        <span className="text-[var(--world-text-soft)] font-medium">· {pts} pts</span>
      </div>
      {needsReview && (
        <span className="text-[10px] font-semibold text-[var(--accent-brass)] bg-[var(--accent-brass-soft)] border border-[var(--accent-brass)]/40 rounded px-1.5 py-0.5 leading-none">
          Needs review
        </span>
      )}
    </div>
  );
};
