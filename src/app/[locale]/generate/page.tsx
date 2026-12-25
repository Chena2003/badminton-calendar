import { getTranslations, setRequestLocale } from 'next-intl/server';
import i18nConfig from '../../../i18nConfig.js';
import { calendarConfig } from '../../../utils/calendar-data';
import { localizedPath } from '../../../utils/page-alternates';
import { pageMetadata } from '../../../utils/page-metadata';
import {
  buildWebAppGraphJsonLd,
  serializeJsonLd,
} from '../../../utils/structured-data';
import Layout from 'components/Layout/Layout';
import BadmintonForm from './badminton-form';

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { locale } = await params;
  return pageMetadata(locale, '/generate', 'share.subscribe');
}

type Params = { locale: string };

export function generateStaticParams(): Params[] {
  return i18nConfig.locales.map((locale) => ({ locale }));
}

export default async function Generate({ params }: { params: Promise<Params> }) {
  const locale = (await params).locale;

  setRequestLocale(locale);

  const t = await getTranslations('All');
  const origin = `https://${calendarConfig.url}`;
  const jsonLd = buildWebAppGraphJsonLd({
    locale,
    siteName: t('badminton.title'),
    title: t('share.subscribe.title'),
    description: t('share.subscribe.description'),
    path: '/generate',
    breadcrumbs: [
      { name: t('badminton.title'), url: `${origin}${localizedPath(locale)}` },
      {
        name: t('share.subscribe.title'),
        url: `${origin}${localizedPath(locale, '/generate')}`,
      },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Layout showCTABar={true}>
        <BadmintonForm />
      </Layout>
    </>
  );
}

export const revalidate = 3600;
