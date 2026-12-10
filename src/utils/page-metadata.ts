import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { calendarConfig } from './calendar-data';
import { pageAlternates } from './page-alternates';

type CardCopy = 'badminton.seo' | 'share.season' | 'share.subscribe' | 'share.years' | 'share.timezones' | 'share.timezone';

export async function pageMetadata(
  locale: string,
  path: string,
  copy: CardCopy,
  values: Record<string, string> = {},
): Promise<Metadata> {
  const alternates = pageAlternates(locale, path);
  const t = await getTranslations({ locale, namespace: 'All' });

  return {
    alternates,
    openGraph: {
      url: alternates.canonical,
      title: t(`${copy}.title`, values),
      siteName: t('badminton.title'),
      description: t(`${copy}.description`, values),
      images: [`https://${calendarConfig.url}/share.png`],
      type: 'website',
    },
  };
}
