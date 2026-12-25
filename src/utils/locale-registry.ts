import localesConfig from '../config/locales.json';

export type AppLocale =
  | 'en'
  | 'zh'
  | 'zh-HK'
  | 'id'
  | 'ja'
  | 'ko'
  | 'ms'
  | 'th'
  | 'hi'
  | 'da'
  | 'de'
  | 'es'
  | 'fr';

export type LocaleScript =
  | 'latin'
  | 'cjk-hans'
  | 'cjk-hant'
  | 'cjk-jp'
  | 'hangul'
  | 'thai'
  | 'devanagari';

export interface LocaleDefinition {
  readonly code: AppLocale;
  readonly nativeName: string;
  readonly ogLocale: string;
  readonly intlLocale: string;
  readonly script: LocaleScript;
  readonly acceptPrefixes: readonly string[];
}

export const LOCALE_LIST: readonly LocaleDefinition[] =
  localesConfig.locales as readonly LocaleDefinition[];

export const DEFAULT_LOCALE: AppLocale = localesConfig.defaultLocale as AppLocale;

export const LOCALE_CODES: readonly AppLocale[] = LOCALE_LIST.map(
  (entry) => entry.code,
);

const LOCALE_BY_CODE = new Map<string, LocaleDefinition>(
  LOCALE_LIST.map((entry) => [entry.code, entry]),
);

export const LANGUAGE_NAMES: Readonly<Record<AppLocale, string>> =
  Object.fromEntries(
    LOCALE_LIST.map((entry) => [entry.code, entry.nativeName]),
  ) as Readonly<Record<AppLocale, string>>;

export const OG_LOCALE_MAP: Readonly<Record<AppLocale, string>> =
  Object.fromEntries(
    LOCALE_LIST.map((entry) => [entry.code, entry.ogLocale]),
  ) as Readonly<Record<AppLocale, string>>;

export const INTL_LOCALE_MAP: Readonly<Record<AppLocale, string>> =
  Object.fromEntries(
    LOCALE_LIST.map((entry) => [entry.code, entry.intlLocale]),
  ) as Readonly<Record<AppLocale, string>>;

export const LOCALE_SCRIPT_MAP: Readonly<Record<AppLocale, LocaleScript>> =
  Object.fromEntries(
    LOCALE_LIST.map((entry) => [entry.code, entry.script]),
  ) as Readonly<Record<AppLocale, LocaleScript>>;

export function isSupportedLocale(
  value: string | undefined | null,
): value is AppLocale {
  return value != null && LOCALE_BY_CODE.has(value);
}

export function isChineseLocale(locale: string): boolean {
  return locale === 'zh' || locale === 'zh-HK';
}

export function getLocaleDefinition(locale: string): LocaleDefinition {
  return (
    LOCALE_BY_CODE.get(locale) ??
    LOCALE_BY_CODE.get(DEFAULT_LOCALE) ??
    LOCALE_LIST[0]
  );
}

export function getIntlLocale(locale: string): string {
  return getLocaleDefinition(locale).intlLocale;
}

export function getOgLocale(locale: string): string {
  return getLocaleDefinition(locale).ogLocale;
}

interface AcceptPrefixEntry {
  prefix: string;
  code: AppLocale;
}

const ACCEPT_PREFIX_ENTRIES: readonly AcceptPrefixEntry[] = LOCALE_LIST.flatMap(
  (entry) =>
    entry.acceptPrefixes.map((prefix) => ({
      prefix: prefix.toLowerCase(),
      code: entry.code,
    })),
).sort((a, b) => b.prefix.length - a.prefix.length);

interface ParsedLanguageRange {
  tag: string;
  q: number;
  order: number;
}

function parseAcceptLanguageHeader(header: string): ParsedLanguageRange[] {
  const ranges: ParsedLanguageRange[] = [];
  const parts = header.split(',');

  for (let i = 0; i < parts.length; i += 1) {
    const rawPart = parts[i].trim();
    if (!rawPart) continue;

    const segments = rawPart.split(';').map((seg) => seg.trim());
    const tag = segments[0].toLowerCase().replace(/_/g, '-');
    if (!tag || tag === '*') continue;

    let q = 1;
    let validQ = true;
    for (let j = 1; j < segments.length; j += 1) {
      const param = segments[j];
      if (param.toLowerCase().startsWith('q=')) {
        const parsed = Number(param.slice(2).trim());
        if (Number.isNaN(parsed) || parsed < 0 || parsed > 1) {
          validQ = false;
        } else {
          q = parsed;
        }
        break;
      }
    }

    if (!validQ || q <= 0) continue;
    ranges.push({ tag, q, order: i });
  }

  return ranges.sort((a, b) => (b.q !== a.q ? b.q - a.q : a.order - b.order));
}

function matchTagToLocale(tag: string): AppLocale | null {
  for (const entry of ACCEPT_PREFIX_ENTRIES) {
    if (tag === entry.prefix || tag.startsWith(`${entry.prefix}-`)) {
      return entry.code;
    }
  }
  return null;
}

/**
 * Resolve the best supported AppLocale from an RFC 9110 Accept-Language header.
 * Honors explicit `q=` quality weights and prefers more specific subtag prefixes
 * (e.g. `zh-TW` / `zh-Hant` -> `zh-HK`, `zh-CN` -> `zh`, `in-ID` -> `id`).
 */
export function detectLocaleFromAcceptLanguage(
  header: string | null | undefined,
): AppLocale {
  if (!header) return DEFAULT_LOCALE;
  const ranges = parseAcceptLanguageHeader(header);
  for (const range of ranges) {
    const matched = matchTagToLocale(range.tag);
    if (matched) return matched;
  }
  return DEFAULT_LOCALE;
}
