import { pageMetadata } from '../../../utils/page-metadata';
import { setRequestLocale } from 'next-intl/server';
import Layout from 'components/Layout/Layout';
import BadmintonForm from './badminton-form';

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { locale } = await params;
  return pageMetadata(locale, '/generate', 'share.subscribe');
}

type Params = { locale: string };

export function generateStaticParams(): Params[] {
  return [];
}

export default async function Generate({ params }: { params: Promise<Params> }) {
  const locale = (await params).locale;

  setRequestLocale(locale);

  return (
    <Layout showCTABar={true}>
      <BadmintonForm />
    </Layout>
  );
}
