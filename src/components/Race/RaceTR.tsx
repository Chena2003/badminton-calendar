'use client';

import { useLocale, useTranslations } from 'next-intl';
import { FunctionComponent } from 'react';
import { useUserContext } from '../../components/UserContext';
import {
  formatShortDate,
  formatShortDateTime,
  formatTime,
} from '../../utils/locale-format';
import { tryTranslateKey } from '../../utils/location-i18n';

export interface RaceRowTR {
  collapsed: boolean;
  hasOccured: boolean;
  hasMultipleFeaturedEvents: boolean;
  isNextRace: boolean;
  sessionTitle: string;
  date: string;
  isFeaturedSession: boolean;
  event: string;
  eventLocaleKey: string;
  slug: string;
  timezone?: string;
}

const RaceTR: FunctionComponent<RaceRowTR> = ({
  hasMultipleFeaturedEvents,
  sessionTitle,
  collapsed,
  hasOccured,
  isFeaturedSession,
  date,
  isNextRace,
  event,
  eventLocaleKey,
  slug,
  timezone: pageTimezone,
}: RaceRowTR) => {
  const t = useTranslations('All');
  const locale = useLocale();

  const translatedEvent = tryTranslateKey(t, eventLocaleKey);
  const eventName =
    translatedEvent && translatedEvent !== eventLocaleKey
      ? translatedEvent
      : event;

  const { timezone: userTimezone, timeFormat } = useUserContext();
  const timezone = pageTimezone ?? userTimezone;
  const resolvedTimeFormat: 12 | 24 = timeFormat == 12 ? 12 : 24;

  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(date);

  if (hasMultipleFeaturedEvents) {
    return (
      <tr
        className={`${collapsed ? 'hidden' : ''} ${hasOccured ? 'line-through text-muted' : ''} divide-y divide-white/5`}
      >
        <td className=""></td>
        <td className="p-4">{sessionTitle}</td>
        <td className="text-right">
          <div className="pr-2 md:pr-4">
            {dateOnly
              ? formatShortDate(date, locale, timezone)
              : formatShortDateTime(date, locale, resolvedTimeFormat, timezone)}
          </div>
        </td>
      </tr>
    );
  } else {
    return (
      <tr
        className={`${collapsed ? 'hidden' : ''} ${hasOccured ? 'line-through text-muted' : ''} ${!hasOccured && isFeaturedSession ? 'font-bold' : ''} ${isNextRace && isFeaturedSession ? 'text-yellow-600' : ''}`}
      >
        <td className=""></td>
        <td className="p-4">
          <span className="hidden">{eventName}</span> {sessionTitle}
        </td>
        <td
          className="text-right md:text-left"
          headers={`date_header ${slug}-header`}
        >
          {formatShortDate(date, locale, timezone)}
        </td>
        <td className="" headers={`time_header ${slug}-header`}>
          <div className="text-right md:text-left pr-2 md:pr-0">
            {dateOnly
              ? '—'
              : formatTime(date, locale, resolvedTimeFormat, timezone)}
          </div>
        </td>
      </tr>
    );
  }
};

export default RaceTR;
