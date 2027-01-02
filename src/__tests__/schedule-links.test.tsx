import { fireEvent, render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { expect, test, vi } from 'vitest';
import Race from '../components/Race/Race';
import YearSelector from '../components/YearSelector/YearSelector';
import { calendarConfig, getDefaultDisplayYear } from '../utils/calendar-data';
import { LOCALE_CODES } from '../utils/locale-registry';
import { createMockRace } from './helpers/fixtures';

vi.unmock('next-intl');
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }), useParams: () => ({}) }));

test.each(LOCALE_CODES)('%s supports year selection and localized tournament links', async (locale) => {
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
    </NextIntlClientProvider>,
  );
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const selector = getByRole('combobox', { name: messages.All.years.title });
  expect(selector).toHaveValue('2027');
  for (const year of calendarConfig.availableYears) {
    fireEvent.change(selector, { target: { value: String(year) } });
    expect(push).toHaveBeenLastCalledWith(
      year === getDefaultDisplayYear() ? prefix || '/' : `${prefix}/year/${year}`,
    );
  }
  const link = container.querySelector('tbody a');
  expect(link?.getAttribute('href')).toBe(`${prefix}/tournament/${item.slug}`);
  expect(link?.textContent).toBe(messages.All.races[item.localeKey]);
});
