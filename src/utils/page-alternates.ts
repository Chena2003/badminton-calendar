import { calendarConfig } from './calendar-data';
import { DEFAULT_LOCALE, LOCALE_CODES } from './locale-registry';

export function localizedPath(locale: string, path = '') {
  return locale === DEFAULT_LOCALE ? path || '/' : `/${locale}${path}`;
}

export function pageAlternates(locale: string, path = '') {
  const urlFor = (language: string) =>
    `https://${calendarConfig.url}${localizedPath(language, path)}`;
  return {
    canonical: urlFor(locale),
    languages: {
      ...Object.fromEntries(
        LOCALE_CODES.map((language) => [language, urlFor(language)]),
      ),
      'x-default': urlFor(DEFAULT_LOCALE),
    },
  };
}
