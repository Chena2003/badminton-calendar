import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { NextRequest } from 'next/server';
import robots from '../app/robots';
import sitemap from '../app/sitemap';
import { getPageUpdates } from '../utils/page-updates';
import { getSuper1000Overview, loadAllTournaments } from '../utils/tournament-pages';
import middleware from '../middleware';
import { GET as getLlmsTxt } from '../app/llms.txt/route';
import { GET as getLlmsFullTxt } from '../app/llms-full.txt/route';
import { GET as getIcsCalendar } from '../app/api/badminton-calendar/route';
import { generateMetadata as homeMetadata } from '../app/[locale]/page';
import { generateMetadata as seasonMetadata } from '../app/[locale]/year/[year]/page';
import { generateMetadata as zoneMetadata } from '../app/[locale]/timezone/[timezone]/page';
import { generateMetadata as tournamentMetadata } from '../app/[locale]/tournament/[slug]/page';
import { generateMetadata as super1000Metadata } from '../app/[locale]/series/super-1000/page';
import { generateMetadata as guideMetadata } from '../app/[locale]/guide/page';
import {
  calendarConfig,
  getDefaultDisplayYear,
  loadCalendarYear,
} from '../utils/calendar-data';
import {
  detectLocaleFromAcceptLanguage,
  LOCALE_CODES,
  OG_LOCALE_MAP,
} from '../utils/locale-registry';
import {
  normalizeLocationKey,
  resolveLocalizedLocation,
  resolveLocalizedRaceName,
} from '../utils/location-i18n';
import {
  formatMonthTitle,
  formatShortDate,
  formatWeekdayNarrowList,
} from '../utils/locale-format';
import {
  buildSeasonGraphJsonLd,
  buildTournamentDetailGraphJsonLd,
  serializeJsonLd,
  type SeasonDataset,
} from '../utils/structured-data';

vi.mock('next-intl/server', async () => {
  const { createTranslator } = await vi.importActual<typeof import('next-intl')>('next-intl');
  const messages = (await import('../../locales/zh/localization.json')).default;
  return {
    getTranslations: (options?: { locale?: string } | string) => {
      const locale = typeof options === 'object' && options.locale ? options.locale : 'zh';
      const bundle = JSON.parse(fs.readFileSync(
        path.resolve(process.cwd(), 'locales', locale, 'localization.json'), 'utf8',
      ));
      return createTranslator({ locale, messages: bundle, namespace: 'All' });
    },
    getMessages: () => messages,
  };
});

