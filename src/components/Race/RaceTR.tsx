import dayjs from 'dayjs';
import { calendarDate } from '../../utils/calendar-date';
import { useLocale, useTranslations } from 'next-intl';
import { FunctionComponent } from 'react';
import { useUserContext } from '../../components/UserContext';

export interface RaceRowTR {
  collapsed: Boolean;
  hasOccured: boolean;
  hasMultipleFeaturedEvents: boolean;
  isNextRace: boolean;
  sessionTitle: string;
  date: string;
  isFeaturedSession: boolean;
  event: string;
  eventLocaleKey: string;
  slug: string;
  index: number;
  config: any;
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
  index,
  config,
}: RaceRowTR) => {
  const t = useTranslations('All');
  const locale = useLocale();

  if (locale != 'en') {
    dayjs.locale(locale);
  }

  var eventName = event;
  if (t(eventLocaleKey) != eventLocaleKey) {
    eventName = t(eventLocaleKey);
  }

  let { timezone, timeFormat } = useUserContext();

  // 根据语言环境选择日期格式
  const isChineseLocale = locale === 'zh' || locale === 'zh-HK';
  const dateFormat = isChineseLocale ? 'M月D日' : 'D MMM';
  const dateTimeFormat = isChineseLocale
    ? (timeFormat == 12 ? 'M月D日 h:mm A' : 'M月D日 HH:mm')
    : (timeFormat == 12 ? 'D MMM h:mm A' : 'D MMM HH:mm');

  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(date);

  if (hasMultipleFeaturedEvents) {
    var blankColumnCount = config.featuredSessions.length - 1;

    return (
      <tr
        className={`${collapsed ? 'hidden' : ''} ${hasOccured ? 'line-through text-muted' : ''} divide-y divide-white/5`}
      >
        <td className=""></td>
        <td className="p-4">{sessionTitle}</td>
        <td className="text-right">
          <div className="pr-2 md:pr-4">
            {calendarDate(date, timezone)
              .format(dateOnly ? dateFormat : dateTimeFormat)}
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
          {calendarDate(date, timezone).format(dateFormat)}
        </td>
        <td className="" headers={`time_header ${slug}-header`}>
          <div className={`text-right md:text-left pr-2 md:pr-0`}>
            {dateOnly ? '—' : calendarDate(date, timezone).format(timeFormat == 12 ? 'h:mm A' : 'HH:mm')}
          </div>
        </td>
      </tr>
    );
  }
};

export default RaceTR;
