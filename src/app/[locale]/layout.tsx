import { pageAlternates } from '../../utils/page-alternates';
import { notFound } from 'next/navigation';
import './globals.css';
import { Metadata } from 'next';
import PlausibleProvider from 'next-plausible';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import Script from 'next/script';
import { UserContextProvider } from 'components/UserContext';
import { League_Spartan } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import {
  getTranslations,
  getMessages,
  setRequestLocale,
} from 'next-intl/server';
import i18nConfig from '../../i18nConfig.js';

import { calendarConfig as config } from '../../utils/calendar-data';

interface Props {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'All' });
  const currentYear = process.env.NEXT_PUBLIC_CURRENT_YEAR;

  let ogDescription = t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.description`, {
    year: currentYear,
  });

  // Truncate if it exceeds 65 characters
  if (ogDescription.length > 65) {
    ogDescription = `${ogDescription.slice(0, 62)}...`;
  }

  return {
    title: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.title`, {
      year: currentYear,
    }),
    description: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.description`, {
      year: currentYear,
    }),
    keywords: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.keywords`, {
      year: currentYear,
    }),
    alternates: pageAlternates(locale || 'en'),
    manifest: '/site.webmanifest',
    icons: {
      icon: '/favicon.ico',
      shortcut: '/favicon.ico',
      apple: '/apple-touch-icon.png',
    },
    twitter: {
      card: 'summary_large_image',
      creator: '@badmintoncal',
      images: [`https://${config.url}/share.png`],
    },
    openGraph: {
      title: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.title`, {
        year: currentYear,
      }),
      description: ogDescription,
      url: `https://${config.url}/`,
      siteName: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.title`, {
        year: currentYear,
      }),
      images: [`https://${config.url}/share.png`],
      type: 'website',
    },
    appleWebApp: {
      title: t(`${process.env.NEXT_PUBLIC_SITE_KEY}.seo.title`, {
        year: currentYear,
      }),
      statusBarStyle: 'black-translucent',
      capable: true,
    },
    other: {
      'twitter:site': '@badmintoncal',
    },
  };
}

const leagueSpartan = League_Spartan({
  display: 'swap',
  subsets: ['latin'],
  variable: '--font-league-spartan',
});

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!i18nConfig.locales.includes(locale as any)) notFound();

  setRequestLocale(locale);

  const messages = await getMessages();

  return (
    <UserContextProvider>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <html lang={locale} className={leagueSpartan.className} suppressHydrationWarning>
          <head>
            <PlausibleProvider
              domain={process.env.NEXT_PUBLIC_PLAUSIBLE_KEY}
            />

            <meta
              name="viewport"
              content="width=device-width, initial-scale=1, maximum-scale=5"
            />

            <meta name="msapplication-TileColor" content="#000000" />
            <meta name="theme-color" content="#03120f" />
            <meta name="format-detection" content="telephone=no" />
            <meta name="mobile-web-app-capable" content="yes" />

            {process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION && (
              <meta
                name="google-site-verification"
                content={process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION}
              />
            )}
          </head>
          <body>
            {children}
            <Analytics />
            <SpeedInsights />
          </body>
        </html>
      </NextIntlClientProvider>
    </UserContextProvider>
  );
}