describe('calendar search metadata', () => {
  const home = `https://${calendarConfig.url}/zh`;
  const locale = 'zh';

  test.each(LOCALE_CODES)('keeps %s subscription and season metadata distinct', async (code) => {
    const current = await homeMetadata({ params: Promise.resolve({ locale: code }) });
    const origin = `https://${calendarConfig.url}${code === 'en' ? '' : '/' + code}`;
    expect(current.title).toContain(String(getDefaultDisplayYear()));
    expect(current.alternates?.canonical).toBe(`${origin}${code === 'en' ? '/' : ''}`);
    for (const year of calendarConfig.availableYears) {
      const season = await seasonMetadata({
        params: Promise.resolve({ locale: code, year: String(year) }),
      });
      const { races } = await loadCalendarYear(year);
      expect(season.title).not.toBe(current.title);
      expect(season.title).toContain(String(year));
      expect(season.description).toContain(String(races.length));
      expect(season.description).toContain(String(year));
      expect(season.openGraph?.title).toBe(season.title);
      expect(season.twitter?.description).toBe(season.description);
      expect(season.alternates?.canonical).toBe(`${origin}/year/${year}`);
    }
  });

  test('the homepage describes the displayed season and links to distinct season pages', async () => {
    const current = await homeMetadata({ params: Promise.resolve({ locale }) });
    expect(current.description).toContain(String(getDefaultDisplayYear()));
    expect(current.keywords).toContain('BWF');
    expect(current.openGraph?.locale).toBe('zh_CN');
    expect(current.openGraph?.alternateLocale).toHaveLength(LOCALE_CODES.length - 1);
    expect(current.openGraph?.alternateLocale).toEqual(
      expect.arrayContaining(['en_US', 'zh_HK', 'ja_JP', 'id_ID', 'th_TH', 'de_DE']),
    );
    expect(current.twitter?.title).toBe(current.title);

    for (const year of calendarConfig.availableYears) {
      const season = await seasonMetadata({
        params: Promise.resolve({ locale, year: String(year) }),
      });
      expect(season.title).toContain(String(year));
      expect(season.title).not.toEqual(current.title);
      expect(season.alternates?.canonical).toBe(`${home}/year/${year}`);
    }
  });

  test('timezone views share the localized homepage canonical and stay out of the sitemap', async () => {
    const zone = await zoneMetadata({
      params: Promise.resolve({ locale, timezone: 'Asia-Shanghai' }),
    });
    expect(zone.alternates?.canonical).toBe(home);
    const entries = await sitemap();
    expect(entries.some((entry) => entry.url.includes('/timezone/'))).toBe(false);
    const season = entries.find((entry) => entry.url === `${home}/year/2027`);
    expect(season?.alternates?.languages?.['zh-HK']).toBe(
      `https://${calendarConfig.url}/zh-HK/year/2027`,
    );
    expect(season?.lastModified).toBeInstanceOf(Date);
  });

  test('sitemap includes all 13 locales with symmetric hreflang alternates and x-default', async () => {
    const entries = await sitemap();
    const expectedLanguages = [...LOCALE_CODES, 'x-default'];

    // Spot-check homepage across all 13 locales for strict bidirectional hreflang symmetry
    const homeUrls = new Set(
      LOCALE_CODES.map((code) =>
        code === 'en'
          ? `https://${calendarConfig.url}/`
          : `https://${calendarConfig.url}/${code}`,
      ),
    );
    const homeEntries = entries.filter((entry) => homeUrls.has(entry.url));
    expect(homeEntries).toHaveLength(LOCALE_CODES.length);

    const referenceAlternates = homeEntries[0].alternates?.languages;
    expect(referenceAlternates).toBeDefined();
    expect(Object.keys(referenceAlternates!).sort()).toEqual(
      expectedLanguages.sort(),
    );
    expect(referenceAlternates!['x-default']).toBe(
      `https://${calendarConfig.url}/`,
    );

    for (const entry of homeEntries) {
      expect(entry.alternates?.languages).toEqual(referenceAlternates);
    }

    // Spot-check a 2027 tournament page across all 13 locales
    for (const code of LOCALE_CODES) {
      const expectedUrl =
        code === 'en'
          ? `https://${calendarConfig.url}/tournament/all-england-open-2027`
          : `https://${calendarConfig.url}/${code}/tournament/all-england-open-2027`;
      const match = entries.find((entry) => entry.url === expectedUrl);
      expect(match).toBeDefined();
      expect(Object.keys(match?.alternates?.languages ?? {})).toHaveLength(
        LOCALE_CODES.length + 1,
      );
    }
  });

  test('robots explicitly welcomes search and AI citation crawlers', () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const agents = rules.map((rule) => rule.userAgent);
    expect(agents).toEqual(
      expect.arrayContaining([
        '*',
        'Googlebot',
        'Bingbot',
        'OAI-SearchBot',
        'PerplexityBot',
        'Claude-SearchBot',
      ]),
    );
    expect(config.sitemap).toBe(`https://${calendarConfig.url}/sitemap.xml`);
  });
});

