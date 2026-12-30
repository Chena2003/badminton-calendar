import type { MetadataRoute } from 'next';
import { calendarConfig, getDefaultDisplayYear } from '../utils/calendar-data';
import { LOCALE_CODES } from '../utils/locale-registry';
import { pageAlternates } from '../utils/page-alternates';
import { getSuper1000Overview, loadAllTournaments } from '../utils/tournament-pages';
import { getPageUpdates } from '../utils/page-updates';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [tournaments, series] = await Promise.all([
    loadAllTournaments(),
    getSuper1000Overview(),
  ]);
  const dates = getPageUpdates(tournaments, series, getDefaultDisplayYear());
  const paths = [
    '', '/generate', '/guide', '/series/super-1000', '/years', '/timezones',
    ...calendarConfig.availableYears.map((year) => `/year/${year}`),
    ...tournaments.map(({ race }) => `/tournament/${race.slug}`),
  ];

  return paths.flatMap((path) =>
    LOCALE_CODES.map((locale) => {
      const { canonical, languages } = pageAlternates(locale, path);
      const updated = dates.get(path);
      return {
        url: canonical,
        ...(updated && { lastModified: new Date(updated) }),
        alternates: { languages },
      };
    }),
  );
}
