'use client';

import React, { FunctionComponent } from 'react';
import { LANGUAGE_NAMES } from '../../utils/locale-registry';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '../../navigation';
import { isAppLocale } from '../../routing';
import { usePlausible } from 'next-plausible';

const LanguageSelector: FunctionComponent = () => {
  const t = useTranslations('All');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const plausible = usePlausible();

  const onChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const language = event.target.value;
    if (!isAppLocale(language)) return;

    router.push(pathname || '/', { locale: language });

    plausible('Changed Language', {
      props: {
        language,
      },
    });
  };

  return (
    <div>
      <label htmlFor="language" className="sr-only">
        {t('languageSelector')}
      </label>
      <select
        aria-label="Language"
        name="language"
        onChange={onChange}
        value={locale}
        className="bg-white text-gray-900 pl-3 pr-9 py-1 text-base
        border-gray-300 focus:outline-none focus:ring-indigo-500
        focus:border-indigo-500 sm:text-sm rounded-md"
      >
        {Object.entries(LANGUAGE_NAMES).map(([language, name]) => (
          <option value={language} key={language}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default LanguageSelector;
