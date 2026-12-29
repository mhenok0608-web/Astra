import { PersonalThemeColors, PersonalThemeConfig } from '../types/foundation';

export interface ThemePreset {
  id: string;
  name: string;
  subtitle: string;
  mode: 'light' | 'dark';
  colors: PersonalThemeColors;
  /** 19 balanced category colors harmonized with this preset's color wheel */
  categoryWheel: string[];
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'ivory_rose_atelier',
    name: 'Ivory & Dusty Rose Atelier',
    subtitle: 'Warm cream canvas, dusty rose, muted lavender, sage & deep plum',
    mode: 'light',
    colors: {
      canvas: '#FAF5EE',
      surface: '#FFFDF9',
      accentPrimary: '#B56576',
      accentSecondary: '#8168A8',
      supportSage: '#5C826E',
      supportBlue: '#567B99',
      supportEarth: '#B4795B',
      textPrimary: '#2A2130',
    },
    categoryWheel: [
      '#B56576', // m01 12 Learning Hrs - Dusty Rose
      '#567B99', // m02 Mathematics - Muted Blue
      '#8168A8', // m03 English - Muted Lavender
      '#6E75A8', // m04 SAT Practice - Periwinkle Slate
      '#9B72AA', // m05 IELTS / DET - Dusty Purple
      '#C47A8A', // m06 Essay Studio - Blush Rose
      '#4E8082', // m07 Projects - Muted Teal
      '#B4795B', // m08 Business - Restrained Terracotta
      '#5C826E', // m09 Uni Research - Sage Green
      '#6F8F72', // m10 Scholarships - Soft Botanical
      '#8B9474', // m11 Rec Notes - Lichen Sage
      '#A1856A', // m12 Textbooks - Warm Taupe
      '#9E6B84', // m13 Focus World - Mauve Plum
      '#BC8566', // m14 Extracurriculars - Soft Clay
      '#4F7F96', // m15 Earth Hub - Observatory Blue
      '#61679E', // m16 Deep Space - Celestial Indigo
      '#527A6E', // m17 Lab Research - Pine Sage
      '#B58A4E', // m18 Quests - Antique Brass
      '#7E7185', // m19 Reflection & Audit - Warm Plum Gray
    ],
  },
  {
    id: 'lavender_parchment',
    name: 'Lavender & Warm Parchment',
    subtitle: 'Dreamy muted lavender, soft cream parchment, blush pink & sage',
    mode: 'light',
    colors: {
      canvas: '#F8F4F0',
      surface: '#FFFDFC',
      accentPrimary: '#7D63A8',
      accentSecondary: '#BA7184',
      supportSage: '#5B806C',
      supportBlue: '#547A9D',
      supportEarth: '#A87E64',
      textPrimary: '#261E33',
    },
    categoryWheel: [
      '#7D63A8', '#547A9D', '#9975B8', '#6B7AA8', '#BA7184', '#C78294',
      '#527D84', '#A87E64', '#5B806C', '#6E8E76', '#89947A', '#9E8570',
      '#8C6BA8', '#B6826B', '#528099', '#5E68A3', '#4F7A6D', '#B38950', '#7B728A',
    ],
  },
  {
    id: 'sage_conservatory',
    name: 'Sage Botanical Study',
    subtitle: 'Soft linen ivory, botanical sage green, dusty rose & warm taupe',
    mode: 'light',
    colors: {
      canvas: '#F6F7F1',
      surface: '#FEFEFB',
      accentPrimary: '#4F7862',
      accentSecondary: '#B56D7D',
      supportSage: '#5E856B',
      supportBlue: '#527894',
      supportEarth: '#AD7458',
      textPrimary: '#222A25',
    },
    categoryWheel: [
      '#4F7862', '#527894', '#7C6E9E', '#5D7E8F', '#8F709E', '#B56D7D',
      '#4A807C', '#AD7458', '#5E856B', '#6F9170', '#879675', '#9C836B',
      '#688A74', '#B88266', '#4E7E94', '#5E6D99', '#497365', '#B0874D', '#737B76',
    ],
  },
  {
    id: 'terracotta_atelier',
    name: 'Warm Taupe & Terracotta',
    subtitle: 'Beige parchment, restrained terracotta, dusty mauve & muted blue',
    mode: 'light',
    colors: {
      canvas: '#F8F2EA',
      surface: '#FFFDF8',
      accentPrimary: '#AD6953',
      accentSecondary: '#86699C',
      supportSage: '#5B7D6A',
      supportBlue: '#557794',
      supportEarth: '#A67A5B',
      textPrimary: '#2E2321',
    },
    categoryWheel: [
      '#AD6953', '#557794', '#86699C', '#68779E', '#9C6D88', '#BA7380',
      '#517C80', '#A67A5B', '#5B7D6A', '#6D8C72', '#8B9170', '#998068',
      '#B57962', '#BC8765', '#517B91', '#636896', '#4E7568', '#B3884D', '#7D706E',
    ],
  },
  {
    id: 'mist_blue_academy',
    name: 'Muted Sky & Scholar Cream',
    subtitle: 'Crisp soft cream, muted academic blue, blush pink & soft lavender',
    mode: 'light',
    colors: {
      canvas: '#F5F7FA',
      surface: '#FFFFFF',
      accentPrimary: '#4D7294',
      accentSecondary: '#B36A7D',
      supportSage: '#547B69',
      supportBlue: '#5D84A8',
      supportEarth: '#A67D63',
      textPrimary: '#1E2534',
    },
    categoryWheel: [
      '#4D7294', '#5D84A8', '#7D6AA1', '#5473A3', '#966F9E', '#B36A7D',
      '#4B8085', '#A67D63', '#547B69', '#678C74', '#839178', '#968372',
      '#6480A8', '#B38268', '#498099', '#55659E', '#49736B', '#B08852', '#70788A',
    ],
  },
  {
    id: 'midnight_plum',
    name: 'Midnight Plum Observatory',
    subtitle: 'Deep celestial plum-navy, soft blush, pastel lavender & warm brass',
    mode: 'dark',
    colors: {
      canvas: '#101223',
      surface: '#181B32',
      accentPrimary: '#DF96A8',
      accentSecondary: '#B8A2EE',
      supportSage: '#8DC0A4',
      supportBlue: '#8BB7DE',
      supportEarth: '#DDA47E',
      textPrimary: '#F5EFE8',
    },
    categoryWheel: [
      '#DF96A8', '#8BB7DE', '#B8A2EE', '#9BA4E8', '#CE9AD4', '#E5A3B3',
      '#7EC2C4', '#DDA47E', '#8DC0A4', '#A0CB9E', '#B7C497', '#C9B199',
      '#D69CB8', '#E2AF8C', '#7FB8D6', '#959EE3', '#7EB8A6', '#E0B973', '#ABA3BD',
    ],
  },
];

