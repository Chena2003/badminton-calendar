import Link from 'next/link';
import type { Metadata } from 'next';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import Layout from 'components/Layout/Layout';
import EventLevelBadge from 'components/Badges/EventLevelBadge';
import MajorEventBadge from 'components/Badges/MajorEventBadge';
import { calendarConfig } from '../../../../utils/calendar-data';
import { LOCALE_CODES } from '../../../../utils/locale-registry';
import { localizedPath } from '../../../../utils/page-alternates';
import { pageMetadata } from '../../../../utils/page-metadata';
import {
  buildSeasonGraphJsonLd,
  extractLocations,
  extractRaceNames,
  getLocalizedLocation,
  getLocalizedTournamentName,
  getTournamentDateRange,
  serializeJsonLd,
} from '../../../../utils/structured-data';
import {
  formatDateRangeText,
  getSuper1000Overview,
} from '../../../../utils/tournament-pages';

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateStaticParams(): Array<{ locale: string }> {
  return LOCALE_CODES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const overview = await getSuper1000Overview();
  return pageMetadata(locale, '/series/super-1000', 'share.super1000', {
    year: String(overview.year),
    count: String(overview.tournaments.length),
  });
}

export default async function Super1000SeriesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, messages, overview] = await Promise.all([
    getTranslations('All'),
    getMessages(),
    getSuper1000Overview(),
  ]);

  const { year, tournaments, flagshipChampionships, seasonSource } = overview;
  const raceNames = extractRaceNames(messages);
  const locations = extractLocations(messages);

  const pageTitle = t('share.super1000.title', {
    year: String(year),
    count: String(tournaments.length),
  });
  const pageDescription = t('share.super1000.description', {
    year: String(year),
    count: String(tournaments.length),
  });

  const origin = `https://${calendarConfig.url}`;
  const jsonLd = buildSeasonGraphJsonLd({
    locale,
    year,
    seasonData: {
      year,
      source: seasonSource,
      races: tournaments,
    },
    siteName: t('badminton.title'),
    pageTitle,
    pageDescription,
    pagePath: '/series/super-1000',
    raceNames,
    locations,
    breadcrumbs: [
      { name: t('tournamentPage.home'), url: `${origin}${localizedPath(locale)}` },
      {
        name: t('share.season.title', { year: String(year) }),
        url: `${origin}${localizedPath(locale, `/year/${year}`)}`,
      },
      {
        name: t('seriesPage.breadcrumb'),
        url: `${origin}${localizedPath(locale, '/series/super-1000')}`,
      },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Layout year={year}>
        <article className="bg-card border border-themed rounded-lg p-5 md:p-6 mb-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="inline-block">
              <EventLevelBadge type="open" category="1000" />
            </div>
            <div className="inline-block">
              <MajorEventBadge />
            </div>
          </div>

          <h2 className="text-2xl md:text-3xl font-extrabold normal-case leading-snug mb-1">
            {t('seriesPage.h1', { year: String(year) })}
          </h2>
          <p className="text-sm text-muted mb-5">
            {t('seriesPage.subtitle', {
              year: String(year),
              count: String(tournaments.length),
            })}
          </p>

          <div className="overflow-x-auto mb-5">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-themed text-left text-xs text-muted uppercase">
                  <th className="py-2.5 pr-3">{t('seriesPage.colIndex')}</th>
                  <th className="py-2.5 pr-4">{t('seriesPage.colTournament')}</th>
                  <th className="py-2.5 pr-4">{t('seriesPage.colDates')}</th>
                  <th className="py-2.5 pr-4">{t('seriesPage.colCity')}</th>
                  <th className="py-2.5 text-right">{t('seriesPage.colDetails')}</th>
                </tr>
              </thead>
              <tbody>
                {tournaments.map((race, index) => {
                  const name = getLocalizedTournamentName(
                    race,
                    locale,
                    raceNames[race.localeKey],
                  );
                  const { startDate, endDate } = getTournamentDateRange(race);
                  const city =
                    getLocalizedLocation(race, locale, locations) ??
                    t('tournamentPage.cityTbc');
                  return (
                    <tr
                      key={race.slug}
                      className="border-b border-themed/60 last:border-b-0"
                    >
                      <td className="py-3 pr-3 font-mono text-muted">
                        {String(index + 1).padStart(2, '0')}
                      </td>
                      <td className="py-3 pr-4 font-bold">
                        <Link
                          href={localizedPath(locale, `/tournament/${race.slug}`)}
                          className="text-primary hover:text-dark-green dark:hover:text-light-green hover:underline"
                        >
                          {name}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        {formatDateRangeText(startDate, endDate)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">{city}</td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <Link
                          href={localizedPath(locale, `/tournament/${race.slug}`)}
                          className="text-dark-green dark:text-light-green hover:underline"
                        >
                          {t('seriesPage.viewDetail')}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={localizedPath(locale, '/generate')}
              className="btn inline-flex"
            >
              {t('seriesPage.subscribeCta', { year: String(year) })}
            </Link>
          </div>
        </article>

        {flagshipChampionships.length > 0 && (
          <section className="bg-card border border-themed rounded-lg p-5 md:p-6 mb-4 shadow-xs">
            <h3 className="text-lg font-bold normal-case mb-3">
              {t('seriesPage.flagshipTitle', { year: String(year) })}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {flagshipChampionships.map((race) => {
                const name = getLocalizedTournamentName(
                  race,
                  locale,
                  raceNames[race.localeKey],
                );
                const { startDate, endDate } = getTournamentDateRange(race);
                const city =
                  getLocalizedLocation(race, locale, locations) ??
                  t('tournamentPage.cityTbc');
                return (
                  <Link
                    key={race.slug}
                    href={localizedPath(locale, `/tournament/${race.slug}`)}
                    className="block rounded-lg border border-themed bg-input p-4 hover:border-mid-green transition-colors"
                  >
                    <div className="mb-2 inline-block">
                      <EventLevelBadge
                        type={race.type}
                        category={race.category}
                      />
                    </div>
                    <div className="text-base font-bold text-primary mb-1">
                      {t('tournamentPage.h1', { year: String(year), name })}
                    </div>
                    <div className="text-xs text-muted">
                      {formatDateRangeText(startDate, endDate)} · {city}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <section className="bg-card border border-themed rounded-lg p-5 mb-4 shadow-xs">
          <h3 className="text-base font-bold normal-case mb-2.5">
            {t('seriesPage.otherSeasonTitle')}
          </h3>
          <div className="flex flex-wrap gap-3">
            {calendarConfig.availableYears.map((seasonYear) => (
              <Link
                key={seasonYear}
                href={localizedPath(locale, `/year/${seasonYear}`)}
                className="px-3.5 py-1.5 rounded-md border border-themed bg-input text-sm font-semibold text-primary hover:border-mid-green transition-colors"
              >
                {t('share.season.title', { year: String(seasonYear) })}
              </Link>
            ))}
          </div>
        </section>
      </Layout>
    </>
  );
}
