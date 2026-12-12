import { getTranslations, setRequestLocale } from 'next-intl/server';
import { pageMetadata } from '../../utils/page-metadata';
import { calendarConfig, getDefaultDisplayYear } from '../../utils/calendar-data';
import Schedule from 'components/Schedule/Schedule';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return pageMetadata(locale, '', 'badminton.seo', { year: String(getDefaultDisplayYear()) });
}

export async function generateStaticParams(): Promise<{ locale: string }[]> {
  return [];
}

export default async function Page({ params }: Props) {
  const { locale } = await params;

  setRequestLocale(locale);

  const t = await getTranslations('All');
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: t('badminton.title'),
    url: `https://${calendarConfig.url}/`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website).replace(/</g, '\\u003c') }}
      />
      <Schedule />
    </>
  );
}

export const revalidate = 3600;
