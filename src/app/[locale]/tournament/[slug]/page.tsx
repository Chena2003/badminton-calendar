import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import Layout from 'components/Layout/Layout';
import CalendarSource from 'components/Schedule/CalendarSource';
import EventLevelBadge from 'components/Badges/EventLevelBadge';
import MajorEventBadge from 'components/Badges/MajorEventBadge';
import CanceledBadge from 'components/Badges/CanceledBadge';
import TBCBadge from 'components/Badges/TBCBadge';
import { getTournamentTimetable } from '../../../../utils/tournament-timetables';
import { calendarConfig } from '../../../../utils/calendar-data';
import {
  formatMonthTitle,
  formatWeekdayShort,
} from '../../../../utils/locale-format';
import { LOCALE_CODES } from '../../../../utils/locale-registry';
import { localizedPath } from '../../../../utils/page-alternates';
import { pageMetadata } from '../../../../utils/page-metadata';
import {
  buildTournamentDetailGraphJsonLd,
  extractLocations,
  extractRaceNames,
  getEventLevelLabel,
  getLocalizedLocation,
  getLocalizedTournamentName,
  getTournamentDateRange,
  serializeJsonLd,
} from '../../../../utils/structured-data';
import {
  formatDateRangeText,
  getHistoricalEditions,
  getSameMonthTournaments,
  getTournamentBySlug,
  getTournamentDayCount,
  getTournamentSlugsByYear,
} from '../../../../utils/tournament-pages';

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

export const dynamicParams = true;

export async function generateStaticParams(): Promise<
  Array<{ locale: string; slug: string }>
> {
  // Pre-render the active output season at build time; historical seasons render on demand and cache permanently.
  const slugs = await getTournamentSlugsByYear(calendarConfig.calendarOutputYear);
  return LOCALE_CODES.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const entry = await getTournamentBySlug(slug);
  if (!entry) return {};

  const { year, race } = entry;
  const [t, messages] = await Promise.all([
    getTranslations({ locale, namespace: 'All' }),
    getMessages({ locale }),
  ]);
  const raceNames = extractRaceNames(messages);
  const locations = extractLocations(messages);
  const name = getLocalizedTournamentName(race, locale, raceNames[race.localeKey]);
  const { startDate, endDate } = getTournamentDateRange(race);
  const location =
    getLocalizedLocation(race, locale, locations) ?? t('tournamentPage.cityTbc');

  return pageMetadata(locale, `/tournament/${slug}`, 'share.tournament', {
    year: String(year),
    name,
    englishName: race.englishName || race.name,
    dates: formatDateRangeText(startDate, endDate),
    location,
  });
}

