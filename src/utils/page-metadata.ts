import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { calendarConfig } from './calendar-data';
import { pageAlternates } from './page-alternates';

export async function pageMetadata(locale: string, path = ''): Promise<Metadata> {
  const alternates = pageAlternates(locale, path);
  const t = await getTranslations({ locale, namespace: 'All' });
  const year = process.env.NEXT_PUBLIC_CURRENT_YEAR;
  const title = t(`${calendarConfig.siteKey}.seo.title`, { year });
  const description = t(`${calendarConfig.siteKey}.seo.description`, { year });

  return {
    alternates,
    openGraph: {
      url: alternates.canonical,
      title,
      siteName: title,
      description: description.length > 65 ? `${description.slice(0, 62)}...` : description,
      images: [`https://${calendarConfig.url}/share.png`],
      type: 'website',
    },
  };
}
