'use client';

import { useState } from 'react';
import { useUserContext } from 'components/UserContext';
import dayjs from 'dayjs';
import { sessionEnd } from '../../utils/calendar-date';
import Race, { RaceRow } from 'components/Race/Race';
import YearCalendar, { CalendarFilterKey } from 'components/Calendar/YearCalendar';
import RaceModel from '../../models/RaceModel';
import { useTranslations } from 'next-intl';

export interface Props {
  year: number;
  races: RaceModel[];
  timezone?: string;
  config: {
    featuredSessions: string[];
  };
}

type ViewMode = 'list' | 'calendar';

interface FilterTagConfig {
  key: CalendarFilterKey;
  labelKey: string;
  titleKey?: string;
  dotColor?: string;
  isRing?: boolean;
}

const filterTags: readonly FilterTagConfig[] = [
  { key: 'all', labelKey: 'filters.all' },
  { key: 'major', labelKey: 'filters.major', titleKey: 'badges.major', dotColor: '#dc2626', isRing: true },
  { key: 'championship', labelKey: 'filters.championship', dotColor: '#1d4ed8' },
  { key: '1000', labelKey: 'filters.1000', titleKey: 'categories.1000', dotColor: '#f59e0b' },
  { key: '750', labelKey: 'filters.750', titleKey: 'categories.750', dotColor: '#4f46e5' },
  { key: '500', labelKey: 'filters.500', titleKey: 'categories.500', dotColor: '#059669' },
  { key: '300', labelKey: 'filters.300', titleKey: 'categories.300', dotColor: '#0284c7' },
  { key: '100', labelKey: 'filters.100', titleKey: 'categories.100', dotColor: '#6b7280' },
];

function matchesFilter(item: RaceModel, filter: CalendarFilterKey): boolean {
  if (filter === 'all') return true;
  if (filter === 'major') return Boolean(item.isMajor);
  if (filter === 'championship') return item.type === 'championship';
  return item.type === 'open' && item.category === filter;
}

const Races = ({ year, races, config, timezone }: Props) => {
  const currentTime = new Date();
  const t = useTranslations('All');
  const title = t(`${process.env.NEXT_PUBLIC_SITE_KEY}.title`);
  const [activeFilter, setActiveFilter] = useState<CalendarFilterKey>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [hoveredFilter, setHoveredFilter] = useState<CalendarFilterKey | null>(
    null,
  );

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
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          {filterTags.map(({ key, labelKey, titleKey, dotColor, isRing }) => {
            const isActive = activeFilter === key;
            return (
              <button
                key={key}
                type="button"
                title={titleKey ? t(titleKey) : undefined}
                aria-pressed={isActive}
                onClick={() => {
                  setActiveFilter(key);
                  setHoveredFilter(null);
                }}
                onMouseEnter={() => {
                  if (
                    viewMode === 'calendar' &&
                    activeFilter === 'all' &&
                    key !== 'all'
                  ) {
                    setHoveredFilter(key);
                  }
                }}
                onMouseLeave={() => {
                  if (hoveredFilter === key) {
                    setHoveredFilter(null);
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-dark-green text-white border-dark-green font-semibold shadow-sm'
                    : 'bg-card text-primary border-themed hover:border-mid-green hover:text-dark-green dark:hover:text-light-green'
                }`}
              >
                {dotColor && (
                  <span
                    aria-hidden="true"
                    className={`inline-block rounded-full shrink-0 ${
                      isRing ? 'w-[9px] h-[9px] border-2' : 'w-2 h-2'
                    }`}
                    style={
                      isRing
                        ? {
                            borderColor: isActive ? '#ffffff' : dotColor,
                            backgroundColor: 'transparent',
                          }
                        : {
                            backgroundColor: dotColor,
                            boxShadow: isActive
                              ? '0 0 0 1.5px rgba(255, 255, 255, 0.9)'
                              : undefined,
                          }
                    }
                  />
                )}
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label={t('calendarView.viewSwitcher')}
          className="inline-flex items-center bg-card border border-themed rounded-lg p-[3px] gap-0.5 shadow-2xs ml-auto"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'list'}
            onClick={() => {
              setViewMode('list');
              setHoveredFilter(null);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'list'
                ? 'bg-dark-green text-white shadow-xs'
                : 'text-muted hover:text-primary'
            }`}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <circle cx="4" cy="6" r="1" />
              <circle cx="4" cy="12" r="1" />
              <circle cx="4" cy="18" r="1" />
            </svg>
            <span>{t('calendarView.list')}</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'calendar'}
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'calendar'
                ? 'bg-dark-green text-white shadow-xs'
                : 'text-muted hover:text-primary'
            }`}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{t('calendarView.calendar')}</span>
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <YearCalendar
          year={year}
          races={filteredRaces}
          previewFilter={hoveredFilter}
          subduePastRaces={racesOccured > 0 && racesOccured < races.length}
          currentTime={currentTime}
        />
      ) : (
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
                {config.featuredSessions.map((item: string) => {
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
      )}
    </div>
  );
};

export default Races;
