import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Races from '../Races';
import { UserContextProvider } from '../../UserContext';
import RaceModel from '../../../models/RaceModel';

const sampleRaces: RaceModel[] = [
  {
    round: 1,
    name: '马来西亚公开赛',
    englishName: 'Malaysia Open',
    location: '吉隆坡',
    englishLocation: 'Kuala Lumpur',
    type: 'open',
    category: '1000',
    isMajor: true,
    startDate: '2026-01-06',
    endDate: '2026-01-11',
    sessions: {
      day1: '2026-01-06',
      day2: '2026-01-07',
      day3: '2026-01-08',
      day4: '2026-01-09',
      day5: '2026-01-10',
      day6: '2026-01-11',
    },
    sessionTypes: {
      day1: 'group',
      day2: 'group',
      day3: 'group',
      day4: 'semifinal',
      day5: 'semifinal',
      day6: 'final',
    },
    slug: 'malaysia-open-2026',
    localeKey: 'malaysia-open',
    tbc: false,
    canceled: false,
  },
  {
    round: 2,
    name: '瑞士公开赛',
    englishName: 'Swiss Open',
    location: '巴塞尔',
    englishLocation: 'Basel',
    type: 'open',
    category: '300',
    isMajor: false,
    startDate: '2026-03-10',
    endDate: '2026-03-15',
    sessions: {
      day1: '2026-03-10',
      day2: '2026-03-11',
      day3: '2026-03-12',
      day4: '2026-03-13',
      day5: '2026-03-14',
      day6: '2026-03-15',
    },
    sessionTypes: {
      day1: 'group',
      day2: 'group',
      day3: 'group',
      day4: 'semifinal',
      day5: 'semifinal',
      day6: 'final',
    },
    slug: 'swiss-open-2026',
    localeKey: 'swiss-open',
    tbc: false,
    canceled: false,
  },
  {
    round: 3,
    name: '中国瑞昌羽毛球大师赛',
    englishName: 'Ruichang China Masters',
    location: '瑞昌',
    englishLocation: 'Ruichang',
    type: 'open',
    category: '100',
    isMajor: false,
    startDate: '2026-03-10',
    endDate: '2026-03-15',
    sessions: {
      day1: '2026-03-10',
      day2: '2026-03-11',
      day3: '2026-03-12',
      day4: '2026-03-13',
      day5: '2026-03-14',
      day6: '2026-03-15',
    },
    sessionTypes: {
      day1: 'group',
      day2: 'group',
      day3: 'group',
      day4: 'semifinal',
      day5: 'semifinal',
      day6: 'final',
    },
    slug: 'ruichang-china-masters-2026',
    localeKey: 'ruichang-china-masters',
    tbc: false,
    canceled: false,
  },
  {
    round: 4,
    name: '亚洲羽毛球锦标赛',
    englishName: 'Badminton Asia Championships',
    location: '宁波',
    englishLocation: 'Ningbo',
    type: 'championship',
    isMajor: true,
    startDate: '2026-04-07',
    endDate: '2026-04-12',
    sessions: {
      day1: '2026-04-07',
      day2: '2026-04-08',
      day3: '2026-04-09',
      day4: '2026-04-10',
      day5: '2026-04-11',
      day6: '2026-04-12',
    },
    sessionTypes: {
      day1: 'group',
      day2: 'group',
      day3: 'group',
      day4: 'semifinal',
      day5: 'semifinal',
      day6: 'final',
    },
    slug: 'asian-championships-2026',
    localeKey: 'asian-championships',
    tbc: false,
    canceled: false,
  },
];

function renderRaces() {
  return render(
    <UserContextProvider>
      <Races
        year={2026}
        races={sampleRaces}
        config={{ featuredSessions: [] }}
      />
    </UserContextProvider>,
  );
}

