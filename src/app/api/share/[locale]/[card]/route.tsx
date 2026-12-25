import fs from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { getMessages, getTranslations } from 'next-intl/server';
import { calendarConfig, loadCalendarYear } from '../../../../../utils/calendar-data';
import {
  DEFAULT_LOCALE,
  getIntlLocale,
  isSupportedLocale,
  LOCALE_CODES,
  LOCALE_SCRIPT_MAP,
  type LocaleScript,
} from '../../../../../utils/locale-registry';
import {
  extractRaceNamesMap,
  resolveLocalizedRaceName,
} from '../../../../../utils/location-i18n';
import {
  getTournamentDateRange,
  type SeasonDataset,
  type TournamentRecord,
} from '../../../../../utils/structured-data';

export const dynamic = 'force-static';
export const dynamicParams = false;

// 2x HiDPI OpenGraph resolution (exact 1.905:1 aspect ratio) for razor-sharp rendering.
const CARD_WIDTH = 2400;
const CARD_HEIGHT = 1260;

interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: 'normal';
}

interface HighlightRow {
  name: string;
  date: string;
  dotColor: string;
}

// Use the sharp-generated 180x180 centered-calendar app icon at native 1:1 pixels
// so the calendar frame stays optically centered and Satori performs zero blurry resampling.
const CENTERED_LOGO_DATA_URI = (() => {
  const iconPath = path.join(
    process.cwd(),
    '_public',
    'badminton',
    'apple-touch-icon.png',
  );
  const base64 = fs.readFileSync(iconPath).toString('base64');
  return `data:image/png;base64,${base64}`;
})();

// Satori uses opentype.js without HarfBuzz Indic shaping, so Devanagari vowel matras
// (e.g. U+093F) and conjuncts cannot be reordered accurately; those cards use clean
// English fallback copy with Satori's built-in Latin font instead of broken glyphs.
const SCRIPT_FONT_FAMILY: Partial<Record<LocaleScript, string>> = {
  'cjk-hans': 'Noto Sans SC',
  'cjk-hant': 'Noto Sans TC',
  'cjk-jp': 'Noto Sans JP',
  hangul: 'Noto Sans KR',
  thai: 'Noto Sans Thai',
};

const ENGLISH_FALLBACK_SCRIPTS = new Set<LocaleScript>(['devanagari']);

// Legacy Safari UA instructs Google Fonts CSS2 API to serve Satori-compatible TrueType (.ttf).
const GOOGLE_FONTS_TTF_UA =
  'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1';

const FONT_FETCH_TIMEOUT_MS = 8000;
const fontSubsetCache = new Map<string, Promise<OgFont[]>>();
const localeCharUnionCache = new Map<string, Promise<string>>();

const PRIORITY_HIGHLIGHT_KEYS = [
  'malaysia-open',
  'all-england-open',
  'sudirman-cup',
  'thomas-and-uber-cup',
  'indonesia-open',
  'world-championships',
  'china-open',
  'denmark-open',
  'world-tour-finals',
];

function deduplicateChars(text: string): string {
  return Array.from(new Set(Array.from(text))).sort().join('');
}

