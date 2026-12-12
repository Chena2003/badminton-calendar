import { describe, expect, test, vi } from 'vitest';
import sitemap from '../app/sitemap';
import { generateMetadata as homeMetadata } from '../app/[locale]/page';
import { generateMetadata as seasonMetadata } from '../app/[locale]/year/[year]/page';
import { generateMetadata as zoneMetadata } from '../app/[locale]/timezone/[timezone]/page';
import { calendarConfig, getDefaultDisplayYear } from '../utils/calendar-data';

vi.mock('next-intl/server', async () => {
  const { createTranslator } = await vi.importActual<typeof import('next-intl')>('next-intl');
  const messages = (await import('../../locales/zh/localization.json')).default;
  return {
    getTranslations: () => createTranslator({ locale: 'zh', messages, namespace: 'All' }),
  };
});

describe('calendar search metadata', () => {
  const home = `https://${calendarConfig.url}/zh`;
  const locale = 'zh';

  test('the homepage describes the displayed season and links to distinct season pages', async () => {
    const current = await homeMetadata({ params: Promise.resolve({ locale }) });
    expect(current.description).toContain(String(getDefaultDisplayYear()));
    for (const year of calendarConfig.availableYears) {
      const season = await seasonMetadata({ params: Promise.resolve({ locale, year: String(year) }) });
      expect(season.title).toContain(String(year));
      expect(season.title).not.toEqual(current.title);
      expect(season.alternates?.canonical).toBe(`${home}/year/${year}`);
    }
  });

  test('timezone views share the localized homepage canonical and stay out of the sitemap', async () => {
    const zone = await zoneMetadata({ params: Promise.resolve({ locale, timezone: 'Asia-Shanghai' }) });
    expect(zone.alternates?.canonical).toBe(home);
    const entries = sitemap();
    expect(entries.some(entry => entry.url.includes('/timezone/'))).toBe(false);
    const season = entries.find(entry => entry.url === `${home}/year/2027`);
    expect(season?.alternates?.languages?.['zh-HK']).toBe(
      `https://${calendarConfig.url}/zh-HK/year/2027`,
    );
  });
});
