import { calendarConfig, loadCalendarYear } from './calendar-data';
import { localizedPath } from './page-alternates';

export interface SeasonSource {
  title?: string;
  url?: string;
  retrievedOn?: string;
  scope?: string;
  note?: string;
}

export interface TournamentSource {
  url?: string;
  tournamentId?: number;
  retrievedOn?: string;
}

export interface TournamentRecord {
  name: string;
  englishName?: string;
  location?: string;
  englishLocation?: string;
  type?: string;
  category?: string;
  isMajor?: boolean;
  startDate?: string;
  endDate?: string;
  dateOnly?: boolean;
  locationTbc?: boolean;
  stageStatus?: string;
  tbc?: boolean;
  canceled?: boolean;
  slug: string;
  localeKey: string;
  sessions?: Record<string, string>;
  sessionTypes?: Record<string, string>;
  source?: TournamentSource;
}

export interface SeasonDataset {
  year?: number;
  source?: SeasonSource;
  races: TournamentRecord[];
}

export type JsonLdNode = Record<string, unknown>;

const SITE_ORIGIN = `https://${calendarConfig.url}`;

const BWF_ORGANIZER = {
  '@type': 'Organization',
  name: 'Badminton World Federation (BWF)',
  url: 'https://bwfbadminton.com/',
};

export function serializeJsonLd(data: JsonLdNode): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function extractRaceNames(messages: unknown): Record<string, string> {
  if (!messages || typeof messages !== 'object') return {};
  const allSection = (messages as Record<string, unknown>).All;
  if (!allSection || typeof allSection !== 'object') return {};
  const racesSection = (allSection as Record<string, unknown>).races;
  if (!racesSection || typeof racesSection !== 'object') return {};

  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(racesSection as Record<string, unknown>)) {
    if (typeof value === 'string') {
      result[key] = value;
    }
  }
  return result;
}

export function getTournamentDateRange(
  race: TournamentRecord,
): { startDate?: string; endDate?: string } {
  const sessionDates = Object.values(race.sessions ?? {}).sort();
  const startDate = race.startDate || sessionDates[0];
  const endDate = race.endDate || sessionDates[sessionDates.length - 1] || startDate;
  return { startDate, endDate };
}

export function getLocalizedTournamentName(
  race: TournamentRecord,
  locale: string,
  translatedName?: string,
): string {
  if (translatedName) return translatedName;
  if (locale === 'en' && race.englishName) return race.englishName;
  return race.name;
}

export function getAlternateTournamentName(
  race: TournamentRecord,
  primaryName: string,
  locale: string,
): string | undefined {
  const candidate = locale === 'en' ? race.name : race.englishName;
  if (!candidate || candidate === primaryName) return undefined;
  return candidate;
}

export function getLocalizedLocation(
  race: TournamentRecord,
  locale: string,
): string | undefined {
  if (race.locationTbc) return undefined;
  const location =
    locale === 'en' && race.englishLocation
      ? race.englishLocation
      : race.location;
  if (!location || location === '举办城市待定' || location === 'City TBC') {
    return undefined;
  }
  return location;
}

export function getEventLevelLabel(race: TournamentRecord): string {
  if (race.type === 'open' && race.category) {
    return race.category === 'series'
      ? 'BWF World Tour Series'
      : `BWF World Tour Super ${race.category}`;
  }
  switch (race.type) {
    case 'championship':
      return 'BWF Championship';
    case 'finals':
      return 'BWF World Tour Finals';
    case 'olympics':
      return 'Olympic Games Badminton';
    case 'asiangames':
      return 'Asian Games Badminton';
    default:
      return 'International Badminton Tournament';
  }
}

export function buildWebsiteNode(params: {
  locale: string;
  siteName: string;
  description: string;
}): JsonLdNode {
  const { locale, siteName, description } = params;
  return {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    name: siteName,
    alternateName: 'Badminton Calendar',
    url: `${SITE_ORIGIN}${localizedPath(locale)}`,
    inLanguage: locale,
    description,
    publisher: {
      '@type': 'Organization',
      '@id': `${SITE_ORIGIN}/#organization`,
      name: siteName,
      url: `${SITE_ORIGIN}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_ORIGIN}/logo.png`,
      },
    },
  };
}

