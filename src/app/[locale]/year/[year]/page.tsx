import { notFound } from 'next/navigation';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { Metadata } from 'next';
import { LOCALE_CODES } from '../../../../utils/locale-registry';
import { pageMetadata } from '../../../../utils/page-metadata';
import { localizedPath } from '../../../../utils/page-alternates';
import Schedule from 'components/Schedule/Schedule';
import { calendarConfig, loadCalendarYear } from '../../../../utils/calendar-data';
import {
  buildSeasonGraphJsonLd,
  extractLocations,
  extractRaceNames,
  serializeJsonLd,
  type SeasonDataset,
} from '../../../../utils/structured-data';

export interface Props {
  params: Promise<{ year: string; locale: string }>;
}

async function getSeason(year: string) {
  const numericYear = Number(year);
  if (!/^\d{4}$/.test(year) || !calendarConfig.availableYears.includes(numericYear)) {
    notFound();
  }
  const seasonData: SeasonDataset = await loadCalendarYear(numericYear);
  return { numericYear, seasonData, values: { year, count: String(seasonData.races.length) } };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year, locale } = await params;
  const { values } = await getSeason(year);
  return pageMetadata(locale, `/year/${year}`, 'badminton.seasonSeo', values);
}

export async function generateStaticParams(): Promise<{ year: string; locale: string }[]> {
  return LOCALE_CODES.flatMap((locale) =>
    calendarConfig.availableYears.map((year) => ({
      locale,
      year: String(year),
    })),
  );
}

export default async function Year({ params }: Props) {
  const { locale, year } = await params;

  setRequestLocale(locale);

  const [t, messages, { numericYear, seasonData, values }] = await Promise.all([
    getTranslations('All'),
    getMessages(),
    getSeason(year),
  ]);

  const origin = `https://${calendarConfig.url}`;
  const description = t('badminton.seasonSeo.description', values);
  const heading = t('share.season.title', { year });
  const jsonLd = buildSeasonGraphJsonLd({
    locale,
    year: numericYear,
    seasonData,
    siteName: t('badminton.title'),
    pageTitle: t('badminton.seasonSeo.title', values),
    pageDescription: description,
    pagePath: `/year/${year}`,
    raceNames: extractRaceNames(messages),
    locations: extractLocations(messages),
    breadcrumbs: [
      { name: t('badminton.title'), url: `${origin}${localizedPath(locale)}` },
      { name: t('years.title'), url: `${origin}${localizedPath(locale, '/years')}` },
      {
        name: heading,
        url: `${origin}${localizedPath(locale, `/year/${year}`)}`,
      },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Schedule year={numericYear} scheduleIntro={{ heading, description }} />
    </>
  );
}
