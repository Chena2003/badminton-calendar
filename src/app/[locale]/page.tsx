import { setRequestLocale } from 'next-intl/server';
import Schedule from 'components/Schedule/Schedule';

export async function generateStaticParams(): Promise<{ locale: string }[]> {
  return [];
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  setRequestLocale(locale);

  return <Schedule />;
}

export const revalidate = 3600;
