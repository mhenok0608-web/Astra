import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Palette, RotateCcw, Sparkles, X } from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import { MatrixCategoryItem, PersonalThemeColors, PersonalThemeConfig } from '../types/foundation';
import {
  DEFAULT_PERSONAL_THEME,
  getContrastRatio,
  getPresetById,
  isDarkColor,
  pickReadableTextOn,
  THEME_PRESETS,
} from '../data/themePresets';
import { DEFAULT_CORE_19_MATRIX } from '../data/referenceCatalog';

const COLOR_SLOTS: {
  key: keyof PersonalThemeColors;
  label: string;
  role: string;
}[] = [
  { key: 'canvas', label: 'Background Canvas', role: 'Main page backdrop (60% neutral)' },
  { key: 'surface', label: 'Card Surface', role: 'Panels, cards & workspace containers' },
  { key: 'accentPrimary', label: 'Primary Accent', role: 'Buttons, active states & rose/blush highlights' },
  { key: 'accentSecondary', label: 'Secondary Accent', role: 'Lavender/purple emphasis & focus rings' },
  { key: 'supportSage', label: 'Botanical Sage', role: 'Completion & research category support' },
  { key: 'supportBlue', label: 'Muted Blue', role: 'Observatory & analytical category support' },
  { key: 'supportEarth', label: 'Taupe & Terracotta', role: 'Warm laboratory & milestone accents' },
  { key: 'textPrimary', label: 'Primary Text', role: 'Deep plum / charcoal for readable copy' },
];

