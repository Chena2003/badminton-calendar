import { calendarConfig, getDefaultDisplayYear, loadCalendarYear } from './calendar-data';
import { LOCALE_CODES, LOCALE_LIST } from './locale-registry';
import { localizedPath } from './page-alternates';
import {
  getEventLevelLabel,
  getTournamentDateRange,
  type SeasonDataset,
  type TournamentRecord,
} from './structured-data';

const SITE_ORIGIN = `https://${calendarConfig.url}`;

function formatLevelShort(race: TournamentRecord): string {
  if (race.type === 'open' && race.category) {
    return race.category === 'series' ? 'Series' : `Super ${race.category}`;
  }
  switch (race.type) {
    case 'championship':
      return 'Championship';
    case 'finals':
      return 'World Tour Finals';
    case 'olympics':
      return 'Olympics';
    case 'asiangames':
      return 'Asian Games';
    default:
      return getEventLevelLabel(race);
  }
}

function formatStatus(race: TournamentRecord): string {
  if (race.canceled) return 'Canceled';
  if (race.tbc) return 'TBC';
  if (race.dateOnly) return 'All-day (dates only)';
  return 'Confirmed';
}

function escapeCell(value: string | undefined): string {
  return (value ?? '-').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim() || '-';
}

export async function generateLlmsTxt(): Promise<string> {
  const defaultYear = getDefaultDisplayYear();
  const yearsDesc = [...calendarConfig.availableYears].sort((a, b) => b - a);
  const seasonStats = await Promise.all(
    yearsDesc.map(async (year) => {
      const data = (await loadCalendarYear(year)) as SeasonDataset;
      return {
        year,
        count: data.races.length,
        majorCount: data.races.filter((race) => race.isMajor).length,
        retrievedOn: data.source?.retrievedOn,
        sourceUrl: data.source?.url,
        sourceTitle: data.source?.title,
      };
    }),
  );

  const localeSummary = LOCALE_LIST.map(
    (entry) => `${entry.nativeName} (${entry.code})`,
  ).join(', ');
  const langParamList = LOCALE_CODES.map((code) => `\`lang=${code}\``).join(' | ');
  const localeHomeLinks = LOCALE_LIST.map(
    (entry) =>
      `- [Homepage — ${entry.nativeName} (${entry.code})](${SITE_ORIGIN}${localizedPath(entry.code)}): Full ${defaultYear} interactive schedule and calendar view in ${entry.nativeName}.`,
  );

  const lines: string[] = [
    '# Badminton Schedule Calendar (羽毛球赛程日历)',
    '',
    `> Multilingual BWF World Tour and international badminton tournament schedule and customizable ICS calendar subscription service (${SITE_ORIGIN}). Covers ${calendarConfig.availableYears.join(', ')} seasons across ${LOCALE_LIST.length} languages: ${localeSummary}.`,
    '',
    '## Key Pages',
    '',
    ...localeHomeLinks,
    `- [Calendar Subscription Generator (EN)](${SITE_ORIGIN}/generate): Customize tournament levels, rounds, and reminders for Apple Calendar, Google Calendar, Outlook, or ICS download.`,
    `- [BWF Super 1000 Series Hub](${SITE_ORIGIN}/series/super-1000) ([中文](${SITE_ORIGIN}/zh/series/super-1000) | [繁體](${SITE_ORIGIN}/zh-HK/series/super-1000) | [日本語](${SITE_ORIGIN}/ja/series/super-1000)): All Super 1000 stops and flagship championships for the active season.`,
    `- [Calendar Subscription Guide & FAQ](${SITE_ORIGIN}/guide) ([中文](${SITE_ORIGIN}/zh/guide) | [繁體](${SITE_ORIGIN}/zh-HK/guide) | [日本語](${SITE_ORIGIN}/ja/guide)): Setup instructions for Apple Calendar, Google Calendar, Outlook, and FAQ.`,
    `- [All Seasons Index](${SITE_ORIGIN}/years): Browse available badminton seasons.`,
    `- [Full Structured Schedule (Markdown)](${SITE_ORIGIN}/llms-full.txt): Complete tournament tables across all published seasons for AI retrieval and citation.`,
    '',
    '## Season Schedules',
    '',
  ];

  for (const stat of seasonStats) {
    const freshness = stat.retrievedOn ? `, last verified ${stat.retrievedOn}` : '';
    lines.push(
      `- [${stat.year} BWF Badminton Schedule](${SITE_ORIGIN}/year/${stat.year}) ([中文](${SITE_ORIGIN}/zh/year/${stat.year}) | [繁體](${SITE_ORIGIN}/zh-HK/year/${stat.year}) | [日本語](${SITE_ORIGIN}/ja/year/${stat.year})): ${stat.count} tournaments (${stat.majorCount} major events${freshness}).`,
    );
  }

  lines.push(
    '',
    '## ICS Calendar Subscription API',
    '',
    `Endpoint: \`${SITE_ORIGIN}/api/badminton-calendar\` (supports \`https://\` download and \`webcal://\` live subscription).`,
    '',
    '- **Rolling subscription (default)**: Omit `year` to automatically include configured subscription seasons (`' +
      calendarConfig.subscriptionYears.join(', ') +
      '`).',
    '- **Fixed-year export**: Pass `year=2027` (or any year in `' +
      calendarConfig.availableYears.join(', ') +
      '`).',
    `- **Language** (${LOCALE_CODES.length} locales): ${langParamList}.`,
    '- **Tournament filters**: `o=1` (BWF World Tour Opens), `lc=all|100|300|500|750|1000` (minimum Super level), `c=1` (Championships), `f=1` (World Tour Finals), `y=1` (Olympics), `g=1` (Asian Games), `m=1` (Major events only: Super 1000, Championships, Finals, Olympics).',
    '- **Round filters**: `sg=1` (Group stage), `ss=1` (Semifinals), `sf=1` (Finals), `su=1` (Unpublished rounds; set `su=0` to exclude).',
    '- **Reminders**: `a=<minutes>` (0–10080). Note: `dateOnly` all-day events are exported as `VALUE=DATE` all-day calendar entries with next-day `DTEND` and no fabricated start times or alarms.',
    '- **Stable Event UIDs**: `{year}-{slug}-{dayKey}` so subscribed calendars update cleanly without duplicates.',
    '',
    '## Data Provenance & Notes',
    '',
  );

  for (const stat of seasonStats) {
    if (stat.sourceUrl || stat.retrievedOn) {
      lines.push(
        `- **${stat.year} Season**: ${stat.sourceTitle || 'BWF Tournament Calendar'} (${stat.sourceUrl || 'https://corporate.bwfbadminton.com/'}) — retrieved ${stat.retrievedOn || 'N/A'}.`,
      );
    }
  }

  lines.push(
    '- Major events (`isMajor: true`) strictly denote BWF Super 1000 tournaments, Championships (World/Continental/Team), World Tour Finals, and Olympic Games.',
    `- Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    '',
  );

  return lines.join('\n');
}

export async function generateLlmsFullTxt(): Promise<string> {
  const header = await generateLlmsTxt();
  const yearsDesc = [...calendarConfig.availableYears].sort((a, b) => b - a);

  const sections: string[] = [
    header.trimEnd(),
    '',
    '---',
    '',
    '# Complete Tournament Schedules by Season',
    '',
  ];

  for (const year of yearsDesc) {
    const data = (await loadCalendarYear(year)) as SeasonDataset;
    const majorCount = data.races.filter((race) => race.isMajor).length;
    const super1000 = data.races.filter(
      (race) => race.type === 'open' && race.category === '1000',
    );

    sections.push(`## ${year} Season (${data.races.length} Tournaments, ${majorCount} Major Events)`);
    sections.push('');
    sections.push(
      `- **URLs**: ${SITE_ORIGIN}/year/${year} (EN) | ${SITE_ORIGIN}/zh/year/${year} (ZH) | ${SITE_ORIGIN}/zh-HK/year/${year} (ZH-HK)`,
    );
    sections.push(
      `- **ICS Export (All ${year} Events, EN)**: ${SITE_ORIGIN}/api/badminton-calendar?year=${year}&o=1&lc=all&c=1&f=1&y=1&g=1&sg=1&ss=1&sf=1&su=1&lang=en`,
    );
    if (data.source?.url || data.source?.retrievedOn) {
      sections.push(
        `- **Source**: ${data.source.title || 'BWF Calendar'} (${data.source.url || 'N/A'}), retrieved ${data.source.retrievedOn || 'N/A'}`,
      );
    }
    if (super1000.length > 0) {
      const superSummary = super1000
        .map((race) => {
          const { startDate, endDate } = getTournamentDateRange(race);
          return `${race.englishName || race.name} (${startDate} to ${endDate})`;
        })
        .join('; ');
      sections.push(`- **Super 1000 Events (${super1000.length})**: ${superSummary}`);
    }
    sections.push('');
    sections.push(
      '| Dates | Tournament (EN) | 赛事名称 (ZH) | Level | Major | Host City (EN / ZH) | Status | Page URL |',
    );
    sections.push('| --- | --- | --- | --- | --- | --- | --- | --- |');

    for (const race of data.races) {
      const { startDate, endDate } = getTournamentDateRange(race);
      const dateRange =
        startDate && endDate && startDate !== endDate
          ? `${startDate} to ${endDate}`
          : startDate || 'TBC';
      const cityEn = race.englishLocation || race.location || 'TBC';
      const cityZh = race.location || race.englishLocation || 'TBC';
      const cityDisplay = cityEn === cityZh ? cityEn : `${cityEn} / ${cityZh}`;
      const detailUrl = `${SITE_ORIGIN}/tournament/${race.slug}`;

      sections.push(
        `| ${escapeCell(dateRange)} | ${escapeCell(race.englishName || race.name)} | ${escapeCell(race.name)} | ${escapeCell(formatLevelShort(race))} | ${race.isMajor ? 'Yes' : 'No'} | ${escapeCell(cityDisplay)} | ${escapeCell(formatStatus(race))} | ${detailUrl} |`,
      );
    }

    sections.push('');
  }

  return sections.join('\n');
}
