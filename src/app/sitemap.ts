import type { MetadataRoute } from 'next';
import i18nConfig from '../i18nConfig.js';
import { calendarConfig } from '../utils/calendar-data';
import { pageAlternates } from '../utils/page-alternates';
import { timezonePages } from '../utils/timezone-pages';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  function entries(path: string, changeFrequency: 'weekly' | 'yearly', priority: number) {
    return i18nConfig.locales.map(locale => {
      const { canonical, languages } = pageAlternates(locale, path);
      return { url: canonical, alternates: { languages }, lastModified, changeFrequency, priority };
    });
  }

  const years = calendarConfig.availableYears;
  return [
    ...entries('', 'weekly', 1),
    ...entries('/generate', 'yearly', 0.8),
    ...entries('/timezones', 'yearly', 0.2),
    ...entries('/years', 'yearly', 0.2),
    ...timezonePages.flatMap(({ slug }) => entries(`/timezone/${slug}`, 'weekly', 0.3)),
    ...years.flatMap(year =>
      entries(`/year/${year}`, year === years[years.length - 1] ? 'weekly' : 'yearly', 0.3),
    ),
  ];
}
