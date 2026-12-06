import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import type { DateArray, EventAttributes } from 'ics';
import type RaceModel from '../models/RaceModel';
import { calendarConfig } from './calendar-data';
import { calendarSeasons, serializeCalendar } from './calendar-ics';

dayjs.extend(utc);

export function parseLegacyFeed(path: string[]) {
  const language = path.length === 1 ? 'en' : path.length === 2 && path[0] === 'zh' ? 'zh' : null;
  if (!language) return null;
  const filename = path.at(-1);
  const match = /^badminton-calendar_([a-z_]+?)(?:_(alarm)(?:-(0|30|60|90|120))?)?\.ics$/.exec(filename);
  if (!match) return null;
  const phases = match[1].split('_');
  // These four names and their order are part of the published URLs.
  const canonical = ['group', 'semifinal', 'final', 'unknown'].filter(key => phases.includes(key));
  if (canonical.join('_') !== match[1]) return null;
  return { language, filename, phases, alarm: match[2] ? Number(match[3] ?? 30) : null };
}

function eventDate(date: dayjs.Dayjs, allDay: boolean): DateArray {
  const day: [number, number, number] = [date.year(), date.month() + 1, date.date()];
  return allDay ? day : [...day, date.hour(), date.minute()];
}

export async function legacyCalendar(feed: NonNullable<ReturnType<typeof parseLegacyFeed>>, timestamp: number) {
  const { language, phases, alarm } = feed;
  const strings = (await import(`../../locales/${language}/localization.json`)).default.All;
  const events: (EventAttributes & { timestamp: number })[] = [];
  const seasons = await calendarSeasons();
  for (const { year, races } of seasons) {
    for (let index = 0; index < races.length; index++) {
      const race: RaceModel = races[index];
      for (const [key, date] of Object.entries(race.sessions ?? {})) {
        const phase = race.sessionTypes?.[key] ?? key;
        // Every old phase subscription includes dates whose round is still unknown.
        if (phase !== 'unknown' && !phases.includes(phase)) continue;
        const session = strings.scheduleAbbreviated?.[key] ?? strings.schedule[key] ?? key[0].toUpperCase() + key.slice(1);
        const title = `BADMINTON: ${session} (${strings.races[race.localeKey] ?? race.name})`;
        const start = dayjs.utc(date);
        const end = race.dateOnly ? start.add(1, 'day') : start.add(2, 'hour');
        events.push({
          timestamp,
          title: (race.canceled ? `(${strings.badges.canceled}) ` : '') + (race.tbc ? `(${strings.badges.tbc}) ` : '') + title,
          start: eventDate(start, race.dateOnly), end: eventDate(end, race.dateOnly),
          startInputType: 'utc',
          description: race.dateOnly ? strings.calendar.dateOnlyNotice : undefined,
          location: language === 'en' ? race.englishLocation || race.location : race.location,
          productId: calendarConfig.url,
          // Published event UIDs must stay stable when the website changes domains.
          uid: `http://${year}.badminton-calendar.com/#E${index}_${year}_${key}`,
          sequence: year,
          categories: [session, 'BADMINTON'],
          geo: race.latitude != null && race.longitude != null ? {lat: Number(race.latitude), lon: Number(race.longitude)} : undefined,
          status: race.canceled ? 'CANCELLED' : race.tbc ? 'TENTATIVE' : 'CONFIRMED',
          alarms: alarm !== null && !race.dateOnly ? [{
            action: 'display', description: `${title} starts in ${alarm} minutes`,
            trigger: { minutes: alarm, before: true }, repeat: 0,
          }] : [],
        });
      }
    }
  }
  return serializeCalendar(events);
}
