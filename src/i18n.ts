import { getRequestConfig } from 'next-intl/server';
import { IntlErrorCode } from 'next-intl';
import { notFound } from 'next/navigation';
import { isAppLocale } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale;

  // Validate that the incoming `locale` parameter is valid
  if (!isAppLocale(locale)) notFound();

  return {
    locale,
    onError(error) {
      //console.error(error);
    },
    getMessageFallback({ namespace, key, error }) {
      const path = [namespace, key].filter((part) => part != null).join('.');

      if (error.code === IntlErrorCode.MISSING_MESSAGE) {
        return path + ' is not yet translated';
      } else {
        return 'Dear developer, please fix this message: ' + path;
      }
    },
    messages: (await import(`../locales/${locale}/localization.json`)).default,
  };
});
