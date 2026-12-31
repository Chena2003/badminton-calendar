import type { TournamentRecord } from './structured-data';

// Local starts for the detail page only. A session can span several courts;
// it is not a match time or a new calendar event.
interface SessionDay {
  round: 'group' | 'quarterfinal' | 'semifinal' | 'final';
  starts: string[];
  daytimeTbc?: boolean;
}

interface Timetable {
  offset: string;
  tentative: boolean;
  sources: { label: string; url: string }[];
  days: Record<string, SessionDay>;
}

// The Estonian and English programmes disagree about the first group session.
const tallinnGroup: SessionDay = {
  round: 'group',
  daytimeTbc: true,
  starts: ['17:30'],
};
const qingdaoGroup: SessionDay = {
  round: 'group',
  starts: ['10:00', '14:30', '19:00'],
};

const timetables: Record<string, Timetable> = {
  'european-mixed-team-championships-2027': {
    offset: 'UTC+2',
    tentative: false,
    sources: [
      { label: 'EMTC 2027 (Eesti)', url: 'https://emtc2027.ee/' },
      { label: 'EMTC 2027 (English)', url: 'https://emtc2027.ee/?lang=en' },
    ],
    days: {
      '2027-01-06': tallinnGroup,
      '2027-01-07': tallinnGroup,
      '2027-01-08': tallinnGroup,
      '2027-01-09': { round: 'semifinal', starts: ['12:00', '17:00'] },
      '2027-01-10': { round: 'final', starts: ['13:00'] },
    },
  },
  'asian-mixed-team-championships-2027': {
    offset: 'UTC+8',
    tentative: true,
    sources: [
      {
        label: 'Badminton Asia (PDF)',
        url: 'https://badmintonasia.org/wp-content/uploads/2026/08/TSINGTAO-Badminton-Asia-Mixed-Team-Championship-2027-Tournaments-Prospectus-22nd-Dec.pdf#page=6',
      },
    ],
    days: {
      '2027-01-12': qingdaoGroup,
      '2027-01-13': qingdaoGroup,
      '2027-01-14': qingdaoGroup,
      '2027-01-15': { round: 'quarterfinal', starts: ['13:30', '19:00'] },
      '2027-01-16': { round: 'semifinal', starts: ['13:30', '19:00'] },
      '2027-01-17': { round: 'final', starts: ['15:00'] },
    },
  },
};

export function getTournamentTimetable(
  race: TournamentRecord,
): Timetable | undefined {
  const timetable = timetables[race.slug];
  if (
    !timetable ||
    race.canceled ||
    !race.dateOnly ||
    race.stageStatus !== 'unpublished'
  ) {
    return undefined;
  }

  // Never apply stale times to a rescheduled event.
  const dates = new Set(Object.values(race.sessions ?? {}));
  const published = Object.keys(timetable.days);
  return dates.size === published.length &&
    published.every((date) => dates.has(date))
    ? timetable
    : undefined;
}
