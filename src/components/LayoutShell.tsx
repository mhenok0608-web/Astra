import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Menu,
  MessageSquareText,
  Moon,
  Palette,
  Sun,
  X,
} from 'lucide-react';
import {
  NavSectionKey,
  NavigationIntent,
  useFoundation,
} from '../context/FoundationContext';
import {
  AtmosphereBackdrop,
  ENVIRONMENT_ASSETS,
} from './DesignSystem';
import { ThemeCustomizerModal } from './ThemeCustomizerModal';
import { AiHelpAssistantDrawer } from './AiHelpAssistantDrawer';
import { PersistentAvatarGuide } from './PersistentAvatarGuide';
import { HandwritingStudioHost } from './HandwritingStudioHost';
import {
  GlobalConfirmDialog,
  NavDropdownMenu,
  ToastNotificationStack,
} from './InteractionFeedback';
import { ScholarAvatarBadge } from './ScholarAvatarBadge';
import { MAIN_NAV_PILLARS, SECTION_META } from '../data/navigationConfig';
import { getPresetById } from '../data/themePresets';

/**
 * Preserved original orbital emblem SVG (never replaced; adapts to active Personal Theme accents)
 */
function OriginalOrbitalEmblem() {
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" aria-hidden="true">
      <circle
        cx="18"
        cy="18"
        r="15"
        fill="none"
        stroke="var(--accent-secondary)"
        strokeWidth="1.45"
      />
      <ellipse
        cx="18"
        cy="18"
        rx="15"
        ry="6"
        transform="rotate(-24 18 18)"
        fill="none"
        stroke="var(--accent-primary)"
        strokeWidth="1.25"
      />
      <circle cx="18" cy="18" r="3.5" fill="var(--accent-secondary)" />
      <circle cx="29" cy="12" r="2.2" fill="var(--accent-primary)" />
    </svg>
  );
}

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const {
    data,
    activeSection,
    navigateTo,
    activePersonalTheme,
    previewPersonalTheme,
    setThemeModalOpen,
    isAiHelpOpen,
    setAiHelpOpen,
    progress,
    toggleTheme,
  } = useFoundation();

  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMobilePillar, setExpandedMobilePillar] = useState<string | null>('scholar');

  const meta = SECTION_META[activeSection] ?? SECTION_META.overview;
  const envConfig = ENVIRONMENT_ASSETS[meta.environment];
  const effectiveTheme = previewPersonalTheme ?? activePersonalTheme;
  const activePreset = getPresetById(effectiveTheme.presetId);
  const studentName = data.studentProfile.displayName?.trim();
  const studentShortName = studentName ? studentName.split(' ')[0] : 'Profile';

  // Keep mobile accordion defaulted to whichever pillar is currently active
  useEffect(() => {
    if (meta.pillarId !== 'home' && meta.pillarId !== 'profile') {
      setExpandedMobilePillar(meta.pillarId);
    }
  }, [meta.pillarId]);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNavigate = (section: NavSectionKey, intent?: NavigationIntent) => {
    navigateTo(section, intent);
    setOpenDropdownId(null);
    setMobileOpen(false);
  };

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${envConfig.bgClass} world-text`}
    >
      {/* Keyboard Accessibility Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] world-btn-primary px-4 py-2 text-xs font-medium rounded-xl"
      >
        Skip to main content
      </a>

      {/* Subtle Environment Constellation Backdrop */}
      <AtmosphereBackdrop environment={meta.environment} />

      {/* ====================================================================
       * STAGE 2 — UNIFIED RESPONSIVE TOP NAVIGATION BAR
       * Accommodates Original Logo, Home Hub, Explore Universe, Scholar / College,
       * Journals & E-Book, Focus & Analytics, Profile / Avatar, and AI Help
       * without overcrowding or duplicate nav entries.
       * ==================================================================== */}
      <header className="sticky top-0 z-30 h-16 border-b world-topbar-surface backdrop-blur-md">
        <div className="w-full max-w-[1440px] h-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Left: Mobile Menu Toggle + Preserved Original Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1.5 rounded-xl world-text-muted hover:bg-[var(--world-surface)] hover:text-[var(--world-text)] transition-colors cursor-pointer"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className="flex items-center gap-2.5 text-left rounded-xl py-1 pr-2 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] focus-visible:outline-offset-2 cursor-pointer"
              aria-label="Cosmos Legacy Home Hub"
            >
              <OriginalOrbitalEmblem />
              <span className="font-serif-display text-[15px] sm:text-base font-semibold tracking-tight world-text whitespace-nowrap">
                Cosmos Legacy
              </span>
            </button>
          </div>

          {/* Center: Desktop Primary Navigation Pillars with Accessible Dropdown Menus */}
          <nav
            className="hidden lg:flex items-center gap-1"
            aria-label="Main navigation"
          >
            {MAIN_NAV_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              const isActivePillar = pillar.activeSections.includes(activeSection);

              if (pillar.directSection && !pillar.groups) {
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => handleNavigate(pillar.directSection!)}
                    aria-current={isActivePillar ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-[13px] rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] focus-visible:outline-offset-2 active:scale-[0.985] ${
                      isActivePillar
                        ? 'bg-[var(--accent-primary-soft)] text-[var(--world-text)] font-medium border-[var(--world-border-strong)]'
                        : 'world-text-muted border-transparent hover:bg-[var(--world-surface)] hover:text-[var(--world-text)]'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActivePillar
                          ? 'text-[var(--accent-primary)]'
                          : 'text-[var(--world-text-soft)]'
                      }`}
                    />
                    <span>{pillar.label}</span>
                  </button>
                );
              }

              return (
                <NavDropdownMenu
                  key={pillar.id}
                  id={pillar.id}
                  label={pillar.label}
                  icon={Icon}
                  groups={pillar.groups ?? []}
                  isActivePillar={isActivePillar}
                  isOpen={openDropdownId === pillar.id}
                  onToggle={() =>
                    setOpenDropdownId((prev) => (prev === pillar.id ? null : pillar.id))
                  }
                  onClose={() => setOpenDropdownId(null)}
                  onNavigate={handleNavigate}
                  activeSection={activeSection}
                />
              );
            })}
          </nav>

          {/* Right: AI Help, Theme Studio, Light/Dark & Profile / Avatar */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOpenDropdownId(null);
                setAiHelpOpen(!isAiHelpOpen);
              }}
              aria-expanded={isAiHelpOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] focus-visible:outline-offset-2 active:scale-[0.985] ${
                isAiHelpOpen
                  ? 'world-btn-primary border-transparent'
                  : 'world-btn-soft'
              }`}
              title="Open AI Help & Evidence-Grounded Scholar Mentor"
            >
              <MessageSquareText
                className={`w-3.5 h-3.5 shrink-0 ${
                  isAiHelpOpen ? '' : 'text-[var(--accent-primary)]'
                }`}
              />
              <span>AI Help</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenDropdownId(null);
                setThemeModalOpen(true);
              }}
              className="world-btn-soft p-2 rounded-xl hidden sm:inline-flex items-center justify-center"
              aria-label="Open Theme Studio"
              title={`Theme Studio (${activePreset?.name ?? 'Custom Palette'})`}
            >
              <Palette className="w-4 h-4 text-[var(--accent-primary)]" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="world-btn-soft p-2 rounded-xl hidden sm:inline-flex items-center justify-center"
              aria-label="Switch light or dark mode"
              title={
                effectiveTheme.mode === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
            >
              {effectiveTheme.mode === 'dark' ? (
                <Sun className="w-4 h-4 text-[var(--accent-earth)]" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--accent-secondary)]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              aria-current={activeSection === 'profile' ? 'page' : undefined}
              className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1 text-xs font-medium rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] focus-visible:outline-offset-2 active:scale-[0.985] ${
                activeSection === 'profile'
                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] world-text'
                  : 'world-btn-soft'
              }`}
              title="Open Student Profile & Scholar Avatar"
            >
              <ScholarAvatarBadge
                avatarId={data.studentProfile.avatarId ?? 'astronomer'}
                size="sm"
              />
              <span className="hidden sm:inline max-w-[92px] truncate">{studentShortName}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
       * ORGANIZED MOBILE MENU DRAWER (< lg viewports)
       * ==================================================================== */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs motion-modal-backdrop"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-80 max-w-[88vw] h-full world-sidebar-surface border-r border-[var(--world-border-strong)] flex flex-col z-10 shadow-2xl motion-drawer-left-enter">
            <div className="px-5 py-4 border-b border-[var(--world-border)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleNavigate('overview')}
                className="flex items-center gap-2.5 text-left"
              >
                <OriginalOrbitalEmblem />
                <div className="min-w-0">
                  <div className="font-serif-display text-sm font-semibold world-text truncate">
                    Cosmos Legacy
                  </div>
                  <div className="text-[11px] world-text-muted truncate">
                    UNIVERSE · Global Scholar
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="world-btn-soft p-2 rounded-xl"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-2" aria-label="Mobile sections">
              {MAIN_NAV_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                const isActive = pillar.activeSections.includes(activeSection);

                if (pillar.directSection && !pillar.groups) {
                  return (
                    <button
                      key={pillar.id}
                      type="button"
                      onClick={() => handleNavigate(pillar.directSection!)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-xl border transition-colors ${
                        isActive
                          ? 'bg-[var(--accent-primary-soft)] border-[var(--world-border-strong)] world-text font-medium'
                          : 'border-transparent world-text-muted hover:bg-[var(--world-surface)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
                      <span>{pillar.label}</span>
                    </button>
                  );
                }

                const expanded = expandedMobilePillar === pillar.id;
                return (
                  <div
                    key={pillar.id}
                    className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedMobilePillar(expanded ? null : pillar.id)}
                      aria-expanded={expanded}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        isActive ? 'text-[var(--accent-primary)]' : 'world-text'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
                        <span>{pillar.label}</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 ${
                          expanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {expanded && pillar.groups && (
                      <div className="px-2.5 pb-3 pt-1 space-y-2.5 border-t border-[var(--world-border)] bg-[var(--world-surface-soft)]">
                        {pillar.groups.map((group) => (
                          <div key={group.heading} className="space-y-1">
                            <div className="px-2 pt-1 text-[10px] font-medium world-text-soft">
                              {group.heading}
                            </div>
                            {group.items.map((item) => {
                              const ItemIcon = item.icon;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => handleNavigate(item.section, item.intent)}
                                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-left world-text hover:bg-[var(--world-surface)] transition-colors"
                                >
                                  <ItemIcon className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" />
                                  <span className="truncate font-medium">{item.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Profile & Avatar + AI Help + Theme Studio on Mobile */}
              <div className="pt-2 space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleNavigate('profile')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-xl border transition-colors ${
                    activeSection === 'profile'
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--world-border-strong)] world-text font-medium'
                      : 'world-btn-soft'
                  }`}
                >
                  <ScholarAvatarBadge
                    avatarId={data.studentProfile.avatarId ?? 'astronomer'}
                    size="sm"
                  />
                  <span>Profile &amp; Avatar</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setAiHelpOpen(true);
                  }}
                  className="w-full world-btn-primary flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-medium rounded-xl"
                >
                  <MessageSquareText className="w-4 h-4" />
                  <span>Open AI Help Mentor</span>
                </button>
              </div>
            </nav>

            {/* Mobile Footer: Verified Ledger + Theme Controls */}
            <div className="p-4 border-t border-[var(--world-border)] bg-[var(--world-surface)] space-y-2.5 text-xs">
              <div className="flex items-center justify-between world-text-muted">
                <span>Verified Records: {progress.totalVerifiedActivities}</span>
                <span className="font-mono font-medium" style={{ color: 'var(--accent-earth)' }}>
                  {progress.totalXp} XP
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setThemeModalOpen(true);
                  }}
                  className="world-btn-soft inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium rounded-xl"
                >
                  <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Theme Studio
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="world-btn-soft inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium rounded-xl"
                >
                  {effectiveTheme.mode === 'dark' ? (
                    <Sun className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                  )}
                  {effectiveTheme.mode === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Viewport Area — bottom clearance preserves unobstructed access above floating avatar dock */}
      <main
        id="main-content"
        tabIndex={-1}
        className={`flex-1 w-full mx-auto relative z-10 focus:outline-none ${
          activeSection === 'math_mastery_13' ||
          activeSection === 'sat_mastery_13' ||
          activeSection === 'act_science_13' ||
          activeSection === 'learning_intelligence' ||
          activeSection === 'det_prep' ||
          activeSection === 'hsk_prep' ||
          activeSection === 'german_prep'
            ? 'max-w-[1680px] px-2 sm:px-4 lg:px-5 py-3 sm:py-4 pb-16'
            : 'max-w-[1360px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 sm:pb-24'
        }`}
      >
        {/* Contextual Non-Sticky Breadcrumb Trail on Sub-Pages */}
        {activeSection !== 'overview' &&
          activeSection !== 'math_mastery_13' &&
          activeSection !== 'sat_mastery_13' &&
          activeSection !== 'act_science_13' &&
          activeSection !== 'learning_intelligence' &&
          activeSection !== 'det_prep' &&
          activeSection !== 'hsk_prep' &&
          activeSection !== 'german_prep' && (
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex flex-wrap items-center gap-1.5 text-xs world-text-muted"
          >
            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className="hover:text-[var(--accent-primary)] hover:underline cursor-pointer transition-colors"
            >
              Home Hub
            </button>
            <ChevronRight className="w-3.5 h-3.5 world-text-soft shrink-0" aria-hidden="true" />
            <span className="world-text-soft">{meta.pillar}</span>
            <ChevronRight className="w-3.5 h-3.5 world-text-soft shrink-0" aria-hidden="true" />
            <span className="font-medium world-text">{meta.title}</span>
          </nav>
        )}

        {children}
      </main>

      {/* Global Interactive Overlays: Persistent Avatar Guide, Theme Studio, AI Help, Toasts & Confirmation Dialog */}
      <PersistentAvatarGuide />
      <ThemeCustomizerModal />
      <AiHelpAssistantDrawer />
      <HandwritingStudioHost />
      <ToastNotificationStack />
      <GlobalConfirmDialog />
    </div>
  );
}