describe('Races view switcher & unified filter bar', () => {
  // The spring fixtures have finished, but the December finals are still ahead.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders unified filter tags in the expected order including 300 and 100', () => {
    renderRaces();
    const expectedLabels = [
      'filters.all',
      'filters.major',
      'filters.championship',
      'filters.1000',
      'filters.750',
      'filters.500',
      'filters.300',
      'filters.100',
    ];
    const buttons = expectedLabels.map((label) =>
      screen.getByRole('button', { name: label }),
    );
    expect(buttons).toHaveLength(8);
    // Verify DOM order matches expected sequence
    for (let i = 0; i < buttons.length - 1; i++) {
      expect(
        buttons[i].compareDocumentPosition(buttons[i + 1]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it('defaults to list view and filters 300 and 100 categories correctly', async () => {
    const user = userEvent.setup();
    renderRaces();

    expect(document.getElementById('events-table')).toBeInTheDocument();
    expect(screen.queryByTestId('year-calendar')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'filters.300' }));
    expect(screen.getByText('races.swiss-open')).toBeInTheDocument();
    expect(
      screen.queryByText('races.ruichang-china-masters'),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'filters.100' }));
    expect(
      screen.getByText('races.ruichang-china-masters'),
    ).toBeInTheDocument();
    expect(screen.queryByText('races.swiss-open')).not.toBeInTheDocument();
  });

  it('switches to 12-month calendar view with hover details and click inspector', async () => {
    const user = userEvent.setup();
    renderRaces();

    await user.click(
      screen.getByRole('button', { name: 'calendarView.calendar' }),
    );

    const calendar = screen.getByTestId('year-calendar');
    expect(calendar).toBeInTheDocument();
    expect(document.getElementById('events-table')).not.toBeInTheDocument();
    expect(calendar.querySelectorAll('article')).toHaveLength(12);

    // Final day (2026-01-11) has final-day indicator dot
    const finalDayBtn = screen.getByTestId('cal-day-2026-01-11');
    expect(
      within(finalDayBtn).getByLabelText('calendarView.finalDay'),
    ).toBeInTheDocument();

    // Hovering an overlapping day shows both tournaments in hover popover
    const overlapDayBtn = screen.getByTestId('cal-day-2026-03-10');
    await user.hover(overlapDayBtn);
    const popover = screen.getByTestId('calendar-hover-popover');
    expect(popover).toBeInTheDocument();
    expect(within(popover).getByText('races.swiss-open')).toBeInTheDocument();
    expect(
      within(popover).getByText('races.ruichang-china-masters'),
    ).toBeInTheDocument();

    // Clicking a day opens full schedule modal and Escape closes it
    await user.click(finalDayBtn);
    const modal = screen.getByTestId('calendar-inspector-modal');
    expect(modal).toBeInTheDocument();
    expect(within(modal).getByText('races.malaysia-open')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(
      screen.queryByTestId('calendar-inspector-modal'),
    ).not.toBeInTheDocument();
  });

  it('subdues past races in an active season, restores on hover, and keeps all races visible even when collapsePastRaces is on', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('collapsePastRaces', 'true');

    const activeSeasonRaces: RaceModel[] = [
      ...sampleRaces,
      {
        round: 5,
        name: '世界羽联总决赛',
        englishName: 'BWF World Tour Finals',
        location: '杭州',
        englishLocation: 'Hangzhou',
        type: 'finals',
        isMajor: true,
        startDate: '2026-12-20',
        endDate: '2026-12-25',
        sessions: {
          day1: '2026-12-20',
          day2: '2026-12-21',
          day3: '2026-12-22',
          day4: '2026-12-23',
          day5: '2026-12-24',
          day6: '2026-12-25',
        },
        sessionTypes: {
          day1: 'group',
          day2: 'group',
          day3: 'group',
          day4: 'semifinal',
          day5: 'semifinal',
          day6: 'final',
        },
        slug: 'world-tour-finals-2026',
        localeKey: 'world-tour-finals',
        tbc: false,
        canceled: false,
      },
    ];

    render(
      <UserContextProvider>
        <Races
          year={2026}
          races={activeSeasonRaces}
          config={{ featuredSessions: [] }}
        />
      </UserContextProvider>,
    );

    await user.click(
      screen.getByRole('button', { name: 'calendarView.calendar' }),
    );

    // Past tournament stays rendered (not hidden by collapsePastRaces) and is subdued
    const pastDayBtn = screen.getByTestId('cal-day-2026-01-06');
    expect(pastDayBtn).toHaveAttribute('data-past', 'true');
    expect(pastDayBtn.className).toContain('opacity-40');

    const pastListItem = screen.getByTestId('cal-list-malaysia-open-2026');
    expect(pastListItem.innerHTML).toContain('line-through');

    // Hovering restores full clarity
    await user.hover(pastDayBtn);
    expect(pastDayBtn.className).toContain('opacity-100');
    await user.unhover(pastDayBtn);

    // Upcoming tournament stays at full opacity without line-through once hover clears
    const futureDayBtn = screen.getByTestId('cal-day-2026-12-20');
    expect(futureDayBtn).toHaveAttribute('data-past', 'false');
    await waitFor(() => {
      expect(futureDayBtn.className).toContain('opacity-100');
    });

    const futureListItem = screen.getByTestId('cal-list-world-tour-finals-2026');
    expect(futureListItem.innerHTML).not.toContain('line-through');
  });

  it('does not dim a completely past season where all races have ended', async () => {
    const user = userEvent.setup();
    renderRaces(); // All 4 sampleRaces are Jan–Apr 2026 (all before Dec 2026)

    await user.click(
      screen.getByRole('button', { name: 'calendarView.calendar' }),
    );

    const janDayBtn = screen.getByTestId('cal-day-2026-01-06');
    expect(janDayBtn).toHaveAttribute('data-past', 'false');
    expect(janDayBtn.className).toContain('opacity-100');
  });

  it('keeps hover detail card open when cursor moves onto it and closes after leaving', async () => {
    const user = userEvent.setup();
    renderRaces();

    await user.click(
      screen.getByRole('button', { name: 'calendarView.calendar' }),
    );

    const dayBtn = screen.getByTestId('cal-day-2026-01-06');
    await user.hover(dayBtn);
    const popover = screen.getByTestId('calendar-hover-popover');
    expect(popover).toBeInTheDocument();

    // Moving cursor off the day cell onto the popover keeps it open
    await user.unhover(dayBtn);
    await user.hover(popover);
    await new Promise((resolve) => setTimeout(resolve, 220));
    expect(screen.getByTestId('calendar-hover-popover')).toBeInTheDocument();

    // Leaving the popover closes it after the grace delay
    await user.unhover(popover);
    await waitFor(() => {
      expect(
        screen.queryByTestId('calendar-hover-popover'),
      ).not.toBeInTheDocument();
    });
  });
});
