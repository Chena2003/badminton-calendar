'use client';

import { useState } from 'react';
import { useUserContext } from 'components/UserContext';
import dayjs from 'dayjs';
import { sessionEnd } from '../../utils/calendar-date';
import Race, { RaceRow } from 'components/Race/Race';
import RaceModel from '../../models/RaceModel';
import { useTranslations } from 'next-intl';

export interface Props {
  year: number;
  races: RaceModel[];
  timezone?: string;
  config: any;
}

const filterTags = [
  { key: 'all', labelKey: 'categories.all' },
  { key: 'major', labelKey: 'badges.major' },
  { key: '1000', labelKey: 'categories.1000' },
  { key: '750', labelKey: 'categories.750' },
  { key: '500', labelKey: 'categories.500' },
  { key: 'championship', labelKey: 'eventTypes.championship' },
] as const;

type FilterKey = (typeof filterTags)[number]['key'];

function matchesFilter(item: RaceModel, filter: FilterKey): boolean {
  if (filter === 'all') return true;
  if (filter === 'major') return Boolean(item.isMajor);
  if (filter === 'championship') return item.type === 'championship';
  return item.type === 'open' && item.category === filter;
}

const Races = ({ year, races, config, timezone }: Props) => {
  const currentTime = new Date();
  const t = useTranslations('All');
  const title = t(`${process.env.NEXT_PUBLIC_SITE_KEY}.title`);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const { collapsePastRaces } = useUserContext();

  let isNextRace = false;
  let hasSetNextRace = false;

  // Check if we have more than 1 race that has already occurred and collapse them.
  const racesOccured = races.reduce((count, item) => {
    if (!item.sessions) return count;

    const lastSessionKey = Object.keys(item.sessions).at(-1);
    if (!lastSessionKey) return count;

    const hasOccurred = sessionEnd(item.sessions[lastSessionKey])
      .isBefore(dayjs(currentTime));

    return hasOccurred ? count + 1 : count;
  }, 0);

  const shouldCollapsePastRaces =
    racesOccured > 0 && racesOccured < races.length && collapsePastRaces;

  const filteredRaces = races.filter((item) =>
    matchesFilter(item, activeFilter),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {filterTags.map(({ key, labelKey }) => {
          const isActive = activeFilter === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveFilter(key)}
              className={`rounded-md border px-3 py-1.5 text-sm transition-colors cursor-pointer ${
                isActive
                  ? 'bg-dark-green text-white border-dark-green font-semibold shadow-sm'
                  : 'bg-card text-primary border-themed hover:border-mid-green hover:text-dark-green dark:hover:text-light-green'
              }`}
            >
              {t(labelKey)}
            </button>
          );
        })}
      </div>
      <table id="events-table" className="w-full">
        {config.featuredSessions.length === 1 ? (
          <thead className="hidden">
            <tr>
              <th scope="col" className="w-8" id="toggle_header">
                Toggle
              </th>
              <th scope="col">{title}</th>
              <th scope="col" id="date_header">
                {t('date')}
              </th>
              <th scope="col" id="time_header">
                {t('time')}
              </th>
            </tr>
          </thead>
        ) : (
          <thead>
            <tr className="hidden">
              <th scope="col" className="w-8"></th>
              <th scope="col">{title}</th>
              {config.featuredSessions.map((item: string, index: number) => {
                return <th scope="col" key={`${item}-col`}></th>;
              })}
            </tr>
          </thead>
        )}

        {filteredRaces.map((item, index) => {
          const hasMultipleFeaturedEvents =
            config.featuredSessions.length !== 1;

          const sessionKeys = Object.keys(item.sessions || {});
          const lastSessionKey = sessionKeys.at(-1);

          const sessionDate = item.sessions
            ? hasMultipleFeaturedEvents && lastSessionKey
              ? sessionEnd(item.sessions[lastSessionKey])
              : dayjs(item.sessions[config.featuredSessions[0]])
            : dayjs();

          isNextRace = false;

          if (
            item.sessions &&
            sessionDate.isAfter(dayjs(currentTime)) &&
            !hasSetNextRace &&
            !item.canceled &&
            !item.tbc
          ) {
            isNextRace = true;
            hasSetNextRace = true;
          }

          const race: RaceRow = {
            isNextRace,
            hasOccured: sessionDate.isBefore(dayjs(currentTime)),
            shouldCollapsePastRaces,
            index,
            item,
            collapsed: !isNextRace,
            config,
            currentTime,
            timezone,
          };

          return <Race {...race} key={`${item.slug}-race`} />;
        })}
      </table>
    </div>
  );
};

export default Races;