export function buildBreadcrumbNode(
  items: Array<{ name: string; url: string }>,
): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildSeasonGraphJsonLd(params: {
  locale: string;
  year: number;
  seasonData: SeasonDataset;
  siteName: string;
  pageTitle: string;
  pageDescription: string;
  pagePath: string;
  raceNames?: Record<string, string>;
  includeWebsite?: boolean;
  breadcrumbs?: Array<{ name: string; url: string }>;
}): JsonLdNode {
  const {
    locale,
    year,
    seasonData,
    siteName,
    pageTitle,
    pageDescription,
    pagePath,
    raceNames,
    includeWebsite = false,
    breadcrumbs,
  } = params;

  const pageUrl = `${SITE_ORIGIN}${localizedPath(locale, pagePath)}`;
  const seasonUrl = `${SITE_ORIGIN}${localizedPath(locale, `/year/${year}`)}`;
  const icsUrl = `${SITE_ORIGIN}/api/badminton-calendar?year=${year}&o=1&lc=all&c=1&f=1&y=1&g=1&sg=1&ss=1&sf=1&su=1&lang=${encodeURIComponent(locale)}`;

  const sportsEvents: JsonLdNode[] = seasonData.races.map((race, index) => {
    const primaryName = getLocalizedTournamentName(
      race,
      locale,
      raceNames?.[race.localeKey],
    );
    const alternateName = getAlternateTournamentName(race, primaryName, locale);
    const locationName = getLocalizedLocation(race, locale);
    const { startDate, endDate } = getTournamentDateRange(race);

    const eventNode: JsonLdNode = {
      '@type': 'SportsEvent',
      name: `${primaryName} ${year}`,
      sport: 'Badminton',
      url: `${SITE_ORIGIN}${localizedPath(locale, `/tournament/${race.slug}`)}`,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: race.canceled
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
      organizer: BWF_ORGANIZER,
      description: `${getEventLevelLabel(race)}${race.isMajor ? ' (Major Event)' : ''}${locationName ? ` in ${locationName}` : ''}`,
    };

    if (alternateName) {
      eventNode.alternateName = `${alternateName} ${year}`;
    }
    if (startDate) {
      eventNode.startDate = startDate;
    }
    if (endDate) {
      eventNode.endDate = endDate;
    }
    if (locationName) {
      eventNode.location = {
        '@type': 'Place',
        name: locationName,
      };
    }
    if (race.source?.url) {
      eventNode.sameAs = race.source.url;
    }

    return {
      '@type': 'ListItem',
      position: index + 1,
      item: eventNode,
    };
  });

  const datasetNode: JsonLdNode = {
    '@type': 'Dataset',
    '@id': `${seasonUrl}#dataset`,
    name: pageTitle,
    description: pageDescription,
    url: pageUrl,
    inLanguage: locale,
    temporalCoverage: `${year}-01-01/${year}-12-31`,
    keywords: ['BWF', 'Badminton', 'World Tour', 'Schedule', 'ICS Calendar', String(year)],
    creator: {
      '@type': 'Organization',
      name: siteName,
      url: `${SITE_ORIGIN}/`,
    },
    distribution: [
      {
        '@type': 'DataDownload',
        encodingFormat: 'text/calendar',
        contentUrl: icsUrl,
      },
    ],
  };

  if (seasonData.source?.retrievedOn) {
    datasetNode.dateModified = seasonData.source.retrievedOn;
  }
  if (seasonData.source?.url) {
    datasetNode.isBasedOn = seasonData.source.url;
  }

  const itemListNode: JsonLdNode = {
    '@type': 'ItemList',
    '@id': `${pageUrl}#tournaments`,
    name: pageTitle,
    numberOfItems: sportsEvents.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    itemListElement: sportsEvents,
  };

  const graph: JsonLdNode[] = [];
  if (includeWebsite) {
    graph.push(
      buildWebsiteNode({
        locale,
        siteName,
        description: pageDescription,
      }),
    );
  }
  if (breadcrumbs && breadcrumbs.length > 0) {
    graph.push(buildBreadcrumbNode(breadcrumbs));
  }
  graph.push(datasetNode, itemListNode);

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildWebAppGraphJsonLd(params: {
  locale: string;
  siteName: string;
  title: string;
  description: string;
  path: string;
  breadcrumbs: Array<{ name: string; url: string }>;
}): JsonLdNode {
  const { locale, siteName, title, description, path, breadcrumbs } = params;
  const pageUrl = `${SITE_ORIGIN}${localizedPath(locale, path)}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildBreadcrumbNode(breadcrumbs),
      {
        '@type': 'WebApplication',
        '@id': `${pageUrl}#app`,
        name: title,
        description,
        url: pageUrl,
        inLanguage: locale,
        applicationCategory: 'SportsApplication',
        operatingSystem: 'All',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        publisher: {
          '@type': 'Organization',
          name: siteName,
          url: `${SITE_ORIGIN}/`,
        },
      },
    ],
  };
}

