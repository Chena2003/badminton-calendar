import { calendarConfig } from '../../../utils/calendar-data';
import { localizedPath } from '../../../utils/page-alternates';
import { pageMetadata } from '../../../utils/page-metadata';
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
            <li key={year}><Link href={localizedPath(locale, `/year/${year}`)}>{t('share.season.title', { year: String(year) })}</Link></li>
          ))}
        </ul>
      </Card>
    </Layout>
  );
}
