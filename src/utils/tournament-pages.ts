import { calendarConfig, loadCalendarYear } from './calendar-data';
import {
  getTournamentDateRange,
  type SeasonDataset,
  type SeasonSource,
  type TournamentRecord,
} from './structured-data';

export interface TournamentEntry {
  year: number;
  race: TournamentRecord;
  seasonSource?: SeasonSource;
}

export async function loadAllTournaments(): Promise<TournamentEntry[]> {
  const seasons = await Promise.all(
    calendarConfig.availableYears.map(async (year) => {
      const data = (await loadCalendarYear(year)) as SeasonDataset;
      return data.races.map((race) => ({
        year,
        race,
        seasonSource: data.source,
      }));
    }),
  );

  return seasons.flat();
}

export async function getAllTournamentSlugs(): Promise<string[]> {
  const entries = await loadAllTournaments();
  return entries.map((entry) => entry.race.slug);
}

export async function getTournamentSlugsByYear(year: number): Promise<string[]> {
  const data = (await loadCalendarYear(year)) as SeasonDataset;
  return data.races.map((race) => race.slug);
}

export async function getTournamentBySlug(
  slug: string,
): Promise<TournamentEntry | undefined> {
  const entries = await loadAllTournaments();
  return entries.find((entry) => entry.race.slug === slug);
}

export async function getHistoricalEditions(
  localeKey: string,
): Promise<TournamentEntry[]> {
  const entries = await loadAllTournaments();
  return entries
    .filter((entry) => entry.race.localeKey === localeKey)
    .sort((a, b) => b.year - a.year);
}

export async function getSameMonthTournaments(
  year: number,
  startDate: string | undefined,
  excludeSlug: string,
): Promise<TournamentEntry[]> {
  if (!startDate || startDate.length < 7) return [];
  const monthPrefix = startDate.slice(0, 7);
  const data = (await loadCalendarYear(year)) as SeasonDataset;
  return data.races
    .filter((race) => {
      if (race.slug === excludeSlug) return false;
      const range = getTournamentDateRange(race);
      return Boolean(range.startDate && range.startDate.startsWith(monthPrefix));
    })
    .map((race) => ({
      year,
      race,
      seasonSource: data.source,
    }));
}

export async function getSuper1000Overview(
  year: number = calendarConfig.calendarOutputYear,
): Promise<{
  year: number;
  tournaments: TournamentRecord[];
  flagshipChampionships: TournamentRecord[];
  seasonSource?: SeasonSource;
}> {
  const data = (await loadCalendarYear(year)) as SeasonDataset;
  const tournaments = data.races.filter(
    (race) => race.type === 'open' && race.category === '1000',
  );
  const flagshipChampionships = data.races.filter(
    (race) =>
      race.type === 'finals' ||
      race.type === 'olympics' ||
      race.localeKey === 'world-championships' ||
      race.localeKey === 'sudirman-cup' ||
      race.localeKey === 'thomas-and-uber-cup',
  );

  return {
    year,
    tournaments,
    flagshipChampionships,
    seasonSource: data.source,
  };
}

export function getTournamentDayCount(race: TournamentRecord): number {
  const sessionCount = Object.keys(race.sessions ?? {}).length;
  if (sessionCount > 0) return sessionCount;
  const { startDate, endDate } = getTournamentDateRange(race);
  if (startDate && endDate) {
    const startMs = Date.parse(startDate);
    const endMs = Date.parse(endDate);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs >= startMs) {
      return Math.round((endMs - startMs) / 86_400_000) + 1;
    }
  }
  return 1;
}

export function formatDateRangeText(
  startDate: string | undefined,
  endDate: string | undefined,
): string {
  if (!startDate) return 'TBC';
  if (!endDate || startDate === endDate) return startDate;
  return `${startDate} – ${endDate}`;
}
