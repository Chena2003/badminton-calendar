import { defineRouting } from 'next-intl/routing';
import {
  DEFAULT_LOCALE,
  LOCALE_CODES,
  isSupportedLocale,
  type AppLocale,
} from './utils/locale-registry';

export const routing = defineRouting({
  locales: [...LOCALE_CODES],
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'as-needed',
  // HTML and sitemap hreflang links use the configured public domain.
  alternateLinks: false,
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
  localeDetection: true,
});

export type { AppLocale };

export function isAppLocale(value: string | undefined): value is AppLocale {
  return isSupportedLocale(value);
}
