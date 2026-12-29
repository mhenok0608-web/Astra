import React from 'react';
import { Check, CircleDashed, Clock, X } from 'lucide-react';
import {
  ActivityRecord,
  EVIDENCE_STATUS_LABELS,
  EvidenceStatus,
  MatrixCategoryItem,
} from '../types/foundation';
import { isSubstantiatedCompletion } from '../engine/evidenceEngine';
import { hexToRgba, mixHex, pickReadableTextOn } from '../data/themePresets';

export type ActivityTileState = 'empty' | 'planned' | 'in_progress' | 'completed';

export interface ActivityTileProps {
  /** Base hex color (category color or active theme accent) */
  color: string;
  /** Visual state communicating completion alongside icons & labels (never color alone) */
  state: ActivityTileState;
  /** Intensity 0..4 used for heatmap scaling */
  intensity?: 0 | 1 | 2 | 3 | 4;
  /** Short readable top label (e.g. day number "14", short date, or matrix number "04") */
  topLabel?: string;
  /** Short readable bottom label (e.g. "45m", "2✓", "Plan") */
  bottomLabel?: string;
  /** Tooltip / screen reader description */
  ariaLabel: string;
  selected?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

/**
 * PART 5 — REUSABLE INTERACTIVE CUBIC ACTIVITY TILE
 * Used consistently across Journal, Calendar, and Analytics.
 * Combines tactile rounded square cubic depth with non-color-only state indicators (Check, Clock, Dashed Ring).
 */
export function ActivityTile({
  color,
  state,
  intensity = 2,
  topLabel,
  bottomLabel,
  ariaLabel,
  selected = false,
  size = 'md',
  onClick,
}: ActivityTileProps) {
  const sizeClass =
    size === 'sm'
      ? 'w-full aspect-square min-h-[34px] p-1 text-[10px]'
      : size === 'lg'
      ? 'w-full aspect-square min-h-[68px] p-2 text-xs'
      : 'w-full aspect-square min-h-[46px] p-1.5 text-[11px]';

  let style: React.CSSProperties = {};
  let textColor = 'var(--world-text)';

  if (state === 'completed') {
    const shadeMap: Record<number, string> = {
      1: mixHex(color, '#FFFDF9', 0.48),
      2: mixHex(color, '#FFFDF9', 0.24),
      3: color,
      4: mixHex(color, '#1E1424', 0.16),
    };
    const fill = shadeMap[Math.max(1, intensity)] ?? color;
    textColor = pickReadableTextOn(fill);
    style = {
      backgroundColor: fill,
      borderColor: mixHex(fill, '#1E1424', 0.18),
      color: textColor,
    };
  } else if (state === 'in_progress') {
    style = {
      backgroundColor: hexToRgba(color, 0.18),
      borderColor: color,
      color: 'var(--world-text)',
    };
  } else if (state === 'planned') {
    style = {
      backgroundColor: 'var(--world-surface-soft)',
      borderColor: hexToRgba(color, 0.7),
      borderStyle: 'dashed',
      color: 'var(--world-text-muted)',
    };
  } else {
    style = {
      backgroundColor: 'var(--world-surface-soft)',
      borderColor: 'var(--world-border)',
      color: 'var(--world-text-soft)',
    };
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={selected}
      title={ariaLabel}
      style={style}
      className={`activity-tile-cube relative border flex flex-col items-center justify-between select-none text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[var(--accent-primary)] ${sizeClass} ${
        selected ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--world-surface)] scale-[1.03] z-10' : ''
      }`}
    >
      <div className="w-full flex items-center justify-between gap-0.5 leading-none">
        {topLabel ? (
          <span className="font-mono tabular-nums font-medium truncate">{topLabel}</span>
        ) : (
          <span />
        )}
        {state === 'completed' && (
          <Check className="w-2.5 h-2.5 shrink-0 opacity-90" aria-hidden="true" />
        )}
        {state === 'in_progress' && (
          <Clock className="w-2.5 h-2.5 shrink-0" style={{ color }} aria-hidden="true" />
        )}
        {state === 'planned' && (
          <CircleDashed className="w-2.5 h-2.5 shrink-0" style={{ color }} aria-hidden="true" />
        )}
      </div>

      {bottomLabel && (
        <span className="font-mono tabular-nums text-[9px] leading-tight truncate w-full text-left opacity-90">
          {bottomLabel}
        </span>
      )}
    </button>
  );
}

/**
 * Reusable inspector drawer revealed when an ActivityTile is selected in Journal, Calendar, or Analytics.
 */
export function ActivityTileDetailDrawer({
  heading,
  subtitle,
  records,
  categories,
  onClose,
  onStatusChange,
  extraContent,
}: {
  heading: string;
  subtitle: string;
  records: ActivityRecord[];
  categories: MatrixCategoryItem[];
  onClose: () => void;
  onStatusChange?: (activityId: string, nextStatus: EvidenceStatus) => void;
  extraContent?: React.ReactNode;
}) {
  const catLookup = new Map(categories.map((c) => [c.id, c]));
  const completedMinutes = records
    .filter((r) => isSubstantiatedCompletion(r.status))
    .reduce((s, r) => s + (r.durationMinutes ?? 0), 0);
  const completedCount = records.filter((r) => isSubstantiatedCompletion(r.status)).length;
  const plannedCount = records.filter((r) => r.status === 'planned').length;

  return (
    <div className="world-inset p-4 sm:p-5 space-y-3.5 animate-in fade-in duration-150">
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--world-border)]">
        <div className="space-y-0.5">
          <div className="font-serif-display text-base font-semibold world-text">{heading}</div>
          <div className="text-xs world-text-muted">
            {subtitle} ·{' '}
            <span className="font-mono tabular-nums">
              {completedMinutes > 0 ? `${completedMinutes} min verified` : '0 min verified'}
            </span>{' '}
            · {completedCount} completed · {plannedCount} planned
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg world-btn-soft"
          aria-label="Close activity tile details"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {extraContent}

      {records.length === 0 ? (
        <div className="text-xs world-text-soft py-3">
          No recorded activities on this tile yet. Planned and completed entries automatically
          appear here once logged.
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {records.map((rec) => {
            const cat = catLookup.get(rec.categoryId);
            const done = isSubstantiatedCompletion(rec.status);
            return (
              <div
                key={rec.id}
                className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{
                        backgroundColor: done ? cat?.color ?? '#8168A8' : 'transparent',
                        border: `1.5px solid ${cat?.color ?? '#8168A8'}`,
                      }}
                    />
                    <span className="font-medium world-text truncate">{rec.title}</span>
                  </div>
                  <div className="world-text-muted flex flex-wrap items-center gap-1.5">
                    <span>{cat?.shortLabel ?? rec.categoryId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{rec.activityDate}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className="font-medium"
                      style={{ color: done ? 'var(--accent-sage)' : 'var(--accent-earth)' }}
                    >
                      {EVIDENCE_STATUS_LABELS[rec.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.evidence.length} evidence item(s)</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono tabular-nums world-text-muted">
                    {rec.durationMinutes ? `${rec.durationMinutes} min` : 'No duration'}
                  </span>
                  {onStatusChange && !done && (
                    <button
                      type="button"
                      onClick={() => onStatusChange(rec.id, 'completed')}
                      className="px-2.5 py-1 text-[11px] font-medium rounded-lg world-btn-soft hover:border-[var(--accent-sage)]"
                    >
                      Mark Completed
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
}
