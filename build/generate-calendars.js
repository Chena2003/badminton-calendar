const fs = require('fs');
const ics = require('ics');
const dayjs = require('dayjs');
const { getSubscriptionYears } = require('./calendar-years');

// Grab the current i18n config
let i18nConfig = fs.readFileSync('_i18n.json');
let i18n = JSON.parse(i18nConfig);

function generateCalendars(siteKey) {
  let rawConfig = fs.readFileSync(`_db/${siteKey}/config.json`);
  let config = JSON.parse(rawConfig);

  // Determine year to generate based off config...
  const data = { races: getSubscriptionYears(config).flatMap(year => {
    const season = JSON.parse(fs.readFileSync(`_db/${siteKey}/${year}.json`));
    return season.races.map((race, index) => ({...race, calendarYear: year, calendarIndex: index}));
  }) };
  let prefix = siteKey.toUpperCase();

  const sessionMap = config.sessionMap || Object.fromEntries(
    Object.keys(config.sessionTypes).map(key => [key, key]),
  );
  const sessionTypes = Object.values(sessionMap);
  if (config.sessions?.includes('other') && !sessionTypes.includes('other')) {
    sessionTypes.push('other');
  }

  // The order of session types is part of the published subscription URL.
  const combinations = [''];
  for (const type of sessionTypes) {
    combinations.push(...combinations.map(prefix => prefix ? `${prefix}_${type}` : type));
  }
  const suffixes = ['', '_alarm', '_alarm-0', '_alarm-30', '_alarm-60', '_alarm-90', '_alarm-120'];
  const filenames = combinations.slice(1).flatMap(types => suffixes.map(suffix => types + suffix));

  // For each filename, create a ics file.
  for (const language of i18n.locales) {
    const folder = language === 'en' ? 'public/download' : `public/download/${language}`;
    fs.mkdirSync(folder, {recursive: true});

    let i18nStrings = fs.readFileSync(`locales/${language}/localization.json`);
    let localizedStrings = JSON.parse(i18nStrings)['All'];

    for (const request of filenames) {
      let sessionArray = request.split('_'); // Calendar session types
      let alarmEnabled = request.includes('alarm');

      let alarmOffset = 30;
      if (alarmEnabled) {
        let requestArray = request.split('-');
        const requestedOffset = Number(requestArray.slice(-1)[0]);
        alarmOffset = Number.isFinite(requestedOffset) ? requestedOffset : 30;
        sessionArray = sessionArray.slice(0, -1);
      }

      let events = [];

      for (const race of data.races) {
        const year = race.calendarYear;

        // Check we have sessions as we'll keep them out of TBC races unless we have tentative dates.
        if (race.sessions != null) {
          // Sessions
          for (const [sessionsKey, sessionStart] of Object.entries(race.sessions)) {
            // Use "other" if session key is not found in sessionMap
            let calendarSessionType = race.sessionTypes?.[sessionsKey] || sessionMap[sessionsKey] || 'other';

            // Keep existing phase-based subscription URLs useful before rounds are published.
            const includeUnknown = calendarSessionType === 'unknown' &&
              sessionArray.some(key => ['group', 'semifinal', 'final'].includes(key));
            if (!sessionArray.includes(calendarSessionType) && !includeUnknown) continue;

            let title = race.name;
            if (localizedStrings.races[race.localeKey]) {
              title = localizedStrings.races[race.localeKey];
            }

            let category = 'Tournament';

            // If the session isn't featured then add the session name in front...
            // Or if there are multiple featured sessions then add the session name in front (sprint, feature etc)...
            if (
              !config.featuredSessions[sessionsKey] ||
              (config.featuredSessions[sessionsKey] &&
                config.featuredSessions.length > 1)
            ) {
              let sessionTitle = sessionsKey.replace(/./, (x) =>
                x.toUpperCase(),
              );
              if (localizedStrings.schedule[sessionsKey]) {
                sessionTitle = localizedStrings.schedule[sessionsKey];
              }

              if (
                localizedStrings.scheduleAbbreviated &&
                localizedStrings.scheduleAbbreviated[sessionsKey]
              ) {
                sessionTitle =
                  localizedStrings.scheduleAbbreviated[sessionsKey];
              }

              title = `${prefix}: ${sessionTitle} (${title})`;
              category = sessionTitle;
            } else {
              title = `${prefix}: ${title}`;
            }

            // Session Length
            let sessionLength = 120;

            if (config.sessionLengths != null) {
              if (config.sessionLengths[sessionsKey] != null) {
                sessionLength = config.sessionLengths[sessionsKey];
              }
            }

            // TODO: Localize....
            let alarms = [];
            if (alarmEnabled && !race.dateOnly) {
              let alarmDescription =
                title + ' starts in ' + alarmOffset + ' minutes';
              alarms.push({
                action: 'display',
                description: alarmDescription,
                trigger: { minutes: alarmOffset, before: true },
                repeat: 0,
              });
            }

            let start = dayjs(sessionStart)
              .format(race.dateOnly ? 'YYYY-M-D' : 'YYYY-M-D-H-m')
              .split('-')
              .map(function (t) {
                return parseInt(t);
              });

            let end = dayjs(sessionStart)
              .add(race.dateOnly ? 1 : sessionLength, race.dateOnly ? 'day' : 'minute')
              .format(race.dateOnly ? 'YYYY-M-D' : 'YYYY-M-D-H-m')
              .split('-')
              .map(function (t) {
                return parseInt(t);
              });

            let status = 'CONFIRMED';
            if (race.tbc) {
              status = 'TENTATIVE';

              let tbcString = localizedStrings.badges.tbc
                ? localizedStrings.badges.tbc
                : 'TBC';
              title = `(${tbcString}) ${title}`;
            }

            if (race.canceled) {
              status = 'CANCELLED';

              let cancelledString = localizedStrings.badges.canceled
                ? localizedStrings.badges.canceled
                : 'CANCELED';
              title = `(${cancelledString}) ${title}`;
            }

            let event = {
              title: title,
              description: race.dateOnly ? localizedStrings.calendar.dateOnlyNotice : undefined,
              location: language === 'en' ? (race.englishLocation || race.location) : race.location,
              productId: config.url,
              uid:
                'http://' +
                year +
                '.' +
                config.url +
                '/#E' +
                race.calendarIndex +
                '_' +
                year +
                '_' +
                sessionsKey,
              categories: [category, prefix],
              start: start,
              end: end,
              ...(race.latitude != null && race.longitude != null
                ? {geo: {lat: Number(race.latitude), lon: Number(race.longitude)}} : {}),
              sequence: parseInt(year),
              alarms: alarms,
              status: status,
            };
            events.push(event);
          }
        }
      }

      if (events.length != 0) {
        ics.createEvents(events, (error, value) => {
          if (error) {
            // TODO: Handle an error...
            throw new Error('Calendar Error: ' + JSON.stringify(error));
          } else {
            const path = `${folder}/${siteKey}-calendar_${request}.ics`;
            console.log('Writing Calendar to ' + path);

            fs.writeFileSync(path, value);
          }
        });
      } else {
        console.log('Skipped creation');
      }
    }
  }
}

function generateAllCalendars() {
  console.log('Generating Calendars for all sites');

  // Generate and deploy all calendars.
  let rawConfig = fs.readFileSync(`_db/sites.json`);
  let config = JSON.parse(rawConfig);
  let sites = config.sites;

  for (const site of sites) {
    console.log('Generating Calendars for ' + site.siteKey);

    generateCalendars(site.siteKey);
  }
}

console.log('process.argv ' + process.argv);

if (process.argv.length > 2) {
  var args = process.argv.slice(2);

  // Generate and deploy specific calendar
  let site = args[0];

  if (site === 'all') {
    generateAllCalendars();
  } else if (site === 'build') {
    console.log('Generating Calendars for ' + process.env.NEXT_PUBLIC_SITE_KEY);
    generateCalendars(process.env.NEXT_PUBLIC_SITE_KEY);
  } else {
    console.log('Generating Calendars for ' + site);
    generateCalendars(site);
  }
} else {
  generateAllCalendars();
}
