import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { calendarConfig } from '../../utils/calendar-data';
import { localizedPath } from '../../utils/page-alternates';

export default function SeasonLinks() {
  const locale = useLocale();
  const t = useTranslations('All');
  const label = t('share.years.title');

  return (
    <nav aria-label={label} className="mt-6 flex flex-wrap items-center justify-center gap-x-3 text-sm text-muted">
      <span>{label}</span>
      <div className="flex gap-3">
        {calendarConfig.availableYears.map((year) => (
          <Link
            key={year}
            href={localizedPath(locale, `/year/${year}`)}
            prefetch={false}
            aria-label={t('share.season.title', { year: String(year) })}
            className="py-2 underline underline-offset-4 hover:decoration-2"
          >
            {year}
          </Link>
        ))}
      </div>
    </nav>
  );
}
