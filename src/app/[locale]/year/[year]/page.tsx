import { notFound } from 'next/navigation';
import { pageMetadata } from '../../../../utils/page-metadata';
import { setRequestLocale } from 'next-intl/server';
import { Metadata } from 'next';
import Schedule from 'components/Schedule/Schedule';
import { calendarConfig } from '../../../../utils/calendar-data';

export interface Props {
  params: Promise<{ year: string; locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year, locale } = await params;
  return pageMetadata(locale, `/year/${year}`, 'share.season', { year });
}

export async function generateStaticParams(): Promise<{ year: string; locale: string }[]> {
  // We are not statically generating specific year pages at build time for now.
  // They will be generated on demand.
  return [];
}

export default async function Year({ params }: Props) {
  const { locale, year } = await params;

  setRequestLocale(locale);

  if (!/^\d{4}$/.test(year) || !calendarConfig.availableYears.includes(Number(year))) {
    notFound();
  }

  return <Schedule year={Number(year)} />;
}
