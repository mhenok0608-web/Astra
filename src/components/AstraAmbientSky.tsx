import React from 'react';

const STARS = [
  { top: '7%', left: '9%', size: 2, color: 'rgba(241, 207, 214, 0.85)', delay: '0s', duration: '4.2s' },
  { top: '14%', left: '28%', size: 1.5, color: 'rgba(216, 199, 250, 0.78)', delay: '1.1s', duration: '5.1s' },
  { top: '9%', left: '54%', size: 2, color: 'rgba(255, 244, 230, 0.82)', delay: '2.0s', duration: '4.8s' },
  { top: '18%', left: '78%', size: 1.5, color: 'rgba(241, 207, 214, 0.75)', delay: '0.7s', duration: '5.4s' },
  { top: '11%', left: '91%', size: 2, color: 'rgba(184, 162, 238, 0.85)', delay: '2.6s', duration: '4.5s' },
  { top: '31%', left: '16%', size: 1.5, color: 'rgba(169, 209, 238, 0.7)', delay: '1.5s', duration: '5.8s' },
  { top: '28%', left: '66%', size: 1.5, color: 'rgba(216, 199, 250, 0.75)', delay: '0.4s', duration: '4.9s' },
  { top: '42%', left: '88%', size: 2, color: 'rgba(245, 211, 147, 0.72)', delay: '1.9s', duration: '5.2s' },
  { top: '53%', left: '6%', size: 1.5, color: 'rgba(241, 207, 214, 0.7)', delay: '2.4s', duration: '4.7s' },
  { top: '61%', left: '38%', size: 1.5, color: 'rgba(184, 162, 238, 0.65)', delay: '0.9s', duration: '5.6s' },
  { top: '68%', left: '74%', size: 2, color: 'rgba(216, 199, 250, 0.72)', delay: '1.4s', duration: '4.6s' },
  { top: '82%', left: '22%', size: 2, color: 'rgba(241, 207, 214, 0.65)', delay: '2.8s', duration: '5.3s' },
  { top: '86%', left: '58%', size: 1.5, color: 'rgba(169, 209, 238, 0.68)', delay: '0.2s', duration: '5.0s' },
  { top: '79%', left: '92%', size: 1.5, color: 'rgba(255, 244, 230, 0.68)', delay: '1.8s', duration: '4.4s' },
];

const GLOW_ORBS = [
  {
    top: '-12%',
    left: '26%',
    size: 320,
    background: 'radial-gradient(circle, rgba(184, 162, 238, 0.16) 0%, transparent 70%)',
    delay: '0s',
  },
  {
    bottom: '-14%',
    right: '14%',
    size: 300,
    background: 'radial-gradient(circle, rgba(223, 150, 168, 0.14) 0%, transparent 70%)',
    delay: '2.6s',
  },
  {
    top: '40%',
    left: '-8%',
    size: 240,
    background: 'radial-gradient(circle, rgba(139, 183, 222, 0.10) 0%, transparent 72%)',
    delay: '4.2s',
  },
];

/**
 * Pure CSS ambient starlight & soft glowing particle backdrop shared across
 * Astra's study room, sidebar, checklist, and floating popover.
 */
export function AstraAmbientSky({ compact = false }: { compact?: boolean }) {
  const stars = compact ? STARS.slice(0, 7) : STARS;
  const orbs = compact ? GLOW_ORBS.slice(0, 2) : GLOW_ORBS;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Ambient Lavender & Dusty-Pink Nebula Glows */}
      {orbs.map((orb, idx) => (
        <div
          key={idx}
          className="absolute rounded-full astra-particle-float"
          style={{
            top: orb.top,
            bottom: orb.bottom,
            left: orb.left,
            right: orb.right,
            width: compact ? orb.size * 0.65 : orb.size,
            height: compact ? orb.size * 0.65 : orb.size,
            background: orb.background,
            animationDelay: orb.delay,
          }}
        />
      ))}

      {/* Delicate Twinkling Stars */}
      {stars.map((star, idx) => (
        <span
          key={idx}
          className="absolute rounded-full astra-star-dot"
          style={{
            top: star.top,
            left: star.left,
            width: star.size,
            height: star.size,
            backgroundColor: star.color,
            boxShadow: `0 0 ${star.size * 3.5}px ${star.color}`,
            animationDelay: star.delay,
            animationDuration: star.duration,
          }}
        />
      ))}

      {/* Soft Floating 4-Point Sparkle Accents */}
      {!compact && (
        <>
          <svg
            viewBox="0 0 24 24"
            className="absolute top-[16%] right-[19%] w-3.5 h-3.5 text-[#F1CFD6]/55 astra-star-dot"
            style={{ animationDelay: '0.9s', animationDuration: '5.2s' }}
          >
            <path
              fill="currentColor"
              d="M12 2L13.9 9.1L21 11L13.9 12.9L12 20L10.1 12.9L3 11L10.1 9.1L12 2Z"
            />
          </svg>
          <svg
            viewBox="0 0 24 24"
            className="absolute bottom-[24%] left-[29%] w-3 h-3 text-[#CBB8F4]/50 astra-star-dot"
            style={{ animationDelay: '2.1s', animationDuration: '6s' }}
          >
            <path
              fill="currentColor"
              d="M12 2L13.9 9.1L21 11L13.9 12.9L12 20L10.1 12.9L3 11L10.1 9.1L12 2Z"
            />
          </svg>
        </>
      )}
    </div>
  );
}