async function fetchCssAndFontsOnce(
  family: string,
  uniqueChars: string,
): Promise<OgFont[]> {
  const familyParam = encodeURIComponent(family).replace(/%20/g, '+');
  const cssUrl = `https://fonts.googleapis.com/css2?family=${familyParam}:wght@400;700&text=${encodeURIComponent(uniqueChars)}`;
  const cssRes = await fetch(cssUrl, {
    headers: { 'User-Agent': GOOGLE_FONTS_TTF_UA },
    signal: AbortSignal.timeout(FONT_FETCH_TIMEOUT_MS),
  });
  if (!cssRes.ok) {
    throw new Error(`Google Fonts CSS HTTP ${cssRes.status}`);
  }

  const css = await cssRes.text();
  const pattern =
    /font-weight:\s*(400|700);[\s\S]*?src:\s*url\(([^)]+)\)\s*format\(['"]?(?:truetype|opentype|woff)['"]?\)/g;
  const entries = Array.from(css.matchAll(pattern));
  if (entries.length === 0) {
    throw new Error('No TTF/OTF/WOFF URLs matched');
  }

  const loaded = await Promise.all(
    entries.map(async (match): Promise<OgFont | null> => {
      const weight = Number(match[1]) === 700 ? 700 : 400;
      const fontUrl = match[2].replace(/^['"]|['"]$/g, '');
      const fontRes = await fetch(fontUrl, {
        signal: AbortSignal.timeout(FONT_FETCH_TIMEOUT_MS),
      });
      if (!fontRes.ok) return null;
      const data = await fontRes.arrayBuffer();
      return {
        name: family,
        data,
        weight,
        style: 'normal',
      };
    }),
  );

  return loaded.filter((item): item is OgFont => item !== null);
}

async function fetchGoogleFontSubsets(
  family: string,
  text: string,
): Promise<OgFont[]> {
  const uniqueChars = deduplicateChars(text);
  const cacheKey = `${family}::${uniqueChars}`;
  const cached = fontSubsetCache.get(cacheKey);
  if (cached) return cached;

  const task = (async (): Promise<OgFont[]> => {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const result = await fetchCssAndFontsOnce(family, uniqueChars);
        if (result.length > 0) return result;
      } catch (error) {
        if (attempt === 2) {
          console.warn(
            `[og-share] Failed to load subset font ${family}; falling back cleanly.`,
            error instanceof Error ? error.message : error,
          );
        }
      }
    }
    return [];
  })();

  fontSubsetCache.set(cacheKey, task);
  return task;
}

function dotColorForRace(race: TournamentRecord): string {
  if (race.type === 'championship') return '#60a5fa';
  if (race.type === 'finals' || race.category === '1000') return '#fbbf24';
  if (race.category === '750') return '#818cf8';
  return '#34d399';
}

function pickSeasonHighlights(
  seasonData: SeasonDataset,
  locale: string,
  raceNames: Record<string, string>,
): HighlightRow[] {
  const picked: TournamentRecord[] = [];
  const used = new Set<string>();

  for (const key of PRIORITY_HIGHLIGHT_KEYS) {
    if (picked.length >= 4) break;
    const found = seasonData.races.find(
      (race) => race.localeKey === key && !race.canceled && !used.has(race.slug),
    );
    if (found) {
      picked.push(found);
      used.add(found.slug);
    }
  }

  for (const race of seasonData.races) {
    if (picked.length >= 4) break;
    if (race.isMajor && !race.canceled && !used.has(race.slug)) {
      picked.push(race);
      used.add(race.slug);
    }
  }

  picked.sort((a, b) => {
    const aStart = getTournamentDateRange(a).startDate ?? '';
    const bStart = getTournamentDateRange(b).startDate ?? '';
    return aStart.localeCompare(bStart);
  });

  return picked.map((race) => {
    const start = getTournamentDateRange(race).startDate ?? '';
    const shortDate =
      start.length >= 10 ? `${start.slice(5, 7)}/${start.slice(8, 10)}` : 'TBC';
    return {
      name: resolveLocalizedRaceName(race, locale, raceNames),
      date: shortDate,
      dotColor: dotColorForRace(race),
    };
  });
}

async function collectLocaleCardCharacters(locale: string): Promise<string> {
  const cached = localeCharUnionCache.get(locale);
  if (cached) return cached;

  const task = (async (): Promise<string> => {
    const [t, messages, seasons] = await Promise.all([
      getTranslations({ locale, namespace: 'All' }),
      getMessages({ locale }),
      Promise.all(
        calendarConfig.availableYears.map(
          async (y) => (await loadCalendarYear(y)) as SeasonDataset,
        ),
      ),
    ]);
    const raceNames = extractRaceNamesMap(messages);
    const parts: string[] = [
      t('badminton.title'),
      t('share.subscribe.title'),
      t('share.subscribe.description'),
      t('download.webcalTitle'),
      t('download.gcalTitle'),
      t('download.icsTitle'),
      calendarConfig.url,
      'BWF Calendar Super 1000 750 500 Finals Apple Google Outlook ICS · / 0123456789',
    ];

    for (let i = 0; i < calendarConfig.availableYears.length; i += 1) {
      const y = String(calendarConfig.availableYears[i]);
      const season = seasons[i];
      parts.push(
        y,
        t('share.season.title', { year: y }),
        t('share.season.description', { year: y }),
        t('calendarView.eventCount', { count: season.races.length }),
        ...pickSeasonHighlights(season, locale, raceNames).map(
          (h) => `${h.name}${h.date}`,
        ),
      );
    }

    return deduplicateChars(parts.join(''));
  })();

  localeCharUnionCache.set(locale, task);
  return task;
}

function resolveTitleFontSize(title: string, locale: string): number {
  if (title.length > 30) return 88;
  if (title.length > 18 || locale === 'ja' || locale === 'ko') return 100;
  return 114;
}

export function generateStaticParams() {
  const cards = [
    'subscribe.png',
    ...calendarConfig.availableYears.map((year) => `${year}.png`),
  ];
  return LOCALE_CODES.flatMap((locale) =>
    cards.map((card) => ({ locale, card })),
  );
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string; card: string }> },
) {
  const { locale, card } = await params;
  const subscribe = card === 'subscribe.png';
  const year = card.slice(0, -4);
  const numericYear = Number(year);
  const section = subscribe ? 'share.subscribe' : 'share.season';
  const siteUrl = calendarConfig.url;

  const script = isSupportedLocale(locale)
    ? LOCALE_SCRIPT_MAP[locale]
    : 'latin';
  const useEnglishFallbackFirst = ENGLISH_FALLBACK_SCRIPTS.has(script);
  let effectiveLocale = useEnglishFallbackFirst ? DEFAULT_LOCALE : locale;

  let [t, messages] = await Promise.all([
    getTranslations({ locale: effectiveLocale, namespace: 'All' }),
    getMessages({ locale: effectiveLocale }),
  ]);

  let seasonData: SeasonDataset | null = null;
  if (!subscribe && calendarConfig.availableYears.includes(numericYear)) {
    seasonData = (await loadCalendarYear(numericYear)) as SeasonDataset;
  }

  let brandTitle = t('badminton.title');
  let cardTitle = t(`${section}.title`, { year });
  let cardDescription = t(`${section}.description`, { year });
  let eventCountLabel = seasonData
    ? t('calendarView.eventCount', { count: seasonData.races.length })
    : '';
  let highlights: HighlightRow[] = seasonData
    ? pickSeasonHighlights(seasonData, effectiveLocale, extractRaceNamesMap(messages))
    : [];
  let subscribeHighlights = [
    t('download.webcalTitle'),
    t('download.gcalTitle'),
    t('download.icsTitle'),
  ];

  const fontFamily = useEnglishFallbackFirst
    ? undefined
    : SCRIPT_FONT_FAMILY[script];
  let fonts: OgFont[] = [];

  if (fontFamily) {
    const localeChars = await collectLocaleCardCharacters(effectiveLocale);
    fonts = await fetchGoogleFontSubsets(fontFamily, localeChars);

    if (fonts.length === 0) {
      effectiveLocale = DEFAULT_LOCALE;
      [t, messages] = await Promise.all([
        getTranslations({ locale: DEFAULT_LOCALE, namespace: 'All' }),
        getMessages({ locale: DEFAULT_LOCALE }),
      ]);
      brandTitle = t('badminton.title');
      cardTitle = t(`${section}.title`, { year });
      cardDescription = t(`${section}.description`, { year });
      eventCountLabel = seasonData
        ? t('calendarView.eventCount', { count: seasonData.races.length })
        : '';
      highlights = seasonData
        ? pickSeasonHighlights(
            seasonData,
            DEFAULT_LOCALE,
            extractRaceNamesMap(messages),
          )
        : [];
      subscribeHighlights = [
        t('download.webcalTitle'),
        t('download.gcalTitle'),
        t('download.icsTitle'),
      ];
    }
  }

  const activeFontFamily =
    fonts.length > 0 && fontFamily ? `"${fontFamily}", sans-serif` : undefined;
  const titleFontSize = resolveTitleFontSize(cardTitle, effectiveLocale);
  const wordBreakStyle =
    effectiveLocale === 'ko' ? ({ wordBreak: 'keep-all' } as const) : {};

  const bgGradient = subscribe
    ? 'linear-gradient(135deg, #061b1c 0%, #0b3331 52%, #072221 100%)'
    : 'linear-gradient(135deg, #071c12 0%, #0e3522 52%, #092317 100%)';

  const tierPills = subscribe
    ? [
        { label: 'Apple Calendar', dot: '#34d399' },
        { label: 'Google Calendar', dot: '#60a5fa' },
        { label: 'Outlook · ICS', dot: '#fbbf24' },
      ]
    : [
        { label: 'Super 1000', dot: '#fbbf24' },
        { label: 'Super 750', dot: '#818cf8' },
        { label: 'Super 500', dot: '#34d399' },
        { label: 'BWF Finals', dot: '#f87171' },
      ];

  const miniCalDots = [
    '#fbbf24', '#fbbf24', null, null, '#818cf8', null, null,
    null, '#34d399', '#34d399', '#60a5fa', '#60a5fa', '#60a5fa', '#ef4444',
    null, null, '#fbbf24', '#fbbf24', '#fbbf24', null, '#ef4444',
  ];

  return new ImageResponse(
    <div
      lang={getIntlLocale(effectiveLocale)}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        backgroundImage: bgGradient,
        color: '#ffffff',
        overflow: 'hidden',
        ...(activeFontFamily ? { fontFamily: activeFontFamily } : {}),
        ...wordBreakStyle,
      }}
    >
      {/* Top brand accent bar */}
      <div
        style={{
          width: '100%',
          height: 12,
          display: 'flex',
          backgroundImage: subscribe
            ? 'linear-gradient(90deg, #00C65E 0%, #2dd4bf 55%, #fbbf24 100%)'
            : 'linear-gradient(90deg, #00C65E 0%, #218a3d 55%, #fbbf24 100%)',
        }}
      />

      {/* Ambient emerald & warm gold glows */}
      <div
        style={{
          position: 'absolute',
          top: -240,
          right: -160,
          width: 1240,
          height: 1240,
          borderRadius: 9999,
          display: 'flex',
          backgroundImage:
            'radial-gradient(circle, rgba(0, 198, 94, 0.22) 0%, rgba(0, 166, 81, 0.06) 45%, rgba(0, 0, 0, 0) 72%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -320,
          right: 240,
          width: 960,
          height: 960,
          borderRadius: 9999,
          display: 'flex',
          backgroundImage:
            'radial-gradient(circle, rgba(251, 191, 36, 0.14) 0%, rgba(0, 0, 0, 0) 68%)',
        }}
      />

      {/* Crisp badminton court lines watermark */}
      <svg
        width="880"
        height="1260"
        viewBox="0 0 440 630"
        fill="none"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          opacity: 0.08,
        }}
      >
        <rect x="60" y="24" width="340" height="582" stroke="#ffffff" strokeWidth="2" />
        <line x1="90" y1="24" x2="90" y2="606" stroke="#ffffff" strokeWidth="1.5" />
        <line x1="370" y1="24" x2="370" y2="606" stroke="#ffffff" strokeWidth="1.5" />
        <line x1="60" y1="315" x2="400" y2="315" stroke="#fbbf24" strokeWidth="3" />
        <line x1="60" y1="210" x2="400" y2="210" stroke="#ffffff" strokeWidth="1.5" />
        <line x1="60" y1="420" x2="400" y2="420" stroke="#ffffff" strokeWidth="1.5" />
        <line x1="230" y1="24" x2="230" y2="210" stroke="#ffffff" strokeWidth="1.5" />
        <line x1="230" y1="420" x2="230" y2="606" stroke="#ffffff" strokeWidth="1.5" />
      </svg>

      {/* Main Content Container */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '84px 108px 80px 108px',
          position: 'relative',
        }}
      >
        {/* Top Header Row: Centered 1:1 180x180 App Icon + Brand Title + Right Pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
            <div
              style={{
                width: 180,
                height: 180,
                borderRadius: 42,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#218a3d',
                border: '3px solid rgba(255, 255, 255, 0.28)',
                boxShadow: '0 20px 48px rgba(0, 0, 0, 0.36)',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={CENTERED_LOGO_DATA_URI}
                alt=""
                width={180}
                height={180}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span
                style={{
                  fontSize: 52,
                  fontWeight: 700,
                  color: '#ffffff',
                  letterSpacing: '0.01em',
                }}
              >
                {brandTitle}
              </span>
              <span
                style={{
                  fontSize: 34,
                  fontWeight: 400,
                  color: '#86efac',
                }}
              >
                {siteUrl}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              padding: '18px 36px',
              borderRadius: 9999,
              backgroundColor: 'rgba(255, 255, 255, 0.09)',
              border: '2px solid rgba(255, 255, 255, 0.18)',
              fontSize: 36,
              fontWeight: 700,
              color: '#dcfce7',
            }}
          >
            <div
              style={{
                width: 20,
                height: 20,
                borderRadius: 9999,
                backgroundColor: '#00C65E',
                display: 'flex',
              }}
            />
            <span>{subscribe ? 'BWF · ICS' : `BWF ${year}`}</span>
          </div>
        </div>

        {/* Middle 2-Column Hero */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 80,
            marginTop: 20,
            marginBottom: 20,
          }}
        >
          {/* Left Copy Column */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: 1252,
            }}
          >
            <div
              style={{
                fontSize: titleFontSize,
                lineHeight: 1.18,
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '-0.01em',
              }}
            >
              {cardTitle}
            </div>
            <div
              style={{
                marginTop: 40,
                fontSize: 46,
                lineHeight: 1.5,
                fontWeight: 400,
                color: '#d4e8dc',
              }}
            >
              {cardDescription}
            </div>
          </div>

          {/* Right Glassmorphic Visual Card */}
          <div
            style={{
              width: 852,
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 48,
              padding: '52px 56px',
              backgroundColor: 'rgba(255, 255, 255, 0.07)',
              border: '2px solid rgba(255, 255, 255, 0.16)',
              boxShadow: '0 44px 96px rgba(0, 0, 0, 0.36)',
            }}
          >
            {subscribe ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingBottom: 32,
                    borderBottom: '2px solid rgba(255, 255, 255, 0.14)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
                    <div
                      style={{
                        width: 120,
                        height: 120,
                        borderRadius: 30,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#218a3d',
                        border: '2px solid rgba(255, 255, 255, 0.25)',
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={CENTERED_LOGO_DATA_URI}
                        alt=""
                        width={120}
                        height={120}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <span
                        style={{
                          fontSize: 44,
                          fontWeight: 700,
                          color: '#ffffff',
                        }}
                      >
                        BWF Calendar
                      </span>
                      <span
                        style={{
                          fontSize: 30,
                          fontWeight: 400,
                          color: '#86efac',
                        }}
                      >
                        {calendarConfig.subscriptionYears.join(' · ')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mini schedule matrix echoing the 12-month calendar view */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 16,
                    padding: '24px 28px',
                    borderRadius: 28,
                    backgroundColor: 'rgba(0, 0, 0, 0.24)',
                    border: '2px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  {miniCalDots.map((dot, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: 80,
                        height: 56,
                        borderRadius: 14,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: dot
                          ? 'rgba(255, 255, 255, 0.09)'
                          : 'rgba(255, 255, 255, 0.03)',
                      }}
                    >
                      <div
                        style={{
                          width: dot ? 20 : 12,
                          height: dot ? 20 : 12,
                          borderRadius: 9999,
                          backgroundColor: dot ?? 'rgba(255, 255, 255, 0.14)',
                          display: 'flex',
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {subscribeHighlights.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 20,
                        fontSize: 34,
                        fontWeight: 400,
                        color: '#e5f4eb',
                      }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 9999,
                          backgroundColor: 'rgba(0, 198, 94, 0.22)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <svg width="26" height="26" viewBox="0 0 12 12" fill="none">
                          <path
                            d="M2.2 6.3L4.8 8.9L9.8 3.5"
                            stroke="#4ade80"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      <span
                        style={{
                          maxWidth: 650,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    paddingBottom: 32,
                    marginBottom: 32,
                    borderBottom: '2px solid rgba(255, 255, 255, 0.14)',
                  }}
                >
                  <span
                    style={{
                      fontSize: 88,
                      fontWeight: 700,
                      color: '#ffffff',
                      lineHeight: 1,
                    }}
                  >
                    {year}
                  </span>
                  {eventCountLabel && (
                    <span
                      style={{
                        fontSize: 34,
                        fontWeight: 700,
                        color: '#86efac',
                        padding: '10px 24px',
                        borderRadius: 9999,
                        backgroundColor: 'rgba(0, 198, 94, 0.18)',
                      }}
                    >
                      {eventCountLabel}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
                  {highlights.map((row, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 24,
                        padding: '20px 28px',
                        borderRadius: 24,
                        backgroundColor: 'rgba(0, 0, 0, 0.24)',
                        border: '2px solid rgba(255, 255, 255, 0.09)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 20,
                          maxWidth: 544,
                        }}
                      >
                        <div
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 9999,
                            backgroundColor: row.dotColor,
                            flexShrink: 0,
                            display: 'flex',
                          }}
                        />
                        <span
                          style={{
                            fontSize: 36,
                            fontWeight: 700,
                            color: '#f0faf4',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {row.name}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: 32,
                          fontWeight: 700,
                          color: '#86efac',
                          flexShrink: 0,
                        }}
                      >
                        {row.date}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Tier Chips Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
          }}
        >
          {tierPills.map((pill) => (
            <div
              key={pill.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '14px 28px',
                borderRadius: 20,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '2px solid rgba(255, 255, 255, 0.14)',
                fontSize: 32,
                fontWeight: 700,
                color: '#e5f4ec',
              }}
            >
              <div
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 9999,
                  backgroundColor: pill.dot,
                  display: 'flex',
                }}
              />
              <span>{pill.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>,
    {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      ...(fonts.length > 0 ? { fonts } : {}),
    },
  );
}
