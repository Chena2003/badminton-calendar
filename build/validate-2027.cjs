const assert = require('node:assert/strict');
const {generateData} = require('./generate-2027-data');
const {getSubscriptionYears} = require('./calendar-years');
const source = require('../_db/badminton/sources/bwf-calendar-2027.json');
const data = require('../_db/badminton/2027.json');
const config = require('../_db/badminton/config.json');
assert.deepEqual(data, generateData(source), 'Regenerate data after changing the source snapshot');
assert.equal(data.races.length, 48);
assert.equal(data.races.reduce((n, r) => n + Object.keys(r.sessions).length, 0), 312);
assert.equal(new Set(source.events.map(event => event.tournamentId)).size, data.races.length);
assert.deepEqual(getSubscriptionYears(config), [2026, 2027]);
assert.ok(config.availableYears.includes(config.calendarOutputYear));
assert.throws(() => getSubscriptionYears({...config, subscriptionYears: [2099]}));
const seen = new Set();
for (const race of data.races) {
  assert.ok(!seen.has(race.slug), 'Duplicate slug');
  seen.add(race.slug);
  const dates = Object.values(race.sessions);
  assert.equal(dates[0], race.startDate);
  assert.equal(dates.at(-1), race.endDate);
  assert.ok(dates.every((d, i) => i === 0 || Date.parse(d) - Date.parse(dates[i - 1]) === 86400000));
  assert.ok(Object.values(race.sessionTypes).every(stage => stage === 'unknown'));
  assert.equal(race.isMajor, ['finals', 'championship'].includes(race.type) || race.category === '1000');
  assert.equal(race.dateOnly, true);
  assert.equal(race.latitude, undefined, 'The source does not publish venue coordinates');
  for (const lang of ['en', 'zh', 'zh-HK']) {
    const strings = require('../locales/' + lang + '/localization.json').All;
    assert.ok(strings.races[race.localeKey], lang + ': missing tournament translation');
    for (const day of Object.keys(race.sessions)) assert.ok(strings.schedule[day], lang + ': missing day');
  }
}
const byKey = Object.fromEntries(data.races.map(r => [r.localeKey, r]));
assert.equal(byKey['china-open'].englishLocation, 'Chengdu');
assert.equal(byKey['us-open'].englishLocation, 'Los Angeles');
assert.equal(byKey['denmark-open'].category, '1000');
assert.equal(byKey['german-open'].category, '500');
assert.equal(byKey['japan-open'].category, '750');
assert.equal(byKey['hylo-open'].category, '300');
assert.equal(byKey['indonesia-super-100-2'].startDate, '2027-09-21');
assert.equal(byKey['macau-open'].startDate, '2027-08-03');
assert.equal(byKey['sudirman-cup'].sessions.day12, '2027-05-02');
assert.equal(byKey['world-championships'].sessions.day12, '2027-07-25');
assert.equal(byKey['canada-open'].locationTbc, true);
assert.equal(byKey['world-tour-finals'].locationTbc, true);
assert.equal(byKey['indonesia-open'].sessions.day11, '2027-06-06');
console.log('Validated 48 tournaments, 312 dates, translations, major flags and subscription years.');
