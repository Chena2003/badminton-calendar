'use client';

import dayjs from 'dayjs';
import Link from 'next/link';
import { localizedPath } from '../../utils/page-alternates';
import { sessionEnd } from '../../utils/calendar-date';
import { formatShortDate, formatTime } from '../../utils/locale-format';
import {
  resolveLocalizedLocationWithTranslator,
  resolveLocalizedRaceNameWithTranslator,
  tryTranslateKey,
} from '../../utils/location-i18n';
import { useTranslations, useLocale } from 'next-intl';
import { usePlausible } from 'next-plausible';
import React, { useState } from 'react';
import { useUserContext } from '../../components/UserContext';
import RaceModel from '../../models/RaceModel';
import CanceledBadge from '../Badges/CanceledBadge';
import EventLevelBadge from '../Badges/EventLevelBadge';
import MajorEventBadge from '../Badges/MajorEventBadge';
import NextBadge from '../Badges/NextBadge';
import TBCBadge from '../Badges/TBCBadge';
import RaceTR from '../Race/RaceTR';
import Toggle from '../Toggle/Toggle';

export interface RaceRow {
  isNextRace: boolean;
  hasOccured: boolean;
  shouldCollapsePastRaces: boolean;
  index: number;
  item: RaceModel;
  collapsed: boolean;
  config: {
    featuredSessions: string[];
  };
  currentTime: Date;
  timezone?: string;
}

