import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { localizedPath } from '../../utils/page-alternates';
import type RaceModel from '../../models/RaceModel';
import Layout from 'components/Layout/Layout';
import OptionsBar from 'components/OptionsBar/OptionsBar';
import Races from 'components/Races/Races';
import {
  calendarConfig,
  getDefaultDisplayYear,
  loadCalendarYear,
} from '../../utils/calendar-data';

export default async function Schedule({ year: season, timezone }: {
  year?: number;
  timezone?: string;
}) {
  const year = season ?? getDefaultDisplayYear();
  const { races }: { races: RaceModel[] } = await loadCalendarYear(year);
  const locale = await getLocale();
  const t = await getTranslations('All');

  return (
    <Layout year={year} showCTABar>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <nav aria-label={t('years.title')} className="flex flex-wrap gap-x-4 gap-y-1 font-semibold">
          {calendarConfig.availableYears.map(value => (
            <Link
              key={value}
              href={localizedPath(locale, `/year/${value}`)}
              aria-current={value === season ? 'page' : undefined}
              className="underline underline-offset-4 hover:text-dark-green"
            >
              {t('badminton.seasonLink', { year: String(value) })}
            </Link>
          ))}
        </nav>
        {season && (
          <p className="text-muted">
            {t('badminton.seasonSummary', {
              year: String(year),
              count: races.length,
              major: races.filter(race => race.isMajor).length,
            })}
          </p>
        )}
      </div>
      {!timezone && <OptionsBar />}
      <Races year={year} config={calendarConfig} races={races} timezone={timezone} />
    </Layout>
  );
}
