export { default as calendarConfig } from '../../_db/badminton/config.json';

export async function loadCalendarYear(year: number) {
  return (await import(`../../_db/badminton/${year}.json`)).default;
}
