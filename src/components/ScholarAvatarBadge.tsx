import React from 'react';
import { ScholarAvatarId } from '../types/foundation';
import { SCHOLAR_AVATARS } from '../data/navigationConfig';

/**
 * Reusable scholarly avatar emblem rendered in Top Navigation and Profile / Avatar Studio.
 * Uses theme-reactive CSS variables for consistent aesthetic coordination.
 */
export function ScholarAvatarBadge({
  avatarId = 'astronomer',
  size = 'md',
}: {
  avatarId?: ScholarAvatarId;
  size?: 'sm' | 'md' | 'lg';
}) {
  const option = SCHOLAR_AVATARS.find((a) => a.id === avatarId) ?? SCHOLAR_AVATARS[0];
  const dims =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-16 h-16' : 'w-10 h-10';

  return (
    <span
      className={`${dims} rounded-full inline-flex items-center justify-center shrink-0 border border-[var(--world-border-strong)] relative overflow-hidden`}
      style={{
        background: `radial-gradient(circle at 30% 25%, var(--world-surface) 0%, var(--world-surface-soft) 100%)`,
        color: option.accentVar,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="w-[74%] h-[74%]">
        {avatarId === 'astronomer' && (
          <>
            <circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <ellipse
              cx="20"
              cy="20"
              rx="15"
              ry="5.5"
              transform="rotate(-26 20 20)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              opacity="0.75"
            />
            <circle cx="20" cy="20" r="3.8" fill="currentColor" />
            <circle cx="31" cy="13" r="2.1" fill="var(--accent-earth)" />
          </>
        )}
        {avatarId === 'botanist' && (
          <>
            <path
              d="M20 33V15M20 23C13 23 9 17 10 10C17 10 21 15 20 23ZM20 20C27 19 31 14 30 8C24 8 20 13 20 20Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="33" r="2" fill="currentColor" />
          </>
        )}
        {avatarId === 'scribe' && (
          <>
            <path
              d="M29 9C22 10 15 17 12 29L15 31C23 26 29 19 30 11L29 9Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M12 29L9 32M17 22L24 15"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        )}
        {avatarId === 'architect' && (
          <>
            <polygon
              points="20,7 32,14 32,26 20,33 8,26 8,14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M20 7V33M8 14L32 26M32 14L8 26"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.6"
            />
            <circle cx="20" cy="20" r="3" fill="currentColor" />
          </>
        )}
        {avatarId === 'navigator' && (
          <>
            <circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <polygon
              points="20,9 23.5,19 20,31 16.5,21"
              fill="currentColor"
              opacity="0.88"
            />
            <circle cx="20" cy="20" r="2.2" fill="var(--world-surface)" />
          </>
        )}
        {avatarId === 'alchemist' && (
          <>
            <path
              d="M16 9H24M18 9V16L10.5 29C9.8 30.2 10.6 31.8 12 31.8H28C29.4 31.8 30.2 30.2 29.5 29L22 16V9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M13.5 25H26.5"
              stroke="currentColor"
              strokeWidth="1.4"
              opacity="0.7"
            />
            <circle cx="18" cy="28" r="1.5" fill="currentColor" />
            <circle cx="22.5" cy="27.5" r="1.2" fill="var(--accent-earth)" />
          </>
        )}
      </svg>
    </span>
  );
}
