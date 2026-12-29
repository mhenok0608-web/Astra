import React, { useState } from 'react';

export type WorldEnvironment =
  | 'home'
  | 'exploration'
  | 'laboratory'
  | 'scholar'
  | 'essay'
  | 'journals';

export const ENVIRONMENT_ASSETS: Record<
  WorldEnvironment,
  {
    imageUrl: string;
    imageAlt: string;
    bgClass: string;
    accentColorVar: string;
    accentTextClass: string;
    fallbackGradient: string;
    label: string;
  }
> = {
  home: {
    imageUrl: '/src/assets/images/env_home_celestial_hub_1796248859278.jpg',
    imageAlt: 'Celestial observatory terrace surrounded by lavender clouds and golden stars',
    bgClass: 'env-bg-home',
    accentColorVar: 'var(--accent-lavender)',
    accentTextClass: 'text-[#6E56A8] dark:text-[#C4B5FD]',
    fallbackGradient: 'from-[#1C1B3A] via-[#2B2452] to-[#131830]',
    label: 'Celestial Home Hub',
  },
  exploration: {
    imageUrl: '/src/assets/images/deep_space_nebula_survey_1796246167244.jpg',
    imageAlt: 'Deep-space astronomical survey of spiral galaxies and stars',
    bgClass: 'env-bg-exploration',
    accentColorVar: 'var(--accent-sky)',
    accentTextClass: 'text-[#346E9E] dark:text-[#8CC6F2]',
    fallbackGradient: 'from-[#0D1A30] via-[#17284A] to-[#0B1224]',
    label: 'Astronomical Observatory',
  },
  laboratory: {
    imageUrl: '/src/assets/images/env_brass_laboratory_study_1796248861262.jpg',
    imageAlt: 'Scientific discovery laboratory with brass armillary sphere, astrolabe, and light prisms',
    bgClass: 'env-bg-laboratory',
    accentColorVar: 'var(--accent-brass)',
    accentTextClass: 'text-[#9A6B26] dark:text-[#E5B869]',
    fallbackGradient: 'from-[#221A14] via-[#2E221A] to-[#121629]',
    label: 'Brass Discovery Laboratory',
  },
  scholar: {
    imageUrl: '/src/assets/images/env_scholar_academy_hall_1796248858549.jpg',
    imageAlt: 'Sun-dappled collegiate study hall with tall arched windows, brass globe, and books',
    bgClass: 'env-bg-scholar',
    accentColorVar: 'var(--accent-sky)',
    accentTextClass: 'text-[#3F6E9C] dark:text-[#9BC7F0]',
    fallbackGradient: 'from-[#19233C] via-[#242C4A] to-[#141A30]',
    label: 'Global Scholar Academy',
  },
  essay: {
    imageUrl: '/src/assets/images/env_essay_writing_sanctuary_1796248859690.jpg',
    imageAlt: 'Quiet moonlit writing desk with brass fountain pen, warm paper, and dusty rose teacup',
    bgClass: 'env-bg-essay',
    accentColorVar: 'var(--accent-rose)',
    accentTextClass: 'text-[#A2526B] dark:text-[#E5A5B7]',
    fallbackGradient: 'from-[#281826] via-[#342032] to-[#141528]',
    label: 'Quiet Writing Sanctuary',
  },
  journals: {
    imageUrl: '/src/assets/images/env_journals_botanical_library_1796248863496.jpg',
    imageAlt: 'Botanical conservatory library with sage-green shelves, warm books, and celestial maps',
    bgClass: 'env-bg-journals',
    accentColorVar: 'var(--accent-sage)',
    accentTextClass: 'text-[#3E6D56] dark:text-[#8EC4A8]',
    fallbackGradient: 'from-[#162620] via-[#1F342C] to-[#111928]',
    label: 'Botanical Library & Notebooks',
  },
};

/**
 * Four-point celestial star ornament — delicate, tasteful detail (Part 5)
 */
export function StarSparkle({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
    </svg>
  );
}

/**
 * STAGE 5.4.6 — Purposeful, lightweight subject-identifying educational doodles (m01..m19).
 * Each illustration identifies a specific academic or discovery subject (never random decoration).
 */