export function ThemeCustomizerModal() {
  const {
    data,
    activePersonalTheme,
    isThemeModalOpen,
    setThemeModalOpen,
    setPreviewPersonalTheme,
    savePersonalTheme,
    resetPersonalTheme,
  } = useFoundation();

  const [activeTab, setActiveTab] = useState<'presets' | 'custom' | 'categories'>('presets');
  const [draftTheme, setDraftTheme] = useState<PersonalThemeConfig>(activePersonalTheme);
  const [draftCategories, setDraftCategories] = useState<MatrixCategoryItem[]>(
    data.settings.matrixCategories
  );
  const [saving, setSaving] = useState(false);

  // Sync draft state whenever modal opens
  useEffect(() => {
    if (isThemeModalOpen) {
      setDraftTheme({
        presetId: activePersonalTheme.presetId,
        mode: activePersonalTheme.mode,
        colors: { ...activePersonalTheme.colors },
      });
      setDraftCategories(data.settings.matrixCategories.map((c) => ({ ...c })));
    }
  }, [isThemeModalOpen, activePersonalTheme, data.settings.matrixCategories]);

  // Apply live preview onto document while modal is open
  useEffect(() => {
    if (isThemeModalOpen) {
      setPreviewPersonalTheme(draftTheme);
    }
    return () => {
      if (!isThemeModalOpen) {
        setPreviewPersonalTheme(null);
      }
    };
  }, [isThemeModalOpen, draftTheme, setPreviewPersonalTheme]);

  // Close Theme Studio cleanly on Escape key for keyboard accessibility
  useEffect(() => {
    if (!isThemeModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPreviewPersonalTheme(null);
        setThemeModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isThemeModalOpen, setPreviewPersonalTheme, setThemeModalOpen]);

  if (!isThemeModalOpen) return null;

  const canvasContrast = getContrastRatio(draftTheme.colors.canvas, draftTheme.colors.textPrimary);
  const surfaceContrast = getContrastRatio(draftTheme.colors.surface, draftTheme.colors.textPrimary);
  const contrastWarning = canvasContrast < 4.5 || surfaceContrast < 4.5;

  const handleCloseCancel = () => {
    setPreviewPersonalTheme(null);
    setThemeModalOpen(false);
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = getPresetById(presetId);
    if (!preset) return;
    setDraftTheme({
      presetId: preset.id,
      mode: preset.mode,
      colors: { ...preset.colors },
    });
  };

  const handleApplyPresetCategoryWheel = () => {
    const preset = getPresetById(draftTheme.presetId) ?? THEME_PRESETS[0];
    setDraftCategories((prev) =>
      prev.map((cat, idx) => {
        if (!cat.isCore19) return cat;
        const wheelColor = preset.categoryWheel[cat.order - 1] ?? preset.categoryWheel[idx % preset.categoryWheel.length];
        return { ...cat, color: wheelColor };
      })
    );
  };

  const handleColorChange = (key: keyof PersonalThemeColors, value: string) => {
    setDraftTheme((prev) => {
      const nextColors = { ...prev.colors, [key]: value };
      const nextMode = key === 'canvas' ? (isDarkColor(value) ? 'dark' : 'light') : prev.mode;
      return {
        presetId: 'custom',
        mode: nextMode,
        colors: nextColors,
      };
    });
  };

  const handleApplyAndSave = async () => {
    setSaving(true);
    try {
      await savePersonalTheme(draftTheme, draftCategories);
      setThemeModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    setSaving(true);
    try {
      await resetPersonalTheme(true);
      setDraftTheme({
        ...DEFAULT_PERSONAL_THEME,
        colors: { ...DEFAULT_PERSONAL_THEME.colors },
      });
      setDraftCategories(
        data.settings.matrixCategories.map((c) => {
          const def = DEFAULT_CORE_19_MATRIX.find((d) => d.id === c.id);
          return def ? { ...c, color: def.color } : c;
        })
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/45 backdrop-blur-xs motion-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-studio-title"
    >
      <div className="absolute inset-0" onClick={handleCloseCancel} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-2xl h-full overflow-hidden flex flex-col bg-[var(--world-surface)] border-l border-[var(--world-border)] shadow-2xl motion-drawer-enter">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[var(--world-border)] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-primary)]">
              <Palette className="w-3.5 h-3.5" />
              <span>Personal Color System · Live Preview Active</span>
            </div>
            <h2
              id="theme-studio-title"
              className="font-serif-display text-xl font-semibold world-text"
            >
              Personal Theme &amp; Palette Studio
            </h2>
            <p className="text-xs world-text-muted">
              Preview changes live across the workspace before applying. Selections persist across
              refreshes and apply consistently across every module.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseCancel}
            className="world-btn-soft p-2 rounded-xl shrink-0"
            aria-label="Cancel and close Theme Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--world-border)]">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
            {(
              [
                { key: 'presets', label: 'Curated Presets' },
                { key: 'custom', label: 'Custom Color Picker' },
                { key: 'categories', label: '19 Activity Colors' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-xs'
                    : 'world-text-muted hover:text-[var(--world-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div
            className={`text-[11px] font-mono tabular-nums flex items-center gap-1.5 ${
              contrastWarning ? 'text-[#B84A5E]' : 'text-[var(--accent-sage)]'
            }`}
          >
            {contrastWarning ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Low Contrast ({surfaceContrast}:1)</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>WCAG AA Readable ({surfaceContrast}:1)</span>
              </>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Compact Live Specimen Card */}
          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{
              backgroundColor: draftTheme.colors.canvas,
              borderColor: 'var(--world-border-strong)',
              color: draftTheme.colors.textPrimary,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] opacity-75">Live Palette Specimen</div>
                <div className="font-serif-display text-sm font-semibold">
                  Cosmos Legacy · My Global Scholar Journey
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="px-2.5 py-1 text-[11px] font-medium rounded-lg"
                  style={{
                    backgroundColor: draftTheme.colors.accentPrimary,
                    color: pickReadableTextOn(draftTheme.colors.accentPrimary),
                  }}
                >
                  Primary Action
                </span>
                <span
                  className="px-2.5 py-1 text-[11px] font-medium rounded-lg"
                  style={{
                    backgroundColor: draftTheme.colors.accentSecondary,
                    color: pickReadableTextOn(draftTheme.colors.accentSecondary),
                  }}
                >
                  Secondary
                </span>
              </div>
            </div>

            <div
              className="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3"
              style={{
                backgroundColor: draftTheme.colors.surface,
                borderColor: 'var(--world-border)',
              }}
            >
              <div className="flex items-center gap-1.5">
                {[
                  draftTheme.colors.accentPrimary,
                  draftTheme.colors.accentSecondary,
                  draftTheme.colors.supportSage,
                  draftTheme.colors.supportBlue,
                  draftTheme.colors.supportEarth,
                ].map((c, idx) => (
                  <span
                    key={idx}
                    className="w-7 h-7 rounded-lg activity-tile-cube inline-flex items-center justify-center text-[10px] font-mono"
                    style={{
                      backgroundColor: c,
                      color: pickReadableTextOn(c),
                    }}
                  >
                    {idx + 1}
                  </span>
                ))}
              </div>
              <div className="text-[11px] opacity-80">
                Neutral canvas dominates · Accents highlight focus · Categories stay balanced
              </div>
            </div>
          </div>

          {contrastWarning && (
            <div className="p-3.5 rounded-xl border border-[#C76074]/45 bg-[#C76074]/10 text-xs world-text flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B84A5E] shrink-0 mt-0.5" />
              <div>
                <strong>Accessibility Notice:</strong> Your selected text color has a contrast ratio
                below 4.5:1 against the background ({canvasContrast}:1) or card surface (
                {surfaceContrast}:1). Choose a deeper plum/charcoal text for light backgrounds or
                warm ivory text for dark backgrounds to preserve comfortable reading.
              </div>
            </div>
          )}

          {/* TAB 1: CURATED PRESETS */}
          {activeTab === 'presets' && (
            <div key="tab-presets" className="space-y-3 motion-tab-enter">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {THEME_PRESETS.map((preset) => {
                  const isSelected = draftTheme.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`p-4 rounded-2xl border text-left transition-all space-y-3 ${
                        isSelected
                          ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary-soft)] bg-[var(--world-surface-soft)]'
                          : 'border-[var(--world-border)] bg-[var(--world-surface)] hover:border-[var(--world-border-strong)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold world-text">{preset.name}</div>
                          <div className="text-[11px] world-text-muted mt-0.5">
                            {preset.subtitle}
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                        )}
                      </div>

                      {/* Harmonized Color Wheel Swatch Bar */}
                      <div className="flex items-center gap-1.5">
                        {[
                          preset.colors.canvas,
                          preset.colors.accentPrimary,
                          preset.colors.accentSecondary,
                          preset.colors.supportSage,
                          preset.colors.supportBlue,
                          preset.colors.supportEarth,
                          preset.colors.textPrimary,
                        ].map((hex, i) => (
                          <span
                            key={i}
                            className="h-5 flex-1 rounded-md border border-black/10"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="world-inset p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="world-text-muted">
                  Want your 19 activity categories to match the active preset&apos;s color wheel?
                </div>
                <button
                  type="button"
                  onClick={handleApplyPresetCategoryWheel}
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Sync 19 Category Colors to Preset
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: CUSTOM COLOR PICKER */}
          {activeTab === 'custom' && (
            <div key="tab-custom" className="space-y-4 motion-tab-enter">
              <div className="flex items-center justify-between world-inset p-3.5 text-xs">
                <div>
                  <div className="font-medium world-text">Base Theme Polarity</div>
                  <div className="world-text-muted">
                    Controls dark-mode surface shading and glass overlays
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)]">
                  {(['light', 'dark'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setDraftTheme((prev) => ({
                          ...prev,
                          presetId: 'custom',
                          mode: m,
                        }))
                      }
                      className={`px-3 py-1 text-xs font-medium rounded-lg capitalize ${
                        draftTheme.mode === m
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                          : 'world-text-muted'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COLOR_SLOTS.map((slot) => (
                  <label
                    key={slot.key}
                    className="world-inset p-3.5 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold world-text">{slot.label}</div>
                      <div className="text-[11px] world-text-muted truncate">{slot.role}</div>
                      <div className="text-[11px] font-mono world-text-soft mt-0.5">
                        {draftTheme.colors[slot.key].toUpperCase()}
                      </div>
                    </div>
                    <input
                      type="color"
                      aria-label={slot.label}
                      value={draftTheme.colors[slot.key]}
                      onChange={(e) => handleColorChange(slot.key, e.target.value)}
                      className="w-10 h-10 rounded-xl cursor-pointer border border-[var(--world-border)] bg-transparent shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: INDIVIDUAL 19 ACTIVITY / CATEGORY COLORS */}
          {activeTab === 'categories' && (
            <div key="tab-categories" className="space-y-4 motion-tab-enter">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="world-text-muted">
                  Colors sync consistently across the 19-Item Matrix, Calendar, Journals, Donut,
                  Weekly Bars, and Heatmap.
                </span>
                <button
                  type="button"
                  onClick={handleApplyPresetCategoryWheel}
                  className="world-btn-soft px-3 py-1.5 rounded-xl font-medium whitespace-nowrap"
                >
                  Harmonize with Preset
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {draftCategories.map((cat) => (
                  <label
                    key={cat.id}
                    className="world-inset p-3 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium world-text truncate">
                        {String(cat.order).padStart(2, '0')}. {cat.label}
                      </div>
                      <div className="text-[11px] world-text-soft">
                        {cat.domain} · <span className="font-mono">{cat.color.toUpperCase()}</span>
                      </div>
                    </div>
                    <input
                      type="color"
                      aria-label={`Color for ${cat.label}`}
                      value={cat.color}
                      onChange={(e) => {
                        const nextColor = e.target.value;
                        setDraftCategories((prev) =>
                          prev.map((item) =>
                            item.id === cat.id ? { ...item, color: nextColor } : item
                          )
                        );
                      }}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[var(--world-border)] bg-[var(--world-surface-soft)] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={handleResetDefault}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Default
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleCloseCancel}
              className="world-btn-soft px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleApplyAndSave}
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl whitespace-nowrap disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Apply & Save Theme'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
