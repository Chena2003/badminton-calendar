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
  const title = t(`${copy}.title`, values);
  const description = t(`${copy}.description`, values);
  let imagePath = '/share.png';
  if (copy === 'share.season') imagePath = `/api/share/${locale}/${values.year}.png`;
  if (copy === 'share.subscribe') imagePath = `/api/share/${locale}/subscribe.png`;
  const image = `https://${calendarConfig.url}${imagePath}`;

  return {
    title,
    description,
    alternates,
    openGraph: {
      url: alternates.canonical,
      title,
      siteName: t('badminton.title'),
      description,
      images: [{ url: image, width: 1200, height: 630, type: 'image/png' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      creator: '@badmintoncal',
      images: [image],
    },
  };
}
