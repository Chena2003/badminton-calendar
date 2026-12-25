import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { calendarConfig } from './calendar-data';
import { pageAlternates } from './page-alternates';

type CardCopy =
  | 'badminton.seo'
  | 'share.season'
  | 'share.subscribe'
  | 'share.years'
  | 'share.timezones'
  | 'share.timezone'
  | 'share.tournament'
  | 'share.super1000'
  | 'share.guide';

const OG_LOCALE_MAP: Record<string, string> = {
  en: 'en_US',
  zh: 'zh_CN',
  'zh-HK': 'zh_HK',
};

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
  const keywords =
    copy === 'badminton.seo' ? t('badminton.seo.keywords', values) : undefined;
  let imagePath = '/share.png';
  if (copy === 'share.season' || copy === 'share.tournament' || copy === 'share.super1000') {
    imagePath = values.year ? `/api/share/${locale}/${values.year}.png` : '/share.png';
  }
  if (copy === 'share.subscribe' || copy === 'share.guide') {
    imagePath = `/api/share/${locale}/subscribe.png`;
  }
  const image = `https://${calendarConfig.url}${imagePath}`;
  const ogLocale = OG_LOCALE_MAP[locale] ?? 'en_US';
  const alternateLocale = Object.entries(OG_LOCALE_MAP)
    .filter(([key]) => key !== locale)
    .map(([, value]) => value);

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates,
    openGraph: {
      url: alternates.canonical,
      title,
      siteName: t('badminton.title'),
      description,
      locale: ogLocale,
      alternateLocale,
      images: [{ url: image, width: 1200, height: 630, type: 'image/png' }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      creator: '@badmintoncal',
      title,
      description,
      images: [image],
    },
  };
}
