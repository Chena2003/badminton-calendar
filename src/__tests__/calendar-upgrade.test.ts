import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '../app/api/badminton-calendar/route';
import { calendarDate, sessionEnd } from '../utils/calendar-date';
import { LOCALE_CODES } from '../utils/locale-registry';

const all = 'o=1&lc=all&c=1&f=1&y=1&g=1&sg=1&ss=1&sf=1&lang=en';
async function request(query: string) {
  return GET(new NextRequest('https://badminton-calendar.com/api/badminton-calendar?' + query));
}
function unfold(value: string) {
  return value.replace(/\r?\n[ \t]/g, '');
}

describe('2027 calendar upgrade', () => {
  it('keeps old subscription URLs rolling across both years and preserves old UIDs', async () => {
    const response = await request(all);
    expect(response.status).toBe(200);
    const ics = unfold(await response.text());
    expect(ics).toContain('UID:2026-malaysia-open-2026-day1');
    expect(ics).toContain('UID:2027-malaysia-open-2027-day1');
    expect(ics).toContain('UID:2026-world-tour-finals-2026-day1');
  });

  it('exports all 312 dates as all-day entries without match alarms', async () => {
    const response = await request(all + '&year=2027&a=30');
    expect(response.status).toBe(200);
    const ics = unfold(await response.text());
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(312);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270531');
    expect(ics).toContain('DTEND;VALUE=DATE:20270601');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270606');
    expect(ics).toContain('UID:2027-sudirman-cup-2027-day12');
    expect(ics).toContain('UID:2027-world-championships-2027-day12');
    expect(ics).not.toContain('BEGIN:VALARM');
    expect(ics).not.toContain('UID:2026-');
    expect(ics).toContain('Round not announced');
    expect(ics).toContain('City TBC');
  });

  it('honors explicit exclusion of unpublished rounds', async () => {
    const response = await request(all + '&year=2027&su=0');
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain('BEGIN:VEVENT');
  });

  it('keeps championships, Super 1000 events and the finals for the major filter', async () => {
    const response = await request(all + '&year=2027&m=1');
    const ics = unfold(await response.text());
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(126);
    expect(ics).toContain('denmark-open-2027');
    expect(ics).toContain('sudirman-cup-2027');
    expect(ics).not.toContain('japan-open-2027');
  });

  it.each(['2027junk', '2027.0', '2028', '../../2027', ''])('rejects invalid year %s', async year => {
    expect((await request(all + '&year=' + encodeURIComponent(year))).status).toBe(400);
  });

  it.each(['lang=../en', 'lang=pt', 'lang=xx', 'a=NaN', 'a=-1', 'lc=900'])('rejects invalid input %s', async query => {
    expect((await request(query)).status).toBe(400);
  });

  it.each([...LOCALE_CODES])('supports %s on the 2027 data with valid ICS and localized fields', async lang => {
    const response = await request('o=1&c=1&f=1&lc=all&year=2027&lang=' + lang);
    expect(response.status).toBe(200);
    expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    const ics = unfold(await response.text());
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(312);
    expect(ics).toContain('UID:2027-all-england-open-2027-day1');
  });

  it('exports localized tournament names and localized host cities in ICS across scripts', async () => {
    const samples: Array<{ lang: string; expectedRace: string; expectedCity: string }> = [
      { lang: 'ja', expectedRace: '全英オープン', expectedCity: 'バーミンガム' },
      { lang: 'ko', expectedRace: '전영 오픈', expectedCity: '버밍엄' },
      { lang: 'th', expectedRace: 'ออลอิงแลนด์ โอเพ่น', expectedCity: 'เบอร์มิงแฮม' },
      { lang: 'hi', expectedRace: 'ऑल इंग्लैंड ओपन', expectedCity: 'नई दिल्ली' },
      { lang: 'de', expectedRace: 'Badminton-WM', expectedCity: 'Mülheim an der Ruhr' },
      { lang: 'fr', expectedRace: 'Championnats du monde', expectedCity: 'Bâle' },
      { lang: 'es', expectedRace: 'Campeonato Mundial de Bádminton', expectedCity: 'Nueva Delhi' },
      { lang: 'id', expectedRace: 'Kejuaraan Dunia BWF', expectedCity: 'Singapura' },
    ];

    for (const sample of samples) {
      const response = await request(`o=1&c=1&f=1&lc=all&year=2027&lang=${sample.lang}`);
      expect(response.status).toBe(200);
      const ics = unfold(await response.text());
      expect(ics).toContain(sample.expectedRace);
      expect(ics).toContain(`LOCATION:${sample.expectedCity}`);
      // Ensure non-Chinese ICS feeds never leak raw Chinese TBC strings
      expect(ics).not.toContain('举办城市待定');
    }
  });

  it.each(['America/Los_Angeles', 'Asia/Tokyo', 'Pacific/Honolulu'])('does not shift all-day dates in %s', zone => {
    expect(calendarDate('2027-03-14', zone).format('YYYY-MM-DD')).toBe('2027-03-14');
  });

  it('keeps a date-only event active throughout its final day', () => {
    expect(sessionEnd('2027-12-31').format('YYYY-MM-DD HH:mm')).toBe('2028-01-01 00:00');
  });

  it('still converts a real timestamp to the selected timezone', () => {
    expect(calendarDate('2027-01-21T01:00:00Z', 'America/Los_Angeles').format('YYYY-MM-DD HH:mm'))
      .toBe('2027-01-20 17:00');
  });
});
