import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Layout from 'components/Layout/Layout';
import Card from 'components/Card/Card';
import Link from 'next/link';
import { timezonePages } from '../../../utils/timezone-pages';
import { pageMetadata } from '../../../utils/page-metadata';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTranslations('All');
  const currentYear = process.env.NEXT_PUBLIC_CURRENT_YEAR;

  const { locale } = await params;

  return {
    title: `Timezones - ${t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.title`, { year: currentYear })}`,
    description: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.description`, {
      year: currentYear,
    }),
    keywords: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.keywords`, {
      year: currentYear,
    }),
    ...await pageMetadata(locale, '/timezones', 'share.timezones'),
  };
}

export async function generateStaticParams(): Promise<{ locale: string }[]> {
  return [];
}

export default async function Timezones({ params }: Props) {
  const locale = (await params).locale;

  setRequestLocale(locale);

  const t = await getTranslations('All');

  const currentYear = process.env.NEXT_PUBLIC_CURRENT_YEAR;

  return (
    <Layout year={currentYear}>
      <h3 className="text-xl mb-4">{t('timezones.title')}</h3>
      <Card>
        <ul>
          {timezonePages.map(({ name, slug }) => (
            <li key={slug}><Link href={`timezone/${slug}`}>{name}</Link></li>
          ))}
        </ul>
      </Card>
    </Layout>
  );
}
