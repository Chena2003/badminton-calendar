import { isChineseLocale } from './locale-registry';

export interface RaceNameLike {
  name: string;
  englishName?: string;
  localeKey?: string;
}

export interface RaceLocationLike {
  location?: string;
  englishLocation?: string;
  locationTbc?: boolean;
}

export type TranslatorLike = ((key: string) => string) & {
  has?: (key: string) => boolean;
};

const TBC_EXACT_VALUES = new Set([
  'tbc',
  'city tbc',
  'to be confirmed',
  '举办城市待定',
  '舉辦城市待定',
  '待定',
]);

const TBC_SLUGS = new Set(['tbc', 'city-tbc', 'to-be-confirmed']);

const LOCATION_ALIASES: Readonly<Record<string, string>> = {
  'mulheim-an-der-ruhr': 'mulheim',
  'new-delhi-india': 'new-delhi',
  'huelva-spain': 'huelva',
  'horsens-denmark': 'horsens',
};

export function isTbcLocationValue(value: string | undefined | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return TBC_EXACT_VALUES.has(trimmed.toLowerCase());
}

/**
 * Normalize a raw English/international city string into a canonical dictionary key.
 * Strips diacritics (NFD), lowercases, collapses non-alphanumerics to `-`,
 * and resolves cross-season aliases (e.g. "Mülheim an der Ruhr" -> "mulheim").
 * Returns `null` for empty or TBC placeholder values.
 */
export function normalizeLocationKey(
  rawLocation: string | undefined | null,
): string | null {
  if (!rawLocation) return null;
  const trimmed = rawLocation.trim();
  if (!trimmed || isTbcLocationValue(trimmed)) return null;

  const slug = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!slug || TBC_SLUGS.has(slug)) return null;
  return LOCATION_ALIASES[slug] ?? slug;
}

function extractAllSectionRecord(
  messages: unknown,
  sectionKey: string,
): Record<string, string> {
  if (!messages || typeof messages !== 'object') return {};
  const allSection = (messages as Record<string, unknown>).All;
  if (!allSection || typeof allSection !== 'object') return {};
  const target = (allSection as Record<string, unknown>)[sectionKey];
  if (!target || typeof target !== 'object') return {};

  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(target as Record<string, unknown>)) {
    if (typeof value === 'string') {
      result[key] = value;
    }
  }
  return result;
}

export function extractLocations(messages: unknown): Record<string, string> {
  return extractAllSectionRecord(messages, 'locations');
}

export function extractRaceNamesMap(messages: unknown): Record<string, string> {
  return extractAllSectionRecord(messages, 'races');
}

export function tryTranslateKey(
  t: TranslatorLike,
  key: string,
): string | undefined {
  if (typeof t.has === 'function') {
    return t.has(key) ? t(key) : undefined;
  }
  const translated = t(key);
  if (
    !translated ||
    translated === `All.${key}` ||
    translated.endsWith(' is not yet translated')
  ) {
    return undefined;
  }
  return translated;
}

/**
 * Resolve a localized host city from a static locations dictionary.
 * Returns `undefined` when the city is TBC so callers can render their own TBC label
 * or omit `location` in structured data.
 */
export function resolveLocalizedLocation(
  race: RaceLocationLike,
  locale: string,
  locationsMap?: Readonly<Record<string, string>>,
): string | undefined {
  if (
    race.locationTbc ||
    isTbcLocationValue(race.englishLocation) ||
    isTbcLocationValue(race.location)
  ) {
    return undefined;
  }

  const cityKey = normalizeLocationKey(race.englishLocation || race.location);
  if (cityKey && locationsMap?.[cityKey]) {
    return locationsMap[cityKey];
  }

  if (isChineseLocale(locale)) {
    return race.location || race.englishLocation || undefined;
  }
  return race.englishLocation || race.location || undefined;
}

/**
 * Resolve a localized host city using a `next-intl` translator function (`All` namespace).
 */
export function resolveLocalizedLocationWithTranslator(
  race: RaceLocationLike,
  locale: string,
  t: TranslatorLike,
): string | undefined {
  if (
    race.locationTbc ||
    isTbcLocationValue(race.englishLocation) ||
    isTbcLocationValue(race.location)
  ) {
    return undefined;
  }

  const cityKey = normalizeLocationKey(race.englishLocation || race.location);
  if (cityKey) {
    const key = `locations.${cityKey}`;
    if (typeof t.has === 'function') {
      if (t.has(key)) return t(key);
    } else {
      const translated = tryTranslateKey(t, key);
      // Avoid echoing raw mock key `locations.<slug>` when fallback is cleaner in unit tests
      if (translated && translated !== key) {
        return translated;
      }
    }
  }

  if (isChineseLocale(locale)) {
    return race.location || race.englishLocation || undefined;
  }
  return race.englishLocation || race.location || undefined;
}

/**
 * Resolve a localized tournament name from a static race-names dictionary.
 * Fixes non-Chinese locales falling back to Chinese when a key is absent.
 */
export function resolveLocalizedRaceName(
  race: RaceNameLike,
  locale: string,
  raceNamesMap?: Readonly<Record<string, string>>,
): string {
  if (race.localeKey && raceNamesMap?.[race.localeKey]) {
    return raceNamesMap[race.localeKey];
  }
  if (isChineseLocale(locale)) {
    return race.name || race.englishName || '';
  }
  return race.englishName || race.name || '';
}

/**
 * Resolve a localized tournament name using a `next-intl` translator function (`All` namespace).
 */
export function resolveLocalizedRaceNameWithTranslator(
  race: RaceNameLike,
  locale: string,
  t: TranslatorLike,
): string {
  if (race.localeKey) {
    const translated = tryTranslateKey(t, `races.${race.localeKey}`);
    if (translated) return translated;
  }
  if (isChineseLocale(locale)) {
    return race.name || race.englishName || '';
  }
  return race.englishName || race.name || '';
}
