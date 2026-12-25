import i18nConfig from '../../../i18nConfig.js';
import { calendarConfig } from '../../../utils/calendar-data';
import { localizedPath } from '../../../utils/page-alternates';
import { pageMetadata } from '../../../utils/page-metadata';
import {
  buildCollectionGraphJsonLd,
  serializeJsonLd,
} from '../../../utils/structured-data';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Layout from 'components/Layout/Layout';
import Card from 'components/Card/Card';
import Link from 'next/link';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return pageMetadata(locale, '/years', 'share.years');
}

export async function generateStaticParams(): Promise<{ locale: string }[]> {
  return i18nConfig.locales.map((locale) => ({ locale }));
}

export default async function Years({ params }: Props) {
  const locale = (await params).locale;

  setRequestLocale(locale);

  const t = await getTranslations('All');
  const origin = `https://${calendarConfig.url}`;
  const jsonLd = buildCollectionGraphJsonLd({
    locale,
    title: t('share.years.title'),
    description: t('share.years.description'),
    path: '/years',
    breadcrumbs: [
      { name: t('badminton.title'), url: `${origin}${localizedPath(locale)}` },
      { name: t('years.title'), url: `${origin}${localizedPath(locale, '/years')}` },
    ],
    links: calendarConfig.availableYears.map((year) => ({
      name: t('share.season.title', { year: String(year) }),
      url: `${origin}${localizedPath(locale, `/year/${year}`)}`,
    })),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Layout>
        <h3 className="text-xl mb-4">{t('years.title')}</h3>
        <Card>
          <ul>
            {calendarConfig.availableYears.map(year => (
              <li key={year}><Link href={localizedPath(locale, `/year/${year}`)}>{t('share.season.title', { year: String(year) })}</Link></li>
            ))}
          </ul>
        </Card>
      </Layout>
    </>
  );
}

export const revalidate = 3600;
