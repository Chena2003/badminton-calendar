import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Layout from 'components/Layout/Layout';
import Card from 'components/Card/Card';
import Link from 'next/link';
import i18nConfig from '../../../i18nConfig.js';
import { calendarConfig } from '../../../utils/calendar-data';
import { timezonePages } from '../../../utils/timezone-pages';
import { localizedPath } from '../../../utils/page-alternates';
import { pageMetadata } from '../../../utils/page-metadata';
import {
  buildCollectionGraphJsonLd,
  serializeJsonLd,
} from '../../../utils/structured-data';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, '/timezones', 'share.timezones');
}

export async function generateStaticParams(): Promise<{ locale: string }[]> {
  return i18nConfig.locales.map((locale) => ({ locale }));
}

export default async function Timezones({ params }: Props) {
  const locale = (await params).locale;

  setRequestLocale(locale);

  const t = await getTranslations('All');
  const origin = `https://${calendarConfig.url}`;
  const jsonLd = buildCollectionGraphJsonLd({
    locale,
    title: t('share.timezones.title'),
    description: t('share.timezones.description'),
    path: '/timezones',
    breadcrumbs: [
      { name: t('badminton.title'), url: `${origin}${localizedPath(locale)}` },
      {
        name: t('timezones.title'),
        url: `${origin}${localizedPath(locale, '/timezones')}`,
      },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Layout>
        <h3 className="text-xl mb-4">{t('timezones.title')}</h3>
        <Card>
          <ul>
            {timezonePages.map(({ name, slug }) => (
              <li key={slug}><Link href={localizedPath(locale, `/timezone/${slug}`)} prefetch={false}>{name}</Link></li>
            ))}
          </ul>
        </Card>
      </Layout>
    </>
  );
}

export const revalidate = 3600;
