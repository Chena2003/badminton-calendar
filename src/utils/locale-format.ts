import { getIntlLocale, isChineseLocale } from './locale-registry';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Mon 2027-01-04 through Sun 2027-01-10 in UTC for stable Monday-first weekday lists.
const MONDAY_TO_SUNDAY_UTC = [4, 5, 6, 7, 8, 9, 10].map(
  (day) => new Date(Date.UTC(2027, 0, day)),
);

const NARROW_WEEKDAY_LOCALES = new Set(['zh', 'zh-HK', 'ja', 'ko', 'th', 'hi']);

// Node and browser ICU versions ship slightly different CLDR Hindi short-month
// abbreviations (e.g. अक्तू॰ vs अक्टू॰), which causes React hydration mismatches.
const HI_SHORT_MONTHS = [
  'जन.',
  'फ़र.',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुल.',
  'अग.',
  'सित.',
  'अक्तू.',
  'नव.',
  'दिस.',
] as const;

const HI_FULL_MONTHS = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्तूबर',
  'नवंबर',
  'दिसंबर',
] as const;

function extractNumericMonthDay(
  date: Date,
  timeZone: string,
): { month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    month: 'numeric',
    day: 'numeric',
    calendar: 'gregory',
    timeZone,
  }).formatToParts(date);
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '1');
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? '1');
  return { month, day };
}

function parseDateInput(
  value: string | Date,
): { date: Date; isDateOnly: boolean } {
  if (value instanceof Date) {
    return { date: value, isDateOnly: false };
  }
  if (DATE_ONLY_PATTERN.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return { date: new Date(Date.UTC(y, m - 1, d)), isDateOnly: true };
  }
  return { date: new Date(value), isDateOnly: false };
}

function resolveSafeTimeZone(
  isDateOnly: boolean,
  timeZone?: string,
): string {
  if (isDateOnly) return 'UTC';
  if (!timeZone) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return timeZone;
  } catch {
    return 'UTC';
  }
}

function capitalizeFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Format a short calendar date (e.g. "4 Mar", "3月4日", "3월 4일", "4 มี.ค.", "4. März").
 * Always passes an explicit `timeZone` (`UTC` for date-only `YYYY-MM-DD` strings)
 * and fixed BCP-47 locale tag to guarantee SSR/CSR hydration parity.
 */
export function formatShortDate(
  value: string | Date,
  locale: string,
  timeZone?: string,
): string {
  const { date, isDateOnly } = parseDateInput(value);
  if (Number.isNaN(date.getTime())) return typeof value === 'string' ? value : '';

  const tz = resolveSafeTimeZone(isDateOnly, timeZone);
  if (locale === 'hi') {
    const { month, day } = extractNumericMonthDay(date, tz);
    return `${day} ${HI_SHORT_MONTHS[month - 1] ?? ''}`.trim();
  }
  // Keep existing "4 Mar" / "10 Aug" day-first English convention.
  const intlLocale = locale === 'en' ? 'en-GB' : getIntlLocale(locale);

  return new Intl.DateTimeFormat(intlLocale, {
    month: 'short',
    day: 'numeric',
    calendar: 'gregory',
    timeZone: tz,
  }).format(date);
}

/**
 * Format a clock time (12-hour or 24-hour) with explicit `timeZone`.
 */
export function formatTime(
  value: string | Date,
  locale: string,
  timeFormat: 12 | 24,
  timeZone?: string,
): string {
  const { date, isDateOnly } = parseDateInput(value);
  if (Number.isNaN(date.getTime())) return '';

  const tz = resolveSafeTimeZone(isDateOnly, timeZone);
  const intlLocale = getIntlLocale(locale);

  if (timeFormat === 12) {
    return new Intl.DateTimeFormat(intlLocale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      calendar: 'gregory',
      timeZone: tz,
    }).format(date);
  }

  return new Intl.DateTimeFormat(intlLocale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    calendar: 'gregory',
    timeZone: tz,
  }).format(date);
}

/**
 * Format combined short date + time for timestamped sessions.
 */
export function formatShortDateTime(
  value: string | Date,
  locale: string,
  timeFormat: 12 | 24,
  timeZone?: string,
): string {
  return `${formatShortDate(value, locale, timeZone)} ${formatTime(value, locale, timeFormat, timeZone)}`;
}

/**
 * Format a short weekday label for a `YYYY-MM-DD` date string (e.g. "Thu", "周四", "木", "목").
 */
export function formatWeekdayShort(dateStr: string, locale: string): string {
  const { date } = parseDateInput(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  const intlLocale = getIntlLocale(locale);

  return new Intl.DateTimeFormat(intlLocale, {
    weekday: 'short',
    calendar: 'gregory',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Return Monday-to-Sunday compact weekday labels for the 7-column calendar grid.
 */
export function formatWeekdayNarrowList(locale: string): string[] {
  const intlLocale = getIntlLocale(locale);
  const style: 'narrow' | 'short' = NARROW_WEEKDAY_LOCALES.has(locale)
    ? 'narrow'
    : 'short';
  const formatter = new Intl.DateTimeFormat(intlLocale, {
    weekday: style,
    calendar: 'gregory',
    timeZone: 'UTC',
  });

  return MONDAY_TO_SUNDAY_UTC.map((d) =>
    formatter.format(d).replace(/\.$/, ''),
  );
}

/**
 * Format a full month + year title (e.g. "March 2027", "2027年3月", "2027년 3월", "มีนาคม 2027").
 * Uses the Gregorian calendar across all locales so Thai years match the Gregorian season.
 */
export function formatMonthTitle(
  year: number,
  month1To12: number,
  locale: string,
): string {
  if (month1To12 < 1 || month1To12 > 12) return String(year);
  if (locale === 'hi') {
    return `${HI_FULL_MONTHS[month1To12 - 1]} ${year}`;
  }
  const date = new Date(Date.UTC(year, month1To12 - 1, 1));
  const intlLocale = getIntlLocale(locale);

  return new Intl.DateTimeFormat(intlLocale, {
    month: 'long',
    year: 'numeric',
    calendar: 'gregory',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Format a standalone month name for 12-month calendar card headers.
 * Preserves numeric "1月"–"12月" for Chinese locales and capitalizes lowercase Latin month names.
 */
export function formatCalendarMonthName(
  year: number,
  month1To12: number,
  locale: string,
): string {
  if (isChineseLocale(locale)) {
    return `${month1To12}月`;
  }
  if (locale === 'hi') {
    return HI_FULL_MONTHS[month1To12 - 1] ?? String(month1To12);
  }
  const date = new Date(Date.UTC(year, month1To12 - 1, 1));
  const intlLocale = getIntlLocale(locale);
  const formatted = new Intl.DateTimeFormat(intlLocale, {
    month: 'long',
    calendar: 'gregory',
    timeZone: 'UTC',
  }).format(date);
  return capitalizeFirst(formatted);
}

/**
 * Format a full date + weekday header for calendar hover cards and daily modals.
 */
export function formatFullDateHeader(iso: string, locale: string): string {
  const { date } = parseDateInput(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const intlLocale = getIntlLocale(locale);

  return new Intl.DateTimeFormat(intlLocale, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    calendar: 'gregory',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Format a readable localized date range between two ISO dates.
 */
export function formatReadableDateRange(
  startIso: string,
  endIso: string,
  locale: string,
): string {
  const startLabel = formatShortDate(startIso, locale);
  if (!endIso || startIso === endIso) return startLabel;
  const endLabel = formatShortDate(endIso, locale);
  if (startLabel === endLabel) return startLabel;
  return `${startLabel} – ${endLabel}`;
}