export function buildCollectionGraphJsonLd(params: {
  locale: string;
  title: string;
  description: string;
  path: string;
  breadcrumbs: Array<{ name: string; url: string }>;
  links?: Array<{ name: string; url: string }>;
}): JsonLdNode {
  const { locale, title, description, path, breadcrumbs, links } = params;
  const pageUrl = `${SITE_ORIGIN}${localizedPath(locale, path)}`;

  const collectionNode: JsonLdNode = {
    '@type': 'CollectionPage',
    '@id': `${pageUrl}#collection`,
    name: title,
    description,
    url: pageUrl,
    inLanguage: locale,
  };

  if (links && links.length > 0) {
    collectionNode.mainEntity = {
      '@type': 'ItemList',
      numberOfItems: links.length,
      itemListElement: links.map((link, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: link.name,
        url: link.url,
      })),
    };
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [buildBreadcrumbNode(breadcrumbs), collectionNode],
  };
}

export function buildFaqNode(
  faqs: Array<{ question: string; answer: string }>,
): JsonLdNode {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildTournamentDetailGraphJsonLd(params: {
  locale: string;
  year: number;
  race: TournamentRecord;
  primaryName: string;
  description: string;
  breadcrumbs: Array<{ name: string; url: string }>;
  faqs?: Array<{ question: string; answer: string }>;
}): JsonLdNode {
  const { locale, year, race, primaryName, description, breadcrumbs, faqs } = params;
  const pageUrl = `${SITE_ORIGIN}${localizedPath(locale, `/tournament/${race.slug}`)}`;
  const alternateName = getAlternateTournamentName(race, primaryName, locale);
  const locationName = getLocalizedLocation(race, locale);
  const { startDate, endDate } = getTournamentDateRange(race);

  const eventNode: JsonLdNode = {
    '@type': 'SportsEvent',
    '@id': `${pageUrl}#event`,
    name: `${primaryName} ${year}`,
    description,
    sport: 'Badminton',
    url: pageUrl,
    inLanguage: locale,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: race.canceled
      ? 'https://schema.org/EventCancelled'
      : 'https://schema.org/EventScheduled',
    organizer: BWF_ORGANIZER,
  };

  if (alternateName) {
    eventNode.alternateName = `${alternateName} ${year}`;
  }
  if (startDate) {
    eventNode.startDate = startDate;
  }
  if (endDate) {
    eventNode.endDate = endDate;
  }
  if (locationName) {
    eventNode.location = {
      '@type': 'Place',
      name: locationName,
    };
  }
  if (race.source?.url) {
    eventNode.sameAs = race.source.url;
  }

  const graph: JsonLdNode[] = [buildBreadcrumbNode(breadcrumbs), eventNode];
  if (faqs && faqs.length > 0) {
    graph.push(buildFaqNode(faqs));
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildGuideGraphJsonLd(params: {
  locale: string;
  title: string;
  description: string;
  breadcrumbs: Array<{ name: string; url: string }>;
  steps: Array<{ name: string; text: string }>;
  faqs: Array<{ question: string; answer: string }>;
}): JsonLdNode {
  const { locale, title, description, breadcrumbs, steps, faqs } = params;
  const pageUrl = `${SITE_ORIGIN}${localizedPath(locale, '/guide')}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildBreadcrumbNode(breadcrumbs),
      {
        '@type': 'HowTo',
        '@id': `${pageUrl}#howto`,
        name: title,
        description,
        inLanguage: locale,
        step: steps.map((step, index) => ({
          '@type': 'HowToStep',
          position: index + 1,
          name: step.name,
          text: step.text,
        })),
      },
      buildFaqNode(faqs),
    ],
  };
}

export async function getSeasonLastModified(year: number): Promise<Date | undefined> {
  const data = (await loadCalendarYear(year)) as SeasonDataset;
  const retrievedOn = data.source?.retrievedOn;
  if (!retrievedOn) return undefined;
  const parsed = new Date(`${retrievedOn}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export async function getLatestDataLastModified(): Promise<Date | undefined> {
  const dates = await Promise.all(
    calendarConfig.availableYears.map((year) => getSeasonLastModified(year)),
  );
  const valid = dates.filter((date): date is Date => Boolean(date));
  if (valid.length === 0) return undefined;
  return valid.sort((a, b) => b.getTime() - a.getTime())[0];
}
