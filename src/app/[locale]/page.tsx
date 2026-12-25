import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import i18nConfig from '../../i18nConfig.js';
import { pageMetadata } from '../../utils/page-metadata';
import {
  getDefaultDisplayYear,
  loadCalendarYear,
} from '../../utils/calendar-data';
import {
  buildSeasonGraphJsonLd,
  extractRaceNames,
  serializeJsonLd,
  type SeasonDataset,
} from '../../utils/structured-data';
import Schedule from 'components/Schedule/Schedule';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return pageMetadata(locale, '', 'badminton.seo', { year: String(getDefaultDisplayYear()) });
}

export async function generateStaticParams(): Promise<{ locale: string }[]> {
  return i18nConfig.locales.map((locale) => ({ locale }));
}

export default async function Page({ params }: Props) {
  const { locale } = await params;

  setRequestLocale(locale);

  const year = getDefaultDisplayYear();
  const [t, messages, seasonData] = await Promise.all([
    getTranslations('All'),
    getMessages(),
    loadCalendarYear(year) as Promise<SeasonDataset>,
  ]);

  const jsonLd = buildSeasonGraphJsonLd({
    locale,
    year,
    seasonData,
    siteName: t('badminton.title'),
    pageTitle: t('badminton.seo.title', { year: String(year) }),
    pageDescription: t('badminton.seo.description', { year: String(year) }),
    pagePath: '',
    raceNames: extractRaceNames(messages),
    includeWebsite: true,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Schedule />
    </>
  );
}

export const revalidate = 3600;