export default async function TournamentDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const entry = await getTournamentBySlug(slug);
  if (!entry) notFound();

  const { year, race } = entry;
  const { startDate, endDate } = getTournamentDateRange(race);
  const dayCount = getTournamentDayCount(race);

  const [t, messages, pastEditions, sameMonthEvents] = await Promise.all([
    getTranslations('All'),
    getMessages(),
    getHistoricalEditions(race.localeKey),
    getSameMonthTournaments(year, startDate, race.slug),
  ]);

  const raceNames = extractRaceNames(messages);
  const locations = extractLocations(messages);
  const primaryName = getLocalizedTournamentName(
    race,
    locale,
    raceNames[race.localeKey],
  );
  const englishName = race.englishName || race.name;
  const locationName = getLocalizedLocation(race, locale, locations);
  const displayLocation = locationName ?? t('tournamentPage.cityTbc');
  const datesText = formatDateRangeText(startDate, endDate);

  const levelLabel =
    race.type === 'open' && race.category
      ? t(`categories.${race.category}`)
      : race.type
        ? t(`eventTypes.${race.type}`)
        : getEventLevelLabel(race);

  const metaDescription = t('share.tournament.description', {
    year: String(year),
    name: primaryName,
    englishName,
    dates: datesText,
    location: displayLocation,
  });

  const origin = `https://${calendarConfig.url}`;
  const breadcrumbs = [
    { name: t('tournamentPage.home'), url: `${origin}${localizedPath(locale)}` },
    {
      name: t('share.season.title', { year: String(year) }),
      url: `${origin}${localizedPath(locale, `/year/${year}`)}`,
    },
    {
      name: `${year} ${primaryName}`,
      url: `${origin}${localizedPath(locale, `/tournament/${race.slug}`)}`,
    },
  ];

  const jsonLd = buildTournamentDetailGraphJsonLd({
    locale,
    year,
    race,
    primaryName,
    description: metaDescription,
    breadcrumbs,
    locations,
  });

  const timetable = getTournamentTimetable(race);
  const sessions = Object.entries(race.sessions ?? {});
  const monthNumber = startDate ? Number(startDate.slice(5, 7)) : undefined;
  const showPastEditions = pastEditions.length > 1;
  const showEnglishSub = locale !== 'en' && englishName !== primaryName;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Layout year={year}>
        <article className="bg-card border border-themed rounded-lg p-5 md:p-6 mb-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {!race.canceled && (
              <div className="inline-block">
                <EventLevelBadge type={race.type} category={race.category} />
              </div>
            )}
            {race.canceled ? (
              <div className="inline-block">
                <CanceledBadge />
              </div>
            ) : race.isMajor ? (
              <div className="inline-block">
                <MajorEventBadge />
              </div>
            ) : race.tbc ? (
              <div className="inline-block">
                <TBCBadge />
              </div>
            ) : null}
          </div>

          <h2 className="text-2xl md:text-3xl font-extrabold normal-case leading-snug mb-1">
            {t('tournamentPage.h1', { year: String(year), name: primaryName })}
          </h2>
          {showEnglishSub && (
            <p className="text-sm text-muted mb-5">
              {englishName} {year}
            </p>
          )}

          <div
            className={`grid grid-cols-2 md:grid-cols-4 gap-3 mb-5 ${!showEnglishSub ? 'mt-4' : ''}`}
          >
            <div className="rounded-lg border border-themed bg-input p-3">
              <div className="text-xs text-muted mb-1">
                {t('tournamentPage.statDates')}
              </div>
              <div className="text-sm font-bold text-primary">{datesText}</div>
            </div>
            <div className="rounded-lg border border-themed bg-input p-3">
              <div className="text-xs text-muted mb-1">
                {t('tournamentPage.statCity')}
              </div>
              <div className="text-sm font-bold text-primary">
                {displayLocation}
              </div>
            </div>
            <div className="rounded-lg border border-themed bg-input p-3">
              <div className="text-xs text-muted mb-1">
                {t('tournamentPage.statLevel')}
              </div>
              <div className="text-sm font-bold text-primary">{levelLabel}</div>
            </div>
            <div className="rounded-lg border border-themed bg-input p-3">
              <div className="text-xs text-muted mb-1">
                {t('tournamentPage.statDuration')}
              </div>
              <div className="text-sm font-bold text-primary">
                {t('tournamentPage.daysValue', { days: String(dayCount) })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={localizedPath(locale, '/generate')}
              className="btn inline-flex"
            >
              {t('tournamentPage.subscribeCta')}
            </Link>
            {race.category === '1000' && (
              <Link
                href={localizedPath(locale, '/series/super-1000')}
                className="inline-flex items-center px-4 py-2 rounded border border-themed text-sm font-semibold text-primary hover:border-mid-green transition-colors"
              >
                {t('tournamentPage.viewSuper1000Cta', {
                  year: String(calendarConfig.calendarOutputYear),
                })}
              </Link>
            )}
            <Link
              href={localizedPath(locale, `/year/${year}`)}
              className="inline-flex items-center px-4 py-2 rounded border border-themed text-sm font-semibold text-primary hover:border-mid-green transition-colors"
            >
              {t('tournamentPage.viewSeasonCta', { year: String(year) })}
            </Link>
          </div>
          <CalendarSource
            source={race.source}
            datesOnly={
              !timetable && !!race.dateOnly && race.stageStatus === 'unpublished'
            }
          />
        </article>

        {sessions.length > 0 && (
          <section className="bg-card border border-themed rounded-lg p-5 md:p-6 mb-4 shadow-xs">
            <h3 className="text-lg font-bold normal-case mb-3">
              {t('tournamentPage.dailyTitle')}
            </h3>
            {timetable && (
              <div className="mb-3 text-sm text-muted">
                <p className="font-semibold text-primary">
                  {t('tournamentPage.localStarts', {
                    city: displayLocation,
                    offset: timetable.offset,
                  })}
                  {timetable.tentative && (
                    <span className="ml-2 rounded bg-input px-2 py-1 text-xs">
                      {t('tournamentPage.tentative')}
                    </span>
                  )}
                </p>
                <p className="mt-1">{t('tournamentPage.allDaySubscription')}</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {timetable.sources.map(({ label, url }) => (
                    <a key={url} href={url} className="underline underline-offset-4">
                      {label}
                    </a>
                  ))}
                </div>
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-themed text-left text-xs text-muted uppercase">
                    {!timetable && (
                      <th className="py-2.5 pr-4">{t('tournamentPage.colDay')}</th>
                    )}
                    <th className="py-2.5 pr-4">{t('tournamentPage.colDate')}</th>
                    <th className="py-2.5">{t('tournamentPage.colStage')}</th>
                    {timetable && <th className="py-2.5 pl-3">{t('time')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {sessions.map(([dayKey, dateStr]) => {
                    const day = timetable?.days[dateStr];
                    const stageKey = day?.round ?? race.sessionTypes?.[dayKey] ?? 'unknown';
                    const stageLabel =
                      day?.round === 'group'
                        ? t('tournamentPage.groupStage')
                        : day?.round === 'quarterfinal'
                          ? t('tournamentPage.quarterfinal')
                          : t.has(`sessionTypes.${stageKey}`)
                            ? t(`sessionTypes.${stageKey}`)
                            : stageKey;
                    const weekday = formatWeekdayShort(dateStr, locale);

                    return (
                      <tr
                        key={dayKey}
                        className="border-b border-themed/60 last:border-b-0"
                      >
                        {!timetable && (
                          <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">
                            {t.has(`schedule.${dayKey}`) ? t(`schedule.${dayKey}`) : dayKey}
                          </td>
                        )}
                        <td className="py-2.5 pr-4 whitespace-nowrap">
                          {dateStr}
                          {weekday ? (
                            <span className="ml-1.5 text-muted text-xs">
                              ({weekday})
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2.5 text-muted">{stageLabel}</td>
                        {day && (
                          <td className="py-2.5 pl-3">
                            <div className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                              {day.daytimeTbc && (
                                <span className="text-muted">
                                  {t('tournamentPage.daytimeTbc')}
                                </span>
                              )}
                              {day.starts.map((start) => (
                                <time key={start} dateTime={start} className="font-semibold">
                                  {start}
                                </time>
                              ))}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <div
          className={`grid grid-cols-1 ${showPastEditions ? 'md:grid-cols-2' : ''} gap-4 mb-4`}
        >
          {showPastEditions && (
            <section className="bg-card border border-themed rounded-lg p-5 shadow-xs">
              <h3 className="text-lg font-bold normal-case mb-3">
                {t('tournamentPage.pastEditionsTitle', { name: primaryName })}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <tbody>
                    {pastEditions.map((edition) => {
                      const range = getTournamentDateRange(edition.race);
                      const loc =
                        getLocalizedLocation(edition.race, locale, locations) ??
                        t('tournamentPage.cityTbc');
                      const isCurrent = edition.race.slug === race.slug;
                      return (
                        <tr
                          key={edition.race.slug}
                          className="border-b border-themed/60 last:border-b-0"
                        >
                          <td className="py-2.5 pr-3 font-bold whitespace-nowrap">
                            {isCurrent ? (
                              <span>{edition.year}</span>
                            ) : (
                              <Link
                                href={localizedPath(
                                  locale,
                                  `/tournament/${edition.race.slug}`,
                                )}
                                className="text-dark-green dark:text-light-green underline underline-offset-2"
                              >
                                {edition.year}
                              </Link>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 whitespace-nowrap text-muted">
                            {formatDateRangeText(range.startDate, range.endDate)}
                          </td>
                          <td className="py-2.5 text-right">
                            {loc}
                            {isCurrent ? (
                              <span className="ml-1.5 text-xs text-muted">
                                ({t('tournamentPage.currentEdition')})
                              </span>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="bg-card border border-themed rounded-lg p-5 shadow-xs">
            <h3 className="text-lg font-bold normal-case mb-3">
              {t('tournamentPage.sameMonthTitle', {
                month: monthNumber
                  ? formatMonthTitle(year, monthNumber, locale)
                  : String(year),
              })}
            </h3>
            {sameMonthEvents.length === 0 ? (
              <p className="text-sm text-muted">
                {t('tournamentPage.noSameMonth')}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <tbody>
                    {sameMonthEvents.map((sibling) => {
                      const sibName = getLocalizedTournamentName(
                        sibling.race,
                        locale,
                        raceNames[sibling.race.localeKey],
                      );
                      const sibRange = getTournamentDateRange(sibling.race);
                      return (
                        <tr
                          key={sibling.race.slug}
                          className="border-b border-themed/60 last:border-b-0"
                        >
                          <td className="py-2.5 pr-3">
                            <Link
                              href={localizedPath(
                                locale,
                                `/tournament/${sibling.race.slug}`,
                              )}
                              className="text-dark-green dark:text-light-green hover:underline"
                            >
                              {sibName}
                            </Link>
                          </td>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <div className="inline-block">
                              <EventLevelBadge
                                type={sibling.race.type}
                                category={sibling.race.category}
                              />
                            </div>
                          </td>
                          <td className="py-2.5 text-right text-xs text-muted whitespace-nowrap">
                            {formatDateRangeText(
                              sibRange.startDate,
                              sibRange.endDate,
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </Layout>
    </>
  );
}
