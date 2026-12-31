import { render, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { NextRequest } from 'next/server';
import type { ReactNode } from 'react';
import { expect, test, vi } from 'vitest';
import messages from '../../locales/en/localization.json';
import TournamentDetailPage from '../app/[locale]/tournament/[slug]/page';
import { GET } from '../app/api/badminton-calendar/route';
import { getTournamentBySlug } from '../utils/tournament-pages';
import { getTournamentTimetable } from '../utils/tournament-timetables';

vi.unmock('next-intl');
vi.mock('components/Layout/Layout', () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('next-intl/server', async () => {
  const { createTranslator } = await import('next-intl');
  return {
    setRequestLocale: vi.fn(),
    getMessages: () => messages,
    getTranslations: () =>
      createTranslator({ locale: 'en', messages, namespace: 'All' }),
  };
});

const tallinn = 'european-mixed-team-championships-2027';
const qingdao = 'asian-mixed-team-championships-2027';

async function detail(slug: string) {
  const page = await TournamentDetailPage({
    params: Promise.resolve({ locale: 'en', slug }),
  });
  const view = render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      {page}
    </NextIntlClientProvider>,
  );
  const rows = within(view.getAllByRole('table')[0])
    .getAllByRole('row')
    .slice(1);
  const starts = rows.map((row) =>
    Array.from(row.querySelectorAll('time'), (time) => time.dateTime),
  );
  return { view, rows, starts };
}

test('Tallinn leaves the disputed daytime session open on all three group days', async () => {
  const { view, starts, rows } = await detail(tallinn);
  expect(starts).toEqual([
    ['17:30'],
    ['17:30'],
    ['17:30'],
    ['12:00', '17:00'],
    ['13:00'],
  ]);
  for (const row of rows.slice(0, 3)) {
    expect(row).toHaveTextContent('Daytime TBC');
    expect(row).toHaveTextContent('Group stage');
  }
  expect(view.getByText(/UTC\+2/)).toBeVisible();
  expect(view.getByText('EMTC 2027 (Eesti)')).toHaveAttribute(
    'href',
    'https://emtc2027.ee/',
  );
  expect(view.getByText('EMTC 2027 (English)')).toHaveAttribute(
    'href',
    'https://emtc2027.ee/?lang=en',
  );
  expect(view.queryByText(messages.All.calendar.dateOnlyNotice)).toBeNull();
});

test('Qingdao shows all provisional sessions from the prospectus, not the draw or meetings', async () => {
  const { view, rows, starts } = await detail(qingdao);
  const group = ['10:00', '14:30', '19:00'];
  expect(starts).toEqual([
    group,
    group,
    group,
    ['13:30', '19:00'],
    ['13:30', '19:00'],
    ['15:00'],
  ]);
  expect(rows[3]).toHaveTextContent('Quarterfinals');
  expect(rows[4]).toHaveTextContent('Semifinals');
  expect(rows[5]).toHaveTextContent('Finals');
  expect(view.getByText(/UTC\+8/)).toBeVisible();
  expect(view.getByText('Provisional schedule')).toBeVisible();
  expect(view.getByText('Badminton Asia (PDF)')).toHaveAttribute(
    'href',
    expect.stringContaining('22nd-Dec.pdf#page=6'),
  );
  expect(
    view.getByText(messages.All.tournamentPage.allDaySubscription),
  ).toBeVisible();
  expect(view.queryByText(messages.All.calendar.dateOnlyNotice)).toBeNull();
});

test('other tournaments retain their original notices and rescheduled fixtures ignore stale starts', async () => {
  const { view, starts } = await detail(
    'african-mixed-team-championships-2027',
  );
  expect(view.getByText(messages.All.calendar.dateOnlyNotice)).toBeVisible();
  expect(starts.flat()).toEqual([]);
  const { race } = (await getTournamentBySlug(tallinn))!;
  expect(
    getTournamentTimetable({
      ...race,
      sessions: { ...race.sessions, day1: '2027-01-05' },
    }),
  ).toBeUndefined();
});

test('the 11 subscription events keep their UIDs, dates, all-day boundaries and original filter', async () => {
  const url =
    'https://badminton-calendar.com/api/badminton-calendar?year=2027&lang=en&c=1&a=30&sg=1&ss=1&sf=1';
  const ics = await (await GET(new NextRequest(url))).text();
  const events = ics
    .split('BEGIN:VEVENT')
    .slice(1)
    .filter((event) =>
      [tallinn, qingdao].some((slug) =>
        event.includes('UID:2027-' + slug + '-'),
      ),
    );
  expect(events).toHaveLength(11);
  for (const [slug, first, count] of [
    [tallinn, 6, 5],
    [qingdao, 12, 6],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const event = events.find((e) =>
        e.includes('UID:2027-' + slug + '-day' + (i + 1)),
      );
      expect(event).toContain(
        'DTSTART;VALUE=DATE:202701' + String(first + i).padStart(2, '0'),
      );
      expect(event).toContain(
        'DTEND;VALUE=DATE:202701' + String(first + i + 1).padStart(2, '0'),
      );
      expect(event).not.toContain('BEGIN:VALARM');
    }
  }
  const excluded = await GET(new NextRequest(url + '&su=0'));
  expect(excluded.status).toBe(200);
  expect(await excluded.text()).not.toContain('BEGIN:VEVENT');
});
