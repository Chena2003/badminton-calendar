import type { TournamentEntry } from './tournament-pages';
import type { TournamentRecord } from './structured-data';

// Record significant content edits by canonical path (without locale).
// For a fixture correction, date only its /tournament/<slug> entry here.
// Reading a source or rebuilding the app does not change the page date.
const pageEdits: Record<string, string> = {
  '': '2026-12-30',
  '/tournament/european-mixed-team-championships-2027': '2026-12-31',
  '/tournament/asian-mixed-team-championships-2027': '2026-12-31',
  '/year/2025': '2026-12-30',
  '/year/2026': '2026-12-30',
  '/year/2027': '2026-12-30',
  '/series/super-1000': '2026-12-30',
};

export function getPageUpdates(
  entries: TournamentEntry[],
  series: { tournaments: TournamentRecord[]; flagshipChampionships: TournamentRecord[] },
  homeYear: number,
  edits = pageEdits,
) {
  const dates = new Map(Object.entries(edits));
  const seriesSlugs = new Set(
    [...series.tournaments, ...series.flagshipChampionships].map((race) => race.slug),
  );
  function include(path: string, day: string) {
    if (day > (dates.get(path) ?? '')) dates.set(path, day);
  }

  for (const { year, race } of entries) {
    const path = `/tournament/${race.slug}`;
    // The 2027 detail pages gained visible source and round information.
    if (year === 2027 && race.source?.url && race.source.retrievedOn) {
      include(path, '2026-12-30');
    }
    const changed = edits[path];
    if (!changed) continue;
    include(`/year/${year}`, changed);
    if (year === homeYear) include('', changed);
    if (seriesSlugs.has(race.slug)) include('/series/super-1000', changed);
  }
  return dates;
}
