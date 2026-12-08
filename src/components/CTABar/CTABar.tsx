'use client';

import Link from 'next/link';
import CalendarIcon from '../Icons/CalendarIcon';
import ChevronRightIcon from '../Icons/ChevronRightIcon';
import { useTranslations } from 'next-intl';

const CTABar = () => {
  const t = useTranslations('All');

  return (
    <div className="pt-4">
      <Link
        href="/generate"
        className="bg-mid-green rounded-md shadow hover:bg-light-green hover:text-white flex justify-start content-center h-12 py-3 pl-12 relative"
      >
        {t('options.calendar')}
        <CalendarIcon className="absolute left-3 self-center" />
        <ChevronRightIcon className="absolute right-3 top-4" />
      </Link>
    </div>
  );
};

export default CTABar;
