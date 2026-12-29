import React, { useState } from 'react';
import {
  AVATAR_CHARACTER_IDENTITY,
  AVATAR_EXPRESSION_LABELS,
  AvatarExpression,
} from '../data/avatarCharacterConfig';
import { StarSparkle } from './DesignSystem';

export type AvatarStageSize =
  | 'compact'
  | 'header'
  | 'dock-sm'
  | 'dock'
  | 'dock-md'
  | 'dock-lg'
  | 'card'
  | 'hero';

/**
 * Circular animated anime-library portrait stage for Astra.
 *
 * Key fitting guarantees:
 * - Preserves full 1:1 original artwork proportions with `object-contain` (never zoomed/cropped).
 * - Masks only the outer circular frame border, keeping hair, moon clip, face, ribbon, and hands visible.
 * - Reserves space for orbital rings, voice ripples, and ambient glow INSIDE the component's own box
 *   (no negative inset overflow), so it never clips against containers or triggers horizontal scrolling.
 * - Uses container-query (`cqw`) + viewport-height (`svh`) responsive constraints so resizing the
 *   sidebar, browser window, or mobile viewport automatically keeps Astra cleanly proportioned.
 */
export function AvatarCharacterStage({
  expression = 'idle',
  size = 'dock',
  showExpressionCaption = false,
  enableFloat,
  className = '',
}: {
  expression?: AvatarExpression;
  size?: AvatarStageSize;
  showExpressionCaption?: boolean;
  enableFloat?: boolean;
  className?: string;
}) {
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const portraitSrc =
    AVATAR_CHARACTER_IDENTITY.assets[expression] ?? AVATAR_CHARACTER_IDENTITY.assets.idle;
  const imgFailed = Boolean(failedSrcs[portraitSrc]);

  const shouldFloat =
    enableFloat ??
    (size === 'hero' ||
      size === 'dock' ||
      size === 'dock-sm' ||
      size === 'dock-md' ||
      size === 'dock-lg');

  const isHero = size === 'hero';
  const isCard = size === 'card' || size === 'dock-lg';
  const isLarge = isHero || isCard;
  const showOrbit = size !== 'compact';
  const showDualOrbit = isHero;

  // Outer reserved box (includes halo + orbital rings inside bounds so ZERO overflow happens)
  const outerBoxClass =
    size === 'compact'
      ? 'w-9 h-9 p-0.5'
      : size === 'header'
      ? 'w-11 h-11 sm:w-12 sm:h-12 p-1'
      : size === 'dock-sm'
      ? 'w-[50px] h-[50px] sm:w-[54px] sm:h-[54px] p-1.5'
      : size === 'dock-md'
      ? 'w-[70px] h-[70px] sm:w-[78px] sm:h-[78px] p-2'
      : size === 'dock'
      ? 'w-[76px] h-[76px] sm:w-[86px] sm:h-[86px] p-2'
      : size === 'dock-lg'
      ? 'w-[86px] h-[86px] sm:w-[98px] sm:h-[98px] max-w-[24vw] max-h-[24vw] p-2.5'
      : size === 'card'
      ? 'w-[clamp(96px,22cqw,138px)] max-w-[min(138px,26svh,70vw)] aspect-square p-3'
      : 'w-[clamp(148px,28cqw,228px)] max-w-[min(228px,32svh,72vw)] aspect-square p-4 sm:p-5';

  // Inner halo/orbit insets stay strictly >= 0 inside the outer reserved box
  const orbitInsetClass = isHero
    ? 'inset-2 sm:inset-2.5'
    : isCard
    ? 'inset-1.5'
    : size === 'dock-sm' || size === 'header'
    ? 'inset-0.5'
    : 'inset-1';

  const secondaryOrbitInsetClass = isHero ? 'inset-3.5 sm:inset-4' : 'inset-2';

  const motionClass =
    expression === 'waving'
      ? 'avatar-stage-waving'
      : expression === 'thinking'
      ? 'avatar-stage-thinking'
      : expression === 'listening'
      ? 'avatar-stage-listening'
      : expression === 'speaking'
      ? 'avatar-stage-speaking'
      : expression === 'celebrating'
      ? 'avatar-stage-celebrating'
      : expression === 'happy' || expression === 'encouraging'
      ? 'avatar-stage-happy'
      : 'avatar-stage-idle';

  const isCelebrating = expression === 'celebrating' || expression === 'happy';
  const isSpeaking = expression === 'speaking';
  const isListening = expression === 'listening';
  const isThinking = expression === 'thinking';
  const isSpeakingOrListening = isSpeaking || isListening;

  const auraGradient = isSpeaking
    ? 'radial-gradient(circle, rgba(223,150,168,0.44) 0%, rgba(184,162,238,0.28) 50%, transparent 72%)'
    : isListening
    ? 'radial-gradient(circle, rgba(139,183,222,0.42) 0%, rgba(184,162,238,0.26) 52%, transparent 72%)'
    : isCelebrating
    ? 'radial-gradient(circle, rgba(245,201,158,0.38) 0%, rgba(223,150,168,0.30) 46%, rgba(184,162,238,0.20) 62%, transparent 75%)'
    : isThinking
    ? 'radial-gradient(circle, rgba(184,162,238,0.42) 0%, rgba(139,183,222,0.20) 52%, transparent 74%)'
    : 'radial-gradient(circle, rgba(184,162,238,0.36) 0%, rgba(223,150,168,0.20) 50%, transparent 72%)';

  const shadowStyle = isHero
    ? '0 14px 32px -12px rgba(8, 9, 24, 0.72), 0 0 22px -6px rgba(184, 162, 238, 0.36)'
    : isCard
    ? '0 10px 24px -10px rgba(8, 9, 24, 0.62), 0 0 18px -6px rgba(184, 162, 238, 0.28)'
    : '0 6px 16px -6px rgba(8, 9, 24, 0.56), 0 0 12px -4px rgba(184, 162, 238, 0.26)';

  return (
    <div
      className={`inline-flex flex-col items-center justify-center gap-1.5 max-w-full shrink-0 ${className}`}
    >
      <div
        className={`relative ${outerBoxClass} shrink-0 max-w-full select-none flex items-center justify-center overflow-visible ${
          shouldFloat ? 'astra-floating' : ''
        }`}
      >
        {/* Soft Glowing Circular Ambient Halo (contained inside outer box) */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full astra-aura-glow"
          style={{ background: auraGradient }}
          aria-hidden="true"
        />

        {/* Active Voice Speaking / Listening Concentric Ripples (contained neatly) */}
        {isSpeakingOrListening && size !== 'compact' && (
          <>
            <div
              className="pointer-events-none absolute inset-1 rounded-full border astra-voice-ring"
              style={{
                borderColor: isListening
                  ? 'rgba(139, 183, 222, 0.65)'
                  : 'rgba(223, 150, 168, 0.7)',
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-1 rounded-full border astra-voice-ring-delayed"
              style={{
                borderColor: isListening
                  ? 'rgba(184, 162, 238, 0.54)'
                  : 'rgba(184, 162, 238, 0.6)',
              }}
              aria-hidden="true"
            />
          </>
        )}

        {/* Outer Delicate Dotted Orbital Ring */}
        {showOrbit && (
          <div
            className={`pointer-events-none absolute ${orbitInsetClass} rounded-full border border-dotted ${
              isThinking || isSpeakingOrListening
                ? 'astra-dotted-orbit-active'
                : 'astra-dotted-orbit'
            }`}
            style={{
              borderWidth: isHero ? '1.5px' : '1px',
              borderColor: isListening
                ? 'rgba(139, 183, 222, 0.58)'
                : isSpeaking
                ? 'rgba(223, 150, 168, 0.62)'
                : 'rgba(184, 162, 238, 0.48)',
            }}
            aria-hidden="true"
          />
        )}

        {/* Secondary Counter-Rotating Dotted Inner Ring (Hero Portrait) */}
        {showDualOrbit && (
          <div
            className={`pointer-events-none absolute ${secondaryOrbitInsetClass} rounded-full border border-dashed astra-dotted-orbit-reverse`}
            style={{
              borderWidth: '1px',
              borderColor: 'rgba(223, 150, 168, 0.34)',
            }}
            aria-hidden="true"
          />
        )}

        {/* Soft Floating Starlight Motes Around Hero / Card Portraits */}
        {isLarge && (
          <>
            <span
              className="pointer-events-none absolute top-[12%] left-[14%] w-1.5 h-1.5 rounded-full astra-mote"
              style={{ backgroundColor: 'rgba(241, 207, 214, 0.85)', animationDelay: '0s' }}
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute bottom-[14%] right-[12%] w-1.5 h-1.5 rounded-full astra-mote"
              style={{ backgroundColor: 'rgba(184, 162, 238, 0.88)', animationDelay: '1.6s' }}
              aria-hidden="true"
            />
            {isHero && (
              <span
                className="pointer-events-none absolute top-[24%] right-[9%] w-1 h-1 rounded-full astra-mote"
                style={{ backgroundColor: 'rgba(245, 211, 147, 0.85)', animationDelay: '2.8s' }}
                aria-hidden="true"
              />
            )}
          </>
        )}

        {/* Primary Circular Character Frame — Strictly 1:1 Aspect Ratio & Zero Cropping */}
        <div
          className="relative w-full h-full aspect-square rounded-full overflow-hidden border flex items-center justify-center"
          style={{
            borderColor: isListening
              ? 'rgba(139, 183, 222, 0.72)'
              : isSpeaking || isCelebrating
              ? 'rgba(223, 150, 168, 0.72)'
              : 'rgba(184, 162, 238, 0.54)',
            borderWidth: isHero ? '2px' : '1.5px',
            boxShadow: shadowStyle,
            background:
              'radial-gradient(circle at 50% 42%, #241F3D 0%, #17142C 68%, #101223 100%)',
          }}
        >
          {/* Inner Animated Layer (Breathing + Head Sway + Expression Motion) */}
          <div className={`w-full h-full flex items-center justify-center ${motionClass}`}>
            <div className="w-full h-full avatar-stage-sway relative flex items-center justify-center">
              {!imgFailed ? (
                <img
                  key={portraitSrc}
                  src={portraitSrc}
                  alt={`${AVATAR_CHARACTER_IDENTITY.name} — ${AVATAR_EXPRESSION_LABELS[expression]}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedSrcs((prev) => ({
                      ...prev,
                      [portraitSrc]: true,
                    }))
                  }
                  className="w-full h-full object-contain object-center block astra-expression-fade select-none"
                  draggable={false}
                />
              ) : (
                /* Cohesive Lavender-Haired Anime SVG Fallback (Zero-Broken-Image Policy) */
                <svg
                  viewBox="0 0 120 120"
                  className="w-full h-full"
                  role="img"
                  aria-label={`${AVATAR_CHARACTER_IDENTITY.name} scholar mentor illustration`}
                >
                  <defs>
                    <linearGradient id="astraFallbackBg" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#1E1A36" />
                      <stop offset="100%" stopColor="#121427" />
                    </linearGradient>
                    <linearGradient id="astraFallbackHair" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#C8B2EC" />
                      <stop offset="100%" stopColor="#896EB8" />
                    </linearGradient>
                  </defs>
                  <rect width="120" height="120" fill="url(#astraFallbackBg)" />
                  <circle cx="60" cy="48" r="34" fill="rgba(184,162,238,0.18)" />
                  <path
                    d="M27 58 C24 22, 96 22, 93 58 L97 92 L23 92 Z"
                    fill="url(#astraFallbackHair)"
                  />
                  <path d="M18 120 L29 85 L91 85 L102 120 Z" fill="#1F2440" />
                  <path d="M46 85 L60 112 L74 85 Z" fill="#F5EDE4" />
                  <path d="M51 89 L60 99 L69 89 L64 85 L56 85 Z" fill="#C98A9B" />
                  <circle cx="60" cy="56" r="23" fill="#FCE7DB" />
                  <path
                    d="M35 50 C40 27, 80 27, 86 52 C74 42, 64 42, 54 49 C46 42, 40 46, 35 50 Z"
                    fill="url(#astraFallbackHair)"
                  />
                  <circle cx="43" cy="44" r="3.2" fill="#D4A6A6" />
                  <circle cx="51" cy="57" r="3.4" fill="#6F4C9E" />
                  <circle cx="69" cy="57" r="3.4" fill="#6F4C9E" />
                  <circle cx="52" cy="55.8" r="1.2" fill="#FFF9F2" />
                  <circle cx="70" cy="55.8" r="1.2" fill="#FFF9F2" />
                  <path
                    d={
                      expression === 'thinking'
                        ? 'M55 68 Q60 67 65 68'
                        : 'M53 66 Q60 73 67 66'
                    }
                    fill="none"
                    stroke="#A66177"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              )}

              {/* Subtle Soft Natural Periodic Blink Veil aligned to Astra's Eye Line */}
              <div
                className="avatar-blink-veil pointer-events-none absolute inset-x-[20%] top-[43%] h-[9%] rounded-full bg-gradient-to-b from-transparent via-[#382954]/45 to-transparent"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Seamless Rim Vignette: masks any 1px artwork outer corner & adds soft glass depth */}
          <div
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 28% 18%, rgba(255, 248, 242, 0.12) 0%, transparent 44%)',
              boxShadow:
                'inset 0 0 0 2.5px rgba(23, 20, 44, 0.92), inset 0 -10px 18px -10px rgba(15, 13, 30, 0.45)',
            }}
            aria-hidden="true"
          />

          {/* Compact Speaking / Listening Voice Cadence Bars */}
          {isSpeakingOrListening && size !== 'compact' && size !== 'dock-sm' && (
            <div
              className="pointer-events-none absolute bottom-1.5 inset-x-0 flex justify-center"
              aria-hidden="true"
            >
              <div className="flex items-end gap-[2.5px] px-2 py-0.5 rounded-full bg-[#13152A]/72 backdrop-blur-xs border border-white/10">
                <span
                  className="avatar-voice-bar w-[2px] h-2 rounded-full bg-[#F1CFD6]"
                  style={{ animationDelay: '0ms' }}
                />
                <span
                  className="avatar-voice-bar w-[2px] h-3 rounded-full bg-[#D8C7FA]"
                  style={{ animationDelay: '160ms' }}
                />
                <span
                  className="avatar-voice-bar w-[2px] h-2 rounded-full bg-[#A9D1EE]"
                  style={{ animationDelay: '320ms' }}
                />
                <span
                  className="avatar-voice-bar w-[2px] h-2.5 rounded-full bg-[#F5D393]"
                  style={{ animationDelay: '480ms' }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Delicate Starlight Accent on Happy / Celebrating / Waving States */}
        {(isCelebrating || expression === 'waving') && size !== 'compact' && (
          <div
            className={`pointer-events-none absolute ${
              isHero ? 'top-[8%] right-[8%]' : 'top-0 right-0'
            } text-[#F1CFD6]`}
            aria-hidden="true"
          >
            <StarSparkle
              className={`${isHero ? 'w-4.5 h-4.5' : 'w-3.5 h-3.5'} star-twinkle drop-shadow`}
            />
          </div>
        )}
      </div>

      {showExpressionCaption && (
        <span className="text-[11px] world-text-muted leading-none tracking-wide text-center">
          {AVATAR_EXPRESSION_LABELS[expression]}
        </span>
      )}
    </div>
  );
}
