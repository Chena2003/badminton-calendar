import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Metadata } from 'next';
import Layout from 'components/Layout/Layout';
import Card from 'components/Card/Card';
import OptionsBar from 'components/OptionsBar/OptionsBar';
import Races from 'components/Races/Races';
import { calendarConfig as config, loadCalendarYear } from '../../../../utils/calendar-data';

export interface Props {
  params: Promise<{ year: string; locale: string }>;
}

export async function generateMetadata({
  params,
}: Omit<Props, 'children'>): Promise<Metadata> {
  const year = (await params).year;

  const t = await getTranslations('All');

  return {
    title: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.title`, { year: year }),
    description: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.description`, {
      year: year,
    }),
    keywords: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.keywords`, {
      year: year,
    }),
  };
}

export async function generateStaticParams(): Promise<{ year: string; locale: string }[]> {
  // We are not statically generating specific year pages at build time for now.
  // They will be generated on demand.
  return [];
}

export default async function Year({ params }: Props) {
  const { locale, year } = await params;

  setRequestLocale(locale);


  if (!/^\d{4}$/.test(year) || !config.availableYears.includes(Number(year))) {
    notFound();
  }

  const data = await loadCalendarYear(Number(year));

  if (data.races) {
    return (
      <Layout year={parseInt(year)} config={config} showCTABar={true}>
        <OptionsBar pickerShowing={false} />
        <Races year={parseInt(year)} races={data.races} config={config} />
      </Layout>
    );
  } else {
    return (
      <Layout year={parseInt(year)} config={config} showCTABar={false}>
        <h3 className="text-xl mb-4">
          Oops, unfortunately we dont go back that far yet.
        </h3>
        <Card>
          <p>
            Want to add more historical tournament data? Contribute
            previous seasons via our{' '}
            <a href="https://github.com/chena/badminton-calendar">GitHub repository</a>.
          </p>
        </Card>
      </Layout>
    );
  }
}