describe('13-locale registry, location normalization, and Intl formatting', () => {
  test('detectLocaleFromAcceptLanguage handles weights, scripts, and legacy Indonesian code', () => {
    expect(detectLocaleFromAcceptLanguage('ja-JP,ja;q=0.9,en;q=0.8')).toBe('ja');
    expect(detectLocaleFromAcceptLanguage('id-ID,id;q=0.9')).toBe('id');
    expect(detectLocaleFromAcceptLanguage('in-ID,en;q=0.8')).toBe('id');
    expect(detectLocaleFromAcceptLanguage('zh-TW,zh;q=0.9')).toBe('zh-HK');
    expect(detectLocaleFromAcceptLanguage('zh-Hant-HK,zh;q=0.9')).toBe('zh-HK');
    expect(detectLocaleFromAcceptLanguage('zh-Hans-SG,en;q=0.8')).toBe('zh');
    expect(detectLocaleFromAcceptLanguage('fr-CA;q=0.5,ko-KR;q=0.9')).toBe('ko');
    expect(detectLocaleFromAcceptLanguage('ja;q=0,de-AT;q=0.8')).toBe('de');
    expect(detectLocaleFromAcceptLanguage('ms-MY,en;q=0.7')).toBe('ms');
    expect(detectLocaleFromAcceptLanguage('th-TH,th;q=0.9')).toBe('th');
    expect(detectLocaleFromAcceptLanguage('hi-IN,en;q=0.8')).toBe('hi');
    expect(detectLocaleFromAcceptLanguage('da-DK,da;q=0.9')).toBe('da');
    expect(detectLocaleFromAcceptLanguage('es-MX,es;q=0.9')).toBe('es');
    expect(detectLocaleFromAcceptLanguage('fr-FR,fr;q=0.9')).toBe('fr');
    expect(detectLocaleFromAcceptLanguage('pt-BR,pt;q=0.9')).toBe('en');
    expect(detectLocaleFromAcceptLanguage(null)).toBe('en');
  });

  test('normalizeLocationKey resolves diacritics, aliases, and TBC placeholders', () => {
    expect(normalizeLocationKey('Mülheim')).toBe('mulheim');
    expect(normalizeLocationKey('Mülheim an der Ruhr')).toBe('mulheim');
    expect(normalizeLocationKey('Mulheim')).toBe('mulheim');
    expect(normalizeLocationKey('Saarbrücken')).toBe('saarbrucken');
    expect(normalizeLocationKey('Saarbrucken')).toBe('saarbrucken');
    expect(normalizeLocationKey('New Delhi, India')).toBe('new-delhi');
    expect(normalizeLocationKey('Huelva, Spain')).toBe('huelva');
    expect(normalizeLocationKey('Horsens, Denmark')).toBe('horsens');
    expect(normalizeLocationKey('City TBC')).toBeNull();
    expect(normalizeLocationKey('举办城市待定')).toBeNull();
  });

  test('non-Chinese locales fall back to English instead of Chinese when keys are absent', () => {
    const sampleRace = {
      name: '全英公开赛',
      englishName: 'All England Open',
      location: '伯明翰',
      englishLocation: 'Birmingham',
      localeKey: 'unknown-event',
    };

    expect(resolveLocalizedRaceName(sampleRace, 'ja', {})).toBe('All England Open');
    expect(resolveLocalizedRaceName(sampleRace, 'de', {})).toBe('All England Open');
    expect(resolveLocalizedRaceName(sampleRace, 'zh', {})).toBe('全英公开赛');
    expect(resolveLocalizedLocation(sampleRace, 'ja', {})).toBe('Birmingham');
    expect(resolveLocalizedLocation(sampleRace, 'th', {})).toBe('Birmingham');
    expect(resolveLocalizedLocation(sampleRace, 'zh-HK', {})).toBe('伯明翰');
  });

  test('Intl date helpers stay Gregorian for Thai and return 7 weekdays for all 13 locales', () => {
    expect(formatMonthTitle(2027, 3, 'th')).toContain('2027');
    expect(formatMonthTitle(2027, 3, 'th')).not.toContain('2570');
    expect(formatShortDate('2027-03-04', 'en')).toBe('4 Mar');
    expect(formatShortDate('2027-03-04', 'ja')).toBe('3月4日');
    expect(formatShortDate('2027-03-04', 'ko')).toBe('3월 4일');
    expect(formatShortDate('2027-01-06', 'hi')).toBe('6 जन.');
    expect(formatShortDate('2027-10-12', 'hi')).toBe('12 अक्तू.');

    for (const code of LOCALE_CODES) {
      expect(OG_LOCALE_MAP[code]).toBeTruthy();
      const weekdays = formatWeekdayNarrowList(code);
      expect(weekdays).toHaveLength(7);
      expect(weekdays.every((w) => w.length > 0)).toBe(true);
    }
  });

  test('all 13 locale JSON bundles align 100% with en keys and cover 2025-2027 races and cities', async () => {
    const flatten = (obj: Record<string, unknown>, prefix = ''): Record<string, unknown> => {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj)) {
        const key = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          Object.assign(out, flatten(v as Record<string, unknown>, key));
        } else {
          out[key] = v;
        }
      }
      return out;
    };

    const loadLocale = (code: string) =>
      JSON.parse(
        fs.readFileSync(
          path.join(process.cwd(), 'locales', code, 'localization.json'),
          'utf-8',
        ),
      ) as { All: { races: Record<string, string>; locations: Record<string, string> } };

    const enFlat = flatten(loadLocale('en') as unknown as Record<string, unknown>);
    const enKeys = Object.keys(enFlat).sort();

    const seasons = await Promise.all(
      calendarConfig.availableYears.map((y) => loadCalendarYear(y) as Promise<SeasonDataset>),
    );
    const allRaces = seasons.flatMap((s) => s.races);

    for (const code of LOCALE_CODES) {
      const bundle = loadLocale(code);
      const flat = flatten(bundle as unknown as Record<string, unknown>);
      expect(Object.keys(flat).sort()).toEqual(enKeys);
      for (const val of Object.values(flat)) {
        expect(typeof val).toBe('string');
        expect((val as string).trim().length).toBeGreaterThan(0);
      }

      for (const race of allRaces) {
        expect(bundle.All.races[race.localeKey]).toBeTruthy();
        if (!race.locationTbc) {
          const cityKey = normalizeLocationKey(race.englishLocation || race.location);
          expect(cityKey).toBeTruthy();
          expect(bundle.All.locations[cityKey!]).toBeTruthy();
        }
      }
    }
  });
});