export function SubjectDoodleIcon({
  subjectId,
  className = 'w-4 h-4',
}: {
  subjectId?: string;
  className?: string;
}) {
  const strokeProps = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.7',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (subjectId) {
    case 'm01': // My 12 Learning Hours — 12-hour dial arc
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
          <path d="M12 3v1.5M21 12h-1.5M12 21v-1.5M3 12h1.5" />
        </svg>
      );
    case 'm02': // Mathematics Mastery — coordinate axes & parabola
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M4 19h16M5 20V4" />
          <path d="M7 16 Q12 3 18 14" />
          <circle cx="12.5" cy="9.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'm03': // English Language & Literature — open book
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M3 6.5C6 5.5 9.5 6 12 8c2.5-2 6-2.5 9-1.5v11.5c-3-1-6.5-.5-9 1.5-2.5-2-6-2.5-9-1.5V6.5z" />
          <path d="M12 8v11.5" />
        </svg>
      );
    case 'm04': // SAT Practice — timed grid & checkmark
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M8 9h8M8 13h4" />
          <path d="M14 16l1.5 1.5L18.5 14" />
        </svg>
      );
    case 'm05': // IELTS & DET Preparation — speech waveform + globe
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M4 10a7 7 0 0 1 14 0c0 3.5-2.5 6.2-6 6.8L8 20v-3.5A6.9 6.9 0 0 1 4 10z" />
          <path d="M8 10h.01M11 8.5v3M14 9.5v1" />
        </svg>
      );
    case 'm06': // Essay Improvement — fountain pen nib
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M12 3l6 7-3 10H9L6 10l6-7z" />
          <path d="M12 3v9" />
          <circle cx="12" cy="13" r="1.4" />
        </svg>
      );
    case 'm07': // Project Development — blueprint cube
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
          <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
        </svg>
      );
    case 'm08': // Business Academy — rising growth curve & ledger bar
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M4 19h16" />
          <path d="M6 15l4-4 3 3 5-7" />
          <path d="M14 7h4v4" />
        </svg>
      );
    case 'm09': // University Research — classical collegiate arch & pillars
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M3 9l9-5 9 5H3z" />
          <path d="M6 9v9M10 9v9M14 9v9M18 9v9M4 18h16" />
        </svg>
      );
    case 'm10': // Scholarship & Financial Aid — crest shield & ribbon
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
          <path d="M9.5 11.5l1.8 1.8 3.5-3.8" />
        </svg>
      );
    case 'm11': // Recommendation & Comparison Notes — overlapping comparison circles
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <circle cx="9.5" cy="12" r="5.5" />
          <circle cx="14.5" cy="12" r="5.5" />
        </svg>
      );
    case 'm12': // Textbook & Curriculum — stacked volumes
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <rect x="4" y="5" width="16" height="4" rx="1" />
          <rect x="5" y="10" width="14" height="4" rx="1" />
          <rect x="4" y="15" width="16" height="4" rx="1" />
        </svg>
      );
    case 'm13': // Deep Focus Session — chronometer ring
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <circle cx="12" cy="13" r="7.5" />
          <path d="M9.5 3h5M12 3v2.5M12 13l3-3" />
        </svg>
      );
    case 'm14': // Extracurricular Activities — leadership constellation network
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <circle cx="12" cy="6" r="2.2" />
          <circle cx="6" cy="17" r="2.2" />
          <circle cx="18" cy="17" r="2.2" />
          <path d="M10.7 7.8L7.3 15.2M13.3 7.8l3.4 7.4M8.2 17h7.6" />
        </svg>
      );
    case 'm15': // Earth Hub Observatory — meridian terrestrial globe
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <circle cx="12" cy="12" r="8.5" />
          <ellipse cx="12" cy="12" rx="4" ry="8.5" />
          <path d="M4 12h16" />
        </svg>
      );
    case 'm16': // Deep Space Finder — ringed planet
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <circle cx="12" cy="12" r="5" />
          <ellipse cx="12" cy="12" rx="10" ry="3.2" transform="rotate(-22 12 12)" />
        </svg>
      );
    case 'm17': // Laboratory Research — Erlenmeyer flask
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M9 3h6M10 3v5.5L5.2 17.5A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-3L14 8.5V3" />
          <path d="M7.5 15.5h9" />
        </svg>
      );
    case 'm18': // Completed Quests & Challenges — summit flag
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M4 19l6-10 4 6 3-4 3 8H4z" />
          <path d="M10 9V4l4 1.5L10 7" />
        </svg>
      );
    case 'm19': // Personal Reflection & Journal — crescent moon & notebook line
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...strokeProps}>
          <path d="M16.5 14.8A6.5 6.5 0 0 1 9.2 7.5a6.5 6.5 0 1 0 7.3 7.3z" />
          <path d="M16 5.5v3M14.5 7h3" />
        </svg>
      );
    default:
      return <StarSparkle className={className} />;
  }
}

