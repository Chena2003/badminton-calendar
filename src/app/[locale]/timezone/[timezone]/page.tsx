import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Metadata } from 'next';
import Schedule from 'components/Schedule/Schedule';
import { timezonePages } from '../../../../utils/timezone-pages';
import { pageAlternates } from '../../../../utils/page-alternates';

export interface Props {
  params: Promise<{ timezone: string; locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { timezone, locale } = await params;

  const t = await getTranslations({ locale, namespace: 'All' });
  const currentYear = process.env.NEXT_PUBLIC_CURRENT_YEAR;

  return {
    title: `${timezone} - ${t(`${process.env.NEXT_PUBLIC_SITE_KEY}.title`)} ${currentYear}`,
    description: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.description`, {
      year: currentYear,
    }),
    keywords: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.keywords`, {
      year: currentYear,
    }),
    alternates: pageAlternates(locale || 'en', `/timezone/${timezone}`),
  };
}

export async function generateStaticParams(): Promise<{ locale: string; timezone: string }[]> {
  return [];
}

export default async function Timezone({ params }: Props) {
  const { locale, timezone: slug } = await params;
  setRequestLocale(locale);
  const page = timezonePages.find(zone => zone.slug === slug);
  if (!page) notFound();
  return <Schedule timezone={page.timezone} />;
}
