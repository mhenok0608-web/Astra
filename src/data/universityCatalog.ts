import { UniversityCountry, UniversityProfile } from '../types/foundation';
import { USA_UNIVERSITIES } from './universitiesUsa';
import { CANADA_GERMANY_UNIVERSITIES } from './universitiesCanadaGermany';
import { CHINA_ASIA_UNIVERSITIES } from './universitiesChinaAsia';
import { EUROPE_OCEANIA_UNIVERSITIES } from './universitiesEuropeOceania';
import { ETHIOPIA_AND_GLOBAL_EXPANSION_UNIVERSITIES } from './universitiesEthiopiaGlobal';
import { CHINA_DIRECTORY_ADDITIONS } from './universitiesChina';
import { GERMANY_DIRECTORY_ADDITIONS } from './universitiesGermany';
import { CANADA_DIRECTORY_ADDITIONS } from './universitiesCanada';

function normalizeNameKey(uni: UniversityProfile): string {
  const cleanName = uni.name
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const countryKey = (uni.specificCountry ?? uni.country).toLowerCase().trim();
  return `${cleanName}|${countryKey}`;
}

function deduplicateUniversities(lists: UniversityProfile[][]): UniversityProfile[] {
  const out: UniversityProfile[] = [];
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();

  for (const list of lists) {
    for (const uni of list) {
      const key = normalizeNameKey(uni);
      if (seenIds.has(uni.id) || seenKeys.has(key)) {
        continue;
      }
      seenIds.add(uni.id);
      seenKeys.add(key);
      out.push(uni);
    }
  }
  return out;
}

const EXISTING_ALL_LEGACY = [
  ...USA_UNIVERSITIES,
  ...CANADA_GERMANY_UNIVERSITIES,
  ...CHINA_ASIA_UNIVERSITIES,
  ...EUROPE_OCEANIA_UNIVERSITIES,
  ...ETHIOPIA_AND_GLOBAL_EXPANSION_UNIVERSITIES,
];

/**
 * FOUR INDEPENDENT COUNTRY DATABASES (Deduplicated, Verified Institutions Only)
 * Existing richly audited profiles always take precedence over directory-only records.
 */
export const USA_DATABASE: UniversityProfile[] = deduplicateUniversities([
  EXISTING_ALL_LEGACY.filter((u) => u.country === 'USA'),
]);

export const CHINA_DATABASE: UniversityProfile[] = deduplicateUniversities([
  EXISTING_ALL_LEGACY.filter((u) => u.country === 'China'),
  CHINA_DIRECTORY_ADDITIONS,
]);

export const GERMANY_DATABASE: UniversityProfile[] = deduplicateUniversities([
  EXISTING_ALL_LEGACY.filter((u) => u.country === 'Germany'),
  GERMANY_DIRECTORY_ADDITIONS,
]);

export const CANADA_DATABASE: UniversityProfile[] = deduplicateUniversities([
  EXISTING_ALL_LEGACY.filter((u) => u.country === 'Canada'),
  CANADA_DIRECTORY_ADDITIONS,
]);

/** International destinations outside USA, China, Germany, and Canada */
export const GLOBAL_OTHER_DATABASE: UniversityProfile[] = deduplicateUniversities([
  EXISTING_ALL_LEGACY.filter((u) => u.country === 'Global'),
]);

/**
 * COMBINED DEDUPLICATED GLOBAL UNIVERSITY CATALOG
 * Single unified database merging USA, China, Germany, Canada, and Global destinations.
 * Every count displayed in the UI is computed dynamically from this array (never hardcoded).
 */
export const REFERENCE_UNIVERSITIES: UniversityProfile[] = deduplicateUniversities([
  USA_DATABASE,
  CANADA_DATABASE,
  GERMANY_DATABASE,
  CHINA_DATABASE,
  GLOBAL_OTHER_DATABASE,
]);

/**
 * Normalizes legacy persisted country keys (such as 'UK & Global' from earlier versions)
 * into the current Stage 5.1 UniversityCountry taxonomy without losing any stored records.
 */
export function normalizeUniversityCountry(raw: string | undefined | null): UniversityCountry {
  if (raw === 'USA' || raw === 'Canada' || raw === 'Germany' || raw === 'China' || raw === 'Global') {
    return raw;
  }
  return 'Global';
}
