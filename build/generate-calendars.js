const fs = require('fs');
const ics = require('ics');
const dayjs = require('dayjs');
const { getSubscriptionYears } = require('./calendar-years');

// Grab the current i18n config
let i18nConfig = fs.readFileSync('_i18n.json');
let i18n = JSON.parse(i18nConfig);

// Functions
function getPermutations(array, size) {
  function p(t, i) {
    if (t.length === size) {
      result.push(t);
      return;
    }
    if (i + 1 > array.length) {
      return;
    }
    p(t.concat(array[i]), i + 1);
    p(t, i + 1);
  }

  let result = [];
  p([], 0);
  return result;
}

function generateCalendars(siteKey) {
  let rawConfig = fs.readFileSync(`_db/${siteKey}/config.json`);
  let config = JSON.parse(rawConfig);

  // Determine year to generate based off config...
  const data = { races: getSubscriptionYears(config).flatMap(year => {
    const season = JSON.parse(fs.readFileSync(`_db/${siteKey}/${year}.json`));
    return season.races.map((race, index) => ({...race, calendarYear: year, calendarIndex: index}));
  }) };
  let prefix = siteKey.toUpperCase();

  // Calendar Options
  let calendarOptions = [];

  let sessionMap = config.sessionMap || Object.fromEntries(
    Object.keys(config.sessionTypes).map(key => [key, key]),
  );
  for (const session of Object.keys(sessionMap)) {
    calendarOptions.push(sessionMap[session]);
  }

  // Add support for other when session key is not in the sessionMap
  if ((config.sessions || []).includes('other') && !calendarOptions.includes('other')) {
    calendarOptions.push('other');
  }

  // Add the alarm suffix.
  calendarOptions.push('alarm');

  // Figure out all the permutations of the calendar...
  let optionPermutations = [];

  for (let length = 1; length < calendarOptions.length + 1; length++) {
    optionPermutations.push(...getPermutations(calendarOptions, length));
  }

  let fileNames = [];
  let localizedFilenames = [];

  const legacyAlarmOptions = [
    0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90,
    95, 100, 105, 110, 115, 120,
  ];
  const alarmOptions = [0, 30, 60, 90, 120];

  // Generate Filenames
  for (const permutation of optionPermutations) {
    const filename = permutation.join('_');

    // If the filename contains alarm then add each of the alarm permutations.
    // TODO: Handle / ignore filename that ends with alarm (having no -{alarmOption})
    if (filename != 'alarm') {
      // Add filenames pre-alarm options
      fileNames.push(filename);
      localizedFilenames.push(filename);

      if (filename.includes('alarm')) {
        for (const alarmOption of alarmOptions) {
          fileNames.push(filename + '-' + alarmOption);
          localizedFilenames.push(filename + '-' + alarmOption);
        }
      }
    }
  }

  if (process.env.NEXT_PUBLIC_SITE_KEY) {
    let downloadDir = `public/download`;
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, {recursive: true});
    }
  }

  // For each filename, create a ics file.
  for (const language of i18n.locales) {
    // Create the folder in public...
    let dir = `./static/${language}`;

    if (process.env.NEXT_PUBLIC_SITE_KEY) {
      dir = `public/download/${language}`;
    }

    fs.mkdirSync(dir, {recursive: true});

    let i18nStrings = fs.readFileSync(`locales/${language}/localization.json`);
    let localizedStrings = JSON.parse(i18nStrings)['All'];

    var languageFilesnames = language == 'en' ? fileNames : localizedFilenames;

    for (const request of languageFilesnames) {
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

      const races = data.races;

      let i = 0;
      for (i = 0; i < races.length; i++) {
        let race = races[i];
        const year = race.calendarYear;

        // Check we have sessions as we'll keep them out of TBC races unless we have tentative dates.
        if (race.sessions != null) {
          // Sessions
          let s = 0;
          for (s = 0; s < Object.keys(race.sessions).length; s++) {
            let sessionsKey = Object.keys(race.sessions)[s];
            let sessionStart = race.sessions[sessionsKey];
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
            let folder =
              language === 'en' ? `./static/` : `./static/${language}/`;

            if (process.env.NEXT_PUBLIC_SITE_KEY) {
              folder =
                language === 'en'
                  ? `public/download/`
                  : `public/download/${language}/`;
            }

            let path = `${folder}${siteKey}-calendar_${request}.ics`;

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
