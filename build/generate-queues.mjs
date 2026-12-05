import * as fs from 'fs';
import dayjs from 'dayjs';
import admin from 'firebase-admin';
import calendarYears from './calendar-years.js';

async function generateQueue(siteKey) {
  console.log('Generating queue! ' + siteKey);

  var debug = false;

  let rawConfig = fs.readFileSync(`_db/${siteKey}/config.json`);
  let config = JSON.parse(rawConfig);

  // Load every configured subscription season before changing the remote queue.
  const data = {races: calendarYears.getSubscriptionYears(config).flatMap(year =>
    JSON.parse(fs.readFileSync(`_db/${siteKey}/${year}.json`)).races,
  )};

  // Remove all items from the collection...
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(
        JSON.parse(process.env.FIREBASE_CREDENTIALS),
      ),
    });
  }

  const db = admin.firestore();
  const collectionRef = db.collection(`${siteKey}-queue`);

  await collectionRef.get().then((snapshot) => {
    return Promise.all(snapshot.docs.map(doc => doc.ref.delete()));
  });

  // Create new items...



  // Localization Strings
  let i18nStrings = fs.readFileSync(`locales/en/localization.json`);
  let localizedStrings = JSON.parse(i18nStrings)['All'];

  // Loop the races
  const races = data.races;

  for (const race of races) {
    // Date-only schedules do not contain an actual notification time.
    if (race.dateOnly || race.canceled || !Object.keys(race.sessions || {}).length) continue;
    // Figure out the first and last sessions.
    let firstEventSessionKey = Object.keys(race.sessions)[0];
    let lastEventSessionKey = Object.keys(race.sessions)[
      Object.keys(race.sessions).length - 1
    ];

    const firstSession = dayjs(race.sessions[firstEventSessionKey]);
    const lastSession = dayjs(race.sessions[lastEventSessionKey]);

    const hourBeforeFirstSession = firstSession.subtract(1, 'hour');

    // Content
    var title = race.name;

    title = `${race.name} - ${localizedStrings[siteKey]['title']}`;

    if (race.localeKey != null && race.localeKey in localizedStrings['races']) {
      title = localizedStrings['races'][race.localeKey];
    }

    // Schedule the email...
    if (dayjs(hourBeforeFirstSession).isAfter(Date())) {
      const ref = `${hourBeforeFirstSession.unix()}-${race.slug}-email`;

      if (debug) {
      } else {
        await collectionRef.doc(ref).set({
          scheduledAt: hourBeforeFirstSession.toDate(),
          title: title,
          type: 'email',
          topic: `${siteKey}-reminder`,
        });
      }
    }

    // Schedule session notifications...
    for (const session of Object.keys(race.sessions)) {
      if (dayjs(race.sessions[session]).isAfter(Date())) {
        var body = session;
        if (localizedStrings['schedule'][session]) {
          body = localizedStrings['schedule'][session];
        }

        body = `${body} will start soon! 🏸`;

        const scheduledAt = dayjs(race.sessions[session]).subtract(
          5,
          'minutes',
        );

        const ref = `${scheduledAt.unix()}-${race.slug}-${session}`;
        var topic = `${siteKey}-${session}`;

        if (debug) {
          console.log({
            scheduledAt: scheduledAt.toDate(),
            title: title,
            body: body,
            type: 'push',
            topic: topic,
          });
        } else {
          await collectionRef.doc(ref).set({
            scheduledAt: scheduledAt.toDate(),
            title: title,
            body: body,
            type: 'push',
            topic: `${siteKey}-${session}`,
          });

        }
      }
    }
  }
}

async function generateAllQueues() {
  console.log('Generating Queues for all sites');

  // Generate and deploy all calendars.
  let rawConfig = fs.readFileSync(`_db/sites.json`);
  let config = JSON.parse(rawConfig);
  let sites = config.sites;

  for (const site of sites) {
    console.log('Generating Queue for ' + site.siteKey);
    await generateQueue(site.siteKey);
  }
}

if (process.argv.length > 2) {
  var args = process.argv.slice(2);

  // Generate and deploy specific calendar
  let site = args[0];

  if (site === 'all') {
    await generateAllQueues();
  } else if (site === 'build') {
    console.log('Generating Queue for ' + process.env.NEXT_PUBLIC_SITE_KEY);
    await generateQueue(process.env.NEXT_PUBLIC_SITE_KEY);
  } else {
    console.log('Generating Queue for ' + site);
    await generateQueue(site);
  }
} else {
  await generateAllQueues();
}
