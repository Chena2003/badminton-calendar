'use client';

import { useLocale, useTranslations } from 'next-intl';
import { localizedPath } from '../../utils/page-alternates';
import GitHubIcon from '../Icons/GitHubIcon';
import Link from 'next/link';

const Footer = () => {
  const locale = useLocale();
  const t = useTranslations('All');

  return (
    <footer className="max-w-screen-lg mx-auto mt-2 md:mt-4 px-0 sm:px-2 pb-8">
      <div className="pt-4 px-2 text-center md:text-left">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-2">
          <p className="text-lg text-gray-400 px-2 md:px-0 flex items-center justify-center md:justify-start gap-2 font-semibold">
            <span>Made by Chena</span>
            <a
              href="https://github.com/Chena2003"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center hover:text-gray-300 transition-colors"
              aria-label="GitHub Profile"
            >
              <GitHubIcon className="w-7 h-7" />
            </a>
          </p>

          <nav
            aria-label="Footer"
            className="text-sm md:text-base text-gray-400 px-2 md:px-0 flex flex-wrap items-center justify-center md:justify-end gap-x-2 gap-y-1"
          >
            <Link
              href={localizedPath(locale, '/years')}
              className="hover:text-gray-300 transition-colors"
            >
              {t('years.title')}
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={localizedPath(locale, '/timezones')}
              className="hover:text-gray-300 transition-colors"
            >
              {t('timezones.title')}
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={localizedPath(locale, '/series/super-1000')}
              className="hover:text-gray-300 transition-colors"
            >
              {t('footer.super1000')}
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={localizedPath(locale, '/guide')}
              className="hover:text-gray-300 transition-colors"
            >
              {t('footer.guide')}
            </Link>
          </nav>
        </div>

        <p className="text-base text-gray-400 text-xsm px-2 md:px-0">
          {t(`${process.env.NEXT_PUBLIC_SITE_KEY}.footnote`)}
        </p>
      </div>
    </footer>
  );
};

export default Footer;
