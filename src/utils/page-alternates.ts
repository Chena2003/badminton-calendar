import { calendarConfig } from './calendar-data';
import i18nConfig from '../i18nConfig';

export function localizedPath(locale: string, path = '') {
  return locale === 'en' ? path || '/' : `/${locale}${path}`;
}

export function pageAlternates(locale: string, path = '') {
  const urlFor = (language: string) =>
    `https://${calendarConfig.url}${localizedPath(language, path)}`;
  return {
    canonical: urlFor(locale),
    languages: {
      ...Object.fromEntries(i18nConfig.locales.map(language => [language, urlFor(language)])),
      'x-default': urlFor('en'),
    },
  };
}
