import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import handler from '../pages/api/badminton-calendar/legacy/[...feed]';
import { parseLegacyFeed } from '../utils/legacy-calendar';

const example = 'zh/badminton-calendar_group_alarm-0.ics';
const server = createServer((req, res) => {
  const feed = req.url.slice(1).split('/');
  void handler(Object.assign(req, { query: { feed } }), res);
});
function request(headers: HeadersInit = {}, method = 'GET', path = example) {
  const { port } = server.address() as AddressInfo;
  return fetch(`http://127.0.0.1:${port}/${path}`, { method, headers });
}

describe('legacy calendar subscriptions', () => {
  beforeAll(async () => {
    vi.stubEnv('CALENDAR_BUILD_TIME', '2026-12-06T03:00:00.000Z');
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await new Promise<void>(resolve => server.close(() => resolve()));
  });

  it('accepts every published language, phase combination and alarm suffix', () => {
    const phases = ['group', 'semifinal', 'final', 'unknown'];
    for (let mask = 1; mask < 16; mask++) {
      const selected = phases.filter((_, bit) => mask & (1 << bit));
      for (const language of ['en', 'zh']) {
        for (const [suffix, alarm] of Object.entries({
          '': null, _alarm: 30, '_alarm-0': 0, '_alarm-30': 30, '_alarm-60': 60, '_alarm-90': 90, '_alarm-120': 120,
        })) {
          const filename = 'badminton-calendar_' + selected.join('_') + suffix + '.ics';
          expect(parseLegacyFeed(language === 'en' ? [filename] : ['zh', filename]))
            .toEqual({ language, filename, phases: selected, alarm });
        }
      }
    }
  });

  it.each(['group_group', 'final_group', 'alarm', 'other', 'group_alarm-5'])('rejects unpublished filename %s', async name => {
    expect((await request({}, 'GET', 'badminton-calendar_' + name + '.ics')).status).toBe(404);
  });

  it('keeps timed and all-day event identities, durations and alarm rules', async () => {
    const res = await request();
    const events = (await res.text()).split('BEGIN:VEVENT');
    const timed = events.find(e => e.includes('UID:http://2026.badminton-calendar.com/#E0_2026_day1\r\n'));
    expect(timed).toContain('DTSTART:20260106T000000Z');
    expect(timed).toContain('DTEND:20260106T020000Z');
    expect(timed).toContain('BEGIN:VALARM');
    const allDay = events.find(e => e.includes('UID:http://2027.badminton-calendar.com/#E0_2027_day1\r\n'));
    expect(allDay).toContain('DTSTART;VALUE=DATE:20270106');
    expect(allDay).not.toContain('BEGIN:VALARM');
  });

  it('revalidates with ETag or Last-Modified and serves byte ranges', async () => {
    const head = await request({}, 'HEAD');
    const etag = head.headers.get('etag');
    const modified = head.headers.get('last-modified');
    expect(await head.text()).toBe('');
    expect(Number(head.headers.get('content-length'))).toBeGreaterThan(0);
    expect((await request({ 'If-None-Match': 'W/' + etag })).status).toBe(304);
    expect((await request({ 'If-Modified-Since': modified })).status).toBe(304);
    expect((await request({ 'If-None-Match': '"previous"', 'If-Modified-Since': modified })).status).toBe(200);
    const partial = await request({ Range: 'bytes=0-14', 'If-Range': etag });
    expect(partial.status).toBe(206);
    expect(await partial.text()).toBe('BEGIN:VCALENDAR');
    expect((await request({ Range: 'bytes=999999999-' })).status).toBe(416);
  });
});
