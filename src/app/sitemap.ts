import type { MetadataRoute } from 'next';
import { calendarConfig } from '../utils/calendar-data';
import { LOCALE_CODES } from '../utils/locale-registry';
import { pageAlternates } from '../utils/page-alternates';
import {
  getLatestDataLastModified,
  getSeasonLastModified,
} from '../utils/structured-data';
import { loadAllTournaments } from '../utils/tournament-pages';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [latestModified, allTournaments] = await Promise.all([
    getLatestDataLastModified(),
    loadAllTournaments(),
  ]);
  const seasonLastModified = new Map<number, Date | undefined>(
    await Promise.all(
      calendarConfig.availableYears.map(
        async (year): Promise<[number, Date | undefined]> => [
          year,
          await getSeasonLastModified(year),
        ],
      ),
    ),
  );

  const staticPaths: Array<{ path: string; lastModified?: Date }> = [
    { path: '', lastModified: latestModified },
    { path: '/generate', lastModified: latestModified },
    { path: '/guide', lastModified: latestModified },
    { path: '/series/super-1000', lastModified: latestModified },
    { path: '/years', lastModified: latestModified },
    { path: '/timezones', lastModified: latestModified },
  ];

  const yearPaths: Array<{ path: string; lastModified?: Date }> =
    calendarConfig.availableYears.map((year) => ({
      path: `/year/${year}`,
      lastModified: seasonLastModified.get(year) ?? latestModified,
    }));

  const tournamentPaths: Array<{ path: string; lastModified?: Date }> =
    allTournaments.map(({ year, race }) => ({
      path: `/tournament/${race.slug}`,
      lastModified: seasonLastModified.get(year) ?? latestModified,
    }));

  const paths = [...staticPaths, ...yearPaths, ...tournamentPaths];

  return paths.flatMap(({ path, lastModified }) =>
    LOCALE_CODES.map((locale) => {
      const { canonical, languages } = pageAlternates(locale, path);
      return {
        url: canonical,
        ...(lastModified ? { lastModified } : {}),
        alternates: { languages },
      };
    }),
  );
}
