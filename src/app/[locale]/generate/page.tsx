import { pageMetadata } from '../../../utils/page-metadata';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Layout from 'components/Layout/Layout';
import BadmintonForm from './badminton-form';

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'All' });
  const currentYear = process.env.NEXT_PUBLIC_CURRENT_YEAR;

  return {
    ...await pageMetadata(locale, '/generate', 'share.subscribe'),
    title: `${t('form.title')} - ${t('badminton.title')} ${currentYear}`,
    description: t('badminton.seo.description', {
      year: currentYear,
    }),
    keywords: t('badminton.seo.keywords'),
  };
}

type Params = { locale: string };

export function generateStaticParams(): Params[] {
  return [];
}

export default async function Generate({ params }: { params: Promise<Params> }) {
  const locale = (await params).locale;

  setRequestLocale(locale);

  const currentYear = process.env.NEXT_PUBLIC_CURRENT_YEAR;

  return (
    <Layout showCTABar={true} year={currentYear}>
      <BadmintonForm />
    </Layout>
  );
}
