import { describe, expect, test, vi } from 'vitest';
import { NextRequest } from 'next/server';
import robots from '../app/robots';
import sitemap from '../app/sitemap';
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
  buildSeasonGraphJsonLd,
  serializeJsonLd,
  type SeasonDataset,
} from '../utils/structured-data';

vi.mock('next-intl/server', async () => {
  const { createTranslator } = await vi.importActual<typeof import('next-intl')>('next-intl');
  const messages = (await import('../../locales/zh/localization.json')).default;
  return {
    getTranslations: () => createTranslator({ locale: 'zh', messages, namespace: 'All' }),
    getMessages: () => messages,
  };
});

describe('calendar search metadata', () => {
  const home = `https://${calendarConfig.url}/zh`;
  const locale = 'zh';

  test('the homepage describes the displayed season and links to distinct season pages', async () => {
    const current = await homeMetadata({ params: Promise.resolve({ locale }) });
    expect(current.description).toContain(String(getDefaultDisplayYear()));
    expect(current.keywords).toContain('BWF');
    expect(current.openGraph?.locale).toBe('zh_CN');
    expect(current.openGraph?.alternateLocale).toEqual(
      expect.arrayContaining(['en_US', 'zh_HK']),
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

describe('GEO structured data and AI discovery endpoints', () => {
  test('season JSON-LD includes Website, Dataset, and SportsEvent ItemList with provenance', async () => {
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
      itemListElement: Array<{ item: Record<string, unknown> }>;
    };
    expect(itemList.numberOfItems).toBe(season2027.races.length);
    const allEngland = itemList.itemListElement.find((entry) =>
      String(entry.item.url).includes('all-england-open-2027'),
    );
    expect(allEngland?.item['@type']).toBe('SportsEvent');
    expect(allEngland?.item.startDate).toBe('2027-03-04');
    expect(allEngland?.item.endDate).toBe('2027-03-14');
    expect(allEngland?.item.alternateName).toBe('All England Open 2027');
  });

  test('/llms.txt and /llms-full.txt serve valid UTF-8 Markdown with 2027 schedule data', async () => {
    const summaryRes = await getLlmsTxt();
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.headers.get('content-type')).toContain('text/plain');
    const summaryText = await summaryRes.text();
    expect(summaryText).toContain('badminton-calendar.com/api/badminton-calendar');
    expect(summaryText).toContain('2027 BWF Badminton Schedule');
    expect(summaryText).toContain('llms-full.txt');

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

  test('middleware skips forced Accept-Language redirect for crawlers on canonical root', () => {
    const crawlerReq = new NextRequest('https://badminton-calendar.com/', {
      headers: {
        'accept-language': 'zh-CN,zh;q=0.9',
        'user-agent': 'Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)',
      },
    });
    const crawlerRes = middleware(crawlerReq);
    expect(crawlerRes.status).not.toBe(302);
    expect(crawlerRes.headers.get('location')).toBeNull();

    const browserReq = new NextRequest('https://badminton-calendar.com/', {
      headers: {
        'accept-language': 'zh-CN,zh;q=0.9',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0',
      },
    });
    const browserRes = middleware(browserReq);
    expect(browserRes.status).toBe(302);
    expect(browserRes.headers.get('location')).toBe('https://badminton-calendar.com/zh');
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
