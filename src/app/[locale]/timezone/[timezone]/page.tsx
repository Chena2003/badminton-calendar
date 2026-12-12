import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Metadata } from 'next';
import Schedule from 'components/Schedule/Schedule';
import { timezonePages } from '../../../../utils/timezone-pages';
import { pageAlternates } from '../../../../utils/page-alternates';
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
  return {
    ...await pageMetadata(locale, `/timezone/${slug}`, 'share.timezone', { timezone: name }),
    // All published sessions are date-only, so these views show the same schedule.
    alternates: pageAlternates(locale),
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
