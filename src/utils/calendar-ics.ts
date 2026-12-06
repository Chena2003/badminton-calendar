import { getSubscriptionYears } from '../../build/calendar-years';
import { calendarConfig, loadCalendarYear } from './calendar-data';
import { createEvents, type EventAttributes } from 'ics';

export async function calendarSeasons(years = getSubscriptionYears(calendarConfig)) {
  return Promise.all(years.map(async year => ({ year, races: (await loadCalendarYear(year)).races })));
}

export function serializeCalendar(events: EventAttributes[]) {
  const { error, value } = createEvents(events);
  if (error || !value) throw new Error(error?.message || 'Empty calendar output');
  return value;
}
