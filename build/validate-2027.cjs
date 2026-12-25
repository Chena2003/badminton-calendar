const assert = require('node:assert/strict');
const { generateData } = require('./generate-2027-data');
const { getSubscriptionYears } = require('./calendar-years');
const source = require('../_db/badminton/sources/bwf-calendar-2027.json');
const data = require('../_db/badminton/2027.json');
const config = require('../_db/badminton/config.json');
const localesConfig = require('../src/config/locales.json');

const LOCALE_CODES = localesConfig.locales.map((entry) => entry.code);

const TBC_VALUES = new Set([
  'tbc',
  'city tbc',
  'to be confirmed',
  '举办城市待定',
  '舉辦城市待定',
  '待定',
]);

const TBC_SLUGS = new Set(['tbc', 'city-tbc', 'to-be-confirmed']);

const LOCATION_ALIASES = {
  'mulheim-an-der-ruhr': 'mulheim',
  'new-delhi-india': 'new-delhi',
  'huelva-spain': 'huelva',
  'horsens-denmark': 'horsens',
};

function normalizeLocationKey(raw) {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed || TBC_VALUES.has(trimmed.toLowerCase())) return null;
  const slug = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug || TBC_SLUGS.has(slug)) return null;
  return LOCATION_ALIASES[slug] ?? slug;
}

function flattenEntries(obj, prefix = '') {
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(out, flattenEntries(value, fullKey));
    } else {
      out[fullKey] = value;
    }
  }
  return out;
}

function extractPlaceholders(value) {
  return [...new Set([...String(value).matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]))].sort();
}

// 1. Validate 2027 dataset integrity
assert.deepEqual(data, generateData(source), 'Regenerate data after changing the source snapshot');
assert.equal(data.races.length, 48);
assert.equal(data.races.reduce((n, r) => n + Object.keys(r.sessions).length, 0), 312);
assert.equal(new Set(source.events.map((event) => event.tournamentId)).size, data.races.length);
assert.deepEqual(getSubscriptionYears(config), [2026, 2027]);
assert.ok(config.availableYears.includes(config.calendarOutputYear));
assert.throws(() => getSubscriptionYears({ ...config, subscriptionYears: [2099] }));

const seen = new Set();
for (const race of data.races) {
  assert.ok(!seen.has(race.slug), 'Duplicate slug');
  seen.add(race.slug);
  const dates = Object.values(race.sessions);
  assert.equal(dates[0], race.startDate);
  assert.equal(dates.at(-1), race.endDate);
  assert.ok(dates.every((d, i) => i === 0 || Date.parse(d) - Date.parse(dates[i - 1]) === 86400000));
  assert.ok(Object.values(race.sessionTypes).every((stage) => stage === 'unknown'));
  assert.equal(race.isMajor, ['finals', 'championship'].includes(race.type) || race.category === '1000');
  assert.equal(race.dateOnly, true);
  assert.equal(race.latitude, undefined, 'The source does not publish venue coordinates');
}

const byKey = Object.fromEntries(data.races.map((r) => [r.localeKey, r]));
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

// 2. Validate all 13 locale packs for key parity, non-empty values, and placeholder alignment
assert.equal(LOCALE_CODES.length, 13, 'Expected 13 locales in src/config/locales.json');
const localeBundles = Object.fromEntries(
  LOCALE_CODES.map((lang) => [lang, require(`../locales/${lang}/localization.json`)]),
);

const enFlat = flattenEntries(localeBundles.en);
const enKeys = Object.keys(enFlat);

for (const lang of LOCALE_CODES) {
  const flat = flattenEntries(localeBundles[lang]);
  const keys = Object.keys(flat);
  assert.equal(
    keys.length,
    enKeys.length,
    `${lang}: expected ${enKeys.length} keys, got ${keys.length}`,
  );

  for (const key of enKeys) {
    assert.ok(key in flat, `${lang}: missing translation key ${key}`);
    assert.equal(typeof flat[key], 'string', `${lang}: key ${key} must be a string`);
    assert.ok(flat[key].trim().length > 0, `${lang}: key ${key} must not be empty`);

    const expectedPlaceholders = extractPlaceholders(enFlat[key]);
    const actualPlaceholders = extractPlaceholders(flat[key]);
    const allowedExtra =
      key === 'All.share.tournament.description'
        ? ['englishName']
        : key === 'All.share.super1000.description'
          ? ['count']
          : [];
    const allowedOptional =
      key === 'All.share.super1000.title' ? ['count'] : [];

    for (const placeholder of actualPlaceholders) {
      assert.ok(
        expectedPlaceholders.includes(placeholder) || allowedExtra.includes(placeholder),
        `${lang}: unexpected placeholder {${placeholder}} in ${key}`,
      );
    }
    for (const placeholder of expectedPlaceholders) {
      assert.ok(
        actualPlaceholders.includes(placeholder) || allowedOptional.includes(placeholder),
        `${lang}: missing placeholder {${placeholder}} in ${key}`,
      );
    }
  }
}

// 3. Validate 100% tournament, schedule day, and city translation coverage across all available years
const allCityKeys = new Set();
const allRaceKeys = new Set();

for (const year of config.availableYears) {
  const season = require(`../_db/badminton/${year}.json`);
  for (const race of season.races) {
    allRaceKeys.add(race.localeKey);
    const cityKey = race.locationTbc
      ? null
      : normalizeLocationKey(race.englishLocation || race.location);
    if (!race.locationTbc) {
      assert.ok(
        cityKey,
        `${year}/${race.slug}: non-TBC tournament must resolve to a canonical city key`,
      );
      allCityKeys.add(cityKey);
    }

    for (const lang of LOCALE_CODES) {
      const strings = localeBundles[lang].All;
      assert.ok(
        strings.races[race.localeKey],
        `${lang}: missing tournament translation for ${race.localeKey} (${year})`,
      );
      if (cityKey) {
        assert.ok(
          strings.locations[cityKey],
          `${lang}: missing city translation for ${cityKey} (${year}/${race.slug})`,
        );
      }
      for (const day of Object.keys(race.sessions || {})) {
        assert.ok(
          strings.schedule[day],
          `${lang}: missing schedule day translation for ${day} (${year}/${race.slug})`,
        );
      }
    }
  }
}

console.log(
  `Validated 48 tournaments (2027), 312 dates, ${LOCALE_CODES.length} locales (${enKeys.length} keys each), ${allRaceKeys.size} race keys, ${allCityKeys.size} canonical cities, major flags and subscription years.`,
);
