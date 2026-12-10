import { calendarConfig } from '../../../utils/calendar-data';
import { pageMetadata } from '../../../utils/page-metadata';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Layout from 'components/Layout/Layout';
import Card from 'components/Card/Card';
import Link from 'next/link';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'All' });
  const currentYear = process.env.NEXT_PUBLIC_CURRENT_YEAR;

  return {
    ...await pageMetadata(locale, '/years', 'share.years'),
    title: `Years - ${t(`${process.env.NEXT_PUBLIC_SITE_KEY}.title`)}`,
    description: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.description`, {
      year: currentYear,
    }),
    keywords: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.keywords`, {
      year: currentYear,
    }),
  };
}

export async function generateStaticParams(): Promise<{ locale: string }[]> {
  return [];
}

export default async function Years({ params }: Props) {
  const locale = (await params).locale;

  setRequestLocale(locale);

  const t = await getTranslations('All');

  return (
    <Layout>
      <h3 className="text-xl mb-4">{t('years.title')}</h3>
      <Card>
        <ul>
          {calendarConfig.availableYears.map(year => (
            <li key={year}><Link href={`year/${year}`}>{year}</Link></li>
          ))}
        </ul>
      </Card>
    </Layout>
  );
}