const Race = ({
  item,
  index,
  shouldCollapsePastRaces,
  isNextRace,
  config,
  currentTime,
  timezone: pageTimezone,
}: RaceRow) => {
  const t = useTranslations('All');
  const plausible = usePlausible();
  const locale = useLocale();

  const { timezone: userTimezone, timeFormat } = useUserContext();
  const timezone = pageTimezone ?? userTimezone;
  const resolvedTimeFormat: 12 | 24 = timeFormat == 12 ? 12 : 24;
  const [collapsed, setCollapsed] = useState<boolean>(!isNextRace);

  const handleRowClick = () => {
    plausible(!collapsed ? 'Closed Event' : 'Opened Event', {
      props: {
        event: item.slug,
      },
    });

    setCollapsed(!collapsed);
  };

  const raceTitle = resolveLocalizedRaceNameWithTranslator(item, locale, t);
  const localizedLocation = resolveLocalizedLocationWithTranslator(
    item,
    locale,
    t,
  );
  const raceLocation =
    localizedLocation ??
    (item.locationTbc
      ? tryTranslateKey(t, 'calendar.cityTbc') ?? t('calendarView.tbcLocation')
      : undefined);

  const hasMultipleFeaturedEvents = config.featuredSessions.length !== 1;

  const sessionKeys = Object.keys(item.sessions || {});
  const firstEventSessionKey = sessionKeys[0];
  const lastEventSessionKey = sessionKeys.at(-1);

  const race: RaceRow = {
    isNextRace,
    hasOccured: lastEventSessionKey
      ? sessionEnd(item.sessions[lastEventSessionKey]).isBefore(dayjs(currentTime))
      : false,
    shouldCollapsePastRaces,
    index,
    item,
    collapsed: !isNextRace,
    config,
    currentTime,
  };

  return (
    <tbody
      id={item.slug}
      key={`${item.slug}-body`}
      className={`${rowClasses(race)} ${!collapsed ? 'divide-y divide-white/4' : ''}`}
    >
      <tr
        key={`${item.slug}-tr`}
        className="cursor-pointer"
        onClick={handleRowClick}
      >
        <td
          className="w-4 lg:w-8"
          headers={`${item.slug}-header toggle_header`}
        >
          <button
            type="button"
            aria-label={`${raceTitle} · ${t('tournamentPage.dailyTitle')}`}
            aria-expanded={!collapsed}
            className="flex size-8 cursor-pointer items-center justify-center rounded focus-visible:outline-2"
          >
            <Toggle collapsed={collapsed} />
          </button>
        </td>
        <th
          className="py-4 pr-4 lg:pr-8 text-left font-normal"
          id={`${item.slug}-header`}
        >
          <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:justify-between md:gap-4">
            <div className={`${titleRowClasses(race)} min-w-0 flex-1`}>
              <div className={titleRowTextClasses(race)}>
                <Link
                  href={localizedPath(locale, `/tournament/${item.slug}`)}
                  prefetch={false}
                  onClick={(event) => event.stopPropagation()}
                  className="no-underline underline-offset-4 hover:underline focus-visible:outline-2 [overflow-wrap:anywhere]"
                >
                  {raceTitle}
                </Link>
                {raceLocation && (
                  <span className="ml-2 font-normal text-muted text-sm">
                    - {raceLocation}
                  </span>
                )}
              </div>
            </div>

            {isNextRace && !item.tbc && !item.canceled && (
              <div className="md:shrink-0 md:w-[6.25rem]">
                <NextBadge />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 md:grid md:shrink-0 md:grid-cols-[6.25rem_6.25rem] md:items-center md:gap-2">
              <span className="empty:hidden md:empty:block md:w-full">
                {!item.canceled && (
                  <EventLevelBadge type={item.type} category={item.category} />
                )}
              </span>
              <span className="empty:hidden md:empty:block md:w-full">
                {item.canceled ? (
                  <CanceledBadge />
                ) : item.isMajor ? (
                  <MajorEventBadge />
                ) : item.tbc ? (
                  <TBCBadge />
                ) : null}
              </span>
            </div>
          </div>
        </th>
        {!hasMultipleFeaturedEvents ? (
          <>
            <td
              className={`text-right md:text-left ${titleRowClasses(race)}`}
              headers={`date_header ${item.slug}-header`}
            >
              <span className={titleRowTextClasses(race)}>
                {collapsed &&
                  item.sessions &&
                  item.sessions[config.featuredSessions[0]] &&
                  formatShortDate(
                    item.sessions[config.featuredSessions[0]],
                    locale,
                    timezone,
                  )}
              </span>
            </td>
            <td
              className={`${titleRowClasses(race)}`}
              headers={`time_header ${item.slug}-header`}
            >
              <div className="text-right md:text-left pr-2 md:pr-0">
                <span className={titleRowTextClasses(race)}>
                  {collapsed &&
                    item.sessions &&
                    item.sessions[config.featuredSessions[0]] &&
                    formatTime(
                      item.sessions[config.featuredSessions[0]],
                      locale,
                      resolvedTimeFormat,
                      timezone,
                    )}
                </span>
              </div>
            </td>
          </>
        ) : (
          <td className={`${titleRowClasses(race)} whitespace-nowrap`}>
            <div className="text-right pr-2 md:pr-4">
              <span className={titleRowTextClasses(race)}>
                {(() => {
                  if (!item.sessions || !firstEventSessionKey || !lastEventSessionKey) {
                    return '';
                  }
                  const firstLabel = formatShortDate(
                    item.sessions[firstEventSessionKey],
                    locale,
                    timezone,
                  );
                  const lastLabel = formatShortDate(
                    item.sessions[lastEventSessionKey],
                    locale,
                    timezone,
                  );
                  return firstLabel !== lastLabel
                    ? `${firstLabel} - ${lastLabel}`
                    : lastLabel;
                })()}
              </span>
            </div>
          </td>
        )}
      </tr>

      {sessionRows(race, collapsed)}
    </tbody>
  );

  function sessionRows(props: RaceRow, isCollapsed: boolean) {
    if (Object.keys(props.item.sessions).length != 0) {
      const rows: React.ReactElement[] = [];

      const keys = Object.keys(props.item.sessions);

      keys.forEach(function (sessionKey) {
        const sessionTitle =
          tryTranslateKey(t, `schedule.${sessionKey}`) ??
          sessionKey.replace(/./, (x) => x.toUpperCase());

        const hasOccured = sessionEnd(props.item.sessions[sessionKey])
          .isBefore(dayjs(props.currentTime));

        rows.push(
          <RaceTR
            key={`${props.item.localeKey}-${sessionKey}`}
            timezone={timezone}
            date={props.item.sessions[sessionKey]}
            isNextRace={isNextRace}
            sessionTitle={sessionTitle}
            collapsed={isCollapsed}
            hasMultipleFeaturedEvents={hasMultipleFeaturedEvents}
            hasOccured={hasOccured}
            isFeaturedSession={config.featuredSessions.includes(sessionKey)}
            event={props.item.name}
            eventLocaleKey={`races.${props.item.localeKey}`}
            slug={props.item.slug}
          />,
        );
      });

      return rows;
    } else {
      return <></>;
    }
  }

  function rowClasses(props: RaceRow) {
    let classes = 'rounded bg-row ';

    // Fade out TBC races a little
    if (props.item.tbc) {
      classes += 'text-gray-300 ';
    }

    if (!props.item.sessions) {
      return classes + 'text-primary ';
    }

    // Strikethrough past races
    if (props.hasOccured && !props.item.canceled) {
      classes += 'line-through text-muted ';
    } else if (props.hasOccured && props.item.canceled) {
      classes += 'text-muted ';
    } else {
      classes += 'text-primary ';
    }

    if (props.hasOccured && props.shouldCollapsePastRaces) {
      classes += 'hidden';
    }

    return classes;
  }

  function titleRowClasses(props: RaceRow) {
    let classes = '';

    // Highlight Next Race
    if (props.isNextRace) {
      classes += 'text-yellow-600 ';
    }

    if (
      props.item.sessions &&
      lastEventSessionKey &&
      !sessionEnd(props.item.sessions[lastEventSessionKey])
        .isBefore(dayjs(props.currentTime)) &&
      !props.item.canceled
    ) {
      classes += 'font-semibold ';
    }

    return classes;
  }

  function titleRowTextClasses(props: RaceRow) {
    if (!props.item.canceled) return '';

    return props.hasOccured
      ? 'line-through text-gray-500 '
      : 'line-through text-gray-400 ';
  }
};

export default Race;
