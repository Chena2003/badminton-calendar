import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'zh', 'zh-HK'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  // HTML and sitemap hreflang links use the configured public domain.
  alternateLinks: false,
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
  localeDetection: true,
});

export type AppLocale = (typeof routing.locales)[number];

export function isAppLocale(value: string | undefined): value is AppLocale {
  return value != null && (routing.locales as readonly string[]).includes(value);
}
