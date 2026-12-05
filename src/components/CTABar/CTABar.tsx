'use client';

import Link from 'next/link';
import CalendarIcon from '../Icons/CalendarIcon';
import ChevronRightIcon from '../Icons/ChevronRightIcon';
import CoffeeIcon from '../Icons/CoffeeIcon';
import { useTranslations } from 'next-intl';

const CTABar = () => {
  const t = useTranslations('All');

  return (
    <div className="grid grid-cols-1 md:flex pt-4 gap-3 gap-y-2">
      <div className="h-12 grow">
        <Link
          href="/generate"
          className="bg-mid-green rounded-md shadow hover:bg-light-green hover:text-white flex justify-start content-center h-12 py-3 pl-12 relative"
        >
          {t('options.calendar')}
          <CalendarIcon className="absolute left-3 self-center" />
          <ChevronRightIcon className="absolute right-3 top-4" />
        </Link>
      </div>
      <div className="h-12 grow md:hidden">
        <a
          href="https://www.buymeacoffee.com/badmintoncal"
          className="bg-mid-green rounded-md shadow hover:bg-light-green hover:text-white flex justify-start content-center h-12 py-3 pl-12 relative"
        >
          <CoffeeIcon className="absolute left-3.5 self-center" />
          {t('footer.coffee')}
          <ChevronRightIcon className="absolute right-3 top-4" />
        </a>
      </div>
    </div>
  );
};

export default CTABar;