/**
 * Delicate hairline divider with a centered brass star diamond
 */
export function CelestialDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div
        className="h-px flex-1 opacity-35"
        style={{ background: 'linear-gradient(to right, transparent, var(--accent-primary), transparent)' }}
      />
      <StarSparkle className="w-2.5 h-2.5 shrink-0 text-[var(--accent-primary)] opacity-75" />
      <div
        className="h-px flex-1 opacity-35"
        style={{ background: 'linear-gradient(to left, transparent, var(--accent-primary), transparent)' }}
      />
    </div>
  );
}

/**
 * Coordinated atmospheric hero header banner for each environment.
 * Keeps artwork strictly framed inside the hero banner with a measured dark contrast scrim
 * so foreground typography is effortlessly legible and body text below stays crisp.
 */
interface EnvironmentHeroProps {
  environment: WorldEnvironment;
  kicker: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
  metaLine?: React.ReactNode;
  compact?: boolean;
}

export function EnvironmentHero({
  environment,
  kicker,
  title,
  description,
  actions,
  metaLine,
  compact = false,
}: EnvironmentHeroProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const env = ENVIRONMENT_ASSETS[environment];

  return (
    <section
      className="relative overflow-hidden rounded-2xl border shadow-[0_18px_42px_-24px_rgba(17,15,34,0.48)]"
      style={{ borderColor: 'var(--world-border-strong)' }}
    >
      {/* Layered Illustrated Atmosphere Backdrop */}
      <div className={`absolute inset-0 bg-gradient-to-br ${env.fallbackGradient}`}>
        {!imgFailed && (
          <img
            src={env.imageUrl}
            alt={env.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-85 dark:opacity-75"
          />
        )}
        {/* Measured Contrast Scrim — guarantees WCAG AA >= 4.5:1 text legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#1A1324]/90 via-[#1E172C]/76 to-[#1E172C]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1A1324]/82 via-transparent to-[#1A1324]/25" />
      </div>

      {/* Subtle Animated Orbital Arc Filigree */}
      <svg
        viewBox="0 0 600 220"
        className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-30 text-[#F4D9C8]"
        aria-hidden="true"
      >
        <circle
          cx="480"
          cy="40"
          r="145"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.7"
          strokeDasharray="3 6"
          className="cosmos-orbit-slow"
        />
        <circle cx="480" cy="40" r="95" fill="none" stroke="currentColor" strokeWidth="0.5" />
        <circle cx="385" cy="90" r="2.2" fill="currentColor" className="star-twinkle" />
        <circle cx="520" cy="148" r="1.8" fill="currentColor" className="star-twinkle-slow" />
      </svg>

      {/* Foreground Copy & Actions */}
      <div
        className={`relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5 ${
          compact ? 'px-6 py-6 sm:px-7 sm:py-7' : 'px-6 py-7 sm:px-8 sm:py-9'
        }`}
      >
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F1CFD6]">
            <StarSparkle className="w-3 h-3 shrink-0" />
            <span>{kicker}</span>
          </div>
          <h1
            className={`font-serif-display font-semibold tracking-tight text-[#FAF6EE] ${
              compact ? 'text-2xl sm:text-[1.7rem]' : 'text-2xl sm:text-3xl lg:text-[2.15rem]'
            } leading-tight`}
          >
            {title}
          </h1>
          <p className="text-sm text-[#E5DCEB] leading-relaxed">{description}</p>
          {metaLine && (
            <div className="pt-1 text-xs font-mono tabular-nums text-[#D5C9DF]">{metaLine}</div>
          )}
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </section>
  );
}

/**
 * Refined Illustrated Empty State (Part 4) — truthful Stage 0 honesty with gentle astronomical charm
 */
export function EmptySanctuary({
  title,
  description,
  actionLabel,
  onAction,
  doodleId,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  doodleId?: string;
}) {
  return (
    <div className="py-9 px-6 text-center rounded-2xl border border-dashed border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] space-y-3">
      <div className="mx-auto w-11 h-11 rounded-2xl bg-[var(--accent-primary-soft)] border border-[var(--world-border-strong)] flex items-center justify-center text-[var(--accent-primary)]">
        <SubjectDoodleIcon subjectId={doodleId} className="w-5 h-5" />
      </div>
      <div className="text-sm font-medium world-text">{title}</div>
      <p className="text-xs world-text-muted max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onAction}
            className="world-btn-primary px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * STAGE 4 — ENVIRONMENT-SPECIFIC ANIMATED ATMOSPHERE BACKDROP
 * Tailored, lightweight GPU-composited ambience for Exploration, Laboratory,
 * Scholar / College, Essay Studio (calm & distraction-free), Journals, and Home Hub.
 * Respects prefers-reduced-motion and stays unobtrusively behind content (z-0).
 */
export function AtmosphereBackdrop({ environment }: { environment: WorldEnvironment }) {
  const strokeClass =
    environment === 'laboratory'
      ? 'text-[#B07E35]/18 dark:text-[#E2B463]/14'
      : environment === 'essay'
      ? 'text-[#B4637A]/13 dark:text-[#E19CB0]/11'
      : environment === 'journals'
      ? 'text-[#4B7A63]/17 dark:text-[#8CC2A5]/13'
      : environment === 'exploration'
      ? 'text-[#3F7CAE]/20 dark:text-[#85BCEB]/16'
      : 'text-[#7C63B5]/16 dark:text-[#C4B5FD]/13';

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* EXPLORATION: Twinkling starfield, drifting celestial particles & slow planetary orbit */}
      {environment === 'exploration' && (
        <>
          <svg
            viewBox="0 0 960 540"
            className={`absolute -top-10 -right-16 w-[760px] max-w-[95vw] h-auto ${strokeClass}`}
          >
            <g className="cosmos-orbit-slow">
              <circle cx="660" cy="175" r="235" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="5 9" />
              <circle cx="660" cy="175" r="165" fill="none" stroke="currentColor" strokeWidth="0.6" />
              <circle cx="895" cy="175" r="4" fill="currentColor" opacity="0.65" />
              <circle cx="543" cy="58" r="3" fill="currentColor" opacity="0.55" />
            </g>
            <circle cx="660" cy="175" r="26" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.45" />
            <g className="cosmos-particle-drift">
              <circle cx="370" cy="110" r="2.2" fill="currentColor" className="star-twinkle" />
              <circle cx="485" cy="240" r="1.8" fill="currentColor" className="star-twinkle-slow" />
              <circle cx="780" cy="82" r="2.6" fill="currentColor" className="star-twinkle" />
            </g>
            <g className="cosmos-particle-drift-alt">
              <circle cx="290" cy="295" r="1.8" fill="currentColor" className="star-twinkle-slow" />
              <circle cx="575" cy="360" r="2.3" fill="currentColor" className="star-twinkle" />
              <circle cx="845" cy="320" r="1.9" fill="currentColor" className="star-twinkle-slow" />
            </g>
          </svg>
          <svg
            viewBox="0 0 400 300"
            className={`hidden md:block absolute bottom-6 left-4 w-[320px] h-auto ${strokeClass} opacity-70`}
          >
            <path d="M30 220 L115 160 L205 185 L295 105 L360 135" fill="none" stroke="currentColor" strokeWidth="0.7" />
            <circle cx="30" cy="220" r="2.2" fill="currentColor" className="star-twinkle" />
            <circle cx="115" cy="160" r="2" fill="currentColor" className="star-twinkle-slow" />
            <circle cx="205" cy="185" r="2.4" fill="currentColor" className="star-twinkle" />
            <circle cx="295" cy="105" r="2.2" fill="currentColor" className="star-twinkle-slow" />
          </svg>
        </>
      )}

      {/* LABORATORY: Calibrated brass reticle, rotating astrolabe rings & optical glow indicators */}
      {environment === 'laboratory' && (
        <svg
          viewBox="0 0 920 520"
          className={`absolute -top-12 -right-20 w-[720px] max-w-[92vw] h-auto ${strokeClass}`}
        >
          <g className="lab-reticle-spin">
            <circle cx="640" cy="165" r="210" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 10" />
            <circle cx="640" cy="165" r="142" fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="16 8" />
            <line x1="640" y1="15" x2="640" y2="315" stroke="currentColor" strokeWidth="0.45" opacity="0.5" />
            <line x1="490" y1="165" x2="790" y2="165" stroke="currentColor" strokeWidth="0.45" opacity="0.5" />
          </g>
          <g className="lab-indicator-glow">
            <circle cx="640" cy="165" r="46" fill="none" stroke="currentColor" strokeWidth="1.1" />
            <circle cx="460" cy="260" r="8" fill="none" stroke="currentColor" strokeWidth="0.9" />
            <circle cx="460" cy="260" r="2.5" fill="currentColor" />
            <circle cx="775" cy="310" r="6" fill="none" stroke="currentColor" strokeWidth="0.8" />
          </g>
          <path
            d="M360 320 Q430 285 500 320 T640 320 T780 320"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
            opacity="0.55"
            className="scholar-float-gentle"
          />
        </svg>
      )}

      {/* SCHOLAR / COLLEGE: Gentle academic arches & floating geometric compass motifs */}
      {environment === 'scholar' && (
        <svg
          viewBox="0 0 900 500"
          className={`absolute -top-10 -right-20 w-[700px] max-w-[90vw] h-auto ${strokeClass}`}
        >
          <g className="scholar-float-gentle">
            <path d="M510 380 V180 A130 130 0 0 1 770 180 V380" fill="none" stroke="currentColor" strokeWidth="0.8" />
            <path d="M548 380 V185 A92 92 0 0 1 732 185 V380" fill="none" stroke="currentColor" strokeWidth="0.6" strokeDasharray="4 7" />
            <polygon points="640,96 649,122 675,131 649,140 640,166 631,140 605,131 631,122" fill="none" stroke="currentColor" strokeWidth="0.7" />
          </g>
          <circle cx="420" cy="155" r="2.2" fill="currentColor" className="star-twinkle-slow" />
          <circle cx="795" cy="120" r="2.4" fill="currentColor" className="star-twinkle" />
        </svg>
      )}

      {/* ESSAY STUDIO: Ultra-calm, distraction-free breathing crescent glow */}
      {environment === 'essay' && (
        <svg
          viewBox="0 0 900 500"
          className={`absolute -top-8 -right-24 w-[620px] max-w-[85vw] h-auto ${strokeClass}`}
        >
          <g className="essay-calm-breath">
            <circle cx="660" cy="145" r="185" fill="none" stroke="currentColor" strokeWidth="0.7" />
            <circle cx="695" cy="135" r="145" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.7" />
          </g>
        </svg>
      )}

      {/* JOURNALS & LIBRARY: Botanical conservatory curved lines with whisper-soft sway */}
      {environment === 'journals' && (
        <svg
          viewBox="0 0 900 500"
          className={`absolute -top-10 -right-20 w-[680px] max-w-[90vw] h-auto ${strokeClass}`}
        >
          <g className="botanical-sway">
            <path d="M520 390 Q590 250 740 120" fill="none" stroke="currentColor" strokeWidth="0.9" />
            <path d="M585 280 Q645 255 685 275 Q635 305 585 280 Z" fill="none" stroke="currentColor" strokeWidth="0.7" />
            <path d="M645 215 Q690 175 735 190 Q695 225 645 215 Z" fill="none" stroke="currentColor" strokeWidth="0.7" />
            <path d="M615 245 Q570 205 585 160 Q630 195 615 245 Z" fill="none" stroke="currentColor" strokeWidth="0.7" />
          </g>
          <circle cx="465" cy="145" r="2.2" fill="currentColor" className="star-twinkle-slow" />
          <circle cx="775" cy="240" r="2" fill="currentColor" className="star-twinkle" />
        </svg>
      )}

      {/* HOME HUB: Gentle celestial constellation + twin-world orbital harmony */}
      {environment === 'home' && (
        <svg
          viewBox="0 0 900 500"
          className={`absolute -top-12 -right-24 w-[680px] max-w-[92vw] h-auto ${strokeClass}`}
        >
          <circle cx="620" cy="140" r="240" fill="none" stroke="currentColor" strokeWidth="0.8" />
          <circle
            cx="620"
            cy="140"
            r="170"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeDasharray="4 8"
            className="cosmos-orbit-slow"
          />
          <g className="cosmos-particle-drift">
            <path
              d="M420 220 L510 155 L615 190 L705 110 L790 145"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
            />
            <circle cx="420" cy="220" r="2.5" fill="currentColor" className="star-twinkle" />
            <circle cx="510" cy="155" r="2" fill="currentColor" className="star-twinkle-slow" />
            <circle cx="615" cy="190" r="2.5" fill="currentColor" className="star-twinkle" />
            <circle cx="705" cy="110" r="2" fill="currentColor" className="star-twinkle-slow" />
            <circle cx="790" cy="145" r="2.2" fill="currentColor" className="star-twinkle" />
          </g>
        </svg>
      )}
    </div>
  );
}