export const DEFAULT_PERSONAL_THEME: PersonalThemeConfig = {
  presetId: THEME_PRESETS[0].id,
  mode: THEME_PRESETS[0].mode,
  colors: { ...THEME_PRESETS[0].colors },
};

const THEME_CACHE_KEY = 'cosmos_scholar_personal_theme_v1';

/* ============================================================================
 * COLOR MATH & WCAG CONTRAST UTILITIES
 * ========================================================================== */

export function normalizeHex(hex: string, fallback = '#FAF5EE'): string {
  const cleaned = (hex || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex, '#2A2130').slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  const r = Math.round(a.r * (1 - w) + b.r * w);
  const g = Math.round(a.g * (1 - w) + b.g * w);
  const bl = Math.round(a.b * (1 - w) + b.b * w);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function pickReadableTextOn(bgHex: string): string {
  const contrastWhite = getContrastRatio(bgHex, '#FFFDF9');
  const contrastDark = getContrastRatio(bgHex, '#1F1826');
  return contrastWhite >= contrastDark ? '#FFFDF9' : '#1F1826';
}

export function isDarkColor(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.24;
}

export function cachePersonalTheme(config: PersonalThemeConfig): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(THEME_CACHE_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadCachedPersonalTheme(): PersonalThemeConfig | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(THEME_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersonalThemeConfig>;
    if (!parsed || !parsed.colors || typeof parsed.colors.canvas !== 'string') return null;
    return {
      presetId: parsed.presetId || 'custom',
      mode: parsed.mode === 'dark' ? 'dark' : 'light',
      colors: {
        ...DEFAULT_PERSONAL_THEME.colors,
        ...parsed.colors,
      },
    };
  } catch {
    return null;
  }
}

/**
 * Applies the active PersonalThemeConfig to CSS custom properties on document.documentElement,
 * ensuring consistent colors, subtle gradients, borders, and accessible contrast across all pages.
 */
export function applyPersonalThemeToDom(config: PersonalThemeConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { colors } = config;
  const dark = config.mode === 'dark' || isDarkColor(colors.canvas);

  if (dark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const canvas = normalizeHex(colors.canvas, dark ? '#101223' : '#FAF5EE');
  const surface = normalizeHex(colors.surface, dark ? '#181B32' : '#FFFDF9');
  const accentPrimary = normalizeHex(colors.accentPrimary, dark ? '#DF96A8' : '#B56576');
  const accentSecondary = normalizeHex(colors.accentSecondary, dark ? '#B8A2EE' : '#8168A8');
  const supportSage = normalizeHex(colors.supportSage, dark ? '#8DC0A4' : '#5C826E');
  const supportBlue = normalizeHex(colors.supportBlue, dark ? '#8BB7DE' : '#567B99');
  const supportEarth = normalizeHex(colors.supportEarth, dark ? '#DDA47E' : '#B4795B');
  const textPrimary = normalizeHex(colors.textPrimary, dark ? '#F5EFE8' : '#2A2130');

  const surfaceSoft = dark ? mixHex(surface, canvas, 0.42) : mixHex(surface, canvas, 0.65);
  const sidebarBg = dark ? mixHex(canvas, surface, 0.25) : mixHex(canvas, accentPrimary, 0.045);
  const textMuted = mixHex(textPrimary, surface, dark ? 0.3 : 0.34);
  const textSoft = mixHex(textPrimary, surface, dark ? 0.48 : 0.52);
  const border = hexToRgba(accentSecondary, dark ? 0.2 : 0.17);
  const borderStrong = hexToRgba(accentPrimary, dark ? 0.42 : 0.36);

  const primaryBtnText = pickReadableTextOn(accentPrimary);
  const accentPrimaryDeep = mixHex(accentPrimary, dark ? '#FFFFFF' : '#1E1424', dark ? 0.12 : 0.18);
  const earthDeep = mixHex(supportEarth, dark ? '#FFFFFF' : '#2A180D', dark ? 0.1 : 0.18);
  const earthBtnText = pickReadableTextOn(supportEarth);

  const vars: Record<string, string> = {
    '--world-canvas': canvas,
    '--world-surface': surface,
    '--world-surface-soft': surfaceSoft,
    '--world-sidebar': sidebarBg,
    '--world-border': border,
    '--world-border-strong': borderStrong,
    '--world-text': textPrimary,
    '--world-text-muted': textMuted,
    '--world-text-soft': textSoft,
    '--world-shadow': dark
      ? '0 14px 36px -18px rgba(3, 5, 14, 0.72), 0 1px 0 rgba(255, 248, 232, 0.04) inset'
      : `0 12px 32px -18px ${hexToRgba(textPrimary, 0.16)}, 0 1px 3px ${hexToRgba(textPrimary, 0.05)}`,

    '--accent-primary': accentPrimary,
    '--accent-primary-deep': accentPrimaryDeep,
    '--accent-primary-soft': hexToRgba(accentPrimary, dark ? 0.18 : 0.12),
    '--accent-primary-text': primaryBtnText,
    '--accent-secondary': accentSecondary,
    '--accent-secondary-soft': hexToRgba(accentSecondary, dark ? 0.18 : 0.12),

    '--accent-lavender': accentSecondary,
    '--accent-lavender-soft': hexToRgba(accentSecondary, dark ? 0.16 : 0.11),
    '--accent-rose': accentPrimary,
    '--accent-rose-soft': hexToRgba(accentPrimary, dark ? 0.16 : 0.12),
    '--accent-sage': supportSage,
    '--accent-sage-soft': hexToRgba(supportSage, dark ? 0.16 : 0.12),
    '--accent-sky': supportBlue,
    '--accent-sky-soft': hexToRgba(supportBlue, dark ? 0.16 : 0.12),
    '--accent-earth': supportEarth,
    '--accent-earth-deep': earthDeep,
    '--accent-earth-text': earthBtnText,
    '--accent-brass': supportEarth,
    '--accent-brass-soft': hexToRgba(supportEarth, dark ? 0.16 : 0.12),
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
}

export function getPresetById(id: string): ThemePreset | undefined {
  return THEME_PRESETS.find((p) => p.id === id);
}