describe('GEO structured data and AI discovery endpoints', () => {
  test('season JSON-LD links every tournament and preserves dataset provenance', async () => {
    const season2027 = (await loadCalendarYear(2027)) as SeasonDataset;
    const graphDoc = buildSeasonGraphJsonLd({
      locale: 'zh',
      year: 2027,
      seasonData: season2027,
      siteName: '羽毛球赛程日历',
      pageTitle: '2027 年羽毛球赛程',
      pageDescription: '2027 赛季世界羽联赛程',
      pagePath: '/year/2027',
      includeWebsite: true,
    });

    const serialized = serializeJsonLd(graphDoc);
    expect(serialized).not.toContain('<script');
    const parsed = JSON.parse(serialized) as {
      '@context': string;
      '@graph': Array<Record<string, unknown>>;
    };

    expect(parsed['@context']).toBe('https://schema.org');
    const types = parsed['@graph'].map((node) => node['@type']);
    expect(types).toEqual(['WebSite', 'Dataset', 'ItemList']);

    const dataset = parsed['@graph'].find((node) => node['@type'] === 'Dataset');
    expect(dataset?.temporalCoverage).toBe('2027-01-01/2027-12-31');
    expect(dataset?.dateModified).toBe('2026-12-05');
    expect(dataset?.isBasedOn).toContain('corporate.bwfbadminton.com');

    const itemList = parsed['@graph'].find((node) => node['@type'] === 'ItemList') as {
      numberOfItems: number;
      itemListElement: Array<{ name: string; url: string; position: number }>;
    };
    expect(itemList.numberOfItems).toBe(season2027.races.length);
    expect(serialized).not.toContain('SportsEvent');
    expect(itemList.itemListElement.map(({ url }) => url)).toEqual(
      season2027.races.map(({ slug }) => `https://${calendarConfig.url}/zh/tournament/${slug}`),
    );
  });

  test('details only mark up events with a date and a known location', async () => {
    const entries = await loadAllTournaments();
    for (const { race, year } of entries) {
      const result = buildTournamentDetailGraphJsonLd({
        locale: 'zh', year, race, primaryName: race.name,
        description: race.name, breadcrumbs: [],
      });
      const graph = result['@graph'] as Record<string, unknown>[];
      const page = graph.find((node) => node['@type'] === 'WebPage');
      expect(page?.url).toBe(`https://${calendarConfig.url}/zh/tournament/${race.slug}`);
      const events = graph.filter((node) => node['@type'] === 'SportsEvent');
      if (race.locationTbc) {
        expect(events).toHaveLength(0);
        expect(page).not.toHaveProperty('mainEntity');
        continue;
      }
      expect(events).toHaveLength(1);
      expect(events[0].startDate).toBeTruthy();
      expect(events[0].location).toMatchObject({ '@type': 'Place', name: race.location });
      expect(page?.mainEntity).toEqual({ '@id': events[0]['@id'] });
      if (race.slug === 'all-england-open-2027') {
        expect(events[0]).toMatchObject({
          startDate: '2027-03-04', endDate: '2027-03-14',
          alternateName: 'All England Open 2027',
          location: { address: { addressLocality: '伯明翰' } },
        });
      }
    }
  });

  test('sitemap omits unknown dates and isolates single-tournament corrections', async () => {
    const pages = await sitemap();
    const date = (path: string) => pages.find((p) => p.url === `https://${calendarConfig.url}${path}`)?.lastModified;
    expect(date('/zh/guide')).toBeUndefined();
    expect(date('/tournament/malaysia-open-2025')).toBeUndefined();
    expect(date('/zh/year/2027')).not.toEqual(new Date('2026-12-05'));
    const path = '/tournament/all-england-open-2027';
    const tournaments = await loadAllTournaments();
    const series = await getSuper1000Overview(2027);
    const changed = '2027-02-01';
    const dates = getPageUpdates(tournaments, series, 2027, { [path]: changed });
    expect(Array.from(dates).filter(([, day]) => day === changed).map(([url]) => url).sort())
      .toEqual(['', '/series/super-1000', path, '/year/2027']);
    expect(getPageUpdates(tournaments, series, 2026, { [path]: changed }).get('')).not.toBe(changed);
  });

  test('Bingbot reaches all eight submitted URLs without locale redirects', () => {
    const paths = ['/', '/zh', '/year/2027', '/zh/year/2027', '/id/year/2027',
      '/ja/year/2027', '/zh-HK/year/2027', '/ms/year/2027'];
    for (const path of paths) {
      const res = middleware(new NextRequest(`https://${calendarConfig.url}${path}`, {
        headers: { 'user-agent': 'bingbot/2.0', 'accept-language': 'de-DE' },
      }));
      expect(res.status).toBe(200);
      expect(res.headers.get('location')).toBeNull();
    }
  });

  test('/llms.txt and /llms-full.txt serve valid UTF-8 Markdown listing all 13 locales and 2027 schedule data', async () => {
    const summaryRes = await getLlmsTxt();
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.headers.get('content-type')).toContain('text/plain');
    const summaryText = await summaryRes.text();
    expect(summaryText).toContain('badminton-calendar.com/api/badminton-calendar');
    expect(summaryText).toContain('2027 BWF Badminton Schedule');
    expect(summaryText).toContain('llms-full.txt');
    for (const code of LOCALE_CODES) {
      expect(summaryText).toContain(`lang=${code}`);
    }

    const fullRes = await getLlmsFullTxt();
    expect(fullRes.status).toBe(200);
    const fullText = await fullRes.text();
    expect(fullText).toContain('All England Open');
    expect(fullText).toContain('全英羽毛球公开赛');
    expect(fullText).toContain('2027-03-04 to 2027-03-14');
    expect(fullText).toContain('Super 1000');
    expect(fullText).toContain('2026-12-05');
  });

  test('ICS API responses include X-Robots-Tag noindex header', async () => {
    const req = new NextRequest(
      'https://badminton-calendar.com/api/badminton-calendar?year=2027&o=1&lc=1000&lang=en',
    );
    const res = await getIcsCalendar(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  });

  test('middleware redirects browsers for all non-English locales while skipping redirects for crawlers', () => {
    const crawlerReq = new NextRequest('https://badminton-calendar.com/', {
      headers: {
        'accept-language': 'ja-JP,ja;q=0.9',
        'user-agent': 'Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)',
      },
    });
    const crawlerRes = middleware(crawlerReq);
    expect(crawlerRes.status).not.toBe(302);
    expect(crawlerRes.headers.get('location')).toBeNull();

    const browserCases: Array<[string, string]> = [
      ['zh-CN,zh;q=0.9', '/zh'],
      ['zh-TW,zh;q=0.9', '/zh-HK'],
      ['id-ID,id;q=0.9', '/id'],
      ['ja-JP,ja;q=0.9', '/ja'],
      ['ko-KR,ko;q=0.9', '/ko'],
      ['ms-MY,ms;q=0.9', '/ms'],
      ['th-TH,th;q=0.9', '/th'],
      ['hi-IN,hi;q=0.9', '/hi'],
      ['da-DK,da;q=0.9', '/da'],
      ['de-DE,de;q=0.9', '/de'],
      ['es-ES,es;q=0.9', '/es'],
      ['fr-FR,fr;q=0.9', '/fr'],
    ];

    for (const [header, expectedPath] of browserCases) {
      const browserReq = new NextRequest('https://badminton-calendar.com/', {
        headers: {
          'accept-language': header,
          'user-agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0',
        },
      });
      const browserRes = middleware(browserReq);
      expect(browserRes.status).toBe(302);
      expect(browserRes.headers.get('location')).toBe(
        `https://badminton-calendar.com${expectedPath}`,
      );
    }
  });

  test('new tournament, Super 1000 series, and guide pages emit localized metadata and appear in sitemap & llms.txt', async () => {
    const tourMeta = await tournamentMetadata({
      params: Promise.resolve({ locale: 'zh', slug: 'all-england-open-2027' }),
    });
    expect(tourMeta.title).toContain('2027');
    expect(tourMeta.title).toContain('全英');
    expect(tourMeta.alternates?.canonical).toBe(
      `https://${calendarConfig.url}/zh/tournament/all-england-open-2027`,
    );

    const seriesMeta = await super1000Metadata({
      params: Promise.resolve({ locale: 'zh' }),
    });
    expect(seriesMeta.title).toContain('1000');
    expect(seriesMeta.alternates?.canonical).toBe(
      `https://${calendarConfig.url}/zh/series/super-1000`,
    );

    const guideMeta = await guideMetadata({
      params: Promise.resolve({ locale: 'zh' }),
    });
    expect(guideMeta.alternates?.canonical).toBe(
      `https://${calendarConfig.url}/zh/guide`,
    );

    const entries = await sitemap();
    expect(
      entries.some(
        (entry) =>
          entry.url ===
          `https://${calendarConfig.url}/zh/tournament/all-england-open-2027`,
      ),
    ).toBe(true);
    expect(
      entries.some(
        (entry) => entry.url === `https://${calendarConfig.url}/series/super-1000`,
      ),
    ).toBe(true);
    expect(
      entries.some((entry) => entry.url === `https://${calendarConfig.url}/guide`),
    ).toBe(true);

    const summaryText = await (await getLlmsTxt()).text();
    expect(summaryText).toContain('/series/super-1000');
    expect(summaryText).toContain('/guide');

    const fullText = await (await getLlmsFullTxt()).text();
    expect(fullText).toContain('/tournament/all-england-open-2027');
  });
});
