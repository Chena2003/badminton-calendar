import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Metadata } from 'next';
import Schedule from 'components/Schedule/Schedule';
import { timezonePages } from '../../../../utils/timezone-pages';
import { pageMetadata } from '../../../../utils/page-metadata';

export interface Props {
  params: Promise<{ timezone: string; locale: string }>;
}

function getTimezonePage(param: string) {
  // Next.js can pass the plus sign in Etc/GMT offsets as %2B.
  const slug = param.replace(/%2B/gi, '+');
  const page = timezonePages.find(zone => zone.slug === slug);
  if (!page) notFound();
  return page;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { timezone, locale } = await params;
  const { slug, name } = getTimezonePage(timezone);

  const t = await getTranslations({ locale, namespace: 'All' });
  const currentYear = process.env.NEXT_PUBLIC_CURRENT_YEAR;

  return {
    title: `${slug} - ${t(`${process.env.NEXT_PUBLIC_SITE_KEY}.title`)} ${currentYear}`,
    description: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.description`, {
      year: currentYear,
    }),
    keywords: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.keywords`, {
      year: currentYear,
    }),
    ...await pageMetadata(locale, `/timezone/${slug}`, 'share.timezone', { timezone: name }),
  };
}

export async function generateStaticParams(): Promise<{ locale: string; timezone: string }[]> {
  return [];
}

export default async function Timezone({ params }: Props) {
  const { locale, timezone } = await params;
  setRequestLocale(locale);
  const page = getTimezonePage(timezone);
  return <Schedule timezone={page.timezone} />;
}
