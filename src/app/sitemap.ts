import type { MetadataRoute } from 'next';
import i18nConfig from '../i18nConfig.js';
import { calendarConfig } from '../utils/calendar-data';
import { pageAlternates } from '../utils/page-alternates';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '',
    '/generate',
    '/years',
    '/timezones',
    ...calendarConfig.availableYears.map(year => `/year/${year}`),
  ];

  return paths.flatMap(path =>
    i18nConfig.locales.map(locale => {
      const { canonical, languages } = pageAlternates(locale, path);
      return { url: canonical, alternates: { languages } };
    }),
  );
}
