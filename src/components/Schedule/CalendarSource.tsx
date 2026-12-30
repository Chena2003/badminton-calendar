import { useTranslations } from 'next-intl';
import type { SeasonSource } from '../../utils/structured-data';

export default function CalendarSource({ source, datesOnly }: {
  source?: Pick<SeasonSource, 'url' | 'retrievedOn'>;
  datesOnly: boolean;
}) {
  const t = useTranslations('All.calendar');
  if (!source?.url || !source.retrievedOn) return null;

  return (
    <aside className="mt-4 text-sm text-muted">
      <a href={source.url} className="underline underline-offset-4">
        {t('sourceRetrieved', { date: source.retrievedOn })}
      </a>
      {datesOnly && <div className="mt-1">{t('dateOnlyNotice')}</div>}
    </aside>
  );
}
