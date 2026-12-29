import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { calendarConfig } from './calendar-data';
import { getOgLocale, OG_LOCALE_MAP } from './locale-registry';
import { pageAlternates } from './page-alternates';

type CardCopy =
  | 'badminton.seo'
  | 'badminton.seasonSeo'
  | 'share.subscribe'
  | 'share.years'
  | 'share.timezones'
  | 'share.timezone'
  | 'share.tournament'
  | 'share.super1000'
  | 'share.guide';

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
  const shareCard =
    copy === 'share.subscribe' || copy === 'share.guide'
      ? 'subscribe.png'
      : `${values.year || calendarConfig.calendarOutputYear}.png`;
  const imagePath = `/api/share/${locale}/${shareCard}`;
  const imageWidth = 2400;
  const imageHeight = 1260;
  const image = `https://${calendarConfig.url}${imagePath}`;
  const ogLocale = getOgLocale(locale);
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
      images: [
        {
          url: image,
          width: imageWidth,
          height: imageHeight,
          type: 'image/png',
        },
      ],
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
