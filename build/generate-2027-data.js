const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = require('../_db/badminton/sources/bwf-calendar-2027.json');

function generateData(source) {
  const races = source.events.map((event) => {
    const sessions = {};
    const sessionTypes = {};
    const start = Date.parse(event.startDate + 'T00:00:00Z');
    const end = Date.parse(event.endDate + 'T00:00:00Z');
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) {
      throw new Error('Invalid date range: ' + event.key);
    }
    for (let day = start, i = 1; day <= end; day += 86400000, i++) {
      const key = 'day' + i;
      sessions[key] = new Date(day).toISOString().slice(0, 10);
      // The annual calendar does not publish rounds or match times.
      sessionTypes[key] = 'unknown';
    }
    const type = ['finals', 'championship'].includes(event.level) ? event.level : 'open';
    return {
      name: event.name,
      englishName: event.englishName,
      location: event.location,
      englishLocation: event.englishLocation,
      type,
      ...(type === 'open' ? {category: event.level} : {}),
      isMajor: type !== 'open' || event.level === '1000',
      startDate: event.startDate,
      endDate: event.endDate,
      dateOnly: true,
      locationTbc: event.officialCity === 'TBC',
      stageStatus: 'unpublished',
      sessions,
      sessionTypes,
      slug: event.key + '-2027',
      localeKey: event.key,
      source: {url: source.url, tournamentId: event.tournamentId, retrievedOn: source.retrievedOn},
    };
  }).sort((a, b) => a.startDate.localeCompare(b.startDate) || a.slug.localeCompare(b.slug));
  if (new Set(races.map(r => r.slug)).size !== races.length) throw new Error('Duplicate slugs');
  return {
    year: 2027,
    source: {
      title: source.title, url: source.url, retrievedOn: source.retrievedOn,
      scope: source.scope, note: source.extraction,
    },
    races,
  };
}

module.exports = {generateData};
if (require.main === module) {
  const data = generateData(source);
  fs.writeFileSync(path.join(root, '_db/badminton/2027.json'), JSON.stringify(data, null, 2) + '\n');
  console.log('Generated ' + data.races.length + ' tournaments from the pinned BWF source.');
}
