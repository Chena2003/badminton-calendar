import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { expect, test, vi } from 'vitest';
import Race from '../components/Race/Race';
import SeasonLinks from '../components/Schedule/SeasonLinks';
import YearSelector from '../components/YearSelector/YearSelector';
import { calendarConfig } from '../utils/calendar-data';
import { LOCALE_CODES } from '../utils/locale-registry';
import { createMockRace } from './helpers/fixtures';

vi.unmock('next-intl');
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), useParams: () => ({}) }));

test.each(LOCALE_CODES)('%s renders localized season and tournament links', async (locale) => {
  const messages = (await import(`../../locales/${locale}/localization.json`)).default;
  const item = createMockRace({ slug: 'all-england-open-2027', localeKey: 'all-england-open' });
  const { container, getByRole } = render(
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">
      <YearSelector year={2027} />
      <table>
        <Race
          item={item}
          index={0}
          isNextRace={false}
          hasOccured={false}
          shouldCollapsePastRaces={false}
          collapsed
          config={{ featuredSessions: [] }}
          currentTime={new Date('2025-01-01')}
        />
      </table>
      <SeasonLinks />
    </NextIntlClientProvider>,
  );
  const prefix = locale === 'en' ? '' : `/${locale}`;
  expect(getByRole('combobox', { name: messages.All.years.title })).toHaveValue('2027');
  expect(Array.from(container.querySelectorAll('nav a'), (a) => a.getAttribute('href'))).toEqual(
    calendarConfig.availableYears.map((year) => `${prefix}/year/${year}`),
  );
  const link = container.querySelector('tbody a');
  expect(link?.getAttribute('href')).toBe(`${prefix}/tournament/${item.slug}`);
  expect(link?.textContent).toBe(messages.All.races[item.localeKey]);
});
