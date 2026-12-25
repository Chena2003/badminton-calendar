import { NextRequest, NextResponse } from 'next/server';
import { createEvents, type EventAttributes } from 'ics';
import dayjs from 'dayjs';
import { getSubscriptionYears } from '../../../../build/calendar-years';
import { calendarConfig, loadCalendarYear } from '../../../utils/calendar-data';
import { isChineseLocale, isSupportedLocale } from '../../../utils/locale-registry';
import {
  resolveLocalizedLocation,
  resolveLocalizedRaceName,
} from '../../../utils/location-i18n';
import { localizedPath } from '../../../utils/page-alternates';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Tournament {
  name: string;
  englishName?: string;
  location: string;
  englishLocation?: string;
  slug: string;
  localeKey: string;
  type: string;
  category?: string;
  isMajor: boolean;
  dateOnly?: boolean;
  tbc?: boolean;
  canceled?: boolean;
  sessions: Record<string, string>;
  sessionTypes?: Record<string, string>;
}
interface CalendarConfig {
  availableYears: number[];
  sessionTypes: Record<string, {name: string}>;
  url: string;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const language = searchParams.get('lang') || 'zh';
    if (!isSupportedLocale(language)) {
      return NextResponse.json({error: 'Unsupported language'}, {status: 400});
    }
    const alarmMinutes = Number(searchParams.get('a') || '0');
    if (!Number.isInteger(alarmMinutes) || alarmMinutes < 0 || alarmMinutes > 10080) {
      return NextResponse.json({error: 'Invalid alarm minutes'}, {status: 400});
    }
    const filters = {
      includeOpen: searchParams.get('o') === '1',
      minCategory: searchParams.get('lc') || 'all',
      includeChampionship: searchParams.get('c') === '1',
      includeFinals: searchParams.get('f') === '1',
      includeOlympics: searchParams.get('y') === '1',
      includeAsianGames: searchParams.get('g') === '1',
      onlyMajor: searchParams.get('m') === '1',
      includeGroup: searchParams.get('sg') === '1',
      includeSemifinal: searchParams.get('ss') === '1',
      includeFinal: searchParams.get('sf') === '1',
      // Existing subscription URLs continue receiving dates with unpublished rounds.
      includeUnknown: searchParams.get('su') !== '0',
      alarmMinutes,
      language,
    };
    if (!['all', '100', '300', '500', '750', '1000'].includes(filters.minCategory)) {
      return NextResponse.json({error: 'Invalid category'}, {status: 400});
    }

    const config: CalendarConfig = calendarConfig;
    const requestedYear = searchParams.get('year');
    if (requestedYear !== null &&
        (!/^\d{4}$/.test(requestedYear) || !config.availableYears.includes(Number(requestedYear)))) {
      return NextResponse.json({error: 'Unsupported year'}, {status: 400});
    }
    // No year means a rolling subscription; explicit year means a fixed-year export.
    const years = requestedYear === null ? getSubscriptionYears(calendarConfig) : [Number(requestedYear)];
    const i18n = (await import(`../../../../locales/${language}/localization.json`)).default;
    const strings = i18n.All;
    const events: EventAttributes[] = [];
    const sessionFilters: Record<string, boolean> = {
      group: filters.includeGroup,
      semifinal: filters.includeSemifinal,
      final: filters.includeFinal,
      unknown: filters.includeUnknown,
    };

    for (const year of years) {
      const { races } = await loadCalendarYear(year);
      for (const race of races as Tournament[]) {
        const typeMatch =
          (race.type === 'open' && filters.includeOpen) ||
          (race.type === 'championship' && filters.includeChampionship) ||
          (race.type === 'finals' && filters.includeFinals) ||
          (race.type === 'olympics' && filters.includeOlympics) ||
          (race.type === 'asiangames' && filters.includeAsianGames);
        if (!typeMatch || (filters.onlyMajor && !race.isMajor)) continue;
        if (race.type === 'open' && filters.minCategory !== 'all' &&
            !(Number(race.category) >= Number(filters.minCategory))) continue;

        for (const [dayKey, dateStr] of Object.entries(race.sessions || {})) {
          const sessionType = race.sessionTypes?.[dayKey] || 'group';
          if (!(sessionFilters[sessionType] ?? filters.includeUnknown)) continue;
          const raceName = resolveLocalizedRaceName(race, language, strings.races);
          const location =
            resolveLocalizedLocation(race, language, strings.locations) ??
            strings.calendar?.cityTbc ??
            (isChineseLocale(language)
              ? race.location
              : race.englishLocation || race.location);
          const sessionName = sessionType === 'unknown'
            ? (strings.schedule?.[dayKey] || dayKey) + ' — ' + strings.sessionTypes.unknown
            : strings.sessionTypes?.[sessionType] || config.sessionTypes[sessionType]?.name || sessionType;
          const start = dayjs(dateStr);
          const startDay: [number, number, number] = [start.year(), start.month() + 1, start.date()];
          const nextDay = start.add(1, 'day');
          const endDay: [number, number, number] = [nextDay.year(), nextDay.month() + 1, nextDay.date()];
          const event: EventAttributes = {
            // A date-only source must not turn into a fabricated 09:00-21:00 match.
            start: race.dateOnly ? startDay : [...startDay, 9, 0],
            end: race.dateOnly ? endDay : [...startDay, 21, 0],
            title: (strings.calendar?.title || 'Badminton') + ': ' + sessionName + ' (' + raceName + ')',
            description: raceName + '\n' + location +
              (race.dateOnly ? '\n' + strings.calendar.dateOnlyNotice : ''),
            location,
            url: 'https://' + config.url + localizedPath(language, '/year/' + year) + '#' + race.slug,
            uid: year + '-' + race.slug + '-' + dayKey,
            productId: config.url,
            status: race.canceled ? 'CANCELLED' : race.tbc ? 'TENTATIVE' : 'CONFIRMED',
          };
          if (filters.alarmMinutes > 0 && !race.dateOnly) {
            event.alarms = [{
              action: 'display',
              description: raceName + ' - ' + sessionName,
              trigger: {minutes: filters.alarmMinutes, before: true},
              repeat: 0,
            }];
          }
          events.push(event);
        }
      }
    }
    const { error, value } = createEvents(events);
    if (error || !value) throw new Error(error?.message || 'Empty calendar output');
    return new NextResponse(value, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'attachment; filename="badminton-calendar' +
          (requestedYear ? '-' + requestedYear : '') + '.ics"',
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (error) {
    console.error('Error generating ICS file:', error);
    return NextResponse.json({error: 'Failed to generate ICS file'}, {status: 500});
  }
}
