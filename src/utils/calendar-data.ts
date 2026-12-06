import calendarConfig from '../../_db/badminton/config.json';

export { calendarConfig };

export function getDefaultDisplayYear(now: Date = new Date()): number {
  const currentYear = now.getFullYear();
  if (calendarConfig.availableYears.includes(currentYear)) {
    return currentYear;
  }
  return calendarConfig.calendarOutputYear;
}

export async function loadCalendarYear(year: number) {
  return (await import(`../../_db/badminton/${year}.json`)).default;
}
